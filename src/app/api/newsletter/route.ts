import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { sendMail, renderEmailLayout, escapeHtml } from '@/lib/mailer';
import { POLICY_CONFIG } from '@/config/policyConfig';

export const dynamic = 'force-dynamic';

const SUBSCRIBERS_FILE = path.join(process.cwd(), 'src', 'data', 'newsletter_subscribers.json');

interface Subscriber {
  email: string;
  subscribedAt: string;
}

function readSubscribers(): Subscriber[] {
  try {
    if (!fs.existsSync(SUBSCRIBERS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(SUBSCRIBERS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSubscribers(list: Subscriber[]) {
  fs.mkdirSync(path.dirname(SUBSCRIBERS_FILE), { recursive: true });
  fs.writeFileSync(SUBSCRIBERS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body?.email || '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const subscribers = readSubscribers();
    const alreadySubscribed = subscribers.some((s) => s.email === email);

    if (!alreadySubscribed) {
      subscribers.unshift({ email, subscribedAt: new Date().toISOString() });
      saveSubscribers(subscribers);
    }

    // Send welcome email via Nodemailer (non-fatal if SMTP isn't configured yet)
    const html = renderEmailLayout(
      'Welcome to Kavish Handlooms',
      `
        <h2 style="margin:0 0 12px;font-size:20px;color:#292522;">Thank you for subscribing</h2>
        <p style="margin:0 0 12px;color:#5C554E;">
          You'll receive updates from Kavish Handlooms on new handwoven Kuthampully sarees, set mundus, shirts and festive releases.
        </p>
        <p style="margin:18px 0 0;">
          <a href="https://kavish.xenotrix.in/shop" style="display:inline-block;padding:10px 18px;background:#641E2B;color:#FFFFFF;text-decoration:none;border-radius:6px;font-weight:600;">
            Browse Collection
          </a>
        </p>
      `
    );

    const welcomeRes = alreadySubscribed
      ? { sent: false, reason: 'Already subscribed' }
      : await sendMail({
          to: email,
          subject: 'Welcome to Kavish Handlooms',
          html,
          text: `Thank you for subscribing to Kavish Handlooms. Browse our collection at https://kavish.xenotrix.in/shop`,
        }).catch((err) => ({ sent: false, reason: err?.message }));

    // Notify owner about new subscriber
    if (!alreadySubscribed) {
      await sendMail({
        to: POLICY_CONFIG.SUPPORT_EMAIL,
        subject: `New newsletter subscriber: ${email}`,
        html: renderEmailLayout(
          'New Subscriber',
          `<p>New newsletter signup: <strong>${escapeHtml(email)}</strong></p>`
        ),
        text: `New newsletter signup: ${email}`,
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      alreadySubscribed,
      emailSent: welcomeRes.sent,
      message: alreadySubscribed
        ? 'You are already subscribed.'
        : 'Thank you for subscribing.',
    });
  } catch (err: any) {
    console.error('Newsletter signup error:', err);
    return NextResponse.json(
      { success: false, error: 'Could not subscribe right now. Please try again.' },
      { status: 500 }
    );
  }
}
