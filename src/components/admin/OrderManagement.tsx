'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  X,
  Printer,
  MessageCircle,
  Truck,
  Check,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAdmin } from '../../context/AdminContext';
import { useProducts } from '../../context/ProductContext';
import {
  formatRupees,
  formatIndianDate,
  formatIndianDateTime,
  buildWhatsAppOrderUrl,
} from '../../utils/adminFormat';
import type { Order, OrderStatus, PaymentStatus, OrderTimelineEntry } from '../../types';

interface OrderManagementProps {
  isOwnerRole?: boolean;
}

const STATUS_TABS: Array<{ id: string; label: string }> = [
  { id: 'to-pack', label: 'Orders to pack' },
  { id: 'all', label: 'All orders' },
  { id: 'Shipped', label: 'Shipped' },
  { id: 'Delivered', label: 'Delivered' },
  { id: 'Cancelled', label: 'Cancelled' },
];

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = ['Pending', 'Paid', 'Failed', 'Refunded'];

function statusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Pending':
    case 'Confirmed':
      return 'bg-[#F8F5EF] text-[#641E2B] border-[#641E2B]/30';
    case 'Processing':
      return 'bg-[#FDF4E3] text-[#7A5618] border-[#B99A61]/50';
    case 'Shipped':
    case 'Out for Delivery':
      return 'bg-[#EEF3F8] text-[#23486B] border-[#23486B]/25';
    case 'Delivered':
      return 'bg-[#ECF4EF] text-[#23533A] border-[#23533A]/25';
    case 'Cancelled':
      return 'bg-[#F9EDED] text-[#7F1D1D] border-[#7F1D1D]/25';
    default:
      return 'bg-[#F8F5EF] text-[#5C554E] border-[#E6DFD3]';
  }
}

function paymentBadgeClass(status?: PaymentStatus): string {
  switch (status) {
    case 'Paid':
      return 'text-[#23533A]';
    case 'Failed':
    case 'Refunded':
      return 'text-[#7F1D1D]';
    default:
      return 'text-[#7A5618]';
  }
}

