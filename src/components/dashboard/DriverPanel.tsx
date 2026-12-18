import {
  CheckCircle2,
  Compass,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  PackageCheck,
  Plus,
  Truck,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { formatRupiah } from '../../data/products';
import {
  createOrderDoc,
  DEFAULT_DRIVER_ONGKIR,
  FirestoreOrder,
  FirestoreProduct,
  LocalDriver,
  PaymentMethod,
  subscribeActiveProducts,
  subscribeAdminOrders,
  subscribeDeliveryFeeSetting,
  subscribeDriverAssignedOrders,
  subscribeDriverAvailableOrders,
  subscribeLocalDrivers,
  updateOrderByAdmin,
  updateOrderByDriver,
} from '../../services/firestoreService';
import { OrderStatusBadge } from './StatusBadge';

export type DriverTab = 'ambil' | 'antar' | 'riwayat';

interface DriverPanelProps {
  activeTab?: DriverTab;
  onTabChange?: (tab: DriverTab) => void;
}

export function DriverPanel({ activeTab, onTabChange }: DriverPanelProps = {}) {
  const { user, userProfile, isAdmin } = useAuth();
  const [internalTab, setInternalTab] = useState<DriverTab>('ambil');
  const tab = activeTab ?? internalTab;
  const setTab = (next: DriverTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  const [availableOrders, setAvailableOrders] = useState<FirestoreOrder[]>([]);
  const [assignedOrders, setAssignedOrders] = useState<FirestoreOrder[]>([]);
  const [products, setProducts] = useState<FirestoreProduct[]>([]);
  const [localDrivers, setLocalDrivers] = useState<LocalDriver[]>([]);
  const [selectedLocalDriverId, setSelectedLocalDriverId] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal 1: Input Ambil & Antar Baru (manual local pickup)
  const [showNewJobModal, setShowNewJobModal] = useState(false);
  const [newProdId, setNewProdId] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newPickupCoords, setNewPickupCoords] = useState('');
  const [newDestCoords, setNewDestCoords] = useState('');
  const [newQty, setNewQty] = useState(1);
  const [defaultOngkir, setDefaultOngkir] = useState(DEFAULT_DRIVER_ONGKIR);
  const [newFee, setNewFee] = useState(DEFAULT_DRIVER_ONGKIR);
  const [newPayment, setNewPayment] = useState<PaymentMethod>('COD');
  const [newNotes, setNewNotes] = useState('');
  const [savingNewJob, setSavingNewJob] = useState(false);

  // Modal 2: Input Ambil Barang (existing siap_antar order -> dikirim)
  const [pickupTarget, setPickupTarget] = useState<FirestoreOrder | null>(null);
  const [pickupCoordsInput, setPickupCoordsInput] = useState('');
  const [destCoordsInput, setDestCoordsInput] = useState('');
  const [pickupNotesInput, setPickupNotesInput] = useState('');
  const [savingPickup, setSavingPickup] = useState(false);

  // Modal 3: Konfirmasi Selesai Sampai Customer (dikirim -> selesai)
  const [completeTarget, setCompleteTarget] = useState<FirestoreOrder | null>(null);
  const [recipientInput, setRecipientInput] = useState('');
  const [arrivalCoordsInput, setArrivalCoordsInput] = useState('');
  const [completeNotesInput, setCompleteNotesInput] = useState('');
  const [savingComplete, setSavingComplete] = useState(false);

  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  useEffect(() => {
    const unsubProd = subscribeActiveProducts((list) => {
      setProducts(list);
      if (list.length > 0 && !newProdId) {
        setNewProdId(list[0].id);
      }
    });
    const unsubOngkir = subscribeDeliveryFeeSetting((fee) => {
      setDefaultOngkir(fee);
      setNewFee(fee);
    });
    const unsubLocalDrivers = subscribeLocalDrivers((list) => {
      setLocalDrivers(list.filter((d) => d.isActive));
    });
    return () => {
      unsubProd();
      unsubOngkir();
      unsubLocalDrivers();
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    if (isAdmin) {
      const unsub = subscribeAdminOrders((all) => {
        setAvailableOrders(all.filter((o) => o.status === 'siap_antar'));
        setAssignedOrders(
          all.filter((o) => o.status === 'dikirim' || o.status === 'selesai'),
        );
        setLoading(false);
      });
      return unsub;
    }

    const unsubAvail = subscribeDriverAvailableOrders((list) => {
      setAvailableOrders(list.filter((o) => !o.driverId || o.driverId === user.uid));
      setLoading(false);
    });
    const unsubAssigned = subscribeDriverAssignedOrders(user.uid, (list) => {
      setAssignedOrders(list);
    });

    return () => {
      unsubAvail();
      unsubAssigned();
    };
  }, [user, isAdmin]);

  const activeDeliveries = useMemo(
    () => assignedOrders.filter((o) => o.status === 'dikirim'),
    [assignedOrders],
  );
  const completedDeliveries = useMemo(
    () => assignedOrders.filter((o) => o.status === 'selesai'),
    [assignedOrders],
  );
  const totalDeliveryEarnings = useMemo(
    () => completedDeliveries.reduce((sum, o) => sum + o.deliveryFee, 0),
    [completedDeliveries],
  );

  const captureGps = (onResult: (coords: string) => void) => {
    setGpsStatus('Mengambil titik GPS...');
    if (!navigator.geolocation) {
      setGpsStatus('GPS tidak didukung browser, silakan ketik manual (misal: -6.7012, 106.9738).');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const formatted = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        onResult(formatted);
        setGpsStatus(`Koordinat GPS berhasil diambil (${formatted}).`);
      },
      () => {
        setGpsStatus('Izin lokasi belum aktif. Anda tetap bisa mengetik koordinat secara manual.');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const openPickupModal = (order: FirestoreOrder) => {
    const matchedProd = products.find((p) => p.id === order.productId);
    setPickupTarget(order);
    setPickupCoordsInput(order.pickupCoords || matchedProd?.merchantCoords || '');
    setDestCoordsInput(order.destinationCoords || '');
    setPickupNotesInput(order.notes || 'Barang sudah diambil dari pedagang');
    setGpsStatus(null);
  };

  const handleConfirmPickup = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !pickupTarget) return;
    setSavingPickup(true);
    const driverName = userProfile?.displayName || user.displayName || 'Driver Tugu Selatan';
    try {
      if (isAdmin) {
        await updateOrderByAdmin(pickupTarget.id, {
          driverId: user.uid,
          driverName,
          status: 'dikirim',
          pickupCoords: pickupCoordsInput,
          destinationCoords: destCoordsInput,
          notes: pickupNotesInput,
        });
      } else {
        await updateOrderByDriver(pickupTarget.id, user.uid, driverName, 'dikirim', {
          pickupCoords: pickupCoordsInput,
          destinationCoords: destCoordsInput,
          notes: pickupNotesInput,
        });
      }
      setPickupTarget(null);
      setTab('antar');
    } finally {
      setSavingPickup(false);
    }
  };

  const openCompleteModal = (order: FirestoreOrder) => {
    setCompleteTarget(order);
    setRecipientInput(order.recipientName || order.customerName);
    setArrivalCoordsInput(order.deliveryCoords || order.destinationCoords || '');
    setCompleteNotesInput('Barang sudah sampai dan diterima customer');
    setGpsStatus(null);
  };

  const handleConfirmComplete = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !completeTarget) return;
    setSavingComplete(true);
    const driverName =
      completeTarget.driverName || userProfile?.displayName || user.displayName || 'Driver Tugu Selatan';
    try {
      if (isAdmin) {
        await updateOrderByAdmin(completeTarget.id, {
          status: 'selesai',
          recipientName: recipientInput,
          deliveryCoords: arrivalCoordsInput,
          notes: completeNotesInput,
        });
      } else {
        await updateOrderByDriver(completeTarget.id, user.uid, driverName, 'selesai', {
          recipientName: recipientInput,
          deliveryCoords: arrivalCoordsInput,
          notes: completeNotesInput,
        });
      }
      setCompleteTarget(null);
      setTab('riwayat');
    } finally {
      setSavingComplete(false);
    }
  };

  const handleCreateLocalPickup = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const chosen = products.find((p) => p.id === newProdId) ?? products[0];
    if (!chosen) return;
    setSavingNewJob(true);
    const chosenLocal = localDrivers.find((d) => d.id === selectedLocalDriverId);
    const driverName = chosenLocal
      ? `${chosenLocal.name} (${chosenLocal.plateNumber})`.slice(0, 80)
      : userProfile?.displayName || user.displayName || 'Driver Tugu Selatan';
    const resolvedDriverId = isAdmin && chosenLocal ? chosenLocal.id : user.uid;
    try {
      await createOrderDoc({
        customerId: user.uid,
        customerName: newCustomerName,
        customerPhone: newCustomerPhone,
        deliveryAddress: newAddress,
        productId: chosen.id,
        productName: chosen.name,
        quantity: newQty,
        unitPrice: chosen.price,
        deliveryFee: newFee,
        merchantId: chosen.merchantId,
        merchantName: chosen.merchantName,
        paymentMethod: newPayment,
        notes: newNotes || 'Diambil langsung oleh driver lokal',
        status: 'dikirim',
        driverId: resolvedDriverId,
        driverName,
        pickupCoords: newPickupCoords,
        destinationCoords: newDestCoords,
      });
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNewAddress('');
      setNewPickupCoords('');
      setNewDestCoords('');
      setNewNotes('');
      setNewFee(defaultOngkir);
      setShowNewJobModal(false);
      setTab('antar');
    } finally {
      setSavingNewJob(false);
    }
  };

  const formatWaPhone = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0')) return `62${digits.slice(1)}`;
    return digits;
  };

  const buildMapsLink = (coords?: string, fallbackAddress?: string) => {
    const queryText = coords?.trim() || fallbackAddress?.trim() || 'Tugu Selatan, Cisarua, Bogor';
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`;
  };

  return (
    <div className="space-y-6">
      {/* Driver KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Siap Ambil Barang</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-emerald-700 tabular-nums">
            {availableOrders.length} paket
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Sedang Diantar</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-indigo-700 tabular-nums">
            {activeDeliveries.length} paket
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Selesai Sampai Customer</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-[#1E3B20] tabular-nums">
            {completedDeliveries.length} paket
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D0] rounded-xl p-4">
          <p className="text-[12.5px] font-medium text-[#5C695B]">Total Ongkir Terkumpul</p>
          <p className="mt-1.5 text-[22px] font-extrabold text-[#1E3B20] tabular-nums">
            {formatRupiah(totalDeliveryEarnings)}
          </p>
        </div>
      </div>

      {/* Tabs + Input Ambil & Antar Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D0] pb-3">
        <div className="flex items-center gap-1.5 bg-[#EFEBE0] p-1 rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('ambil')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'ambil'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span>Ambil Barang ({availableOrders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('antar')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'antar'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Sedang Diantar ({activeDeliveries.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('riwayat')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'riwayat'
                ? 'bg-white text-[#1E3B20] shadow-xs'
                : 'text-[#5C695B] hover:text-[#1E3B20]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Riwayat Selesai ({completedDeliveries.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setGpsStatus(null);
            setShowNewJobModal(true);
          }}
          disabled={products.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Input Ambil &amp; Antar</span>
        </button>
      </div>

      {/* TAB 1: AMBIL BARANG */}
      {tab === 'ambil' && (
        <section className="space-y-3">
          {loading ? (
            <div className="bg-white border border-[#E5E0D0] rounded-xl p-6">
              <div className="h-12 bg-[#F2EFE5] rounded animate-pulse" />
            </div>
          ) : availableOrders.length === 0 ? (
            <div className="bg-white border border-[#E5E0D0] rounded-xl p-10 text-center">
              <PackageCheck className="w-9 h-9 text-[#7A8779] mx-auto mb-2.5" />
              <h3 className="text-[15.5px] font-bold text-[#1E3B20]">
                Belum ada antrean barang siap jemput
              </h3>
              <p className="text-[13px] text-[#5C695B] mt-1 max-w-md mx-auto">
                Pesanan dari pedagang yang bertanda &ldquo;Siap Antar&rdquo; akan muncul di sini,
                atau Anda bisa langsung mencatat pengantaran lokal via tombol{' '}
                <strong>Input Ambil &amp; Antar</strong>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {availableOrders.map((ord) => (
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
                    <h4 className="mt-2.5 text-[15px] font-bold text-[#1E3B20]">
                      {ord.productName} × {ord.quantity}
                    </h4>
                    <div className="mt-2 space-y-1 text-[13px] text-[#5C695B]">
                      {(() => {
                        const matchedProd = products.find((p) => p.id === ord.productId);
                        const shopCoords = ord.pickupCoords || matchedProd?.merchantCoords || '';
                        const shopAddr = matchedProd?.merchantLocation || '';
                        return (
                          <p>
                            Jemput Barang:{' '}
                            <strong className="text-[#1E3B20]">{ord.merchantName}</strong>
                            {shopAddr && (
                              <span className="block text-[12px] text-[#6B786A]">{shopAddr}</span>
                            )}
                            {shopCoords && (
                              <a
                                href={buildMapsLink(shopCoords, shopAddr)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[#234B26] underline tabular-nums"
                              >
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span>Koordinat Toko: {shopCoords}</span>
                              </a>
                            )}
                          </p>
                        );
                      })()}
                      <p>
                        Tujuan Customer:{' '}
                        <strong className="text-[#1E3B20]">{ord.customerName}</strong> —{' '}
                        {ord.deliveryAddress}
                      </p>
                      {ord.destinationCoords && (
                        <p className="font-mono text-[12px] text-[#234B26] tabular-nums">
                          Koordinat Tujuan: {ord.destinationCoords}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#F0ECE0] flex items-center justify-between gap-3">
                    <div>
                      <span className="block text-[11px] text-[#5C695B]">
                        Ongkir ({ord.paymentMethod})
                      </span>
                      <span className="text-[15px] font-extrabold text-[#234B26] tabular-nums">
                        {formatRupiah(ord.deliveryFee)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openPickupModal(ord)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13px] font-semibold cursor-pointer"
                    >
                      <Truck className="w-4 h-4" />
                      <span>Input Ambil Barang</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: SEDANG DIANTAR */}
      {tab === 'antar' && (
        <section className="space-y-3">
          {activeDeliveries.length === 0 ? (
            <div className="bg-white border border-[#E5E0D0] rounded-xl p-10 text-center">
              <Navigation className="w-9 h-9 text-[#7A8779] mx-auto mb-2.5" />
              <h3 className="text-[15.5px] font-bold text-[#1E3B20]">
                Belum ada pengantaran aktif
              </h3>
              <p className="text-[13px] text-[#5C695B] mt-1">
                Ambil barang dari antrean atau klik <strong>Input Ambil &amp; Antar</strong> untuk memulai pengantaran.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeDeliveries.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white border border-[#D4DCEB] rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] font-bold text-[#1E3B20] tabular-nums">
                        {ord.orderCode}
                      </span>
                      <OrderStatusBadge status={ord.status} />
                    </div>

                    <h4 className="text-[15.5px] font-bold text-[#1E3B20]">
                      {ord.productName} ({ord.quantity} pcs)
                    </h4>

                    <div className="space-y-1.5 text-[13px] text-[#4E5B4D]">
                      <p className="flex items-start gap-2">
                        <PackageCheck className="w-4 h-4 text-[#5C695B] mt-0.5 shrink-0" />
                        <span>
                          Barang dari: <strong className="text-[#1E3B20]">{ord.merchantName}</strong>
                          {ord.pickupCoords && (
                            <span className="block font-mono text-[11.5px] text-[#6B786A] tabular-nums">
                              Titik Jemput: {ord.pickupCoords}
                            </span>
                          )}
                        </span>
                      </p>

                      <p className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-[#3DA34D] mt-0.5 shrink-0" />
                        <span>
                          Tujuan Customer:{' '}
                          <strong className="text-[#1E3B20]">{ord.customerName}</strong> —{' '}
                          {ord.deliveryAddress}
                        </span>
                      </p>
                    </div>

                    {/* Destination Coordinates Box */}
                    <div className="p-3 rounded-lg bg-[#FAF8F2] border border-[#E5E0D0] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[#3C4B3B] flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-[#234B26]" />
                          <span>Titik Koordinat Tujuan</span>
                        </span>
                        <a
                          href={buildMapsLink(ord.destinationCoords, ord.deliveryAddress)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] font-bold text-[#234B26] hover:text-[#3DA34D] underline underline-offset-2"
                        >
                          <span>Buka Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <p className="font-mono text-[12.5px] font-semibold text-[#1E3B20] tabular-nums">
                        {ord.destinationCoords || 'Belum diisi — buka alamat di Google Maps'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[13px] pt-1">
                      <span className="text-[#5C695B]">Tagihan ({ord.paymentMethod})</span>
                      <strong className="text-[15px] text-[#1E3B20] tabular-nums">
                        {formatRupiah(ord.totalAmount)}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F0ECE0]">
                    {ord.customerPhone && (
                      <a
                        href={`https://wa.me/${formatWaPhone(ord.customerPhone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFD9C7] hover:bg-[#FAF8F2] text-[#234B26] text-[12.5px] font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#3DA34D]" />
                        <span>Hubungi Customer</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openCompleteModal(ord)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#3DA34D] hover:bg-[#31893F] text-white text-[13px] font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Selesai (Sudah Sampai)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: RIWAYAT SELESAI & TITIK KOORDINAT */}
      {tab === 'riwayat' && (
        <section className="bg-white border border-[#E5E0D0] rounded-xl overflow-hidden">
          {completedDeliveries.length === 0 ? (
            <div className="p-10 text-center text-[13.5px] text-[#5C695B]">
              Belum ada pengantaran yang selesai dicatat.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#E5E0D0] bg-[#FAF8F2] text-[12px] font-semibold text-[#5C695B]">
                    <th className="py-3 px-4">Kode &amp; Barang</th>
                    <th className="py-3 px-4">Customer &amp; Penerima</th>
                    <th className="py-3 px-4">Titik Koordinat Sampai</th>
                    <th className="py-3 px-4 text-right">Ongkir</th>
                    <th className="py-3 px-4 text-right">Total Tagihan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE0]">
                  {completedDeliveries.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#FCFBF7]">
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-[#1E3B20] tabular-nums">
                          {ord.orderCode}
                        </div>
                        <div className="text-[12.5px] text-[#5C695B]">
                          {ord.productName} × {ord.quantity}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1E3B20]">{ord.customerName}</div>
                        <div className="text-[12px] text-[#5C695B]">
                          Diterima: {ord.recipientName || ord.customerName}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {ord.deliveryCoords || ord.destinationCoords ? (
                          <a
                            href={buildMapsLink(
                              ord.deliveryCoords || ord.destinationCoords,
                              ord.deliveryAddress,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#234B26] hover:text-[#3DA34D] underline tabular-nums"
                          >
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>{ord.deliveryCoords || ord.destinationCoords}</span>
                          </a>
                        ) : (
                          <span className="text-[12px] text-[#6B786A]">{ord.deliveryAddress}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums text-emerald-700">
                        {formatRupiah(ord.deliveryFee)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums text-[#1E3B20]">
                        {formatRupiah(ord.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* MODAL 1: INPUT AMBIL & ANTAR BARU (DRIVER LOKAL) */}
      {showNewJobModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowNewJobModal(false)}
        >
          <div
            className="bg-white border border-[#E5E0D0] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0ECE0] pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[#1E3B20]">
                  Input Ambil &amp; Antar Barang (Driver Lokal)
                </h3>
                <p className="text-[12px] text-[#5C695B]">
                  Catat pengambilan barang, tujuan customer, dan titik koordinat pengantaran.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewJobModal(false)}
                className="p-1.5 rounded-lg text-[#5C695B] hover:bg-[#FAF8F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLocalPickup} className="space-y-3 text-[13px]">
              {localDrivers.length > 0 && (
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">
                    Driver Lokal Pengantar (Opsional)
                  </label>
                  <select
                    value={selectedLocalDriverId}
                    onChange={(e) => setSelectedLocalDriverId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  >
                    <option value="">
                      Akun aktif ({userProfile?.displayName || user?.displayName || 'Driver'})
                    </option>
                    {localDrivers.map((ld) => (
                      <option key={ld.id} value={ld.id}>
                        {ld.name} — {ld.plateNumber} ({ld.standbyAddress})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">
                  Barang yang Diambil
                </label>
                <select
                  value={newProdId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setNewProdId(id);
                    const p = products.find((item) => item.id === id);
                    if (p?.merchantCoords && !newPickupCoords) {
                      setNewPickupCoords(p.merchantCoords);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  required
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.merchantName} ({formatRupiah(p.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">
                    Nama Customer Tujuan
                  </label>
                  <input
                    type="text"
                    required
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    placeholder="Contoh: Ibu Ani"
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">
                    No. WhatsApp Customer
                  </label>
                  <input
                    type="text"
                    required
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    placeholder="08xx-xxxx-xxxx"
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">
                  Alamat Tujuan Customer
                </label>
                <input
                  type="text"
                  required
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Kp. Citeko RT 01/03, Tugu Selatan"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-[#1E3B20]">Koordinat Ambil</label>
                    <button
                      type="button"
                      onClick={() => captureGps(setNewPickupCoords)}
                      className="text-[11.5px] font-bold text-[#3DA34D] hover:underline cursor-pointer"
                    >
                      Ambil GPS
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newPickupCoords}
                    onChange={(e) => setNewPickupCoords(e.target.value)}
                    placeholder="-6.7012, 106.9738"
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-mono text-[12.5px] tabular-nums"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-[#1E3B20]">Koordinat Tujuan</label>
                    <button
                      type="button"
                      onClick={() => captureGps(setNewDestCoords)}
                      className="text-[11.5px] font-bold text-[#3DA34D] hover:underline cursor-pointer"
                    >
                      Ambil GPS
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={newDestCoords}
                    onChange={(e) => setNewDestCoords(e.target.value)}
                    placeholder="-6.7048, 106.9775"
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-mono text-[12.5px] tabular-nums"
                  />
                </div>
              </div>

              {gpsStatus && (
                <p className="text-[12px] text-[#234B26] bg-[#EAF3EA] px-3 py-1.5 rounded-lg">
                  {gpsStatus}
                </p>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Jumlah</label>
                  <input
                    type="number"
                    min={1}
                    value={newQty}
                    onChange={(e) => setNewQty(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">
                    Ongkir Admin (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={newFee}
                    onChange={(e) => setNewFee(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1E3B20] mb-1">Pembayaran</label>
                  <select
                    value={newPayment}
                    onChange={(e) => setNewPayment(e.target.value as PaymentMethod)}
                    className="w-full px-2 py-2 rounded-lg border border-[#DFD9C7]"
                  >
                    <option value="COD">COD</option>
                    <option value="Transfer">Transfer</option>
                    <option value="QRIS">QRIS</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">Catatan Barang</label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Barang diambil dari pedagang, menuju alamat customer"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>

              <button
                type="submit"
                disabled={savingNewJob}
                className="w-full py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingNewJob ? 'Menyimpan...' : 'Mulai Ambil & Antar Sekarang'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: KONFIRMASI AMBIL BARANG (SIAP_ANTAR -> DIKIRIM) */}
      {pickupTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setPickupTarget(null)}
        >
          <div
            className="bg-white border border-[#E5E0D0] rounded-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0ECE0] pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[#1E3B20]">
                  Input Ambil Barang ({pickupTarget.orderCode})
                </h3>
                <p className="text-[12px] text-[#5C695B]">
                  {pickupTarget.productName} × {pickupTarget.quantity}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickupTarget(null)}
                className="p-1.5 rounded-lg text-[#5C695B] hover:bg-[#FAF8F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmPickup} className="space-y-3 text-[13px]">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-[#1E3B20]">
                    Titik Koordinat Pengambilan (Toko)
                  </label>
                  <button
                    type="button"
                    onClick={() => captureGps(setPickupCoordsInput)}
                    className="text-[12px] font-bold text-[#3DA34D] hover:underline cursor-pointer"
                  >
                    Ambil GPS Sekarang
                  </button>
                </div>
                <input
                  type="text"
                  value={pickupCoordsInput}
                  onChange={(e) => setPickupCoordsInput(e.target.value)}
                  placeholder="-6.7012, 106.9738"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-mono text-[12.5px] tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">
                  Titik Koordinat Tujuan Customer
                </label>
                <input
                  type="text"
                  value={destCoordsInput}
                  onChange={(e) => setDestCoordsInput(e.target.value)}
                  placeholder="-6.7045, 106.9781 (isi jika ada pin lokasi)"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-mono text-[12.5px] tabular-nums"
                />
              </div>

              {gpsStatus && (
                <p className="text-[12px] text-[#234B26] bg-[#EAF3EA] px-3 py-1.5 rounded-lg">
                  {gpsStatus}
                </p>
              )}

              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">
                  Catatan Pengambilan
                </label>
                <input
                  type="text"
                  value={pickupNotesInput}
                  onChange={(e) => setPickupNotesInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>

              <button
                type="submit"
                disabled={savingPickup}
                className="w-full py-2.5 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingPickup ? 'Memproses...' : 'Konfirmasi Ambil & Mulai Antar'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: TOMBOL SELESAI SUDAH SAMPAI CUSTOMER */}
      {completeTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setCompleteTarget(null)}
        >
          <div
            className="bg-white border border-[#E5E0D0] rounded-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0ECE0] pb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[#1E3B20]">
                  Selesaikan Pengantaran ({completeTarget.orderCode})
                </h3>
                <p className="text-[12px] text-[#5C695B]">
                  Barang telah tiba di tujuan customer: {completeTarget.customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompleteTarget(null)}
                className="p-1.5 rounded-lg text-[#5C695B] hover:bg-[#FAF8F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmComplete} className="space-y-3 text-[13px]">
              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">
                  Nama Penerima Barang
                </label>
                <input
                  type="text"
                  required
                  value={recipientInput}
                  onChange={(e) => setRecipientInput(e.target.value)}
                  placeholder="Nama penerima di lokasi"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-[#1E3B20]">
                    Titik Koordinat Lokasi Sampai (Customer)
                  </label>
                  <button
                    type="button"
                    onClick={() => captureGps(setArrivalCoordsInput)}
                    className="text-[12px] font-bold text-[#3DA34D] hover:underline cursor-pointer"
                  >
                    Ambil GPS Lokasi Ini
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={arrivalCoordsInput}
                  onChange={(e) => setArrivalCoordsInput(e.target.value)}
                  placeholder="-6.7045, 106.9781"
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7] font-mono text-[12.5px] tabular-nums"
                />
              </div>

              {gpsStatus && (
                <p className="text-[12px] text-[#234B26] bg-[#EAF3EA] px-3 py-1.5 rounded-lg">
                  {gpsStatus}
                </p>
              )}

              <div>
                <label className="block font-semibold text-[#1E3B20] mb-1">
                  Catatan Serah Terima
                </label>
                <input
                  type="text"
                  value={completeNotesInput}
                  onChange={(e) => setCompleteNotesInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DFD9C7]"
                />
              </div>

              <button
                type="submit"
                disabled={savingComplete}
                className="w-full py-2.5 rounded-xl bg-[#3DA34D] hover:bg-[#31893F] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingComplete ? 'Menyimpan...' : 'Selesai — Barang Sudah Diterima Customer'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
