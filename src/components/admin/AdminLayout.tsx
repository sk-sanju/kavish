'use client';

import React, { useState } from 'react';
import {
  ClipboardList,
  Package,
  RefreshCw,
  Users,
  BarChart3,
  Settings,
  Sun,
  LogOut,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAdmin } from '../../context/AdminContext';

const logoImg = '/assets/logo.png';

export type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'returns'
  | 'customers'
  | 'analytics'
  | 'settings';

interface AdminLayoutProps {
  activeTab: AdminTab;
  setActiveTab: (tab: AdminTab) => void;
  children: React.ReactNode;
  onNavigateHome: () => void;
  isOwnerRole?: boolean;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  setActiveTab,
  children,
  onNavigateHome,
  isOwnerRole = true,
}) => {
  const { logoutAdmin, adminProfile, adminOrders, user } = useAuth();
  const { returnRequests } = useAdmin();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const ordersList = adminOrders.length > 0 ? adminOrders : user.orders;
  const toPackCount = ordersList.filter(
    (o) => o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing'
  ).length;
  const waitingReturnsCount = returnRequests.filter(
    (r) => r.status === 'Requested' || r.status === 'Under Review'
  ).length;

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
    ownerOnly?: boolean;
  }> = [
    { id: 'overview', label: 'Today', icon: Sun },
    { id: 'orders', label: 'Orders', icon: ClipboardList, count: toPackCount },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'returns', label: 'Exchanges & Refunds', icon: RefreshCw, count: waitingReturnsCount },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'analytics', label: 'Reports', icon: BarChart3, ownerOnly: true },
    { id: 'settings', label: 'Settings', icon: Settings, ownerOnly: true },
  ];

  const visibleNav = navItems.filter((item) => !item.ownerOnly || isOwnerRole);

  const handleSignOut = async () => {
    try {
      await fetch('/api/admin/session', { method: 'DELETE' });
    } catch {
      // ignore network error on sign-out
    }
    logoutAdmin();
    onNavigateHome();
  };

  return (
    <div className="h-dvh overflow-hidden bg-[#F8F5EF] flex flex-col font-sans text-[#292522]">
      {/* Top Bar */}
      <header className="bg-[#FFFFFF] border-b border-[#E6DFD3] shrink-0 z-40 px-3 sm:px-5 pt-safe pl-safe pr-safe h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="lg:hidden p-1.5 text-[#292522] hover:bg-[#F8F5EF] rounded-md cursor-pointer"
            aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <img src={logoImg} alt="Kavish Handlooms" className="h-10 w-auto object-contain mix-blend-multiply" />
            <span className="text-xs font-semibold text-[#5C554E] border-l border-[#E6DFD3] pl-2.5 hidden sm:inline">
              Shop Admin
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#292522] bg-[#F8F5EF] hover:bg-[#EFEAE0] border border-[#E6DFD3] rounded-md cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">View Store</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#E6DFD3] text-xs">
            <span className="font-medium text-[#292522]">{adminProfile.name}</span>
            <span className="px-1.5 py-0.5 rounded-sm bg-[#F8F5EF] border border-[#E6DFD3] text-[11px] text-[#5C554E]">
              {isOwnerRole ? 'Owner' : 'Staff'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-[#5C554E] hover:text-[#641E2B] hover:bg-[#F8F5EF] rounded-md cursor-pointer"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden md:inline">Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 top-14 lg:top-0 z-30 w-60 max-w-[85vw] lg:w-56 shrink-0 h-[calc(100dvh-3.5rem)] lg:h-full overflow-y-auto bg-[#FFFFFF] border-r border-[#E6DFD3] transition-transform duration-200 lg:translate-x-0 pb-safe ${
            sidebarOpen ? 'translate-x-0 shadow-lg' : '-translate-x-full'
          }`}
        >
          <nav aria-label="Admin sections" className="p-2.5 space-y-0.5">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full px-3 py-2 rounded-md text-sm flex items-center justify-between transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#641E2B] text-[#FFFFFF] font-medium'
                      : 'text-[#292522] hover:bg-[#F8F5EF]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`text-xs tabular-nums px-1.5 py-0.5 rounded-sm font-medium ${
                        isActive
                          ? 'bg-[#FFFFFF]/20 text-[#FFFFFF]'
                          : 'bg-[#F8F5EF] text-[#641E2B] border border-[#E6DFD3]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 top-14 z-20 bg-[#292522]/30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content — only this area scrolls */}
        <main className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden p-4 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
          {children}
        </main>
      </div>
    </div>
  );
};
