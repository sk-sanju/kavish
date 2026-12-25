import { NextResponse } from 'next/server';
import { getLiveStoreContent, saveLiveStoreContent } from '../../../lib/serverStore';
import { getAdminSession, isOwner } from '../../../lib/adminAuth';
import {
  isSupabaseConfigured,
  fetchSupabaseStoreContent,
  upsertSupabaseStoreContent,
} from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (isSupabaseConfigured) {
      const dbContent = await fetchSupabaseStoreContent().catch(() => null);
      if (dbContent) {
        return NextResponse.json({ success: true, source: 'supabase', content: dbContent });
      }
    }
    const content = getLiveStoreContent();
    return NextResponse.json({ success: true, source: 'local', content });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!isOwner(session)) {
      return NextResponse.json({ success: false, error: 'Owner sign-in required.' }, { status: 403 });
    }

    const body = await request.json();
    const current =
      (isSupabaseConfigured ? await fetchSupabaseStoreContent().catch(() => null) : null) ||
      getLiveStoreContent();
    const updated = { ...current, ...body };

    if (isSupabaseConfigured) {
      await upsertSupabaseStoreContent(updated);
    }
    saveLiveStoreContent(updated);
    return NextResponse.json({ success: true, source: isSupabaseConfigured ? 'supabase' : 'local', content: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
