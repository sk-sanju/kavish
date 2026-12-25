import { NextResponse } from 'next/server';
import { getLiveCategories, saveLiveCategories } from '../../../lib/serverStore';
import { getAdminSession, isOwner } from '../../../lib/adminAuth';
import {
  isSupabaseConfigured,
  fetchSupabaseCategories,
  upsertSupabaseCategory,
  syncAllSupabaseCategories,
  removeSupabaseCategory,
} from '../../../lib/supabase';
import type { CategoryItem } from '../../../types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (isSupabaseConfigured) {
      const dbCats = await fetchSupabaseCategories().catch(() => null);
      if (dbCats && dbCats.length > 0) {
        return NextResponse.json({ success: true, source: 'supabase', categories: dbCats });
      }
    }
    const categories = getLiveCategories();
    return NextResponse.json({ success: true, source: 'local', categories });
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

    if (Array.isArray(body)) {
      if (isSupabaseConfigured) {
        await syncAllSupabaseCategories(body);
      }
      saveLiveCategories(body);
      return NextResponse.json({ success: true, categories: body });
    }

    const category: CategoryItem = body;
    if (!category || !category.name) {
      return NextResponse.json({ success: false, error: 'Category name is required.' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      await upsertSupabaseCategory(category);
    }

    const currentCategories = getLiveCategories();
    const existingIdx = currentCategories.findIndex((c) => c.id === category.id);
    const updatedCategories =
      existingIdx >= 0
        ? currentCategories.map((c) => (c.id === category.id ? category : c))
        : [category, ...currentCategories];
    saveLiveCategories(updatedCategories);
    return NextResponse.json({ success: true, category });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getAdminSession();
    if (!isOwner(session)) {
      return NextResponse.json({ success: false, error: 'Owner sign-in required.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Category ID required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      await removeSupabaseCategory(id);
    }

    const currentCategories = getLiveCategories();
    saveLiveCategories(currentCategories.filter((c) => c.id !== id));
    return NextResponse.json({ success: true, removedId: id });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
