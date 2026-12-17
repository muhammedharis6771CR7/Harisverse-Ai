import type { Request, Response, NextFunction } from 'express';
import type { HarisVerseConfig, LeadSubmissionInput } from '../src/shared/types.ts';

export function sanitizeText(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isValidWhatsAppNumber(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-().]/g, '');
  return /^\+[1-9]\d{6,14}$/.test(cleaned);
}

export function normalizeWebsiteUrl(url: string): { valid: boolean; normalized: string } {
  const trimmed = sanitizeText(url, 300);
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, normalized: '' };
    }
    if (!parsed.hostname.includes('.')) {
      return { valid: false, normalized: '' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, normalized: '' };
  }
}

export function validateLeadPayload(raw: unknown): {
  ok: boolean;
  errors: Record<string, string>;
  data?: LeadSubmissionInput;
} {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: { form: 'Invalid request body.' } };
  }
  const body = raw as Record<string, unknown>;

  const fullName = sanitizeText(body.fullName, 120);
  const businessName = sanitizeText(body.businessName, 160);
  const whatsappNumber = sanitizeText(body.whatsappNumber, 32);
  const email = sanitizeText(body.email, 254).toLowerCase();
  const requiredService = sanitizeText(body.requiredService, 140);
  const rawWebsite = sanitizeText(body.businessWebsite, 300);
  const mainGoal = sanitizeText(body.mainGoal, 1500);
  const consentGiven = body.consentGiven === true;
  const sourceRaw = sanitizeText(body.source, 30);
  const source =
    sourceRaw === 'widget' || sourceRaw === 'full_page' || sourceRaw === 'contact_form'
      ? sourceRaw
      : 'contact_form';
  const languageDetected = sanitizeText(body.languageDetected, 24) || 'en';

  const errors: Record<string, string> = {};

  if (fullName.length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (businessName.length < 2) {
    errors.businessName = 'Please enter your business or personal brand name.';
  }
  if (!isValidWhatsAppNumber(whatsappNumber)) {
    errors.whatsappNumber =
      'Please enter a valid WhatsApp number with country code (e.g., +919745217431).';
  }
  if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (requiredService.length < 2) {
    errors.requiredService = 'Please select or specify the required service.';
  }
  const websiteCheck = normalizeWebsiteUrl(rawWebsite);
  if (!websiteCheck.valid) {
    errors.businessWebsite =
      'Please enter a valid website URL (e.g., https://example.com) or leave this optional field blank.';
  }
  if (mainGoal.length < 8) {
    errors.mainGoal = 'Please describe your main marketing goal (at least 8 characters).';
  }
  if (!consentGiven) {
    errors.consentGiven =
      'Please confirm your consent to share these details with Muhammed Haris.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      fullName,
      businessName,
      whatsappNumber: whatsappNumber.replace(/[\s\-().]/g, ''),
      email,
      requiredService,
      businessWebsite: websiteCheck.normalized || undefined,
      mainGoal,
      consentGiven: true,
      source,
      languageDetected,
    },
  };
}

export function validateConfigUpdate(raw: unknown): {
  ok: boolean;
  error?: string;
  config?: HarisVerseConfig;
} {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Configuration payload must be a JSON object.' };
  }
  const c = raw as HarisVerseConfig;
  if (
    !c.businessProfile ||
    !c.contactDetails ||
    !c.languagePreferences ||
    !Array.isArray(c.ctaOptions) ||
    !c.leadNotificationSettings ||
    typeof c.aiSystemInstructions !== 'string' ||
    !Array.isArray(c.services) ||
    c.services.length === 0
  ) {
    return { ok: false, error: 'Missing required configuration sections or services.' };
  }
  if (!isValidEmail(c.contactDetails.email)) {
    return { ok: false, error: 'Contact email address is invalid.' };
  }
  if (!isValidEmail(c.leadNotificationSettings.ownerNotificationEmail)) {
    return { ok: false, error: 'Owner notification email address is invalid.' };
  }
  return { ok: true, config: c };
}

interface RateBucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message: string;
}) {
  const buckets = new Map<string, RateBucket>();

  return function rateLimitMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    if (buckets.size > 2000) {
      for (const [key, bucket] of buckets.entries()) {
        if (bucket.resetAt <= now) {
          buckets.delete(key);
        }
      }
    }

    const existing = buckets.get(ip);
    if (!existing || existing.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: options.message,
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    existing.count += 1;
    next();
  };
}
