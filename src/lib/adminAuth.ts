import crypto from 'crypto';
import { cookies } from 'next/headers';

export type AdminRole = 'owner' | 'staff';

export interface AdminSession {
  email: string;
  name: string;
  role: AdminRole;
  exp: number;
}

export const ADMIN_COOKIE_NAME = 'kavish_admin_session';

function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || process.env.RAZORPAY_KEY_SECRET || 'kavish-local-dev-secret-change-in-prod';
}

function getOwnerCredentials() {
  return {
    email: (process.env.ADMIN_OWNER_EMAIL || 'admin@kavishhandlooms.com').toLowerCase(),
    password: process.env.ADMIN_OWNER_PASSWORD || 'admin123',
    name: process.env.ADMIN_OWNER_NAME || 'Sanjay Suresh',
  };
}

function getStaffAccounts(): Array<{ email: string; password: string; name: string }> {
  const raw = process.env.ADMIN_STAFF_JSON;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function verifyAdminLogin(emailInput: string, passwordInput: string): AdminSession | null {
  const email = (emailInput || '').trim().toLowerCase();
  const password = (passwordInput || '').trim();
  if (!email || !password) return null;

  const owner = getOwnerCredentials();
  // Accept legacy fallback 'admin' ONLY if env ADMIN_OWNER_PASSWORD isn't explicitly set
  const ownerPasswordMatches =
    password === owner.password ||
    (!process.env.ADMIN_OWNER_PASSWORD && password === 'admin');

  if (email === owner.email && ownerPasswordMatches) {
    return {
      email: owner.email,
      name: owner.name,
      role: 'owner',
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
    };
  }

  const staff = getStaffAccounts().find(
    (s) => s.email?.toLowerCase() === email && s.password === password
  );
  if (staff) {
    return {
      email: staff.email.toLowerCase(),
      name: staff.name || 'Staff',
      role: 'staff',
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    };
  }

  return null;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
}

export function createSessionToken(session: AdminSession): string {
  const payloadB64 = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url');
  const signature = signPayload(payloadB64);
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token?: string | null): AdminSession | null {
  if (!token || !token.includes('.')) return null;
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;

  const expected = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as AdminSession;
    if (!parsed || !parsed.email || !parsed.role || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function isOwner(session: AdminSession | null): boolean {
  return !!session && session.role === 'owner';
}
