'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { OptimizedImage } from '../common/OptimizedImage';

interface CategoryShowcaseProps {
  onNavigate: (view: string, categoryFilter?: string, collectionFilter?: string) => void;
}

const HOME_CATEGORIES = [
  {
    id: 'cat-sarees',
    name: 'Sarees',
    subtitle: 'Kasavu, Tissue & Set Mundus',
    image: '/assets/categories/women_kasavu.jpg',
    route: 'women',
  },
  {
    id: 'cat-men',
    name: 'Men',
    subtitle: 'Double Mundus & Shirts',
    image: '/assets/categories/men_mundu.jpg',
    route: 'men',
  },
  {
    id: 'cat-kids',
    name: 'Kids',
    subtitle: 'Festive Mundus & Pavadas',
    image: '/assets/categories/kids_ethnic.jpg',
    route: 'kids',
  },
  {
    id: 'cat-bridal',
    name: 'Bridal & Festive',
    subtitle: 'Wedding & Occasion Weaves',
    image: '/assets/categories/bridal_festive.jpg',
    route: 'bridal-festive',
  },
];

export const CategoryShowcase: React.FC<CategoryShowcaseProps> = ({ onNavigate }) => {
  return (
    <section className="py-12 sm:py-16 bg-[#F8F5EF] border-b border-[#E6DFD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pl-safe pr-safe">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-6 sm:mb-8">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#292522]">
            Shop by Category
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="text-sm font-semibold text-[#641E2B] hover:text-[#4A141E] inline-flex items-center gap-1 min-h-[40px] cursor-pointer shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {HOME_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate(cat.route)}
              className="group text-left bg-[#FFFFFF] border border-[#E6DFD3] hover:border-[#B99A61] rounded-xl overflow-hidden transition-colors cursor-pointer flex flex-col min-w-0"
            >
              <div className="aspect-[3/4] relative overflow-hidden bg-[#EFEAE0] w-full">
                <OptimizedImage
                  src={cat.image}
                  alt={`${cat.name} — ${cat.subtitle}`}
                  preset="card"
                  aspectRatio="3/4"
                  containerClassName="w-full h-full"
                  imageClassName="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-3 sm:p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-[#292522] group-hover:text-[#641E2B] transition-colors truncate">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[#5C554E] truncate mt-0.5">{cat.subtitle}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#641E2B] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
