import { createContext, useContext } from 'react';
import type { AccountRole, AdultAccountDoc, AuthUserSummary, KidProfile } from '../types/auth';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: AuthUserSummary | null;
  account: AdultAccountDoc | null;
  profiles: KidProfile[];
  activeProfile: KidProfile | null;
  isStudentSession: boolean;
  studentSessionNotice: string | null;
  syncStatus: SyncStatus;
  hasPendingGuestMerge: boolean;
  progressVersion: number;
  signInAsStudent: (studentCode: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  clearStudentSessionNotice: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    role: AccountRole,
    displayName: string,
  ) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  saveAccountRole: (role: AccountRole, displayName: string) => Promise<void>;
  reauthenticateAdult: (password?: string) => Promise<void>;
  signOutAccount: () => Promise<void>;
  selectProfile: (profileId: string, pin?: string) => Promise<{ ok: boolean; error?: string }>;
  clearActiveProfile: () => void;
  addProfile: (nickname: string, pin: string) => Promise<KidProfile>;
  renameProfile: (profileId: string, nickname: string, pin: string) => Promise<void>;
  changeProfilePin: (profileId: string, pin: string) => Promise<void>;
  removeProfile: (profileId: string) => Promise<void>;
  mergeGuestIntoActiveProfile: () => Promise<void>;
  dismissGuestMerge: () => void;
}

const unconfiguredError = () => Promise.reject(new Error('Autentificarea cloud nu este configurată.'));

export const GUEST_AUTH_VALUE: AuthContextValue = {
  configured: false,
  loading: false,
  user: null,
  account: null,
  profiles: [],
  activeProfile: null,
  isStudentSession: false,
  studentSessionNotice: null,
  syncStatus: 'idle',
  hasPendingGuestMerge: false,
  progressVersion: 0,
  signInAsStudent: async () => ({ ok: false, error: 'Autentificarea nu este disponibilă.' }),
  clearStudentSessionNotice: () => {},
  signInWithEmail: unconfiguredError,
  registerWithEmail: unconfiguredError,
  signInWithGoogle: unconfiguredError,
  sendResetEmail: unconfiguredError,
  saveAccountRole: unconfiguredError,
  reauthenticateAdult: unconfiguredError,
  signOutAccount: async () => {},
  selectProfile: async () => ({ ok: false, error: 'Autentificarea nu este disponibilă.' }),
  clearActiveProfile: () => {},
  addProfile: unconfiguredError,
  renameProfile: unconfiguredError,
  changeProfilePin: unconfiguredError,
  removeProfile: unconfiguredError,
  mergeGuestIntoActiveProfile: async () => {},
  dismissGuestMerge: () => {},
};

export const AuthContext = createContext<AuthContextValue>(GUEST_AUTH_VALUE);

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Adresa de email nu pare validă.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Emailul sau parola nu se potrivesc.';
    case 'auth/email-already-in-use':
      return 'Există deja un cont cu acest email. Încearcă să intri în cont.';
    case 'auth/weak-password':
      return 'Parola trebuie să aibă cel puțin 6 caractere.';
    case 'auth/too-many-requests':
      return 'Prea multe încercări. Așteaptă puțin și încearcă din nou.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Fereastra Google a fost închisă înainte de finalizare.';
    case 'auth/popup-blocked':
      return 'Browserul a blocat fereastra Google. Permite pop-up-urile pentru acest site.';
    case 'auth/network-request-failed':
      return 'Nu există conexiune la internet. Verifică rețeaua și încearcă din nou.';
    case 'auth/requires-recent-login':
      return 'Te rugăm să îți confirmi din nou contul.';
    case 'auth/operation-not-allowed':
      return 'Această metodă de conectare nu este activată momentan.';
    default:
      if (error instanceof Error && error.message) return error.message;
      return 'A apărut o eroare neașteptată. Încearcă din nou.';
  }
}
