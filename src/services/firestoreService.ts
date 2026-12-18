import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ProductCategory } from '../data/products';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile, UserRole } from '../context/AuthContext';

export type OrderStatus =
  | 'menunggu'
  | 'diproses'
  | 'siap_antar'
  | 'dikirim'
  | 'selesai'
  | 'dibatalkan';

export type PaymentMethod = 'COD' | 'Transfer' | 'QRIS';

export interface FirestoreProduct {
  id: string;
  merchantId: string;
  merchantName: string;
  merchantLocation: string;
  merchantCoords?: string;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  unit: string;
  rating: number;
  soldCount: string;
  description: string;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FirestoreOrder {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  deliveryFee: number;
  totalAmount: number;
  merchantId: string;
  merchantName: string;
  driverId: string;
  driverName: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  notes: string;
  pickupCoords?: string;
  destinationCoords?: string;
  deliveryCoords?: string;
  recipientName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  menunggu: 'Menunggu Konfirmasi',
  diproses: 'Diproses Pedagang',
  siap_antar: 'Siap Antar',
  dikirim: 'Sedang Diantar',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
};

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `UMKM-${num}`;
}

export const ADMIN_FEE_RATE = 0.05;

export function calculateMerchantAdminSplit(productSubtotal: number): {
  grossProductAmount: number;
  adminFee: number;
  merchantNetAmount: number;
} {
  const grossProductAmount = Math.max(0, Math.round(productSubtotal));
  const adminFee = Math.round(grossProductAmount * ADMIN_FEE_RATE);
  const merchantNetAmount = Math.max(0, grossProductAmount - adminFee);
  return { grossProductAmount, adminFee, merchantNetAmount };
}

// --- Products ---

export function subscribeActiveProducts(
  onData: (items: FirestoreProduct[]) => void,
): () => void {
  const q = query(
    collection(db, 'products'),
    where('isActive', '==', true),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FirestoreProduct, 'id'>),
      }));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'products'),
  );
}

export function subscribeAllProductsForAdmin(
  onData: (items: FirestoreProduct[]) => void,
): () => void {
  const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FirestoreProduct, 'id'>),
        })),
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'products'),
  );
}

export function subscribeMerchantProducts(
  merchantId: string,
  onData: (items: FirestoreProduct[]) => void,
): () => void {
  const q = query(
    collection(db, 'products'),
    where('merchantId', '==', merchantId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FirestoreProduct, 'id'>),
        })),
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'products'),
  );
}

export interface SaveProductInput {
  merchantId: string;
  merchantName: string;
  merchantLocation: string;
  merchantCoords?: string;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  unit: string;
  description: string;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
}

