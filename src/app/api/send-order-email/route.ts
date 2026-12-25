import { NextResponse } from 'next/server';
import { POLICY_CONFIG } from '../../../config/policyConfig';
import { sendMail, renderEmailLayout, escapeHtml } from '../../../lib/mailer';

export const dynamic = 'force-dynamic';

const AUTHORIZED_ADMIN_EMAILS = new Set([
  POLICY_CONFIG.ADMIN_NOTIFICATION_EMAIL.toLowerCase(),
  POLICY_CONFIG.SUPPORT_EMAIL.toLowerCase(),
  'sanjayskpy7@gmail.com',
  'kavishlooms@gmail.com',
  'admin@kavishhandlooms.com',
]);

function formatINR(value: unknown): string {
  const num = Number(value) || 0;
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { order, targetEmail, type = 'confirmation' } = body;

    if (!order || typeof order !== 'object' || !order.id) {
      return NextResponse.json({ error: 'Missing or invalid order details' }, { status: 400 });
    }

    if (typeof order.total !== 'number' || Number.isNaN(order.total) || order.total < 0) {
      return NextResponse.json({ error: 'Invalid order total amount' }, { status: 400 });
    }

    if (!Array.isArray(order.items) || order.items.length === 0) {
      return NextResponse.json({ error: 'Order must contain at least one item' }, { status: 400 });
    }

    // Prevent open relay: only allow authorized store emails or the order's customer email
    let recipientEmail: string = POLICY_CONFIG.SUPPORT_EMAIL;
    if (targetEmail && typeof targetEmail === 'string') {
      const cleanTarget = targetEmail.trim().toLowerCase();
      const customerEmail = (order.shippingAddress?.email || '').trim().toLowerCase();
      if (AUTHORIZED_ADMIN_EMAILS.has(cleanTarget) || (customerEmail && cleanTarget === customerEmail)) {
        recipientEmail = cleanTarget;
      } else {
        return NextResponse.json(
          { error: 'Unauthorized email target recipient.' },
          { status: 403 }
        );
      }
    }

    const orderId = escapeHtml(order.id);
    const customerName = escapeHtml(order.shippingAddress?.name || 'Customer');
    const addr = order.shippingAddress || {};

    if (type === 'status_update') {
      const status = escapeHtml(order.status || 'Updated');
      const tracking = order.trackingNumber ? escapeHtml(order.trackingNumber) : '';
      const courier = order.courierProvider ? escapeHtml(order.courierProvider) : '';

      const html = renderEmailLayout(
        `Order ${orderId} — ${status}`,
        `
          <h2 style="margin:0 0 8px;font-size:20px;color:#292522;">Order update: ${status}</h2>
          <p style="margin:0 0 14px;color:#5C554E;">Hello ${customerName}, here is the latest update on your order <strong>${orderId}</strong>.</p>
          <div style="background:#F8F5EF;border:1px solid #E6DFD3;border-radius:8px;padding:14px;margin-bottom:16px;">
            <div><strong>Status:</strong> ${status}</div>
            ${tracking ? `<div style="margin-top:6px;"><strong>Tracking number:</strong> ${tracking}${courier ? ` (${courier})` : ''}</div>` : ''}
          </div>
          <p style="margin:18px 0 0;">
            <a href="https://kavish.xenotrix.in/track-order" style="display:inline-block;padding:10px 18px;background:#641E2B;color:#FFFFFF;text-decoration:none;border-radius:6px;font-weight:600;">
              Track Order
            </a>
          </p>
        `
      );

      const mailRes = await sendMail({
        to: recipientEmail,
        subject: `Order ${order.id} update — ${order.status || 'Updated'}`,
        html,
        text: `Hello ${order.shippingAddress?.name || 'Customer'}, your order ${order.id} status is now ${order.status}.${order.trackingNumber ? ` Tracking: ${order.trackingNumber}` : ''}`,
      });

      return NextResponse.json({
        success: true,
        emailSent: mailRes.sent,
        reason: mailRes.reason,
        messageId: mailRes.messageId,
      });
    }

    // Default: Order Confirmation email
    const itemsRows = order.items
      .slice(0, 50)
      .map((item: any) => {
        const name = escapeHtml(item.product?.name || item.name || 'Item');
        const qty = Number(item.quantity) || 1;
        const size = escapeHtml(item.size || 'Free Size');
        const lineTotal = formatINR((Number(item.price) || 0) * qty);
        return `
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #E6DFD3;">
              <strong>${name}</strong><br/>
              <span style="color:#5C554E;font-size:12px;">Size: ${size} • Qty: ${qty}</span>
            </td>
            <td style="padding:8px 0;border-bottom:1px solid #E6DFD3;text-align:right;white-space:nowrap;">${lineTotal}</td>
          </tr>`;
      })
      .join('');

    const html = renderEmailLayout(
      `Order Confirmed — ${orderId}`,
      `
        <h2 style="margin:0 0 8px;font-size:20px;color:#292522;">Order confirmed</h2>
        <p style="margin:0 0 16px;color:#5C554E;">
          Hello ${customerName}, thank you for shopping with Kavish Handlooms. Your order <strong>${orderId}</strong> has been received.
        </p>
        <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:16px;">
          ${itemsRows}
        </table>
        <table width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;margin-bottom:18px;">
          <tr>
            <td style="padding:3px 0;color:#5C554E;">Subtotal</td>
            <td style="padding:3px 0;text-align:right;">${formatINR(order.subtotal || order.total)}</td>
          </tr>
          ${order.discount ? `<tr><td style="padding:3px 0;color:#5C554E;">Discount</td><td style="padding:3px 0;text-align:right;">-${formatINR(order.discount)}</td></tr>` : ''}
          <tr>
            <td style="padding:3px 0;color:#5C554E;">Delivery</td>
            <td style="padding:3px 0;text-align:right;">${Number(order.shippingFee) === 0 ? 'Free' : formatINR(order.shippingFee)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0 0;border-top:1px solid #292522;font-weight:700;">Total (incl. GST)</td>
            <td style="padding:8px 0 0;border-top:1px solid #292522;font-weight:700;text-align:right;">${formatINR(order.total)}</td>
          </tr>
        </table>
        <div style="background:#F8F5EF;border:1px solid #E6DFD3;border-radius:8px;padding:12px 14px;font-size:13px;color:#292522;">
          <strong>Shipping address:</strong><br/>
          ${customerName}<br/>
          ${escapeHtml(addr.street || '')}<br/>
          ${escapeHtml(addr.city || '')}, ${escapeHtml(addr.state || '')} ${escapeHtml(addr.pincode || '')}<br/>
          Phone: ${escapeHtml(addr.phone || '')}
        </div>
        <p style="margin:18px 0 0;">
          <a href="https://kavish.xenotrix.in/track-order" style="display:inline-block;padding:10px 18px;background:#641E2B;color:#FFFFFF;text-decoration:none;border-radius:6px;font-weight:600;">
            Track Order
          </a>
        </p>
      `
    );

    const mailRes = await sendMail({
      to: recipientEmail,
      subject: `Order Confirmed — ${order.id} (${formatINR(order.total)})`,
      html,
      text: `Thank you for your order ${order.id} (${formatINR(order.total)}). Track it at https://kavish.xenotrix.in/track-order`,
    });

    return NextResponse.json({
      success: true,
      emailSent: mailRes.sent,
      reason: mailRes.reason,
      messageId: mailRes.messageId,
      message: mailRes.sent ? 'Order email sent via Nodemailer.' : mailRes.reason,
    });
  } catch (error: any) {
    console.error('Email dispatch error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to dispatch email' },
      { status: 500 }
    );
  }
}
