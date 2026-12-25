import nodemailer from 'nodemailer';
import { POLICY_CONFIG } from '../config/policyConfig';

export interface SendMailResult {
  sent: boolean;
  reason?: string;
  messageId?: string;
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = port === 465 || process.env.SMTP_SECURE === 'true';

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export function getFromAddress(): string {
  const fromEmail = process.env.SMTP_FROM || process.env.SMTP_USER || POLICY_CONFIG.SUPPORT_EMAIL;
  return `"Kavish Handlooms" <${fromEmail}>`;
}

export async function sendMail(opts: {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}): Promise<SendMailResult> {
  if (!isSmtpConfigured()) {
    console.warn('Nodemailer: SMTP_USER / SMTP_PASS not set. Email skipped:', opts.subject);
    return { sent: false, reason: 'SMTP_USER and SMTP_PASS are not configured in .env' };
  }

  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from: getFromAddress(),
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
  });

  return { sent: true, messageId: info.messageId };
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderEmailLayout(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
<head><meta charset="utf-8" /><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:24px;background:#F8F5EF;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#292522;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #E6DFD3;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:20px 24px;background:#641E2B;color:#FFFFFF;">
        <div style="font-size:18px;font-weight:700;letter-spacing:0.5px;">Kavish Handlooms</div>
        <div style="font-size:12px;opacity:0.9;margin-top:2px;">Kuthampully, Thrissur, Kerala</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:14px;line-height:1.6;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 24px;background:#FCFBF8;border-top:1px solid #E6DFD3;font-size:12px;color:#5C554E;">
        Questions? Reply or contact us at
        <a href="mailto:${POLICY_CONFIG.SUPPORT_EMAIL}" style="color:#641E2B;">${POLICY_CONFIG.SUPPORT_EMAIL}</a>
        or WhatsApp ${POLICY_CONFIG.SUPPORT_PHONE}.
      </td>
    </tr>
  </table>
</body>
</html>`;
}
