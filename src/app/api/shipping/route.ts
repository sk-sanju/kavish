import { NextResponse } from 'next/server';
import { getLiveShippingConfig, saveLiveShippingConfig } from '@/lib/serverStore';
import { getAdminSession, isOwner } from '@/lib/adminAuth';
import {
  isSupabaseConfigured,
  fetchSupabaseShippingConfig,
  upsertSupabaseShippingConfig,
} from '@/lib/supabase';
import type { ShippingConfig } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (isSupabaseConfigured) {
      const dbConfig = await fetchSupabaseShippingConfig().catch(() => null);
      if (dbConfig) return NextResponse.json(dbConfig);
    }
    const config = getLiveShippingConfig();
    return NextResponse.json(config);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch shipping configuration' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!isOwner(session)) {
      return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 403 });
    }

    const body = (await request.json()) as Partial<ShippingConfig>;
    const cleanConfig: ShippingConfig = {
      freeShippingThreshold: Number(body.freeShippingThreshold) || 0,
      standardFlatRate: Number(body.standardFlatRate) || 0,
    };

    if (isSupabaseConfigured) {
      await upsertSupabaseShippingConfig(cleanConfig);
    }
    saveLiveShippingConfig(cleanConfig);
    return NextResponse.json({ success: true, source: isSupabaseConfigured ? 'supabase' : 'local', config: cleanConfig });
  } catch {
    return NextResponse.json({ error: 'Failed to save shipping configuration' }, { status: 500 });
  }
}
