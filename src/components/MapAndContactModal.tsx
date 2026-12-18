import { Check, Clock, ExternalLink, MapPin, MessageCircle, Store, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { VILLAGE_CONTACT } from '../data/products';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ContactModal({ isOpen, onClose }: ContactModalProps) {
  const [senderName, setSenderName] = useState('');
  const [topic, setTopic] = useState('Tanya Produk UMKM');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const waText = [
    `Halo Admin Katalog UMKM Tugu Selatan (${topic}).`,
    senderName.trim() ? `Nama: ${senderName.trim()}` : null,
    message.trim() ? `Pesan: ${message.trim()}` : 'Saya ingin bertanya mengenai produk warga Tugu Selatan.',
  ]
    .filter(Boolean)
    .join('\n');

  const waUrl = `https://wa.me/${VILLAGE_CONTACT.whatsappRaw}?text=${encodeURIComponent(waText)}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
    >
      <div
        className="bg-[#FAF8F2] border border-[#E5E0D0] rounded-2xl max-w-md w-full overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#EAE5D7]">
          <div>
            <h2 id="contact-modal-title" className="text-[17px] font-bold text-[#1E3B20]">
              Hubungi Pengurus UMKM
            </h2>
            <p className="text-[12px] text-[#667365]">
              Katalog Desa Tugu Selatan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela kontak"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5C695B] hover:bg-[#F3F0E4] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-[#E5E0D0] space-y-2 text-[13px]">
            <div className="flex items-center gap-2.5 text-[#1E3B20] font-semibold">
              <MessageCircle className="w-4 h-4 text-[#3DA34D] shrink-0" />
              <span className="tabular-nums">WhatsApp Resmi: {VILLAGE_CONTACT.whatsappDisplay}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#5C695B]">
              <Clock className="w-4 h-4 text-[#7A8779] shrink-0" />
              <span>{VILLAGE_CONTACT.hours}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#5C695B]">
              <Store className="w-4 h-4 text-[#7A8779] shrink-0" />
              <span>Terbuka untuk pendaftaran pelaku UMKM warga desa</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="bg-white p-4 rounded-xl border border-[#E5E0D0] space-y-3">
            <div>
              <label htmlFor="contact-topic" className="block text-[12.5px] font-semibold text-[#3C4B3B] mb-1">
                Keperluan
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] text-[13.5px] text-[#1E331F] bg-white focus:outline-none focus:ring-2 focus:ring-[#234B26]"
              >
                <option value="Tanya Produk UMKM">Tanya Produk UMKM</option>
                <option value="Pesanan Partai / Oleh-Oleh">Pesanan Partai / Oleh-Oleh</option>
                <option value="Daftar Produk UMKM Warga">Daftar Produk UMKM Warga</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-name" className="block text-[12.5px] font-semibold text-[#3C4B3B] mb-1">
                Nama Lengkap
              </label>
              <input
                id="contact-name"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Nama kamu"
                className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] text-[13.5px] text-[#1E331F] focus:outline-none focus:ring-2 focus:ring-[#234B26]"
              />
            </div>

            <div>
              <label htmlFor="contact-msg" className="block text-[12.5px] font-semibold text-[#3C4B3B] mb-1">
                Pesan
              </label>
              <textarea
                id="contact-msg"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tulis pertanyaan atau info produk yang ingin ditanyakan..."
                className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] text-[13.5px] text-[#1E331F] focus:outline-none focus:ring-2 focus:ring-[#234B26] resize-none"
              />
            </div>

            {submitted && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#EAF5EB] text-[#234B26] text-[12.5px] font-semibold">
                <Check className="w-4 h-4 text-[#3DA34D] shrink-0" />
                <span>Pesan siap dikirim via WhatsApp di bawah ini.</span>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl border border-[#D8D3C2] bg-[#FAF8F2] hover:bg-[#EFEBE0] text-[#234B26] text-[13px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Siapkan Pesan
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#3DA34D] hover:bg-[#31893F] text-white text-[13.5px] font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Chat via WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
              </a>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

interface MapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MapModal({ isOpen, onClose }: MapModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-modal-title"
    >
      <div
        className="bg-[#FAF8F2] border border-[#E5E0D0] rounded-2xl max-w-md w-full overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#EAE5D7]">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#3DA34D]" />
            <h2 id="map-modal-title" className="text-[17px] font-bold text-[#1E3B20]">
              Lokasi Desa Tugu Selatan
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela lokasi"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5C695B] hover:bg-[#F3F0E4] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-white rounded-xl border border-[#E5E0D0] p-4 space-y-2.5">
            <p className="text-[14.5px] font-bold text-[#1E3B20]">
              Desa Tugu Selatan, Kec. Cisarua, Kab. Bogor
            </p>
            <p className="text-[13px] leading-relaxed text-[#5C695B]">
              Kawasan dataran tinggi Puncak, Jawa Barat. Sentra kopi arabika pegunungan,
              olahan hasil bumi warga, dan kerajinan tangan desa.
            </p>
            <div className="pt-2 border-t border-[#F0ECE0] text-[12.5px] text-[#4E5B4D] tabular-nums">
              Koordinat: -6.7012° LS, 106.9738° BT
            </div>
          </div>

          <a
            href={VILLAGE_CONTACT.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white text-[14px] font-semibold transition-colors"
          >
            <MapPin className="w-4 h-4 shrink-0" />
            <span>Buka di Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
