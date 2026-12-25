'use client';

import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProducts } from '../../context/ProductContext';
import { useAdmin } from '../../context/AdminContext';
import { formatRupees, formatIndianDate } from '../../utils/adminFormat';
import { toTitleCase } from '../../utils/format';
import type { AdminTab } from './AdminLayout';

interface DashboardOverviewProps {
  onNavigateTab: (tab: AdminTab) => void;
  isOwnerRole?: boolean;
}

function isSameCalendarDay(dateStr: string | undefined, ref: Date): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  onNavigateTab,
  isOwnerRole = true,
}) => {
  const { adminOrders, user } = useAuth();
  const { products } = useProducts();
  const { returnRequests } = useAdmin();

  const orders = adminOrders.length > 0 ? adminOrders : user.orders;
  const today = useMemo(() => new Date(), []);

  const ordersToPack = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing'
      ),
    [orders]
  );

  const exchangesWaiting = useMemo(
    () =>
      returnRequests.filter(
        (r) => r.status === 'Requested' || r.status === 'Under Review' || r.status === 'Approved'
      ),
    [returnRequests]
  );

  const failedPayments = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'Failed'),
    [orders]
  );

  const lowStockProducts = useMemo(
    () =>
      products.filter((p) => {
        const qty = p.stockCount ?? (p.inStock ? 10 : 0);
        return qty <= (p.lowStockThreshold ?? 5);
      }),
    [products]
  );

  const todaysSales = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'Cancelled' && isSameCalendarDay(o.date, today))
        .reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [orders, today]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#292522]">Today</h1>
        <p className="text-sm text-[#5C554E] tabular-nums">{formatIndianDate(today)}</p>
      </div>

      {/* Compact Worklist Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left bg-[#FFFFFF] border border-[#E6DFD3] hover:border-[#641E2B] rounded-md p-3.5 transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#5C554E]">Orders to pack</div>
          <div className="text-2xl font-semibold text-[#292522] tabular-nums mt-1">
            {ordersToPack.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('returns')}
          className="text-left bg-[#FFFFFF] border border-[#E6DFD3] hover:border-[#641E2B] rounded-md p-3.5 transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#5C554E]">Exchanges waiting</div>
          <div className="text-2xl font-semibold text-[#292522] tabular-nums mt-1">
            {exchangesWaiting.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left bg-[#FFFFFF] border border-[#E6DFD3] hover:border-[#641E2B] rounded-md p-3.5 transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#5C554E]">Failed payments</div>
          <div className="text-2xl font-semibold text-[#7F1D1D] tabular-nums mt-1">
            {failedPayments.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('products')}
          className="text-left bg-[#FFFFFF] border border-[#E6DFD3] hover:border-[#641E2B] rounded-md p-3.5 transition-colors cursor-pointer"
        >
          <div className="text-xs text-[#5C554E]">Low stock</div>
          <div className="text-2xl font-semibold text-[#7A5618] tabular-nums mt-1">
            {lowStockProducts.length}
          </div>
        </button>

        {isOwnerRole && (
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="text-left bg-[#FFFFFF] border border-[#E6DFD3] hover:border-[#641E2B] rounded-md p-3.5 transition-colors cursor-pointer col-span-2 lg:col-span-1"
          >
            <div className="text-xs text-[#5C554E]">Today&rsquo;s sales</div>
            <div className="text-2xl font-semibold text-[#641E2B] tabular-nums mt-1">
              {formatRupees(todaysSales)}
            </div>
          </button>
        )}
      </div>

      {/* Actionable Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Orders to pack */}
        <section className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E6DFD3] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#292522]">Orders to pack</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-medium text-[#641E2B] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {ordersToPack.length === 0 ? (
            <p className="p-6 text-sm text-[#5C554E] text-center">No orders to pack right now.</p>
          ) : (
            <div className="divide-y divide-[#E6DFD3]">
              {ordersToPack.slice(0, 6).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onNavigateTab('orders')}
                  className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left text-sm hover:bg-[#FCFBF8] cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#292522] tabular-nums">{o.id}</div>
                    <div className="text-xs text-[#5C554E] truncate">
                      {o.shippingAddress?.name} • {formatIndianDate(o.date)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-medium text-[#292522] tabular-nums">{formatRupees(o.total)}</div>
                    <div className="text-[11px] text-[#641E2B]">{o.status}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Low stock */}
        <section className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E6DFD3] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#292522]">Low stock</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs font-medium text-[#641E2B] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Update stock</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {lowStockProducts.length === 0 ? (
            <p className="p-6 text-sm text-[#5C554E] text-center">All products have healthy stock.</p>
          ) : (
            <div className="divide-y divide-[#E6DFD3]">
              {lowStockProducts.slice(0, 6).map((p) => {
                const qty = p.stockCount ?? (p.inStock ? 10 : 0);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onNavigateTab('products')}
                    className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left text-sm hover:bg-[#FCFBF8] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#292522] truncate">{toTitleCase(p.name)}</div>
                      <div className="text-xs text-[#5C554E]">{p.sku}</div>
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-sm border shrink-0 tabular-nums ${
                        qty === 0
                          ? 'bg-[#F9EDED] text-[#7F1D1D] border-[#7F1D1D]/25'
                          : 'bg-[#FDF4E3] text-[#7A5618] border-[#B99A61]/50'
                      }`}
                    >
                      {qty === 0 ? 'Out of stock' : `${qty} left`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
