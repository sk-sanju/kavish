'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2, Lock, ArrowRight, ShieldCheck, AlertCircle, ShoppingCart,
  Copy, ExternalLink, Check
} from 'lucide-react';
const logoImg = '/assets/logo.png';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductContext';
import { useCurrency } from '../context/CurrencyContext';
import { initializeRazorpayPayment } from '../utils/razorpay';
import { sendOrderNotificationEmail } from '../utils/emailService';
import { POLICY_CONFIG } from '../config/policyConfig';
import { OptimizedImage } from '../components/common/OptimizedImage';
import type { Address, Order } from '../types';

interface CheckoutPageProps {
  onOrderSuccess?: (order: Order) => void;
  onNavigateHome: () => void;
}

type PaymentOption = 'razorpay' | 'direct_upi' | 'razorpay_link' | 'card' | 'cod';

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ onOrderSuccess, onNavigateHome }) => {
  const router = useRouter();
  const { cart, subtotal, discount, shippingFee, total, clearCart, appliedPromoCode } = useCart();
  const { user, addOrder, setSelectedTrackingOrder } = useAuth();
  const { deductInventoryForOrder, incrementPromoUsage } = useProducts();
  const { formatPrice } = useCurrency();

  const [step, setStep] = useState<1 | 2>(1);

  // Address State
  const defaultAddr = user.addresses.find((a) => a.isDefault) || user.addresses[0] || {
    id: 'addr-new',
    name: user.name !== 'Valued Customer' ? user.name : '',
    phone: user.phone || '',
    street: '',
    locality: '',
    city: '',
    state: 'Kerala',
    pincode: ''
  };

  const [shippingAddress, setShippingAddress] = useState<Address>(defaultAddr);
  const [customerEmail, setCustomerEmail] = useState<string>(user.email || '');
  const [paymentOption, setPaymentOption] = useState<PaymentOption>('razorpay');
  const [copiedUPI, setCopiedUPI] = useState(false);
  const [upiTransactionRef, setUpiTransactionRef] = useState('');

  // Legal Consent Checkbox
  const [agreedToTerms, setAgreedToTerms] = useState(true);

  // Processing & Error State
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isLookingUpPin, setIsLookingUpPin] = useState(false);
  const [pinLookupNote, setPinLookupNote] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const handlePincodeAutoFill = async (rawPin: string) => {
    const cleanPin = rawPin.replace(/[^0-9]/g, '').slice(0, 6);
    setShippingAddress((prev) => ({ ...prev, pincode: cleanPin }));
    if (validationErrors.pincode) setValidationErrors((prev) => ({ ...prev, pincode: '' }));
    setPinLookupNote(null);

    if (cleanPin.length === 6) {
      setIsLookingUpPin(true);
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${cleanPin}`);
        const data = await res.json();
        const po = Array.isArray(data) && data[0]?.PostOffice?.[0];
        if (po) {
          setShippingAddress((prev) => ({
            ...prev,
            pincode: cleanPin,
            city: po.District || prev.city,
            state: po.State || prev.state,
          }));
          setValidationErrors((prev) => ({ ...prev, city: '', pincode: '' }));
          setPinLookupNote(`Auto-filled: ${po.District}, ${po.State}`);
        } else {
          setPinLookupNote('PIN code not found. Please enter city and state manually.');
        }
      } catch {
        setPinLookupNote('Could not auto-fill PIN code. Please enter city and state manually.');
      } finally {
        setIsLookingUpPin(false);
      }
    }
  };

  // Validation function
  const validateAddressForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!shippingAddress.name || shippingAddress.name.trim().length < 2) {
      errors.name = 'Please enter your full name (minimum 2 characters).';
    }

    const cleanPhone = shippingAddress.phone.replace(/[^0-9]/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      errors.phone = 'Please enter a valid 10-digit Indian mobile number.';
    }

    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      errors.email = 'Please enter a valid email address for your order confirmation receipt.';
    }

    if (!shippingAddress.street || shippingAddress.street.trim().length < 5) {
      errors.street = 'Please enter your street address / apartment / house details.';
    }

    if (!shippingAddress.city || shippingAddress.city.trim().length < 2) {
      errors.city = 'Please enter your city/town.';
    }

    const cleanPin = shippingAddress.pincode.replace(/[^0-9]/g, '');
    if (!cleanPin || cleanPin.length !== 6) {
      errors.pincode = 'Please enter a valid 6-digit postal PIN code.';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleContinueToDelivery = () => {
    if (!validateAddressForm()) return;
    handleProcessPayment();
  };

  // Finalize order upon verified payment or chosen method
  const finalizeOrder = (
    paymentDetailsMethod: string,
    customOrderId?: string,
    customInvoiceId?: string,
    paymentStatus: 'Pending' | 'Paid' = 'Pending',
    fulfillmentStatus: 'Pending' | 'Confirmed' | 'Processing' = 'Pending'
  ) => {
    const orderNum = Math.floor(10000 + Math.random() * 90000);
    const finalOrderId = customOrderId || `KV-ORD-${orderNum}`;
    const finalInvoiceId = customInvoiceId || `KV-INV-2026-${orderNum}`;

    const newOrder: Order = {
      id: finalOrderId,
      invoiceId: finalInvoiceId,
      date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      status: fulfillmentStatus,
      paymentStatus: paymentStatus,
      items: cart.map((c) => ({
        product: c.product,
        size: c.selectedSize,
        color: c.selectedColor,
        quantity: c.quantity,
        price: c.product.price
      })),
      subtotal,
      discount,
      shippingFee,
      total,
      shippingAddress: {
        ...shippingAddress,
        phone: shippingAddress.phone.trim(),
        ...(customerEmail.trim() ? { email: customerEmail.trim() } : {}),
      } as Address,
      paymentMethod: paymentDetailsMethod,
      trackingNumber: `KV-TRK-${Math.floor(100000 + Math.random() * 900000)}`,
      estimatedDelivery: '4–10 days (Inside India)',
      timeline: [
        {
          id: `tl-${Date.now()}`,
          previousStatus: 'None',
          newStatus: fulfillmentStatus,
          timestamp: new Date().toISOString(),
          staffName: 'Customer (Online Checkout)',
          remarks: `Order placed successfully. Payment: ${paymentStatus} via ${paymentDetailsMethod}`
        }
      ]
    };

    // Deduct stock in real-time in Supabase products table
    deductInventoryForOrder(cart.map((c) => ({ product: c.product, quantity: c.quantity })));

    // Increment coupon usage in Supabase promo_offers table if applied
    if (appliedPromoCode) {
      incrementPromoUsage(appliedPromoCode);
    }

    addOrder(newOrder);
    clearCart();
    setIsProcessingPayment(false);
    setSelectedTrackingOrder(newOrder);

    // Trigger customer and admin notifications
    sendOrderNotificationEmail(newOrder, POLICY_CONFIG.ADMIN_NOTIFICATION_EMAIL);

    if (onOrderSuccess) {
      onOrderSuccess(newOrder);
    }

    // Navigate to dedicated Order Success route
    router.push(`/order-success?orderId=${newOrder.id}`);
  };

  const handleProcessPayment = () => {
    if (isProcessingPayment) return;

    if (!agreedToTerms) {
      setPaymentError('Please accept the store Terms & Conditions and Privacy Policy to proceed.');
      return;
    }

    if (cart.length === 0) {
      setPaymentError('Your cart is empty. Please add items before checking out.');
      return;
    }

    // Re-verify address fields before payment
    if (!validateAddressForm()) {
      setStep(1);
      return;
    }

    setPaymentError(null);

    const orderNum = Math.floor(10000 + Math.random() * 90000);
    const generatedOrderId = `KV-ORD-${orderNum}`;
    const generatedInvoiceId = `KV-INV-2026-${orderNum}`;

    // Launch Razorpay Checkout popup directly
    setIsProcessingPayment(true);
    initializeRazorpayPayment({
      amountInINR: total,
      orderId: generatedOrderId,
      invoiceId: generatedInvoiceId,
      customerName: shippingAddress.name,
      customerEmail: customerEmail.trim(),
      customerPhone: shippingAddress.phone.trim(),
      onSuccess: (paymentId) => {
        finalizeOrder(`Razorpay (${paymentId})`, generatedOrderId, generatedInvoiceId, 'Paid', 'Processing');
      },
      onFailure: (err) => {
        setIsProcessingPayment(false);
        setPaymentError(err);
      }
    });
  };

  if (cart.length === 0) {
    return (
      <div className="py-16 bg-[#F8F5EF] min-h-[75dvh] flex items-center justify-center p-4 animate-fadeIn">
        <div className="bg-white p-8 sm:p-12 border border-[#E6DFD3] rounded-2xl shadow-xl max-w-md w-full text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#641E2B] text-[#B99A61] flex items-center justify-center mx-auto shadow-md">
            <ShoppingCart className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#641E2B]">
            Your Bag is Empty
          </h2>
          <p className="text-xs text-[#5C554E] leading-relaxed">
            Please select authentic Kuthampully handlooms from our collection to begin checkout.
          </p>
          <button
            onClick={() => router.push('/shop')}
            className="w-full bg-[#641E2B] text-[#FFFFFF] hover:bg-[#B99A61] hover:text-[#641E2B] py-3.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-all border border-[#B99A61] shadow-md cursor-pointer"
          >
            Explore Handloom Collection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12 bg-[#F8F5EF] min-h-dvh animate-fadeIn pb-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:pb-12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pl-safe pr-safe">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#292522] mb-6">
          Checkout
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
          
          {/* Main Checkout Form */}
          <div className="lg:col-span-7 bg-white p-5 sm:p-8 border border-[#E6DFD3] rounded-2xl shadow-xs">
            
            {/* Step 1: Shipping Address & Contact */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3">
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#292522]">
                    1. Shipping Address &amp; Contact
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
                  <div>
                    <label className="block text-[#5C554E] font-semibold mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.name}
                      onChange={(e) => {
                        setShippingAddress({ ...shippingAddress, name: e.target.value });
                        if (validationErrors.name) setValidationErrors({ ...validationErrors, name: '' });
                      }}
                      placeholder="e.g. Ananya Suresh"
                      className={`w-full border p-3 focus:outline-none focus:border-[#B99A61] rounded-xl ${
                        validationErrors.name ? 'border-red-500 bg-red-50/50' : 'border-[#E6DFD3]'
                      }`}
                    />
                    {validationErrors.name && (
                      <p className="text-red-600 text-[10px] mt-1">{validationErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[#5C554E] font-semibold mb-1">
                      Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={shippingAddress.phone}
                      onChange={(e) => {
                        setShippingAddress({ ...shippingAddress, phone: e.target.value });
                        if (validationErrors.phone) setValidationErrors({ ...validationErrors, phone: '' });
                      }}
                      placeholder="e.g. 9847012345"
                      className={`w-full border p-3 focus:outline-none focus:border-[#B99A61] rounded-xl ${
                        validationErrors.phone ? 'border-red-500 bg-red-50/50' : 'border-[#E6DFD3]'
                      }`}
                    />
                    {validationErrors.phone && (
                      <p className="text-red-600 text-[10px] mt-1">{validationErrors.phone}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[#5C554E] font-semibold mb-1">
                      Email Address (For Tax Invoice &amp; Tracking) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => {
                        setCustomerEmail(e.target.value);
                        if (validationErrors.email) setValidationErrors({ ...validationErrors, email: '' });
                      }}
                      placeholder="e.g. patron@kavish.com"
                      className={`w-full border p-3 focus:outline-none focus:border-[#B99A61] rounded-xl ${
                        validationErrors.email ? 'border-red-500 bg-red-50/50' : 'border-[#E6DFD3]'
                      }`}
                    />
                    {validationErrors.email && (
                      <p className="text-red-600 text-[10px] mt-1">{validationErrors.email}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[#5C554E] font-semibold mb-1">
                      Street Address / House No. / Villa / Apartment <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.street}
                      onChange={(e) => {
                        setShippingAddress({ ...shippingAddress, street: e.target.value });
                        if (validationErrors.street) setValidationErrors({ ...validationErrors, street: '' });
                      }}
                      placeholder="e.g. Flat 4B, Heritage Enclave, Main Road"
                      className={`w-full border p-3 focus:outline-none focus:border-[#B99A61] rounded-xl ${
                        validationErrors.street ? 'border-red-500 bg-red-50/50' : 'border-[#E6DFD3]'
                      }`}
                    />
                    {validationErrors.street && (
                      <p className="text-red-600 text-[10px] mt-1">{validationErrors.street}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[#5C554E] font-semibold mb-1">
                      City / District <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.city}
                      onChange={(e) => {
                        setShippingAddress({ ...shippingAddress, city: e.target.value });
                        if (validationErrors.city) setValidationErrors({ ...validationErrors, city: '' });
                      }}
                      placeholder="e.g. Thrissur / Kochi / Bengaluru"
                      className={`w-full border p-3 focus:outline-none focus:border-[#B99A61] rounded-xl ${
                        validationErrors.city ? 'border-red-500 bg-red-50/50' : 'border-[#E6DFD3]'
                      }`}
                    />
                    {validationErrors.city && (
                      <p className="text-red-600 text-[10px] mt-1">{validationErrors.city}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[#5C554E] font-semibold mb-1">
                      Postal PIN Code (6 Digits) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={shippingAddress.pincode}
                      onChange={(e) => handlePincodeAutoFill(e.target.value)}
                      placeholder="e.g. 680594"
                      className={`w-full border p-3 focus:outline-none focus:border-[#641E2B] rounded-xl bg-[#FFFFFF] ${
                        validationErrors.pincode ? 'border-red-500 bg-red-50/50' : 'border-[#E6DFD3]'
                      }`}
                    />
                    {isLookingUpPin && (
                      <p className="text-[#5C554E] text-[11px] mt-1">Looking up city and state...</p>
                    )}
                    {pinLookupNote && !isLookingUpPin && (
                      <p className="text-[#23533A] text-[11px] mt-1">{pinLookupNote}</p>
                    )}
                    {validationErrors.pincode && (
                      <p className="text-red-600 text-[10px] mt-1">{validationErrors.pincode}</p>
                    )}
                  </div>
                </div>

                {paymentError && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{paymentError}</span>
                    </div>
                    <button type="button" onClick={() => setPaymentError(null)} className="font-bold underline text-[10px] cursor-pointer ml-2">
                      Dismiss
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleContinueToDelivery}
                  disabled={isProcessingPayment}
                  className="w-full bg-[#641E2B] text-[#FFFFFF] hover:bg-[#4A141E] py-4 text-sm font-semibold transition-all rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-70"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {isProcessingPayment
                      ? 'Opening Razorpay...'
                      : `Pay ${formatPrice(total)} with Razorpay`}
                  </span>
                  {!isProcessingPayment && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            )}

            {/* Step 2: Payment Method & Legal Agreement */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3">
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#292522]">
                    2. Payment
                  </h3>
                </div>

                {paymentError && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{paymentError}</span>
                    </div>
                    <button onClick={() => setPaymentError(null)} className="font-bold underline text-[10px] cursor-pointer ml-2">
                      Dismiss
                    </button>
                  </div>
                )}

                <div className="space-y-3 text-xs">
                  {/* Single Payment Method: Razorpay Instant Checkout */}
                  <div className="p-4 border-2 border-[#641E2B] bg-[#FFFFFF] rounded-2xl block">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center">
                        <input
                          type="radio"
                          checked
                          readOnly
                          className="mr-3 accent-[#641E2B]"
                        />
                        <strong className="text-[#292522] text-sm">
                          Instant Razorpay Checkout (UPI / Cards / NetBanking)
                        </strong>
                      </div>
                    </div>
                    <p className="text-[#5C554E] mt-1 pl-6">
                      Supports GPay, PhonePe, Paytm, BHIM, all major credit/debit cards, and 50+ Indian banks.
                    </p>
                  </div>
                </div>

                {/* Legal Consent Checkbox */}
                <div className="p-4 bg-[#FFFFFF] border border-[#E6DFD3] rounded-2xl text-xs space-y-2">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-0.5 accent-[#111111] w-4 h-4 shrink-0 rounded"
                    />
                    <span className="text-[#5C554E] text-[11px] leading-relaxed">
                      I have reviewed my order and agree to the Kavish{' '}
                      <a href="/terms-and-conditions" target="_blank" className="text-[#641E2B] underline font-semibold">
                        Terms &amp; Conditions
                      </a>
                      ,{' '}
                      <a href="/privacy-policy" target="_blank" className="text-[#641E2B] underline font-semibold">
                        Privacy Policy
                      </a>
                      , and{' '}
                      <a href="/return-refund-policy" target="_blank" className="text-[#641E2B] underline font-semibold">
                        Return &amp; Refund Policy
                      </a>
                      .
                    </span>
                  </label>
                </div>

                <div className="flex gap-3 sm:gap-4">
                  <button
                    onClick={() => setStep(1)}
                    disabled={isProcessingPayment}
                    className="px-6 py-3.5 border border-[#641E2B] text-xs font-bold uppercase rounded-xl hover:bg-[#FFFFFF] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleProcessPayment}
                    disabled={isProcessingPayment || !agreedToTerms}
                    className={`flex-1 bg-[#641E2B] text-[#FFFFFF] hover:bg-[#4A141E] py-4 text-sm font-semibold transition-all rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer ${
                      isProcessingPayment || !agreedToTerms ? 'opacity-70 cursor-not-allowed' : ''
                    }`}
                  >
                    <Lock className="w-4 h-4" />
                    <span>
                      {isProcessingPayment
                        ? 'Opening Razorpay...'
                        : `Pay ${formatPrice(total)} with Razorpay`}
                    </span>
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-5 bg-white p-5 sm:p-6 border border-[#E6DFD3] rounded-2xl shadow-xs self-start space-y-4 text-xs">
            <h4 className="font-serif font-bold text-base sm:text-lg text-[#641E2B] border-b border-[#E6DFD3] pb-2">
              Order Summary ({cart.reduce((acc, it) => acc + it.quantity, 0)} Items)
            </h4>

            <div className="divide-y divide-[#E6DFD3] max-h-64 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.id} className="py-2.5 flex justify-between items-center">
                  <div className="flex gap-3 items-center">
                    <OptimizedImage
                      src={item.selectedImage || item.product.images[0]}
                      alt={item.product.name}
                      preset="thumbnail"
                      aspectRatio="3/4"
                      containerClassName="w-12 aspect-[3/4] rounded-lg border border-[#E6DFD3] shrink-0"
                    />
                    <div>
                      <h5 className="font-bold text-[#641E2B] line-clamp-1">{item.product.name}</h5>
                      <p className="text-[10px] text-[#5C554E]">
                        Size: {item.selectedSize} • Qty: {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-[#641E2B]">
                    {formatPrice(item.product.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[#E6DFD3] space-y-2 text-[#5C554E]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-[#292522]">{formatPrice(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Special Discount</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Standard Delivery</span>
                <span className="font-semibold text-[#641E2B]">
                  {shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-serif font-bold text-[#641E2B] pt-2 border-t border-[#E6DFD3]">
                <span>Total Amount</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            {/* Quality Guarantee Box */}
            <div className="p-3 bg-[#FFFFFF] border border-[#E6DFD3] rounded-xl text-[11px] text-[#5C554E] space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[#641E2B]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#B99A61]" />
                <span>100% Authentic Kuthampully Handloom</span>
              </div>
              <p>Authentic Kuthampully handloom craft with {POLICY_CONFIG.RETURN_WINDOW_DAYS}-day hassle-free doorstep size exchange.</p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
