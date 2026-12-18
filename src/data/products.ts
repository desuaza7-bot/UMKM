export type ProductCategory = 'kopi' | 'makanan' | 'kerajinan';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  price: number;
  unit: string;
  rating: number;
  soldCount: string;
  description: string;
  makerName: string;
  makerLocation: string;
  makerCoords?: string;
  whatsappNumber: string;
  image: string;
  isFeatured?: boolean;
  badgeText?: string;
  merchantId?: string;
  isFromFirestore?: boolean;
}

export const HERO_IMAGE = '/src/assets/images/hero_kopi_tugu_selatan_1797403357366.jpg';

export const VILLAGE_CONTACT = {
  whatsappDisplay: '0822-9895-5135',
  whatsappRaw: '6282298955135',
  hours: 'Senin–Sabtu, 08.00–17.00 WIB',
  location: 'Tugu Selatan, Cisarua, Bogor',
  mapsUrl: 'https://maps.google.com/?q=Tugu+Selatan,+Cisarua,+Bogor,+Indonesia',
};

export const PRODUCTS: Product[] = [];

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}
