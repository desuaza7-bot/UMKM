/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { CategoryFilter, CategoryFilterValue } from './components/CategoryFilter';
import { DashboardShell } from './components/dashboard/DashboardShell';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { HowToOrder } from './components/HowToOrder';
import { ContactModal, MapModal } from './components/MapAndContactModal';
import { Navbar } from './components/Navbar';
import { OrderModal } from './components/OrderModal';
import { ProductGrid } from './components/ProductGrid';
import { Product } from './data/products';
import { subscribeActiveProducts } from './services/firestoreService';
import { filterAndSortProducts, ProductSortOption } from './utils/productSearch';

const CATEGORY_LABELS: Record<CategoryFilterValue, string> = {
  semua: 'Semua',
  kopi: 'Kopi',
  makanan: 'Makanan',
  kerajinan: 'Kerajinan',
};

export default function App() {
  const [viewMode, setViewMode] = useState<'storefront' | 'dashboard'>('storefront');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterValue>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ProductSortOption>('relevan');
  const [activeSection, setActiveSection] = useState('beranda');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);

  useEffect(() => {
    const unsubProducts = subscribeActiveProducts((items) => {
      const mapped: Product[] = items.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        categoryLabel: CATEGORY_LABELS[item.category],
        price: item.price,
        unit: item.unit,
        rating: item.rating,
        soldCount: item.soldCount,
        description: item.description,
        makerName: item.merchantName,
        makerLocation: item.merchantLocation,
        makerCoords: item.merchantCoords || '',
        whatsappNumber: '6282298955135',
        image: item.imageUrl || '/src/assets/images/prod_kopi_arabika_1797403355359.jpg',
        isFeatured: item.isFeatured,
        badgeText: item.isFeatured ? 'Best Seller' : undefined,
        merchantId: item.merchantId,
        isFromFirestore: true,
      }));
      setCatalogProducts(mapped);
    });
    return () => {
      unsubProducts();
    };
  }, []);

  useEffect(() => {
    if (selectedProduct && !catalogProducts.some((p) => p.id === selectedProduct.id)) {
      setSelectedProduct(null);
    }
  }, [catalogProducts, selectedProduct]);

  const allSearchMatches = useMemo(
    () => filterAndSortProducts(catalogProducts, searchQuery, sortBy),
    [catalogProducts, searchQuery, sortBy],
  );

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'semua') return allSearchMatches;
    return allSearchMatches.filter((product) => product.category === selectedCategory);
  }, [allSearchMatches, selectedCategory]);

  const handleNavigate = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSearchSubmit = () => {
    setSelectedCategory('semua');
    setActiveSection('produk');
    const el = document.getElementById('produk');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleQuickSearch = (keyword: string) => {
    setSearchQuery(keyword);
    setSelectedCategory('semua');
    setActiveSection('produk');
    const el = document.getElementById('produk');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleResetFilters = () => {
    setSelectedCategory('semua');
    setSearchQuery('');
    setSortBy('relevan');
  };

  if (viewMode === 'dashboard') {
    return (
      <DashboardShell onBackToStorefront={() => setViewMode('storefront')} />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F2] text-[#1E331F]">
      <Navbar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenContact={() => setContactOpen(true)}
        onOpenDashboard={() => setViewMode('dashboard')}
      />

      <main className="flex-1">
        <HeroSection
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleSearchSubmit}
          suggestions={allSearchMatches}
          totalMatches={allSearchMatches.length}
          totalCatalogCount={catalogProducts.length}
          onSelectSuggestion={(product) => setSelectedProduct(product)}
          onQuickSearch={handleQuickSearch}
        />

        <CategoryFilter
          selectedCategory={selectedCategory}
          onSelectCategory={(category) => {
            setSelectedCategory(category);
            setActiveSection('produk');
          }}
          onShowAll={() => {
            setSelectedCategory('semua');
            setSearchQuery('');
            handleNavigate('produk');
          }}
        />

        <ProductGrid
          products={filteredProducts}
          totalCatalogCount={catalogProducts.length}
          activeCategoryLabel={CATEGORY_LABELS[selectedCategory]}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          otherCategoryMatchesCount={
            selectedCategory !== 'semua' && filteredProducts.length === 0
              ? allSearchMatches.length
              : 0
          }
          onShowAllCategories={() => setSelectedCategory('semua')}
          onQuickSearch={handleQuickSearch}
          onResetFilters={handleResetFilters}
          onOpenDashboard={() => setViewMode('dashboard')}
          onSelectProduct={(product) => setSelectedProduct(product)}
          onOrderProduct={(product) => setSelectedProduct(product)}
        />

        <HowToOrder />
      </main>

      <Footer
        onOpenMap={() => setMapOpen(true)}
        onOpenContact={() => setContactOpen(true)}
      />

      <OrderModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onOpenDashboard={() => setViewMode('dashboard')}
      />

      <ContactModal
        isOpen={contactOpen}
        onClose={() => setContactOpen(false)}
      />

      <MapModal
        isOpen={mapOpen}
        onClose={() => setMapOpen(false)}
      />
    </div>
  );
}
