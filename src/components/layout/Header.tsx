'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Search, ShoppingBag, User, Menu, X, ChevronDown, LogOut, Package, MapPin } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useModal } from '../../context/ModalContext';
import { useAuth } from '../../context/AuthContext';

const logoImg = '/assets/logo.png';

const NAV_ITEMS = [
  { label: 'Sarees', href: '/women', match: ['/women', '/shop/category/women', '/shop/category/kasavu-sarees'] },
  { label: 'Men', href: '/men', match: ['/men', '/shop/category/men', '/shop/category/mens-mundu-shirts'] },
  { label: 'Kids', href: '/kids', match: ['/kids', '/shop/category/kids', '/shop/category/kids-ethnic-wear'] },
  { label: 'Bridal & Festive', href: '/bridal-festive', match: ['/bridal-festive', '/shop/collection/bridal-edit', '/shop/collection/festive-edit'] },
];

export const Header: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname() || '';

  const { itemCount, setIsCartOpen } = useCart();
  const { setIsSearchOpen, isMobileMenuOpen, setIsMobileMenuOpen } = useModal();
  const { isCustomerLoggedIn, logoutCustomer, openCustomerAuthModal, user } = useAuth();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAccountMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [setIsMobileMenuOpen]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileMenuOpen]);

  const navigateTo = (href: string) => {
    setIsMobileMenuOpen(false);
    setIsAccountMenuOpen(false);
    router.push(href);
  };

  const getFirstName = (fullName?: string) => {
    if (!fullName) return 'Account';
    return fullName.trim().split(' ')[0];
  };

  return (
    <header
      className={`sticky top-0 z-40 pt-safe transition-colors duration-200 ${
        isScrolled
          ? 'glass-header border-b border-[#E6DFD3] shadow-xs'
          : 'bg-[#F8F5EF] border-b border-[#E6DFD3]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pl-safe pr-safe">
        <div className="flex items-center justify-between gap-2 h-16 sm:h-[72px]">
          {/* Mobile menu toggle */}
          <div className="flex items-center lg:hidden shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 -ml-1 text-[#292522] hover:text-[#641E2B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#641E2B] rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Logo */}
          <button
            type="button"
            onClick={() => navigateTo('/')}
            className="flex items-center min-w-0 shrink cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#641E2B] rounded-md"
            aria-label="Kavish Handlooms Home"
          >
            <img
              src={logoImg}
              alt="Kavish Handlooms"
              width={180}
              height={60}
              decoding="async"
              className="h-10 min-[360px]:h-12 sm:h-14 md:h-[60px] w-auto max-w-[160px] min-[360px]:max-w-none object-contain mix-blend-multiply"
            />
          </button>

          {/* Primary desktop nav: Sarees, Men, Kids, Bridal & Festive */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-8 text-sm font-medium text-[#292522]">
            {NAV_ITEMS.map((item) => {
              const isActive = item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navigateTo(item.href)}
                  className={`relative py-2 transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#641E2B] rounded-sm ${
                    isActive ? 'text-[#641E2B] font-semibold' : 'hover:text-[#641E2B]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#641E2B] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Utilities: Search, Account, Bag */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#292522] hover:text-[#641E2B] transition-colors rounded-full hover:bg-[#E6DFD3]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#641E2B] cursor-pointer"
              aria-label="Search products"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Account */}
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => {
                  if (isCustomerLoggedIn) {
                    setIsAccountMenuOpen((prev) => !prev);
                  } else {
                    openCustomerAuthModal('login');
                  }
                }}
                className="hidden sm:flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-2.5 text-[#292522] hover:text-[#641E2B] transition-colors rounded-full hover:bg-[#E6DFD3]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#641E2B] cursor-pointer"
                aria-label={mounted && isCustomerLoggedIn ? `Account (${user.name})` : 'Sign in to your account'}
                aria-expanded={isCustomerLoggedIn ? isAccountMenuOpen : undefined}
              >
                <User className="w-5 h-5" />
                <span className="hidden xl:inline text-sm font-medium">
                  {mounted && isCustomerLoggedIn ? getFirstName(user.name) : 'Account'}
                </span>
                {mounted && isCustomerLoggedIn && <ChevronDown className="w-3.5 h-3.5 text-[#5C554E]" />}
              </button>

              {isAccountMenuOpen && isCustomerLoggedIn && (
                <div className="absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-1.5rem)] bg-[#FFFFFF] border border-[#E6DFD3] shadow-lg rounded-xl p-2 z-50 text-[#292522] animate-fadeIn">
                  <div className="px-3 py-2 border-b border-[#E6DFD3] mb-1">
                    <p className="font-semibold text-sm text-[#292522] truncate">{user.name}</p>
                    <p className="text-xs text-[#5C554E] truncate">{user.email || user.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('/account')}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-[#F8F5EF] flex items-center gap-2 cursor-pointer"
                  >
                    <Package className="w-4 h-4 text-[#641E2B]" />
                    <span>Orders &amp; Tracking</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('/account')}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-[#F8F5EF] flex items-center gap-2 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-[#641E2B]" />
                    <span>Saved Addresses</span>
                  </button>
                  <div className="mt-1 pt-1 border-t border-[#E6DFD3]">
                    <button
                      type="button"
                      onClick={() => {
                        logoutCustomer();
                        setIsAccountMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#641E2B] hover:bg-[#F8F5EF] flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bag */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-[#292522] hover:text-[#641E2B] transition-colors rounded-full hover:bg-[#E6DFD3]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#641E2B] cursor-pointer"
              aria-label={`Shopping bag${mounted && itemCount > 0 ? `, ${itemCount} items` : ''}`}
            >
              <ShoppingBag className="w-5 h-5" />
              {mounted && itemCount > 0 && (
                <span className="absolute top-1 right-1 bg-[#641E2B] text-[#FFFFFF] text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 top-[calc(4rem+env(safe-area-inset-top,0px))] sm:top-[calc(72px+env(safe-area-inset-top,0px))] z-50 bg-[#F8F5EF] px-5 pl-safe pr-safe py-6 overflow-y-auto pb-[calc(6rem+env(safe-area-inset-bottom,0px))] border-t border-[#E6DFD3] animate-fadeIn">
          <nav aria-label="Mobile menu" className="flex flex-col divide-y divide-[#E6DFD3]">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => navigateTo(item.href)}
                className="text-left py-4 text-base font-medium text-[#292522] hover:text-[#641E2B] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigateTo('/shop')}
              className="text-left py-4 text-base font-medium text-[#292522] hover:text-[#641E2B] cursor-pointer"
            >
              Shop All
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/about')}
              className="text-left py-4 text-base font-medium text-[#292522] hover:text-[#641E2B] cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/track-order')}
              className="text-left py-4 text-base font-medium text-[#292522] hover:text-[#641E2B] cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/contact')}
              className="text-left py-4 text-base font-medium text-[#292522] hover:text-[#641E2B] cursor-pointer"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => {
                if (isCustomerLoggedIn) {
                  navigateTo('/account');
                } else {
                  setIsMobileMenuOpen(false);
                  openCustomerAuthModal('login');
                }
              }}
              className="text-left py-4 text-base font-semibold text-[#641E2B] flex items-center justify-between cursor-pointer"
            >
              <span>{mounted && isCustomerLoggedIn ? `Account (${getFirstName(user.name)})` : 'Sign In / Account'}</span>
              <User className="w-5 h-5" />
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
