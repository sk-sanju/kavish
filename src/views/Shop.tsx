'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X, RotateCcw, Search } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { useProducts } from '../context/ProductContext';
import { getCanonicalCategoryName } from '../utils/format';
import type { Product } from '../types';

interface ShopProps {
  initialCategory?: string;
  initialCollection?: string;
  pageTitle?: string;
  pageDescription?: string;
  showSearchInput?: boolean;
  onSelectProduct?: (product: Product) => void;
}

type SortOption = 'newest' | 'price-low-high' | 'price-high-low';

const CATEGORY_OPTIONS = [
  { key: 'women', label: 'Sarees' },
  { key: 'men', label: 'Men' },
  { key: 'kids', label: 'Kids' },
  { key: 'bridal-festive', label: 'Bridal & Festive' },
];

const PRICE_RANGES = [
  { id: 'all', label: 'All Prices', min: 0, max: Infinity },
  { id: 'under-1500', label: 'Under ₹1,500', min: 0, max: 1500 },
  { id: '1500-3000', label: '₹1,500 – ₹3,000', min: 1500, max: 3000 },
  { id: '3000-5000', label: '₹3,000 – ₹5,000', min: 3000, max: 5000 },
  { id: 'above-5000', label: 'Above ₹5,000', min: 5000, max: Infinity },
];