export async function createProductDoc(input: SaveProductInput, customId?: string) {
  const id = customId || generateSafeId('prod');
  const ref = doc(db, 'products', id);
  try {
    await setDoc(ref, {
      merchantId: input.merchantId,
      merchantName: input.merchantName.trim().slice(0, 80),
      merchantLocation: input.merchantLocation.trim().slice(0, 200),
      merchantCoords: (input.merchantCoords ?? '').trim().slice(0, 60),
      name: input.name.trim().slice(0, 120),
      category: input.category,
      price: Math.max(0, Math.round(input.price)),
      stock: Math.max(0, Math.round(input.stock)),
      unit: input.unit.trim().slice(0, 30) || '1 pcs',
      rating: 4.9,
      soldCount: '0',
      description: input.description.trim().slice(0, 400),
      imageUrl: input.imageUrl.trim().slice(0, 50000),
      isFeatured: Boolean(input.isFeatured),
      isActive: Boolean(input.isActive),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
  }
}

export async function updateProductDoc(
  productId: string,
  patch: Partial<SaveProductInput>,
  isAdminMode: boolean,
) {
  const ref = doc(db, 'products', productId);
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.merchantName !== undefined) payload.merchantName = patch.merchantName.trim().slice(0, 80);
  if (patch.merchantLocation !== undefined) payload.merchantLocation = patch.merchantLocation.trim().slice(0, 200);
  if (patch.merchantCoords !== undefined) payload.merchantCoords = patch.merchantCoords.trim().slice(0, 60);
  if (patch.name !== undefined) payload.name = patch.name.trim().slice(0, 120);
  if (patch.category !== undefined) payload.category = patch.category;
  if (patch.price !== undefined) payload.price = Math.max(0, Math.round(patch.price));
  if (patch.stock !== undefined) payload.stock = Math.max(0, Math.round(patch.stock));
  if (patch.unit !== undefined) payload.unit = patch.unit.trim().slice(0, 30);
  if (patch.description !== undefined) payload.description = patch.description.trim().slice(0, 400);
  if (patch.imageUrl !== undefined) payload.imageUrl = patch.imageUrl.trim().slice(0, 50000);
  if (patch.isActive !== undefined) payload.isActive = Boolean(patch.isActive);
  if (isAdminMode && patch.merchantId !== undefined) payload.merchantId = patch.merchantId;
  if (isAdminMode && patch.isFeatured !== undefined) payload.isFeatured = Boolean(patch.isFeatured);

  try {
    await updateDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function syncMerchantShopToProducts(
  productIds: string[],
  shopName: string,
  shopAddress: string,
  shopCoords: string,
): Promise<void> {
  if (productIds.length === 0) return;
  const safeName = shopName.trim().slice(0, 80) || 'UMKM Tugu Selatan';
  const safeAddress = shopAddress.trim().slice(0, 200) || 'Desa Tugu Selatan, Cisarua';
  const safeCoords = shopCoords.trim().slice(0, 60);

  try {
    const batch = writeBatch(db);
    for (const id of productIds) {
      batch.update(doc(db, 'products', id), {
        merchantName: safeName,
        merchantLocation: safeAddress,
        merchantCoords: safeCoords,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'products');
  }
}

export async function deleteProductDoc(productId: string) {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
  }
}

export async function deleteAllCatalogProducts(productIds: string[]): Promise<number> {
  if (productIds.length === 0) return 0;
  try {
    const chunkSize = 400;
    let deleted = 0;
    for (let i = 0; i < productIds.length; i += chunkSize) {
      const chunk = productIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, 'products', id));
      }
      await batch.commit();
      deleted += chunk.length;
    }
    return deleted;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'products');
  }
}

// --- Orders ---
export function subscribeAdminOrders(
  onData: (items: FirestoreOrder[]) => void,
): () => void {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FirestoreOrder, 'id'>),
        })),
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
  );
}

export function subscribeMerchantOrders(
  merchantId: string,
  onData: (items: FirestoreOrder[]) => void,
): () => void {
  const q = query(
    collection(db, 'orders'),
    where('merchantId', '==', merchantId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FirestoreOrder, 'id'>),
      }));
      items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
  );
}

export function subscribeCustomerOrders(
  customerId: string,
  onData: (items: FirestoreOrder[]) => void,
): () => void {
  const q = query(
    collection(db, 'orders'),
    where('customerId', '==', customerId),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FirestoreOrder, 'id'>),
      }));
      items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
  );
}

export function subscribeDriverAvailableOrders(
  onData: (items: FirestoreOrder[]) => void,
): () => void {
  const q = query(
    collection(db, 'orders'),
    where('status', '==', 'siap_antar'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FirestoreOrder, 'id'>),
      }));
      items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
  );
}

export function subscribeDriverAssignedOrders(
  driverId: string,
  onData: (items: FirestoreOrder[]) => void,
): () => void {
  const q = query(
    collection(db, 'orders'),
    where('driverId', '==', driverId),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FirestoreOrder, 'id'>),
      }));
      items.sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
  );
}

export interface CreateOrderInput {
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  deliveryFee: number;
  merchantId: string;
  merchantName: string;
  paymentMethod: PaymentMethod;
  notes: string;
  status?: OrderStatus;
  driverId?: string;
  driverName?: string;
  pickupCoords?: string;
  destinationCoords?: string;
  deliveryCoords?: string;
  recipientName?: string;
}

