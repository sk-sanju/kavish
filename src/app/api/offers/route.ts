import { NextResponse } from 'next/server';
import { getLiveOffers, saveLiveOffers } from '@/lib/serverStore';
import { getAdminSession, isOwner } from '@/lib/adminAuth';
import {
  isSupabaseConfigured,
  fetchSupabaseOffers,
  upsertSupabaseOffer,
} from '@/lib/supabase';
import type { PromoOffer } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (isSupabaseConfigured) {
      const dbOffers = await fetchSupabaseOffers().catch(() => null);
      if (dbOffers) return NextResponse.json(dbOffers);
    }
    const offers = getLiveOffers();
    return NextResponse.json(offers);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch offers' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!isOwner(session)) {
      return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 403 });
    }

    const body = (await request.json()) as PromoOffer;
    if (!body || !body.id || !body.code) {
      return NextResponse.json({ error: 'Invalid offer data' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      await upsertSupabaseOffer(body);
    }

    const currentOffers = getLiveOffers();
    const existingIndex = currentOffers.findIndex(
      (o) => o.id === body.id || o.code.toUpperCase() === body.code.toUpperCase()
    );
    const updatedOffers =
      existingIndex >= 0
        ? currentOffers.map((o) =>
            o.id === body.id || o.code.toUpperCase() === body.code.toUpperCase()
              ? { ...o, ...body }
              : o
          )
        : [body, ...currentOffers];
    saveLiveOffers(updatedOffers);
    return NextResponse.json({ success: true, source: isSupabaseConfigured ? 'supabase' : 'local', offer: body });
  } catch {
    return NextResponse.json({ error: 'Failed to save offer' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getAdminSession();
    if (!isOwner(session)) {
      return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing offer ID' }, { status: 400 });
    }

    const currentOffers = getLiveOffers();
    saveLiveOffers(currentOffers.filter((o) => o.id !== id));
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete offer' }, { status: 500 });
  }
}
