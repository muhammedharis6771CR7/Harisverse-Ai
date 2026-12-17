import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { generateAssistantReply } from './server/gemini.ts';
import { attachLiveVoiceWebSocket } from './server/liveBridge.ts';
import {
  dispatchOptionalWhatsAppCloudAlert,
  sendLeadEmailNotification,
} from './server/notifications.ts';
import {
  claimAdminPasscode,
  createLead,
  getConfig,
  hasEnvAdminPasscode,
  isAdminClaimed,
  issueAdminToken,
  issueVoiceSessionToken,
  listLeads,
  saveConfig,
  updateLeadStatus,
  verifyAdminPasscode,
  verifyAdminToken,
} from './server/store.ts';
import {
  createRateLimiter,
  sanitizeText,
  validateConfigUpdate,
  validateLeadPayload,
} from './server/validation.ts';
import type {
  ChatApiRequest,
  IntegrationHealth,
  LeadStatus,
  StoredLead,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getIntegrationHealth(): IntegrationHealth {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = process.env.RESEND_FROM_EMAIL?.trim();
  const waToken = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const waPhone = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  return {
    geminiConfigured: Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY'),
    resendConfigured: Boolean(resendKey && resendFrom),
    whatsappCloudConfigured: Boolean(waToken && waPhone),
    adminConfigured: hasEnvAdminPasscode(),
    adminClaimed: isAdminClaimed(),
  };
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  next();
}

function buildWhatsAppLeadUrl(lead: StoredLead, whatsappLinkBase: string): string {
  const lines = [
    'Hello Muhammed Haris, I submitted an enquiry via HarisVerse AI:',
    `Name: ${lead.fullName}`,
    `Business: ${lead.businessName}`,
    `WhatsApp: ${lead.whatsappNumber}`,
    `Email: ${lead.email}`,
    `Service: ${lead.requiredService}`,
    lead.businessWebsite ? `Website: ${lead.businessWebsite}` : null,
    `Goal: ${lead.mainGoal}`,
  ].filter(Boolean);
  const text = encodeURIComponent(lines.join('\n'));
  return `${whatsappLinkBase}?text=${text}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  const chatLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 25,
    message: 'Too many chat messages in a short time. Please wait a moment and try again.',
  });

  const leadLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 8,
    message: 'Too many enquiry submissions from this address. Please try again shortly or message via WhatsApp.',
  });

  const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 15,
    message: 'Too many authentication attempts. Please wait a few minutes before retrying.',
  });

  app.get('/api/health', (_req, res) => {
    res.json(getIntegrationHealth());
  });

  app.get('/api/config', (_req, res) => {
    res.json(getConfig());
  });

  app.post('/api/live/session', chatLimiter, (_req, res) => {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey || geminiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable real-time voice conversations.',
      });
      return;
    }
    const { token, expiresAt } = issueVoiceSessionToken();
    const config = getConfig();
    res.json({
      token,
      expiresAt,
      wsPath: '/api/live',
      voiceName: config.voiceName || 'Zephyr',
    });
  });

  app.post('/api/chat', chatLimiter, async (req, res) => {
    try {
      const body = req.body as Partial<ChatApiRequest> | undefined;
      const message = sanitizeText(body?.message, 2500);
      if (!message) {
        res.status(400).json({ error: 'Please enter a message before sending.' });
        return;
      }

      const languageMode =
        body?.languageMode === 'en' ||
        body?.languageMode === 'ml' ||
        body?.languageMode === 'manglish'
          ? body.languageMode
          : 'auto';

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const history = rawHistory
        .filter(
          (item): item is { role: 'user' | 'assistant'; content: string } =>
            Boolean(item) &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string' &&
            item.content.trim().length > 0
        )
        .slice(-12)
        .map((item) => ({
          role: item.role,
          content: sanitizeText(item.content, 4000),
        }));

      const config = getConfig();
      const result = await generateAssistantReply(
        {
          message,
          history,
          languageMode,
          useLiveSearch: body?.useLiveSearch,
        },
        config
      );

      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach HarisVerse AI right now. Please try again.';
      const statusCode = msg.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(statusCode).json({ error: msg });
    }
  });

  app.post('/api/leads', leadLimiter, async (req, res) => {
    const validation = validateLeadPayload(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({
        error: 'Please review the highlighted fields and try again.',
        errors: validation.errors,
      });
      return;
    }

    const config = getConfig();
    const draftLead: StoredLead = {
      ...validation.data,
      id: `lead_${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
      status: 'new',
      emailNotificationStatus: 'not_configured',
      emailNotificationNote: '',
    };

    const emailResult = await sendLeadEmailNotification(draftLead, config);
    await dispatchOptionalWhatsAppCloudAlert(draftLead);

    const savedLead = createLead({
      ...draftLead,
      emailNotificationStatus: emailResult.status,
      emailNotificationNote: emailResult.note,
    });

    const whatsappPrefillUrl = buildWhatsAppLeadUrl(
      savedLead,
      config.contactDetails.whatsappLinkBase
    );

    res.status(201).json({
      leadId: savedLead.id,
      createdAt: savedLead.createdAt,
      emailNotificationStatus: savedLead.emailNotificationStatus,
      emailNotificationNote: savedLead.emailNotificationNote,
      whatsappPrefillUrl,
    });
  });

  app.post('/api/admin/claim', authLimiter, (req, res) => {
    if (hasEnvAdminPasscode()) {
      res.status(400).json({
        error: 'Admin passcode is managed via server environment variables.',
      });
      return;
    }
    if (isAdminClaimed()) {
      res.status(409).json({
        error: 'Admin access has already been claimed. Please sign in with your passcode.',
      });
      return;
    }
    const passcode = sanitizeText((req.body as Record<string, unknown>)?.passcode, 128);
    if (passcode.length < 8) {
      res.status(400).json({
        error: 'Please choose an admin passcode with at least 8 characters.',
      });
      return;
    }
    const claimed = claimAdminPasscode(passcode);
    if (!claimed) {
      res.status(409).json({ error: 'Unable to claim admin passcode.' });
      return;
    }
    const token = issueAdminToken();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', authLimiter, (req, res) => {
    if (!isAdminClaimed()) {
      res.status(400).json({
        error: 'Admin access has not been claimed yet. Complete first-run setup first.',
      });
      return;
    }
    const passcode = sanitizeText((req.body as Record<string, unknown>)?.passcode, 128);
    if (!passcode || !verifyAdminPasscode(passcode)) {
      res.status(401).json({ error: 'Incorrect admin passcode.' });
      return;
    }
    const token = issueAdminToken();
    res.json({ token });
  });

  app.get('/api/admin/leads', requireAdmin, (_req, res) => {
    res.json({ leads: listLeads() });
  });

  app.patch('/api/admin/leads/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 64);
    const statusRaw = sanitizeText((req.body as Record<string, unknown>)?.status, 24);
    const validStatuses: LeadStatus[] = ['new', 'contacted', 'quoted', 'archived'];
    if (!validStatuses.includes(statusRaw as LeadStatus)) {
      res.status(400).json({ error: 'Invalid lead status.' });
      return;
    }
    const updated = updateLeadStatus(id, statusRaw as LeadStatus);
    if (!updated) {
      res.status(404).json({ error: 'Lead record not found.' });
      return;
    }
    res.json({ lead: updated });
  });

  app.put('/api/admin/config', requireAdmin, (req, res) => {
    const validation = validateConfigUpdate(req.body);
    if (!validation.ok || !validation.config) {
      res.status(400).json({ error: validation.error || 'Invalid configuration.' });
      return;
    }
    const saved = saveConfig(validation.config);
    res.json({ config: saved });
  });

  app.get('/embed.js', (req, res) => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
    const fallbackOrigin = `${protocol}://${host}`;
    const configuredUrl = process.env.APP_URL?.trim();
    const baseUrl =
      configuredUrl && configuredUrl !== 'MY_APP_URL'
        ? configuredUrl.replace(/\/$/, '')
        : fallbackOrigin;

    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(`(function () {
  if (window.__harisverseWidgetLoaded) return;
  window.__harisverseWidgetLoaded = true;

  var baseUrl = ${JSON.stringify(baseUrl)};
  var isOpen = false;

  var root = document.createElement('div');
  root.id = 'harisverse-ai-widget-root';
  root.style.position = 'fixed';
  root.style.bottom = '20px';
  root.style.right = '20px';
  root.style.zIndex = '2147483000';
  root.style.fontFamily = 'system-ui, -apple-system, sans-serif';

  var frame = document.createElement('iframe');
  frame.src = baseUrl + '/widget';
  frame.title = 'HarisVerse AI Assistant';
  frame.setAttribute('allow', 'microphone; clipboard-write');
  frame.style.display = 'none';
  frame.style.width = 'min(410px, calc(100vw - 24px))';
  frame.style.height = 'min(640px, calc(100vh - 104px))';
  frame.style.border = '1px solid rgba(16, 185, 129, 0.25)';
  frame.style.borderRadius = '18px';
  frame.style.boxShadow = '0 24px 60px rgba(0, 0, 0, 0.55)';
  frame.style.backgroundColor = '#0a0a0b';
  frame.style.marginBottom = '12px';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Open HarisVerse AI Digital Marketing Assistant');
  btn.style.width = '60px';
  btn.style.height = '60px';
  btn.style.borderRadius = '9999px';
  btn.style.border = '1px solid rgba(52, 211, 153, 0.45)';
  btn.style.background = 'linear-gradient(135deg, #065f46 0%, #10b981 100%)';
  btn.style.color = '#ffffff';
  btn.style.cursor = 'pointer';
  btn.style.display = 'flex';
  btn.style.alignItems = 'center';
  btn.style.justifyContent = 'center';
  btn.style.marginLeft = 'auto';
  btn.style.boxShadow = '0 12px 30px rgba(6, 78, 59, 0.55)';
  btn.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';

  function setOpen(next) {
    isOpen = next;
    frame.style.display = isOpen ? 'block' : 'none';
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }

  btn.addEventListener('click', function () {
    setOpen(!isOpen);
  });

  window.addEventListener('message', function (event) {
    if (event.origin !== baseUrl) return;
    if (event.data && event.data.type === 'harisverse:close') {
      setOpen(false);
    } else if (event.data && event.data.type === 'harisverse:openFull') {
      window.open(baseUrl + '/ai-assistant', '_blank', 'noopener');
    }
  });

  root.appendChild(frame);
  root.appendChild(btn);
  document.body.appendChild(root);
})();`);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(500).send('Application build output not found. Run npm run build.');
      }
    });
  }

  const httpServer = http.createServer(app);
  attachLiveVoiceWebSocket(httpServer);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`HarisVerse AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HarisVerse AI server:', err);
  process.exit(1);
});
