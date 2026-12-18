import { MessageCircle, PackageOpen, Search, Star, X } from 'lucide-react';
import { useState } from 'react';
import { formatRupiah, Product } from '../data/products';
import { POPULAR_SEARCH_KEYWORDS, ProductSortOption } from '../utils/productSearch';
import { ProductArtwork } from './ProductArtwork';

interface ProductGridProps {
  products: Product[];
  totalCatalogCount: number;
  activeCategoryLabel: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: ProductSortOption;
  onSortChange: (sort: ProductSortOption) => void;
  otherCategoryMatchesCount?: number;
  onShowAllCategories?: () => void;
  onQuickSearch?: (keyword: string) => void;
  onResetFilters: () => void;
  onOpenDashboard?: () => void;
  onSelectProduct: (product: Product) => void;
  onOrderProduct: (product: Product) => void;
}

interface ProductImageProps {
  src: string;
  alt: string;
  badgeText?: string;
  className?: string;
}

function ProductImage({ src, alt, badgeText, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const customVariant =
    src === 'custom:es-coklat'
      ? 'es-coklat'
      : src === 'custom:kue-pengantin'
        ? 'kue-pengantin'
        : null;

  return (
    <div className={`relative overflow-hidden bg-[#ECE7D8] ${className}`}>
      {customVariant ? (
        <ProductArtwork
          variant={customVariant}
          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#EAE4D2] to-[#DDD5BE] text-[#5C695B]">
          <PackageOpen className="w-8 h-8 mb-1.5 opacity-70" />
          <span className="text-xs font-medium line-clamp-2">{alt}</span>
        </div>
      )}

      {badgeText && (
        <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-[#3DA34D] text-white text-[11px] font-bold tracking-tight shadow-xs">
          {badgeText}
        </span>
      )}
    </div>
  );
}

export function ProductGrid({
  products,
  totalCatalogCount,
  activeCategoryLabel,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  otherCategoryMatchesCount = 0,
  onShowAllCategories,
  onQuickSearch,
  onResetFilters,
  onOpenDashboard,
  onSelectProduct,
  onOrderProduct,
}: ProductGridProps) {
  const isUnfilteredAll =
    activeCategoryLabel === 'Semua' && searchQuery.trim() === '' && sortBy === 'relevan';

  return (
    <section
      id="produk"
      aria-labelledby="produk-unggulan-heading"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9 pb-10"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 mb-5">
        <div>
          <h2
            id="produk-unggulan-heading"
            className="text-[18px] sm:text-[20px] font-bold text-[#1E3B20] tracking-tight"
          >
            {searchQuery.trim()
              ? `Hasil Pencarian "${searchQuery.trim()}"`
              : activeCategoryLabel === 'Semua'
                ? 'Katalog Produk UMKM'
                : `Kategori ${activeCategoryLabel}`}
          </h2>
          <p className="text-[12.5px] sm:text-[13px] text-[#667365] mt-0.5">
            {totalCatalogCount === 0
              ? 'Etalase produk akan tampil otomatis setelah pedagang mengisi katalognya.'
              : `Dukung usaha tetangga, belanja langsung dari pembuatnya (${products.length} produk).`}
          </p>
        </div>

        {totalCatalogCount > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
          {/* Inline Catalog Search */}
          <div className="relative flex-1 sm:flex-initial min-w-[200px] sm:w-[240px]">
            <Search className="w-4 h-4 text-[#7D887C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter produk di katalog..."
              aria-label="Filter produk di katalog"
              className="w-full pl-9 pr-8 py-2 rounded-lg bg-white border border-[#DFD9C7] text-[13px] text-[#1E331F] placeholder:text-[#8A9489] focus:outline-none focus:ring-2 focus:ring-[#234B26]"
            />
            {searchQuery.trim() !== '' && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Hapus filter pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[#7D887C] hover:text-[#1E3B20] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort Selector */}
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as ProductSortOption)}
            aria-label="Urutkan produk"
            className="px-3 py-2 rounded-lg bg-white border border-[#DFD9C7] text-[13px] font-semibold text-[#1E3B20] focus:outline-none focus:ring-2 focus:ring-[#234B26] cursor-pointer"
          >
            <option value="relevan">Urutkan: Paling Sesuai</option>
            <option value="termurah">Harga Terendah</option>
            <option value="termahal">Harga Tertinggi</option>
            <option value="rating">Rating Tertinggi</option>
          </select>

          {(activeCategoryLabel !== 'Semua' || searchQuery.trim() !== '' || sortBy !== 'relevan') && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-[13px] font-semibold text-[#234B26] hover:text-[#3DA34D] underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 px-1"
            >
              Reset
            </button>
          )}
          </div>
        )}
      </div>

      {totalCatalogCount === 0 ? (
        <div className="bg-white border border-[#E5E0D0] rounded-2xl p-8 sm:p-12 text-center space-y-4">
          <PackageOpen className="w-11 h-11 text-[#3DA34D] mx-auto" />
          <div>
            <h3 className="text-[17px] font-bold text-[#1E3B20]">
              Katalog Produk Masih Kosong
            </h3>
            <p className="text-[14px] text-[#667365] mt-1.5 max-w-lg mx-auto leading-relaxed">
              Saat ini belum ada produk yang ditampilkan. Para pedagang UMKM Desa Tugu Selatan
              dapat mengisi dan mengelola katalog produknya masing-masing melalui Dasbor Pedagang.
            </p>
          </div>
          {onOpenDashboard && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Masuk Dasbor Pedagang untuk Isi Katalog
              </button>
            </div>
          )}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-[#E5E0D0] rounded-2xl p-8 sm:p-12 text-center space-y-4">
          <PackageOpen className="w-10 h-10 text-[#7A8779] mx-auto" />
          <div>
            <h3 className="text-[16px] font-bold text-[#1E3B20]">
              Produk tidak ditemukan
            </h3>
            <p className="text-[14px] text-[#667365] mt-1 max-w-md mx-auto">
              {otherCategoryMatchesCount > 0
                ? `Tidak ada hasil di kategori ${activeCategoryLabel}, tetapi ditemukan ${otherCategoryMatchesCount} produk cocok di kategori lainnya.`
                : 'Coba kata kunci lain atau pilih salah satu pencarian populer di bawah ini.'}
            </p>
          </div>

          {onQuickSearch && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {POPULAR_SEARCH_KEYWORDS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => onQuickSearch(kw)}
                  className="px-3 py-1.5 rounded-lg bg-[#FAF8F2] border border-[#E5E0D0] hover:border-[#234B26] text-[12.5px] font-semibold text-[#234B26] cursor-pointer"
                >
                  {kw}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {otherCategoryMatchesCount > 0 && onShowAllCategories && (
              <button
                type="button"
                onClick={onShowAllCategories}
                className="px-5 py-2.5 rounded-lg bg-[#3DA34D] hover:bg-[#31893F] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Lihat {otherCategoryMatchesCount} Produk di Semua Kategori
              </button>
            )}
            <button
              type="button"
              onClick={onResetFilters}
              className="px-5 py-2.5 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              Tampilkan Semua Produk
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {products.map((product, idx) => {
            const isHorizontalDesktop = isUnfilteredAll
              ? idx === 0
              : product.isFeatured && products.length >= 2;

            if (isHorizontalDesktop) {
              return (
                <article
                  key={product.id}
                  className="group lg:col-span-2 bg-white rounded-2xl border border-[#E5E0D0] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col sm:flex-row"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="sm:w-[46%] shrink-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#234B26]"
                    aria-label={`Lihat detail ${product.name}`}
                  >
                    <ProductImage
                      src={product.image}
                      alt={product.name}
                      badgeText={product.badgeText}
                      className="w-full h-52 sm:h-full min-h-[210px]"
                    />
                  </button>

                  <div className="p-4 sm:p-5 flex flex-col justify-between flex-1 min-w-0">
                    <div>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left w-full cursor-pointer focus-visible:outline-none focus-visible:underline"
                      >
                        <h3 className="text-[16px] sm:text-[17px] font-bold text-[#1E3B20] leading-snug group-hover:text-[#2E5D32] transition-colors">
                          {product.name}
                        </h3>
                      </button>

                      <div className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#5F6C5E]">
                        <Star className="w-3.5 h-3.5 fill-[#E5A93B] text-[#E5A93B] shrink-0" />
                        <span className="font-bold text-[#2E3D2E] tabular-nums">
                          {product.rating.toFixed(1)}
                        </span>
                        <span aria-hidden="true">|</span>
                        <span>Terjual {product.soldCount}</span>
                      </div>

                      <p className="mt-2 text-[13px] leading-relaxed text-[#5C695B] line-clamp-2">
                        {product.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#F0ECE0]">
                      <div className="text-[17px] font-extrabold text-[#1E3B20] tabular-nums mb-3">
                        {formatRupiah(product.price)}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOrderProduct(product)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#3DA34D] hover:bg-[#31893F] text-white text-[13.5px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#3DA34D]"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>Pesan via WA</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            }

            // Standard compact vertical card (matches Produk UMKM 2 & 3 in the mockup)
            return (
              <article
                key={product.id}
                className="group lg:col-span-1 bg-white rounded-2xl border border-[#E5E0D0] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#234B26]"
                  aria-label={`Lihat detail ${product.name}`}
                >
                  <ProductImage
                    src={product.image}
                    alt={product.name}
                    badgeText={product.badgeText}
                    className="w-full aspect-[4/3]"
                  />
                </button>

                <div className="p-4 flex flex-col justify-between flex-1">
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="text-left w-full cursor-pointer focus-visible:outline-none focus-visible:underline"
                    >
                      <h3 className="text-[15px] font-bold text-[#1E3B20] leading-snug group-hover:text-[#2E5D32] transition-colors line-clamp-2">
                        {product.name}
                      </h3>
                    </button>
                    <p className="mt-1 text-[12px] text-[#6B786A] truncate">
                      {product.makerName} · ★ {product.rating.toFixed(1)}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#F0ECE0]">
                    <div className="text-[15.5px] font-extrabold text-[#1E3B20] tabular-nums mb-2.5">
                      {formatRupiah(product.price)}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOrderProduct(product)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAFBF9] hover:bg-[#3DA34D] text-[#234B26] hover:text-white border border-[#CFE0CE] hover:border-[#3DA34D] text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3DA34D]"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Pesan via WA</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
