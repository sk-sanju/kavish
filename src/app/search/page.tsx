'use client';

import React from 'react';
import { Shop } from '../../views/Shop';

export default function SearchPage() {
  return (
    <Shop
      showSearchInput={true}
      pageTitle="Search Handlooms"
      pageDescription="Find sarees, set mundus, shirts and kids’ wear by name, fabric or colour."
    />
  );
}
