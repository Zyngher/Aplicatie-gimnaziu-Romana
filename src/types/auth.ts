import type { ProgressStore } from './progress';

export type AccountRole = 'parent' | 'teacher';

export interface AdultAccountDoc {
  role: AccountRole;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface KidProfile {
  id: string;
  vaultId: string;
  studentCode: string;
  nickname: string;
  hasPin: boolean;
  progress: ProgressStore;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName: string | null;
  providerIds: string[];
  isAnonymous: boolean;
}
