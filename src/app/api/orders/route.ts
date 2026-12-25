import { NextResponse } from 'next/server';
import { getLiveOrders, saveLiveOrders, getOrderById } from '@/lib/serverStore';
import { getAdminSession, isOwner } from '@/lib/adminAuth';
import type { Order } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const tracking = searchParams.get('tracking');

    // Public single-order lookup for customer order tracking
    if (id || tracking) {
      const order = getOrderById((id || tracking)!);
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

    const currentOrders = getLiveOrders();
    const existingIndex = currentOrders.findIndex((o) => o.id === body.id);

    // Updating an existing order requires an admin/staff session on the server
    if (existingIndex >= 0) {
      const session = await getAdminSession();
      if (!session) {
        return NextResponse.json({ error: 'Sign in to update orders.' }, { status: 401 });
      }

      const prevOrder = currentOrders[existingIndex];
      const wantsRefund =
        body.paymentStatus === 'Refunded' && prevOrder.paymentStatus !== 'Refunded';
      if (wantsRefund && !isOwner(session)) {
        return NextResponse.json(
          { error: 'Only the owner can process refunds.' },
          { status: 403 }
        );
      }

      const updatedOrders = currentOrders.map((o) =>
        o.id === body.id ? { ...o, ...body } : o
      );
      saveLiveOrders(updatedOrders);
      return NextResponse.json({ success: true, order: { ...prevOrder, ...body } });
    }

    // Creating a new order from customer checkout remains allowed
    const updatedOrders = [body, ...currentOrders];
    saveLiveOrders(updatedOrders);
    return NextResponse.json({ success: true, order: body });
  } catch {
    return NextResponse.json({ error: 'Failed to save order' }, { status: 500 });
  }
}
