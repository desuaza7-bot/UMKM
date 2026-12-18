import { MapPin, MessageCircle } from 'lucide-react';
import { VILLAGE_CONTACT } from '../data/products';
import { VillageLogo } from './VillageLogo';

interface FooterProps {
  onOpenMap: () => void;
  onOpenContact: () => void;
}

export function Footer({ onOpenMap, onOpenContact }: FooterProps) {
  return (
    <footer id="tentang" className="bg-[#1F4A24] text-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Column 1: Village Identity */}
          <div className="flex items-start gap-3.5">
            <VillageLogo className="w-12 h-12 shrink-0" />
            <div>
              <h2 className="text-[16px] sm:text-[17px] font-bold text-white leading-snug">
                Belanja UMKM Tugu Selatan
              </h2>
              <p className="text-[13px] font-medium text-[#D2E2D2] mt-0.5">
                — Langsung dari Pembuatnya.
              </p>
              <p className="text-[12.5px] text-[#B8CEB8] mt-1.5 leading-relaxed max-w-[270px]">
                Katalog sederhana untuk mendukung produk lokal desa.
              </p>
            </div>
          </div>

          {/* Column 2: WhatsApp Contact */}
          <div className="flex items-start gap-3.5">
            <button
              type="button"
              onClick={onOpenContact}
              aria-label="Hubungi via WhatsApp"
              className="w-10 h-10 rounded-full bg-[#3DA34D] hover:bg-[#4BB65C] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-5 h-5 text-white" />
            </button>
            <div>
              <p className="text-[12.5px] font-medium text-[#C3D7C3]">
                Hubungi via WA
              </p>
              <button
                type="button"
                onClick={onOpenContact}
                className="text-[17px] font-bold text-white hover:text-[#B9E8BE] transition-colors tabular-nums cursor-pointer text-left"
              >
                {VILLAGE_CONTACT.whatsappDisplay}
              </button>
              <p className="text-[12.5px] text-[#B8CEB8] mt-0.5">
                {VILLAGE_CONTACT.hours}
              </p>
            </div>
          </div>

          {/* Column 3: Location & Google Maps */}
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#2E6234] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-[#D8E8D8]" />
            </div>
            <div>
              <p className="text-[12.5px] font-medium text-[#C3D7C3]">
                Lokasi Kami
              </p>
              <p className="text-[14.5px] font-bold text-white mt-0.5">
                {VILLAGE_CONTACT.location}
              </p>
              <button
                type="button"
                onClick={onOpenMap}
                className="mt-2.5 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#FAF8F2] hover:bg-white text-[#1E3B20] text-[12.5px] font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <MapPin className="w-3.5 h-3.5 text-[#3DA34D] shrink-0" />
                <span>Lihat di Google Maps</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Strip */}
      <div className="bg-[#17381B] border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 text-center text-[12px] text-[#B5CCB5]">
          © 2025 Belanja UMKM Tugu Selatan • Dibuat untuk warga, oleh warga.
        </div>
      </div>
    </footer>
  );
}
