export type StickerEffectId =
  | 'frogo'
  | 'pepene'
  | 'catel'
  | 'catel-spagat'
  | 'brate-robotice'
  | 'dragon'
  | 'printesa'
  | 'cosmonaut'
  | 'roata';

export type ParticleShape =
  | 'firefly'
  | 'droplet'
  | 'ribbon'
  | 'star'
  | 'spark'
  | 'ember'
  | 'diamond'
  | 'galaxy'
  | 'streak';

export type ParticlePhysics = 'fountain' | 'rise' | 'twinkle' | 'orbitSpark';

export interface EffectParticle {
  tx: string;
  ty: string;
  rot: string;
  delay: string;
  color: string;
  shape: ParticleShape;
  scale: string;
}

export interface StickerEffectConfig {
  id: StickerEffectId;
  effectTitle: string;
  lightSummary: string;
  motionSummary: string;
  glowPrimary: string;
  glowSecondary: string;
  physics: ParticlePhysics;
  particles: EffectParticle[];
}

const EFFECTS_BY_CHARACTER: Record<string, StickerEffectConfig> = {
  'char-frogo-gnom': {
    id: 'frogo',
    effectTitle: 'Magie de pădure & Licurici',
    lightSummary: 'Halou cald verde-smarald, inel de pădure și licurici neon care urcă continuu',
    motionSummary: 'Se ghemuiește elastic, sare sus ca broscuța și aterizează moale',
    glowPrimary: 'rgba(116, 204, 78, 0.5)',
    glowSecondary: 'rgba(245, 207, 90, 0.4)',
    physics: 'rise',
    particles: [
      { tx: '-130px', ty: '-140px', rot: '-24deg', delay: '0ms', color: '#9cf152', shape: 'firefly', scale: '1.2' },
      { tx: '125px', ty: '-150px', rot: '28deg', delay: '220ms', color: '#f5cf5a', shape: 'firefly', scale: '1.25' },
      { tx: '-175px', ty: '-70px', rot: '-40deg', delay: '440ms', color: '#5ce079', shape: 'star', scale: '1.1' },
      { tx: '175px', ty: '-75px', rot: '42deg', delay: '660ms', color: '#f5cf5a', shape: 'firefly', scale: '1.05' },
      { tx: '-90px', ty: '-185px', rot: '18deg', delay: '880ms', color: '#d7f477', shape: 'firefly', scale: '1.15' },
      { tx: '92px', ty: '-182px', rot: '-20deg', delay: '1100ms', color: '#9cf152', shape: 'star', scale: '1' },
      { tx: '-48px', ty: '-155px', rot: '30deg', delay: '1320ms', color: '#f5cf5a', shape: 'firefly', scale: '1.3' },
      { tx: '54px', ty: '-145px', rot: '-35deg', delay: '1540ms', color: '#78d471', shape: 'firefly', scale: '1.1' },
      { tx: '-145px', ty: '25px', rot: '16deg', delay: '1760ms', color: '#f5cf5a', shape: 'firefly', scale: '0.95' },
      { tx: '148px', ty: '20px', rot: '-18deg', delay: '1980ms', color: '#9cf152', shape: 'firefly', scale: '1' },
    ],
  },
  'char-pepene': {
    id: 'pepene',
    effectTitle: 'Sclipire de vară & Stropi suculenți',
    lightSummary: 'Raze rotative coral-mentă și fântână continuă de stropi suculenți',
    motionSummary: 'Legănare amplă „hopa-mitică” pe coaja curbată stânga-dreapta',
    glowPrimary: 'rgba(255, 93, 108, 0.45)',
    glowSecondary: 'rgba(57, 185, 130, 0.38)',
    physics: 'fountain',
    particles: [
      { tx: '-160px', ty: '-135px', rot: '-48deg', delay: '0ms', color: '#ff5d6c', shape: 'droplet', scale: '1.2' },
      { tx: '158px', ty: '-140px', rot: '46deg', delay: '190ms', color: '#39b982', shape: 'droplet', scale: '1.2' },
      { tx: '-195px', ty: '-45px', rot: '-78deg', delay: '380ms', color: '#ff8ea1', shape: 'droplet', scale: '1.1' },
      { tx: '195px', ty: '-40px', rot: '76deg', delay: '570ms', color: '#ff5d6c', shape: 'droplet', scale: '1.15' },
      { tx: '-96px', ty: '-172px', rot: '-22deg', delay: '760ms', color: '#58d68d', shape: 'droplet', scale: '1.15' },
      { tx: '100px', ty: '-168px', rot: '24deg', delay: '950ms', color: '#f5cf5a', shape: 'star', scale: '1.05' },
      { tx: '-135px', ty: '75px', rot: '-125deg', delay: '1140ms', color: '#39b982', shape: 'droplet', scale: '1' },
      { tx: '138px', ty: '72px', rot: '128deg', delay: '1330ms', color: '#ff5d6c', shape: 'droplet', scale: '1.05' },
      { tx: '0px', ty: '-185px', rot: '0deg', delay: '1520ms', color: '#ff5d6c', shape: 'droplet', scale: '1.25' },
      { tx: '-54px', ty: '-125px', rot: '-16deg', delay: '1710ms', color: '#f5cf5a', shape: 'star', scale: '0.95' },
      { tx: '56px', ty: '-122px', rot: '16deg', delay: '1900ms', color: '#ff8ea1', shape: 'droplet', scale: '1' },
    ],
  },
  'char-catel': {
    id: 'catel',
    effectTitle: 'Petrecere cu confetti',
    lightSummary: 'Raze calde de petrecere și ploaie continuă de confetti multicolore',
    motionSummary: 'Țopăieli vesele „zoomie” stânga-dreapta cu coiful înclinat',
    glowPrimary: 'rgba(245, 207, 90, 0.5)',
    glowSecondary: 'rgba(126, 200, 227, 0.4)',
    physics: 'fountain',
    particles: [
      { tx: '-170px', ty: '-138px', rot: '-64deg', delay: '0ms', color: '#f5cf5a', shape: 'star', scale: '1.2' },
      { tx: '168px', ty: '-142px', rot: '62deg', delay: '180ms', color: '#c23b33', shape: 'ribbon', scale: '1.15' },
      { tx: '-200px', ty: '-40px', rot: '-82deg', delay: '360ms', color: '#7ec8e3', shape: 'ribbon', scale: '1.1' },
      { tx: '202px', ty: '-36px', rot: '78deg', delay: '540ms', color: '#2e7d6b', shape: 'star', scale: '1.15' },
      { tx: '-128px', ty: '82px', rot: '-38deg', delay: '720ms', color: '#f09a4a', shape: 'ribbon', scale: '1.05' },
      { tx: '132px', ty: '80px', rot: '42deg', delay: '900ms', color: '#f5cf5a', shape: 'star', scale: '1.1' },
      { tx: '-86px', ty: '-172px', rot: '28deg', delay: '1080ms', color: '#7ec8e3', shape: 'star', scale: '1.05' },
      { tx: '88px', ty: '-170px', rot: '-30deg', delay: '1260ms', color: '#f09a4a', shape: 'ribbon', scale: '1.15' },
      { tx: '0px', ty: '-185px', rot: '18deg', delay: '1440ms', color: '#c23b33', shape: 'star', scale: '1.2' },
      { tx: '-48px', ty: '105px', rot: '50deg', delay: '1620ms', color: '#2e7d6b', shape: 'ribbon', scale: '1' },
      { tx: '52px', ty: '102px', rot: '-48deg', delay: '1800ms', color: '#7ec8e3', shape: 'star', scale: '1' },
    ],
  },
  'char-catel-spagat': {
    id: 'catel-spagat',
    effectTitle: 'Reflectoare de scenă & Tumbe',
    lightSummary: 'Două reflectoare aurii încrucișate + blițuri sclipitoare de scenă',
    motionSummary: 'Salt acrobatic cu tumbă completă 360° și aterizare elastică în șpagat',
    glowPrimary: 'rgba(245, 207, 90, 0.56)',
    glowSecondary: 'rgba(240, 154, 74, 0.42)',
    physics: 'twinkle',
    particles: [
      { tx: '-176px', ty: '-118px', rot: '-45deg', delay: '0ms', color: '#ffe066', shape: 'star', scale: '1.25' },
      { tx: '176px', ty: '-120px', rot: '45deg', delay: '200ms', color: '#ffe066', shape: 'star', scale: '1.25' },
      { tx: '-198px', ty: '24px', rot: '-70deg', delay: '400ms', color: '#f09a4a', shape: 'spark', scale: '1.15' },
      { tx: '198px', ty: '22px', rot: '70deg', delay: '600ms', color: '#f09a4a', shape: 'spark', scale: '1.15' },
      { tx: '-142px', ty: '96px', rot: '-28deg', delay: '800ms', color: '#ffe57f', shape: 'star', scale: '1.1' },
      { tx: '144px', ty: '94px', rot: '28deg', delay: '1000ms', color: '#ffe57f', shape: 'star', scale: '1.1' },
      { tx: '-74px', ty: '-168px', rot: '15deg', delay: '1200ms', color: '#c23b33', shape: 'diamond', scale: '1.05' },
      { tx: '76px', ty: '-166px', rot: '-15deg', delay: '1400ms', color: '#c23b33', shape: 'diamond', scale: '1.05' },
      { tx: '0px', ty: '-184px', rot: '0deg', delay: '1600ms', color: '#f5cf5a', shape: 'star', scale: '1.3' },
      { tx: '0px', ty: '126px', rot: '0deg', delay: '1800ms', color: '#f5cf5a', shape: 'star', scale: '1.05' },
    ],
  },
  'char-brate-robotice': {
    id: 'brate-robotice',
    effectTitle: 'Energie Cyber & Radar',
    lightSummary: '3 unde radar cyan concentrice cu puls electric și scântei pe orbită',
    motionSummary: 'Mișcare hidraulică fluidă și plutire mecanică precisă',
    glowPrimary: 'rgba(14, 165, 233, 0.5)',
    glowSecondary: 'rgba(34, 211, 238, 0.42)',
    physics: 'orbitSpark',
    particles: [
      { tx: '-168px', ty: '-95px', rot: '-26deg', delay: '0ms', color: '#22d3ee', shape: 'spark', scale: '1.25' },
      { tx: '168px', ty: '-95px', rot: '26deg', delay: '210ms', color: '#38bdf8', shape: 'spark', scale: '1.25' },
      { tx: '-192px', ty: '0px', rot: '0deg', delay: '420ms', color: '#0ea5e9', shape: 'streak', scale: '1.2' },
      { tx: '192px', ty: '0px', rot: '180deg', delay: '630ms', color: '#0ea5e9', shape: 'streak', scale: '1.2' },
      { tx: '-142px', ty: '104px', rot: '38deg', delay: '840ms', color: '#22d3ee', shape: 'spark', scale: '1.1' },
      { tx: '142px', ty: '104px', rot: '-38deg', delay: '1050ms', color: '#22d3ee', shape: 'spark', scale: '1.1' },
      { tx: '-88px', ty: '-164px', rot: '-60deg', delay: '1260ms', color: '#60a5fa', shape: 'streak', scale: '1.05' },
      { tx: '88px', ty: '-164px', rot: '60deg', delay: '1470ms', color: '#60a5fa', shape: 'streak', scale: '1.05' },
      { tx: '0px', ty: '-176px', rot: '-90deg', delay: '1680ms', color: '#22d3ee', shape: 'diamond', scale: '1.2' },
      { tx: '0px', ty: '128px', rot: '90deg', delay: '1890ms', color: '#38bdf8', shape: 'diamond', scale: '1.05' },
    ],
  },
  'char-dragon': {
    id: 'dragon',
    effectTitle: 'Aură de jar & Suflare de foc',
    lightSummary: 'Vâlvătaie portocaliu-roșiatică, jet de flăcări din gură și jar care zboară',
    motionSummary: 'Trage aer, se apleacă înainte și suflă o flacără aprinsă cu scântei',
    glowPrimary: 'rgba(255, 102, 26, 0.54)',
    glowSecondary: 'rgba(194, 59, 51, 0.44)',
    physics: 'rise',
    particles: [
      { tx: '-215px', ty: '-28px', rot: '-85deg', delay: '0ms', color: '#ff5d1f', shape: 'ember', scale: '1.3' },
      { tx: '-195px', ty: '-58px', rot: '-65deg', delay: '200ms', color: '#fff078', shape: 'spark', scale: '1.2' },
      { tx: '-205px', ty: '12px', rot: '-95deg', delay: '400ms', color: '#ff8c1a', shape: 'ember', scale: '1.25' },
      { tx: '-175px', ty: '-12px', rot: '-80deg', delay: '600ms', color: '#e63b1c', shape: 'spark', scale: '1.15' },
      { tx: '-165px', ty: '-65px', rot: '-50deg', delay: '800ms', color: '#ffb703', shape: 'ember', scale: '1.1' },
      { tx: '-110px', ty: '-170px', rot: '-18deg', delay: '1000ms', color: '#ff7a2f', shape: 'ember', scale: '1.2' },
      { tx: '115px', ty: '-165px', rot: '20deg', delay: '1200ms', color: '#f5cf5a', shape: 'ember', scale: '1.1' },
      { tx: '-38px', ty: '-180px', rot: '14deg', delay: '1400ms', color: '#ff5d3b', shape: 'spark', scale: '1.05' },
      { tx: '58px', ty: '-156px', rot: '-18deg', delay: '1600ms', color: '#c23b33', shape: 'ember', scale: '1.2' },
      { tx: '145px', ty: '-68px', rot: '26deg', delay: '1800ms', color: '#ff9234', shape: 'ember', scale: '1' },
    ],
  },
  'char-printesa': {
    id: 'printesa',
    effectTitle: 'Praf de stele & Vals regal',
    lightSummary: 'Halou magic violet-roz, coroană rotativă de sclipiri și diamante stelare',
    motionSummary: 'Piruetă 3D de cutie muzicală urmată de o reverență grațioasă',
    glowPrimary: 'rgba(168, 85, 247, 0.48)',
    glowSecondary: 'rgba(244, 114, 182, 0.42)',
    physics: 'twinkle',
    particles: [
      { tx: '-146px', ty: '-124px', rot: '0deg', delay: '0ms', color: '#c084fc', shape: 'diamond', scale: '1.3' },
      { tx: '148px', ty: '-122px', rot: '0deg', delay: '220ms', color: '#f5cf5a', shape: 'diamond', scale: '1.25' },
      { tx: '-176px', ty: '-14px', rot: '15deg', delay: '440ms', color: '#f472b6', shape: 'star', scale: '1.15' },
      { tx: '178px', ty: '-12px', rot: '-15deg', delay: '660ms', color: '#c084fc', shape: 'diamond', scale: '1.2' },
      { tx: '-96px', ty: '-162px', rot: '0deg', delay: '880ms', color: '#f5cf5a', shape: 'diamond', scale: '1.15' },
      { tx: '98px', ty: '-160px', rot: '0deg', delay: '1100ms', color: '#f472b6', shape: 'diamond', scale: '1.2' },
      { tx: '-126px', ty: '86px', rot: '20deg', delay: '1320ms', color: '#c084fc', shape: 'star', scale: '1' },
      { tx: '130px', ty: '84px', rot: '-20deg', delay: '1540ms', color: '#f5cf5a', shape: 'diamond', scale: '1.05' },
      { tx: '0px', ty: '-174px', rot: '0deg', delay: '1760ms', color: '#a855f7', shape: 'diamond', scale: '1.35' },
      { tx: '0px', ty: '124px', rot: '0deg', delay: '1980ms', color: '#f472b6', shape: 'star', scale: '1' },
    ],
  },
  'char-cosmonaut': {
    id: 'cosmonaut',
    effectTitle: 'Scaner spațial & Gravitație zero',
    lightSummary: 'Nebuloasă indigo, rază laser de scanare sus-jos și satelit pe orbită',
    motionSummary: 'Plutire amplă în derivă cosmică (gravitație zero)',
    glowPrimary: 'rgba(79, 124, 246, 0.5)',
    glowSecondary: 'rgba(34, 211, 238, 0.42)',
    physics: 'twinkle',
    particles: [
      { tx: '-162px', ty: '-128px', rot: '0deg', delay: '0ms', color: '#60a5fa', shape: 'galaxy', scale: '1.3' },
      { tx: '164px', ty: '-126px', rot: '0deg', delay: '210ms', color: '#22d3ee', shape: 'galaxy', scale: '1.25' },
      { tx: '-188px', ty: '6px', rot: '15deg', delay: '420ms', color: '#f5cf5a', shape: 'star', scale: '1.1' },
      { tx: '190px', ty: '8px', rot: '-15deg', delay: '630ms', color: '#818cf8', shape: 'galaxy', scale: '1.2' },
      { tx: '-102px', ty: '-166px', rot: '0deg', delay: '840ms', color: '#22d3ee', shape: 'diamond', scale: '1.15' },
      { tx: '106px', ty: '-164px', rot: '0deg', delay: '1050ms', color: '#f5cf5a', shape: 'galaxy', scale: '1.15' },
      { tx: '-140px', ty: '94px', rot: '25deg', delay: '1260ms', color: '#60a5fa', shape: 'galaxy', scale: '1.05' },
      { tx: '142px', ty: '92px', rot: '-25deg', delay: '1470ms', color: '#22d3ee', shape: 'star', scale: '1' },
      { tx: '0px', ty: '-180px', rot: '0deg', delay: '1680ms', color: '#38bdf8', shape: 'galaxy', scale: '1.3' },
      { tx: '0px', ty: '122px', rot: '0deg', delay: '1890ms', color: '#818cf8', shape: 'diamond', scale: '1.05' },
    ],
  },
  'char-roata': {
    id: 'roata',
    effectTitle: 'Spin-to-Win & Scântei turbo',
    lightSummary: 'Inel turbo luminos cu raze rapide și scântei tangențiale continui',
    motionSummary: 'Rotație turbo 1080° cu frânare elastică pe premiu și recul',
    glowPrimary: 'rgba(245, 207, 90, 0.56)',
    glowSecondary: 'rgba(194, 59, 51, 0.4)',
    physics: 'orbitSpark',
    particles: [
      { tx: '-176px', ty: '-98px', rot: '-35deg', delay: '0ms', color: '#f5cf5a', shape: 'streak', scale: '1.25' },
      { tx: '176px', ty: '-98px', rot: '35deg', delay: '180ms', color: '#f09a4a', shape: 'streak', scale: '1.25' },
      { tx: '-198px', ty: '18px', rot: '-85deg', delay: '360ms', color: '#c23b33', shape: 'spark', scale: '1.15' },
      { tx: '198px', ty: '18px', rot: '85deg', delay: '540ms', color: '#f5cf5a', shape: 'spark', scale: '1.15' },
      { tx: '-144px', ty: '108px', rot: '42deg', delay: '720ms', color: '#f09a4a', shape: 'streak', scale: '1.1' },
      { tx: '144px', ty: '108px', rot: '-42deg', delay: '900ms', color: '#7ec8e3', shape: 'streak', scale: '1.1' },
      { tx: '-96px', ty: '-164px', rot: '-62deg', delay: '1080ms', color: '#f5cf5a', shape: 'star', scale: '1.15' },
      { tx: '96px', ty: '-164px', rot: '62deg', delay: '1260ms', color: '#c23b33', shape: 'star', scale: '1.15' },
      { tx: '0px', ty: '-180px', rot: '0deg', delay: '1440ms', color: '#f5cf5a', shape: 'streak', scale: '1.3' },
      { tx: '0px', ty: '132px', rot: '90deg', delay: '1620ms', color: '#f09a4a', shape: 'spark', scale: '1.05' },
    ],
  },
};

export function getStickerEffect(characterId: string): StickerEffectConfig {
  return EFFECTS_BY_CHARACTER[characterId] ?? EFFECTS_BY_CHARACTER['char-catel'];
}
