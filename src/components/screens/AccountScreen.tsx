import { useState, type FormEvent } from 'react';
import { mapFirebaseAuthError, useAuth } from '../../lib/authContext';
import { getCharacterById, getManifest } from '../../lib/content-loader';
import { useNavigation } from '../../lib/navigation';
import {
  normalizeStudentUsername,
  summarizeProfileProgress,
  validateRequiredPin,
  validateStudentUsername,
} from '../../lib/profileUtils';
import { HomeButton } from '../HomeButton';
import { MascotMoment } from '../MascotMoment';
import { PinPad } from '../PinPad';
import type { AccountRole, KidProfile } from '../../types/auth';
import styles from './AccountScreen.module.css';

type AudienceTab = 'student' | 'adult';
type AuthFormMode = 'login' | 'register' | 'forgot';

const AVATAR_PALETTE = ['#c23b33', '#2d7d9a', '#3f7d52', '#b86b24', '#6d5499'];

function initials(name: string): string {
  return name.trim().slice(0, 2).toUpperCase() || '?';
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className={styles.googleIcon}>
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.18 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.02A7.18 7.18 0 0 1 4.65 12c0-.7.13-1.39.38-2.02V6.84H1.03A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.03 5.16l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.03 6.84l4 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function AccountScreen() {
  const navigation = useNavigation();
  const {
    configured,
    loading,
    user,
    account,
    profiles,
    activeProfile,
    isStudentSession,
    studentSessionNotice,
    signInAsStudent,
    clearStudentSessionNotice,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    sendResetEmail,
    saveAccountRole,
    signOutAccount,
    selectProfile,
    clearActiveProfile,
    addProfile,
    renameProfile,
    changeProfilePin,
    removeProfile,
  } = useAuth();

  // Selector elev vs parinte/profesor
  const [audienceTab, setAudienceTab] = useState<AudienceTab>('student');

  // Formular autentificare elev (nume de utilizator + PIN 4 cifre)
  const [studentUsername, setStudentUsername] = useState('');
  const [studentPin, setStudentPin] = useState('');
  const [studentBusy, setStudentBusy] = useState(false);
  const [studentError, setStudentError] = useState<string | null>(null);

  // Formular autentificare adult
  const [authMode, setAuthMode] = useState<AuthFormMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AccountRole>('parent');
  const [displayName, setDisplayName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Selectare profil cu PIN din contul adultului
  const [pinPromptProfile, setPinPromptProfile] = useState<KidProfile | null>(null);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  // Adaugare profil copil/elev
  const [newNickname, setNewNickname] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newProfileError, setNewProfileError] = useState<string | null>(null);
  const [newProfileBusy, setNewProfileBusy] = useState(false);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);

  // Editari per-profil vizibile direct in contul adultului
  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [editingPinValue, setEditingPinValue] = useState('');
  const [editingPinError, setEditingPinError] = useState<string | null>(null);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renamingValue, setRenamingValue] = useState('');
  const [renamingPin, setRenamingPin] = useState('');
  const [renamingError, setRenamingError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const childLabelSingular = account?.role === 'teacher' ? 'elev' : 'copil';

  const previewCharacters = getManifest()
    .sets.slice()
    .sort((a, b) => a.order - b.order)
    .flatMap((entry) => {
      const char = getCharacterById(entry.characterId);
      return char ? [char] : [];
    })
    .slice(0, 3);

  async function handleStudentSubmit(e: FormEvent) {
    e.preventDefault();
    setStudentError(null);
    clearStudentSessionNotice();
    setStudentBusy(true);
    try {
      const res = await signInAsStudent(studentUsername, studentPin);
      if (res.ok) {
        setStudentUsername('');
        setStudentPin('');
        navigation.goHome();
      } else {
        setStudentError(res.error ?? 'Nu am putut verifica numele și PIN-ul.');
      }
    } finally {
      setStudentBusy(false);
    }
  }

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    try {
      if (authMode === 'login') {
        await signInWithEmail(email, password);
      } else if (authMode === 'register') {
        await registerWithEmail(email, password, role, displayName);
      } else {
        await sendResetEmail(email);
        setAuthNotice('Am trimis pe email linkul de resetare a parolei. Verifică și folderul Spam.');
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGoogleLogin() {
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSaveRole(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      await saveAccountRole(role, displayName);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSelectCard(profile: KidProfile) {
    setPinError(null);
    if (profile.hasPin) {
      setPinPromptProfile(profile);
      setPinAttempt('');
      return;
    }
    const res = await selectProfile(profile.id);
    if (res.ok) {
      navigation.goHome();
    } else if (res.error) {
      setPinError(res.error);
    }
  }

  async function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pinPromptProfile) return;
    setPinError(null);
    const res = await selectProfile(pinPromptProfile.id, pinAttempt);
    if (res.ok) {
      setPinPromptProfile(null);
      setPinAttempt('');
      navigation.goHome();
    } else {
      setPinError(res.error ?? 'PIN incorect.');
    }
  }

  async function handleAddProfile(e: FormEvent) {
    e.preventDefault();
    const userErr = validateStudentUsername(newNickname);
    if (userErr) {
      setNewProfileError(userErr);
      return;
    }
    const pinErr = validateRequiredPin(newPin);
    if (pinErr) {
      setNewProfileError(pinErr);
      return;
    }
    setNewProfileError(null);
    setAdminNotice(null);
    setNewProfileBusy(true);
    try {
      const created = await addProfile(newNickname, newPin);
      setNewNickname('');
      setNewPin('');
      setAdminNotice(
        `Profil creat pentru ${created.nickname}! Elevul se poate conecta din „Sunt elev” cu numele „${created.nickname}” și PIN-ul ales.`,
      );
    } catch (err) {
      setNewProfileError(mapFirebaseAuthError(err));
    } finally {
      setNewProfileBusy(false);
    }
  }

  async function handleSaveNewPin(e: FormEvent, profile: KidProfile) {
    e.preventDefault();
    const pinErr = validateRequiredPin(editingPinValue);
    if (pinErr) {
      setEditingPinError(pinErr);
      return;
    }
    setEditingPinError(null);
    setAdminNotice(null);
    setActionBusyId(profile.id);
    try {
      await changeProfilePin(profile.id, editingPinValue);
      setEditingPinId(null);
      setEditingPinValue('');
      setAdminNotice(
        `PIN-ul pentru ${profile.nickname} a fost actualizat. Elevul se poate conecta cu numele „${profile.nickname}” și noul PIN.`,
      );
    } catch (err) {
      setEditingPinError(mapFirebaseAuthError(err));
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleSaveRename(e: FormEvent, profileId: string) {
    e.preventDefault();
    const userErr = validateStudentUsername(renamingValue);
    if (userErr) {
      setRenamingError(userErr);
      return;
    }
    const pinErr = validateRequiredPin(renamingPin);
    if (pinErr) {
      setRenamingError(pinErr);
      return;
    }
    setRenamingError(null);
    setAdminNotice(null);
    setActionBusyId(profileId);
    try {
      await renameProfile(profileId, renamingValue, renamingPin);
      setRenamingId(null);
      setRenamingValue('');
      setRenamingPin('');
      setAdminNotice('Numele de utilizator și PIN-ul profilului au fost actualizate.');
    } catch (err) {
      setRenamingError(mapFirebaseAuthError(err));
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleConfirmDelete(profileId: string) {
    setActionBusyId(profileId);
    setAdminNotice(null);
    try {
      await removeProfile(profileId);
      setConfirmDeleteId(null);
      setAdminNotice('Profilul a fost șters.');
    } finally {
      setActionBusyId(null);
    }
  }

  const showUnauthenticatedSpread = !user || (user.isAnonymous && !isStudentSession);

  return (
    <div className={styles.screen}>
      <div className={styles.topNav}>
        <button type="button" className={styles.backButton} onClick={() => navigation.pop()}>
          ← Înapoi
        </button>
        <HomeButton />
      </div>

      {!configured ? (
        <div className={`${styles.card} ${styles.narrowCard}`}>
          <h1 className={styles.title}>Autentificare neconfigurată</h1>
          <p className={styles.subtitle}>
            Serviciul de conturi și salvare în cloud nu este configurat în acest mediu. Poți
            continua să exersezi în modul vizitator — progresul rămâne salvat pe acest dispozitiv.
          </p>
        </div>
      ) : loading ? (
        <div className={`${styles.card} ${styles.narrowCard}`}>
          <h1 className={styles.title}>Cont și profiluri</h1>
          <p className={styles.subtitle}>Se încarcă datele contului...</p>
        </div>
      ) : showUnauthenticatedSpread ? (
        <div className={styles.authSpread}>
          <aside className={styles.welcomePanel} aria-label="Avantajele contului">
            <p className={styles.welcomeEyebrow}>Caietul familiei și al clasei</p>
            <h2 className={styles.welcomeTitle}>
              Salvează progresul și stickerele pe orice dispozitiv
            </h2>

            <div className={styles.mascotRow}>
              <div className={styles.mascotSlot}>
                <MascotMoment variant="idle" size="companion" />
              </div>
              <p className={styles.speechBubble}>
                Elevii intră simplu cu numele lor și PIN-ul din 4 cifre, fără email!
              </p>
            </div>

            <ul className={styles.benefitsList}>
              <li className={styles.benefitItem}>
                <span className={styles.benefitDot} aria-hidden="true">
                  ✓
                </span>
                <div>
                  <strong>Conectare ușoară cu numele</strong>
                  <p className={styles.benefitDesc}>
                    Elevii nu trebuie să țină minte coduri complicate — folosesc doar numele și
                    PIN-ul din 4 cifre.
                  </p>
                </div>
              </li>
              <li className={styles.benefitItem}>
                <span className={styles.benefitDot} aria-hidden="true">
                  ✓
                </span>
                <div>
                  <strong>Mai mulți elevi într-un cont de adult</strong>
                  <p className={styles.benefitDesc}>
                    Părintele sau profesorul creează profilurile și poate schimba PIN-ul oricărui
                    elev.
                  </p>
                </div>
              </li>
              <li className={styles.benefitItem}>
                <span className={styles.benefitDot} aria-hidden="true">
                  ✓
                </span>
                <div>
                  <strong>Sincronizare automată</strong>
                  <p className={styles.benefitDesc}>
                    Exercițiile rezolvate și stickerele rămân păstrate în siguranță.
                  </p>
                </div>
              </li>
            </ul>

            {previewCharacters.length > 0 && (
              <div className={styles.stickerPreviewStrip}>
                <div className={styles.stickerIcons}>
                  {previewCharacters.map((char) => (
                    <img
                      key={char.id}
                      className={styles.stickerPreviewImg}
                      src={char.celebrationAsset ?? char.avatarAsset}
                      alt=""
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className={styles.stickerCaption}>
                  Stickerele desenate de elevi se deblochează și se salvează automat
                </p>
              </div>
            )}
          </aside>

          <div className={styles.authCard}>
            <div className={styles.audienceTabs} role="tablist" aria-label="Tip utilizator">
              <button
                type="button"
                role="tab"
                aria-selected={audienceTab === 'student'}
                className={audienceTab === 'student' ? styles.audienceTabActive : styles.audienceTab}
                onClick={() => {
                  setAudienceTab('student');
                  setAuthError(null);
                  setAuthNotice(null);
                }}
              >
                Sunt elev
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={audienceTab === 'adult'}
                className={audienceTab === 'adult' ? styles.audienceTabActive : styles.audienceTab}
                onClick={() => {
                  setAudienceTab('adult');
                  setStudentError(null);
                }}
              >
                Părinte / Profesor
              </button>
            </div>

            {audienceTab === 'student' ? (
              <>
                <h1 className={styles.title}>Intră ca elev</h1>
                <p className={styles.subtitle}>
                  Scrie numele tău de utilizator și alege PIN-ul din 4 cifre primit de la părinte
                  sau profesor.
                </p>

                {studentSessionNotice && (
                  <p className={styles.noticeText} role="status">
                    {studentSessionNotice}
                  </p>
                )}

                <form className={styles.form} onSubmit={(e) => void handleStudentSubmit(e)}>
                  <label className={styles.field}>
                    <span className={styles.fieldLabel}>Nume de utilizator</span>
                    <input
                      type="text"
                      required
                      value={studentUsername}
                      onChange={(e) => setStudentUsername(e.target.value)}
                      placeholder="Ex. Pop Dorin"
                      maxLength={30}
                      autoComplete="username"
                    />
                    <span className={styles.fieldHint}>
                      Nu contează literele mari, mici sau diacriticele.
                    </span>
                  </label>

                  <PinPad
                    value={studentPin}
                    onChange={setStudentPin}
                    label="PIN (4 cifre)"
                    disabled={studentBusy}
                    placeholder="4 cifre"
                  />

                  {studentError && (
                    <p className={styles.errorText} role="alert">
                      {studentError}
                    </p>
                  )}

                  <button type="submit" className={styles.primaryButton} disabled={studentBusy}>
                    {studentBusy ? 'Se verifică...' : 'Intră ca elev'}
                  </button>
                </form>

                <p className={styles.privacyNote}>
                  Nu ai încă un profil? Roagă părintele sau profesorul să îți creeze profilul din
                  „Părinte / Profesor”.
                </p>
              </>
            ) : (
              <>
                <h1 className={styles.title}>Intră sau creează un cont</h1>
                <p className={styles.subtitle}>
                  Contul aparține unui părinte sau profesor și păstrează progresul elevilor.
                </p>

                <div className={styles.modeTabs} role="tablist" aria-label="Mod autentificare">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'login'}
                    className={authMode === 'login' ? styles.tabActive : styles.tab}
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                  >
                    Intră în cont
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'register'}
                    className={authMode === 'register' ? styles.tabActive : styles.tab}
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                  >
                    Creează cont
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'forgot'}
                    className={authMode === 'forgot' ? styles.tabActive : styles.tab}
                    onClick={() => {
                      setAuthMode('forgot');
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                  >
                    Ai uitat parola?
                  </button>
                </div>

                {authMode !== 'forgot' && (
                  <>
                    <button
                      type="button"
                      className={styles.googleButton}
                      disabled={authBusy}
                      onClick={() => {
                        void handleGoogleLogin();
                      }}
                    >
                      <GoogleIcon />
                      <span>Continuă cu Google</span>
                    </button>
                    <p className={styles.divider}>
                      <span>sau cu email și parolă</span>
                    </p>
                  </>
                )}

                <form className={styles.form} onSubmit={(e) => void handleAuthSubmit(e)}>
                  {authMode === 'register' && (
                    <>
                      <fieldset className={styles.roleFieldset}>
                        <legend className={styles.fieldLabel}>Cum folosești aplicația?</legend>
                        <div className={styles.roleOptions}>
                          <label
                            className={role === 'parent' ? styles.roleOptionActive : styles.roleOption}
                          >
                            <input
                              type="radio"
                              name="role"
                              value="parent"
                              checked={role === 'parent'}
                              onChange={() => setRole('parent')}
                            />
                            Părinte (pentru copiii mei)
                          </label>
                          <label
                            className={role === 'teacher' ? styles.roleOptionActive : styles.roleOption}
                          >
                            <input
                              type="radio"
                              name="role"
                              value="teacher"
                              checked={role === 'teacher'}
                              onChange={() => setRole('teacher')}
                            />
                            Profesor (pentru elevii mei)
                          </label>
                        </div>
                      </fieldset>
                      <label className={styles.field}>
                        <span className={styles.fieldLabel}>Numele tău (opțional)</span>
                        <input
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Ex. Prof. Ionescu sau Maria"
                          maxLength={80}
                        />
                      </label>
                    </>
                  )}

                  <label className={styles.field}>
                    <span className={styles.fieldLabel}>Email părinte / profesor</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nume@exemplu.ro"
                      autoComplete="email"
                    />
                  </label>

                  {authMode !== 'forgot' && (
                    <label className={styles.field}>
                      <span className={styles.fieldLabel}>
                        Parolă {authMode === 'register' ? '(minim 6 caractere)' : ''}
                      </span>
                      <input
                        type="password"
                        required
                        minLength={authMode === 'register' ? 6 : undefined}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                      />
                    </label>
                  )}

                  {authError && (
                    <p className={styles.errorText} role="alert">
                      {authError}
                    </p>
                  )}
                  {authNotice && (
                    <p className={styles.noticeText} role="status">
                      {authNotice}
                    </p>
                  )}

                  <button type="submit" className={styles.primaryButton} disabled={authBusy}>
                    {authBusy
                      ? 'Se procesează...'
                      : authMode === 'login'
                        ? 'Intră în cont'
                        : authMode === 'register'
                          ? 'Creează contul'
                          : 'Trimite link de resetare'}
                  </button>
                </form>

                <p className={styles.privacyNote}>
                  Copiii nu au nevoie de adresă de email — doar părintele sau profesorul.
                </p>
              </>
            )}
          </div>
        </div>
      ) : isStudentSession && activeProfile ? (
        <div className={`${styles.card} ${styles.narrowCard}`}>
          {(() => {
            const summary = summarizeProfileProgress(activeProfile.progress);
            return (
              <>
                <h1 className={styles.title}>Salut, {activeProfile.nickname}!</h1>
                <p className={styles.subtitle}>
                  Ești conectat pe profilul tău. Progresul și stickerele se salvează automat în
                  cloud.
                </p>
                <div className={styles.studentInfoBox}>
                  <span className={styles.codePill}>
                    Nume de utilizator: {activeProfile.nickname}
                  </span>
                  <span className={styles.profileStats}>
                    {summary.completedSets} / {summary.totalSets} seturi •{' '}
                    {summary.unlockedStickers} / {summary.totalStickers} stickere
                  </span>
                </div>
                <div className={styles.studentActions}>
                  <button
                    type="button"
                    className={styles.primaryButton}
                    onClick={() => navigation.goHome()}
                  >
                    Continuă exercițiile
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => {
                      void signOutAccount();
                    }}
                  >
                    Ieși din profil
                  </button>
                </div>
                <p className={styles.helperText}>
                  Pentru a schimba numele, a reseta PIN-ul sau a șterge profilul, roagă părintele
                  sau profesorul să intre din contul „Părinte / Profesor”.
                </p>
              </>
            );
          })()}
        </div>
      ) : !account ? (
        <div className={`${styles.card} ${styles.narrowCard}`}>
          <h1 className={styles.title}>Bine ai venit!</h1>
          <p className={styles.subtitle}>
            Alege rolul contului pentru <strong>{user.email}</strong> ca să știm cum să afișăm
            profilurile.
          </p>
          <form className={styles.form} onSubmit={(e) => void handleSaveRole(e)}>
            <fieldset className={styles.roleFieldset}>
              <legend className={styles.fieldLabel}>Tip de cont</legend>
              <div className={styles.roleOptions}>
                <label className={role === 'parent' ? styles.roleOptionActive : styles.roleOption}>
                  <input
                    type="radio"
                    name="roleSetup"
                    value="parent"
                    checked={role === 'parent'}
                    onChange={() => setRole('parent')}
                  />
                  Părinte
                </label>
                <label className={role === 'teacher' ? styles.roleOptionActive : styles.roleOption}>
                  <input
                    type="radio"
                    name="roleSetup"
                    value="teacher"
                    checked={role === 'teacher'}
                    onChange={() => setRole('teacher')}
                  />
                  Profesor
                </label>
              </div>
            </fieldset>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Numele tău (opțional)</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={user.displayName ?? 'Ex. Prof. Popescu'}
                maxLength={80}
              />
            </label>
            {authError && (
              <p className={styles.errorText} role="alert">
                {authError}
              </p>
            )}
            <button type="submit" className={styles.primaryButton} disabled={authBusy}>
              {authBusy ? 'Se salvează...' : 'Continuă'}
            </button>
          </form>
        </div>
      ) : (
        <div className={`${styles.card} ${styles.profilesContainer}`}>
          <div className={styles.accountHeader}>
            <div>
              <h1 className={styles.title}>
                {account.role === 'teacher' ? 'Elevii mei' : 'Copiii mei'}
              </h1>
              <p className={styles.subtitle}>
                Cont: <strong>{user.email}</strong>
                {account.displayName ? ` (${account.displayName})` : ''}
              </p>
            </div>
            <div className={styles.headerActions}>
              {activeProfile && (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={clearActiveProfile}
                >
                  Revino la vizitator
                </button>
              )}
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => {
                  void signOutAccount();
                }}
              >
                Ieși din cont
              </button>
            </div>
          </div>

          {activeProfile && (
            <div className={styles.activeBanner} role="region" aria-label="Profil activ">
              <p className={styles.activeBannerText}>
                Profil activ: <strong>{activeProfile.nickname}</strong>
              </p>
              <div className={styles.activeBannerActions}>
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => navigation.goHome()}
                >
                  Continuă exercițiile
                </button>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={clearActiveProfile}
                >
                  Schimbă elevul
                </button>
              </div>
            </div>
          )}

          {adminNotice && (
            <p className={styles.adminNoticeText} role="status">
              {adminNotice}
            </p>
          )}

          {profiles.length > 0 && (
            <section className={styles.profileSection} aria-label="Cine exersează acum">
              <h2 className={styles.sectionTitle}>Cine exersează acum?</h2>
              <div className={styles.profileGrid}>
                {profiles.map((profile, index) => {
                  const summary = summarizeProfileProgress(profile.progress);
                  const isActive = activeProfile?.id === profile.id;
                  const isBusy = actionBusyId === profile.id;
                  const avatarColor = AVATAR_PALETTE[index % AVATAR_PALETTE.length];
                  const readyForUsernameLogin =
                    profile.hasPin &&
                    profile.studentCode === normalizeStudentUsername(profile.nickname);

                  return (
                    <div
                      key={profile.id}
                      className={isActive ? styles.profileCardActive : styles.profileCard}
                    >
                      <button
                        type="button"
                        className={styles.profileSelectArea}
                        onClick={() => void handleSelectCard(profile)}
                      >
                        <span
                          className={styles.profileInitials}
                          style={{ backgroundColor: avatarColor }}
                          aria-hidden="true"
                        >
                          {initials(profile.nickname)}
                        </span>
                        <span className={styles.profileMeta}>
                          <span className={styles.profileNameRow}>
                            <span className={styles.profileName}>{profile.nickname}</span>
                            <span className={styles.pinPill}>
                              {profile.hasPin ? 'Cu PIN' : 'Fără PIN'}
                            </span>
                            {isActive && <span className={styles.activePill}>Activ</span>}
                          </span>
                          <span className={styles.profileStats}>
                            {summary.completedSets} / {summary.totalSets} seturi •{' '}
                            {summary.unlockedStickers} / {summary.totalStickers} stickere
                          </span>
                        </span>
                      </button>

                      <div className={styles.codeRow}>
                        {readyForUsernameLogin ? (
                          <span className={styles.loginHint}>
                            Conectare elev: <strong>{profile.nickname}</strong> + PIN
                          </span>
                        ) : (
                          <span className={styles.upgradeHint}>
                            Apasă „Resetează PIN” pentru a activa conectarea elevului cu numele
                          </span>
                        )}
                      </div>

                      <div className={styles.adminControls}>
                        <div className={styles.adminButtonsRow}>
                          <button
                            type="button"
                            className={styles.smallButton}
                            disabled={isBusy}
                            onClick={() => {
                              setEditingPinId(editingPinId === profile.id ? null : profile.id);
                              setEditingPinValue('');
                              setEditingPinError(null);
                              setRenamingId(null);
                              setConfirmDeleteId(null);
                            }}
                          >
                            Resetează PIN
                          </button>
                          <button
                            type="button"
                            className={styles.smallButton}
                            disabled={isBusy}
                            onClick={() => {
                              setRenamingId(renamingId === profile.id ? null : profile.id);
                              setRenamingValue(profile.nickname);
                              setRenamingPin('');
                              setRenamingError(null);
                              setEditingPinId(null);
                              setConfirmDeleteId(null);
                            }}
                          >
                            Editează numele
                          </button>
                          <button
                            type="button"
                            className={styles.dangerButton}
                            disabled={isBusy}
                            onClick={() => {
                              setConfirmDeleteId(
                                confirmDeleteId === profile.id ? null : profile.id,
                              );
                              setEditingPinId(null);
                              setRenamingId(null);
                            }}
                          >
                            Șterge profilul
                          </button>
                        </div>

                        {editingPinId === profile.id && (
                          <form
                            className={styles.subForm}
                            onSubmit={(e) => void handleSaveNewPin(e, profile)}
                          >
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={editingPinValue}
                              onChange={(e) =>
                                setEditingPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))
                              }
                              placeholder="PIN nou (4 cifre)"
                              aria-label={`PIN nou pentru ${profile.nickname}`}
                            />
                            <button
                              type="submit"
                              className={styles.primaryButton}
                              disabled={isBusy}
                            >
                              Salvează PIN
                            </button>
                            <button
                              type="button"
                              className={styles.secondaryButton}
                              onClick={() => setEditingPinId(null)}
                            >
                              Anulează
                            </button>
                            {editingPinError && (
                              <p className={styles.errorText} role="alert">
                                {editingPinError}
                              </p>
                            )}
                          </form>
                        )}

                        {renamingId === profile.id && (
                          <form
                            className={styles.subForm}
                            onSubmit={(e) => void handleSaveRename(e, profile.id)}
                          >
                            <input
                              type="text"
                              maxLength={30}
                              value={renamingValue}
                              onChange={(e) => setRenamingValue(e.target.value)}
                              placeholder="Nume de utilizator nou"
                              aria-label={`Nume nou pentru ${profile.nickname}`}
                            />
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={renamingPin}
                              onChange={(e) =>
                                setRenamingPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                              }
                              placeholder="PIN (4 cifre)"
                              aria-label={`PIN la redenumire pentru ${profile.nickname}`}
                            />
                            <button
                              type="submit"
                              className={styles.primaryButton}
                              disabled={isBusy}
                            >
                              Salvează
                            </button>
                            <button
                              type="button"
                              className={styles.secondaryButton}
                              onClick={() => setRenamingId(null)}
                            >
                              Anulează
                            </button>
                            {renamingError && (
                              <p className={styles.errorText} role="alert">
                                {renamingError}
                              </p>
                            )}
                          </form>
                        )}

                        {confirmDeleteId === profile.id && (
                          <div className={styles.confirmBox}>
                            <p className={styles.helperText}>
                              Sigur ștergi profilul „{profile.nickname}” și progresul lui?
                            </p>
                            <div className={styles.adminButtonsRow}>
                              <button
                                type="button"
                                className={styles.dangerButton}
                                disabled={isBusy}
                                onClick={() => void handleConfirmDelete(profile.id)}
                              >
                                Da, șterge
                              </button>
                              <button
                                type="button"
                                className={styles.secondaryButton}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Anulează
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {pinPromptProfile && (
                <form className={styles.pinBox} onSubmit={(e) => void handlePinSubmit(e)}>
                  <h3 className={styles.subTitle}>
                    Introdu PIN-ul pentru {pinPromptProfile.nickname}
                  </h3>
                  <PinPad
                    value={pinAttempt}
                    onChange={setPinAttempt}
                    label={`PIN pentru ${pinPromptProfile.nickname}`}
                    placeholder="4 cifre"
                  />
                  <div className={styles.inlineForm}>
                    <button type="submit" className={styles.primaryButton}>
                      Intră
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={() => {
                        setPinPromptProfile(null);
                        setPinError(null);
                      }}
                    >
                      Anulează
                    </button>
                  </div>
                  <p className={styles.helperText}>
                    Ai uitat PIN-ul? Părintele sau profesorul îl poate reseta cu butonul „Resetează
                    PIN” de pe cardul elevului.
                  </p>
                  {pinError && (
                    <p className={styles.errorText} role="alert">
                      {pinError}
                    </p>
                  )}
                </form>
              )}
            </section>
          )}

          <section className={styles.addSection} aria-label="Adaugă profil">
            <h2 className={styles.sectionTitle}>
              {profiles.length === 0
                ? `Adaugă primul ${childLabelSingular}`
                : `Adaugă un ${childLabelSingular} nou`}
            </h2>
            <form className={styles.form} onSubmit={(e) => void handleAddProfile(e)}>
              <div className={styles.addGrid}>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Nume de utilizator (elev)</span>
                  <input
                    type="text"
                    value={newNickname}
                    onChange={(e) => setNewNickname(e.target.value)}
                    placeholder="Ex. Pop Dorin sau Andrei 5A"
                    maxLength={30}
                  />
                </label>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>PIN (4 cifre, obligatoriu)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="Ex. 1234"
                  />
                </label>
              </div>
              {newProfileError && (
                <p className={styles.errorText} role="alert">
                  {newProfileError}
                </p>
              )}
              <button type="submit" className={styles.primaryButton} disabled={newProfileBusy}>
                {newProfileBusy ? 'Se adaugă...' : `Adaugă ${childLabelSingular}`}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
