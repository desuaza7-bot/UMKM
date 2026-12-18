import { ChevronRight, Coffee, LayoutGrid, ShoppingBag, Utensils } from 'lucide-react';
import { ProductCategory } from '../data/products';

export type CategoryFilterValue = 'semua' | ProductCategory;

interface CategoryFilterProps {
  selectedCategory: CategoryFilterValue;
  onSelectCategory: (category: CategoryFilterValue) => void;
  onShowAll: () => void;
}

const CATEGORIES: {
  id: CategoryFilterValue;
  label: string;
  icon: typeof Coffee;
}[] = [
  { id: 'kopi', label: 'Kopi', icon: Coffee },
  { id: 'makanan', label: 'Makanan', icon: Utensils },
  { id: 'kerajinan', label: 'Kerajinan', icon: ShoppingBag },
  { id: 'semua', label: 'Semua', icon: LayoutGrid },
];

export function CategoryFilter({
  selectedCategory,
  onSelectCategory,
  onShowAll,
}: CategoryFilterProps) {
  return (
    <section
      aria-labelledby="kategori-heading"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9"
    >
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <h2
            id="kategori-heading"
            className="text-[18px] sm:text-[20px] font-bold text-[#1E3B20] tracking-tight"
          >
            Kategori Produk
          </h2>
          <p className="text-[12.5px] sm:text-[13px] text-[#667365] mt-0.5">
            Pilih sesuai kebutuhanmu
          </p>
        </div>

        <button
          type="button"
          onClick={onShowAll}
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#234B26] hover:text-[#3DA34D] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#234B26] rounded"
        >
          <span>Lihat Semua</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              aria-pressed={isActive}
              className={`flex items-center justify-center gap-2.5 px-4 py-3 sm:py-3.5 rounded-xl text-[14px] sm:text-[15px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#234B26] ${
                isActive
                  ? 'bg-[#234B26] text-white shadow-xs border border-[#234B26]'
                  : 'bg-white text-[#243B25] border border-[#E5E0D0] hover:border-[#BFC9BD] hover:bg-[#FCFBF7]'
              }`}
            >
              <Icon
                className={`w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0 ${
                  isActive ? 'text-white' : 'text-[#5A755B]'
                }`}
              />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
