import { MessageCircle, ShoppingBag, Truck } from 'lucide-react';

const STEPS = [
  {
    number: 1,
    title: 'Pilih Produk',
    description: 'Lihat katalog dan temukan produk yang kamu sukai.',
    icon: ShoppingBag,
  },
  {
    number: 2,
    title: 'Klik Pesan via WA',
    description: 'Chat langsung terhubung ke penjual UMKM.',
    icon: MessageCircle,
  },
  {
    number: 3,
    title: 'Atur Pembayaran & Pengiriman',
    description: 'Sepakati pembayaran dan pengiriman bersama penjual.',
    icon: Truck,
  },
];

export function HowToOrder() {
  return (
    <section
      id="cara-belanja"
      aria-labelledby="cara-belanja-heading"
      className="bg-[#F4F0E3]/80 border-t border-[#E6E1D1]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-center">
          {/* Intro Column */}
          <div className="lg:col-span-3">
            <h2
              id="cara-belanja-heading"
              className="text-[19px] sm:text-[21px] font-bold text-[#1E3B20] tracking-tight"
            >
              Cara Belanja
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#556354] max-w-[260px]">
              Tiga langkah mudah, langsung terhubung ke penjual via WhatsApp.
            </p>
          </div>

          {/* 3 Steps */}
          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-4">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className="relative flex items-start gap-3.5">
                  {/* Step Circle + Number Badge */}
                  <div className="relative shrink-0">
                    <div className="w-14 h-14 rounded-full bg-[#DCEAD9] border border-[#C6DBC3] flex items-center justify-center text-[#234B26]">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-[#234B26] text-white text-[11px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                      {step.number}
                    </span>
                  </div>

                  {/* Step Copy */}
                  <div className="min-w-0 pr-2">
                    <h3 className="text-[14.5px] font-bold text-[#1E3B20] leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#5C695B]">
                      {step.description}
                    </p>
                  </div>

                  {/* Subtle dashed connector arrow on desktop between steps */}
                  {index < STEPS.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="hidden lg:flex items-center self-center text-[#94A592] shrink-0 -mr-1"
                    >
                      <span className="text-xs tracking-widest font-mono">----&gt;</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
