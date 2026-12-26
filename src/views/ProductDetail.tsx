'use client';

import React, { useState, useRef, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Star,
  ShoppingBag,
  Ruler,
  ChevronDown,
  ChevronUp,
  ZoomIn,
  X,
  MessageCircle,
  Truck,
  RefreshCw,
  ShieldCheck,
  Info,
} from 'lucide-react';
import type { Product, ProductColor } from '../types';
import { useCart } from '../context/CartContext';
import { useModal } from '../context/ModalContext';
import { useCurrency } from '../context/CurrencyContext';
import { useProducts } from '../context/ProductContext';
import { ProductCard } from '../components/product/ProductCard';
import { OptimizedImage } from '../components/common/OptimizedImage';
import { POLICY_CONFIG } from '../config/policyConfig';
import {
  toTitleCase,
  normalizeTextSpacing,
  getCanonicalCategoryName,
  getGlossaryHintsForText,
} from '../utils/format';

interface ProductDetailProps {
  product?: Product | null;
  onSelectProduct?: (product: Product) => void;
  onProceedToCheckout?: () => void;
}

export const ProductDetail: React.FC<ProductDetailProps> = ({
  product: propProduct,
  onSelectProduct,
  onProceedToCheckout,
}) => {
  const params = useParams() as { id?: string };
  const router = useRouter();
  const { products, reviews } = useProducts();

  const targetId = params?.id || propProduct?.id;
  const product =
    propProduct ||
    (targetId ? products.find((p) => p.id === targetId) : null) ||
    (targetId ? undefined : products[0]);

  const { addToCart, shippingConfig } = useCart();
  const { openSizeGuide } = useModal();
  const { formatPrice } = useCurrency();

  const freeThreshold = shippingConfig?.freeShippingThreshold ?? POLICY_CONFIG.FREE_SHIPPING_THRESHOLD;
  const flatCharge = shippingConfig?.standardFlatRate ?? POLICY_CONFIG.SHIPPING_CHARGE;

  const [activeSlide, setActiveSlide] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState(product?.sizes?.[0] || 'Free Size');
  const [selectedColor, setSelectedColor] = useState<ProductColor>(
    product?.colors?.[0] || { name: 'Kasavu Gold', hex: '#B99A61' }
  );
  const [pincode, setPincode] = useState('');
  const [pincodeStatus, setPincodeStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [checkingPincode, setCheckingPincode] = useState(false);
  const [openSection, setOpenSection] = useState<string>('details');

  const carouselRef = useRef<HTMLDivElement>(null);

  const productReviews = useMemo(() => {
    if (!product) return [];
    return (reviews || []).filter(
      (r) => r.productId === product.id && (!r.status || r.status === 'Approved')
    );
  }, [reviews, product]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCategory = products.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const others = products.filter((p) => p.id !== product.id && p.category !== product.category);
    return [...sameCategory, ...others].slice(0, 4);
  }, [products, product]);

  if (!product) {
    return (
      <div className="py-24 bg-[#F8F5EF] text-center px-4">
        <h1 className="font-serif text-3xl font-bold text-[#292522]">Product Not Found</h1>
        <p className="text-sm text-[#5C554E] mt-2 mb-6">
          This handloom item may be unavailable or the link may have changed.
        </p>
        <button
          type="button"
          onClick={() => router.push('/shop')}
          className="bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] px-6 py-3 rounded-lg text-sm font-semibold cursor-pointer"
        >
          Browse Shop
        </button>
      </div>
    );
  }

  const images = product.images?.length ? product.images : ['/assets/categories/women_kasavu.jpg'];
  const displayName = toTitleCase(product.name);
  const displaySubtitle = normalizeTextSpacing(product.subtitle);
  const displayFabric = normalizeTextSpacing(product.fabric || 'TODO: Confirm exact fabric composition');
  const displayCategory = getCanonicalCategoryName(product.category);
  const isOutOfStock = !product.inStock && !product.allowBackorders;
  const isLowStock =
    !isOutOfStock &&
    typeof product.stockCount === 'number' &&
    product.stockCount > 0 &&
    product.stockCount <= (product.lowStockThreshold || 5);

  const discountPct =
    product.discountPercentage ||
    (product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0);

  const hasRealReviews = productReviews.length > 0;
  const averageRating = hasRealReviews
    ? productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length
    : 0;

  const glossaryHints = getGlossaryHintsForText(
    `${product.name} ${product.subtitle || ''} ${product.description || ''} ${product.fabric || ''}`
  );

  // Read length/fit & zari directly from Admin-edited product fields when available
  const lengthLabel =
    product.fitInformation?.trim() ||
    (product.category === 'women'
      ? product.name.toLowerCase().includes('set mundu')
        ? 'Two-piece set (mundu + neriyathu) — TODO: confirm exact metres'
        : 'Standard saree length (approx. 5.5 m + blouse piece) — TODO: confirm'
      : product.category === 'men'
      ? product.name.toLowerCase().includes('mundu')
        ? 'Standard double mundu length — TODO: confirm exact metres'
        : 'Standard shirt sizing (see Size Guide)'
      : 'Kids festive sizing (see Size Guide)');

  const adminZariLine = (product.details || []).find((d) => /^zari:/i.test(d.trim()));
  // TODO: Confirm whether zari on each product is pure gold or electroplated.
  const zariTypeLabel = adminZariLine
    ? adminZariLine.replace(/^zari:\s*/i, '').trim()
    : /zari|kasavu|gold/i.test(
        `${product.name} ${product.fabric || ''} ${product.description || ''}`
      )
    ? 'Gold-toned kasavu zari (TODO: confirm pure gold vs electroplated)'
    : 'Not applicable / plain weave';

  const whatsappText = encodeURIComponent(
    `Hello Kavish Handlooms, I have a question about "${displayName}" (${formatPrice(product.price)}).`
  );

  const scrollToSlide = (idx: number) => {
    setActiveSlide(idx);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({
        left: carouselRef.current.clientWidth * idx,
        behavior: 'smooth',
      });
    }
  };

  const handleCarouselScroll = () => {
    if (!carouselRef.current) return;
    const width = carouselRef.current.clientWidth || 1;
    const nextIdx = Math.round(carouselRef.current.scrollLeft / width);
    if (nextIdx !== activeSlide) setActiveSlide(nextIdx);
  };

  const handleAddToBag = () => {
    if (isOutOfStock) return;
    addToCart(product, selectedSize, selectedColor, 1, images[activeSlide]);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addToCart(product, selectedSize, selectedColor, 1, images[activeSlide]);
    if (onProceedToCheckout) onProceedToCheckout();
    router.push('/checkout');
  };

  const handlePincodeCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeStatus({ ok: false, message: 'Please enter a valid 6-digit Indian PIN code.' });
      return;
    }

    setCheckingPincode(true);
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`);
      const data = await res.json();
      const postOffice = Array.isArray(data) && data[0]?.PostOffice?.[0];
      if (postOffice) {
        setPincodeStatus({
          ok: true,
          message: `Delivery available to ${postOffice.District}, ${postOffice.State} (${clean}). Estimated delivery: ${POLICY_CONFIG.STANDARD_DELIVERY_TIME}.`,
        });
      } else {
        setPincodeStatus({
          ok: true,
          message: `Estimated delivery to ${clean}: ${POLICY_CONFIG.STANDARD_DELIVERY_TIME}.`,
        });
      }
    } catch {
      setPincodeStatus({
        ok: true,
        message: `Estimated delivery to ${clean}: ${POLICY_CONFIG.STANDARD_DELIVERY_TIME}.`,
      });
    } finally {
      setCheckingPincode(false);
    }
  };

  const toggleSection = (key: string) => {
    setOpenSection((prev) => (prev === key ? '' : key));
  };

  return (
    <div className="bg-[#F8F5EF] min-h-dvh pb-[calc(9.5rem+env(safe-area-inset-bottom,0px))] lg:pb-16 animate-fadeIn">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pl-safe pr-safe pt-6 sm:pt-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-[#5C554E] mb-4 flex items-center gap-1.5 flex-wrap">
          <button type="button" onClick={() => router.push('/')} className="hover:text-[#641E2B] cursor-pointer">
            Home
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => router.push(product.category === 'women' ? '/women' : product.category === 'men' ? '/men' : product.category === 'kids' ? '/kids' : '/shop')}
            className="hover:text-[#641E2B] cursor-pointer"
          >
            {displayCategory}
          </button>
          <span>/</span>
          <span className="text-[#292522] font-medium truncate max-w-[200px] sm:max-w-none">{displayName}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left: Swipeable & Zoomable Gallery */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative bg-[#EFEAE0] rounded-xl overflow-hidden border border-[#E6DFD3]">
              <div
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
                style={{ scrollbarWidth: 'none' }}
              >
                {images.map((img, idx) => (
                  <div
                    key={`${img}-${idx}`}
                    className="w-full shrink-0 snap-center aspect-[3/4] sm:aspect-[4/5] relative cursor-zoom-in"
                    onClick={() => {
                      setActiveSlide(idx);
                      setIsLightboxOpen(true);
                    }}
                  >
                    <OptimizedImage
                      src={img}
                      alt={`${displayName} — photo ${idx + 1}`}
                      preset="detail"
                      priority={idx === 0}
                      aspectRatio="3/4"
                      containerClassName="w-full h-full"
                      imageClassName="w-full h-full object-cover object-top"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="absolute top-3 right-3 bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] text-[#292522] p-2 rounded-full border border-[#E6DFD3] shadow-xs cursor-pointer"
                aria-label="Zoom product photo"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              {images.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#292522]/45 px-2.5 py-1 rounded-full">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => scrollToSlide(idx)}
                      aria-label={`View photo ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        activeSlide === idx ? 'w-5 bg-[#FFFFFF]' : 'w-1.5 bg-[#FFFFFF]/50'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Thumbnail strip */}
            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={`thumb-${idx}`}
                    type="button"
                    onClick={() => scrollToSlide(idx)}
                    className={`w-16 sm:w-20 aspect-[3/4] rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-colors ${
                      activeSlide === idx ? 'border-[#641E2B]' : 'border-[#E6DFD3]'
                    }`}
                  >
                    <OptimizedImage
                      src={img}
                      alt={`${displayName} thumbnail ${idx + 1}`}
                      preset="thumbnail"
                      aspectRatio="3/4"
                      containerClassName="w-full h-full"
                      imageClassName="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Product Info & Actions */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#292522] leading-snug">
                {displayName}
              </h1>
              {displaySubtitle && (
                <p className="text-sm text-[#5C554E]">{displaySubtitle}</p>
              )}

              {/* Real reviews only */}
              {hasRealReviews && (
                <div className="flex items-center gap-1.5 text-sm text-[#292522] pt-1">
                  <Star className="w-4 h-4 fill-[#B99A61] text-[#B99A61]" />
                  <span className="font-semibold">{averageRating.toFixed(1)}</span>
                  <span className="text-[#5C554E]">
                    ({productReviews.length} {productReviews.length === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              )}

              {/* Price & Discount */}
              <div className="flex items-baseline flex-wrap gap-2.5 pt-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#292522]">
                  {formatPrice(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-base text-[#5C554E] line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                )}
                {discountPct > 0 && (
                  <span className="text-sm font-semibold text-[#641E2B]">
                    {discountPct}% off
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5C554E]">Inclusive of GST</p>

              {/* Stock status */}
              <div className="pt-1">
                {isOutOfStock ? (
                  <span className="inline-block text-xs font-semibold text-[#641E2B] bg-[#641E2B]/10 px-2.5 py-1 rounded-md">
                    Out of stock
                  </span>
                ) : isLowStock ? (
                  <span className="inline-block text-xs font-semibold text-[#7A5618] bg-[#B99A61]/20 px-2.5 py-1 rounded-md">
                    Only {product.stockCount} left in stock
                  </span>
                ) : (
                  <span className="inline-block text-xs font-semibold text-[#23533A] bg-[#23533A]/10 px-2.5 py-1 rounded-md">
                    In stock — ships in {POLICY_CONFIG.PROCESSING_TIME}
                  </span>
                )}
              </div>
            </div>

            {/* Colour Selector */}
            {product.colors && product.colors.length > 0 && (
              <div className="space-y-2.5 pt-4 border-t border-[#E6DFD3]">
                <div className="text-sm font-medium text-[#292522]">
                  Colour: <span className="text-[#5C554E]">{toTitleCase(selectedColor.name)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => {
                    const isSelected = selectedColor.name === c.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#641E2B] bg-[#641E2B]/8 text-[#292522] font-semibold'
                            : 'border-[#E6DFD3] bg-[#FFFFFF] text-[#5C554E] hover:border-[#B99A61]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: c.hex || '#B99A61' }}
                        />
                        <span>{toTitleCase(c.name)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="space-y-2.5 pt-4 border-t border-[#E6DFD3]">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#292522]">
                    Size: <span className="text-[#5C554E]">{selectedSize}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => openSizeGuide(product)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#641E2B] hover:underline cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Size Guide</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    const isSelected = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`min-w-[52px] px-3.5 py-2 rounded-lg text-sm border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#641E2B] text-[#FFFFFF] border-[#641E2B] font-semibold'
                            : 'bg-[#FFFFFF] text-[#292522] border-[#E6DFD3] hover:border-[#B99A61]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Desktop Add to Bag / Buy Now */}
            <div className="hidden lg:flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleAddToBag}
                disabled={isOutOfStock}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-lg border-2 border-[#641E2B] text-[#641E2B] hover:bg-[#641E2B]/5 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isOutOfStock ? 'Out of Stock' : 'Add to Bag'}</span>
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className="flex-1 py-3.5 px-5 rounded-lg bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Buy Now
              </button>
            </div>

            {/* Delivery Check by PIN Code */}
            <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#292522]">
                <Truck className="w-4 h-4 text-[#641E2B]" />
                <span>Check Delivery Date</span>
              </div>
              <form onSubmit={handlePincodeCheck} className="flex gap-2">
                <label htmlFor="pdp-pincode" className="sr-only">Enter 6-digit PIN code</label>
                <input
                  id="pdp-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit PIN code"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="flex-1 px-3 py-2.5 rounded-lg border border-[#E6DFD3] bg-[#F8F5EF] text-sm text-[#292522] placeholder-[#5C554E] focus:outline-none focus:border-[#641E2B]"
                />
                <button
                  type="submit"
                  disabled={checkingPincode}
                  className="px-4 py-2.5 rounded-lg bg-[#292522] hover:bg-[#3E3833] text-[#FFFFFF] text-sm font-semibold cursor-pointer"
                >
                  {checkingPincode ? 'Checking...' : 'Check'}
                </button>
              </form>
              {pincodeStatus && (
                <p className={`text-xs ${pincodeStatus.ok ? 'text-[#23533A]' : 'text-[#641E2B]'}`}>
                  {pincodeStatus.message}
                </p>
              )}
              <p className="text-xs text-[#5C554E]">
                {freeThreshold > 0
                  ? `Free delivery above ₹${freeThreshold.toLocaleString('en-IN')} • Flat ₹${flatCharge} below`
                  : flatCharge === 0
                  ? 'Free delivery across India'
                  : `Flat ₹${flatCharge} delivery across India`}
              </p>
            </div>

            {/* Local term explanation box (e.g. Kattikara, Set Mundu) */}
            {glossaryHints.length > 0 && (
              <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#641E2B]">
                  <Info className="w-3.5 h-3.5" />
                  <span>About the Weave Terms</span>
                </div>
                <dl className="space-y-2 text-xs text-[#5C554E] leading-relaxed">
                  {glossaryHints.map((hint) => (
                    <div key={hint.term}>
                      <dt className="font-semibold text-[#292522] inline">{hint.term}: </dt>
                      <dd className="inline">{hint.explanation}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Accordion: Details, Care, Exchange */}
            <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-xl divide-y divide-[#E6DFD3]">
              {/* Fabric, Zari, Length */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('details')}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#292522] cursor-pointer"
                >
                  <span>Fabric, Zari &amp; Length</span>
                  {openSection === 'details' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openSection === 'details' && (
                  <dl className="px-4 pb-4 space-y-2 text-sm text-[#5C554E]">
                    <div>
                      <dt className="font-semibold text-[#292522] inline">Fabric: </dt>
                      <dd className="inline">{displayFabric}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#292522] inline">Zari Type: </dt>
                      <dd className="inline">{zariTypeLabel}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#292522] inline">Length / Fit: </dt>
                      <dd className="inline">{lengthLabel}</dd>
                    </div>
                    {product.description && (
                      <p className="pt-2 leading-relaxed">{normalizeTextSpacing(product.description)}</p>
                    )}
                  </dl>
                )}
              </div>

              {/* Care Instructions */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('care')}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#292522] cursor-pointer"
                >
                  <span>Care Instructions</span>
                  {openSection === 'care' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openSection === 'care' && (
                  <ul className="px-4 pb-4 space-y-1.5 text-sm text-[#5C554E] list-disc list-inside">
                    {product.careInstructions?.length ? (
                      product.careInstructions.map((line, i) => <li key={i}>{line}</li>)
                    ) : (
                      <>
                        <li>Dry clean recommended for zari and tissue weaves.</li>
                        <li>For pure cotton, gently hand wash separately in cold water.</li>
                        <li>Dry in shade and iron on low heat from the reverse side.</li>
                        <li>Store folded in a soft muslin or cotton cloth bag.</li>
                      </>
                    )}
                  </ul>
                )}
              </div>

              {/* Exchange Policy */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('exchange')}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#292522] cursor-pointer"
                >
                  <span>{POLICY_CONFIG.RETURN_WINDOW_DAYS}-Day Exchange Policy</span>
                  {openSection === 'exchange' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openSection === 'exchange' && (
                  <div className="px-4 pb-4 space-y-2 text-sm text-[#5C554E]">
                    <p className="flex items-start gap-2">
                      <RefreshCw className="w-4 h-4 text-[#641E2B] shrink-0 mt-0.5" />
                      <span>
                        Unused items with original tags are eligible for a {POLICY_CONFIG.RETURN_WINDOW_DAYS}-day size exchange after delivery.
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#641E2B] shrink-0 mt-0.5" />
                      <span>
                        Contact us at <a href={`mailto:${POLICY_CONFIG.SUPPORT_EMAIL}`} className="underline text-[#641E2B]">{POLICY_CONFIG.SUPPORT_EMAIL}</a> or WhatsApp to request an exchange.
                      </span>
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* WhatsApp Help */}
            <a
              href={`https://wa.me/${POLICY_CONFIG.WHATSAPP_NUMBER}?text=${whatsappText}`}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] hover:border-[#641E2B] text-sm font-semibold text-[#292522] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#641E2B]" />
              <span>Need help? Chat on WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Real Customer Reviews (shown only when real reviews exist) */}
        {hasRealReviews && (
          <section className="mt-14 pt-10 border-t border-[#E6DFD3]">
            <h2 className="font-serif text-2xl font-bold text-[#292522] mb-6">
              Customer Reviews ({productReviews.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {productReviews.map((rev) => (
                <div key={rev.id} className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-xl p-5 space-y-2">
                  <div className="flex items-center gap-1">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-[#B99A61] text-[#B99A61]" />
                    ))}
                  </div>
                  <h3 className="font-semibold text-sm text-[#292522]">{rev.title}</h3>
                  <p className="text-sm text-[#5C554E] leading-relaxed">{rev.comment}</p>
                  <p className="text-xs text-[#5C554E] pt-1">
                    {rev.author}{rev.location ? ` • ${rev.location}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-14 pt-10 border-t border-[#E6DFD3]">
            <h2 className="font-serif text-2xl font-bold text-[#292522] mb-6">
              You May Also Like
            </h2>
            <div className="grid grid-cols-1 min-[340px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  onSelect={(p) => (onSelectProduct ? onSelectProduct(p) : router.push(`/product/${p.id}`))}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Buy Bar (sits above 5-item bottom nav) */}
      <div className="lg:hidden fixed bottom-[calc(56px+env(safe-area-inset-bottom,0px))] left-0 right-0 z-30 bg-[#FFFFFF] border-t border-[#E6DFD3] px-3 sm:px-4 pl-safe pr-safe py-2.5 flex items-center gap-2.5 sm:gap-3 shadow-[0_-4px_12px_rgba(41,37,34,0.08)]">
        <button
          type="button"
          onClick={handleAddToBag}
          disabled={isOutOfStock}
          className="flex-1 min-h-[44px] py-2.5 px-3 rounded-lg border-2 border-[#641E2B] text-[#641E2B] text-sm font-semibold disabled:opacity-50 cursor-pointer"
        >
          {isOutOfStock ? 'Out of Stock' : 'Add to Bag'}
        </button>
        <button
          type="button"
          onClick={handleBuyNow}
          disabled={isOutOfStock}
          className="flex-1 min-h-[44px] py-2.5 px-3 rounded-lg bg-[#641E2B] text-[#FFFFFF] text-sm font-semibold disabled:opacity-50 cursor-pointer"
        >
          Buy Now
        </button>
      </div>

      {/* Fullscreen Zoom Lightbox */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#292522]/95 flex items-center justify-center p-4 pt-safe pb-safe"
          onClick={() => setIsLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product photo"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-[calc(1rem+env(safe-area-inset-top,0px))] right-[calc(1rem+env(safe-area-inset-right,0px))] p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-[#FFFFFF] text-[#292522] cursor-pointer"
            aria-label="Close zoom view"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={images[activeSlide]}
            alt={`${displayName} zoomed view`}
            className="max-h-[90vh] max-w-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default ProductDetail;
