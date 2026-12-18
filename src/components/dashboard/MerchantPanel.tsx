import {
  Camera,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  Package,
  PackageCheck,
  Pencil,
  Plus,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { formatRupiah, ProductCategory } from '../../data/products';
import {
  calculateMerchantAdminSplit,
  createProductDoc,
  deleteProductDoc,
  FirestoreOrder,
  FirestoreProduct,
  subscribeAdminOrders,
  subscribeAllProductsForAdmin,
  subscribeMerchantOrders,
  subscribeMerchantProducts,
  syncMerchantShopToProducts,
  updateOrderByAdmin,
  updateOrderByMerchant,
  updateProductDoc,
} from '../../services/firestoreService';
import { compressImageFileToDataUrl } from '../../utils/imageUpload';
import { ProductArtwork } from '../ProductArtwork';
import { OrderStatusBadge } from './StatusBadge';

export const PRODUCT_IMAGE_PRESETS: Array<{ label: string; url: string }> = [
  { label: 'Makanan & Keripik', url: '/src/assets/images/prod_keripik_singkong_1797403355631.jpg' },
  { label: 'Moci Buah & Kacang', url: '/src/assets/images/prod_moci_buah_1797406141158.jpg' },
  { label: 'Ayam Geprek & Penyet', url: '/src/assets/images/prod_ayam_geprek_1797406142487.jpg' },
  { label: 'Pisang Ijo', url: '/src/assets/images/prod_pisang_ijo_1797406142805.jpg' },
  { label: 'Soto Puncak & Bubur', url: '/src/assets/images/prod_soto_bubur_1797406143049.jpg' },
  { label: 'Aneka Keripik & Snack', url: '/src/assets/images/prod_keripik_snack_1797406143796.jpg' },
  { label: 'Kopi Arabika', url: '/src/assets/images/prod_kopi_arabika_1797403355359.jpg' },
  { label: 'Kopi Tubruk', url: '/src/assets/images/prod_kopi_tubruk_1797403358637.jpg' },
  { label: 'Madu Hutan & Lebah', url: '/src/assets/images/prod_madu_hutan_1797403357674.jpg' },
  { label: 'Kerajinan Anyaman', url: '/src/assets/images/prod_tas_anyaman_1797403357168.jpg' },
  { label: 'Buket & Bunga Plastik', url: '/src/assets/images/prod_bunga_buket_1797406142787.jpg' },
  { label: 'Es Coklat CKLTNESIA', url: 'custom:es-coklat' },
  { label: 'Kue Pengantin & Kue Basah', url: 'custom:kue-pengantin' },
];

function ProductThumb({ imageUrl, name, sizeClass = 'w-11 h-11' }: { imageUrl: string; name: string; sizeClass?: string }) {
  if (imageUrl === 'custom:es-coklat' || imageUrl === 'custom:kue-pengantin') {
    return (
      <div className={`${sizeClass} rounded-lg overflow-hidden shrink-0 border border-[#E5E0D0]`}>
        <ProductArtwork variant={imageUrl === 'custom:es-coklat' ? 'es-coklat' : 'kue-pengantin'} />
      </div>
    );
  }
  return (
    <img
      src={imageUrl || '/src/assets/images/prod_keripik_singkong_1797403355631.jpg'}
      alt={name}
      referrerPolicy="no-referrer"
      className={`${sizeClass} rounded-lg object-cover shrink-0 bg-[#EFEBE0] border border-[#E5E0D0]`}
    />
  );
}

function ProductPhotoPicker({
  value,
  onChange,
  productName,
}: {
  value: string;
  onChange: (nextUrl: string) => void;
  productName: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const isDataUrl = value.startsWith('data:image/');

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessing(true);
    setUploadError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      onChange(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3 p-3 rounded-xl bg-[#FAF8F2] border border-[#E5E0D0]">
        <ProductThumb
          imageUrl={value}
          name={productName || 'Foto Produk'}
          sizeClass="w-20 h-20"
        />
        <div className="flex-1 min-w-0 space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={processing}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{processing ? 'Memproses foto...' : 'Upload Foto dari HP / Komputer'}</span>
          </button>

          {isDataUrl ? (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11.5px] text-emerald-900">
              <span className="font-semibold truncate">Foto perangkat siap disimpan</span>
              <button
                type="button"
                onClick={() => onChange('/src/assets/images/prod_keripik_singkong_1797403355631.jpg')}
                className="text-emerald-800 underline font-semibold shrink-0 cursor-pointer"
              >
                Reset
              </button>
            </div>
          ) : (
            <input
              type="text"
              maxLength={50000}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Atau tempel link URL foto (https://...)"
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#DFD9C7] bg-white text-[12px]"
            />
          )}
        </div>
      </div>

      {uploadError && (
        <p className="text-[12px] font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
          {uploadError}
        </p>
      )}

      <div>
        <p className="text-[11.5px] font-semibold text-[#5C695B] mb-1.5">
          Atau pilih cepat dari Galeri Foto Desa:
        </p>
        <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
          {PRODUCT_IMAGE_PRESETS.map((preset) => {
            const active = value === preset.url;
            return (
              <button
                key={preset.url}
                type="button"
                title={preset.label}
                onClick={() => {
                  setUploadError(null);
                  onChange(preset.url);
                }}
                className={`relative rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                  active
                    ? 'border-[#3DA34D] ring-2 ring-[#3DA34D]/30'
                    : 'border-[#E5E0D0] hover:border-[#234B26]'
                }`}
              >
                <ProductThumb imageUrl={preset.url} name={preset.label} sizeClass="w-full h-11" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export type MerchantTab = 'pesanan' | 'produk' | 'toko';

interface MerchantPanelProps {
  activeTab?: MerchantTab;
  onTabChange?: (tab: MerchantTab) => void;
}

export function MerchantPanel({ activeTab, onTabChange }: MerchantPanelProps = {}) {
  const { user, userProfile, isAdmin, updateShopProfile } = useAuth();
  const [internalTab, setInternalTab] = useState<MerchantTab>('pesanan');
  const tab = activeTab ?? internalTab;
  const setTab = (next: MerchantTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [orders, setOrders] = useState<FirestoreOrder[]>([]);
  const [products, setProducts] = useState<FirestoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Store Profile (Nama Toko, Alamat Toko, Titik Koordinat)
  const [shopNameInput, setShopNameInput] = useState('');
  const [shopAddressInput, setShopAddressInput] = useState('');
  const [shopCoordsInput, setShopCoordsInput] = useState('');
  const [shopPhoneInput, setShopPhoneInput] = useState('');
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [savingShop, setSavingShop] = useState(false);
  const [shopSavedMsg, setShopSavedMsg] = useState(false);

  // Add Product State
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('makanan');
  const [price, setPrice] = useState(25000);
  const [stock, setStock] = useState(15);
  const [unit, setUnit] = useState('200gr');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/src/assets/images/prod_keripik_singkong_1797403355631.jpg');
  const [saving, setSaving] = useState(false);

  // Edit Product State
  const [editingProduct, setEditingProduct] = useState<FirestoreProduct | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<ProductCategory>('makanan');
  const [editPrice, setEditPrice] = useState(0);
  const [editStock, setEditStock] = useState(0);
  const [editUnit, setEditUnit] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Quick Edit Photo State
  const [photoTarget, setPhotoTarget] = useState<FirestoreProduct | null>(null);
  const [quickPhotoUrl, setQuickPhotoUrl] = useState('');
  const [savingQuickPhoto, setSavingQuickPhoto] = useState(false);

  useEffect(() => {
    if (!user) return;
    // Admin previewing Pedagang workspace sees all merchant orders/products; real Pedagang sees scoped docs
    const unsubOrders = isAdmin
      ? subscribeAdminOrders((list) => {
          setOrders(list);
          setLoading(false);
        })
      : subscribeMerchantOrders(user.uid, (list) => {
          setOrders(list);
          setLoading(false);
        });

    const unsubProducts = isAdmin
      ? subscribeAllProductsForAdmin(setProducts)
      : subscribeMerchantProducts(user.uid, setProducts);

    return () => {
      unsubOrders();
      unsubProducts();
    };
  }, [user, isAdmin]);

  useEffect(() => {
    if (!userProfile) return;
    setShopNameInput(userProfile.shopName || userProfile.displayName || 'UMKM Tugu Selatan');
    setShopAddressInput(userProfile.shopAddress || 'Desa Tugu Selatan, Cisarua');
    setShopCoordsInput(userProfile.shopCoords || '');
    setShopPhoneInput(userProfile.phone || '');
  }, [userProfile]);

  const waitingCount = useMemo(
    () => orders.filter((o) => o.status === 'menunggu').length,
    [orders],
  );
  const processingCount = useMemo(
    () => orders.filter((o) => o.status === 'diproses').length,
    [orders],
  );
  const readyCount = useMemo(
    () => orders.filter((o) => o.status === 'siap_antar').length,
    [orders],
  );
  const merchantEarningsSummary = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'dibatalkan')
      .reduce(
        (acc, o) => {
          const split = calculateMerchantAdminSplit(o.unitPrice * o.quantity);
          return {
            gross: acc.gross + split.grossProductAmount,
            adminFee: acc.adminFee + split.adminFee,
            net: acc.net + split.merchantNetAmount,
          };
        },
        { gross: 0, adminFee: 0, net: 0 },
      );
  }, [orders]);

  const handleStatusChange = async (
    order: FirestoreOrder,
    nextStatus: 'diproses' | 'siap_antar' | 'dibatalkan',
  ) => {
    if (isAdmin) {
      await updateOrderByAdmin(order.id, { status: nextStatus });
    } else {
      await updateOrderByMerchant(order.id, nextStatus, order.notes || '');
    }
  };

  const handleCaptureShopGps = () => {
    setGpsStatus('Mengambil titik GPS toko...');
    if (!navigator.geolocation) {
      setGpsStatus('GPS tidak didukung browser, silakan ketik manual (misal: -6.701200, 106.973800).');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const formatted = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        setShopCoordsInput(formatted);
        setGpsStatus(`Titik koordinat toko berhasil diambil (${formatted}).`);
      },
      () => {
        setGpsStatus('Izin lokasi belum aktif. Anda dapat mengetik titik koordinat secara manual.');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleSaveShopProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingShop(true);
    setShopSavedMsg(false);
    try {
      const nextName = shopNameInput.trim() || 'UMKM Tugu Selatan';
      const nextAddress = shopAddressInput.trim() || 'Desa Tugu Selatan, Cisarua';
      const nextCoords = shopCoordsInput.trim();
      await updateShopProfile({
        shopName: nextName,
        shopAddress: nextAddress,
        shopCoords: nextCoords,
        phone: shopPhoneInput.trim(),
      });
      const ownedProductIds = products
        .filter((p) => p.merchantId === user.uid)
        .map((p) => p.id);
      await syncMerchantShopToProducts(ownedProductIds, nextName, nextAddress, nextCoords);
      setShopSavedMsg(true);
      setTimeout(() => setShopSavedMsg(false), 3000);
    } finally {
      setSavingShop(false);
    }
  };

  const handleAddProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const safeDesc =
        description.trim().length >= 5
          ? description.trim()
          : 'Produk buatan tangan warga Desa Tugu Selatan.';
      await createProductDoc({
        merchantId: user.uid,
        merchantName: userProfile?.shopName || userProfile?.displayName || 'UMKM Tugu Selatan',
        merchantLocation: userProfile?.shopAddress || 'Desa Tugu Selatan, Cisarua',
        merchantCoords: userProfile?.shopCoords || '',
        name,
        category,
        price,
        stock,
        unit,
        description: safeDesc,
        imageUrl: imageUrl.trim() || '/src/assets/images/prod_keripik_singkong_1797403355631.jpg',
        isFeatured: false,
        isActive: true,
      });
      setName('');
      setDescription('');
      setShowAddModal(false);
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (prod: FirestoreProduct) => {
    setEditingProduct(prod);
    setEditName(prod.name);
    setEditCategory(prod.category);
    setEditPrice(prod.price);
    setEditStock(prod.stock);
    setEditUnit(prod.unit);
    setEditDescription(prod.description);
    setEditImageUrl(prod.imageUrl);
  };

  const handleSaveEditProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingEdit(true);
    try {
      const safeDesc =
        editDescription.trim().length >= 5
          ? editDescription.trim()
          : 'Produk pilihan UMKM Desa Tugu Selatan.';
      await updateProductDoc(
        editingProduct.id,
        {
          name: editName,
          category: editCategory,
          price: editPrice,
          stock: editStock,
          unit: editUnit.trim() || '1 pcs',
          description: safeDesc,
          imageUrl:
            editImageUrl.trim() || '/src/assets/images/prod_keripik_singkong_1797403355631.jpg',
        },
        isAdmin,
      );
      setEditingProduct(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const openPhotoModal = (prod: FirestoreProduct) => {
    setPhotoTarget(prod);
    setQuickPhotoUrl(prod.imageUrl || '/src/assets/images/prod_keripik_singkong_1797403355631.jpg');
  };

  const handleSaveQuickPhoto = async (e: FormEvent) => {
    e.preventDefault();
    if (!photoTarget) return;
    setSavingQuickPhoto(true);
    try {
      await updateProductDoc(
        photoTarget.id,
        {
          imageUrl:
            quickPhotoUrl.trim() || '/src/assets/images/prod_keripik_singkong_1797403355631.jpg',
        },
        isAdmin,
      );
      setPhotoTarget(null);
    } finally {
      setSavingQuickPhoto(false);
    }
  };

  const displayShopName = userProfile?.shopName || userProfile?.displayName || 'UMKM Tugu Selatan';
  const displayShopAddress = userProfile?.shopAddress || 'Desa Tugu Selatan, Cisarua';
  const displayShopCoords = userProfile?.shopCoords || '';

  return (
    <div className="space-y-6">
      {/* Store Summary Banner */}
      <div className="bg-white border border-[#E5E0D0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#EAF3EA] border border-[#D4E6D5] flex items-center justify-center text-[#234B26] shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-bold text-[#1E3B20] truncate">
                {displayShopName}
              </h2>
              {displayShopCoords ? (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayShopCoords)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11.5px] font-mono font-semibold text-[#234B26] bg-[#FAF8F2] border border-[#DFD9C7] px-2 py-0.5 rounded-md hover:border-[#3DA34D] tabular-nums"
                >
                  <Compass className="w-3 h-3 text-[#3DA34D]" />
                  <span>{displayShopCoords}</span>
                </a>
              ) : (
                <span className="text-[11.5px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                  Koordinat toko belum diatur
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[12.5px] text-[#5C695B] flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#7A8779] shrink-0" />
              <span className="truncate">{displayShopAddress}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTab('toko')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#234B26] text-[#234B26] hover:bg-[#EAF3EA] text-[12.5px] font-semibold whitespace-nowrap cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Edit Nama, Alamat &amp; Koordinat Toko</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Perlu Konfirmasi</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-amber-700 tabular-nums">
            {waitingCount} pesanan
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Sedang Disiapkan</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-sky-700 tabular-nums">
            {processingCount} pesanan
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Siap Diambil Driver</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-emerald-700 tabular-nums">
            {readyCount} pesanan
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Pendapatan Bersih Pedagang (95%)</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-[#1E3B20] tabular-nums">
            {formatRupiah(merchantEarningsSummary.net)}
          </p>
          <p className="mt-1 text-[11.5px] text-[#5C695B] tabular-nums">
            Kotor {formatRupiah(merchantEarningsSummary.gross)} · Potongan Admin 5% (
            {formatRupiah(merchantEarningsSummary.adminFee)})
          </p>
        </div>
      </div>

      {/* Tabs & Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D0] pb-3">
        <div className="flex items-center gap-1.5 bg-[#EFEBE0] p-1 rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('pesanan')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'pesanan'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Pesanan Masuk ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('produk')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'produk'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Produk Toko ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('toko')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'toko'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Profil &amp; Lokasi Toko</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13px] font-semibold whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Produk</span>
        </button>
      </div>

      {/* Orders Queue */}
      {tab === 'pesanan' && (
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white border border-[#E5E0D0] rounded-xl p-6 space-y-3">
              <div className="h-12 bg-[#F2EFE5] rounded animate-pulse" />
              <div className="h-12 bg-[#F2EFE5] rounded animate-pulse" />
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#E5E0D0] rounded-xl p-10 text-center">
              <Store className="w-9 h-9 text-[#7A8779] mx-auto mb-2.5" />
              <h3 className="text-[15.5px] font-bold text-[#1E3B20]">
                Belum ada pesanan masuk untuk toko ini
              </h3>
              <p className="text-[13px] text-[#5C695B] mt-1">
                Saat pembeli memesan produk kamu, pesanan akan langsung muncul di sini untuk diproses.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white border border-[#E5E0D0] rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] font-bold text-[#1E3B20] tabular-nums">
                        {ord.orderCode}
                      </span>
                      <OrderStatusBadge status={ord.status} />
                    </div>

                    <h3 className="mt-2.5 text-[15px] font-bold text-[#1E3B20]">
                      {ord.productName} ({ord.quantity} pcs)
                    </h3>
                    <p className="mt-1 text-[13px] text-[#5C695B]">
                      Pembeli: <strong className="text-[#1E3B20]">{ord.customerName}</strong> ·{' '}
                      {ord.paymentMethod}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#5C695B]">
                      Alamat: {ord.deliveryAddress}
                    </p>
                    {ord.notes && (
                      <p className="mt-1.5 text-[12.5px] text-[#4E5B4D] bg-[#FAF8F2] px-2.5 py-1.5 rounded-lg border border-[#ECE7D8]">
                        Catatan: {ord.notes}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#F0ECE0] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      {(() => {
                        const split = calculateMerchantAdminSplit(ord.unitPrice * ord.quantity);
                        return (
                          <>
                            <span className="text-[15px] font-extrabold text-[#1E3B20] tabular-nums block">
                              Bersih: {formatRupiah(split.merchantNetAmount)}
                            </span>
                            <span className="text-[11.5px] text-[#5C695B] tabular-nums">
                              Harga {formatRupiah(split.grossProductAmount)} − Admin 5% (
                              {formatRupiah(split.adminFee)})
                            </span>
                          </>
                        );
                      })()}
                    </div>

                    <div className="flex items-center gap-2">
                      {ord.status === 'menunggu' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ord, 'dibatalkan')}
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-[12.5px] font-semibold cursor-pointer"
                          >
                            Tolak
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ord, 'diproses')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[12.5px] font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Terima &amp; Proses</span>
                          </button>
                        </>
                      )}

                      {ord.status === 'diproses' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(ord, 'siap_antar')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#3DA34D] hover:bg-[#31893F] text-white text-[12.5px] font-semibold cursor-pointer"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>Siap Diantar Driver</span>
                        </button>
                      )}

                      {ord.status === 'siap_antar' && (
                        <span className="text-[12px] font-semibold text-emerald-700">
                          Menunggu penjemputan driver
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Merchant Products */}
      {tab === 'produk' && (
        <div className="bg-white border border-[#E5E0D0] rounded-xl overflow-hidden">
          {products.length === 0 ? (
            <div className="p-10 text-center">
              <Package className="w-9 h-9 text-[#7A8779] mx-auto mb-2.5" />
              <p className="text-[14px] font-semibold text-[#1E3B20]">
                Belum ada produk di etalase toko Anda
              </p>
              <p className="text-[12.5px] text-[#5C695B] mt-1 max-w-md mx-auto">
                Tambahkan produk milik toko Anda sendiri, atau hubungi Admin jika ingin produk dari
                katalog desa dialihkan ke akun toko Anda agar Anda bisa mengedit fotonya langsung.
              </p>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="mt-3 px-4 py-2 rounded-lg bg-[#234B26] text-white text-[13px] font-semibold cursor-pointer"
              >
                Tambah Produk Pertama
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D0] bg-[#FAF8F2] text-[12px] font-semibold text-[#5C695B]">
                    <th className="py-3 px-4">Produk</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4 text-right">Harga</th>
                    <th className="py-3 px-4 text-right">Stok</th>
                    <th className="py-3 px-4">Etalase</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE0] text-[13px]">
                  {products.map((prod) => (
                    <tr key={prod.id} className="hover:bg-[#FCFBF7]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openPhotoModal(prod)}
                            title={`Ganti foto ${prod.name}`}
                            className="relative group shrink-0 rounded-lg cursor-pointer"
                          >
                            <ProductThumb imageUrl={prod.imageUrl} name={prod.name} />
                            <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center text-white">
                              <Camera className="w-4 h-4" />
                            </span>
                          </button>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1E3B20] truncate max-w-[240px]">
                              {prod.name}
                            </p>
                            <p className="text-[11.5px] text-[#5C695B]">{prod.unit}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 capitalize text-[#5C695B]">{prod.category}</td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        <div className="font-bold text-[#1E3B20]">{formatRupiah(prod.price)}</div>
                        <div className="text-[11px] text-[#5C695B]">
                          Bersih: {formatRupiah(calculateMerchantAdminSplit(prod.price).merchantNetAmount)} (-5%)
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        <input
                          type="number"
                          min={0}
                          value={prod.stock}
                          aria-label={`Stok ${prod.name}`}
                          onChange={(e) =>
                            updateProductDoc(
                              prod.id,
                              { stock: Number(e.target.value) || 0 },
                              isAdmin,
                            )
                          }
                          className="w-20 px-2 py-1 rounded border border-[#DFD9C7] text-right tabular-nums"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            updateProductDoc(
                              prod.id,
                              { isActive: !prod.isActive },
                              isAdmin,
                            )
                          }
                          className={`px-2.5 py-1 rounded-md text-[12px] font-semibold border cursor-pointer ${
                            prod.isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                          }`}
                        >
                          {prod.isActive ? 'Tampil' : 'Disembunyikan'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openPhotoModal(prod)}
                            aria-label={`Edit foto ${prod.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D4E6D5] bg-[#F7FBF7] text-[#234B26] hover:bg-[#EAF3EA] text-[12px] font-semibold cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5 text-[#3DA34D]" />
                            <span>Foto</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(prod)}
                            aria-label={`Edit ${prod.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFD9C7] text-[#234B26] hover:bg-[#EAF3EA] text-[12px] font-semibold cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProductDoc(prod.id)}
                            aria-label={`Hapus ${prod.name}`}
                            className="p-1.5 rounded-lg text-[#7A8779] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PROFIL & LOKASI TOKO */}
      {tab === 'toko' && (
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-5 sm:p-6 max-w-2xl space-y-5">
          <div className="border-b border-[#F0ECE0] pb-3">
            <h3 className="text-[16px] font-bold text-[#1E3B20]">
              Edit Profil Toko, Alamat &amp; Titik Koordinat
            </h3>
            <p className="text-[12.5px] text-[#5C695B] mt-0.5">
              Perubahan akan otomatis memperbarui etalase produk milik Anda dan membantu driver
              menemukan lokasi penjemputan barang.
            </p>
          </div>

          <form onSubmit={handleSaveShopProfile} className="space-y-4 text-[13px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">
                  Nama Toko / Usaha UMKM
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={shopNameInput}
                  onChange={(e) => setShopNameInput(e.target.value)}
                  placeholder="Contoh: Dapur Moci Tugu Selatan"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-semibold text-[#1E3B20]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">
                  No. WhatsApp Toko
                </label>
                <input
                  type="text"
                  maxLength={25}
                  value={shopPhoneInput}
                  onChange={(e) => setShopPhoneInput(e.target.value)}
                  placeholder="08xx-xxxx-xxxx"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#1E3B20] mb-1">
                Alamat Lengkap Toko
              </label>
              <textarea
                rows={2}
                required
                maxLength={200}
                value={shopAddressInput}
                onChange={(e) => setShopAddressInput(e.target.value)}
                placeholder="Kp. Tugu RT 02/04, Desa Tugu Selatan, Kec. Cisarua, Kab. Bogor"
                className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] resize-none"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label className="font-semibold text-[#1E3B20]">
                  Titik Koordinat Toko (Latitude, Longitude)
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCaptureShopGps}
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-[#3DA34D] hover:underline cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Ambil GPS Lokasi Toko</span>
                  </button>
                  {shopCoordsInput.trim() && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shopCoordsInput.trim())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#234B26] underline"
                    >
                      <span>Buka Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
              <input
                type="text"
                maxLength={60}
                value={shopCoordsInput}
                onChange={(e) => setShopCoordsInput(e.target.value)}
                placeholder="-6.701200, 106.973800"
                className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-mono text-[12.5px] tabular-nums"
              />
              {gpsStatus && (
                <p className="mt-2 text-[12px] text-[#234B26] bg-[#EAF3EA] px-3 py-1.5 rounded-lg">
                  {gpsStatus}
                </p>
              )}
            </div>

            {shopSavedMsg && (
              <div className="flex items-center gap-2 text-[13px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                <Check className="w-4 h-4 text-[#3DA34D] shrink-0" />
                <span>Nama toko, alamat toko, dan titik koordinat berhasil disimpan.</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingShop}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              <span>{savingShop ? 'Menyimpan...' : 'Simpan Profil & Lokasi Toko'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Add Product Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="bg-white border border-[#E5E0D0] rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0ECE0] pb-3">
              <h3 className="text-[16px] font-bold text-[#1E3B20]">Tambah Produk Baru</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-[#5C695B] hover:bg-[#FAF8F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="space-y-3 text-[13px]">
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Nama Produk</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Rangginang Ketan Gurih"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  >
                    <option value="kopi">Kopi</option>
                    <option value="makanan">Makanan</option>
                    <option value="kerajinan">Kerajinan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Kemasan</label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Harga (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Stok Awal</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={stock}
                    onChange={(e) => setStock(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums"
                  />
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF8F2] border border-[#E5E0D0] px-3 py-2 text-[12px] text-[#4E5B4D] flex items-center justify-between gap-2 tabular-nums">
                <span>
                  Potongan Pengurus 5%:{' '}
                  <strong className="text-amber-800">
                    -{formatRupiah(calculateMerchantAdminSplit(price).adminFee)}
                  </strong>
                </span>
                <span>
                  Terima Pedagang:{' '}
                  <strong className="text-[#1E3B20]">
                    {formatRupiah(calculateMerchantAdminSplit(price).merchantNetAmount)}
                  </strong>
                </span>
              </div>
              <div className="space-y-2">
                <label className="block font-semibold text-[#1E3B20]">Foto Produk</label>
                <ProductPhotoPicker
                  value={imageUrl}
                  onChange={setImageUrl}
                  productName={name}
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  maxLength={400}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ceritakan bahan dan rasa produk Anda..."
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal (Nama Produk, Harga, & Foto Produk) */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setEditingProduct(null)}
        >
          <div
            className="bg-white border border-[#E5E0D0] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0ECE0] pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[#1E3B20]">Edit Produk</h3>
                <p className="text-[12px] text-[#5C695B]">
                  Ubah nama produk, harga, foto, stok, dan detail etalase.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-lg text-[#5C695B] hover:bg-[#FAF8F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditProduct} className="space-y-3.5 text-[13px]">
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Nama Produk</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-semibold text-[#1E3B20]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Harga (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-bold text-[#1E3B20] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Stok</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editStock}
                    onChange={(e) => setEditStock(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums"
                  />
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF8F2] border border-[#E5E0D0] px-3 py-2 text-[12px] text-[#4E5B4D] flex items-center justify-between gap-2 tabular-nums">
                <span>
                  Potongan Pengurus 5%:{' '}
                  <strong className="text-amber-800">
                    -{formatRupiah(calculateMerchantAdminSplit(editPrice).adminFee)}
                  </strong>
                </span>
                <span>
                  Terima Pedagang:{' '}
                  <strong className="text-[#1E3B20]">
                    {formatRupiah(calculateMerchantAdminSplit(editPrice).merchantNetAmount)}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Kategori</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  >
                    <option value="kopi">Kopi</option>
                    <option value="makanan">Makanan</option>
                    <option value="kerajinan">Kerajinan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Kemasan / Satuan</label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  />
                </div>
              </div>

              {/* Foto Produk: Upload HP/Komputer + Pilihan Galeri + Input URL */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 font-semibold text-[#1E3B20]">
                  <ImageIcon className="w-4 h-4 text-[#3DA34D]" />
                  <span>Foto Produk</span>
                </label>
                <ProductPhotoPicker
                  value={editImageUrl}
                  onChange={setEditImageUrl}
                  productName={editName}
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Deskripsi Produk</label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  maxLength={400}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#DFD9C7] text-[#5C695B] hover:bg-[#FAF8F2] font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex-1 py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {savingEdit ? 'Menyimpan Perubahan...' : 'Simpan Perubahan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Edit Photo Modal */}
      {photoTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setPhotoTarget(null)}
        >
          <div
            className="bg-white border border-[#E5E0D0] rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0ECE0] pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[#1E3B20]">Edit Foto Produk</h3>
                <p className="text-[12px] text-[#5C695B] truncate max-w-[290px]">
                  {photoTarget.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoTarget(null)}
                className="p-1.5 rounded-lg text-[#5C695B] hover:bg-[#FAF8F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickPhoto} className="space-y-4 text-[13px]">
              <ProductPhotoPicker
                value={quickPhotoUrl}
                onChange={setQuickPhotoUrl}
                productName={photoTarget.name}
              />

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPhotoTarget(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#DFD9C7] text-[#5C695B] hover:bg-[#FAF8F2] font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingQuickPhoto}
                  className="flex-1 py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {savingQuickPhoto ? 'Menyimpan Foto...' : 'Simpan Foto Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
