import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  AuthContext,
  mapFirebaseAuthError,
  type AuthContextValue,
  type SyncStatus,
} from '../lib/authContext';
import { getFirebaseAuth, isFirebaseConfigured } from '../lib/firebase';
import {
  createKidProfile,
  deleteKidProfile,
  fetchAdultAccount,
  fetchKidProfiles,
  fetchStudentVault,
  rotateKidProfileCredentials,
  saveKidProfileProgress,
  upsertAdultAccount,
} from '../lib/firebaseProfiles';
import {
  clearGuestProgress,
  loadGuestProgress,
  replaceActiveProgress,
  setActiveProgressNamespace,
  subscribeProgressChanges,
} from '../lib/progress';
import {
  computeStudentVaultId,
  hasAnyProgress,
  mergeProgressStores,
  validateRequiredPin,
  validateStudentUsername,
} from '../lib/profileUtils';
import type { AccountRole, AdultAccountDoc, AuthUserSummary, KidProfile } from '../types/auth';
import type { ProgressStore } from '../types/progress';

const SESSION_PROFILE_KEY_PREFIX = 'evaluarea-ro:active-profile:';
const STUDENT_SESSION_KEY = 'evaluarea-ro:student-session:v1';
const SYNC_DEBOUNCE_MS = 350;

interface StoredStudentSession {
  vaultId: string;
  profileId: string;
  studentCode: string;
}

function readSessionProfileId(uid: string): string | null {
  try {
    return window.sessionStorage.getItem(`${SESSION_PROFILE_KEY_PREFIX}${uid}`);
  } catch {
    return null;
  }
}

function writeSessionProfileId(uid: string, profileId: string | null): void {
  try {
    const key = `${SESSION_PROFILE_KEY_PREFIX}${uid}`;
    if (profileId === null) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, profileId);
    }
  } catch {
    // sessionStorage indisponibil
  }
}

