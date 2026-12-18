import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';

export type UserRole = 'admin' | 'pedagang' | 'driver' | 'pembeli';
export type RequestedRole = 'none' | 'pedagang' | 'driver';
export type LoginRoleChoice = 'admin' | 'pedagang' | 'driver';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  requestedRole: RequestedRole;
  phone: string;
  shopName: string;
  shopAddress?: string;
  shopCoords?: string;
  vehicleInfo: string;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

interface AuthContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  preferredLoginRole: LoginRoleChoice;
  setPreferredLoginRole: (role: LoginRoleChoice) => void;
  isAdmin: boolean;
  isPedagang: boolean;
  isDriver: boolean;
  signInWithGoogle: (roleChoice?: LoginRoleChoice) => Promise<void>;
  submitRoleRequest: (
    requestedRole: 'pedagang' | 'driver',
    phone: string,
    detail: string,
  ) => Promise<void>;
  updateShopProfile: (patch: {
    shopName: string;
    shopAddress: string;
    shopCoords: string;
    phone?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const BOOTSTRAP_ADMIN_EMAIL = 'desuaza7@gmail.com';
const STORAGE_KEY = 'umkm_preferred_login_role';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [preferredLoginRole, setPreferredLoginRoleState] = useState<LoginRoleChoice>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved === 'admin' || saved === 'pedagang' || saved === 'driver') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'admin';
  });

  const setPreferredLoginRole = (role: LoginRoleChoice) => {
    setPreferredLoginRoleState(role);
    try {
      sessionStorage.setItem(STORAGE_KEY, role);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    const userRef = doc(db, 'users', user.uid);
    let active = true;

    async function ensureUserProfile() {
      if (!user) return;
      try {
        const snap = await getDoc(userRef);
        const isBootAdmin =
          user.emailVerified && user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
        const requested: RequestedRole =
          !isBootAdmin && (preferredLoginRole === 'pedagang' || preferredLoginRole === 'driver')
            ? preferredLoginRole
            : 'none';

        if (!snap.exists() && active) {
          await setDoc(userRef, {
            uid: user.uid,
            displayName: (user.displayName || user.email?.split('@')[0] || 'Warga Tugu').slice(0, 80),
            email: (user.email || '').slice(0, 120),
            role: isBootAdmin ? 'admin' : 'pembeli',
            requestedRole: requested,
            phone: '',
            shopName: '',
            shopAddress: '',
            shopCoords: '',
            vehicleInfo: '',
            isActive: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (snap.exists() && active) {
          const data = snap.data() as Partial<UserProfile>;
          // Migrate legacy docs missing requestedRole or update requestedRole if pembeli chose pedagang/driver
          if (data.requestedRole === undefined) {
            await updateDoc(userRef, {
              requestedRole: data.role === 'pembeli' ? requested : 'none',
              updatedAt: serverTimestamp(),
            });
          } else if (data.role === 'pembeli' && requested !== 'none' && data.requestedRole !== requested) {
            await updateDoc(userRef, {
              requestedRole: requested,
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
    }

    ensureUserProfile();

    const unsubProfile = onSnapshot(
      userRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setUserProfile(snapshot.data() as UserProfile);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      },
    );

    return () => {
      active = false;
      unsubProfile();
    };
  }, [authReady, user, preferredLoginRole]);

  const signInWithGoogle = async (roleChoice?: LoginRoleChoice) => {
    if (roleChoice) {
      setPreferredLoginRole(roleChoice);
    }
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const submitRoleRequest = async (
    requestedRole: 'pedagang' | 'driver',
    phone: string,
    detail: string,
  ) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    try {
      await updateDoc(userRef, {
        requestedRole,
        phone: phone.trim().slice(0, 25),
        shopName: requestedRole === 'pedagang' ? detail.trim().slice(0, 80) : userProfile?.shopName || '',
        vehicleInfo: requestedRole === 'driver' ? detail.trim().slice(0, 60) : userProfile?.vehicleInfo || '',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const updateShopProfile = async (patch: {
    shopName: string;
    shopAddress: string;
    shopCoords: string;
    phone?: string;
  }) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    const payload: Record<string, unknown> = {
      shopName: patch.shopName.trim().slice(0, 80),
      shopAddress: patch.shopAddress.trim().slice(0, 200),
      shopCoords: patch.shopCoords.trim().slice(0, 60),
      updatedAt: serverTimestamp(),
    };
    if (patch.phone !== undefined) {
      payload.phone = patch.phone.trim().slice(0, 25);
    }
    try {
      await updateDoc(userRef, payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const signOut = async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
  };

  const isBootAdmin =
    Boolean(user?.emailVerified) && user?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
  const isAdmin = isBootAdmin || (userProfile?.role === 'admin' && userProfile?.isActive !== false);
  const isPedagang = userProfile?.role === 'pedagang' && userProfile?.isActive !== false;
  const isDriver = userProfile?.role === 'driver' && userProfile?.isActive !== false;

  return (
    <AuthContext.Provider
      value={{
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
        updateShopProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
