import {
  Bike,
  Check,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useAuth, UserProfile, UserRole } from '../../context/AuthContext';
import { formatRupiah, ProductCategory } from '../../data/products';
import {
  calculateMerchantAdminSplit,
  createLocalDriverDoc,
  createOrderDoc,
  createProductDoc,
  DEFAULT_DRIVER_ONGKIR,
  deleteAllCatalogProducts,
  deleteLocalDriverDoc,
  deleteOrderDoc,
  deleteProductDoc,
  FirestoreOrder,
  FirestoreProduct,
  LocalDriver,
  ORDER_STATUS_LABELS,
  OrderStatus,
  PaymentMethod,
  saveDeliveryFeeSetting,
  subscribeAdminOrders,
  subscribeAllProductsForAdmin,
  subscribeAllUsers,
  subscribeDeliveryFeeSetting,
  subscribeLocalDrivers,
  updateLocalDriverDoc,
  updateOrderByAdmin,
  updateProductDoc,
  updateUserByAdmin,
} from '../../services/firestoreService';
import { PRODUCT_IMAGE_PRESETS } from './MerchantPanel';
import { OrderStatusBadge } from './StatusBadge';

type AdminTab = 'pesanan' | 'produk' | 'driver' | 'pengguna';

export function AdminPanel() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('pesanan');
  const [orders, setOrders] = useState<FirestoreOrder[]>([]);
  const [products, setProducts] = useState<FirestoreProduct[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [localDrivers, setLocalDrivers] = useState<LocalDriver[]>([]);
  const [loading, setLoading] = useState(true);

  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | OrderStatus>('semua');
  const [confirmClearCatalog, setConfirmClearCatalog] = useState(false);
  const [clearingCatalog, setClearingCatalog] = useState(false);

  // Modal states
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showLocalDriverModal, setShowLocalDriverModal] = useState(false);
  const [editingLocalDriver, setEditingLocalDriver] = useState<LocalDriver | null>(null);
  const [drvName, setDrvName] = useState('');
  const [drvPhone, setDrvPhone] = useState('');
  const [drvPlate, setDrvPlate] = useState('');
  const [drvStandby, setDrvStandby] = useState('');
  const [savingDriver, setSavingDriver] = useState(false);

  // Delivery fee (Ongkir Driver) controls
  const [defaultOngkir, setDefaultOngkir] = useState(DEFAULT_DRIVER_ONGKIR);
  const [ongkirDraft, setOngkirDraft] = useState(DEFAULT_DRIVER_ONGKIR);
  const [savingOngkir, setSavingOngkir] = useState(false);
  const [ongkirSavedToast, setOngkirSavedToast] = useState(false);
  const [orderFeeDrafts, setOrderFeeDrafts] = useState<Record<string, number>>({});
  const [savingOrderFeeId, setSavingOrderFeeId] = useState<string | null>(null);

  // Manual Order Form
  const [ordProductId, setOrdProductId] = useState('');
  const [ordCustomerName, setOrdCustomerName] = useState('');
  const [ordCustomerPhone, setOrdCustomerPhone] = useState('');
  const [ordAddress, setOrdAddress] = useState('');
  const [ordQty, setOrdQty] = useState(1);
  const [ordDeliveryFee, setOrdDeliveryFee] = useState(DEFAULT_DRIVER_ONGKIR);
  const [ordPayment, setOrdPayment] = useState<PaymentMethod>('COD');
  const [ordNotes, setOrdNotes] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  // Product Form
  const [prodMerchantId, setProdMerchantId] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('kopi');
  const [prodPrice, setProdPrice] = useState(35000);
  const [prodStock, setProdStock] = useState(20);
  const [prodUnit, setProdUnit] = useState('250gr');
  const [prodMerchantName, setProdMerchantName] = useState('UMKM Tugu Selatan');
  const [prodLocation, setProdLocation] = useState('Desa Tugu Selatan');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImage, setProdImage] = useState('/src/assets/images/prod_kopi_arabika_1797403355359.jpg');
  const [savingProduct, setSavingProduct] = useState(false);

  useEffect(() => {
    const unsubOrders = subscribeAdminOrders((list) => {
      setOrders(list);
      setLoading(false);
    });
    const unsubProducts = subscribeAllProductsForAdmin((list) => {
      setProducts(list);
      if (list.length > 0 && !ordProductId) {
        setOrdProductId(list[0].id);
      }
    });
    const unsubUsers = subscribeAllUsers((list) => {
      setUsers(list);
    });
    const unsubOngkir = subscribeDeliveryFeeSetting((fee) => {
      setDefaultOngkir(fee);
      setOngkirDraft(fee);
      setOrdDeliveryFee(fee);
    });
    const unsubLocalDrivers = subscribeLocalDrivers(setLocalDrivers);

    return () => {
      unsubOrders();
      unsubProducts();
      unsubUsers();
      unsubOngkir();
      unsubLocalDrivers();
    };
  }, []);

  const drivers = useMemo(
    () => users.filter((u) => u.role === 'driver' && u.isActive),
    [users],
  );

  const merchants = useMemo(
    () => users.filter((u) => (u.role === 'pedagang' || u.role === 'admin') && u.isActive),
    [users],
  );

  const assignableDrivers = useMemo(() => {
    const list: Array<{ id: string; label: string; name: string }> = [];
    for (const ld of localDrivers) {
      if (!ld.isActive) continue;
      list.push({
        id: ld.id,
        name: `${ld.name} (${ld.plateNumber})`.slice(0, 80),
        label: `${ld.name} — ${ld.plateNumber} · ${ld.standbyAddress}`,
      });
    }
    for (const u of drivers) {
      list.push({
        id: u.uid,
        name: u.displayName.slice(0, 80),
        label: `${u.displayName}${u.vehicleInfo ? ` (${u.vehicleInfo})` : ''} — Akun Google`,
      });
    }
    return list;
  }, [localDrivers, drivers]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'semua' || o.status === statusFilter;
      const matchSearch =
        q === '' ||
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q) ||
        o.merchantName.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, orderSearch, statusFilter]);

  const revenueBreakdown = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'dibatalkan')
      .reduce(
        (acc, o) => {
          const split = calculateMerchantAdminSplit(o.unitPrice * o.quantity);
          return {
            totalAmount: acc.totalAmount + o.totalAmount,
            productGross: acc.productGross + split.grossProductAmount,
            adminFee: acc.adminFee + split.adminFee,
            merchantNet: acc.merchantNet + split.merchantNetAmount,
          };
        },
        { totalAmount: 0, productGross: 0, adminFee: 0, merchantNet: 0 },
      );
  }, [orders]);

  const activeProductsCount = useMemo(
    () => products.filter((p) => p.isActive).length,
    [products],
  );

  const partnersCount = useMemo(
    () =>
      users.filter((u) => u.role === 'pedagang' || u.role === 'driver').length +
      localDrivers.filter((d) => d.isActive).length,
    [users, localDrivers],
  );

  const handleClearCatalog = async () => {
    if (products.length === 0) return;
    setClearingCatalog(true);
    try {
      await deleteAllCatalogProducts(products.map((p) => p.id));
      setConfirmClearCatalog(false);
    } finally {
      setClearingCatalog(false);
    }
  };

  const handleSaveDefaultOngkir = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingOngkir(true);
    try {
      await saveDeliveryFeeSetting(ongkirDraft, user.email || user.displayName || 'Admin');
      setOngkirSavedToast(true);
      setTimeout(() => setOngkirSavedToast(false), 2500);
    } finally {
      setSavingOngkir(false);
    }
  };

  const handleUpdateOrderFee = async (ord: FirestoreOrder) => {
    const draft = orderFeeDrafts[ord.id];
    const nextFee = Math.max(0, Math.round(draft ?? ord.deliveryFee));
    const nextTotal = Math.max(0, Math.round(ord.unitPrice * ord.quantity + nextFee));
    setSavingOrderFeeId(ord.id);
    try {
      await updateOrderByAdmin(ord.id, {
        deliveryFee: nextFee,
        totalAmount: nextTotal,
      });
      setOrderFeeDrafts((prev) => {
        const next = { ...prev };
        delete next[ord.id];
        return next;
      });
    } finally {
      setSavingOrderFeeId(null);
    }
  };

  const handleCreateOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const chosen = products.find((p) => p.id === ordProductId) ?? products[0];
    if (!chosen) return;

    setSavingOrder(true);
    try {
      await createOrderDoc({
        customerId: user.uid,
        customerName: ordCustomerName,
        customerPhone: ordCustomerPhone,
        deliveryAddress: ordAddress,
        productId: chosen.id,
        productName: chosen.name,
        quantity: ordQty,
        unitPrice: chosen.price,
        deliveryFee: ordDeliveryFee,
        merchantId: chosen.merchantId,
        merchantName: chosen.merchantName,
        paymentMethod: ordPayment,
        notes: ordNotes || 'Dicatat oleh Admin (WhatsApp)',
        status: 'menunggu',
      });
      setOrdCustomerName('');
      setOrdCustomerPhone('');
      setOrdAddress('');
      setOrdQty(1);
      setOrdNotes('');
      setShowOrderModal(false);
    } finally {
      setSavingOrder(false);
    }
  };

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProduct(true);
    const chosenOwner = merchants.find((m) => m.uid === prodMerchantId);
    try {
      await createProductDoc({
        merchantId: chosenOwner ? chosenOwner.uid : user.uid,
        merchantName: prodMerchantName,
        merchantLocation: prodLocation,
        merchantCoords: chosenOwner?.shopCoords || '',
        name: prodName,
        category: prodCategory,
        price: prodPrice,
        stock: prodStock,
        unit: prodUnit,
        description: prodDesc || 'Produk unggulan UMKM Desa Tugu Selatan.',
        imageUrl: prodImage,
        isFeatured: false,
        isActive: true,
      });
      setProdName('');
      setProdDesc('');
      setShowProductModal(false);
    } finally {
      setSavingProduct(false);
    }
  };

  const openCreateLocalDriver = () => {
    setEditingLocalDriver(null);
    setDrvName('');
    setDrvPhone('');
    setDrvPlate('');
    setDrvStandby('');
    setShowLocalDriverModal(true);
  };

  const openEditLocalDriver = (drv: LocalDriver) => {
    setEditingLocalDriver(drv);
    setDrvName(drv.name);
    setDrvPhone(drv.phone);
    setDrvPlate(drv.plateNumber);
    setDrvStandby(drv.standbyAddress);
    setShowLocalDriverModal(true);
  };

  const handleSaveLocalDriver = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingDriver(true);
    try {
      if (editingLocalDriver) {
        await updateLocalDriverDoc(editingLocalDriver.id, {
          name: drvName,
          phone: drvPhone,
          plateNumber: drvPlate,
          standbyAddress: drvStandby,
        });
      } else {
        await createLocalDriverDoc({
          name: drvName,
          phone: drvPhone,
          plateNumber: drvPlate,
          standbyAddress: drvStandby,
          createdBy: user.uid,
        });
      }
      setShowLocalDriverModal(false);
      setEditingLocalDriver(null);
      setDrvName('');
      setDrvPhone('');
      setDrvPlate('');
      setDrvStandby('');
    } finally {
      setSavingDriver(false);
    }
  };

  const formatWaHref = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0')) return `https://wa.me/62${digits.slice(1)}`;
    return `https://wa.me/${digits}`;
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Total Nilai Pesanan</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-[#1E3B20] tabular-nums">
            {formatRupiah(revenueBreakdown.totalAmount)}
          </p>
          <p className="mt-1 text-[11.5px] text-[#5C695B] tabular-nums">
            {orders.length} pesanan masuk tercatat
          </p>
        </div>
        <div className="border border-[#D4E6D5] rounded-xl p-4 bg-[#F7FBF7]">
          <p className="text-[12.5px] font-semibold text-[#234B26]">Hak Admin / Pengurus (5%)</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-[#234B26] tabular-nums">
            {formatRupiah(revenueBreakdown.adminFee)}
          </p>
          <p className="mt-1 text-[11.5px] text-[#5C695B] tabular-nums">
            Bersih pedagang: {formatRupiah(revenueBreakdown.merchantNet)}
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Produk Aktif di Etalase</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-[#1E3B20] tabular-nums">
            {activeProductsCount} / {products.length}
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Mitra Pedagang &amp; Driver</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-[#1E3B20] tabular-nums">
            {partnersCount} akun
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs + Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D0] pb-3">
        <div className="flex items-center gap-1.5 bg-[#EFEBE0] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('pesanan')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'pesanan'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Pesanan ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('produk')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'produk'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Katalog Produk ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('driver')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'driver'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <Bike className="w-4 h-4" />
            <span>Driver Lokal ({localDrivers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pengguna')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'pengguna'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Pengguna &amp; Peran ({users.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'pesanan' && (
            <button
              type="button"
              onClick={() => setShowOrderModal(true)}
              disabled={products.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Catat Pesanan WA</span>
            </button>
          )}
          {activeTab === 'produk' && (
            <>
              {products.length > 0 && !confirmClearCatalog && (
                <button
                  type="button"
                  onClick={() => setConfirmClearCatalog(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Kosongkan Katalog ({products.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowProductModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Produk</span>
              </button>
            </>
          )}
          {activeTab === 'driver' && (
            <button
              type="button"
              onClick={openCreateLocalDriver}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Daftarkan Driver Lokal</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: ORDERS */}
      {activeTab === 'pesanan' && (
        <div className="space-y-4">
          {/* Tarif Ongkir Driver Global Setting */}
          <form
            onSubmit={handleSaveDefaultOngkir}
            className="bg-white border border-[#E5E0D0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EAF3EA] border border-[#D4E6D5] flex items-center justify-center text-[#234B26] shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[14px] font-bold text-[#1E3B20]">
                  Atur Tarif Ongkir Driver Standar
                </h3>
                <p className="text-[12px] text-[#5C695B]">
                  Berlaku otomatis untuk pesanan baru &amp; pengantaran driver (saat ini{' '}
                  <strong className="text-[#1E3B20] tabular-nums">{formatRupiah(defaultOngkir)}</strong>).
                  Anda juga bisa mengubah ongkir per pesanan langsung di tabel bawah.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-lg border border-[#DFD9C7] bg-[#FAF8F2] overflow-hidden">
                <span className="px-2.5 text-[12.5px] font-bold text-[#5C695B]">Rp</span>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  step={500}
                  aria-label="Tarif ongkir driver standar"
                  value={ongkirDraft}
                  onChange={(e) => setOngkirDraft(Number(e.target.value) || 0)}
                  className="w-28 px-2 py-1.5 bg-white text-[13.5px] font-bold text-[#1E3B20] tabular-nums focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingOngkir}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {ongkirSavedToast ? (
                  <>
                    <Check className="w-4 h-4 text-[#A7F3D0]" />
                    <span>Tersimpan</span>
                  </>
                ) : (
                  <span>{savingOngkir ? 'Menyimpan...' : 'Simpan Ongkir Driver'}</span>
                )}
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#7D887C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Cari kode, pembeli, atau produk..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-[#DFD9C7] text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#234B26]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'semua' | OrderStatus)}
              aria-label="Filter status pesanan"
              className="px-3 py-2 rounded-lg bg-white border border-[#DFD9C7] text-[13.5px] font-medium text-[#1E3B20] focus:outline-none focus:ring-2 focus:ring-[#234B26]"
            >
              <option value="semua">Semua Status</option>
              {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="bg-white border border-[#E5E0D0] rounded-xl p-6 space-y-3">
              <div className="h-5 bg-[#F2EFE5] rounded animate-pulse w-1/3" />
              <div className="h-10 bg-[#F2EFE5] rounded animate-pulse" />
              <div className="h-10 bg-[#F2EFE5] rounded animate-pulse" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#E5E0D0] rounded-xl p-10 text-center">
              <ShoppingBag className="w-9 h-9 text-[#7A8779] mx-auto mb-2.5" />
              <h3 className="text-[15.5px] font-bold text-[#1E3B20]">
                Belum ada pesanan tercatat
              </h3>
              <p className="text-[13px] text-[#5C695B] mt-1 max-w-md mx-auto">
                {products.length === 0
                  ? 'Menunggu pedagang mengisi katalog produknya masing-masing sebelum mencatat pesanan.'
                  : 'Pesanan dari etalase atau pencatatan manual WhatsApp akan muncul di tabel ini.'}
              </p>
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowOrderModal(true)}
                  className="mt-4 px-4 py-2 rounded-lg bg-[#234B26] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Catat Pesanan Pertama
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white border border-[#E5E0D0] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E0D0] bg-[#FAF8F2] text-[12px] font-semibold text-[#5C695B]">
                      <th className="py-3 px-4 whitespace-nowrap">Kode</th>
                      <th className="py-3 px-4">Pembeli &amp; Alamat</th>
                      <th className="py-3 px-4">Produk &amp; Pedagang</th>
                      <th className="py-3 px-4 whitespace-nowrap">Ongkir Driver</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Total</th>
                      <th className="py-3 px-4 whitespace-nowrap">Driver</th>
                      <th className="py-3 px-4 whitespace-nowrap">Status</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE0] text-[13px]">
                    {filteredOrders.map((ord) => {
                      const feeDraft = orderFeeDrafts[ord.id] ?? ord.deliveryFee;
                      const feeChanged = feeDraft !== ord.deliveryFee;
                      return (
                        <tr key={ord.id} className="hover:bg-[#FCFBF7] transition-colors">
                          <td className="py-3 px-4 font-mono font-semibold text-[#1E3B20] tabular-nums whitespace-nowrap">
                            {ord.orderCode}
                          </td>
                          <td className="py-3 px-4 min-w-[180px]">
                            <div className="font-semibold text-[#1E3B20]">{ord.customerName}</div>
                            <div className="text-[12px] text-[#5C695B] truncate max-w-[220px]">
                              {ord.deliveryAddress}
                            </div>
                          </td>
                          <td className="py-3 px-4 min-w-[180px]">
                            <div className="font-medium text-[#1E3B20]">
                              {ord.productName} × {ord.quantity}
                            </div>
                            <div className="text-[12px] text-[#5C695B]">{ord.merchantName}</div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="number"
                                min={0}
                                max={1000000}
                                step={500}
                                aria-label={`Ongkir driver untuk ${ord.orderCode}`}
                                value={feeDraft}
                                onChange={(e) =>
                                  setOrderFeeDrafts((prev) => ({
                                    ...prev,
                                    [ord.id]: Math.max(0, Number(e.target.value) || 0),
                                  }))
                                }
                                className="w-24 px-2 py-1 rounded-lg border border-[#DFD9C7] bg-white text-right font-semibold text-[12.5px] text-[#1E3B20] tabular-nums"
                              />
                              {feeChanged && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateOrderFee(ord)}
                                  disabled={savingOrderFeeId === ord.id}
                                  className="px-2 py-1 rounded-md bg-[#3DA34D] hover:bg-[#31893F] text-white text-[11.5px] font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  {savingOrderFeeId === ord.id ? '...' : 'Simpan'}
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                            <div className="font-bold text-[#1E3B20]">
                              {formatRupiah(
                                feeChanged
                                  ? ord.unitPrice * ord.quantity + feeDraft
                                  : ord.totalAmount,
                              )}
                            </div>
                            {(() => {
                              const split = calculateMerchantAdminSplit(ord.unitPrice * ord.quantity);
                              return (
                                <div className="text-[11px] text-[#5C695B]">
                                  Admin 5%: {formatRupiah(split.adminFee)} · Pedagang:{' '}
                                  {formatRupiah(split.merchantNetAmount)}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <select
                              value={ord.driverId}
                              aria-label={`Pilih driver untuk ${ord.orderCode}`}
                              onChange={(e) => {
                                const drv = assignableDrivers.find((d) => d.id === e.target.value);
                                updateOrderByAdmin(ord.id, {
                                  driverId: drv?.id ?? '',
                                  driverName: drv?.name ?? '',
                                });
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-[#DFD9C7] bg-white text-[12.5px] text-[#1E3B20] max-w-[200px]"
                            >
                              <option value="">Belum ditugaskan</option>
                              {assignableDrivers.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.label}
                                </option>
                              ))}
                              {ord.driverId &&
                                !assignableDrivers.some((d) => d.id === ord.driverId) && (
                                  <option value={ord.driverId}>
                                    {ord.driverName || ord.driverId}
                                  </option>
                                )}
                            </select>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <OrderStatusBadge status={ord.status} />
                              <select
                                value={ord.status}
                                aria-label={`Ubah status ${ord.orderCode}`}
                                onChange={(e) =>
                                  updateOrderByAdmin(ord.id, {
                                    status: e.target.value as OrderStatus,
                                  })
                                }
                                className="px-2 py-1 rounded-md border border-[#DFD9C7] bg-white text-[12px] text-[#1E3B20]"
                              >
                                {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => (
                                  <option key={k} value={k}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => deleteOrderDoc(ord.id)}
                              aria-label={`Hapus pesanan ${ord.orderCode}`}
                              className="p-1.5 rounded-lg text-[#7A8779] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRODUCTS */}
      {activeTab === 'produk' && (
        <div className="space-y-4">
          {confirmClearCatalog && products.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[13.5px] font-bold text-red-900">
                  Hapus seluruh {products.length} produk dari katalog?
                </p>
                <p className="text-[12px] text-red-700 mt-0.5">
                  Semua produk akan dihapus permanen agar katalog kosong dan hanya diisi oleh
                  masing-masing pedagang.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearCatalog(false)}
                  disabled={clearingCatalog}
                  className="px-3.5 py-2 rounded-lg border border-red-200 bg-white text-[12.5px] font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleClearCatalog}
                  disabled={clearingCatalog}
                  className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {clearingCatalog ? 'Menghapus...' : `Ya, Hapus ${products.length} Produk`}
                </button>
              </div>
            </div>
          )}

          <div className="bg-white border border-[#E5E0D0] rounded-xl overflow-hidden">
          {products.length === 0 ? (
            <div className="p-10 text-center">
              <Package className="w-9 h-9 text-[#7A8779] mx-auto mb-2.5" />
              <h3 className="text-[15.5px] font-bold text-[#1E3B20]">
                Katalog produk masih kosong
              </h3>
              <p className="text-[13px] text-[#5C695B] mt-1 max-w-md mx-auto">
                Produk akan tampil di etalase secara otomatis setelah masing-masing Pedagang
                mengisi katalog produknya di Dasbor Pedagang.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D0] bg-[#FAF8F2] text-[12px] font-semibold text-[#5C695B]">
                    <th className="py-3 px-4">Produk</th>
                    <th className="py-3 px-4">Pedagang</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4 text-right">Harga</th>
                    <th className="py-3 px-4 text-right">Stok</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE0] text-[13px]">
                  {products.map((prod) => (
                    <tr key={prod.id} className="hover:bg-[#FCFBF7]">
                      <td className="py-3 px-4 font-semibold text-[#1E3B20]">
                        {prod.name}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[#1E3B20] font-medium">{prod.merchantName}</div>
                        <select
                          value={prod.merchantId}
                          aria-label={`Pemilik produk ${prod.name}`}
                          onChange={(e) => {
                            const m = merchants.find((u) => u.uid === e.target.value);
                            if (!m) return;
                            updateProductDoc(
                              prod.id,
                              {
                                merchantId: m.uid,
                                merchantName: m.shopName || m.displayName || prod.merchantName,
                                merchantLocation: m.shopAddress || prod.merchantLocation,
                                merchantCoords: m.shopCoords || '',
                              },
                              true,
                            );
                          }}
                          className="mt-1 px-2 py-1 rounded-md border border-[#DFD9C7] bg-white text-[11.5px] text-[#5C695B] max-w-[190px]"
                        >
                          {!merchants.some((m) => m.uid === prod.merchantId) && (
                            <option value={prod.merchantId}>Pemilik: {prod.merchantName}</option>
                          )}
                          {merchants.map((m) => (
                            <option key={m.uid} value={m.uid}>
                              {m.shopName || m.displayName} ({m.role})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 capitalize text-[#5C695B]">{prod.category}</td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        <div className="font-bold text-[#1E3B20]">{formatRupiah(prod.price)}</div>
                        {(() => {
                          const split = calculateMerchantAdminSplit(prod.price);
                          return (
                            <div className="text-[11px] text-[#5C695B]">
                              Admin 5%: {formatRupiah(split.adminFee)} · Pedagang:{' '}
                              {formatRupiah(split.merchantNetAmount)}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-[#1E3B20]">
                        {prod.stock}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            updateProductDoc(prod.id, { isActive: !prod.isActive }, true)
                          }
                          className={`px-2.5 py-1 rounded-md text-[12px] font-semibold border cursor-pointer ${
                            prod.isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                          }`}
                        >
                          {prod.isActive ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => deleteProductDoc(prod.id)}
                          aria-label={`Hapus ${prod.name}`}
                          className="p-1.5 rounded-lg text-[#7A8779] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          </div>
        </div>
      )}

      {/* TAB 3: DRIVER LOKAL */}
      {activeTab === 'driver' && (
        <div className="bg-white border border-[#E5E0D0] rounded-xl overflow-hidden">
          {localDrivers.length === 0 ? (
            <div className="p-10 text-center">
              <Bike className="w-9 h-9 text-[#7A8779] mx-auto mb-2.5" />
              <h3 className="text-[15.5px] font-bold text-[#1E3B20]">
                Belum ada driver lokal terdaftar
              </h3>
              <p className="text-[13px] text-[#5C695B] mt-1 max-w-md mx-auto">
                Daftarkan kurir atau ojek lokal desa (nama, nomor WA, plat nomor motor, dan alamat
                standby) agar mudah ditugaskan untuk mengantar pesanan.
              </p>
              <button
                type="button"
                onClick={openCreateLocalDriver}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13px] font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Daftarkan Driver Lokal Pertama</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D0] bg-[#FAF8F2] text-[12px] font-semibold text-[#5C695B]">
                    <th className="py-3 px-4">Nama Driver</th>
                    <th className="py-3 px-4 whitespace-nowrap">No. WhatsApp</th>
                    <th className="py-3 px-4 whitespace-nowrap">Plat Nomor Motor</th>
                    <th className="py-3 px-4">Alamat Standby</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE0] text-[13px]">
                  {localDrivers.map((drv) => (
                    <tr key={drv.id} className="hover:bg-[#FCFBF7]">
                      <td className="py-3 px-4 font-semibold text-[#1E3B20]">
                        <div className="flex items-center gap-2">
                          <Bike className="w-4 h-4 text-[#3DA34D] shrink-0" />
                          <span>{drv.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                        <a
                          href={formatWaHref(drv.phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#234B26] hover:text-[#3DA34D] font-semibold underline underline-offset-2"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#3DA34D]" />
                          <span>{drv.phone}</span>
                        </a>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-block font-mono text-[12px] font-bold text-[#1E3B20] bg-[#FAF8F2] border border-[#DFD9C7] px-2.5 py-1 rounded-md">
                          {drv.plateNumber}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#5C695B] min-w-[200px]">
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#7A8779] mt-0.5 shrink-0" />
                          <span>{drv.standbyAddress}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            updateLocalDriverDoc(drv.id, { isActive: !drv.isActive })
                          }
                          className={`px-2.5 py-1 rounded-md text-[12px] font-semibold border cursor-pointer ${
                            drv.isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                          }`}
                        >
                          {drv.isActive ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditLocalDriver(drv)}
                            aria-label={`Edit driver ${drv.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFD9C7] text-[#234B26] hover:bg-[#EAF3EA] text-[12px] font-semibold cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLocalDriverDoc(drv.id)}
                            aria-label={`Hapus driver ${drv.name}`}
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

      {/* TAB 4: USERS & ROLES */}
      {activeTab === 'pengguna' && (
        <div className="bg-white border border-[#E5E0D0] rounded-xl overflow-hidden">
          {users.length === 0 ? (
            <div className="p-10 text-center text-[13.5px] text-[#5C695B]">
              Belum ada akun pengguna terdaftar.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D0] bg-[#FAF8F2] text-[12px] font-semibold text-[#5C695B]">
                    <th className="py-3 px-4">Nama &amp; Email</th>
                    <th className="py-3 px-4">Peran (RBAC)</th>
                    <th className="py-3 px-4">Usaha / Kendaraan</th>
                    <th className="py-3 px-4">WhatsApp</th>
                    <th className="py-3 px-4">Status Akun</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE0] text-[13px]">
                  {users.map((u) => (
                    <tr key={u.uid} className="hover:bg-[#FCFBF7]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1E3B20] flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-[#3DA34D]" />
                          <span>{u.displayName}</span>
                        </div>
                        <div className="text-[12px] text-[#5C695B]">{u.email}</div>
                        {u.requestedRole && u.requestedRole !== 'none' && u.role === 'pembeli' && (
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                              Minta akses: {u.requestedRole === 'pedagang' ? 'Pedagang' : 'Driver'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateUserByAdmin(u.uid, {
                                  role: u.requestedRole as UserRole,
                                  requestedRole: 'none',
                                })
                              }
                              className="text-[11px] font-bold text-white bg-[#3DA34D] hover:bg-[#31893F] px-2 py-0.5 rounded cursor-pointer"
                            >
                              Setujui
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          aria-label={`Peran untuk ${u.displayName}`}
                          onChange={(e) =>
                            updateUserByAdmin(u.uid, {
                              role: e.target.value as UserRole,
                              requestedRole: 'none',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-[#DFD9C7] bg-white text-[12.5px] font-semibold text-[#1E3B20]"
                        >
                          <option value="admin">Admin</option>
                          <option value="pedagang">Pedagang</option>
                          <option value="driver">Driver</option>
                          <option value="pembeli">Pembeli</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-[#5C695B]">
                        {u.role === 'pedagang' ? (
                          <div>
                            <div className="font-medium text-[#1E3B20]">
                              {u.shopName || 'Belum diisi'}
                            </div>
                            {u.shopAddress && (
                              <div className="text-[11.5px] text-[#5C695B] truncate max-w-[220px]">
                                {u.shopAddress}
                              </div>
                            )}
                            {u.shopCoords && (
                              <div className="font-mono text-[11px] text-[#234B26] tabular-nums">
                                {u.shopCoords}
                              </div>
                            )}
                          </div>
                        ) : u.role === 'driver' ? (
                          u.vehicleInfo || 'Kurir Desa'
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-[#5C695B]">
                        {u.phone || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            updateUserByAdmin(u.uid, { isActive: !u.isActive })
                          }
                          className={`px-2.5 py-1 rounded-md text-[12px] font-semibold border cursor-pointer ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {u.isActive ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Catat Pesanan WA */}
      {showOrderModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowOrderModal(false)}
        >
          <div
            className="bg-white border border-[#E5E0D0] rounded-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0ECE0] pb-3">
              <h3 className="text-[16px] font-bold text-[#1E3B20]">
                Catat Pesanan Masuk (WA)
              </h3>
              <button
                type="button"
                onClick={() => setShowOrderModal(false)}
                className="p-1.5 rounded-lg text-[#5C695B] hover:bg-[#FAF8F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-3 text-[13px]">
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Produk</label>
                <select
                  value={ordProductId}
                  onChange={(e) => setOrdProductId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  required
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatRupiah(p.price)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Nama Pembeli</label>
                  <input
                    type="text"
                    required
                    value={ordCustomerName}
                    onChange={(e) => setOrdCustomerName(e.target.value)}
                    placeholder="Ibu Rina"
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">No. WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={ordCustomerPhone}
                    onChange={(e) => setOrdCustomerPhone(e.target.value)}
                    placeholder="0812..."
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Alamat Pengantaran</label>
                <input
                  type="text"
                  required
                  value={ordAddress}
                  onChange={(e) => setOrdAddress(e.target.value)}
                  placeholder="Kp. Tugu RT 03/02, Tugu Selatan"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Jumlah</label>
                  <input
                    type="number"
                    min={1}
                    value={ordQty}
                    onChange={(e) => setOrdQty(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Ongkir (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={ordDeliveryFee}
                    onChange={(e) => setOrdDeliveryFee(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Bayar</label>
                  <select
                    value={ordPayment}
                    onChange={(e) => setOrdPayment(e.target.value as PaymentMethod)}
                    className="w-full px-2 py-2 rounded-lg border border-[#DFD9C7]"
                  >
                    <option value="COD">COD</option>
                    <option value="Transfer">Transfer</option>
                    <option value="QRIS">QRIS</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Catatan</label>
                <input
                  type="text"
                  value={ordNotes}
                  onChange={(e) => setOrdNotes(e.target.value)}
                  placeholder="Antar sore hari"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>
              <button
                type="submit"
                disabled={savingOrder}
                className="w-full py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingOrder ? 'Menyimpan...' : 'Simpan Pesanan'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah Produk */}
      {showProductModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowProductModal(false)}
        >
          <div
            className="bg-white border border-[#E5E0D0] rounded-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0ECE0] pb-3">
              <h3 className="text-[16px] font-bold text-[#1E3B20]">Tambah Produk UMKM</h3>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="p-1.5 rounded-lg text-[#5C695B] hover:bg-[#FAF8F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="space-y-3 text-[13px]">
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Nama Produk</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Contoh: Dodol Ketan Tugu - 250gr"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Kategori</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  >
                    <option value="kopi">Kopi</option>
                    <option value="makanan">Makanan</option>
                    <option value="kerajinan">Kerajinan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Satuan</label>
                  <input
                    type="text"
                    required
                    value={prodUnit}
                    onChange={(e) => setProdUnit(e.target.value)}
                    placeholder="250gr"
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
                    value={prodPrice}
                    onChange={(e) => setProdPrice(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Stok</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={prodStock}
                    onChange={(e) => setProdStock(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">
                  Akun Pemilik (Pedagang)
                </label>
                <select
                  value={prodMerchantId || user?.uid || ''}
                  onChange={(e) => {
                    const id = e.target.value;
                    setProdMerchantId(id);
                    const m = merchants.find((u) => u.uid === id);
                    if (m) {
                      setProdMerchantName(m.shopName || m.displayName || 'UMKM Tugu Selatan');
                      setProdLocation(m.shopAddress || 'Desa Tugu Selatan');
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                >
                  <option value={user?.uid || ''}>Akun Admin Saat Ini</option>
                  {merchants
                    .filter((m) => m.uid !== user?.uid)
                    .map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.shopName || m.displayName} ({m.email})
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Nama Usaha</label>
                  <input
                    type="text"
                    required
                    value={prodMerchantName}
                    onChange={(e) => setProdMerchantName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Lokasi</label>
                  <input
                    type="text"
                    required
                    value={prodLocation}
                    onChange={(e) => setProdLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Foto Produk</label>
                <select
                  value={PRODUCT_IMAGE_PRESETS.some((p) => p.url === prodImage) ? prodImage : 'custom-url'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom-url') setProdImage(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] mb-2"
                >
                  {PRODUCT_IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                  <option value="custom-url">Link Foto Kustom (URL)</option>
                </select>
                <input
                  type="text"
                  maxLength={50000}
                  value={prodImage}
                  onChange={(e) => setProdImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] text-[12px]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  required
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Jelaskan keunikan produk UMKM ini..."
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingProduct}
                className="w-full py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingProduct ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Daftarkan / Edit Driver Lokal */}
      {showLocalDriverModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowLocalDriverModal(false)}
        >
          <div
            className="bg-white border border-[#E5E0D0] rounded-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0ECE0] pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[#1E3B20]">
                  {editingLocalDriver ? 'Edit Driver Lokal' : 'Daftarkan Driver Lokal'}
                </h3>
                <p className="text-[12px] text-[#5C695B]">
                  Lengkapi data identitas, kontak WhatsApp, motor, dan pangkalan standby.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLocalDriverModal(false)}
                className="p-1.5 rounded-lg text-[#5C695B] hover:bg-[#FAF8F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLocalDriver} className="space-y-3 text-[13px]">
              <div>
                <label htmlFor="drv-name" className="block font-semibold text-[#1E3B20] mb-1">
                  Nama Driver <span className="text-red-600">*</span>
                </label>
                <input
                  id="drv-name"
                  type="text"
                  required
                  minLength={1}
                  maxLength={80}
                  value={drvName}
                  onChange={(e) => setDrvName(e.target.value)}
                  placeholder="Contoh: Kang Asep"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] focus:outline-none focus:ring-2 focus:ring-[#234B26]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="drv-phone" className="block font-semibold text-[#1E3B20] mb-1">
                    No. WhatsApp <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="drv-phone"
                    type="tel"
                    required
                    minLength={6}
                    maxLength={25}
                    value={drvPhone}
                    onChange={(e) => setDrvPhone(e.target.value)}
                    placeholder="08xx-xxxx-xxxx"
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#234B26]"
                  />
                </div>
                <div>
                  <label htmlFor="drv-plate" className="block font-semibold text-[#1E3B20] mb-1">
                    Plat Nomor Motor <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="drv-plate"
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    value={drvPlate}
                    onChange={(e) => setDrvPlate(e.target.value.toUpperCase())}
                    placeholder="F 4321 XY"
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#234B26]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="drv-standby" className="block font-semibold text-[#1E3B20] mb-1">
                  Alamat Standby <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="drv-standby"
                  rows={2}
                  required
                  minLength={3}
                  maxLength={200}
                  value={drvStandby}
                  onChange={(e) => setDrvStandby(e.target.value)}
                  placeholder="Contoh: Pangkalan Ojek Pertigaan Cibeureum, Desa Tugu Selatan"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] resize-none focus:outline-none focus:ring-2 focus:ring-[#234B26]"
                />
              </div>

              <button
                type="submit"
                disabled={savingDriver}
                className="w-full py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingDriver
                  ? 'Menyimpan...'
                  : editingLocalDriver
                    ? 'Simpan Perubahan Driver'
                    : 'Daftarkan Driver Lokal'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
