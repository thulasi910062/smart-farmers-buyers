import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { ADMIN_BOOTSTRAP_EMAIL, auth, googleProvider } from '../firebase/config';
import {
  createOrUpdateUserAccount,
  getBuyerProfile,
  getFarmerProfile,
  getUserAccount,
} from '../firebase/firestoreService';
import type { BuyerProfile, FarmerProfile, Language, UserAccount, UserRole } from '../types';

const ROLE_CACHE_KEY = 'sf_cached_role';

function readCachedRole(uid?: string): UserRole | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(ROLE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { uid: string; role: UserRole };
    return parsed.uid === uid ? parsed.role : null;
  } catch {
    return null;
  }
}

function writeCachedRole(uid: string, role: UserRole) {
  try {
    localStorage.setItem(ROLE_CACHE_KEY, JSON.stringify({ uid, role }));
  } catch {
    // ignore storage errors
  }
}

function clearCachedRole() {
  try {
    localStorage.removeItem(ROLE_CACHE_KEY);
  } catch {
    // ignore
  }
}

interface ResolvedUserState {
  account: UserAccount | null;
  farmerProfile: FarmerProfile | null;
  buyerProfile: BuyerProfile | null;
  role: UserRole | null;
  loadFailed: boolean;
}

interface AuthContextValue {
  user: User | null;
  account: UserAccount | null;
  farmerProfile: FarmerProfile | null;
  buyerProfile: BuyerProfile | null;
  role: UserRole | null;
  isAdmin: boolean;
  authReady: boolean;
  profileLoadError: boolean;
  signInWithGoogle: () => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<ResolvedUserState>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchAccountWithRetry(uid: string): Promise<{ acc: UserAccount | null; errored: boolean }> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const acc = await getUserAccount(uid);
      return { acc, errored: false };
    } catch {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 450));
      }
    }
  }
  return { acc: null, errored: true };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [buyerProfile, setBuyerProfile] = useState<BuyerProfile | null>(null);
  const [cachedRole, setCachedRole] = useState<UserRole | null>(null);
  const [profileLoadError, setProfileLoadError] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const loadUserRecords = async (currentUser: User | null): Promise<ResolvedUserState> => {
    if (!currentUser) {
      setAccount(null);
      setFarmerProfile(null);
      setBuyerProfile(null);
      setCachedRole(null);
      setProfileLoadError(false);
      return { account: null, farmerProfile: null, buyerProfile: null, role: null, loadFailed: false };
    }

    const hintRole = readCachedRole(currentUser.uid);
    if (hintRole) setCachedRole(hintRole);

    const { acc, errored } = await fetchAccountWithRetry(currentUser.uid);

    // Check farmer/buyer profile docs as fallback so an existing registered user is never pushed back to Sign Up
    let fp: FarmerProfile | null = null;
    let bp: BuyerProfile | null = null;
    if (acc?.role === 'farmer') {
      fp = await getFarmerProfile(currentUser.uid).catch(() => null);
    } else if (acc?.role === 'buyer') {
      bp = await getBuyerProfile(currentUser.uid).catch(() => null);
    } else {
      [fp, bp] = await Promise.all([
        getFarmerProfile(currentUser.uid).catch(() => null),
        getBuyerProfile(currentUser.uid).catch(() => null),
      ]);
    }

    const bootstrapAdmin = Boolean(
      currentUser.email === ADMIN_BOOTSTRAP_EMAIL && currentUser.emailVerified,
    );

    let resolvedRole: UserRole | null = bootstrapAdmin
      ? 'admin'
      : acc?.role ?? (fp ? 'farmer' : bp ? 'buyer' : hintRole);

    // Self-heal missing users/{uid} record if the user already has a Farmer or Buyer profile in Firestore
    if (!acc && !errored && (fp || bp)) {
      const healedRole: 'farmer' | 'buyer' = fp ? 'farmer' : 'buyer';
      const healedName = fp?.displayName || bp?.displayName || currentUser.displayName || 'Member';
      const rawLang = localStorage.getItem('sf_language');
      const savedLang: Language =
        rawLang && ['en', 'te', 'hi', 'ta', 'kn', 'ml'].includes(rawLang)
          ? (rawLang as Language)
          : 'en';
      await createOrUpdateUserAccount({
        uid: currentUser.uid,
        role: healedRole,
        displayName: healedName,
        language: savedLang,
        onboardingComplete: true,
      }).catch(() => {});
      resolvedRole = healedRole;
    }

    setAccount(acc);
    setFarmerProfile(fp);
    setBuyerProfile(bp);
    setProfileLoadError(Boolean(errored && !resolvedRole));

    if (resolvedRole) {
      setCachedRole(resolvedRole);
      writeCachedRole(currentUser.uid, resolvedRole);
    }

    return {
      account: acc,
      farmerProfile: fp,
      buyerProfile: bp,
      role: resolvedRole,
      loadFailed: Boolean(errored && !resolvedRole),
    };
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      await loadUserRecords(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await loadUserRecords(cred.user);
    return cred.user;
  };

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await loadUserRecords(cred.user);
    return cred.user;
  };

  const registerWithEmail = async (email: string, password: string, displayName: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName });
    await loadUserRecords(cred.user);
    return cred.user;
  };

  const logout = async () => {
    clearCachedRole();
    await firebaseSignOut(auth);
    setAccount(null);
    setFarmerProfile(null);
    setBuyerProfile(null);
    setCachedRole(null);
    setProfileLoadError(false);
  };

  const refreshProfile = async () => {
    return loadUserRecords(auth.currentUser);
  };

  const isAdmin = Boolean(
    user &&
      (account?.role === 'admin' ||
        (user.email === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified)),
  );

  const role: UserRole | null = isAdmin
    ? 'admin'
    : account?.role ?? (farmerProfile ? 'farmer' : buyerProfile ? 'buyer' : cachedRole);

  return (
    <AuthContext.Provider
      value={{
        user,
        account,
        farmerProfile,
        buyerProfile,
        role,
        isAdmin,
        authReady,
        profileLoadError,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
