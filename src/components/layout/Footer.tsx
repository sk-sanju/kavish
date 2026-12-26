'use client';

import React, { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { POLICY_CONFIG } from '../../config/policyConfig';
import { useAdmin } from '../../context/AdminContext';

const logoImg = '/assets/logo.png';

interface FooterProps {
  onNavigate: (view: string, categoryFilter?: string, collectionFilter?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { storeContent } = useAdmin();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [newsletterMessage, setNewsletterMessage] = useState('Thank you for subscribing.');

  const contact = storeContent?.contactInfo;
  const atelierAddress = contact?.addressLine1
    ? `${contact.addressLine1}${contact.addressLine2 ? ', ' + contact.addressLine2 : ''}`
    : POLICY_CONFIG.ATELIER_ADDRESS.FULL;
  const supportPhone = contact?.phone || POLICY_CONFIG.SUPPORT_PHONE;
  const supportEmail = POLICY_CONFIG.SUPPORT_EMAIL;
  const visitingHours = contact?.visitingHoursLine1 || POLICY_CONFIG.WORKING_HOURS;
  const whatsappNumber = contact?.whatsappNumber || POLICY_CONFIG.WHATSAPP_NUMBER;

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail || !newsletterEmail.includes('@')) return;
    setNewsletterLoading(true);
    setNewsletterError(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setNewsletterError(data?.error || 'Could not subscribe right now.');
        return;
      }
      setNewsletterMessage(data.message || 'Thank you for subscribing.');
      setNewsletterSubscribed(true);
      setNewsletterEmail('');
    } catch {
      setNewsletterError('Network error. Please try again.');
    } finally {
      setNewsletterLoading(false);
    }
  };

  return (
    <footer className="bg-[#292522] text-[#F8F5EF] pt-12 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-10 border-t-2 border-[#641E2B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pl-safe pr-safe">
        {/* Main Footer Directory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 pb-10">
          {/* Brand & Contact (4 cols) */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-4 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center cursor-pointer hover:opacity-90 transition-opacity"
              aria-label="Kavish Handlooms Home"
            >
              <img
                src={logoImg}
                alt="Kavish Handlooms"
                width={180}
                height={60}
                loading="lazy"
                decoding="async"
                className="h-14 sm:h-16 w-auto object-contain"
              />
            </button>

            <p className="text-sm text-[#E6DFD3] leading-relaxed max-w-sm">
              Handwoven Kuthampully sarees, set mundus, shirts and kids&rsquo; wear from Thrissur, Kerala.
            </p>

            <address className="not-italic space-y-2.5 text-sm text-[#E6DFD3]">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#B99A61] shrink-0 mt-0.5" />
                <span className="leading-snug">{atelierAddress}</span>
              </p>
              <p className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#B99A61] shrink-0 mt-0.5" />
                <span>
                  <a
                    href={`tel:${supportPhone.replace(/\s+/g, '')}`}
                    className="hover:text-[#FFFFFF] underline-offset-2 hover:underline tabular-nums"
                  >
                    {supportPhone}
                  </a>
                  <span className="block text-xs text-[#CFC6B8] mt-0.5">{visitingHours}</span>
                </span>
              </p>
              <p className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-[#B99A61] shrink-0" />
                <a
                  href={`mailto:${supportEmail}`}
                  className="hover:text-[#FFFFFF] underline underline-offset-2 break-all sm:break-normal"
                >
                  {supportEmail}
                </a>
              </p>
            </address>

            <a
              href={`https://wa.me/${whatsappNumber}?text=Hello%20Kavish%20Handlooms%2C%20I%20would%20like%20help%20with%20an%20order.`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#641E2B] hover:bg-[#7D2838] text-[#FFFFFF] text-sm font-medium transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Support</span>
            </a>
          </div>

          {/* Shop (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-serif text-base font-semibold text-[#FFFFFF]">Shop</h3>
            <ul className="space-y-2.5 text-sm text-[#E6DFD3]">
              <li>
                <button type="button" onClick={() => onNavigate('women')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Sarees
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('men')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Men
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('kids')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Kids
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('bridal-festive')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Bridal &amp; Festive
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('shop')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Shop All
                </button>
              </li>
            </ul>
          </div>

          {/* Help (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-serif text-base font-semibold text-[#FFFFFF]">Help</h3>
            <ul className="space-y-2.5 text-sm text-[#E6DFD3]">
              <li>
                <button type="button" onClick={() => onNavigate('track-order')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Track Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('account')} className="hover:text-[#FFFFFF] cursor-pointer">
                  My Account
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#FFFFFF] cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('faq')} className="hover:text-[#FFFFFF] cursor-pointer">
                  FAQ
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Policies (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-serif text-base font-semibold text-[#FFFFFF]">Policies</h3>
            <ul className="space-y-2.5 text-sm text-[#E6DFD3]">
              <li>
                <button type="button" onClick={() => onNavigate('shipping-policy')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Shipping Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('return-refund-policy')} className="hover:text-[#FFFFFF] cursor-pointer">
                  {POLICY_CONFIG.RETURN_WINDOW_DAYS}-Day Size Exchange
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('payment-information')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Payment Information
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('privacy-policy')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('terms-and-conditions')} className="hover:text-[#FFFFFF] cursor-pointer">
                  Terms &amp; Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-serif text-base font-semibold text-[#FFFFFF]">Newsletter</h3>
            <p className="text-sm text-[#E6DFD3] leading-relaxed">
              Updates on new weaves and festive releases.
            </p>
            {newsletterSubscribed ? (
              <div className="p-3 rounded-lg bg-[#3A3430] border border-[#B99A61]/50 flex items-start gap-2 text-xs text-[#F8F5EF]">
                <CheckCircle2 className="w-4 h-4 text-[#B99A61] shrink-0 mt-0.5" />
                <span>{newsletterMessage}</span>
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="space-y-2">
                <label htmlFor="footer-newsletter" className="sr-only">
                  Email address
                </label>
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  placeholder="Your email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-[#3A3430] border border-[#5C554E] text-base sm:text-sm text-[#FFFFFF] placeholder-[#CFC6B8] focus:outline-none focus:border-[#B99A61]"
                />
                {newsletterError && (
                  <p className="text-xs text-[#F5B7B1]">{newsletterError}</p>
                )}
                <button
                  type="submit"
                  disabled={newsletterLoading}
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-[#B99A61] hover:bg-[#CEB481] text-[#292522] text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <span>{newsletterLoading ? 'Subscribing...' : 'Subscribe'}</span>
                  {!newsletterLoading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Accepted Payments & Copyright Row */}
        <div className="pt-5 border-t border-[#5C554E]/60 flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
            <span className="text-xs font-medium text-[#CFC6B8] mr-1">
              We accept:
            </span>

            {/* UPI */}
            <span className="h-7 px-2.5 rounded bg-[#FFFFFF] inline-flex items-center justify-center text-xs font-black tracking-tight text-[#097939]">
              U<span className="text-[#E76C24]">P</span>I
            </span>

            {/* Google Pay */}
            <span className="h-7 px-2.5 rounded bg-[#FFFFFF] inline-flex items-center justify-center text-[11px] font-bold text-[#292522]">
              GPay
            </span>

            {/* PhonePe */}
            <span className="h-7 px-2.5 rounded bg-[#5F259F] inline-flex items-center justify-center text-[11px] font-bold text-[#FFFFFF]">
              PhonePe
            </span>

            {/* Paytm */}
            <span className="h-7 px-2.5 rounded bg-[#FFFFFF] inline-flex items-center justify-center text-[11px] font-extrabold text-[#002970]">
              Pay<span className="text-[#00BAF2]">tm</span>
            </span>

            {/* Visa */}
            <span className="h-7 px-2.5 rounded bg-[#FFFFFF] inline-flex items-center justify-center text-xs font-black italic tracking-wider text-[#1A1F71]">
              VISA
            </span>

            {/* Mastercard */}
            <span
              className="h-7 px-2.5 rounded bg-[#FFFFFF] inline-flex items-center justify-center"
              aria-label="Mastercard"
            >
              <span className="flex items-center -space-x-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-[#EB001B]" />
                <span className="w-3.5 h-3.5 rounded-full bg-[#F79E1B]/90" />
              </span>
            </span>

            {/* RuPay */}
            <span className="h-7 px-2.5 rounded bg-[#FFFFFF] inline-flex items-center justify-center text-[11px] font-extrabold text-[#097939]">
              Ru<span className="text-[#095797]">Pay</span>
            </span>
          </div>

          <p className="text-xs text-[#CFC6B8] text-center lg:text-right">
            © {new Date().getFullYear()} {POLICY_CONFIG.COMPANY_LEGAL_NAME} All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
