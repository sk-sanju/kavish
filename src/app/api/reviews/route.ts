import { NextResponse } from 'next/server';
import { getLiveReviews, saveLiveReviews } from '@/lib/serverStore';
import { getAdminSession, isOwner } from '@/lib/adminAuth';
import {
  isSupabaseConfigured,
  fetchSupabaseReviews,
  upsertSupabaseReview,
} from '@/lib/supabase';
import type { Review } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    let reviews: Review[] = [];
    if (isSupabaseConfigured) {
      const dbReviews = await fetchSupabaseReviews().catch(() => null);
      if (dbReviews) reviews = dbReviews;
      else reviews = getLiveReviews();
    } else {
      reviews = getLiveReviews();
    }

    if (productId) {
      return NextResponse.json(reviews.filter((r) => r.productId === productId));
    }
    return NextResponse.json(reviews);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Review;
    if (!body || !body.id) {
      return NextResponse.json({ error: 'Invalid review data' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      await upsertSupabaseReview(body);
    }

    const currentReviews = getLiveReviews();
    const existingIndex = currentReviews.findIndex((r) => r.id === body.id);
    const updatedReviews =
      existingIndex >= 0
        ? currentReviews.map((r) => (r.id === body.id ? { ...r, ...body } : r))
        : [body, ...currentReviews];
    saveLiveReviews(updatedReviews);
    return NextResponse.json({ success: true, source: isSupabaseConfigured ? 'supabase' : 'local', review: body });
  } catch {
    return NextResponse.json({ error: 'Failed to save review' }, { status: 500 });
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
      return NextResponse.json({ error: 'Missing review ID' }, { status: 400 });
    }

    const currentReviews = getLiveReviews();
    saveLiveReviews(currentReviews.filter((r) => r.id !== id));
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 });
  }
}
