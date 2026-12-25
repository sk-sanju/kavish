import { NextResponse } from 'next/server';
import { getLiveOrders, saveLiveOrders, getOrderById } from '@/lib/serverStore';
import { getAdminSession, isOwner } from '@/lib/adminAuth';
import {
  isSupabaseConfigured,
  fetchSupabaseOrders,
  fetchSupabaseOrderById,
  upsertSupabaseOrder,
} from '@/lib/supabase';
import type { Order } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const tracking = searchParams.get('tracking');

    // Public single-order lookup for customer order tracking (Supabase first)
    if (id || tracking) {
      const lookup = (id || tracking)!;
      if (isSupabaseConfigured) {
        const dbOrder = await fetchSupabaseOrderById(lookup).catch(() => null);
        if (dbOrder) return NextResponse.json(dbOrder);
      }
      const order = getOrderById(lookup);
      if (!order) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }
      return NextResponse.json(order);
    }

    // Listing all orders requires authenticated admin or staff session
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Sign in as staff or owner to view orders.' }, { status: 401 });
    }

    if (isSupabaseConfigured) {
      const dbOrders = await fetchSupabaseOrders().catch(() => null);
      if (dbOrders) return NextResponse.json(dbOrders);
    }

    const orders = getLiveOrders();
    return NextResponse.json(orders);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Order;
    if (!body || !body.id) {
      return NextResponse.json({ error: 'Invalid order data' }, { status: 400 });
    }

    // Check existing order in Supabase first, then local backup
    let existingOrder: Order | null = null;
    if (isSupabaseConfigured) {
      existingOrder = await fetchSupabaseOrderById(body.id).catch(() => null);
    }
    const currentOrders = getLiveOrders();
    const existingIndex = currentOrders.findIndex((o) => o.id === body.id);
    if (!existingOrder && existingIndex >= 0) {
      existingOrder = currentOrders[existingIndex];
    }

    // Updating an existing order requires an admin/staff session on the server
    if (existingOrder) {
      const session = await getAdminSession();
      if (!session) {
        return NextResponse.json({ error: 'Sign in to update orders.' }, { status: 401 });
      }

      const wantsRefund =
        body.paymentStatus === 'Refunded' && existingOrder.paymentStatus !== 'Refunded';
      if (wantsRefund && !isOwner(session)) {
        return NextResponse.json(
          { error: 'Only the owner can process refunds.' },
          { status: 403 }
        );
      }

      const merged = { ...existingOrder, ...body };
      if (isSupabaseConfigured) {
        await upsertSupabaseOrder(merged);
      }
      const updatedOrders =
        existingIndex >= 0
          ? currentOrders.map((o) => (o.id === body.id ? merged : o))
          : [merged, ...currentOrders];
      saveLiveOrders(updatedOrders);
      return NextResponse.json({ success: true, source: isSupabaseConfigured ? 'supabase' : 'local', order: merged });
    }

    // Creating a new order from customer checkout — store in Supabase database
    if (isSupabaseConfigured) {
      await upsertSupabaseOrder(body);
    }
    saveLiveOrders([body, ...currentOrders]);
    return NextResponse.json({ success: true, source: isSupabaseConfigured ? 'supabase' : 'local', order: body });
  } catch {
    return NextResponse.json({ error: 'Failed to save order' }, { status: 500 });
  }
}
