/**
 * Formatting helpers for Kavish Handlooms.
 * Keeps product names, category labels, and fabric copy consistent across the storefront.
 */

const MINOR_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with',
]);

/**
 * Normalizes spacing around ampersands and converts strings to clean Title Case.
 * Preserves short uppercase acronyms like "XL", "XXL", "GST", "UPI", "INR".
 */
export function normalizeTextSpacing(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(/\s*&\s*/g, ' & ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function toTitleCase(input?: string | null): string {
  const cleaned = normalizeTextSpacing(input);
  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((word, index) => {
      if (word === '&') return '&';
      // Keep common sizing/acronym tokens uppercase
      if (/^(XS|S|M|L|XL|XXL|2XL|3XL|UPI|GST|INR|COD|24K|3X3)$/i.test(word)) {
        return word.toUpperCase() === '3X3' ? '3x3' : word.toUpperCase();
      }
      // Keep hyphenated words capitalized cleanly
      if (word.includes('-')) {
        return word
          .split('-')
          .map((part) => part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : '')
          .join('-');
      }
      const lower = word.toLowerCase();
      if (index > 0 && MINOR_WORDS.has(lower)) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

/**
 * One canonical display name per storefront category.
 */
export const CANONICAL_CATEGORY_NAMES: Record<string, string> = {
  women: 'Sarees',
  sarees: 'Sarees',
  'kasavu-sarees': 'Sarees',
  men: 'Men',
  'mens-mundu-shirts': 'Men',
  kids: 'Kids',
  'kids-ethnic-wear': 'Kids',
  'bridal-festive': 'Bridal & Festive',
  'festive-heritage': 'Bridal & Festive',
  'festive-edit': 'Bridal & Festive',
  'bridal-edit': 'Bridal & Festive',
};

export function getCanonicalCategoryName(slugOrKey?: string | null, fallback?: string): string {
  if (!slugOrKey) return fallback ? toTitleCase(fallback) : 'Collection';
  const key = slugOrKey.toLowerCase().trim();
  return CANONICAL_CATEGORY_NAMES[key] || toTitleCase(fallback || slugOrKey.replace(/-/g, ' '));
}

/**
 * Plain-English explanations for traditional Kerala handloom terms.
 */
export const LOCAL_TERM_GLOSSARY: Array<{ term: string; pattern: RegExp; explanation: string }> = [
  {
    term: 'Kattikara',
    pattern: /\bkattikara\b/i,
    explanation: 'Kattikara refers to a wide, solid woven border (commonly coloured or kasavu-edged) characteristic of traditional Kerala mundus and set mundus.',
  },
  {
    term: 'Kasavu',
    pattern: /\bkasavu\b/i,
    explanation: 'Kasavu is the traditional Kerala gold-toned border woven along the edge and pallu of unbleached cotton or tissue sarees and mundus.',
  },
  {
    term: 'Set Mundu',
    pattern: /\bset\s+mundu\b|\bmundum\s+neriyathum\b/i,
    explanation: 'Set Mundu (Mundum Neriyathum) is a traditional two-piece Kerala drape consisting of a lower wrap (mundu) and an upper shawl (neriyathu).',
  },
  {
    term: 'Mundu',
    pattern: /\bmundu\b/i,
    explanation: 'Mundu is a classic ankle-length lower garment woven in soft cotton, worn around the waist for festive and ceremonial occasions in Kerala.',
  },
  {
    term: 'Zari',
    pattern: /\bzari\b/i,
    explanation: 'Zari is the fine metallic-gold thread used to weave the gleaming kasavu border and pallu motifs.',
  },
];

export function getGlossaryHintsForText(text: string): Array<{ term: string; explanation: string }> {
  if (!text) return [];
  return LOCAL_TERM_GLOSSARY
    .filter((entry) => entry.pattern.test(text))
    .map(({ term, explanation }) => ({ term, explanation }));
}

/**
 * Formats an INR currency amount cleanly for Indian shoppers.
 */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}
