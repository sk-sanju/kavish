'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { Search, X, MessageCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatRupees, formatIndianDate } from '../../utils/adminFormat';
import type { Order } from '../../types';

interface CustomerManagementProps {
  isOwnerRole?: boolean;
}

interface CustomerRow {
  key: string;
  name: string;
  phone: string;
  city: string;
  state: string;
  orders: Order[];
  totalSpent: number;
  lastOrderDate: string;
}

const NOTES_STORAGE_KEY = 'kavish_customer_notes_v1';

export const CustomerManagement: React.FC<CustomerManagementProps> = ({
  isOwnerRole = true,
}) => {
  const { adminOrders, user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [noteDraft, setNoteDraft] = useState('');
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(NOTES_STORAGE_KEY);
      if (raw) setNotesMap(JSON.parse(raw));
    } catch {
      // ignore storage read error
    }
  }, []);

  const orders = adminOrders.length > 0 ? adminOrders : user.orders;

  const customers = useMemo<CustomerRow[]>(() => {
    const map = new Map<string, CustomerRow>();
    orders.forEach((order) => {
      const phone = (order.shippingAddress?.phone || '').replace(/\D/g, '');
      const name = (order.shippingAddress?.name || 'Customer').trim();
      const key = phone || name.toLowerCase();

      const existing = map.get(key);
      if (existing) {
        existing.orders.push(order);
        if (order.status !== 'Cancelled') {
          existing.totalSpent += Number(order.total) || 0;
        }
        if (new Date(order.date) > new Date(existing.lastOrderDate)) {
          existing.lastOrderDate = order.date;
        }
      } else {
        map.set(key, {
          key,
          name,
          phone: order.shippingAddress?.phone || '',
          city: order.shippingAddress?.city || '',
          state: order.shippingAddress?.state || '',
          orders: [order],
          totalSpent: order.status !== 'Cancelled' ? Number(order.total) || 0 : 0,
          lastOrderDate: order.date,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => b.orders.length - a.orders.length);
  }, [orders]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const digitsQ = searchTerm.replace(/\D/g, '');
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        (digitsQ.length >= 3 && c.phone.replace(/\D/g, '').includes(digitsQ))
    );
  }, [customers, searchTerm]);

  const openCustomer = (row: CustomerRow) => {
    setSelected(row);
    setNoteDraft(notesMap[row.key] || '');
    setSavedMsg(false);
  };

  const saveNote = () => {
    if (!selected) return;
    const next = { ...notesMap, [selected.key]: noteDraft.trim() };
    setNotesMap(next);
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage write error
    }
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-[#292522]">Customers</h1>
          <p className="text-sm text-[#5C554E] tabular-nums">
            {customers.length} {customers.length === 1 ? 'customer' : 'customers'} from orders
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#5C554E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, phone or city"
            aria-label="Search customers"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-10 text-center text-sm text-[#5C554E]">
          {searchTerm.trim() ? 'No customers match your search.' : 'Customers will appear here after the first order.'}
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E6DFD3] bg-[#FCFBF8] text-left text-xs font-semibold text-[#5C554E]">
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">City</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                {isOwnerRole && <th className="py-2.5 px-3 text-right">Spent</th>}
                <th className="py-2.5 px-3">Last order</th>
                <th className="py-2.5 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {filtered.map((c) => (
                <tr key={c.key} className="hover:bg-[#FCFBF8]">
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-[#292522]">{c.name}</div>
                    <div className="text-xs text-[#5C554E] tabular-nums">{c.phone || '—'}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[#5C554E]">
                    {c.city ? `${c.city}${c.state ? `, ${c.state}` : ''}` : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-medium">{c.orders.length}</td>
                  {isOwnerRole && (
                    <td className="py-2.5 px-3 text-right tabular-nums font-semibold">
                      {formatRupees(c.totalSpent)}
                    </td>
                  )}
                  <td className="py-2.5 px-3 text-[#5C554E] tabular-nums whitespace-nowrap">
                    {formatIndianDate(c.lastOrderDate)}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openCustomer(c)}
                      className="px-2.5 py-1 text-xs font-medium text-[#641E2B] border border-[#E6DFD3] hover:bg-[#F8F5EF] rounded-md cursor-pointer"
                    >
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Customer Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-[#292522]/40 flex justify-end">
          <div className="bg-[#FFFFFF] w-full max-w-md h-full flex flex-col border-l border-[#E6DFD3] shadow-xl">
            <div className="px-5 py-3.5 border-b border-[#E6DFD3] flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#292522]">{selected.name}</h2>
                <p className="text-xs text-[#5C554E] tabular-nums">{selected.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 text-[#5C554E] hover:text-[#292522] rounded-md cursor-pointer"
                aria-label="Close customer details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
              {selected.phone && (
                <a
                  href={`https://wa.me/${selected.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#ECF4EF] border border-[#23533A]/25 rounded-md text-[#23533A]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Message on WhatsApp</span>
                </a>
              )}

              {/* Notes */}
              <div className="space-y-2">
                <label htmlFor="customer-note" className="block text-xs font-semibold text-[#5C554E] uppercase tracking-wider">
                  Internal notes
                </label>
                <textarea
                  id="customer-note"
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Sizing preference, delivery notes..."
                  className="w-full px-3 py-2 text-sm border border-[#E6DFD3] rounded-md focus:outline-none focus:border-[#641E2B]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={saveNote}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#641E2B] text-[#FFFFFF] rounded-md cursor-pointer"
                  >
                    Save note
                  </button>
                  {savedMsg && <span className="text-xs text-[#23533A]">Saved.</span>}
                </div>
              </div>

              {/* Order History */}
              <div className="space-y-2 border-t border-[#E6DFD3] pt-4">
                <h3 className="text-xs font-semibold text-[#5C554E] uppercase tracking-wider">
                  Order history ({selected.orders.length})
                </h3>
                <div className="border border-[#E6DFD3] rounded-md divide-y divide-[#E6DFD3]">
                  {selected.orders.map((o) => (
                    <div key={o.id} className="p-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-medium text-[#292522] tabular-nums">{o.id}</div>
                        <div className="text-xs text-[#5C554E] tabular-nums">
                          {formatIndianDate(o.date)} • {o.status}
                        </div>
                      </div>
                      {isOwnerRole && (
                        <span className="font-medium tabular-nums">{formatRupees(o.total)}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
