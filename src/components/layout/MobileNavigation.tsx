'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Home, LayoutGrid, Search, ShoppingBag, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useModal } from '../../context/ModalContext';
import { useAuth } from '../../context/AuthContext';

export const MobileNavigation: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname() || '';
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { itemCount, setIsCartOpen } = useCart();
  const { setIsSearchOpen } = useModal();
  const { isCustomerLoggedIn, openCustomerAuthModal } = useAuth();

  const isHome = pathname === '/';
  const isShop =
    pathname.startsWith('/shop') ||
    pathname.startsWith('/women') ||
    pathname.startsWith('/men') ||
    pathname.startsWith('/kids') ||
    pathname.startsWith('/bridal-festive');
  const isAccount = pathname.startsWith('/account') || pathname.startsWith('/track-order');

  return (
    <nav
      aria-label="Bottom navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F8F5EF]/98 backdrop-blur-md border-t border-[#E6DFD3] px-1 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] pl-safe pr-safe flex items-center justify-around shadow-[0_-4px_16px_rgba(41,37,34,0.06)]"
    >
      <button
        type="button"
        onClick={() => router.push('/')}
        aria-current={isHome ? 'page' : undefined}
        className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 min-h-[44px] py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#641E2B] ${
          isHome ? 'text-[#641E2B] font-semibold' : 'text-[#5C554E]'
        }`}
      >
        <Home className="w-5 h-5 shrink-0" />
        <span className="truncate max-w-full">Home</span>
      </button>

      <button
        type="button"
        onClick={() => router.push('/shop')}
        aria-current={isShop ? 'page' : undefined}
        className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 min-h-[44px] py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#641E2B] ${
          isShop ? 'text-[#641E2B] font-semibold' : 'text-[#5C554E]'
        }`}
      >
        <LayoutGrid className="w-5 h-5 shrink-0" />
        <span className="truncate max-w-full">Shop</span>
      </button>

      <button
        type="button"
        onClick={() => setIsSearchOpen(true)}
        className="flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 min-h-[44px] py-1 rounded-lg text-[11px] font-medium text-[#5C554E] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#641E2B]"
      >
        <Search className="w-5 h-5 shrink-0" />
        <span className="truncate max-w-full">Search</span>
      </button>

      <button
        type="button"
        onClick={() => setIsCartOpen(true)}
        className="flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 min-h-[44px] py-1 rounded-lg text-[11px] font-medium text-[#5C554E] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#641E2B]"
      >
        <div className="relative">
          <ShoppingBag className="w-5 h-5 shrink-0" />
          {mounted && itemCount > 0 && (
            <span className="absolute -top-1.5 -right-2 bg-[#641E2B] text-[#FFFFFF] font-bold text-[10px] min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center">
              {itemCount}
            </span>
          )}
        </div>
        <span className="truncate max-w-full">Bag</span>
      </button>

      <button
        type="button"
        onClick={() => {
          if (isCustomerLoggedIn) {
            router.push('/account');
          } else {
            openCustomerAuthModal('login');
          }
        }}
        aria-current={isAccount ? 'page' : undefined}
        className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 min-h-[44px] py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#641E2B] ${
          isAccount ? 'text-[#641E2B] font-semibold' : 'text-[#5C554E]'
        }`}
      >
        <User className="w-5 h-5 shrink-0" />
        <span className="truncate max-w-full">Account</span>
      </button>
    </nav>
  );
};
