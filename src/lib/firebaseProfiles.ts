import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebase';
import {
  computeStudentVaultId,
  normalizeNickname,
  normalizeStudentUsername,
} from './profileUtils';
import type { AccountRole, AdultAccountDoc, KidProfile } from '../types/auth';
import type { ProgressStore } from '../types/progress';

const DUPLICATE_STUDENT_CREDENTIALS_MSG =
  'Există deja un elev cu acest nume de utilizator și același PIN. Adaugă inițiala numelui sau clasa (ex. „Andrei 5A”) ori alege alt PIN.';

function requireDb() {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase nu este configurat.');
  return db;
}

function isPermissionDeniedError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    String((err as { code: unknown }).code).includes('permission-denied')
  );
}

function mapVaultDoc(vaultId: string, data: DocumentData): KidProfile {
  return {
    id: typeof data.profileId === 'string' && data.profileId ? data.profileId : vaultId,
    vaultId,
    studentCode: typeof data.studentCode === 'string' ? data.studentCode : '',
    nickname: typeof data.nickname === 'string' ? data.nickname : 'Elev',
    hasPin: Boolean(data.hasPin),
    progress:
      typeof data.progress === 'object' && data.progress !== null
        ? (data.progress as ProgressStore)
        : {},
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : '',
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
  };
}

export async function fetchAdultAccount(uid: string): Promise<AdultAccountDoc | null> {
  const db = requireDb();
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    role: data.role === 'teacher' ? 'teacher' : 'parent',
    displayName: typeof data.displayName === 'string' ? data.displayName : '',
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : '',
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
  };
}

export async function upsertAdultAccount(
  uid: string,
  role: AccountRole,
  displayName: string,
  existingCreatedAt?: string,
): Promise<AdultAccountDoc> {
  const db = requireDb();
  const now = new Date().toISOString();
  const docData: AdultAccountDoc = {
    role,
    displayName: displayName.trim().slice(0, 80),
    createdAt: existingCreatedAt || now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'users', uid), docData);
  return docData;
}

async function migrateLegacyProfilesIfNeeded(uid: string): Promise<void> {
  const db = requireDb();
  const legacySnap = await getDocs(collection(db, 'users', uid, 'profiles'));
  if (legacySnap.empty) return;

  for (const legacyDoc of legacySnap.docs) {
    const data = legacyDoc.data();
    const nickname =
      typeof data.nickname === 'string' && data.nickname.trim()
        ? normalizeNickname(data.nickname)
        : 'Elev';
    const progress =
      typeof data.progress === 'object' && data.progress !== null
        ? (data.progress as ProgressStore)
        : {};
    const now = new Date().toISOString();
    const createdAt = typeof data.createdAt === 'string' && data.createdAt ? data.createdAt : now;
    const studentCode = normalizeStudentUsername(nickname);
    const vaultId = await computeStudentVaultId(studentCode, '');

    await setDoc(doc(db, 'studentVaults', vaultId), {
      ownerUid: uid,
      profileId: legacyDoc.id,
      nickname,
      studentCode,
      hasPin: false,
      progress,
      createdAt,
      updatedAt: now,
    });
    await deleteDoc(legacyDoc.ref);
  }
}

export async function fetchKidProfiles(uid: string): Promise<KidProfile[]> {
  const db = requireDb();
  await migrateLegacyProfilesIfNeeded(uid);

  const q = query(collection(db, 'studentVaults'), where('ownerUid', '==', uid));
  const snap = await getDocs(q);
  const profiles = snap.docs.map((docSnap) => mapVaultDoc(docSnap.id, docSnap.data()));
  return profiles.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function fetchStudentVault(vaultId: string): Promise<KidProfile | null> {
  const db = requireDb();
  const snap = await getDoc(doc(db, 'studentVaults', vaultId));
  if (!snap.exists()) return null;
  return mapVaultDoc(snap.id, snap.data());
}

export async function createKidProfile(
  uid: string,
  options: { nickname: string; pin: string; initialProgress?: ProgressStore },
): Promise<KidProfile> {
  const db = requireDb();
  const profileId = doc(collection(db, 'users', uid, 'profiles')).id;
  const cleanNickname = normalizeNickname(options.nickname);
  const loginUsername = normalizeStudentUsername(cleanNickname);
  const cleanPin = options.pin.trim().replace(/\D/g, '');
  const vaultId = await computeStudentVaultId(loginUsername, cleanPin);
  const now = new Date().toISOString();
  const hasPin = Boolean(cleanPin);

  const profile: KidProfile = {
    id: profileId,
    vaultId,
    studentCode: loginUsername,
    nickname: cleanNickname,
    hasPin,
    progress: options.initialProgress ?? {},
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(doc(db, 'studentVaults', vaultId), {
      ownerUid: uid,
      profileId: profile.id,
      nickname: profile.nickname,
      studentCode: profile.studentCode,
      hasPin: profile.hasPin,
      progress: profile.progress,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    });
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      throw new Error(DUPLICATE_STUDENT_CREDENTIALS_MSG);
    }
    throw err;
  }

  return profile;
}

export async function rotateKidProfileCredentials(
  uid: string,
  profile: KidProfile,
  options: { nickname?: string; pin: string },
): Promise<KidProfile> {
  const db = requireDb();
  const oldRef = doc(db, 'studentVaults', profile.vaultId);
  const freshSnap = await getDoc(oldRef);
  const freshProfile = freshSnap.exists() ? mapVaultDoc(freshSnap.id, freshSnap.data()) : profile;

  const nextNickname = options.nickname
    ? normalizeNickname(options.nickname)
    : freshProfile.nickname;
  const nextUsername = normalizeStudentUsername(nextNickname);
  const cleanPin = options.pin.trim().replace(/\D/g, '');
  const newVaultId = await computeStudentVaultId(nextUsername, cleanPin);
  const hasPin = Boolean(cleanPin);

  if (
    newVaultId === freshProfile.vaultId &&
    nextNickname === freshProfile.nickname &&
    freshProfile.studentCode === nextUsername
  ) {
    return freshProfile;
  }

  const updatedAt = new Date().toISOString();
  const newRef = doc(db, 'studentVaults', newVaultId);
  const batch = writeBatch(db);
  batch.set(newRef, {
    ownerUid: uid,
    profileId: freshProfile.id,
    nickname: nextNickname,
    studentCode: nextUsername,
    hasPin,
    progress: freshProfile.progress,
    createdAt: freshProfile.createdAt,
    updatedAt,
  });
  batch.delete(oldRef);

  try {
    await batch.commit();
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      throw new Error(DUPLICATE_STUDENT_CREDENTIALS_MSG);
    }
    throw err;
  }

  return {
    ...freshProfile,
    vaultId: newVaultId,
    nickname: nextNickname,
    studentCode: nextUsername,
    hasPin,
    updatedAt,
  };
}

export async function deleteKidProfile(vaultId: string): Promise<void> {
  const db = requireDb();
  await deleteDoc(doc(db, 'studentVaults', vaultId));
}

export async function saveKidProfileProgress(
  vaultId: string,
  progress: ProgressStore,
): Promise<string> {
  const db = requireDb();
  const updatedAt = new Date().toISOString();
  await updateDoc(doc(db, 'studentVaults', vaultId), {
    progress,
    updatedAt,
  });
  return updatedAt;
}
