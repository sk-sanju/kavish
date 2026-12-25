'use client';

import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatRupees, formatIndianDate } from '../../utils/adminFormat';
import { getCanonicalCategoryName, toTitleCase } from '../../utils/format';

export const AnalyticsReports: React.FC = () => {
  const { adminOrders, user } = useAuth();
  const orders = adminOrders.length > 0 ? adminOrders : user.orders;
  const activeOrders = useMemo(() => orders.filter((o) => o.status !== 'Cancelled'), [orders]);

  const totalSales = useMemo(
    () => activeOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [activeOrders]
  );

  // COD pending orders
  const codPendingOrders = useMemo(
    () =>
      activeOrders.filter(
        (o) =>
          /cod|cash on delivery/i.test(o.paymentMethod || '') &&
          o.paymentStatus !== 'Paid' &&
          o.status !== 'Delivered'
      ),
    [activeOrders]
  );
  const codPendingTotal = useMemo(
    () => codPendingOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [codPendingOrders]
  );

  // Sales by category
  const salesByCategory = useMemo(() => {
    const map = new Map<string, { label: string; qty: number; amount: number }>();
    activeOrders.forEach((o) => {
      o.items.forEach((item) => {
        const key = item.product?.category || 'women';
        const label = getCanonicalCategoryName(key);
        const existing = map.get(key) || { label, qty: 0, amount: 0 };
        existing.qty += item.quantity;
        existing.amount += item.price * item.quantity;
        map.set(key, existing);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  }, [activeOrders]);

  // Best sellers
  const bestSellers = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; amount: number }>();
    activeOrders.forEach((o) => {
      o.items.forEach((item) => {
        const id = item.product?.id || item.product?.name || 'item';
        const name = toTitleCase(item.product?.name || 'Product');
        const existing = map.get(id) || { name, qty: 0, amount: 0 };
        existing.qty += item.quantity;
        existing.amount += item.price * item.quantity;
        map.set(id, existing);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, 10);
  }, [activeOrders]);

  // Sales by date (most recent 14 days with orders)
  const salesByDate = useMemo(() => {
    const map = new Map<string, { date: string; orders: number; amount: number }>();
    activeOrders.forEach((o) => {
      const label = formatIndianDate(o.date);
      const existing = map.get(label) || { date: label, orders: 0, amount: 0 };
      existing.orders += 1;
      existing.amount += Number(o.total) || 0;
      map.set(label, existing);
    });
    return Array.from(map.values()).slice(0, 14);
  }, [activeOrders]);

  const maxDayAmount = Math.max(1, ...salesByDate.map((d) => d.amount));

  const exportToExcelCsv = () => {
    const header = ['Order ID', 'Date', 'Customer', 'Phone', 'City', 'Status', 'Payment Method', 'Payment Status', 'Total (INR)'];
    const rows = orders.map((o) => [
      o.id,
      formatIndianDate(o.date),
      o.shippingAddress?.name || '',
      o.shippingAddress?.phone || '',
      o.shippingAddress?.city || '',
      o.status,
      o.paymentMethod || '',
      o.paymentStatus || 'Pending',
      String(Math.round(Number(o.total) || 0)),
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    // UTF-8 BOM ensures Excel opens ₹/Unicode cleanly
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kavish-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#292522]">Reports</h1>
          <p className="text-sm text-[#5C554E]">Owner only • Real totals from current orders.</p>
        </div>

        <button
          type="button"
          onClick={exportToExcelCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] rounded-md cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export to Excel</span>
        </button>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-3.5">
          <div className="text-xs text-[#5C554E]">Total sales</div>
          <div className="text-xl font-semibold text-[#292522] tabular-nums mt-1">{formatRupees(totalSales)}</div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-3.5">
          <div className="text-xs text-[#5C554E]">Orders (not cancelled)</div>
          <div className="text-xl font-semibold text-[#292522] tabular-nums mt-1">{activeOrders.length}</div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-3.5">
          <div className="text-xs text-[#5C554E]">COD pending</div>
          <div className="text-xl font-semibold text-[#7A5618] tabular-nums mt-1">{formatRupees(codPendingTotal)}</div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-3.5">
          <div className="text-xs text-[#5C554E]">COD orders pending</div>
          <div className="text-xl font-semibold text-[#292522] tabular-nums mt-1">{codPendingOrders.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Sales by Date */}
        <section className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[#292522]">Sales by date</h2>
          {salesByDate.length === 0 ? (
            <p className="text-sm text-[#5C554E] py-4">No sales recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {salesByDate.map((row) => (
                <div key={row.date} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#292522] tabular-nums">{row.date} ({row.orders})</span>
                    <span className="font-medium text-[#292522] tabular-nums">{formatRupees(row.amount)}</span>
                  </div>
                  <div className="h-2 bg-[#F8F5EF] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#641E2B]"
                      style={{ width: `${Math.max(4, Math.round((row.amount / maxDayAmount) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Sales by Category */}
        <section className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E6DFD3]">
            <h2 className="text-sm font-semibold text-[#292522]">Sales by category</h2>
          </div>
          {salesByCategory.length === 0 ? (
            <p className="text-sm text-[#5C554E] p-4">No category sales yet.</p>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E6DFD3] bg-[#FCFBF8] text-left text-xs font-semibold text-[#5C554E]">
                  <th className="py-2 px-4">Category</th>
                  <th className="py-2 px-4 text-right">Units</th>
                  <th className="py-2 px-4 text-right">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {salesByCategory.map((cat) => (
                  <tr key={cat.label}>
                    <td className="py-2.5 px-4 font-medium text-[#292522]">{cat.label}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-[#5C554E]">{cat.qty}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-medium">{formatRupees(cat.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* Best Sellers */}
      <section className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E6DFD3]">
          <h2 className="text-sm font-semibold text-[#292522]">Best sellers</h2>
        </div>
        {bestSellers.length === 0 ? (
          <p className="text-sm text-[#5C554E] p-4">Best sellers will appear here once orders are placed.</p>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E6DFD3] bg-[#FCFBF8] text-left text-xs font-semibold text-[#5C554E]">
                <th className="py-2 px-4">Product</th>
                <th className="py-2 px-4 text-right">Units sold</th>
                <th className="py-2 px-4 text-right">Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {bestSellers.map((item) => (
                <tr key={item.name}>
                  <td className="py-2.5 px-4 font-medium text-[#292522]">{item.name}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-[#5C554E]">{item.qty}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums font-medium">{formatRupees(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};
