import { Product } from '../data/products';

export type ProductSortOption = 'relevan' | 'termurah' | 'termahal' | 'rating';

const SYNONYM_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bkripik\b/g, 'keripik'],
  [/\bmochi\b/g, 'moci'],
  [/\bcokelat\b/g, 'coklat'],
  [/\bkueh\b/g, 'kue'],
  [/\bgebrek\b/g, 'geprek'],
  [/\bcrispi\b/g, 'crispy'],
  [/\bgedebog\b/g, 'gebong'],
  [/\bulang tahun\b/g, 'ultah'],
  [/\brobani\b/g, 'rabani'],
  [/\bbouquet\b/g, 'buket'],
];

export function normalizeSearchText(raw: string): string {
  let text = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of SYNONYM_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text;
}

export function scoreProductMatch(product: Product, rawQuery: string): number {
  const normQuery = normalizeSearchText(rawQuery);
  if (!normQuery) return 1;

  const tokens = normQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return 1;

  const nameNorm = normalizeSearchText(product.name);
  const categoryNorm = normalizeSearchText(product.categoryLabel);
  const makerNorm = normalizeSearchText(product.makerName);
  const locationNorm = normalizeSearchText(product.makerLocation);
  const descNorm = normalizeSearchText(product.description);
  const unitNorm = normalizeSearchText(product.unit);

  const combined = `${nameNorm} ${categoryNorm} ${makerNorm} ${locationNorm} ${descNorm} ${unitNorm}`;

  // All query tokens must appear in the combined searchable text
  for (const token of tokens) {
    if (!combined.includes(token)) {
      return 0;
    }
  }

  let score = 1;
  if (nameNorm === normQuery) score += 25;
  else if (nameNorm.startsWith(normQuery)) score += 16;
  else if (nameNorm.includes(normQuery)) score += 10;

  for (const token of tokens) {
    if (nameNorm.includes(token)) score += 5;
    if (categoryNorm.includes(token)) score += 3;
    if (makerNorm.includes(token)) score += 3;
    if (locationNorm.includes(token)) score += 2;
    if (descNorm.includes(token)) score += 2;
    if (unitNorm.includes(token)) score += 1;
  }

  if (product.isFeatured) score += 1;
  return score;
}

export function filterAndSortProducts(
  products: Product[],
  query: string,
  sortBy: ProductSortOption = 'relevan',
): Product[] {
  const trimmed = query.trim();
  const scored = products
    .map((product) => ({
      product,
      score: trimmed ? scoreProductMatch(product, trimmed) : 1,
    }))
    .filter((entry) => entry.score > 0);

  scored.sort((a, b) => {
    if (sortBy === 'termurah') return a.product.price - b.product.price;
    if (sortBy === 'termahal') return b.product.price - a.product.price;
    if (sortBy === 'rating') return b.product.rating - a.product.rating;
    // 'relevan': highest match score first, preserve catalog order on tie
    return b.score - a.score;
  });

  return scored.map((entry) => entry.product);
}

export const POPULAR_SEARCH_KEYWORDS = [
  'Kopi',
  'Moci',
  'Ayam Geprek',
  'Keripik',
  'Madu',
  'Es Coklat',
  'Buket',
];