function readStudentSession(): StoredStudentSession | null {
  try {
    const raw = window.localStorage.getItem(STUDENT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredStudentSession>;
    if (
      typeof parsed.vaultId === 'string' &&
      typeof parsed.profileId === 'string' &&
      typeof parsed.studentCode === 'string'
    ) {
      return {
        vaultId: parsed.vaultId,
        profileId: parsed.profileId,
        studentCode: parsed.studentCode,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStudentSession(session: StoredStudentSession | null): void {
  try {
    if (session === null) {
      window.localStorage.removeItem(STUDENT_SESSION_KEY);
    } else {
      window.localStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // localStorage indisponibil
  }
}

function toUserSummary(user: User): AuthUserSummary {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    providerIds: user.providerData.map((p) => p.providerId),
    isAnonymous: user.isAnonymous,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(() => getFirebaseAuth() !== null);
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [account, setAccount] = useState<AdultAccountDoc | null>(null);
  const [profiles, setProfiles] = useState<KidProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [isStudentSession, setIsStudentSession] = useState(false);
  const [studentSessionNotice, setStudentSessionNotice] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [guestMergeDismissed, setGuestMergeDismissed] = useState(false);
  const [progressVersion, setProgressVersion] = useState(0);

  const pendingSyncTimerRef = useRef<number | null>(null);
  const studentSignInInFlightRef = useRef(false);
  const latestPendingProgressRef = useRef<{
    profileId: string;
    vaultId: string;
    store: ProgressStore;
  } | null>(null);

  const flushPendingSync = useCallback(async () => {
    if (pendingSyncTimerRef.current !== null) {
      window.clearTimeout(pendingSyncTimerRef.current);
      pendingSyncTimerRef.current = null;
    }
    const pending = latestPendingProgressRef.current;
    latestPendingProgressRef.current = null;
    if (!pending) return;

    setSyncStatus('saving');
    try {
      const updatedAt = await saveKidProfileProgress(pending.vaultId, pending.store);
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === pending.profileId ? { ...p, progress: pending.store, updatedAt } : p,
        ),
      );
      setSyncStatus('saved');
    } catch {
      setSyncStatus('error');
    }
  }, []);

  const activateProfileLocally = useCallback(
    (uid: string | null, profile: KidProfile | null, asStudent: boolean) => {
      if (!profile) {
        setActiveProfileId(null);
        if (uid && !asStudent) writeSessionProfileId(uid, null);
        setActiveProgressNamespace(null);
        setProgressVersion((v) => v + 1);
        return;
      }
      setActiveProfileId(profile.id);
      if (uid && !asStudent) {
        writeSessionProfileId(uid, profile.id);
      }
      const namespace = asStudent
        ? `cloud:student:${profile.id}`
        : `cloud:${uid}:${profile.id}`;
      setActiveProgressNamespace(namespace);
      replaceActiveProgress(profile.progress);
      setProgressVersion((v) => v + 1);
    },
    [],
  );

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) return undefined;

    let cancelled = false;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (cancelled) return;
      await flushPendingSync();

      if (!firebaseUser) {
        setUser(null);
        setAccount(null);
        setProfiles([]);
        setActiveProfileId(null);
        setIsStudentSession(false);
        setSyncStatus('idle');
        setGuestMergeDismissed(false);
        setActiveProgressNamespace(null);
        setProgressVersion((v) => v + 1);
        setLoading(false);
        return;
      }

      if (firebaseUser.isAnonymous) {
        if (studentSignInInFlightRef.current) return;

        const savedSession = readStudentSession();
        if (!savedSession) {
          setUser(toUserSummary(firebaseUser));
          setAccount(null);
          setProfiles([]);
          setActiveProfileId(null);
          setIsStudentSession(false);
          setLoading(false);
          return;
        }

        setLoading(true);
        setUser(toUserSummary(firebaseUser));
        setAccount(null);
        try {
          const vault = await fetchStudentVault(savedSession.vaultId);
          if (cancelled) return;

          if (!vault) {
            writeStudentSession(null);
            setProfiles([]);
            setActiveProfileId(null);
            setIsStudentSession(false);
            setStudentSessionNotice(
              'PIN-ul profilului a fost schimbat sau profilul nu mai există. Introdu noul PIN de la părinte sau profesor.',
            );
            await signOut(auth);
            return;
          }

          setProfiles([vault]);
          setIsStudentSession(true);
          activateProfileLocally(firebaseUser.uid, vault, true);
          setSyncStatus('idle');
        } catch {
          if (!cancelled) {
            setSyncStatus('error');
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
        return;
      }

      // Sesiune adult (Parinte / Profesor)
      writeStudentSession(null);
      setIsStudentSession(false);
      setStudentSessionNotice(null);
      setLoading(true);
      setUser(toUserSummary(firebaseUser));
      try {
        const [loadedAccount, loadedProfiles] = await Promise.all([
          fetchAdultAccount(firebaseUser.uid),
          fetchKidProfiles(firebaseUser.uid),
        ]);
        if (cancelled) return;

        setAccount(loadedAccount);
        setProfiles(loadedProfiles);

        const savedProfileId = readSessionProfileId(firebaseUser.uid);
        const restored = savedProfileId
          ? loadedProfiles.find((p) => p.id === savedProfileId) ?? null
          : null;
        activateProfileLocally(firebaseUser.uid, restored, false);
        setSyncStatus('idle');
      } finally {
        if (!cancelled) setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activateProfileLocally, flushPendingSync]);

  const activeProfile = useMemo(
    () => (activeProfileId ? profiles.find((p) => p.id === activeProfileId) ?? null : null),
    [activeProfileId, profiles],
  );

  const activeVaultId = activeProfile?.vaultId ?? null;

  useEffect(() => {
    if (!user || !activeProfileId || !activeVaultId) return undefined;
    const profileId = activeProfileId;
    const vaultId = activeVaultId;

    const unsubscribe = subscribeProgressChanges((nextStore) => {
      setProfiles((prev) =>
        prev.map((p) => (p.id === profileId ? { ...p, progress: nextStore } : p)),
      );
      latestPendingProgressRef.current = { profileId, vaultId, store: nextStore };
      setSyncStatus('saving');

      if (pendingSyncTimerRef.current !== null) {
        window.clearTimeout(pendingSyncTimerRef.current);
      }
      pendingSyncTimerRef.current = window.setTimeout(() => {
        void flushPendingSync();
      }, SYNC_DEBOUNCE_MS);
    });

    return () => {
      unsubscribe();
      void flushPendingSync();
    };
  }, [activeProfileId, activeVaultId, flushPendingSync, user]);

  const hasPendingGuestMerge = Boolean(
    user && activeProfile && !guestMergeDismissed && hasAnyProgress(loadGuestProgress()),
  );

  const clearStudentSessionNotice = useCallback(() => {
    setStudentSessionNotice(null);
  }, []);

  const signInAsStudent = useCallback(
    async (username: string, pin: string): Promise<{ ok: boolean; error?: string }> => {
      const userErr = validateStudentUsername(username);
      if (userErr) return { ok: false, error: userErr };
      const cleanPin = pin.trim().replace(/\D/g, '');
      const pinErr = validateRequiredPin(cleanPin);
      if (pinErr) return { ok: false, error: pinErr };

      const auth = getFirebaseAuth();
      if (!auth) return { ok: false, error: 'Autentificarea nu este configurată.' };

      await flushPendingSync();
      studentSignInInFlightRef.current = true;
      try {
        if (auth.currentUser && !auth.currentUser.isAnonymous) {
          await signOut(auth);
        }
        if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
        await auth.currentUser?.getIdToken(true);

        const vaultId = await computeStudentVaultId(username, cleanPin);
        const vault = await fetchStudentVault(vaultId);
        if (!vault) {
          return {
            ok: false,
            error:
              'Numele de utilizator sau PIN-ul nu se potrivesc. Verifică datele primite de la părinte sau profesor.',
          };
        }

        writeStudentSession({
          vaultId: vault.vaultId,
          profileId: vault.id,
          studentCode: vault.studentCode,
        });
        setUser(auth.currentUser ? toUserSummary(auth.currentUser) : null);
        setAccount(null);
        setProfiles([vault]);
        setIsStudentSession(true);
        setStudentSessionNotice(null);
        setGuestMergeDismissed(false);
        activateProfileLocally(auth.currentUser?.uid ?? null, vault, true);
        setSyncStatus('idle');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err) };
      } finally {
        studentSignInInFlightRef.current = false;
      }
    },
    [activateProfileLocally, flushPendingSync],
  );

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Autentificarea nu este configurată.');
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(
    async (email: string, password: string, role: AccountRole, displayName: string) => {
      const auth = getFirebaseAuth();
      if (!auth) throw new Error('Autentificarea nu este configurată.');
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = displayName.trim();
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      const createdAccount = await upsertAdultAccount(cred.user.uid, role, cleanName);
      setAccount(createdAccount);
      setUser(toUserSummary(cred.user));
    },
    [],
  );

  const signInWithGoogle = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Autentificarea nu este configurată.');
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const sendResetEmail = useCallback(async (email: string) => {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Autentificarea nu este configurată.');
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const saveAccountRole = useCallback(
    async (role: AccountRole, displayName: string) => {
      if (!user || user.isAnonymous) throw new Error('Trebuie să fii conectat.');
      const saved = await upsertAdultAccount(
        user.uid,
        role,
        displayName,
        account?.createdAt || undefined,
      );
      setAccount(saved);
    },
    [account?.createdAt, user],
  );

  const reauthenticateAdult = useCallback(async (password?: string) => {
    const auth = getFirebaseAuth();
    const currentUser = auth?.currentUser;
    if (!currentUser || currentUser.isAnonymous) throw new Error('Nu ești conectat.');
    const hasPasswordProvider = currentUser.providerData.some((p) => p.providerId === 'password');
    if (hasPasswordProvider && currentUser.email) {
      if (!password) throw new Error('Introdu parola contului pentru confirmare.');
      const cred = EmailAuthProvider.credential(currentUser.email, password);
      await reauthenticateWithCredential(currentUser, cred);
      return;
    }
    const googleProvider = new GoogleAuthProvider();
    await reauthenticateWithPopup(currentUser, googleProvider);
  }, []);

  const signOutAccount = useCallback(async () => {
    await flushPendingSync();
    writeStudentSession(null);
    setIsStudentSession(false);
    if (user && !user.isAnonymous) {
      writeSessionProfileId(user.uid, null);
    }
    setActiveProfileId(null);
    setActiveProgressNamespace(null);
    setProgressVersion((v) => v + 1);
    const auth = getFirebaseAuth();
    if (auth) {
      await signOut(auth);
    }
  }, [flushPendingSync, user]);

  const selectProfile = useCallback(
    async (profileId: string, pin?: string): Promise<{ ok: boolean; error?: string }> => {
      if (!user || user.isAnonymous) return { ok: false, error: 'Trebuie să fii conectat.' };
      const target = profiles.find((p) => p.id === profileId);
      if (!target) return { ok: false, error: 'Profilul nu a fost găsit.' };

      if (target.hasPin) {
        const cleanPin = (pin ?? '').trim().replace(/\D/g, '');
        if (!cleanPin) {
          return { ok: false, error: 'Introdu codul PIN din 4 cifre.' };
        }
        const candidateVaultId = await computeStudentVaultId(
          target.studentCode || target.nickname,
          cleanPin,
        );
        if (candidateVaultId !== target.vaultId) {
          return {
            ok: false,
            error: 'PIN incorect. Întreabă părintele sau profesorul dacă l-ai uitat.',
          };
        }
      }

      await flushPendingSync();
      setGuestMergeDismissed(false);
      activateProfileLocally(user.uid, target, false);
      return { ok: true };
    },
    [activateProfileLocally, flushPendingSync, profiles, user],
  );

  const clearActiveProfile = useCallback(() => {
    if (!user) return;
    void flushPendingSync();
    activateProfileLocally(user.uid, null, isStudentSession);
  }, [activateProfileLocally, flushPendingSync, isStudentSession, user]);

  const addProfile = useCallback(
    async (nickname: string, pin: string): Promise<KidProfile> => {
      if (!user || user.isAnonymous) throw new Error('Trebuie să fii conectat.');
      const created = await createKidProfile(user.uid, { nickname, pin });
      setProfiles((prev) => [...prev, created]);
      return created;
    },
    [user],
  );

  const renameProfile = useCallback(
    async (profileId: string, nickname: string, pin: string) => {
      if (!user || user.isAnonymous) throw new Error('Trebuie să fii conectat.');
      const target = profiles.find((p) => p.id === profileId);
      if (!target) throw new Error('Profilul nu a fost găsit.');
      await flushPendingSync();
      const updated = await rotateKidProfileCredentials(user.uid, target, { nickname, pin });
      setProfiles((prev) => prev.map((p) => (p.id === profileId ? updated : p)));
    },
    [flushPendingSync, profiles, user],
  );

  const changeProfilePin = useCallback(
    async (profileId: string, pin: string) => {
      if (!user || user.isAnonymous) throw new Error('Trebuie să fii conectat.');
      const target = profiles.find((p) => p.id === profileId);
      if (!target) throw new Error('Profilul nu a fost găsit.');
      await flushPendingSync();
      const updated = await rotateKidProfileCredentials(user.uid, target, { pin });
      setProfiles((prev) => prev.map((p) => (p.id === profileId ? updated : p)));
    },
    [flushPendingSync, profiles, user],
  );

  const removeProfile = useCallback(
    async (profileId: string) => {
      if (!user || user.isAnonymous) throw new Error('Trebuie să fii conectat.');
      const target = profiles.find((p) => p.id === profileId);
      if (!target) return;
      await deleteKidProfile(target.vaultId);
      setProfiles((prev) => prev.filter((p) => p.id !== profileId));
      if (activeProfileId === profileId) {
        activateProfileLocally(user.uid, null, false);
      }
    },
    [activateProfileLocally, activeProfileId, profiles, user],
  );

  const mergeGuestIntoActiveProfile = useCallback(async () => {
    if (!user || !activeProfile) return;
    const guestStore = loadGuestProgress();
    if (!hasAnyProgress(guestStore)) {
      setGuestMergeDismissed(true);
      return;
    }

    const merged = mergeProgressStores(activeProfile.progress, guestStore);
    setSyncStatus('saving');
    try {
      const updatedAt = await saveKidProfileProgress(activeProfile.vaultId, merged);
      replaceActiveProgress(merged);
      clearGuestProgress();
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === activeProfile.id ? { ...p, progress: merged, updatedAt } : p,
        ),
      );
      setGuestMergeDismissed(true);
      setSyncStatus('saved');
      setProgressVersion((v) => v + 1);
    } catch {
      setSyncStatus('error');
    }
  }, [activeProfile, user]);

  const dismissGuestMerge = useCallback(() => {
    setGuestMergeDismissed(true);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isFirebaseConfigured,
      loading,
      user,
      account,
      profiles,
      activeProfile,
      isStudentSession,
      studentSessionNotice,
      syncStatus,
      hasPendingGuestMerge,
      progressVersion,
      signInAsStudent,
      clearStudentSessionNotice,
      signInWithEmail,
      registerWithEmail,
      signInWithGoogle,
      sendResetEmail,
      saveAccountRole,
      reauthenticateAdult,
      signOutAccount,
      selectProfile,
      clearActiveProfile,
      addProfile,
      renameProfile,
      changeProfilePin,
      removeProfile,
      mergeGuestIntoActiveProfile,
      dismissGuestMerge,
    }),
    [
      account,
      activeProfile,
      addProfile,
      changeProfilePin,
      clearActiveProfile,
      clearStudentSessionNotice,
      dismissGuestMerge,
      hasPendingGuestMerge,
      isStudentSession,
      loading,
      mergeGuestIntoActiveProfile,
      profiles,
      progressVersion,
      reauthenticateAdult,
      registerWithEmail,
      removeProfile,
      renameProfile,
      saveAccountRole,
      selectProfile,
      sendResetEmail,
      signInAsStudent,
      signInWithEmail,
      signInWithGoogle,
      signOutAccount,
      studentSessionNotice,
      syncStatus,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
