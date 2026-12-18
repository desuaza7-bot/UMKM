import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Store,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatRupiah, Product } from '../data/products';
import {
  createOrderDoc,
  DEFAULT_DRIVER_ONGKIR,
  subscribeDeliveryFeeSetting,
} from '../services/firestoreService';
import { ProductArtwork } from './ProductArtwork';

interface OrderModalProps {
  product: Product | null;
  onClose: () => void;
  onOpenDashboard?: () => void;
}

export function OrderModal({ product, onClose, onOpenDashboard }: OrderModalProps) {
  const { user, userProfile, signInWithGoogle } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [savedOrderCode, setSavedOrderCode] = useState<string | null>(null);
  const [deliveryFee, setDeliveryFee] = useState(DEFAULT_DRIVER_ONGKIR);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  useEffect(() => {
    return subscribeDeliveryFeeSetting(setDeliveryFee);
  }, []);

  useEffect(() => {
    setQuantity(1);
    setNote('');
    setCopied(false);
    setSavedOrderCode(null);
    setAttemptedSubmit(false);
    if (userProfile) {
      setBuyerName(userProfile.displayName || '');
      setBuyerPhone(userProfile.phone || '');
    }
  }, [product?.id, userProfile]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const hasValidName = buyerName.trim().length >= 2;
  const hasValidPhone = buyerPhone.replace(/\D/g, '').length >= 8;
  const hasValidAddress = deliveryAddress.trim().length >= 3;
  const canOrder = hasValidName && hasValidPhone && hasValidAddress;

  const missingFields: string[] = [];
  if (!hasValidName) missingFields.push('Nama Pembeli');
  if (!hasValidPhone) missingFields.push('No. WhatsApp (min. 8 angka)');
  if (!hasValidAddress) missingFields.push('Alamat Pengantaran');

  const subtotal = product.price * quantity;
  const messageLines = [
    `Halo ${product.makerName}, saya tertarik memesan produk UMKM Tugu Selatan:`,
    `• Produk: ${product.name}`,
    `• Jumlah: ${quantity} (${formatRupiah(subtotal)})`,
    `• Nama Pemesan: ${buyerName.trim()}`,
    `• No. WhatsApp: ${buyerPhone.trim()}`,
    `• Alamat Pengantaran: ${deliveryAddress.trim()}`,
    note.trim() ? `• Catatan: ${note.trim()}` : null,
    `Mohon info ketersediaan dan metode pengirimannya. Terima kasih!`,
  ].filter(Boolean);

  const fullMessage = messageLines.join('\n');
  const waHref = `https://wa.me/${product.whatsappNumber}?text=${encodeURIComponent(fullMessage)}`;

  const handleCopy = async () => {
    if (!canOrder) {
      setAttemptedSubmit(true);
      return;
    }
    try {
      await navigator.clipboard.writeText(fullMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveToSystem = async () => {
    if (!canOrder) {
      setAttemptedSubmit(true);
      return;
    }
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!product.isFromFirestore || !product.merchantId) {
      return;
    }
    setSubmittingOrder(true);
    try {
      const code = await createOrderDoc({
        customerId: user.uid,
        customerName: buyerName.trim(),
        customerPhone: buyerPhone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        productId: product.id,
        productName: product.name,
        quantity,
        unitPrice: product.price,
        deliveryFee,
        merchantId: product.merchantId,
        merchantName: product.makerName,
        paymentMethod: 'COD',
        notes: note,
        pickupCoords: product.makerCoords || '',
        status: 'menunggu',
      });
      setSavedOrderCode(code);
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
    >
      <div
        className="bg-[#FAF8F2] border border-[#E5E0D0] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#EAE5D7]">
          <div>
            <span className="text-[12px] font-semibold text-[#3DA34D]">
              Pesan Langsung dari Pembuatnya
            </span>
            <h2 id="order-modal-title" className="text-[17px] font-bold text-[#1E3B20]">
              Detail &amp; Pesan Produk
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela pemesanan"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5C695B] hover:bg-[#F3F0E4] hover:text-[#1E3B20] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Product Summary */}
          <div className="flex gap-4 bg-white p-3.5 rounded-xl border border-[#E5E0D0]">
            {product.image === 'custom:es-coklat' || product.image === 'custom:kue-pengantin' ? (
              <div className="w-24 h-24 rounded-lg overflow-hidden shrink-0">
                <ProductArtwork
                  variant={product.image === 'custom:es-coklat' ? 'es-coklat' : 'kue-pengantin'}
                />
              </div>
            ) : (
              <img
                src={product.image}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-24 h-24 rounded-lg object-cover shrink-0 bg-[#ECE7D8]"
              />
            )}
            <div className="min-w-0 flex-1">
              <h3 className="text-[15px] font-bold text-[#1E3B20] leading-snug">
                {product.name}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#5F6C5E]">
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-[#E5A93B] text-[#E5A93B]" />
                  <strong className="text-[#1E3B20] tabular-nums">{product.rating.toFixed(1)}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>Terjual {product.soldCount}</span>
              </div>
              <p className="mt-1.5 text-[16px] font-extrabold text-[#234B26] tabular-nums">
                {formatRupiah(product.price)}
              </p>
            </div>
          </div>

          {/* Maker Info */}
          <div className="bg-white p-3.5 rounded-xl border border-[#E5E0D0] text-[13px] space-y-1.5">
            <p className="text-[#4E5B4D] leading-relaxed">{product.description}</p>
            <div className="pt-2 border-t border-[#F0ECE0] flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#5C695B]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#234B26]">
                <Store className="w-3.5 h-3.5 text-[#3DA34D]" />
                {product.makerName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#7A8779]" />
                {product.makerLocation}
              </span>
              {product.makerCoords && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(product.makerCoords)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[#234B26] underline"
                >
                  <span>Lokasi Toko ({product.makerCoords})</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* Quantity & Buyer Inputs */}
          <div className="bg-white p-4 rounded-xl border border-[#E5E0D0] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13.5px] font-semibold text-[#1E3B20]">
                Jumlah ({product.unit})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="w-9 h-9 rounded-lg border border-[#DCE0D5] flex items-center justify-center text-[#1E3B20] hover:bg-[#F3F0E4] transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-9 text-center text-[15px] font-bold text-[#1E3B20] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Tambah jumlah"
                  className="w-9 h-9 rounded-lg border border-[#DCE0D5] flex items-center justify-center text-[#1E3B20] hover:bg-[#F3F0E4] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="buyer-name" className="block text-[12.5px] font-semibold text-[#3C4B3B] mb-1">
                  Nama Kamu <span className="text-red-600">*</span>
                </label>
                <input
                  id="buyer-name"
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Misal: Budi Santoso"
                  aria-invalid={attemptedSubmit && !hasValidName}
                  className={`w-full px-3 py-2 rounded-lg border text-[13.5px] text-[#1E331F] placeholder:text-[#96A095] focus:outline-none focus:ring-2 ${
                    attemptedSubmit && !hasValidName
                      ? 'border-red-400 bg-red-50/40 focus:ring-red-500'
                      : 'border-[#DFD9C7] focus:ring-[#234B26]'
                  }`}
                />
                {attemptedSubmit && !hasValidName && (
                  <p className="mt-1 text-[11.5px] font-medium text-red-700">
                    Nama wajib diisi (min. 2 huruf).
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="buyer-phone" className="block text-[12.5px] font-semibold text-[#3C4B3B] mb-1">
                  No. WhatsApp <span className="text-red-600">*</span>
                </label>
                <input
                  id="buyer-phone"
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="08xx-xxxx-xxxx"
                  aria-invalid={attemptedSubmit && !hasValidPhone}
                  className={`w-full px-3 py-2 rounded-lg border text-[13.5px] text-[#1E331F] placeholder:text-[#96A095] focus:outline-none focus:ring-2 ${
                    attemptedSubmit && !hasValidPhone
                      ? 'border-red-400 bg-red-50/40 focus:ring-red-500'
                      : 'border-[#DFD9C7] focus:ring-[#234B26]'
                  }`}
                />
                {attemptedSubmit && !hasValidPhone && (
                  <p className="mt-1 text-[11.5px] font-medium text-red-700">
                    No. WhatsApp wajib diisi (min. 8 angka).
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="buyer-address" className="block text-[12.5px] font-semibold text-[#3C4B3B] mb-1">
                Alamat Pengantaran <span className="text-red-600">*</span>
              </label>
              <input
                id="buyer-address"
                type="text"
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Kp. Tugu RT 02/04, Tugu Selatan"
                aria-invalid={attemptedSubmit && !hasValidAddress}
                className={`w-full px-3 py-2 rounded-lg border text-[13.5px] text-[#1E331F] placeholder:text-[#96A095] focus:outline-none focus:ring-2 ${
                  attemptedSubmit && !hasValidAddress
                    ? 'border-red-400 bg-red-50/40 focus:ring-red-500'
                    : 'border-[#DFD9C7] focus:ring-[#234B26]'
                }`}
              />
              {attemptedSubmit && !hasValidAddress && (
                <p className="mt-1 text-[11.5px] font-medium text-red-700">
                  Alamat pengantaran wajib diisi.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="buyer-note" className="block text-[12.5px] font-semibold text-[#3C4B3B] mb-1">
                Catatan (Opsional)
              </label>
              <input
                id="buyer-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misal: Antar sore atau ambil di tempat"
                className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] text-[13.5px] text-[#1E331F] placeholder:text-[#96A095] focus:outline-none focus:ring-2 focus:ring-[#234B26]"
              />
            </div>

            <div className="pt-2 border-t border-[#F0ECE0] space-y-1.5">
              <div className="flex items-center justify-between text-[13px] text-[#5C695B]">
                <span>Subtotal Produk</span>
                <span className="font-semibold text-[#1E3B20] tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              {product.isFromFirestore && (
                <div className="flex items-center justify-between text-[13px] text-[#5C695B]">
                  <span>Ongkir Driver</span>
                  <span className="font-semibold text-[#1E3B20] tabular-nums">
                    {formatRupiah(deliveryFee)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1 border-t border-[#F5F2E8]">
                <span className="text-[13px] font-medium text-[#5C695B]">
                  {product.isFromFirestore ? 'Estimasi Total' : 'Estimasi Subtotal'}
                </span>
                <span className="text-[18px] font-extrabold text-[#1E3B20] tabular-nums">
                  {formatRupiah(product.isFromFirestore ? subtotal + deliveryFee : subtotal)}
                </span>
              </div>
            </div>
          </div>

          {savedOrderCode && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-[13px] text-emerald-900 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 text-[#3DA34D] shrink-0" />
                <span>Pesanan {savedOrderCode} berhasil masuk ke Dashboard Pedagang &amp; Driver!</span>
              </div>
              {onOpenDashboard && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDashboard();
                  }}
                  className="text-[12.5px] font-semibold underline text-[#234B26] cursor-pointer"
                >
                  Pantau status pesanan di Dashboard &rarr;
                </button>
              )}
            </div>
          )}

          {/* Required Fields Reminder / Validation Warning */}
          {!canOrder && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-[12.5px] border ${
                attemptedSubmit
                  ? 'bg-red-50 border-red-200 text-red-800 font-semibold'
                  : 'bg-amber-50 border-amber-200 text-amber-900 font-medium'
              }`}
            >
              {attemptedSubmit
                ? `Belum bisa memesan. Harap lengkapi: ${missingFields.join(', ')}.`
                : 'Wajib isi Nama, No. WhatsApp, dan Alamat Pengantaran sebelum memesan.'}
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2.5">
            {product.isFromFirestore && !savedOrderCode && (
              <button
                type="button"
                onClick={handleSaveToSystem}
                disabled={submittingOrder}
                aria-disabled={!canOrder}
                className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-[13.5px] font-semibold transition-colors ${
                  !canOrder
                    ? 'bg-[#7A917B] cursor-not-allowed'
                    : 'bg-[#234B26] hover:bg-[#19381C] cursor-pointer'
                } disabled:opacity-50`}
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>
                  {submittingOrder
                    ? 'Menyimpan pesanan...'
                    : user
                      ? 'Buat Pesanan & Lacak Pengiriman (COD)'
                      : 'Masuk Google untuk Pesan & Lacak'}
                </span>
              </button>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                aria-disabled={!canOrder}
                className={`sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#D8D3C2] text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
                  !canOrder
                    ? 'text-[#8C978B] cursor-not-allowed opacity-70'
                    : 'hover:bg-[#F3F0E4] text-[#234B26] cursor-pointer'
                }`}
              >
                {copied ? <Check className="w-4 h-4 text-[#3DA34D]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Pesan Disalin' : 'Salin Pesan'}</span>
              </button>

              {canOrder ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#3DA34D] hover:bg-[#31893F] text-white text-[14px] font-semibold transition-colors shadow-xs whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Kirim Pesanan via WA</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setAttemptedSubmit(true)}
                  aria-disabled="true"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#8BBF93] text-white text-[14px] font-semibold cursor-not-allowed whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Kirim Pesanan via WA</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
