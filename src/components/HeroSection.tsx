import {
  ArrowDownRight,
  CheckCircle2,
  HeartHandshake,
  MessageCircle,
  Search,
  Sprout,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { formatRupiah, HERO_IMAGE, Product } from '../data/products';
import { POPULAR_SEARCH_KEYWORDS } from '../utils/productSearch';
import { ProductArtwork } from './ProductArtwork';

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  suggestions: Product[];
  totalMatches: number;
  totalCatalogCount: number;
  onSelectSuggestion: (product: Product) => void;
  onQuickSearch: (keyword: string) => void;
}

export function HeroSection({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  suggestions,
  totalMatches,
  totalCatalogCount,
  onSelectSuggestion,
  onQuickSearch,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setDropdownOpen(false);
    onSearchSubmit();
  };

  const hasQuery = searchQuery.trim().length > 0;
  const showDropdown = dropdownOpen && hasQuery;

  return (
    <section
      id="beranda"
      className="relative overflow-x-clip bg-gradient-to-br from-[#F7F3E6] via-[#FBF9F1] to-[#EFE8D5] border-b border-[#E8E2D1]"
    >
      {/* Right-side hero photography blended smoothly on desktop */}
      <div className="hidden lg:block absolute inset-y-0 right-0 w-[56%] pointer-events-none overflow-hidden">
        {!imgError ? (
          <img
            src={HERO_IMAGE}
            alt="Kopi Biji Sangrai Tugu Selatan kemasan hitam dan biji kopi panggang"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-l from-[#DFD5BC] to-transparent" />
        )}
        {/* Soft left fade so headline text remains crisp and high contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#F9F5EA] via-[#F9F5EA]/85 via-32% to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#F9F5EA]/80 to-transparent"
        />
      </div>

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Content Column */}
          <div className="lg:col-span-7 max-w-[580px]">
            {/* Kicker */}
            <div className="inline-flex items-center gap-2 text-[13px] sm:text-[13.5px] font-semibold text-[#2E5D32] mb-3">
              <Sprout className="w-4 h-4 text-[#3DA34D] shrink-0" />
              <span>Produk Asli dari Warga Tugu Selatan</span>
            </div>

            {/* Headline */}
            <h1 className="text-[2rem] sm:text-[2.75rem] lg:text-[3.15rem] font-extrabold text-[#1E3B20] leading-[1.08] tracking-tight text-balance">
              Belanja UMKM
              <span className="block mt-0.5">
                Tugu Selatan
                <svg
                  viewBox="0 0 64 18"
                  fill="none"
                  className="inline-block w-10 sm:w-12 h-4 ml-2 -mt-1 text-[#5E735E]"
                  aria-hidden="true"
                >
                  <path
                    d="M2 12C18 4 40 3 60 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M8 15C22 9 41 8 56 10"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-2.5 text-[17px] sm:text-[20px] font-bold text-[#2E4D30] tracking-tight">
              — Langsung dari Pembuatnya
            </p>

            <p className="mt-3 text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#4E5B4D] max-w-[500px]">
              Temukan kopi, makanan, dan kerajinan pilihan dari pelaku usaha lokal Tugu
              Selatan. Lebih segar, lebih dekat, langsung dari tangan pembuatnya.
            </p>

            {/* Mobile Featured Image Strip */}
            <div className="mt-5 lg:hidden rounded-xl overflow-hidden border border-[#E4DEC9] shadow-xs aspect-[16/9] bg-[#EAE3CE]">
              {!imgError ? (
                <img
                  src={HERO_IMAGE}
                  alt="Kopi Biji Sangrai Tugu Selatan"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#5C695B] text-sm font-medium">
                  Kopi Biji Sangrai Tugu Selatan
                </div>
              )}
            </div>

            {/* Search Bar + Instant Suggestions */}
            <div ref={searchBoxRef} className="mt-6 relative max-w-[520px] z-30">
              <form
                onSubmit={handleSubmit}
                className="flex items-center bg-white rounded-xl border border-[#DFD9C7] shadow-xs p-1.5 focus-within:ring-2 focus-within:ring-[#234B26] focus-within:border-transparent"
                role="search"
                aria-label="Cari produk UMKM"
              >
                <label htmlFor="hero-search" className="sr-only">
                  Cari produk UMKM
                </label>
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#7D887C] ml-2.5 shrink-0" />
                <input
                  id="hero-search"
                  type="text"
                  autoComplete="off"
                  value={searchQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setDropdownOpen(false);
                  }}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Cari produk... misal: moci, ayam geprek, kopi, madu"
                  className="w-full px-3 py-2 text-[14px] text-[#1E331F] placeholder:text-[#8A9489] bg-transparent focus:outline-none min-w-0"
                />
                {hasQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      setDropdownOpen(false);
                    }}
                    aria-label="Hapus pencarian"
                    className="p-1.5 mr-1 rounded-lg text-[#7D887C] hover:text-[#1E3B20] hover:bg-[#F3F0E4] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13.5px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
                >
                  Cari
                </button>
              </form>

              {/* Live Instant Results Dropdown */}
              {showDropdown && (
                <div
                  className="absolute left-0 right-0 mt-1.5 bg-white border border-[#DFD9C7] rounded-xl shadow-lg overflow-hidden z-40"
                  role="listbox"
                  aria-label="Hasil pencarian cepat"
                >
                  {suggestions.length === 0 ? (
                    <div className="p-4 text-[13px] text-[#5C695B] space-y-2">
                      {totalCatalogCount === 0 ? (
                        <p>
                          Katalog produk masih kosong — belum ada produk yang diunggah oleh
                          pedagang UMKM Tugu Selatan.
                        </p>
                      ) : (
                        <>
                          <p>
                            Produk <strong className="text-[#1E3B20]">&ldquo;{searchQuery.trim()}&rdquo;</strong>{' '}
                            belum ditemukan. Coba kata kunci lain:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {POPULAR_SEARCH_KEYWORDS.map((kw) => (
                              <button
                                key={kw}
                                type="button"
                                onClick={() => {
                                  setDropdownOpen(false);
                                  onQuickSearch(kw);
                                }}
                                className="px-2.5 py-1 rounded-md bg-[#FAF8F2] border border-[#E5E0D0] hover:border-[#234B26] text-[12px] font-semibold text-[#234B26] cursor-pointer"
                              >
                                {kw}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-[#F0ECE0] max-h-[300px] overflow-y-auto">
                        {suggestions.slice(0, 5).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setDropdownOpen(false);
                              onSelectSuggestion(item);
                            }}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF8F2] transition-colors flex items-center gap-3 cursor-pointer"
                          >
                            {item.image === 'custom:es-coklat' ||
                            item.image === 'custom:kue-pengantin' ? (
                              <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-[#E5E0D0]">
                                <ProductArtwork
                                  variant={
                                    item.image === 'custom:es-coklat'
                                      ? 'es-coklat'
                                      : 'kue-pengantin'
                                  }
                                />
                              </div>
                            ) : (
                              <img
                                src={item.image}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-lg object-cover shrink-0 bg-[#EFEBE0] border border-[#E5E0D0]"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-[13.5px] font-bold text-[#1E3B20] truncate">
                                {item.name}
                              </p>
                              <p className="text-[11.5px] text-[#5C695B] truncate">
                                {item.categoryLabel} · {item.makerName}
                              </p>
                            </div>
                            <span className="text-[13px] font-extrabold text-[#234B26] tabular-nums whitespace-nowrap shrink-0">
                              {formatRupiah(item.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          onSearchSubmit();
                        }}
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F2] hover:bg-[#F1EDE0] border-t border-[#EAE5D7] text-[12.5px] font-bold text-[#234B26] flex items-center justify-between cursor-pointer"
                      >
                        <span>Lihat semua {totalMatches} produk cocok di katalog</span>
                        <ArrowDownRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Popular Quick Keywords (only shown once merchants populate the catalog) */}
              {totalCatalogCount > 0 ? (
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#5C695B]">
                  <span className="font-semibold text-[#3C503C]">Populer:</span>
                  {POPULAR_SEARCH_KEYWORDS.map((keyword, idx) => (
                    <span key={keyword} className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          onQuickSearch(keyword);
                        }}
                        className="font-medium text-[#234B26] hover:text-[#3DA34D] underline underline-offset-2 cursor-pointer"
                      >
                        {keyword}
                      </button>
                      {idx < POPULAR_SEARCH_KEYWORDS.length - 1 && (
                        <span aria-hidden="true" className="text-[#C8C2B0]">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2.5 text-[12px] text-[#5C695B]">
                  Katalog sedang diisi langsung oleh para pedagang UMKM Desa Tugu Selatan.
                </p>
              )}
            </div>

            {/* Trust Highlights */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] sm:text-[13px] font-semibold text-[#3C503C]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#3DA34D] shrink-0" />
                <span>100% Produk Lokal</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HeartHandshake className="w-4 h-4 text-[#5D7A4C] shrink-0" />
                <span>Dibuat dengan Bangga</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-[#3DA34D] shrink-0" />
                <span>Pesan Mudah via WA</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
