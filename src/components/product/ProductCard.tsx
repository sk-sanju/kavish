'use client';

import React from 'react';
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

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, defaultSize, defaultColor, 1);
  };

  const displayName = toTitleCase(product.name);
  const displayFabric = normalizeTextSpacing(product.fabric || '');
  const primaryImg = product.images?.[0] || '';
  const hasRealReviews = typeof product.reviewCount === 'number' && product.reviewCount > 0 && product.rating > 0;
  const discountPct =
    product.discountPercentage ||
    (product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0);

  return (
    <article
      onClick={handleSelect}
      className="group cursor-pointer bg-[#FFFFFF] border border-[#E6DFD3] hover:border-[#B99A61] rounded-xl overflow-hidden transition-colors flex flex-col justify-between h-full"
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
          imageClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {isOutOfStock && (
          <div className="absolute inset-0 bg-[#292522]/45 flex items-center justify-center p-2">
            <span className="bg-[#FFFFFF] text-[#292522] text-xs font-semibold px-3 py-1 rounded-md">
              Out of Stock
            </span>
          </div>
        )}

        {/* Only show rating when backed by real reviews */}
        {hasRealReviews && (
          <div className="absolute bottom-2 left-2 bg-[#FFFFFF]/95 text-[#292522] px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 border border-[#E6DFD3]">
            <span>{product.rating.toFixed(1)}</span>
            <Star className="w-3 h-3 fill-[#B99A61] text-[#B99A61]" />
            <span className="text-[#5C554E] font-normal">
              ({product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        )}

        {/* Quick Add button on desktop hover */}
        {!isOutOfStock && (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="hidden sm:flex absolute bottom-2.5 right-2.5 bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] p-2.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
            aria-label={`Add ${displayName} to bag`}
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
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
