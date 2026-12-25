'use client';

import React from 'react';
import { ShieldCheck, Truck, RefreshCw, Lock } from 'lucide-react';
import { POLICY_CONFIG } from '../../config/policyConfig';
import { useCart } from '../../context/CartContext';

export const TrustStrip: React.FC = () => {
  const { shippingConfig } = useCart();

  const freeThreshold = shippingConfig?.freeShippingThreshold ?? POLICY_CONFIG.FREE_SHIPPING_THRESHOLD;
  const flatCharge = shippingConfig?.standardFlatRate ?? POLICY_CONFIG.SHIPPING_CHARGE;

  const deliveryCopy =
    freeThreshold > 0
      ? `Free above ₹${freeThreshold.toLocaleString('en-IN')} • ₹${flatCharge} flat below.`
      : flatCharge === 0
      ? 'Free standard delivery across India.'
      : `Flat ₹${flatCharge} delivery across India.`;

  const trustItems = [
    {
      icon: ShieldCheck,
      title: 'Authentic Handloom',
      description: 'Handwoven in Kuthampully, Thrissur.',
    },
    {
      icon: Truck,
      title: 'Pan-India Delivery',
      description: deliveryCopy,
    },
    {
      icon: RefreshCw,
      title: `${POLICY_CONFIG.RETURN_WINDOW_DAYS}-Day Size Exchange`,
      description: 'Simple doorstep exchange for size issues.',
    },
    {
      icon: Lock,
      title: 'Secure Payment',
      description: 'UPI, cards, net banking & COD via Razorpay.',
    },
  ];

  return (
    <section aria-label="Store guarantees" className="py-10 bg-[#FCFBF8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {trustItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 p-4 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3]"
              >
                <div className="w-10 h-10 rounded-lg bg-[#641E2B]/8 text-[#641E2B] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-sans text-sm font-semibold text-[#292522]">{item.title}</h3>
                  <p className="text-xs text-[#5C554E] mt-0.5 leading-relaxed">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
