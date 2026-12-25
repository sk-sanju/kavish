/**
 * Formatting helpers for Kavish Handlooms Admin.
 * Indian currency (₹1,25,000) and readable dates (25 Dec 2026).
 */

export function formatRupees(amount: number | undefined | null): string {
  const num = Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatIndianDate(input?: string | Date | null): string {
  if (!input) return '—';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return typeof input === 'string' ? input : '—';
  }
  const day = date.getDate();
  const month = SHORT_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatIndianDateTime(input?: string | Date | null): string {
  if (!input) return '—';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return typeof input === 'string' ? input : '—';
  }
  const datePart = formatIndianDate(date);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'pm' : 'am';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${datePart}, ${h12}:${minutes} ${ampm}`;
}

export function buildWhatsAppOrderUrl(opts: {
  phone: string;
  customerName: string;
  orderId: string;
  status: string;
  courier?: string;
  trackingNumber?: string;
}): string {
  const digits = opts.phone.replace(/\D/g, '');
  const fullNumber = digits.length === 10 ? `91${digits}` : digits;
  const firstName = (opts.customerName || 'Customer').trim().split(' ')[0];

  let message = `Hello ${firstName}, update from Kavish Handlooms on your order ${opts.orderId}: status is now ${opts.status}.`;
  if (opts.trackingNumber) {
    message += ` Tracking number${opts.courier ? ` (${opts.courier})` : ''}: ${opts.trackingNumber}.`;
  }
  message += ` Track anytime at https://kavish.xenotrix.in/track-order`;

  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}
