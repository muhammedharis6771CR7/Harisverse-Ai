import type { HarisVerseConfig, StoredLead } from '../src/shared/types.ts';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface EmailDispatchResult {
  status: 'sent' | 'not_configured' | 'failed';
  note: string;
}

export async function sendLeadEmailNotification(
  lead: StoredLead,
  config: HarisVerseConfig
): Promise<EmailDispatchResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();
  const toEmail =
    process.env.OWNER_NOTIFICATION_EMAIL?.trim() ||
    config.leadNotificationSettings.ownerNotificationEmail ||
    config.contactDetails.email;

  if (!apiKey || !fromEmail) {
    return {
      status: 'not_configured',
      note:
        'Automated email delivery is not active yet because RESEND_API_KEY and RESEND_FROM_EMAIL are not configured on the server. Your enquiry is recorded on the server, and you can send it directly via WhatsApp below.',
    };
  }

  const safeSubjectName = lead.fullName.replace(/[\r\n]/g, ' ').slice(0, 60);
  const safeSubjectService = lead.requiredService.replace(/[\r\n]/g, ' ').slice(0, 60);

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0b; color: #f3f5f4; padding: 24px; border: 1px solid #1e2924; border-radius: 12px;">
      <h2 style="color: #10b981; margin-top: 0;">New HarisVerse AI Lead Enquiry</h2>
      <p style="color: #a3b3ac; font-size: 14px;">Submitted on ${escapeHtml(lead.createdAt)} via ${escapeHtml(lead.source)}</p>
      <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
        <tr><td style="padding: 8px 0; color: #9ca3af;">Full Name</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(lead.fullName)}</td></tr>
        <tr><td style="padding: 8px 0; color: #9ca3af;">Business</td><td style="padding: 8px 0;">${escapeHtml(lead.businessName)}</td></tr>
        <tr><td style="padding: 8px 0; color: #9ca3af;">WhatsApp</td><td style="padding: 8px 0;">${escapeHtml(lead.whatsappNumber)}</td></tr>
        <tr><td style="padding: 8px 0; color: #9ca3af;">Email</td><td style="padding: 8px 0;">${escapeHtml(lead.email)}</td></tr>
        <tr><td style="padding: 8px 0; color: #9ca3af;">Service</td><td style="padding: 8px 0; color: #34d399; font-weight: 600;">${escapeHtml(lead.requiredService)}</td></tr>
        <tr><td style="padding: 8px 0; color: #9ca3af;">Website</td><td style="padding: 8px 0;">${escapeHtml(lead.businessWebsite || 'Not provided')}</td></tr>
        <tr><td style="padding: 8px 0; color: #9ca3af;">Language</td><td style="padding: 8px 0;">${escapeHtml(lead.languageDetected || 'en')}</td></tr>
      </table>
      <div style="margin-top: 16px; padding: 14px; background: #111614; border-radius: 8px; border: 1px solid #1e2924;">
        <div style="font-size: 12px; color: #9ca3af; margin-bottom: 6px;">Customer Main Goal</div>
        <div style="white-space: pre-wrap; line-height: 1.5;">${escapeHtml(lead.mainGoal)}</div>
      </div>
    </div>
  `;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: lead.email,
        subject: `HarisVerse Enquiry: ${safeSubjectName} – ${safeSubjectService}`,
        html,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return {
        status: 'failed',
        note: `Email service returned ${response.status}. ${errorText.slice(0, 140)} Please use the WhatsApp fallback below to connect immediately.`,
      };
    }

    return {
      status: 'sent',
      note: `Enquiry email notification sent to ${toEmail}.`,
    };
  } catch (err) {
    return {
      status: 'failed',
      note: `Email delivery could not complete (${err instanceof Error ? err.message : 'network error'}). Please use the WhatsApp option below.`,
    };
  }
}

export async function dispatchOptionalWhatsAppCloudAlert(
  lead: StoredLead
): Promise<{ attempted: boolean; delivered: boolean; note: string }> {
  const token = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) {
    return {
      attempted: false,
      delivered: false,
      note: 'WhatsApp Business Cloud API is optional and not configured; using click-to-chat workflow.',
    };
  }

  try {
    const ownerNumber = '919745217431';
    const textBody = `New HarisVerse Enquiry\nName: ${lead.fullName}\nBusiness: ${lead.businessName}\nWhatsApp: ${lead.whatsappNumber}\nService: ${lead.requiredService}\nGoal: ${lead.mainGoal}`;

    const resp = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: ownerNumber,
          type: 'text',
          text: { body: textBody.slice(0, 1024) },
        }),
      }
    );

    if (!resp.ok) {
      return {
        attempted: true,
        delivered: false,
        note: `WhatsApp Cloud API returned status ${resp.status}.`,
      };
    }

    return {
      attempted: true,
      delivered: true,
      note: 'WhatsApp Cloud API alert dispatched.',
    };
  } catch (err) {
    return {
      attempted: true,
      delivered: false,
      note: err instanceof Error ? err.message : 'WhatsApp Cloud API error.',
    };
  }
}
