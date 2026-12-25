'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { AdminLayout, type AdminTab } from '../components/admin/AdminLayout';
import { AdminLoginPage } from './AdminLoginPage';
import { DashboardOverview } from '../components/admin/DashboardOverview';
import { ProductManagement } from '../components/admin/ProductManagement';
import { OrderManagement } from '../components/admin/OrderManagement';
import { ReturnsRefundsManagement } from '../components/admin/ReturnsRefundsManagement';
import { CustomerManagement } from '../components/admin/CustomerManagement';
import { AnalyticsReports } from '../components/admin/AnalyticsReports';
import { SettingsManagement } from '../components/admin/SettingsManagement';

export const AdminDashboard: React.FC = () => {
  const { isAdminLoggedIn, refreshAdminOrders } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [sessionChecked, setSessionChecked] = useState(false);
  const [serverAuthenticated, setServerAuthenticated] = useState(false);
  const [role, setRole] = useState<'owner' | 'staff'>('owner');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.authenticated) {
          setServerAuthenticated(true);
          setRole(data.session?.role === 'staff' ? 'staff' : 'owner');
          refreshAdminOrders();
        } else {
          setServerAuthenticated(false);
        }
      })
      .catch(() => {
        if (active) setServerAuthenticated(false);
      })
      .finally(() => {
        if (active) setSessionChecked(true);
      });
    return () => {
      active = false;
    };
  }, [isAdminLoggedIn]);

  if (!sessionChecked) {
    return (
      <div className="min-h-screen bg-[#F8F5EF] flex items-center justify-center text-sm text-[#5C554E]">
        Loading shop admin...
      </div>
    );
  }

  if (!serverAuthenticated) {
    return (
      <AdminLoginPage
        onSuccess={(signedInRole) => {
          setRole(signedInRole);
          setServerAuthenticated(true);
          refreshAdminOrders();
        }}
      />
    );
  }

  const isOwnerRole = role === 'owner';

  return (
    <AdminLayout
      activeTab={activeTab}
      setActiveTab={(tab) => {
        if (!isOwnerRole && (tab === 'analytics' || tab === 'settings')) {
          return;
        }
        setActiveTab(tab);
      }}
      onNavigateHome={() => router.push('/')}
      isOwnerRole={isOwnerRole}
    >
      {activeTab === 'overview' && (
        <DashboardOverview
          isOwnerRole={isOwnerRole}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      )}
      {activeTab === 'orders' && <OrderManagement isOwnerRole={isOwnerRole} />}
      {activeTab === 'products' && <ProductManagement isOwnerRole={isOwnerRole} />}
      {activeTab === 'returns' && <ReturnsRefundsManagement isOwnerRole={isOwnerRole} />}
      {activeTab === 'customers' && <CustomerManagement isOwnerRole={isOwnerRole} />}
      {activeTab === 'analytics' && isOwnerRole && <AnalyticsReports />}
      {activeTab === 'settings' && isOwnerRole && <SettingsManagement />}
    </AdminLayout>
  );
};
