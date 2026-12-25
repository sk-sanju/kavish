import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getAdminSession,
  verifyAdminLogin,
} from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, session: null });
  }
  return NextResponse.json({
    authenticated: true,
    session: {
      email: session.email,
      name: session.name,
      role: session.role,
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email || '');
    const password = String(body?.password || '');

    const session = verifyAdminLogin(email, password);
    if (!session) {
      return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
    }

    const token = createSessionToken(session);
    const res = NextResponse.json({
      authenticated: true,
      session: {
        email: session.email,
        name: session.name,
        role: session.role,
      },
    });

    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch {
    return NextResponse.json({ error: 'Could not sign in right now.' }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
