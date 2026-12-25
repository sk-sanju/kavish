'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { OptimizedImage } from '../common/OptimizedImage';

interface HeritageSpotlightProps {
  onNavigate: (view: string) => void;
}

export const HeritageSpotlight: React.FC<HeritageSpotlightProps> = ({ onNavigate }) => {
  return (
    <section className="py-12 sm:py-16 bg-[#F8F5EF] border-b border-[#E6DFD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E6DFD3] bg-[#EFEAE0]">
            <OptimizedImage
              src="/assets/heritage/handloom_weaver.jpg"
              alt="Handloom weaving in Kuthampully, Kerala"
              preset="card"
              aspectRatio="4/3"
              containerClassName="w-full h-full"
              imageClassName="w-full h-full object-cover object-center"
            />
          </div>

          <div className="space-y-4 max-w-lg">
            {/* TODO: Confirm whether "500 years" and "certified" claims can be substantiated before using them in copy. */}
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#292522] leading-tight">
              Woven by Hand in Kuthampully
            </h2>
            <p className="text-sm sm:text-base text-[#5C554E] leading-relaxed">
              Every saree and mundu at Kavish Handlooms comes from traditional pit looms in Kuthampully, Thrissur. Soft breathable cotton, classic kasavu borders and careful finishing make each drape easy to wear for weddings, festivals and family gatherings.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#641E2B] hover:text-[#4A141E] border-b border-[#641E2B] pb-0.5 cursor-pointer"
              >
                <span>Read Our Story</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
