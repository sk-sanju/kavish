'use client';

import { safeStorage } from '../utils/storage';
import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Product, CartItem, ProductColor, ShippingConfig } from '../types';
import { fetchSupabaseShippingConfig, upsertSupabaseShippingConfig } from '../lib/supabase';

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, selectedSize: string, selectedColor: ProductColor, quantity?: number, selectedImage?: string) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  itemCount: number;
  shippingConfig: ShippingConfig;
  updateShippingConfig: (config: ShippingConfig) => void;
  freeShippingThreshold: number;
  freeShippingProgress: number;
  amountNeededForFreeShipping: number;
  appliedPromoCode: string | null;
  applyPromoCode: (code: string) => { success: boolean; message: string };
  removePromoCode: () => void;
  toastMessage: string | null;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const SHIPPING_STORAGE_KEY = 'kavish_shipping_config_v1';
export const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  freeShippingThreshold: 2000,
  standardFlatRate: 150
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [shippingConfig, setShippingConfig] = useState<ShippingConfig>(DEFAULT_SHIPPING_CONFIG);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from local storage and API after client mount
  useEffect(() => {
    try {
      const savedCart = safeStorage.getItem('kavish_cart');
      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
      const savedShipping = safeStorage.getItem(SHIPPING_STORAGE_KEY);
      if (savedShipping) {
        setShippingConfig(JSON.parse(savedShipping));
      }
    } catch (e) {
      console.error(e);
    }

    // Fetch live shipping config from server API
    fetch('/api/shipping')
      .then(res => res.ok ? res.json() : null)
      .then(apiConfig => {
        if (apiConfig && typeof apiConfig.standardFlatRate === 'number') {
          setShippingConfig(apiConfig);
          try {
            safeStorage.setItem(SHIPPING_STORAGE_KEY, JSON.stringify(apiConfig));
          } catch (e) {
            console.error(e);
          }
        }
      })
      .catch(err => console.warn('Fetch shipping API error:', err));

    setIsLoaded(true);
  }, []);

  // Load from Supabase across all devices & store views if available
  useEffect(() => {
    async function loadDbShippingConfig() {
      try {
        const dbConfig = await fetchSupabaseShippingConfig();
        if (dbConfig) {
          setShippingConfig(dbConfig);
          safeStorage.setItem(SHIPPING_STORAGE_KEY, JSON.stringify(dbConfig));
        }
      } catch (err) {
        console.warn('Supabase shipping fetch error:', err);
      }
    }
    loadDbShippingConfig();
  }, []);

  const updateShippingConfig = (config: ShippingConfig) => {
    const cleanConfig: ShippingConfig = {
      freeShippingThreshold: Number(config.freeShippingThreshold) || 0,
      standardFlatRate: Number(config.standardFlatRate) || 0
    };
    setShippingConfig(cleanConfig);
    try {
      safeStorage.setItem(SHIPPING_STORAGE_KEY, JSON.stringify(cleanConfig));
    } catch (e) {
      console.error(e);
    }

    // Sync to Server API
    fetch('/api/shipping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cleanConfig)
    }).catch(err => console.warn('Save shipping API error:', err));

    upsertSupabaseShippingConfig(cleanConfig);
  };

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === SHIPPING_STORAGE_KEY && e.newValue) {
        try {
          setShippingConfig(JSON.parse(e.newValue));
        } catch (err) {
          console.error(err);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      safeStorage.setItem('kavish_cart', JSON.stringify(cart));
    }
  }, [cart, isLoaded]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const addToCart = (product: Product, selectedSize: string, selectedColor: ProductColor, quantity = 1, selectedImage?: string) => {
    if (!product.inStock && !product.allowBackorders) {
      showToast(`"${product.name}" is currently sold out.`);
      return;
    }

    const availableStock = product.stockCount != null ? Math.max(0, product.stockCount) : 10;
    if (availableStock <= 0 && !product.allowBackorders) {
      showToast(`"${product.name}" is currently sold out.`);
      return;
    }

    const safeQty = Math.max(1, Math.floor(quantity));
    const sizeName = selectedSize || (product.sizes?.[0] || 'Free Size');
    const colorItem = selectedColor || (product.colors?.[0] || { name: 'Kasavu Gold', hex: '#C5A15A' });
    const chosenImage = selectedImage || product.images?.[0] || '';
    const designIdx = chosenImage && product.images ? Math.max(0, product.images.indexOf(chosenImage)) : 0;
    const itemId = `${product.id}-${sizeName}-${colorItem.name}-d${designIdx}`;
    
    setCart(prev => {
      const existing = prev.find(item => item.id === itemId);
      const existingQty = existing ? existing.quantity : 0;
      let targetQty = existingQty + safeQty;

      if (!product.allowBackorders && targetQty > availableStock) {
        targetQty = availableStock;
        showToast(`Only ${availableStock} units available for "${product.name}". Bag updated to max stock.`);
      } else {
        showToast(`Added "${product.name}" to your shopping bag.`);
      }

      if (existing) {
        return prev.map(item =>
          item.id === itemId ? { ...item, quantity: targetQty, selectedImage: chosenImage || item.selectedImage } : item
        );
      }
      return [...prev, { id: itemId, product, selectedSize: sizeName, selectedColor: colorItem, selectedImage: chosenImage, quantity: targetQty }];
    });

    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    setCart(prev => prev.map(item => {
      if (item.id !== id) return item;
      const maxStock = item.product.stockCount != null ? Math.max(0, item.product.stockCount) : 10;
      let finalQty = Math.floor(quantity);
      if (!item.product.allowBackorders && finalQty > maxStock) {
        finalQty = maxStock;
        showToast(`Maximum available stock for "${item.product.name}" is ${maxStock}.`);
      }
      return { ...item, quantity: finalQty };
    }));
  };

  const [discountAmountFixed, setDiscountAmountFixed] = useState<number>(0);

  const clearCart = () => {
    setCart([]);
    setAppliedPromoCode(null);
    setDiscountPercent(0);
    setDiscountAmountFixed(0);
  };

  const applyPromoCode = (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return { success: false, message: 'Please enter a coupon code.' };

    const currentSubtotal = cart.reduce((sum, item) => sum + Math.max(0, item.product.price) * item.quantity, 0);

    // 1. Check dynamic offers from Admin Panel stored in localStorage (check both keys)
    try {
      const rawOffers = safeStorage.getItem('kavish_db_offers_v2') || safeStorage.getItem('kavish_live_offers_v1');
      if (rawOffers) {
        const offersList = JSON.parse(rawOffers);
        if (Array.isArray(offersList)) {
          const matched = offersList.find(
            (o: any) => o.code && o.code.toUpperCase() === cleanCode && (o.isActive === undefined || o.isActive === true)
          );
          if (matched) {
            // Check expiry date if specified
            if (matched.expiryDate) {
              const today = new Date().toISOString().split('T')[0];
              if (matched.expiryDate < today) {
                return {
                  success: false,
                  message: `Coupon code ${cleanCode} expired on ${matched.expiryDate}.`
                };
              }
            }

            // Check maximum user count limit
            if (matched.usageLimit != null && matched.usageLimit > 0 && (matched.usageCount || 0) >= matched.usageLimit) {
              return {
                success: false,
                message: `Coupon code ${cleanCode} has reached its maximum limit of ${matched.usageLimit} users.`
              };
            }

            if (matched.minOrderAmount && currentSubtotal < matched.minOrderAmount) {
              return {
                success: false,
                message: `Minimum order of ₹${matched.minOrderAmount} required for code ${cleanCode}.`
              };
            }
            setAppliedPromoCode(cleanCode);
            if (matched.discountType === 'fixed') {
              setDiscountPercent(0);
              const fixedVal = Math.min(currentSubtotal, Number(matched.discountValue) || 0);
              setDiscountAmountFixed(fixedVal);
              return { success: true, message: `₹${matched.discountValue} Off Discount Applied!` };
            } else {
              setDiscountAmountFixed(0);
              const pctVal = Math.min(100, Math.max(0, Number(matched.discountValue) || 10));
              setDiscountPercent(pctVal);
              return { success: true, message: `${pctVal}% Heritage Discount Applied!` };
            }
          }
        }
      }
    } catch (e) {
      console.error('Error reading offers for promo code:', e);
    }

    // 2. Default Built-in Codes Fallback
    if (cleanCode === 'KAVISH10' || cleanCode === 'ONAM2026') {
      setAppliedPromoCode(cleanCode);
      setDiscountPercent(10);
      setDiscountAmountFixed(0);
      return { success: true, message: '10% Kerala Heritage Discount Applied!' };
    }
    if (cleanCode === 'ROYALFESTIVE') {
      setAppliedPromoCode(cleanCode);
      setDiscountPercent(15);
      setDiscountAmountFixed(0);
      return { success: true, message: '15% Royal Festive Discount Applied!' };
    }
    return { success: false, message: 'Invalid promo code. Check code spelling or expiry.' };
  };

  const removePromoCode = () => {
    setAppliedPromoCode(null);
    setDiscountPercent(0);
    setDiscountAmountFixed(0);
  };

  const subtotal = Math.max(0, cart.reduce((sum, item) => sum + Math.max(0, item.product.price) * Math.max(1, item.quantity), 0));
  const percentDiscount = Math.round((subtotal * discountPercent) / 100);
  const discount = Math.min(subtotal, percentDiscount > 0 ? percentDiscount : discountAmountFixed);

  // Free shipping conditions: cart empty, flat rate is 0, or subtotal >= threshold (if threshold > 0)
  const isFreeShipping =
    cart.length === 0 ||
    shippingConfig.standardFlatRate === 0 ||
    (shippingConfig.freeShippingThreshold > 0 && subtotal >= shippingConfig.freeShippingThreshold);

  const shippingFee = isFreeShipping ? 0 : Math.max(0, shippingConfig.standardFlatRate || 150);
  const total = Math.max(0, subtotal - discount + shippingFee);
  const itemCount = cart.reduce((sum, item) => sum + Math.max(1, item.quantity), 0);

  const effectiveThreshold = shippingConfig.freeShippingThreshold > 0 ? shippingConfig.freeShippingThreshold : 0;
  const freeShippingProgress = effectiveThreshold === 0 ? 100 : Math.min(100, (subtotal / effectiveThreshold) * 100);
  const amountNeededForFreeShipping = effectiveThreshold === 0 ? 0 : Math.max(0, effectiveThreshold - subtotal);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        subtotal,
        discount,
        shippingFee,
        total,
        itemCount,
        shippingConfig,
        updateShippingConfig,
        freeShippingThreshold: effectiveThreshold,
        freeShippingProgress,
        amountNeededForFreeShipping,
        appliedPromoCode,
        applyPromoCode,
        removePromoCode,
        toastMessage,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};