export async function createOrderDoc(input: CreateOrderInput): Promise<string> {
  const id = generateSafeId('ord');
  const orderCode = generateOrderCode();
  const qty = Math.max(1, Math.round(input.quantity));
  const unitPrice = Math.max(0, Math.round(input.unitPrice));
  const deliveryFee = Math.max(0, Math.round(input.deliveryFee));
  const totalAmount = qty * unitPrice + deliveryFee;

  try {
    await setDoc(doc(db, 'orders', id), {
      orderCode,
      customerId: input.customerId,
      customerName: input.customerName.trim().slice(0, 80) || 'Warga Tugu Selatan',
      customerPhone: input.customerPhone.trim().slice(0, 25),
      deliveryAddress: input.deliveryAddress.trim().slice(0, 200) || 'Desa Tugu Selatan',
      productId: input.productId,
      productName: input.productName.trim().slice(0, 120),
      quantity: qty,
      unitPrice,
      deliveryFee,
      totalAmount,
      merchantId: input.merchantId,
      merchantName: input.merchantName.trim().slice(0, 80),
      driverId: input.driverId ?? '',
      driverName: (input.driverName ?? '').trim().slice(0, 80),
      status: input.status ?? 'menunggu',
      paymentMethod: input.paymentMethod,
      notes: input.notes.trim().slice(0, 250),
      pickupCoords: (input.pickupCoords ?? '').trim().slice(0, 60),
      destinationCoords: (input.destinationCoords ?? '').trim().slice(0, 60),
      deliveryCoords: (input.deliveryCoords ?? '').trim().slice(0, 60),
      recipientName: (input.recipientName ?? '').trim().slice(0, 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return orderCode;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${id}`);
  }
}

export async function updateOrderByMerchant(
  orderId: string,
  status: 'diproses' | 'siap_antar' | 'dibatalkan',
  notes: string,
) {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      notes: notes.trim().slice(0, 250),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function updateOrderByDriver(
  orderId: string,
  driverId: string,
  driverName: string,
  status: 'dikirim' | 'selesai',
  extra: {
    notes?: string;
    pickupCoords?: string;
    destinationCoords?: string;
    deliveryCoords?: string;
    recipientName?: string;
  } = {},
) {
  const payload: Record<string, unknown> = {
    driverId,
    driverName: driverName.trim().slice(0, 80),
    status,
    updatedAt: serverTimestamp(),
  };
  if (extra.notes !== undefined) payload.notes = extra.notes.trim().slice(0, 250);
  if (extra.pickupCoords !== undefined) payload.pickupCoords = extra.pickupCoords.trim().slice(0, 60);
  if (extra.destinationCoords !== undefined) payload.destinationCoords = extra.destinationCoords.trim().slice(0, 60);
  if (extra.deliveryCoords !== undefined) payload.deliveryCoords = extra.deliveryCoords.trim().slice(0, 60);
  if (extra.recipientName !== undefined) payload.recipientName = extra.recipientName.trim().slice(0, 80);

  try {
    await updateDoc(doc(db, 'orders', orderId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function updateOrderByAdmin(
  orderId: string,
  patch: {
    status?: OrderStatus;
    driverId?: string;
    driverName?: string;
    deliveryFee?: number;
    totalAmount?: number;
    notes?: string;
    pickupCoords?: string;
    destinationCoords?: string;
    deliveryCoords?: string;
    recipientName?: string;
  },
) {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.driverId !== undefined) payload.driverId = patch.driverId;
  if (patch.driverName !== undefined) payload.driverName = patch.driverName.trim().slice(0, 80);
  if (patch.deliveryFee !== undefined) payload.deliveryFee = Math.max(0, Math.round(patch.deliveryFee));
  if (patch.totalAmount !== undefined) payload.totalAmount = Math.max(0, Math.round(patch.totalAmount));
  if (patch.notes !== undefined) payload.notes = patch.notes.trim().slice(0, 250);
  if (patch.pickupCoords !== undefined) payload.pickupCoords = patch.pickupCoords.trim().slice(0, 60);
  if (patch.destinationCoords !== undefined) payload.destinationCoords = patch.destinationCoords.trim().slice(0, 60);
  if (patch.deliveryCoords !== undefined) payload.deliveryCoords = patch.deliveryCoords.trim().slice(0, 60);
  if (patch.recipientName !== undefined) payload.recipientName = patch.recipientName.trim().slice(0, 80);

  try {
    await updateDoc(doc(db, 'orders', orderId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

// --- Delivery Fee Settings (Admin-configured) ---
export const DEFAULT_DRIVER_ONGKIR = 5000;

export function subscribeDeliveryFeeSetting(onFee: (fee: number) => void): () => void {
  const ref = doc(db, 'settings', 'delivery');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onFee(DEFAULT_DRIVER_ONGKIR);
        return;
      }
      const raw = snap.data()?.defaultDeliveryFee;
      onFee(typeof raw === 'number' && raw >= 0 ? Math.round(raw) : DEFAULT_DRIVER_ONGKIR);
    },
    (err) => handleFirestoreError(err, OperationType.GET, 'settings/delivery'),
  );
}

export async function saveDeliveryFeeSetting(
  defaultDeliveryFee: number,
  updatedBy: string,
): Promise<void> {
  const ref = doc(db, 'settings', 'delivery');
  try {
    await setDoc(ref, {
      defaultDeliveryFee: Math.max(0, Math.min(1000000, Math.round(defaultDeliveryFee))),
      updatedBy: updatedBy.trim().slice(0, 120) || 'Admin',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/delivery');
  }
}

export async function deleteOrderDoc(orderId: string) {
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
  }
}

// --- Users (Admin RBAC Management) ---
export function subscribeAllUsers(onData: (users: UserProfile[]) => void): () => void {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as UserProfile));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'users'),
  );
}

export async function updateUserByAdmin(
  userId: string,
  patch: {
    role?: UserRole;
    requestedRole?: 'none' | 'pedagang' | 'driver';
    shopName?: string;
    vehicleInfo?: string;
    phone?: string;
    isActive?: boolean;
  },
) {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.role !== undefined) payload.role = patch.role;
  if (patch.requestedRole !== undefined) payload.requestedRole = patch.requestedRole;
  if (patch.shopName !== undefined) payload.shopName = patch.shopName.trim().slice(0, 80);
  if (patch.vehicleInfo !== undefined) payload.vehicleInfo = patch.vehicleInfo.trim().slice(0, 60);
  if (patch.phone !== undefined) payload.phone = patch.phone.trim().slice(0, 25);
  if (patch.isActive !== undefined) payload.isActive = Boolean(patch.isActive);

  try {
    await updateDoc(doc(db, 'users', userId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

// --- Local Drivers (Admin-registered) ---
export interface LocalDriver {
  id: string;
  name: string;
  phone: string;
  plateNumber: string;
  standbyAddress: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function subscribeLocalDrivers(
  onData: (drivers: LocalDriver[]) => void,
): () => void {
  const q = query(collection(db, 'local_drivers'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LocalDriver, 'id'>),
        })),
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'local_drivers'),
  );
}

export async function createLocalDriverDoc(input: {
  name: string;
  phone: string;
  plateNumber: string;
  standbyAddress: string;
  createdBy: string;
}): Promise<string> {
  const id = generateSafeId('drv');
  const safeName = input.name.trim().slice(0, 80);
  const safePhone = input.phone.trim().slice(0, 25);
  const safePlate = input.plateNumber.trim().toUpperCase().slice(0, 24);
  const safeStandby = input.standbyAddress.trim().slice(0, 200);

  try {
    await setDoc(doc(db, 'local_drivers', id), {
      name: safeName,
      phone: safePhone,
      plateNumber: safePlate,
      standbyAddress: safeStandby,
      isActive: true,
      createdBy: input.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `local_drivers/${id}`);
  }
}

export async function updateLocalDriverDoc(
  driverId: string,
  patch: {
    name?: string;
    phone?: string;
    plateNumber?: string;
    standbyAddress?: string;
    isActive?: boolean;
  },
): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.name !== undefined) payload.name = patch.name.trim().slice(0, 80);
  if (patch.phone !== undefined) payload.phone = patch.phone.trim().slice(0, 25);
  if (patch.plateNumber !== undefined) {
    payload.plateNumber = patch.plateNumber.trim().toUpperCase().slice(0, 24);
  }
  if (patch.standbyAddress !== undefined) {
    payload.standbyAddress = patch.standbyAddress.trim().slice(0, 200);
  }
  if (patch.isActive !== undefined) payload.isActive = Boolean(patch.isActive);

  try {
    await updateDoc(doc(db, 'local_drivers', driverId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `local_drivers/${driverId}`);
  }
}

export async function deleteLocalDriverDoc(driverId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'local_drivers', driverId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `local_drivers/${driverId}`);
  }
}