function openPrintableDocument(order: Order, type: 'invoice' | 'packing-slip') {
  const isInvoice = type === 'invoice';
  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #e6dfd3;">
          <strong>${item.product?.name || 'Item'}</strong><br/>
          <span style="color:#5c554e;font-size:12px;">Size: ${item.size || 'Free Size'} • Colour: ${item.color?.name || '—'}</span>
        </td>
        <td style="padding:8px;border-bottom:1px solid #e6dfd3;text-align:right;">${item.quantity}</td>
        ${
          isInvoice
            ? `<td style="padding:8px;border-bottom:1px solid #e6dfd3;text-align:right;">₹${Math.round(
                item.price
              ).toLocaleString('en-IN')}</td>
               <td style="padding:8px;border-bottom:1px solid #e6dfd3;text-align:right;">₹${Math.round(
                 item.price * item.quantity
               ).toLocaleString('en-IN')}</td>`
            : ''
        }
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${isInvoice ? 'Invoice' : 'Packing Slip'} — ${order.id}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #292522; margin: 32px; font-size: 14px; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .meta { color: #5c554e; font-size: 12px; margin-bottom: 20px; }
    .grid { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th { text-align: left; font-size: 12px; text-transform: uppercase; color: #5c554e; padding: 8px; border-bottom: 2px solid #292522; }
    .totals { margin-top: 16px; margin-left: auto; width: 260px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .grand { font-weight: 700; border-top: 1px solid #292522; padding-top: 8px; margin-top: 4px; }
    @media print { button { display: none; } body { margin: 16px; } }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;">
    <div>
      <h1>Kavish Handlooms</h1>
      <div class="meta">Kuthampully, Thrissur, Kerala 680594 • +91 9539251789 • kavishlooms@gmail.com</div>
    </div>
    <div style="text-align:right;">
      <strong>${isInvoice ? 'TAX INVOICE' : 'PACKING SLIP'}</strong>
      <div class="meta">${order.invoiceId || order.id}<br/>${formatIndianDate(order.date)}</div>
    </div>
  </div>
  <div class="grid">
    <div>
      <div style="font-size:11px;text-transform:uppercase;color:#5c554e;margin-bottom:4px;">Ship to</div>
      <strong>${order.shippingAddress.name}</strong><br/>
      ${order.shippingAddress.street}<br/>
      ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.pincode}<br/>
      Phone: ${order.shippingAddress.phone}
    </div>
    <div style="text-align:right;">
      <div style="font-size:11px;text-transform:uppercase;color:#5c554e;margin-bottom:4px;">Order details</div>
      Order: <strong>${order.id}</strong><br/>
      ${order.trackingNumber ? `Tracking: <strong>${order.trackingNumber}</strong>` : ''}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th style="text-align:right;">Qty</th>
        ${isInvoice ? '<th style="text-align:right;">Price</th><th style="text-align:right;">Total</th>' : ''}
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  ${
    isInvoice
      ? `<div class="totals">
          <div><span>Subtotal</span><span>₹${Math.round(order.subtotal || order.total).toLocaleString('en-IN')}</span></div>
          ${order.discount ? `<div><span>Discount</span><span>-₹${Math.round(order.discount).toLocaleString('en-IN')}</span></div>` : ''}
          <div><span>Delivery</span><span>${order.shippingFee ? `₹${Math.round(order.shippingFee).toLocaleString('en-IN')}` : 'Free'}</span></div>
          <div class="grand"><span>Total (incl. GST)</span><span>₹${Math.round(order.total).toLocaleString('en-IN')}</span></div>
        </div>`
      : `<p style="margin-top:24px;color:#5c554e;font-size:12px;">Packed by: ___________________ &nbsp;&nbsp; Date: ___________________</p>`
  }
  <p style="margin-top:24px;"><button onclick="window.print()">Print</button></p>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=820,height=700');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}

export const OrderManagement: React.FC<OrderManagementProps> = ({ isOwnerRole = true }) => {
  const { adminOrders, user, updateOrder, adminProfile } = useAuth();
  const { restoreInventoryForOrder } = useProducts();
  const { addAuditLog } = useAdmin();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusTab, setStatusTab] = useState<string>('to-pack');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<OrderStatus>('Shipped');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [editingStatus, setEditingStatus] = useState<OrderStatus>('Processing');
  const [editingPaymentStatus, setEditingPaymentStatus] = useState<PaymentStatus>('Pending');
  const [courierInput, setCourierInput] = useState('');
  const [awbInput, setAwbInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const allOrders: Order[] = adminOrders.length > 0 ? adminOrders : user.orders;

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const digitsQ = searchTerm.replace(/\D/g, '');

    return allOrders.filter((o) => {
      // Status tab
      if (statusTab === 'to-pack') {
        if (o.status !== 'Pending' && o.status !== 'Confirmed' && o.status !== 'Processing') {
          return false;
        }
      } else if (statusTab !== 'all' && o.status !== statusTab) {
        return false;
      }

      // Search by name, phone, or order ID
      if (!q) return true;
      const phoneDigits = (o.shippingAddress?.phone || '').replace(/\D/g, '');
      return (
        o.id.toLowerCase().includes(q) ||
        (o.invoiceId || '').toLowerCase().includes(q) ||
        (o.shippingAddress?.name || '').toLowerCase().includes(q) ||
        (digitsQ.length >= 3 && phoneDigits.includes(digitsQ))
      );
    });
  }, [allOrders, searchTerm, statusTab]);

  const toPackCount = allOrders.filter(
    (o) => o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing'
  ).length;

  const allVisibleSelected =
    filteredOrders.length > 0 && filteredOrders.every((o) => selectedIds.includes(o.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredOrders.map((o) => o.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openOrder = (order: Order) => {
    setActiveOrder(order);
    setEditingStatus(order.status);
    setEditingPaymentStatus(order.paymentStatus || 'Pending');
    setCourierInput(order.courierProvider || 'DTDC / India Post');
    setAwbInput(order.trackingNumber || '');
    setFeedback(null);
  };

  const persistOrderUpdate = async (
    order: Order,
    nextStatus: OrderStatus,
    nextPayment: PaymentStatus,
    nextCourier?: string,
    nextAwb?: string
  ) => {
    const prevStatus = order.status;
    const prevPayment = order.paymentStatus || 'Pending';

    const staffName = adminProfile?.name || 'Admin';
    const entry: OrderTimelineEntry = {
      id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      previousStatus: prevStatus,
      newStatus: nextStatus,
      timestamp: new Date().toISOString(),
      staffName,
      remarks: nextAwb ? `Tracking added: ${nextAwb}${nextCourier ? ` (${nextCourier})` : ''}` : undefined,
    };

    const updated: Order = {
      ...order,
      status: nextStatus,
      paymentStatus: nextPayment,
      courierProvider: nextCourier !== undefined ? nextCourier : order.courierProvider,
      trackingNumber: nextAwb !== undefined ? nextAwb : order.trackingNumber,
      timeline: [...(order.timeline || []), entry],
    };

    // Restore stock once if transitioning to Cancelled or Refunded
    if (
      (nextStatus === 'Cancelled' || nextPayment === 'Refunded') &&
      prevStatus !== 'Cancelled' &&
      prevPayment !== 'Refunded'
    ) {
      restoreInventoryForOrder(order.items);
    }

    // Save locally via context
    updateOrder(updated);

    // Log audit trail
    addAuditLog({
      adminName: staffName,
      adminRole: isOwnerRole ? 'Owner' : 'Staff',
      action: `${order.id}: ${prevStatus} → ${nextStatus}${nextPayment !== prevPayment ? ` (Payment: ${prevPayment} → ${nextPayment})` : ''}`,
      entity: 'Order',
      entityId: order.id,
      previousValue: prevStatus,
      newValue: nextStatus,
    });

    // Sync to server (enforces auth & owner-only refund rule)
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Server rejected this update.');
    }

    // Send status update email via Nodemailer if customer email exists
    const customerEmail = (updated.shippingAddress as any)?.email;
    if (customerEmail && (nextStatus !== prevStatus || (nextAwb && nextAwb !== order.trackingNumber))) {
      fetch('/api/send-order-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order: updated,
          targetEmail: customerEmail,
          type: 'status_update',
        }),
      }).catch(() => {});
    }

    return updated;
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;

    const prevPayment = activeOrder.paymentStatus || 'Pending';
    const isCancelling = editingStatus === 'Cancelled' && activeOrder.status !== 'Cancelled';
    const isRefunding = editingPaymentStatus === 'Refunded' && prevPayment !== 'Refunded';

    if (isRefunding && !isOwnerRole) {
      setFeedback({ type: 'err', text: 'Only the owner can mark an order as refunded.' });
      return;
    }

    if (isCancelling && !window.confirm(`Cancel order ${activeOrder.id}? Stock will be added back.`)) {
      return;
    }

    if (isRefunding && !window.confirm(`Mark order ${activeOrder.id} as Refunded (${formatRupees(activeOrder.total)})?`)) {
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    try {
      const updated = await persistOrderUpdate(
        activeOrder,
        editingStatus,
        editingPaymentStatus,
        courierInput.trim(),
        awbInput.trim()
      );
      setActiveOrder(updated);
      setFeedback({ type: 'ok', text: `Saved order ${updated.id}.` });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Could not save order update.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleBulkUpdate = async () => {
    if (selectedIds.length === 0) return;

    if (
      bulkStatus === 'Cancelled' &&
      !window.confirm(`Cancel ${selectedIds.length} selected order(s)? Stock will be added back.`)
    ) {
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    try {
      const targets = allOrders.filter((o) => selectedIds.includes(o.id));
      for (const order of targets) {
        await persistOrderUpdate(order, bulkStatus, order.paymentStatus || 'Pending');
      }
      setSelectedIds([]);
      setFeedback({
        type: 'ok',
        text: `Updated ${targets.length} ${targets.length === 1 ? 'order' : 'orders'} to ${bulkStatus}.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Some orders could not be updated.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-[#292522]">Orders</h1>
          <p className="text-sm text-[#5C554E]">
            {toPackCount === 0
              ? 'No orders to pack right now.'
              : `${toPackCount} ${toPackCount === 1 ? 'order' : 'orders'} waiting to be packed.`}
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#5C554E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, phone or order ID"
            aria-label="Search orders by name, phone or order ID"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#E6DFD3] rounded-md text-[#292522] placeholder-[#5C554E] focus:outline-none focus:border-[#641E2B]"
          />
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-3.5 py-2.5 rounded-md border text-sm flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[#ECF4EF] border-[#23533A]/25 text-[#23533A]'
              : 'bg-[#F9EDED] border-[#7F1D1D]/25 text-[#7F1D1D]'
          }`}
        >
          {feedback.type === 'ok' ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E6DFD3]">
        {STATUS_TABS.map((tab) => {
          const isActive = statusTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusTab(tab.id);
                setSelectedIds([]);
              }}
              className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#641E2B] text-[#641E2B] font-semibold'
                  : 'border-transparent text-[#5C554E] hover:text-[#292522]'
              }`}
            >
              {tab.label}
              {tab.id === 'to-pack' && toPackCount > 0 && (
                <span className="ml-1.5 text-xs tabular-nums text-[#641E2B]">({toPackCount})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-[#FFFFFF] border border-[#641E2B]/40 rounded-md px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium text-[#292522] tabular-nums">
            {selectedIds.length} selected
          </span>
          <div className="flex items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value as OrderStatus)}
              className="px-2.5 py-1.5 text-sm border border-[#E6DFD3] rounded-md bg-[#F8F5EF] text-[#292522]"
              aria-label="Bulk status"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  Mark as {s}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleBulkUpdate}
              className="px-3 py-1.5 text-sm font-medium bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] rounded-md cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Updating...' : 'Apply'}
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1.5 text-sm text-[#5C554E] hover:text-[#292522] cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Orders List / Table */}
      {filteredOrders.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-10 text-center">
          <p className="text-sm font-medium text-[#292522]">
            {searchTerm.trim()
              ? 'No orders match your search.'
              : statusTab === 'to-pack'
              ? 'No orders to pack right now.'
              : 'No orders in this list yet.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E6DFD3] bg-[#FCFBF8] text-left text-xs font-semibold text-[#5C554E]">
                  <th className="py-2.5 px-3 w-10">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all visible orders"
                      className="accent-[#641E2B] cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3">Order</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Items</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Payment</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {filteredOrders.map((order) => {
                  const isSelected = selectedIds.includes(order.id);
                  const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0);
                  return (
                    <tr
                      key={order.id}
                      className={`hover:bg-[#FCFBF8] ${isSelected ? 'bg-[#F8F5EF]' : ''}`}
                    >
                      <td className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(order.id)}
                          aria-label={`Select order ${order.id}`}
                          className="accent-[#641E2B] cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#292522] tabular-nums whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openOrder(order)}
                          className="hover:text-[#641E2B] hover:underline cursor-pointer"
                        >
                          {order.id}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-[#5C554E] whitespace-nowrap tabular-nums">
                        {formatIndianDate(order.date)}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-[#292522]">{order.shippingAddress?.name}</div>
                        <div className="text-xs text-[#5C554E] tabular-nums">{order.shippingAddress?.phone}</div>
                      </td>
                      <td className="py-2.5 px-3 text-[#5C554E] tabular-nums whitespace-nowrap">
                        {totalQty} {totalQty === 1 ? 'item' : 'items'}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-sm border ${statusBadgeClass(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className={`text-xs font-medium ${paymentBadgeClass(order.paymentStatus)}`}>
                          {order.paymentStatus || 'Pending'}
                        </span>
                        <div className="text-[11px] text-[#5C554E] truncate max-w-[110px]">
                          {order.paymentMethod || 'Online'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[#292522] tabular-nums whitespace-nowrap">
                        {formatRupees(order.total)}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={buildWhatsAppOrderUrl({
                              phone: order.shippingAddress?.phone || '',
                              customerName: order.shippingAddress?.name || '',
                              orderId: order.id,
                              status: order.status,
                              courier: order.courierProvider,
                              trackingNumber: order.trackingNumber,
                            })}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 text-[#5C554E] hover:text-[#23533A] hover:bg-[#F8F5EF] rounded-md"
                            title="Send WhatsApp update"
                            aria-label={`Send WhatsApp update for ${order.id}`}
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => openOrder(order)}
                            className="px-2.5 py-1 text-xs font-medium text-[#641E2B] hover:bg-[#F8F5EF] border border-[#E6DFD3] rounded-md cursor-pointer"
                          >
                            Open
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-2.5">
            {filteredOrders.map((order) => {
              const isSelected = selectedIds.includes(order.id);
              const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0);
              return (
                <div
                  key={order.id}
                  className={`bg-[#FFFFFF] border rounded-md p-3.5 space-y-2 ${
                    isSelected ? 'border-[#641E2B]' : 'border-[#E6DFD3]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(order.id)}
                        className="mt-1 accent-[#641E2B]"
                        aria-label={`Select order ${order.id}`}
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openOrder(order)}
                          className="font-semibold text-sm text-[#292522] tabular-nums hover:text-[#641E2B] cursor-pointer"
                        >
                          {order.id}
                        </button>
                        <div className="text-xs text-[#5C554E]">
                          {order.shippingAddress?.name} • {formatIndianDate(order.date)}
                        </div>
                      </div>
                    </div>
                    <span className="font-semibold text-sm text-[#292522] tabular-nums shrink-0">
                      {formatRupees(order.total)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1.5 border-t border-[#E6DFD3] text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-sm border font-medium ${statusBadgeClass(order.status)}`}>
                        {order.status}
                      </span>
                      <span className="text-[#5C554E] tabular-nums">
                        {totalQty} {totalQty === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openOrder(order)}
                      className="font-semibold text-[#641E2B] cursor-pointer"
                    >
                      Manage
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Order Detail Side Drawer */}
      {activeOrder && (
        <div className="fixed inset-0 z-50 bg-[#292522]/40 flex justify-end">
          <div className="bg-[#FFFFFF] w-full max-w-lg h-full flex flex-col border-l border-[#E6DFD3] shadow-xl">
            {/* Drawer Header */}
            <div className="px-5 py-3.5 border-b border-[#E6DFD3] flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#292522] tabular-nums">
                  {activeOrder.id}
                </h2>
                <p className="text-xs text-[#5C554E]">{formatIndianDate(activeOrder.date)}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveOrder(null)}
                className="p-1.5 text-[#5C554E] hover:text-[#292522] hover:bg-[#F8F5EF] rounded-md cursor-pointer"
                aria-label="Close order details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
              {/* Quick Print & WhatsApp Actions */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openPrintableDocument(activeOrder, 'invoice')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F8F5EF] hover:bg-[#EFEAE0] border border-[#E6DFD3] rounded-md text-[#292522] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print invoice</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPrintableDocument(activeOrder, 'packing-slip')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F8F5EF] hover:bg-[#EFEAE0] border border-[#E6DFD3] rounded-md text-[#292522] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Packing slip</span>
                </button>
                <a
                  href={buildWhatsAppOrderUrl({
                    phone: activeOrder.shippingAddress?.phone || '',
                    customerName: activeOrder.shippingAddress?.name || '',
                    orderId: activeOrder.id,
                    status: editingStatus,
                    courier: courierInput,
                    trackingNumber: awbInput,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#ECF4EF] hover:bg-[#DCECE2] border border-[#23533A]/25 rounded-md text-[#23533A]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp update</span>
                </a>
              </div>

              {/* Customer & Address */}
              <div className="border border-[#E6DFD3] rounded-md p-3.5 space-y-1">
                <div className="text-xs font-semibold text-[#5C554E] uppercase tracking-wider">Customer</div>
                <div className="font-medium text-[#292522]">{activeOrder.shippingAddress?.name}</div>
                <div className="text-xs text-[#5C554E] tabular-nums">{activeOrder.shippingAddress?.phone}</div>
                <div className="text-xs text-[#5C554E] pt-1 leading-relaxed">
                  {activeOrder.shippingAddress?.street}, {activeOrder.shippingAddress?.city},{' '}
                  {activeOrder.shippingAddress?.state} {activeOrder.shippingAddress?.pincode}
                </div>
              </div>

              {/* Items */}
              <div className="border border-[#E6DFD3] rounded-md divide-y divide-[#E6DFD3]">
                {activeOrder.items.map((item, idx) => (
                  <div key={`${item.product?.id || idx}-${idx}`} className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium text-[#292522] truncate">{item.product?.name || 'Item'}</div>
                      <div className="text-xs text-[#5C554E]">
                        Qty {item.quantity} • Size {item.size || 'Free Size'} • {item.color?.name || '—'}
                      </div>
                    </div>
                    <div className="font-medium text-[#292522] tabular-nums shrink-0">
                      {formatRupees(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
                <div className="p-3 bg-[#FCFBF8] flex items-center justify-between font-semibold">
                  <span>Total (incl. GST)</span>
                  <span className="tabular-nums">{formatRupees(activeOrder.total)}</span>
                </div>
              </div>

              {/* Update Form */}
              <form onSubmit={handleSaveOrder} className="space-y-3.5 border-t border-[#E6DFD3] pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5C554E] mb-1">Order status</label>
                    <select
                      value={editingStatus}
                      onChange={(e) => setEditingStatus(e.target.value as OrderStatus)}
                      className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md bg-[#FFFFFF] text-[#292522]"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5C554E] mb-1">Payment status</label>
                    <select
                      value={editingPaymentStatus}
                      onChange={(e) => setEditingPaymentStatus(e.target.value as PaymentStatus)}
                      className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md bg-[#FFFFFF] text-[#292522]"
                    >
                      {PAYMENT_STATUSES.filter((p) => p !== 'Refunded' || isOwnerRole).map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5C554E] mb-1">Courier</label>
                    <input
                      type="text"
                      value={courierInput}
                      onChange={(e) => setCourierInput(e.target.value)}
                      placeholder="e.g. DTDC, India Post"
                      className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md bg-[#FFFFFF] text-[#292522]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C554E] mb-1">Tracking number</label>
                    <input
                      type="text"
                      value={awbInput}
                      onChange={(e) => setAwbInput(e.target.value)}
                      placeholder="Enter AWB / tracking ID"
                      className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md bg-[#FFFFFF] text-[#292522] tabular-nums"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] text-sm font-semibold rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Truck className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save changes'}</span>
                </button>
              </form>

              {/* Activity Timeline */}
              {activeOrder.timeline && activeOrder.timeline.length > 0 && (
                <div className="border-t border-[#E6DFD3] pt-4 space-y-2">
                  <div className="text-xs font-semibold text-[#5C554E] uppercase tracking-wider">History</div>
                  <ul className="space-y-1.5 text-xs text-[#5C554E]">
                    {activeOrder.timeline.map((t) => (
                      <li key={t.id} className="flex items-start justify-between gap-2">
                        <span>
                          <strong className="text-[#292522]">{t.newStatus}</strong>
                          {t.staffName ? ` by ${t.staffName}` : ''}
                          {t.remarks ? ` — ${t.remarks}` : ''}
                        </span>
                        <span className="shrink-0 tabular-nums">{formatIndianDateTime(t.timestamp)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
