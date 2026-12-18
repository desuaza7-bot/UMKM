import { Menu, MessageCircle, X } from 'lucide-react';
import { useState } from 'react';
import { VillageLogo } from './VillageLogo';

interface NavbarProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onOpenContact: () => void;
  onOpenDashboard: () => void;
}

const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'produk', label: 'Produk' },
  { id: 'cara-belanja', label: 'Cara Belanja' },
  { id: 'tentang', label: 'Tentang' },
];

export function Navbar({
  activeSection,
  onNavigate,
  onOpenContact,
  onOpenDashboard,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#EAE5D7]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[74px] flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Lockup */}
        <a
          href="#beranda"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('beranda');
          }}
          className="flex items-center gap-2.5 sm:gap-3 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#234B26] rounded-lg"
        >
          <VillageLogo className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 transition-transform duration-200 group-hover:scale-[1.03]" />
          <div className="leading-tight whitespace-nowrap">
            <span className="block text-[15px] sm:text-[17px] font-bold tracking-tight text-[#234B26]">
              Belanja UMKM{' '}
              <span className="font-serif italic font-semibold text-[#2E5D32]">
                Tugu Selatan
              </span>
            </span>
            <span className="block text-[11px] font-medium text-[#6B786A] tracking-normal">
              Katalog Produk Desa
            </span>
          </div>
        </a>

        {/* Zone 2: Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8" aria-label="Navigasi Utama">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id);
                }}
                className={`relative py-1.5 text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#234B26] rounded ${
                  isActive
                    ? 'text-[#234B26]'
                    : 'text-[#3D4A3D] hover:text-[#234B26]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full bg-[#3DA34D] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
          <button
            type="button"
            onClick={onOpenDashboard}
            className="py-1.5 text-[14px] font-semibold text-[#3D4A3D] hover:text-[#234B26] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#234B26] rounded"
          >
            Dashboard
          </button>
        </nav>

        {/* Zone 3: Primary Action + Mobile Hamburger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenContact}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#3DA34D] hover:bg-[#328A40] text-white text-[13.5px] font-semibold whitespace-nowrap shrink-0 shadow-xs transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#3DA34D]"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Hubungi Kami</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#234B26] hover:bg-[#F3F0E4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#234B26]"
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#EAE5D7] bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id);
                }}
                className={`block px-3 py-2.5 rounded-lg text-[14px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#EAF3EA] text-[#234B26]'
                    : 'text-[#3D4A3D] hover:bg-[#F7F4EA]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenDashboard();
            }}
            className="w-full text-left block px-3 py-2.5 rounded-lg text-[14px] font-semibold text-[#234B26] hover:bg-[#F7F4EA] cursor-pointer"
          >
            Dashboard (Admin / Pedagang / Driver)
          </button>
          <div className="pt-2 pb-1">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenContact();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#3DA34D] hover:bg-[#328A40] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Hubungi Kami</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
