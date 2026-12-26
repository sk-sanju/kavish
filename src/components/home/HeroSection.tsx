'use client';

import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { OptimizedImage } from '../common/OptimizedImage';
import { useAdmin } from '../../context/AdminContext';

interface HeroSectionProps {
  onNavigate: (view: string, categoryFilter?: string, collectionFilter?: string) => void;
}

const FALLBACK_HERO = {
  title: 'Handwoven in Kuthampully, Made for Today',
  subtitle: 'Authentic Kerala sarees, set mundus, shirts and kids’ wear delivered across India.',
  image: '/assets/banners/hero_kavish.jpg',
  ctaText: 'Shop Collection',
  ctaLink: 'shop',
  collectionSlug: undefined as string | undefined,
};

function toNaturalSentence(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const lowered = cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
  return lowered
    .replace(/\beuropean\b/g, 'European')
    .replace(/\bkerala\b/g, 'Kerala')
    .replace(/\bkuthampully\b/g, 'Kuthampully')
    .replace(/\bindia\b/g, 'India')
    .replace(/\bkavish\b/g, 'Kavish')
    .replace(/\bonam\b/g, 'Onam')
    .replace(/\bvishu\b/g, 'Vishu');
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate }) => {
  const { heroBanners, storeContent } = useAdmin();

  const activeBanner = useMemo(() => {
    const activeFromList = (heroBanners || []).find((b) => b.isActive !== false);
    if (activeFromList) {
      return {
        title: (activeFromList.title || FALLBACK_HERO.title).replace(/\n+/g, ' '),
        subtitle: toNaturalSentence(activeFromList.subtitle || FALLBACK_HERO.subtitle),
        image: activeFromList.image || FALLBACK_HERO.image,
        ctaText: activeFromList.primaryCtaText || FALLBACK_HERO.ctaText,
        ctaLink: activeFromList.primaryCtaLink || FALLBACK_HERO.ctaLink,
        collectionSlug: activeFromList.collectionSlug || undefined,
      };
    }

    if (storeContent?.bannerImage || storeContent?.heroTitle) {
      return {
        title: (storeContent.heroTitle || FALLBACK_HERO.title).replace(/\n+/g, ' '),
        subtitle: toNaturalSentence(storeContent.heroSubtitle || FALLBACK_HERO.subtitle),
        image: storeContent.bannerImage || FALLBACK_HERO.image,
        ctaText: FALLBACK_HERO.ctaText,
        ctaLink: FALLBACK_HERO.ctaLink,
        collectionSlug: undefined,
      };
    }

    return FALLBACK_HERO;
  }, [heroBanners, storeContent]);

  return (
    <section className="relative bg-[#292522] text-[#F8F5EF] min-h-[55svh] sm:min-h-[65svh] lg:min-h-[70svh] max-h-[820px] flex items-center overflow-hidden">
      <div className="absolute inset-0 z-0">
        <OptimizedImage
          key={activeBanner.image}
          src={activeBanner.image}
          alt={activeBanner.title}
          preset="banner"
          priority={true}
          containerClassName="w-full h-full"
          imageClassName="object-cover object-top sm:object-center w-full h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#292522]/90 via-[#292522]/65 to-[#292522]/25" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pl-safe pr-safe py-12 sm:py-16 lg:py-20 w-full">
        <div className="max-w-xl space-y-4 sm:space-y-5">
          <h1 className="font-serif text-[clamp(1.875rem,5vw,3.75rem)] font-bold leading-[1.1] text-[#FFFFFF]">
            {activeBanner.title}
          </h1>
          <p className="text-base sm:text-lg text-[#F8F5EF]/90 leading-relaxed max-w-lg">
            {activeBanner.subtitle}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate(activeBanner.ctaLink, undefined, activeBanner.collectionSlug)}
              className="inline-flex items-center gap-2.5 bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] px-7 py-3.5 min-h-[48px] rounded-lg text-sm font-semibold transition-colors cursor-pointer shadow-md border border-[#B99A61]/40 focus-visible:ring-2 focus-visible:ring-[#CEB481]"
            >
              <span>{activeBanner.ctaText}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
