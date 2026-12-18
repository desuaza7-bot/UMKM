import {
  ArrowLeft,
  CheckCircle2,
  LogIn,
  LogOut,
  Package,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  UserCheck,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { LoginRoleChoice, useAuth } from '../../context/AuthContext';
import { formatRupiah } from '../../data/products';
import { FirestoreOrder, subscribeCustomerOrders } from '../../services/firestoreService';
import { MapPin } from 'lucide-react';
import { VillageLogo } from '../VillageLogo';
import { AdminPanel } from './AdminPanel';
import { DriverPanel, DriverTab } from './DriverPanel';
import { MerchantPanel, MerchantTab } from './MerchantPanel';
import { OrderStatusBadge } from './StatusBadge';

export type DashboardRoleView = 'admin' | 'pedagang' | 'driver' | 'pembeli';

interface DashboardShellProps {
  onBackToStorefront: () => void;
}

const ROLE_TITLES: Record<DashboardRoleView, string> = {
  admin: 'Dashboard Admin Desa',
  pedagang: 'Dashboard Pedagang UMKM',
  driver: 'Dashboard Driver Lokal',
  pembeli: 'Status Akses & Pesanan Saya',
};

const LOGIN_ROLE_OPTIONS: {
  id: LoginRoleChoice;
  title: string;
  subtitle: string;
  icon: typeof ShieldCheck;
}[] = [
  {
    id: 'admin',
    title: 'Admin',
    subtitle: 'Kelola pesanan, produk, dan peran pengguna',
    icon: ShieldCheck,
  },
  {
    id: 'pedagang',
    title: 'Pedagang',
    subtitle: 'Terima pesanan masuk dan atur stok toko',
    icon: Store,
  },
  {
    id: 'driver',
    title: 'Driver',
    subtitle: 'Input ambil, antar barang, koordinat & selesai',
    icon: Truck,
  },
];

export function DashboardShell({ onBackToStorefront }: DashboardShellProps) {
  const {
    user,
    userProfile,
    authReady,
    signingIn,
    authError,
    preferredLoginRole,
    setPreferredLoginRole,
    isAdmin,
    isPedagang,
    isDriver,
    signInWithGoogle,
    submitRoleRequest,
    signOut,
  } = useAuth();

  const [activeView, setActiveView] = useState<DashboardRoleView>('admin');
  const [merchantTab, setMerchantTab] = useState<MerchantTab>('pesanan');
  const [driverTab, setDriverTab] = useState<DriverTab>('ambil');
  const [myOrders, setMyOrders] = useState<FirestoreOrder[]>([]);

  // Role request form state for new Pedagang / Driver accounts awaiting Admin approval
  const [reqPhone, setReqPhone] = useState('');
  const [reqDetail, setReqDetail] = useState('');
  const [reqSubmitted, setReqSubmitted] = useState(false);
  const [savingReq, setSavingReq] = useState(false);

  // Route user directly to their dedicated role dashboard
  useEffect(() => {
    if (isAdmin) {
      setActiveView(preferredLoginRole);
    } else if (isPedagang) {
      setActiveView('pedagang');
    } else if (isDriver) {
      setActiveView('driver');
    } else {
      setActiveView('pembeli');
    }
  }, [isAdmin, isPedagang, isDriver, preferredLoginRole]);

  useEffect(() => {
    if (!authReady || !user || activeView !== 'pembeli') return;
    const unsub = subscribeCustomerOrders(user.uid, setMyOrders);
    return unsub;
  }, [authReady, user, activeView]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F2] flex items-center justify-center p-6">
        <div className="text-[14px] font-semibold text-[#234B26]">
          Memuat sesi pengguna...
        </div>
      </div>
    );
  }

  // Unauthenticated Sign-In Gate with Role Selection
  if (!user) {
    const selectedOption =
      LOGIN_ROLE_OPTIONS.find((opt) => opt.id === preferredLoginRole) ?? LOGIN_ROLE_OPTIONS[0];

    return (
      <div className="min-h-screen bg-[#FAF8F2] flex flex-col justify-center items-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-white border border-[#E5E0D0] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 mb-5">
            <VillageLogo className="w-11 h-11 shrink-0" />
            <div>
              <h1 className="text-[18px] font-bold text-[#1E3B20]">
                Pilih Peran &amp; Masuk
              </h1>
              <p className="text-[12.5px] text-[#5C695B]">
                Portal Operasional UMKM Tugu Selatan
              </p>
            </div>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[#4E5B4D] mb-4">
            Setiap peran memiliki dashboard khusus. Pilih peran login Anda:
          </p>

          {/* 3 Role Cards: Admin, Pedagang, Driver */}
          <div className="space-y-2.5" role="radiogroup" aria-label="Pilih Peran Login">
            {LOGIN_ROLE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = preferredLoginRole === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setPreferredLoginRole(opt.id)}
                  className={`w-full text-left flex items-center gap-3.5 p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#F2F7F2] border-[#234B26] ring-1 ring-[#234B26]'
                      : 'bg-white border-[#E5E0D0] hover:bg-[#FAF8F2]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#234B26] text-white'
                        : 'bg-[#F4F0E3] text-[#234B26]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[14.5px] font-bold text-[#1E3B20]">
                      Login sebagai {opt.title}
                    </div>
                    <div className="text-[12.5px] text-[#5C695B] truncate">
                      {opt.subtitle}
                    </div>
                  </div>
                  <div
                    aria-hidden="true"
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-[#234B26] bg-[#234B26]' : 'border-[#C8C3B4]'
                    }`}
                  >
                    {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                </button>
              );
            })}
          </div>

          {authError && (
            <p className="mt-4 text-[12.5px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {authError}
            </p>
          )}

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => signInWithGoogle(preferredLoginRole)}
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#234B26] hover:bg-[#19381C] text-white text-[14px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>
                {signingIn
                  ? 'Menghubungkan...'
                  : `Masuk dengan Google sebagai ${selectedOption.title}`}
              </span>
            </button>

            <button
              type="button"
              onClick={onBackToStorefront}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#DFD9C7] hover:bg-[#FAF8F2] text-[#234B26] text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Etalase Toko</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleRoleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const targetRole = preferredLoginRole === 'driver' ? 'driver' : 'pedagang';
    setSavingReq(true);
    try {
      await submitRoleRequest(targetRole, reqPhone, reqDetail);
      setReqSubmitted(true);
    } finally {
      setSavingReq(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F2] text-[#1E331F] flex flex-col lg:flex-row">
      {/* Sidebar Navigation — Dedicated per Role */}
      <aside className="lg:w-[256px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E5E0D0] flex flex-col justify-between">
        <div className="p-4 sm:p-5 space-y-6">
          {/* Brand */}
          <div className="flex items-center justify-between lg:justify-start gap-2.5">
            <div className="flex items-center gap-2.5">
              <VillageLogo className="w-9 h-9 shrink-0" />
              <div className="leading-tight">
                <span className="block text-[14px] font-bold text-[#234B26]">
                  UMKM Tugu Selatan
                </span>
                <span className="block text-[11px] font-medium text-[#6B786A]">
                  {activeView === 'pedagang'
                    ? 'Workspace Pedagang'
                    : activeView === 'driver'
                      ? 'Workspace Driver Lokal'
                      : 'Portal Admin Desa'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onBackToStorefront}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFD9C7] text-[12.5px] font-semibold text-[#234B26]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Etalase</span>
            </button>
          </div>

          {/* Dedicated Sidebar Menu per Active Role */}
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0" aria-label="Menu Dashboard">
            {/* ADMIN SIDEBAR */}
            {activeView === 'admin' && isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveView('admin')}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold bg-[#234B26] text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Dashboard Admin</span>
                </button>
                <div className="hidden lg:block pt-3 mt-2 border-t border-[#F0ECE0] text-[11.5px] font-semibold text-[#6B786A] px-2">
                  Lihat Dashboard Mitra
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreferredLoginRole('pedagang');
                    setActiveView('pedagang');
                  }}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold text-[#3D4A3D] hover:bg-[#F3F0E4] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Store className="w-4 h-4 shrink-0" />
                  <span>Buka Dashboard Pedagang</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreferredLoginRole('driver');
                    setActiveView('driver');
                  }}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold text-[#3D4A3D] hover:bg-[#F3F0E4] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>Buka Dashboard Driver</span>
                </button>
              </>
            )}

            {/* DEDICATED PEDAGANG SIDEBAR */}
            {activeView === 'pedagang' && (
              <>
                <button
                  type="button"
                  onClick={() => setMerchantTab('pesanan')}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    merchantTab === 'pesanan'
                      ? 'bg-[#234B26] text-white'
                      : 'text-[#3D4A3D] hover:bg-[#F3F0E4]'
                  }`}
                >
                  <Store className="w-4 h-4 shrink-0" />
                  <span>Pesanan Masuk</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMerchantTab('produk')}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    merchantTab === 'produk'
                      ? 'bg-[#234B26] text-white'
                      : 'text-[#3D4A3D] hover:bg-[#F3F0E4]'
                  }`}
                >
                  <Package className="w-4 h-4 shrink-0" />
                  <span>Produk Toko</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMerchantTab('toko')}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    merchantTab === 'toko'
                      ? 'bg-[#234B26] text-white'
                      : 'text-[#3D4A3D] hover:bg-[#F3F0E4]'
                  }`}
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>Profil &amp; Lokasi Toko</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setPreferredLoginRole('admin');
                      setActiveView('admin');
                    }}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-[#5C695B] hover:bg-[#F3F0E4] whitespace-nowrap shrink-0 cursor-pointer lg:mt-3 lg:border-t lg:border-[#F0ECE0] lg:pt-3"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Kembali ke Admin</span>
                  </button>
                )}
              </>
            )}

            {/* DEDICATED DRIVER SIDEBAR */}
            {activeView === 'driver' && (
              <>
                <button
                  type="button"
                  onClick={() => setDriverTab('ambil')}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    driverTab === 'ambil'
                      ? 'bg-[#234B26] text-white'
                      : 'text-[#3D4A3D] hover:bg-[#F3F0E4]'
                  }`}
                >
                  <PackageCheck className="w-4 h-4 shrink-0" />
                  <span>Ambil Barang</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDriverTab('antar')}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    driverTab === 'antar'
                      ? 'bg-[#234B26] text-white'
                      : 'text-[#3D4A3D] hover:bg-[#F3F0E4]'
                  }`}
                >
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>Sedang Diantar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDriverTab('riwayat')}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    driverTab === 'riwayat'
                      ? 'bg-[#234B26] text-white'
                      : 'text-[#3D4A3D] hover:bg-[#F3F0E4]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Riwayat &amp; Koordinat</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setPreferredLoginRole('admin');
                      setActiveView('admin');
                    }}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-[#5C695B] hover:bg-[#F3F0E4] whitespace-nowrap shrink-0 cursor-pointer lg:mt-3 lg:border-t lg:border-[#F0ECE0] lg:pt-3"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Kembali ke Admin</span>
                  </button>
                )}
              </>
            )}

            {activeView === 'pembeli' && (
              <button
                type="button"
                onClick={() => setActiveView('pembeli')}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold bg-[#234B26] text-white whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Status Akun &amp; Pesanan</span>
              </button>
            )}
          </nav>
        </div>

        {/* Account Footer */}
        <div className="hidden lg:block p-4 border-t border-[#EAE5D7] space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#EAF3EA] text-[#234B26] flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#1E3B20] truncate">
                {userProfile?.displayName || user.displayName || 'Pengguna'}
              </p>
              <p className="text-[11.5px] text-[#5C695B] capitalize truncate">
                Mode: {activeView}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBackToStorefront}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFD9C7] hover:bg-[#FAF8F2] text-[12.5px] font-semibold text-[#234B26] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Etalase</span>
            </button>
            <button
              type="button"
              onClick={signOut}
              title="Ganti Peran / Keluar"
              aria-label="Keluar dari akun"
              className="px-3 py-2 rounded-lg border border-[#DFD9C7] hover:bg-red-50 hover:text-red-700 text-[#5C695B] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Breadcrumb Bar */}
        <header className="bg-white border-b border-[#E5E0D0] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[14px] min-w-0">
            <span className="text-[#6B786A] hidden sm:inline">Portal UMKM</span>
            <span className="text-[#6B786A] hidden sm:inline">/</span>
            <h1 className="font-bold text-[#1E3B20] truncate">
              {ROLE_TITLES[activeView]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[12.5px] font-medium text-[#5C695B] hidden md:inline">
              {user.email}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFD9C7] hover:bg-[#FAF8F2] text-[12.5px] font-semibold text-[#234B26] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Ganti Peran / Keluar</span>
            </button>
          </div>
        </header>

        {/* Active Role Panel */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {activeView === 'admin' && isAdmin && <AdminPanel />}
          {activeView === 'pedagang' && (isAdmin || isPedagang) && (
            <MerchantPanel activeTab={merchantTab} onTabChange={setMerchantTab} />
          )}
          {activeView === 'driver' && (isAdmin || isDriver) && (
            <DriverPanel activeTab={driverTab} onTabChange={setDriverTab} />
          )}

          {activeView === 'pembeli' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#E5E0D0] rounded-xl p-5 space-y-4">
                {preferredLoginRole === 'admin' ? (
                  <div>
                    <h2 className="text-[16px] font-bold text-[#1E3B20]">
                      Akses Admin Belum Aktif
                    </h2>
                    <p className="mt-1 text-[13.5px] text-[#5C695B]">
                      Akun Google <span className="font-semibold">{user.email}</span> belum terdaftar
                      sebagai Admin. Silakan keluar dan masuk menggunakan akun Admin Desa, atau pilih
                      pendaftaran sebagai Pedagang/Driver.
                    </p>
                  </div>
                ) : (
                  <div>
                    <h2 className="text-[16px] font-bold text-[#1E3B20]">
                      Pendaftaran Mitra {preferredLoginRole === 'driver' ? 'Driver' : 'Pedagang'}
                    </h2>
                    <p className="mt-1 text-[13.5px] text-[#5C695B]">
                      Lengkapi data di bawah ini agar Admin Desa dapat langsung menyetujui akses
                      dashboard{' '}
                      <strong>{preferredLoginRole === 'driver' ? 'Driver' : 'Pedagang'}</strong>{' '}
                      untuk akun Anda ({user.email}).
                    </p>

                    <form onSubmit={handleRoleRequestSubmit} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={reqPhone}
                        onChange={(e) => setReqPhone(e.target.value)}
                        placeholder="No. WhatsApp aktif (08xx...)"
                        className="px-3 py-2 rounded-lg border border-[#DFD9C7] text-[13.5px]"
                      />
                      <input
                        type="text"
                        required
                        value={reqDetail}
                        onChange={(e) => setReqDetail(e.target.value)}
                        placeholder={
                          preferredLoginRole === 'driver'
                            ? 'Info kendaraan (misal: Motor Beat F 1234)'
                            : 'Nama usaha UMKM (misal: Kopi Pak Budi)'
                        }
                        className="px-3 py-2 rounded-lg border border-[#DFD9C7] text-[13.5px]"
                      />
                      <button
                        type="submit"
                        disabled={savingReq}
                        className="px-4 py-2 rounded-lg bg-[#234B26] hover:bg-[#19381C] text-white text-[13.5px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {savingReq
                          ? 'Mengirim...'
                          : `Ajukan Akses ${preferredLoginRole === 'driver' ? 'Driver' : 'Pedagang'}`}
                      </button>
                    </form>

                    {(reqSubmitted ||
                      (userProfile?.requestedRole && userProfile.requestedRole !== 'none')) && (
                      <div className="mt-3 flex items-center gap-2 text-[13px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                        <CheckCircle2 className="w-4 h-4 text-[#3DA34D] shrink-0" />
                        <span>
                          Permintaan akses telah tercatat dan menunggu persetujuan Admin di menu
                          Pengguna &amp; Peran.
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E5E0D0] rounded-xl p-5">
                <h3 className="text-[15.5px] font-bold text-[#1E3B20] mb-3">
                  Pesanan Saya ({myOrders.length})
                </h3>
                {myOrders.length === 0 ? (
                  <p className="text-[13px] text-[#5C695B]">
                    Anda belum memiliki pesanan tersimpan di sistem.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F0ECE0]">
                    {myOrders.map((ord) => (
                      <div key={ord.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="font-mono text-[12.5px] font-bold text-[#1E3B20] tabular-nums">
                            {ord.orderCode}
                          </div>
                          <div className="text-[14px] font-semibold text-[#1E3B20]">
                            {ord.productName} × {ord.quantity}
                          </div>
                          <div className="text-[12px] text-[#5C695B]">
                            {ord.merchantName} · {ord.deliveryAddress}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-[14px] tabular-nums">
                            {formatRupiah(ord.totalAmount)}
                          </span>
                          <OrderStatusBadge status={ord.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
