'use client';

import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../context/ProductContext';
import { useAdmin } from '../../context/AdminContext';
import { useAuth } from '../../context/AuthContext';
import { BannerManagement } from './BannerManagement';
import { formatRupees, formatIndianDateTime } from '../../utils/adminFormat';

type SettingsTab = 'delivery' | 'coupons' | 'banners' | 'staff' | 'activity';

export const SettingsManagement: React.FC = () => {
  const { shippingConfig, updateShippingConfig } = useCart();
  const { offers, addOffer, deleteOffer } = useProducts();
  const { auditLogs, addAuditLog } = useAdmin();
  const { adminProfile } = useAuth();

  const [tab, setTab] = useState<SettingsTab>('delivery');

  // Delivery settings
  const [freeThreshold, setFreeThreshold] = useState(String(shippingConfig.freeShippingThreshold ?? 2000));
  const [flatRate, setFlatRate] = useState(String(shippingConfig.standardFlatRate ?? 150));
  const [deliverySaved, setDeliverySaved] = useState(false);

  // Coupon quick form
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState('10');
  const [couponMinOrder, setCouponMinOrder] = useState('1000');

  const handleSaveDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextConfig = {
      freeShippingThreshold: Math.max(0, Math.round(Number(freeThreshold) || 0)),
      standardFlatRate: Math.max(0, Math.round(Number(flatRate) || 0)),
    };
    updateShippingConfig(nextConfig);
    addAuditLog({
      adminName: adminProfile?.name || 'Owner',
      adminRole: 'Owner',
      action: 'Updated delivery charges',
      entity: 'Settings',
      entityId: 'shipping',
      newValue: `Free above ${formatRupees(nextConfig.freeShippingThreshold)}, flat ${formatRupees(nextConfig.standardFlatRate)}`,
    });
    setDeliverySaved(true);
    setTimeout(() => setDeliverySaved(false), 2500);
  };

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponCode.trim().toUpperCase();
    const pct = Math.max(1, Math.min(90, Number(couponPercent) || 10));
    const min = Math.max(0, Number(couponMinOrder) || 0);
    if (!code) return;

    addOffer({
      code,
      description: min > 0 ? `${pct}% off on orders above ${formatRupees(min)}` : `${pct}% off on all orders`,
      discountType: 'percentage',
      discountValue: pct,
      minOrderAmount: min,
      isActive: true,
    });
    addAuditLog({
      adminName: adminProfile?.name || 'Owner',
      adminRole: 'Owner',
      action: `Added coupon ${code} (${pct}% off)`,
      entity: 'Offer',
      entityId: code,
    });
    setCouponCode('');
  };

  const handleDeleteCoupon = (id: string, code: string) => {
    if (!window.confirm(`Delete coupon "${code}"?`)) return;
    deleteOffer(id);
    addAuditLog({
      adminName: adminProfile?.name || 'Owner',
      adminRole: 'Owner',
      action: `Deleted coupon ${code}`,
      entity: 'Offer',
      entityId: id,
    });
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'delivery', label: 'Delivery charges' },
    { id: 'coupons', label: 'Coupons' },
    { id: 'banners', label: 'Banners' },
    { id: 'staff', label: 'Staff accounts' },
    { id: 'activity', label: 'Activity log' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[#292522]">Settings</h1>
        <p className="text-sm text-[#5C554E]">Owner only • Changes apply across the shop.</p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E6DFD3]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 cursor-pointer ${
              tab === t.id
                ? 'border-[#641E2B] text-[#641E2B] font-semibold'
                : 'border-transparent text-[#5C554E] hover:text-[#292522]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Delivery Charges */}
      {tab === 'delivery' && (
        <form
          onSubmit={handleSaveDelivery}
          className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-5 max-w-lg space-y-4"
        >
          <div>
            <label htmlFor="set-threshold" className="block text-xs font-medium text-[#5C554E] mb-1">
              Free delivery above (₹)
            </label>
            <input
              id="set-threshold"
              type="number"
              min={0}
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md tabular-nums focus:outline-none focus:border-[#641E2B]"
            />
          </div>

          <div>
            <label htmlFor="set-flat" className="block text-xs font-medium text-[#5C554E] mb-1">
              Delivery charge below threshold (₹)
            </label>
            <input
              id="set-flat"
              type="number"
              min={0}
              value={flatRate}
              onChange={(e) => setFlatRate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md tabular-nums focus:outline-none focus:border-[#641E2B]"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] rounded-md cursor-pointer"
            >
              Save delivery charges
            </button>
            {deliverySaved && (
              <span className="inline-flex items-center gap-1 text-xs text-[#23533A]">
                <Check className="w-3.5 h-3.5" /> Saved
              </span>
            )}
          </div>
        </form>
      )}

      {/* Coupons */}
      {tab === 'coupons' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddCoupon}
            className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-[#5C554E] mb-1">Code</label>
              <input
                type="text"
                required
                placeholder="e.g. ONAM10"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C554E] mb-1">Discount (%)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={couponPercent}
                onChange={(e) => setCouponPercent(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C554E] mb-1">Min order (₹)</label>
              <input
                type="number"
                min={0}
                value={couponMinOrder}
                onChange={(e) => setCouponMinOrder(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#641E2B] text-[#FFFFFF] rounded-md cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add coupon
            </button>
          </form>

          {offers.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-8 text-center text-sm text-[#5C554E]">
              No active coupons yet.
            </div>
          ) : (
            <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#E6DFD3] bg-[#FCFBF8] text-left text-xs font-semibold text-[#5C554E]">
                    <th className="py-2.5 px-4">Code</th>
                    <th className="py-2.5 px-4">Discount</th>
                    <th className="py-2.5 px-4">Min order</th>
                    <th className="py-2.5 px-4 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD3]">
                  {offers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 px-4 font-semibold text-[#292522]">{c.code}</td>
                      <td className="py-2.5 px-4 tabular-nums">
                        {c.discountType === 'fixed' ? formatRupees(c.discountValue) : `${c.discountValue}% off`}
                      </td>
                      <td className="py-2.5 px-4 tabular-nums text-[#5C554E]">
                        {c.minOrderAmount ? formatRupees(c.minOrderAmount) : 'No minimum'}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(c.id, c.code)}
                          className="p-1.5 text-[#5C554E] hover:text-[#7F1D1D] rounded-md cursor-pointer"
                          aria-label={`Delete coupon ${c.code}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Banners */}
      {tab === 'banners' && <BannerManagement />}

      {/* Staff Accounts */}
      {tab === 'staff' && (
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-5 max-w-2xl space-y-4 text-sm">
          <h2 className="font-semibold text-[#292522]">Owner &amp; staff access</h2>
          <p className="text-[#5C554E] leading-relaxed">
            Staff accounts can pack orders, add tracking numbers, update stock and handle exchanges. Only the <strong>owner</strong> can see sales reports, process refunds, delete products or open Settings.
          </p>
          <div className="border border-[#E6DFD3] rounded-md p-3.5 bg-[#FCFBF8] space-y-1 text-xs">
            <div className="font-semibold text-[#292522]">Owner account</div>
            <div className="text-[#5C554E]">{adminProfile.email || 'admin@kavishhandlooms.com'}</div>
          </div>
          <div className="border border-[#E6DFD3] rounded-md p-3.5 text-xs text-[#5C554E] space-y-1.5">
            <div className="font-semibold text-[#292522]">Adding staff accounts securely</div>
            <p>
              Set the <code className="bg-[#F8F5EF] px-1 rounded">ADMIN_STAFF_JSON</code> environment variable on your server (so passwords are never stored in browser code):
            </p>
            <pre className="bg-[#F8F5EF] border border-[#E6DFD3] rounded-md p-2.5 overflow-x-auto text-[11px] text-[#292522]">
{`[{"email":"staff@kavishhandlooms.com","password":"choose-a-strong-password","name":"Packing Staff"}]`}
            </pre>
          </div>
        </div>
      )}

      {/* Activity Log */}
      {tab === 'activity' && (
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-x-auto">
          {auditLogs.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#5C554E]">No activity logged yet.</p>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E6DFD3] bg-[#FCFBF8] text-left text-xs font-semibold text-[#5C554E]">
                  <th className="py-2.5 px-4">When</th>
                  <th className="py-2.5 px-4">Who</th>
                  <th className="py-2.5 px-4">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD3]">
                {auditLogs.slice(0, 50).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-4 text-xs text-[#5C554E] tabular-nums whitespace-nowrap">
                      {formatIndianDateTime(log.timestamp)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="font-medium text-[#292522]">{log.adminName}</span>
                    </td>
                    <td className="py-2.5 px-4 text-[#292522]">
                      {log.action}
                      {log.newValue ? (
                        <span className="text-xs text-[#5C554E] ml-1">({log.newValue})</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};
