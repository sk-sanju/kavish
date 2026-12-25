'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { HeroSection } from '../components/home/HeroSection';
import { CategoryShowcase } from '../components/home/CategoryShowcase';
import { CuratedProducts } from '../components/home/CuratedProducts';
import { HeritageSpotlight } from '../components/home/HeritageSpotlight';
import { TrustStrip } from '../components/home/TrustStrip';
import type { Product } from '../types';

export default function HomePage() {
  const router = useRouter();

  const handleSelectProduct = (product: Product) => {
    router.push(`/product/${product.id}`);
  };

  const handleNavigate = (view: string, categoryFilter?: string, collectionFilter?: string) => {
    if (view === 'home') router.push('/');
    else if (view === 'shop' && categoryFilter && collectionFilter) router.push(`/shop/category/${collectionFilter}?dept=${categoryFilter}`);
    else if (view === 'shop' && categoryFilter) router.push(`/shop/category/${categoryFilter}`);
    else if (view === 'shop' && collectionFilter) router.push(`/shop/collection/${collectionFilter}`);
    else if (view === 'shop') router.push('/shop');
    else if (view === 'about') router.push('/about');
    else router.push(`/${view}`);
  };

  return (
    <div className="animate-fadeIn">
      <HeroSection onNavigate={handleNavigate} />
      <CategoryShowcase onNavigate={handleNavigate} />
      <CuratedProducts onSelectProduct={handleSelectProduct} onNavigate={handleNavigate} />
      <HeritageSpotlight onNavigate={handleNavigate} />
      <TrustStrip />
    </div>
  );
}
