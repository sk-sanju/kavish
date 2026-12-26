'use client';

import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { ProductCard } from '../product/ProductCard';
import { useProducts } from '../../context/ProductContext';
import type { Product } from '../../types';

interface CuratedProductsProps {
  onSelectProduct: (product: Product) => void;
  onNavigate: (view: string, categoryFilter?: string, collectionFilter?: string) => void;
}

export const CuratedProducts: React.FC<CuratedProductsProps> = ({ onSelectProduct, onNavigate }) => {
  const { products } = useProducts();

  // Show exactly 8 products prioritizing best sellers and new arrivals
  const featuredEight = useMemo(() => {
    const bestSellers = products.filter((p) => p.isBestSeller);
    const newArrivals = products.filter((p) => p.isNew && !p.isBestSeller);
    const others = products.filter((p) => !p.isBestSeller && !p.isNew);
    return [...bestSellers, ...newArrivals, ...others].slice(0, 8);
  }, [products]);

  return (
    <section className="py-12 sm:py-16 bg-[#FCFBF8] border-b border-[#E6DFD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pl-safe pr-safe">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#292522]">
              Best Sellers &amp; New Arrivals
            </h2>
            <p className="text-sm text-[#5C554E] mt-1">
              Eight handpicked weaves from our Kuthampully looms.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="text-sm font-semibold text-[#641E2B] hover:text-[#4A141E] inline-flex items-center gap-1 min-h-[40px] cursor-pointer shrink-0"
          >
            <span>Shop All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {featuredEight.length === 0 ? (
          <div className="py-12 text-center bg-[#FFFFFF] rounded-xl border border-[#E6DFD3]">
            <p className="font-serif text-xl text-[#292522]">Products are loading</p>
            <p className="text-sm text-[#5C554E] mt-1">Please check back in a moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {featuredEight.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index < 2}
                onSelect={onSelectProduct}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
