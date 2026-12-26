'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Star, ShoppingBag } from 'lucide-react';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import { OptimizedImage } from '../common/OptimizedImage';
import { toTitleCase, normalizeTextSpacing } from '../../utils/format';

interface ProductCardProps {
  product: Product;
  onSelect?: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelect,
  onSelectProduct,
  priority = false,
}) => {
  const router = useRouter();
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();

  const handleSelect = () => {
    if (onSelect) onSelect(product);
    else if (onSelectProduct) onSelectProduct(product);
  };

  const isOutOfStock = !product.inStock && !product.allowBackorders;
  const defaultSize = product.sizes && product.sizes.length > 0 ? product.sizes[0] : 'Free Size';
  const defaultColor =
    product.colors && product.colors.length > 0
      ? product.colors[0]
      : { name: 'Kasavu Gold', hex: '#B99A61' };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, defaultSize, defaultColor, 1);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, defaultSize, defaultColor, 1);
    router.push('/checkout');
  };

  const displayName = toTitleCase(product.name);
  const displayFabric = normalizeTextSpacing(product.fabric || '');
  const primaryImg = product.images?.[0] || '';
  const hasRealReviews =
    typeof product.reviewCount === 'number' && product.reviewCount > 0 && product.rating > 0;
  const discountPct =
    product.discountPercentage ||
    (product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0);

  return (
    <article
      onClick={handleSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSelect();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`View ${displayName}`}
      className="group cursor-pointer bg-[#FFFFFF] border border-[#E6DFD3] hover:border-[#B99A61] rounded-xl overflow-hidden transition-colors flex flex-col justify-between h-full min-w-0 focus-visible:ring-2 focus-visible:ring-[#641E2B] focus-visible:outline-none"
    >
      {/* Product Photo */}
      <div className="relative aspect-[3/4] overflow-hidden bg-[#EFEAE0]">
        <OptimizedImage
          src={primaryImg}
          alt={`${displayName}${displayFabric ? ` — ${displayFabric}` : ''}`}
          preset="card"
          priority={priority}
          aspectRatio="3/4"
          containerClassName="w-full h-full"
          imageClassName="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />

        {isOutOfStock && (
          <div className="absolute inset-0 bg-[#292522]/45 flex items-center justify-center p-2">
            <span className="bg-[#FFFFFF] text-[#292522] text-xs font-semibold px-3 py-1 rounded-md">
              Out of Stock
            </span>
          </div>
        )}

        {/* Real reviews only — top-left so bottom buttons stay unobstructed */}
        {hasRealReviews && (
          <div className="absolute top-2 left-2 bg-[#FFFFFF]/95 text-[#292522] px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 border border-[#E6DFD3] max-w-[calc(100%-1rem)]">
            <span>{product.rating.toFixed(1)}</span>
            <Star className="w-3 h-3 fill-[#B99A61] text-[#B99A61] shrink-0" />
            <span className="text-[#5C554E] font-normal truncate">
              ({product.reviewCount})
            </span>
          </div>
        )}

        {/* Add to Cart & Buy Buttons */}
        {!isOutOfStock && (
          <div className="absolute inset-x-0 bottom-0 p-1.5 sm:p-2 bg-gradient-to-t from-[#292522]/75 via-[#292522]/30 to-transparent flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAddToCart}
              className="flex-1 min-w-0 min-h-[36px] bg-[#FFFFFF]/95 hover:bg-[#FFFFFF] text-[#292522] py-1.5 px-1.5 sm:px-2 rounded-md text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <ShoppingBag className="w-3 h-3 shrink-0" />
              <span className="truncate">Add<span className="hidden sm:inline"> to Cart</span></span>
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="min-h-[36px] bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] py-1.5 px-2.5 sm:px-4 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs shrink-0"
            >
              Buy
            </button>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2">
        <h3 className="text-sm font-medium text-[#292522] group-hover:text-[#641E2B] transition-colors line-clamp-2 leading-snug">
          {displayName}
        </h3>

        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-sm sm:text-base font-bold text-[#292522]">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-[#5C554E] line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
            {discountPct > 0 && (
              <span className="text-xs font-semibold text-[#641E2B]">
                {discountPct}% off
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