const ShopContent: React.FC<ShopProps> = ({
  initialCategory,
  initialCollection,
  pageTitle,
  pageDescription,
  showSearchInput = false,
  onSelectProduct,
}) => {
  const { products } = useProducts();
  const params = useParams() as { category?: string; collection?: string };
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlCat = params?.category || initialCategory || searchParams?.get('dept') || searchParams?.get('category') || '';
  const urlCol = params?.collection || initialCollection || searchParams?.get('collection') || '';
  const urlQuery = searchParams?.get('q') || '';

  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const initial: string[] = [];
    const normalizedCat = urlCat.toLowerCase();
    const normalizedCol = urlCol.toLowerCase();
    if (['women', 'men', 'kids'].includes(normalizedCat)) initial.push(normalizedCat);
    if (normalizedCol.includes('festive') || normalizedCol.includes('bridal') || normalizedCat.includes('bridal') || normalizedCat.includes('festive')) {
      initial.push('bridal-festive');
    }
    return initial;
  });

  const [selectedPrice, setSelectedPrice] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchQuery, setSearchQuery] = useState<string>(urlQuery);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  useEffect(() => {
    if (urlQuery) setSearchQuery(urlQuery);
  }, [urlQuery]);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const resetFilters = () => {
    setSelectedCategories([]);
    setSelectedPrice('all');
    setSearchQuery('');
    setSortBy('newest');
  };

  const activeFilterCount =
    selectedCategories.length +
    (selectedPrice !== 'all' ? 1 : 0);

  const filteredProducts = useMemo(() => {
    const priceBand = PRICE_RANGES.find((r) => r.id === selectedPrice) || PRICE_RANGES[0];
    const q = searchQuery.trim().toLowerCase();

    return products
      .filter((product) => {
        // Category filter
        if (selectedCategories.length > 0) {
          const matchesCat = selectedCategories.some((cat) => {
            if (cat === 'bridal-festive') {
              const col = (product.collection || '').toLowerCase();
              const sub = (product.subcategory || '').toLowerCase();
              const tags = (product.tags || []).join(' ').toLowerCase();
              return col.includes('festive') || col.includes('bridal') || sub.includes('bridal') || sub.includes('festive') || tags.includes('bridal') || tags.includes('festive');
            }
            return product.category === cat;
          });
          if (!matchesCat) return false;
        }

        // Price filter
        if (product.price < priceBand.min || product.price > priceBand.max) {
          return false;
        }

        // Search query
        if (q) {
          const haystack = [
            product.name,
            product.subtitle,
            product.fabric,
            product.category,
            product.subcategory,
            product.sku,
            ...(product.tags || []),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-low-high') return a.price - b.price;
        if (sortBy === 'price-high-low') return b.price - a.price;
        // newest
        return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
      });
  }, [products, selectedCategories, selectedPrice, searchQuery, sortBy]);

  const headingText = useMemo(() => {
    if (pageTitle) return pageTitle;
    if (searchQuery.trim()) return `Search: "${searchQuery.trim()}"`;
    if (selectedCategories.length === 1) return getCanonicalCategoryName(selectedCategories[0]);
    if (urlCol) return getCanonicalCategoryName(urlCol);
    if (urlCat) return getCanonicalCategoryName(urlCat);
    return 'Shop All Handlooms';
  }, [pageTitle, searchQuery, selectedCategories, urlCat, urlCol]);

  const handleProductClick = (product: Product) => {
    if (onSelectProduct) onSelectProduct(product);
    else router.push(`/product/${product.id}`);
  };

  const FilterPanel = (
    <div className="space-y-6 text-sm text-[#292522]">
      <div className="flex items-center justify-between pb-3 border-b border-[#E6DFD3]">
        <span className="font-serif text-lg font-bold text-[#292522]">Filters</span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#641E2B] hover:text-[#4A141E] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear all</span>
          </button>
        )}
      </div>

      {/* Category */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs font-bold uppercase tracking-wider text-[#5C554E]">Category</legend>
        {CATEGORY_OPTIONS.map((opt) => (
          <label key={opt.key} className="flex items-center gap-2.5 cursor-pointer py-0.5">
            <input
              type="checkbox"
              checked={selectedCategories.includes(opt.key)}
              onChange={() => toggleItem(selectedCategories, opt.key, setSelectedCategories)}
              className="w-4 h-4 rounded border-[#CFC6B8] accent-[#641E2B] cursor-pointer"
            />
            <span className="text-sm text-[#292522]">{opt.label}</span>
          </label>
        ))}
      </fieldset>

      {/* Price */}
      <fieldset className="space-y-2.5 pt-4 border-t border-[#E6DFD3]">
        <legend className="text-xs font-bold uppercase tracking-wider text-[#5C554E]">Price</legend>
        {PRICE_RANGES.map((range) => (
          <label key={range.id} className="flex items-center gap-2.5 cursor-pointer py-0.5">
            <input
              type="radio"
              name="price-range"
              checked={selectedPrice === range.id}
              onChange={() => setSelectedPrice(range.id)}
              className="w-4 h-4 accent-[#641E2B] cursor-pointer"
            />
            <span className="text-sm text-[#292522]">{range.label}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );

  return (
    <div className="py-8 sm:py-12 bg-[#F8F5EF] min-h-dvh pb-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:pb-16 animate-fadeIn">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pl-safe pr-safe">
        {/* Heading */}
        <div className="mb-6 sm:mb-8">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#292522]">
            {headingText}
          </h1>
          <p className="text-sm text-[#5C554E] mt-1.5 max-w-2xl">
            {pageDescription || 'Handwoven Kuthampully sarees, set mundus, shirts and kids’ wear.'}
          </p>

          {showSearchInput && (
            <div className="mt-4 max-w-lg relative">
              <Search className="w-4 h-4 text-[#5C554E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <label htmlFor="shop-search-input" className="sr-only">Search products</label>
              <input
                id="shop-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sarees, set mundu, shirts, colours..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FFFFFF] border border-[#E6DFD3] text-sm text-[#292522] placeholder-[#5C554E] focus:outline-none focus:border-[#641E2B]"
              />
            </div>
          )}
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-[#E6DFD3]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-lg bg-[#FFFFFF] border border-[#E6DFD3] text-sm font-medium text-[#292522] cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#641E2B]" />
              <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>
            <span className="text-sm text-[#5C554E]">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="shop-sort" className="text-sm text-[#5C554E] hidden sm:inline">Sort:</label>
            <select
              id="shop-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E6DFD3] text-sm font-medium text-[#292522] focus:outline-none focus:border-[#641E2B] cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="price-low-high">Price: Low to High</option>
              <option value="price-high-low">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Layout */}
        <div className="lg:grid lg:grid-cols-12 lg:gap-8">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-xl p-5 sticky top-24">
              {FilterPanel}
            </div>
          </aside>

          {/* Product Grid: 2 per row on mobile */}
          <div className="lg:col-span-9">
            {products.length === 0 ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                {[...Array(6)].map((_, idx) => (
                  <div key={idx} className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-xl overflow-hidden animate-pulse">
                    <div className="aspect-[3/4] bg-[#EFEAE0]" />
                    <div className="p-3 space-y-2">
                      <div className="h-4 bg-[#EFEAE0] rounded w-3/4" />
                      <div className="h-4 bg-[#EFEAE0] rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#E6DFD3] rounded-xl p-10 text-center space-y-3">
                <h2 className="font-serif text-2xl font-bold text-[#292522]">No matching products</h2>
                <p className="text-sm text-[#5C554E]">
                  Try removing one or more filters or searching with a different keyword.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-2 mt-2 px-6 py-2.5 rounded-lg bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] text-sm font-semibold cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[340px]:grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5">
                {filteredProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={idx < 2}
                    onSelect={handleProductClick}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {isMobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#292522]/60 flex justify-end"
          onClick={() => setIsMobileFilterOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
        >
          <div
            className="bg-[#F8F5EF] w-full max-w-sm h-dvh pt-safe pb-safe flex flex-col shadow-xl animate-slideLeft"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-[#E6DFD3] bg-[#FFFFFF]">
              <span className="font-serif text-lg font-bold text-[#292522]">Filter Products</span>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#292522] hover:bg-[#F8F5EF] cursor-pointer"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{FilterPanel}</div>
            <div className="p-4 border-t border-[#E6DFD3] bg-[#FFFFFF] flex gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="flex-1 py-3 rounded-lg border border-[#E6DFD3] text-sm font-semibold text-[#292522] cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="flex-1 py-3 rounded-lg bg-[#641E2B] text-sm font-semibold text-[#FFFFFF] cursor-pointer"
              >
                Show {filteredProducts.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const Shop: React.FC<ShopProps> = (props) => (
  <Suspense fallback={<div className="min-h-screen bg-[#F8F5EF]" />}>
    <ShopContent {...props} />
  </Suspense>
);

export default Shop;
