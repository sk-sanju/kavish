'use client';

import React from 'react';
import { HeroSection } from '../components/home/HeroSection';
import { CategoryShowcase } from '../components/home/CategoryShowcase';
import { CuratedProducts } from '../components/home/CuratedProducts';
import { HeritageSpotlight } from '../components/home/HeritageSpotlight';
import { TrustStrip } from '../components/home/TrustStrip';
import type { Product } from '../types';

interface HomeProps {
  onSelectProduct: (product: Product) => void;
  onNavigate: (view: string, categoryFilter?: string, collectionFilter?: string) => void;
}

export const Home: React.FC<HomeProps> = ({ onSelectProduct, onNavigate }) => {
  return (
    <div className="animate-fadeIn">
      <HeroSection onNavigate={onNavigate} />
      <CategoryShowcase onNavigate={onNavigate} />
      <CuratedProducts onSelectProduct={onSelectProduct} onNavigate={onNavigate} />
      <HeritageSpotlight onNavigate={onNavigate} />
      <TrustStrip />
    </div>
  );
};
