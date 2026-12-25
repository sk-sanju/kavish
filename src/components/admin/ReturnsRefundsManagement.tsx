'use client';

import React, { useState, useMemo } from 'react';
import { MessageCircle, Check, AlertCircle } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useAuth } from '../../context/AuthContext';
import { formatRupees, formatIndianDate } from '../../utils/adminFormat';
import type { ReturnRequest, ReturnStatus } from '../../types';

interface ReturnsRefundsManagementProps {
  isOwnerRole?: boolean;
}

const STEP_TABS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'Requested', label: 'Request' },
  { id: 'Pickup Scheduled', label: 'Pickup' },
  { id: 'Returned', label: 'Received' },
  { id: 'Refunded', label: 'Completed' },
];

const WORKFLOW_OPTIONS: Array<{ status: ReturnStatus; label: string }> = [
  { status: 'Requested', label: 'Request' },
  { status: 'Pickup Scheduled', label: 'Pickup' },
  { status: 'Returned', label: 'Received' },
];

function badgeStyle(status: ReturnStatus): string {
  switch (status) {
    case 'Requested':
    case 'Under Review':
      return 'bg-[#F8F5EF] text-[#641E2B] border-[#641E2B]/30';
    case 'Approved':
    case 'Pickup Scheduled':
      return 'bg-[#FDF4E3] text-[#7A5618] border-[#B99A61]/50';
    case 'Returned':
    case 'Refund Processing':
      return 'bg-[#EEF3F8] text-[#23486B] border-[#23486B]/25';
    case 'Refunded':
      return 'bg-[#ECF4EF] text-[#23533A] border-[#23533A]/25';
    case 'Rejected':
      return 'bg-[#F9EDED] text-[#7F1D1D] border-[#7F1D1D]/25';
    default:
      return 'bg-[#F8F5EF] text-[#5C554E] border-[#E6DFD3]';
  }
}

export const ReturnsRefundsManagement: React.FC<ReturnsRefundsManagementProps> = ({
  isOwnerRole = true,
}) => {
  const { returnRequests, updateReturnStatus, addAuditLog } = useAdmin();
  const { adminProfile } = useAuth();

  const [tab, setTab] = useState<string>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filtered = useMemo(() => {
    if (tab === 'all') return returnRequests;
    if (tab === 'Requested') {
      return returnRequests.filter((r) => r.status === 'Requested' || r.status === 'Under Review');
    }
    if (tab === 'Refunded') {
      return returnRequests.filter((r) => r.status === 'Refunded');
    }
    return returnRequests.filter((r) => r.status === tab);
  }, [returnRequests, tab]);

  const handleStatusChange = (req: ReturnRequest, nextStatus: ReturnStatus) => {
    if (nextStatus === 'Refunded') {
      if (!isOwnerRole) {
        setFeedback({ type: 'err', text: 'Only the owner can issue refunds.' });
        return;
      }
      if (
        !window.confirm(
          `Refund ${formatRupees(req.refundAmount)} for order ${req.orderId}? Make sure you also process it in Razorpay if paid online.`
        )
      ) {
        return;
      }
    }

    updateReturnStatus(req.id, nextStatus);
    addAuditLog({
      adminName: adminProfile?.name || 'Admin',
      adminRole: isOwnerRole ? 'Owner' : 'Staff',
      action: `Return ${req.id}: ${req.status} → ${nextStatus}`,
      entity: 'Return',
      entityId: req.id,
      previousValue: req.status,
      newValue: nextStatus,
    });
    setFeedback({ type: 'ok', text: `Updated ${req.orderId} to ${nextStatus}.` });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-[#292522]">Exchanges &amp; Refunds</h1>
        <p className="text-sm text-[#5C554E]">
          Move each request through Request, Pickup, Received and Completed.
        </p>
      </div>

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

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E6DFD3]">
        {STEP_TABS.map((t) => (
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

      {filtered.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-10 text-center text-sm text-[#5C554E]">
          No exchanges or refunds waiting right now.
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-md overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E6DFD3] bg-[#FCFBF8] text-left text-xs font-semibold text-[#5C554E]">
                <th className="py-2.5 px-3">Order</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Reason</th>
                <th className="py-2.5 px-3">Stage</th>
                {isOwnerRole && <th className="py-2.5 px-3 text-right">Amount</th>}
                <th className="py-2.5 px-3 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {filtered.map((req) => (
                <tr key={req.id} className="hover:bg-[#FCFBF8]">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="font-medium text-[#292522] tabular-nums">{req.orderId}</div>
                    <div className="text-xs text-[#5C554E] tabular-nums">{formatIndianDate(req.requestedDate)}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-[#292522]">{req.customerName}</div>
                    <div className="text-xs text-[#5C554E]">{req.productName || '—'}</div>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#5C554E] max-w-[220px]">
                    {req.reason || 'Size exchange'}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-sm border ${badgeStyle(req.status)}`}>
                      {req.status}
                    </span>
                  </td>
                  {isOwnerRole && (
                    <td className="py-2.5 px-3 text-right font-medium tabular-nums whitespace-nowrap">
                      {formatRupees(req.refundAmount)}
                    </td>
                  )}
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <select
                        value={req.status}
                        onChange={(e) => handleStatusChange(req, e.target.value as ReturnStatus)}
                        aria-label={`Update stage for ${req.orderId}`}
                        className="px-2 py-1 text-xs border border-[#E6DFD3] rounded-md bg-[#FFFFFF] text-[#292522]"
                      >
                        {WORKFLOW_OPTIONS.map((opt) => (
                          <option key={opt.status} value={opt.status}>
                            {opt.label}
                          </option>
                        ))}
                        {isOwnerRole && <option value="Refunded">Refunded</option>}
                        <option value="Rejected">Rejected</option>
                      </select>
                      {req.customerEmail && (
                        <a
                          href={`mailto:${req.customerEmail}`}
                          className="p-1.5 text-[#5C554E] hover:text-[#641E2B] rounded-md"
                          title="Email customer"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
