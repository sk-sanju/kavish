import { NextResponse } from 'next/server';
import { getLiveProducts, saveLiveProducts } from '../../../lib/serverStore';
import { getAdminSession, isOwner } from '../../../lib/adminAuth';
import {
  isSupabaseConfigured,
  fetchSupabaseProducts,
  upsertSupabaseProduct,
  removeSupabaseProduct,
} from '../../../lib/supabase';
import type { Product } from '../../../types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Load live products directly from Supabase database first
    if (isSupabaseConfigured) {
      const dbProducts = await fetchSupabaseProducts();
      if (dbProducts && dbProducts.length > 0) {
        return NextResponse.json({ success: true, source: 'supabase', products: dbProducts });
      }
    }

    // 2. Fallback to local store only if Supabase is unreachable or empty
    const products = getLiveProducts();
    return NextResponse.json({ success: true, source: 'local', products });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
    }

    const body = await request.json();

    // Case 1: Bulk update of all products
    if (Array.isArray(body)) {
      if (isSupabaseConfigured) {
        for (const p of body) {
          if (p && p.id && p.name) {
            await upsertSupabaseProduct(p);
          }
        }
      }
      saveLiveProducts(body);
      return NextResponse.json({ success: true, count: body.length });
    }

    // Case 2: Single product upsert
    const product: Product = body;
    if (!product || !product.name) {
      return NextResponse.json({ success: false, error: 'Product name is required.' }, { status: 400 });
    }

    // Do not allow inline base64 images to be stored in code/JSON
    if (
      Array.isArray(product.images) &&
      product.images.some((img) => typeof img === 'string' && img.startsWith('data:'))
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'Product images must be uploaded to Supabase Storage (database URLs only, not inline base64).',
        },
        { status: 400 }
      );
    }

    // Save to Supabase database first
    if (isSupabaseConfigured) {
      await upsertSupabaseProduct(product);
    }

    // Keep local server cache in sync
    const currentProducts = getLiveProducts();
    const existingIdx = currentProducts.findIndex((p) => p.id === product.id);
    const updatedProducts =
      existingIdx >= 0
        ? currentProducts.map((p) => (p.id === product.id ? product : p))
        : [product, ...currentProducts];
    saveLiveProducts(updatedProducts);

    return NextResponse.json({ success: true, source: isSupabaseConfigured ? 'supabase' : 'local', product });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getAdminSession();
    if (!isOwner(session)) {
      return NextResponse.json(
        { success: false, error: 'Only the owner can delete products.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
    }

    if (isSupabaseConfigured) {
      await removeSupabaseProduct(id);
    }

    const currentProducts = getLiveProducts();
    const updated = currentProducts.filter((p) => p.id !== id);
    saveLiveProducts(updated);
    return NextResponse.json({ success: true, removedId: id });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
