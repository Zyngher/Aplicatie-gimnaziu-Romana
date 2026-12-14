import { useState, type CSSProperties } from 'react';
import { getManifest } from '../../lib/content-loader';
import { getStickerCollection } from '../../lib/stickerCollection';
import { LongPressEmoteOverlay } from '../LongPressEmoteOverlay';
import { PinPad } from '../PinPad';
import styles from './SessionShowcase.module.css';

type CSSVars = CSSProperties & Record<`--${string}`, string>;

export function SessionShowcase() {
  const manifest = getManifest();
  const stickers = getStickerCollection();
  const allStickerIds = stickers.map((item) => item.character.id);

  const [bouncingId, setBouncingId] = useState<string | null>(null);
  const [bounceCount, setBounceCount] = useState(0);
  const [demoPin, setDemoPin] = useState('12');

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.topRow}>
          <span className={styles.devPill}>Prezentare interactivă · Mod dev local</span>
          <nav className={styles.quickLinks} aria-label="Linkuri rapide de test">
            <a className={styles.primaryLink} href="/?demo=set1">
              Mod demo (toate cele {stickers.length} stickere) →
            </a>
            <a className={styles.secondaryLink} href="/?preview=efecte">
              Efecte unice (9/9)
            </a>
            <a className={styles.secondaryLink} href="/?preview=animatii">
              Atelier animații
            </a>
            <a className={styles.secondaryLink} href="/">
              Deschide aplicația
            </a>
          </nav>
        </div>

        <h1 className={styles.title}>Dascăl în acțiune — Prezentarea lucrărilor realizate</h1>
        <p className={styles.subtitle}>
          Tot ce am construit și verificat împreună în această sesiune, adunat într-o singură pagină interactivă.
        </p>

        <div className={styles.kpiGrid}>
          <div className={styles.kpiCard}>
            <span className={styles.kpiNumber}>{stickers.length}</span>
            <span className={styles.kpiLabel}>stickere transparente din desenele elevilor</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiNumber}>{manifest.sets.length}</span>
            <span className={styles.kpiLabel}>seturi Ortograme + Sinonime și Antonime</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiNumber}>Firebase $0</span>
            <span className={styles.kpiLabel}>Auth + Firestore + reguli live (plan Spark)</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiNumber}>227 / 227</span>
            <span className={styles.kpiLabel}>teste automate verzi (35 fișiere verificat)</span>
          </div>
        </div>
      </header>

      <section className={styles.section} aria-labelledby="sec-stickers">
        <div className={styles.sectionHead}>
          <div>
            <h2 id="sec-stickers" className={styles.sectionTitle}>
              1. Galeria celor {stickers.length} stickere din desenele elevilor
            </h2>
            <p className={styles.sectionDesc}>
              Decupate cu fundal transparent real (RGBA), fără pătrat alb și fără chenar. Apasă pe orice personaj ca să sară!
            </p>
          </div>
        </div>

        <p className={styles.calloutTip}>
          <strong>Încearcă chiar aici:</strong> Ține apăsat (~0,5s) pe spațiul liber al paginii (cu mouse-ul sau degetul) ca să deschizi roata radială cu toate cele {stickers.length} emote-uri libere!
        </p>

        <div className={styles.stickerGrid}>
          {stickers.map((item, idx) => {
            const isBouncing = bouncingId === item.character.id;
            return (
              <button
                key={item.character.id}
                type="button"
                className={styles.stickerCard}
                style={{ '--card-theme': item.character.themeColorHex } as CSSVars}
                onClick={() => {
                  setBouncingId(item.character.id);
                  setBounceCount((c) => c + 1);
                }}
              >
                <span className={styles.setTag}>Setul {idx + 1}</span>
                <img
                  key={isBouncing ? `${item.character.id}-${bounceCount}` : item.character.id}
                  className={
                    isBouncing ? `${styles.stickerImg} ${styles.stickerImgBounce}` : styles.stickerImg
                  }
                  src={item.character.celebrationAsset ?? item.character.avatarAsset}
                  alt={item.character.name}
                />
                <span className={styles.stickerName}>{item.character.name}</span>
                <span className={styles.stickerSet}>{item.setTitle}</span>
                <span className={styles.stickerTagline}>„{item.character.tagline}”</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="sec-auth">
        <div className={styles.sectionHead}>
          <div>
            <h2 id="sec-auth" className={styles.sectionTitle}>
              2. Autentificare elevi, părinți / profesori și sincronizare cloud
            </h2>
            <p className={styles.sectionDesc}>
              Conturi gratuite pe Firebase Spark (`dascalinactiune`), cu profiluri multiple pe același cont și pad numeric tactil pentru copii.
            </p>
          </div>
        </div>

        <div className={styles.twoCol}>
          <div className={styles.infoCard}>
            <h3 className={styles.cardTitle}>Ce funcționează deja</h3>
            <ul className={styles.checkList}>
              <li>
                <strong>Conectare directă pentru elevi („Sunt elev”):</strong> fără email — intră cu{' '}
                <em>Nume de utilizator</em> (insensibil la majuscule, spații și diacritice românești) + PIN din 4 cifre.
              </li>
              <li>
                <strong>Cont Părinte / Profesor:</strong> conectare cu <em>Email și parolă</em>, <em>Google Sign-In</em> și resetare parolă.
              </li>
              <li>
                <strong>Administrare directă a profilurilor:</strong> butoane vizibile pe fiecare card pentru{' '}
                <em>Adaugă elev</em>, <em>Resetează PIN</em>, <em>Editează numele</em> și <em>Șterge profilul</em>.
              </li>
              <li>
                <strong>Progres izolat și îmbinare vizitator:</strong> progresul de vizitator nu se amestecă și poate fi transferat pe profil cu un clic.
              </li>
              <li>
                <strong>Securitate Firestore publicată live:</strong> reguli stricte pe `users/&#123;uid&#125;` și `studentVaults/&#123;vaultId&#125;` (SHA-256).
              </li>
            </ul>
          </div>

          <div className={styles.demoPadCard} data-emote-ignore="true">
            <h3 className={styles.cardTitle}>Demo interactiv: Pad virtual PIN</h3>
            <p className={styles.padSub}>Apasă tastele ca pe tabletă sau telefon:</p>
            <PinPad value={demoPin} onChange={setDemoPin} label="PIN de probă (4 cifre)" />
            <p className={styles.pinReadout}>
              PIN introdus acum: <strong>{demoPin || 'gol'}</strong> ({demoPin.length} / 4 cifre)
            </p>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="sec-ux">
        <div className={styles.sectionHead}>
          <div>
            <h2 id="sec-ux" className={styles.sectionTitle}>
              3. Design caiet, scalare pe ecran mare & telefon mobil, calitate și conținut
            </h2>
          </div>
        </div>

        <div className={styles.threeCol}>
          <article className={styles.featureCard}>
            <h3 className={styles.cardTitle}>Desktop 1600px + Birou ilustrat</h3>
            <p className={styles.cardText}>
              Foaia de caiet se scalează până la <code>1600px</code> peste fundalul ilustrat de birou
              (<code>desk-doodles.jpg</code>), iar Matilda rămâne integrată în interiorul paginii pentru amestec curat.
            </p>
          </article>

          <article className={styles.featureCard}>
            <h3 className={styles.cardTitle}>Optimizat pentru telefon mobil</h3>
            <p className={styles.cardText}>
              Margini compacte sub <code>600px</code>, grile pe o coloană, butoane minim <code>44×44px</code>, text
              <code>16px</code> pe inputuri (fără zoom iOS) și zero scroll orizontal (<code>overflow-x: clip</code>).
            </p>
          </article>

          <article className={styles.featureCard}>
            <h3 className={styles.cardTitle}>Animații libere & DOOM3 curat</h3>
            <p className={styles.cardText}>
              Sărbătorire fără chenar cu raze aurii, 18 confetti și ștampilă „Bravo!” animată, reacții cu scântei la
              exerciții, plus perechi ortografice revizuite conform DOOM3 (Seturile 11, 13 și 16) și contrast WCAG AA.
            </p>
          </article>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="sec-status">
        <div className={styles.sectionHead}>
          <div>
            <h2 id="sec-status" className={styles.sectionTitle}>
              4. Unde ne aflăm & ce rămâne pentru publicarea pe dascalinactiune.ro
            </h2>
          </div>
        </div>

        <div className={styles.statusBox}>
          <p className={styles.statusLead}>
            Toate modificările sunt salvate și verificate local în <code>Desktop\dascalinactiune</code> (folderul vechi
            din <code>D:\EvaluareaRO</code> a rămas neatins).
          </p>
          <ol className={styles.stepList}>
            <li>
              <strong>Commit & push pe GitHub:</strong> când confirmi că totul arată cum vrei, urcăm codul în repository-ul
              conectat la Hostinger.
            </li>
            <li>
              <strong>Domeniu autorizat în Firebase:</strong> adaugi <code>dascalinactiune.ro</code> în{' '}
              <em>Firebase Console → Authentication → Settings → Authorized domains</em>.
            </li>
            <li>
              <strong>Variabile de mediu pe Hostinger:</strong> setezi cheile <code>VITE_FIREBASE_*</code> în setările de
              build (aceleași din <code>.env.local</code>) ca autentificarea să funcționeze și pe site-ul live.
            </li>
          </ol>
        </div>
      </section>

      <LongPressEmoteOverlay unlockedOverrideIds={allStickerIds} />
    </div>
  );
}
