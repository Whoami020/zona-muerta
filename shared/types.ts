import {
  DEFENSES,
  DEFENSE_LIST,
  UPGRADES,
  UPGRADE_LIST,
  WEAPONS,
  WEAPON_LIST,
  type DefenseKind,
  type DefenseTypeId,
  type UpgradeId,
  type WeaponCategory,
  type WeaponDef,
  type WeaponId,
  type WeaponSpecial,
} from './catalog.ts';
import type { PlayerAppearance } from './cosmetics.ts';
import type {
  ChallengeModId,
  MiniMissionState,
  PerkId,
  PetId,
  PlayerClassId,
  StreakModId,
} from './features.ts';

export {
  DEFENSES,
  DEFENSE_LIST,
  UPGRADES,
  UPGRADE_LIST,
  WEAPONS,
  WEAPON_LIST,
  type DefenseKind,
  type DefenseTypeId,
  type UpgradeId,
  type WeaponCategory,
  type WeaponDef,
  type WeaponId,
  type WeaponSpecial,
};

export type GamePhase =
  | 'lobby'
  | 'playing'
  | 'wave_intermission'
  | 'extraction'
  | 'victory'
  | 'game_over';

export type GameMode = 'survival' | 'extraction' | 'campaign' | 'horde';

export type MapId = 'plaza' | 'metro' | 'hospital' | 'bosque' | 'laboratorio' | 'puerto';

export type ZombieType = 'walker' | 'runner' | 'brute' | 'spitter';

export type EliteMutation =
  | 'explosive'
  | 'reflective'
  | 'invisible'
  | 'toxic'
  | 'vampiric'
  | 'electric';

export interface EliteMutationDef {
  id: EliteMutation;
  name: string;
  shortLabel: string;
  color: string;
  accent: string;
  hpMult: number;
  speedMult: number;
  scoreMult: number;
  dropBonus: number;
}

export const ELITE_MUTATIONS: Record<EliteMutation, EliteMutationDef> = {
  explosive: {
    id: 'explosive',
    name: 'Explosivo',
    shortLabel: 'BOOM',
    color: '#f97316',
    accent: '#fef08a',
    hpMult: 1.15,
    speedMult: 1.08,
    scoreMult: 1.8,
    dropBonus: 0.15,
  },
  reflective: {
    id: 'reflective',
    name: 'Reflectante',
    shortLabel: 'ESPEJO',
    color: '#38bdf8',
    accent: '#e0f2fe',
    hpMult: 1.55,
    speedMult: 0.96,
    scoreMult: 2.1,
    dropBonus: 0.2,
  },
  invisible: {
    id: 'invisible',
    name: 'Acechador',
    shortLabel: 'SOMBRA',
    color: '#a855f7',
    accent: '#f0abfc',
    hpMult: 1.2,
    speedMult: 1.14,
    scoreMult: 2.0,
    dropBonus: 0.18,
  },
  toxic: {
    id: 'toxic',
    name: 'Tóxico',
    shortLabel: 'ÁCIDO',
    color: '#84cc16',
    accent: '#ecfccb',
    hpMult: 1.25,
    speedMult: 1.0,
    scoreMult: 1.85,
    dropBonus: 0.16,
  },
  vampiric: {
    id: 'vampiric',
    name: 'Vampírico',
    shortLabel: 'VAMPIRO',
    color: '#ef4444',
    accent: '#fecaca',
    hpMult: 1.35,
    speedMult: 1.06,
    scoreMult: 2.05,
    dropBonus: 0.18,
  },
  electric: {
    id: 'electric',
    name: 'Sobrecargado',
    shortLabel: 'VOLTIO',
    color: '#facc15',
    accent: '#fef9c3',
    hpMult: 1.2,
    speedMult: 1.18,
    scoreMult: 1.95,
    dropBonus: 0.16,
  },
};

export const ELITE_MUTATION_ORDER: EliteMutation[] = [
  'explosive',
  'reflective',
  'invisible',
  'toxic',
  'vampiric',
  'electric',
];

export const HORDE_MUTATION_INTERVAL = 5;

export type BossType =
  | 'titan'
  | 'acid_queen'
  | 'necromancer'
  | 'cyborg'
  | 'pyro_lord'
  | 'cryo_goliath'
  | 'shadow_stalker'
  | 'plague_doctor'
  | 'volt_warden'
  | 'void_overlord';

export const BOSS_ORDER: BossType[] = [
  'titan',
  'acid_queen',
  'pyro_lord',
  'necromancer',
  'cryo_goliath',
  'cyborg',
  'shadow_stalker',
  'plague_doctor',
  'volt_warden',
  'void_overlord',
];

export const BOSS_NAMES: Record<BossType, string> = {
  titan: 'CARNICERO TITÁN',
  acid_queen: 'REINA ÁCIDA',
  necromancer: 'NECRO-INVOCADOR',
  cyborg: 'COLOSO CIBERNÉTICO',
  pyro_lord: 'SEÑOR ÍGNEO',
  cryo_goliath: 'GOLIAT CRIOGÉNICO',
  shadow_stalker: 'ACECHADOR SOMBRÍO',
  plague_doctor: 'DOCTOR PLAGA',
  volt_warden: 'CENTINELA VOLTIO',
  void_overlord: 'SEÑOR DEL VACÍO',
};

export type PickupType = 'medkit' | 'ammo' | 'emp' | 'weapon';

export interface RectObstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'wall'
    | 'car_police'
    | 'car_taxi'
    | 'ambulance'
    | 'barrier'
    | 'sandbag'
    | 'crate'
    | 'fountain'
    | 'train_car'
    | 'pillar'
    | 'kiosk'
    | 'tree'
    | 'vat'
    | 'container';
  blocksBullets: boolean;
  label?: string;
  color?: string;
}

export interface LampPost {
  x: number;
  y: number;
  radius: number;
  color: string;
  flicker?: boolean;
}

export interface SpawnPoint {
  x: number;
  y: number;
}

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  groundBase: string;
  mysteryBoxPos: SpawnPoint;
  shopPos: SpawnPoint;
  extractionPos: SpawnPoint;
  obstacles: RectObstacle[];
  lamps: LampPost[];
  playerSpawns: SpawnPoint[];
  zombieSpawns: SpawnPoint[];
}

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 768;

export const MAPS: Record<MapId, MapDef> = {
  plaza: {
    id: 'plaza',
    name: 'Plaza Central',
    subtitle: 'Intersección nocturna con patrullas y barricadas',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    groundBase: '#191e26',
    mysteryBoxPos: { x: 455, y: 384 },
    shopPos: { x: 825, y: 384 },
    extractionPos: { x: 640, y: 120 },
    obstacles: [
      { id: 'n1', x: 0, y: 0, w: 460, h: 46, kind: 'wall', blocksBullets: true },
      { id: 'n2', x: 560, y: 0, w: 160, h: 46, kind: 'kiosk', blocksBullets: true, label: 'FARMACIA' },
      { id: 'n3', x: 820, y: 0, w: 460, h: 46, kind: 'wall', blocksBullets: true },
      { id: 's1', x: 0, y: WORLD_HEIGHT - 36, w: 500, h: 36, kind: 'wall', blocksBullets: true },
      { id: 's2', x: 780, y: WORLD_HEIGHT - 36, w: 500, h: 36, kind: 'wall', blocksBullets: true },
      { id: 'w1', x: 0, y: 0, w: 36, h: 250, kind: 'wall', blocksBullets: true },
      { id: 'w2', x: 0, y: 470, w: 36, h: WORLD_HEIGHT - 470, kind: 'wall', blocksBullets: true },
      { id: 'e1', x: WORLD_WIDTH - 36, y: 0, w: 36, h: 250, kind: 'wall', blocksBullets: true },
      { id: 'e2', x: WORLD_WIDTH - 36, y: 470, w: 36, h: WORLD_HEIGHT - 470, kind: 'wall', blocksBullets: true },
      { id: 'fnt', x: 586, y: 334, w: 108, h: 96, kind: 'fountain', blocksBullets: true },
      { id: 'car1', x: 230, y: 195, w: 112, h: 52, kind: 'car_police', blocksBullets: true },
      { id: 'car2', x: 930, y: 500, w: 112, h: 52, kind: 'car_taxi', blocksBullets: true },
      { id: 'car3', x: 910, y: 185, w: 108, h: 52, kind: 'car_police', blocksBullets: true },
      { id: 'bar1', x: 420, y: 230, w: 74, h: 20, kind: 'barrier', blocksBullets: false },
      { id: 'bar2', x: 776, y: 515, w: 74, h: 20, kind: 'barrier', blocksBullets: false },
      { id: 'sb1', x: 260, y: 500, w: 88, h: 24, kind: 'sandbag', blocksBullets: false },
      { id: 'sb2', x: 260, y: 524, w: 24, h: 64, kind: 'sandbag', blocksBullets: false },
      { id: 'cr1', x: 1050, y: 340, w: 46, h: 46, kind: 'crate', blocksBullets: true },
      { id: 'cr2', x: 170, y: 350, w: 46, h: 46, kind: 'crate', blocksBullets: true },
      { id: 'bar3', x: 590, y: 604, w: 96, h: 18, kind: 'barrier', blocksBullets: false },
    ],
    lamps: [
      { x: 170, y: 155, radius: 175, color: 'rgba(245, 166, 66, 0.24)' },
      { x: 640, y: 290, radius: 220, color: 'rgba(255, 194, 102, 0.25)' },
      { x: 1110, y: 165, radius: 175, color: 'rgba(245, 166, 66, 0.22)' },
      { x: 180, y: 580, radius: 180, color: 'rgba(245, 166, 66, 0.20)', flicker: true },
      { x: 640, y: 520, radius: 185, color: 'rgba(245, 166, 66, 0.21)' },
      { x: 1090, y: 585, radius: 180, color: 'rgba(245, 166, 66, 0.20)' },
    ],
    playerSpawns: [
      { x: 525, y: 382 },
      { x: 755, y: 382 },
      { x: 640, y: 478 },
      { x: 640, y: 270 },
    ],
    zombieSpawns: [
      { x: 510, y: 18 },
      { x: 770, y: 18 },
      { x: 640, y: WORLD_HEIGHT - 16 },
      { x: 550, y: WORLD_HEIGHT - 16 },
      { x: 730, y: WORLD_HEIGHT - 16 },
      { x: 16, y: 310 },
      { x: 16, y: 410 },
      { x: WORLD_WIDTH - 16, y: 310 },
      { x: WORLD_WIDTH - 16, y: 410 },
    ],
  },
  metro: {
    id: 'metro',
    name: 'Estación Metro',
    subtitle: 'Andén subterráneo con vagones varados',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    groundBase: '#181c22',
    mysteryBoxPos: { x: 400, y: 384 },
    shopPos: { x: 880, y: 384 },
    extractionPos: { x: 640, y: 650 },
    obstacles: [
      { id: 'mt1', x: 0, y: 0, w: 360, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'mt2', x: 500, y: 0, w: 280, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'mt3', x: 920, y: 0, w: 360, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'mb1', x: 0, y: WORLD_HEIGHT - 42, w: 360, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'mb2', x: 500, y: WORLD_HEIGHT - 42, w: 280, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'mb3', x: 920, y: WORLD_HEIGHT - 42, w: 360, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'ml1', x: 0, y: 0, w: 38, h: 270, kind: 'wall', blocksBullets: true },
      { id: 'ml2', x: 0, y: 498, w: 38, h: 270, kind: 'wall', blocksBullets: true },
      { id: 'mr1', x: WORLD_WIDTH - 38, y: 0, w: 38, h: 270, kind: 'wall', blocksBullets: true },
      { id: 'mr2', x: WORLD_WIDTH - 38, y: 498, w: 38, h: 270, kind: 'wall', blocksBullets: true },
      { id: 'tr1', x: 185, y: 180, w: 270, h: 68, kind: 'train_car', blocksBullets: true },
      { id: 'tr2', x: 825, y: 180, w: 270, h: 68, kind: 'train_car', blocksBullets: true },
      { id: 'tr3', x: 185, y: 520, w: 270, h: 68, kind: 'train_car', blocksBullets: true },
      { id: 'tr4', x: 825, y: 520, w: 270, h: 68, kind: 'train_car', blocksBullets: true },
      { id: 'p1', x: 250, y: 366, w: 42, h: 42, kind: 'pillar', blocksBullets: true },
      { id: 'p2', x: 520, y: 366, w: 42, h: 42, kind: 'pillar', blocksBullets: true },
      { id: 'p3', x: 718, y: 366, w: 42, h: 42, kind: 'pillar', blocksBullets: true },
      { id: 'p4', x: 988, y: 366, w: 42, h: 42, kind: 'pillar', blocksBullets: true },
      { id: 'tk1', x: 604, y: 162, w: 72, h: 48, kind: 'kiosk', blocksBullets: true, label: 'BOLETOS' },
    ],
    lamps: [
      { x: 320, y: 384, radius: 190, color: 'rgba(186, 230, 253, 0.16)' },
      { x: 640, y: 384, radius: 225, color: 'rgba(253, 224, 71, 0.18)', flicker: true },
      { x: 960, y: 384, radius: 190, color: 'rgba(186, 230, 253, 0.16)' },
      { x: 430, y: 112, radius: 150, color: 'rgba(251, 146, 60, 0.18)', flicker: true },
      { x: 850, y: 656, radius: 150, color: 'rgba(251, 146, 60, 0.18)' },
    ],
    playerSpawns: [
      { x: 600, y: 384 },
      { x: 680, y: 384 },
      { x: 640, y: 320 },
      { x: 640, y: 452 },
    ],
    zombieSpawns: [
      { x: 430, y: 18 },
      { x: 850, y: 18 },
      { x: 430, y: WORLD_HEIGHT - 18 },
      { x: 850, y: WORLD_HEIGHT - 18 },
      { x: 18, y: 340 },
      { x: 18, y: 430 },
      { x: WORLD_WIDTH - 18, y: 340 },
      { x: WORLD_WIDTH - 18, y: 430 },
    ],
  },
  hospital: {
    id: 'hospital',
    name: 'Hospital Central',
    subtitle: 'Pasillos estériles, ambulancia y salas de cuarentena',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    groundBase: '#1e2529',
    mysteryBoxPos: { x: 490, y: 270 },
    shopPos: { x: 790, y: 270 },
    extractionPos: { x: 1090, y: 130 },
    obstacles: [
      { id: 'ht1', x: 0, y: 0, w: 460, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'ht2', x: 600, y: 0, w: 120, h: 42, kind: 'kiosk', blocksBullets: true, label: 'URGENCIAS' },
      { id: 'ht3', x: 840, y: 0, w: 440, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'hb1', x: 0, y: WORLD_HEIGHT - 38, w: 500, h: 38, kind: 'wall', blocksBullets: true },
      { id: 'hb2', x: 780, y: WORLD_HEIGHT - 38, w: 500, h: 38, kind: 'wall', blocksBullets: true },
      { id: 'hl1', x: 0, y: 0, w: 38, h: 250, kind: 'wall', blocksBullets: true },
      { id: 'hl2', x: 0, y: 490, w: 38, h: 278, kind: 'wall', blocksBullets: true },
      { id: 'hr1', x: WORLD_WIDTH - 38, y: 0, w: 38, h: 250, kind: 'wall', blocksBullets: true },
      { id: 'hr2', x: WORLD_WIDTH - 38, y: 490, w: 38, h: 278, kind: 'wall', blocksBullets: true },
      // Ambulance
      { id: 'amb', x: 165, y: 345, w: 122, h: 58, kind: 'ambulance', blocksBullets: true },
      // Reception desks / clinic walls
      { id: 'hw1', x: 400, y: 155, w: 170, h: 28, kind: 'wall', blocksBullets: true },
      { id: 'hw2', x: 710, y: 155, w: 170, h: 28, kind: 'wall', blocksBullets: true },
      { id: 'hw3', x: 400, y: 540, w: 170, h: 28, kind: 'wall', blocksBullets: true },
      { id: 'hw4', x: 710, y: 540, w: 170, h: 28, kind: 'wall', blocksBullets: true },
      { id: 'hp1', x: 618, y: 356, w: 44, h: 44, kind: 'pillar', blocksBullets: true },
      { id: 'hc1', x: 960, y: 320, w: 48, h: 48, kind: 'crate', blocksBullets: true },
      { id: 'hc2', x: 960, y: 445, w: 48, h: 48, kind: 'crate', blocksBullets: true },
      { id: 'hb3', x: 350, y: 358, w: 72, h: 18, kind: 'barrier', blocksBullets: false },
    ],
    lamps: [
      { x: 640, y: 260, radius: 220, color: 'rgba(207, 250, 254, 0.2)' },
      { x: 240, y: 375, radius: 190, color: 'rgba(248, 113, 113, 0.16)', flicker: true },
      { x: 640, y: 480, radius: 195, color: 'rgba(207, 250, 254, 0.18)' },
      { x: 1050, y: 150, radius: 180, color: 'rgba(134, 239, 172, 0.18)' },
      { x: 1040, y: 560, radius: 165, color: 'rgba(207, 250, 254, 0.15)', flicker: true },
    ],
    playerSpawns: [
      { x: 580, y: 420 },
      { x: 700, y: 420 },
      { x: 640, y: 480 },
      { x: 640, y: 300 },
    ],
    zombieSpawns: [
      { x: 530, y: 18 },
      { x: 780, y: 18 },
      { x: 640, y: WORLD_HEIGHT - 16 },
      { x: 18, y: 320 },
      { x: 18, y: 430 },
      { x: WORLD_WIDTH - 18, y: 320 },
      { x: WORLD_WIDTH - 18, y: 430 },
    ],
  },
  bosque: {
    id: 'bosque',
    name: 'Bosque Maldito',
    subtitle: 'Pinos oscuros, cabaña y senderos cubiertos de niebla',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    groundBase: '#131d16',
    mysteryBoxPos: { x: 465, y: 420 },
    shopPos: { x: 815, y: 420 },
    extractionPos: { x: 640, y: 135 },
    obstacles: [
      { id: 'ft1', x: 0, y: 0, w: 480, h: 36, kind: 'wall', blocksBullets: true },
      { id: 'ft2', x: 800, y: 0, w: 480, h: 36, kind: 'wall', blocksBullets: true },
      { id: 'fb1', x: 0, y: WORLD_HEIGHT - 36, w: 480, h: 36, kind: 'wall', blocksBullets: true },
      { id: 'fb2', x: 800, y: WORLD_HEIGHT - 36, w: 480, h: 36, kind: 'wall', blocksBullets: true },
      { id: 'fl1', x: 0, y: 0, w: 36, h: 250, kind: 'wall', blocksBullets: true },
      { id: 'fl2', x: 0, y: 490, w: 36, h: 278, kind: 'wall', blocksBullets: true },
      { id: 'fr1', x: WORLD_WIDTH - 36, y: 0, w: 36, h: 250, kind: 'wall', blocksBullets: true },
      { id: 'fr2', x: WORLD_WIDTH - 36, y: 490, w: 36, h: 278, kind: 'wall', blocksBullets: true },
      // Old trees scattered
      { id: 'tr1', x: 180, y: 140, w: 58, h: 58, kind: 'tree', blocksBullets: true },
      { id: 'tr2', x: 350, y: 240, w: 52, h: 52, kind: 'tree', blocksBullets: true },
      { id: 'tr3', x: 900, y: 150, w: 58, h: 58, kind: 'tree', blocksBullets: true },
      { id: 'tr4', x: 1060, y: 280, w: 56, h: 56, kind: 'tree', blocksBullets: true },
      { id: 'tr5', x: 200, y: 520, w: 58, h: 58, kind: 'tree', blocksBullets: true },
      { id: 'tr6', x: 420, y: 590, w: 54, h: 54, kind: 'tree', blocksBullets: true },
      { id: 'tr7', x: 860, y: 560, w: 58, h: 58, kind: 'tree', blocksBullets: true },
      { id: 'tr8', x: 1050, y: 490, w: 56, h: 56, kind: 'tree', blocksBullets: true },
      { id: 'cab', x: 585, y: 315, w: 110, h: 54, kind: 'kiosk', blocksBullets: true, label: 'CABAÑA' },
      { id: 'sb1', x: 580, y: 510, w: 120, h: 22, kind: 'sandbag', blocksBullets: false },
    ],
    lamps: [
      { x: 640, y: 390, radius: 220, color: 'rgba(251, 146, 60, 0.25)', flicker: true },
      { x: 310, y: 340, radius: 165, color: 'rgba(253, 224, 71, 0.16)' },
      { x: 970, y: 360, radius: 165, color: 'rgba(253, 224, 71, 0.16)' },
      { x: 640, y: 135, radius: 185, color: 'rgba(134, 239, 172, 0.2)' },
      { x: 640, y: 615, radius: 160, color: 'rgba(251, 146, 60, 0.18)' },
    ],
    playerSpawns: [
      { x: 560, y: 420 },
      { x: 720, y: 420 },
      { x: 640, y: 465 },
      { x: 640, y: 260 },
    ],
    zombieSpawns: [
      { x: 550, y: 18 },
      { x: 730, y: 18 },
      { x: 560, y: WORLD_HEIGHT - 16 },
      { x: 720, y: WORLD_HEIGHT - 16 },
      { x: 16, y: 310 },
      { x: 16, y: 420 },
      { x: WORLD_WIDTH - 16, y: 310 },
      { x: WORLD_WIDTH - 16, y: 420 },
    ],
  },
  laboratorio: {
    id: 'laboratorio',
    name: 'Laboratorio Bio-X',
    subtitle: 'Cámaras de contención, tanques rotos y alerta roja',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    groundBase: '#111821',
    mysteryBoxPos: { x: 430, y: 384 },
    shopPos: { x: 850, y: 384 },
    extractionPos: { x: 640, y: 115 },
    obstacles: [
      { id: 'lt1', x: 0, y: 0, w: 460, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'lt2', x: 820, y: 0, w: 460, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'lb1', x: 0, y: WORLD_HEIGHT - 42, w: 460, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'lb2', x: 820, y: WORLD_HEIGHT - 42, w: 460, h: 42, kind: 'wall', blocksBullets: true },
      { id: 'll1', x: 0, y: 0, w: 42, h: 250, kind: 'wall', blocksBullets: true },
      { id: 'll2', x: 0, y: 490, w: 42, h: 278, kind: 'wall', blocksBullets: true },
      { id: 'lr1', x: WORLD_WIDTH - 42, y: 0, w: 42, h: 250, kind: 'wall', blocksBullets: true },
      { id: 'lr2', x: WORLD_WIDTH - 42, y: 490, w: 42, h: 278, kind: 'wall', blocksBullets: true },
      // Bio containment vats
      { id: 'v1', x: 250, y: 200, w: 54, h: 54, kind: 'vat', blocksBullets: true },
      { id: 'v2', x: 976, y: 200, w: 54, h: 54, kind: 'vat', blocksBullets: true },
      { id: 'v3', x: 250, y: 510, w: 54, h: 54, kind: 'vat', blocksBullets: true },
      { id: 'v4', x: 976, y: 510, w: 54, h: 54, kind: 'vat', blocksBullets: true },
      { id: 'v5', x: 613, y: 356, w: 54, h: 54, kind: 'vat', blocksBullets: true },
      // Energy barriers
      { id: 'ba1', x: 480, y: 220, w: 80, h: 18, kind: 'barrier', blocksBullets: false },
      { id: 'ba2', x: 720, y: 220, w: 80, h: 18, kind: 'barrier', blocksBullets: false },
      { id: 'ba3', x: 480, y: 530, w: 80, h: 18, kind: 'barrier', blocksBullets: false },
      { id: 'ba4', x: 720, y: 530, w: 80, h: 18, kind: 'barrier', blocksBullets: false },
    ],
    lamps: [
      { x: 277, y: 227, radius: 155, color: 'rgba(163, 230, 53, 0.22)' },
      { x: 1003, y: 227, radius: 155, color: 'rgba(56, 189, 248, 0.22)' },
      { x: 277, y: 537, radius: 155, color: 'rgba(56, 189, 248, 0.22)' },
      { x: 1003, y: 537, radius: 155, color: 'rgba(163, 230, 53, 0.22)' },
      { x: 640, y: 384, radius: 220, color: 'rgba(34, 211, 238, 0.22)', flicker: true },
    ],
    playerSpawns: [
      { x: 540, y: 384 },
      { x: 740, y: 384 },
      { x: 640, y: 470 },
      { x: 640, y: 290 },
    ],
    zombieSpawns: [
      { x: 530, y: 18 },
      { x: 750, y: 18 },
      { x: 530, y: WORLD_HEIGHT - 16 },
      { x: 750, y: WORLD_HEIGHT - 16 },
      { x: 18, y: 320 },
      { x: 18, y: 420 },
      { x: WORLD_WIDTH - 18, y: 320 },
      { x: WORLD_WIDTH - 18, y: 420 },
    ],
  },
  puerto: {
    id: 'puerto',
    name: 'Puerto de Carga',
    subtitle: 'Contenedores industriales, grúas y helipuerto costero',
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    groundBase: '#181e24',
    mysteryBoxPos: { x: 640, y: 260 },
    shopPos: { x: 640, y: 505 },
    extractionPos: { x: 1120, y: 384 },
    obstacles: [
      { id: 'pt1', x: 0, y: 0, w: 460, h: 40, kind: 'wall', blocksBullets: true },
      { id: 'pt2', x: 820, y: 0, w: 460, h: 40, kind: 'wall', blocksBullets: true },
      { id: 'pb1', x: 0, y: WORLD_HEIGHT - 40, w: 460, h: 40, kind: 'wall', blocksBullets: true },
      { id: 'pb2', x: 820, y: WORLD_HEIGHT - 40, w: 460, h: 40, kind: 'wall', blocksBullets: true },
      { id: 'pl1', x: 0, y: 0, w: 38, h: 240, kind: 'wall', blocksBullets: true },
      { id: 'pl2', x: 0, y: 500, w: 38, h: 268, kind: 'wall', blocksBullets: true },
      { id: 'pr1', x: WORLD_WIDTH - 38, y: 0, w: 38, h: 768, kind: 'wall', blocksBullets: true },
      // Shipping containers
      { id: 'ct1', x: 185, y: 165, w: 190, h: 64, kind: 'container', blocksBullets: true, color: '#b91c1c' },
      { id: 'ct2', x: 185, y: 540, w: 190, h: 64, kind: 'container', blocksBullets: true, color: '#1d4ed8' },
      { id: 'ct3', x: 470, y: 352, w: 150, h: 64, kind: 'container', blocksBullets: true, color: '#ca8a04' },
      { id: 'ct4', x: 760, y: 165, w: 190, h: 64, kind: 'container', blocksBullets: true, color: '#0f766e' },
      { id: 'ct5', x: 760, y: 540, w: 190, h: 64, kind: 'container', blocksBullets: true, color: '#b45309' },
      { id: 'cr1', x: 250, y: 360, w: 48, h: 48, kind: 'crate', blocksBullets: true },
      { id: 'cr2', x: 820, y: 360, w: 48, h: 48, kind: 'crate', blocksBullets: true },
    ],
    lamps: [
      { x: 280, y: 290, radius: 190, color: 'rgba(251, 191, 36, 0.22)' },
      { x: 640, y: 384, radius: 210, color: 'rgba(253, 224, 71, 0.18)' },
      { x: 1080, y: 384, radius: 210, color: 'rgba(74, 222, 128, 0.18)' },
      { x: 280, y: 500, radius: 175, color: 'rgba(251, 191, 36, 0.18)', flicker: true },
      { x: 860, y: 280, radius: 175, color: 'rgba(186, 230, 253, 0.16)' },
    ],
    playerSpawns: [
      { x: 350, y: 384 },
      { x: 390, y: 330 },
      { x: 390, y: 440 },
      { x: 640, y: 320 },
    ],
    zombieSpawns: [
      { x: 540, y: 18 },
      { x: 740, y: 18 },
      { x: 540, y: WORLD_HEIGHT - 16 },
      { x: 740, y: WORLD_HEIGHT - 16 },
      { x: 18, y: 320 },
      { x: 18, y: 420 },
    ],
  },
};

export const MAP_ORDER: MapId[] = [
  'plaza',
  'metro',
  'hospital',
  'bosque',
  'laboratorio',
  'puerto',
];

export const PLAYER_COLORS = ['#f59e0b', '#38bdf8', '#a3e635', '#f472b6'] as const;

export interface PlayerSnapshot {
  id: string;
  slot: number;
  name: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  aim: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  downed: boolean;
  bleedOutTimer: number;
  reviveProgress: number;
  weapon: WeaponId;
  loadout: WeaponId[]; // 4 active weapon slots
  unlockedWeapons: WeaponId[];
  unlockedDefenses: DefenseTypeId[];
  selectedFence: DefenseTypeId;
  selectedMine: DefenseTypeId;
  selectedTurret: DefenseTypeId;
  upgrades: Record<UpgradeId, number>;
  points: number; // spendable shop/box currency
  mag: Record<string, number>;
  reserve: Record<string, number>;
  reloading: boolean;
  reloadProgress: number;
  dashCooldown: number;
  dashing: boolean;
  hurtFlash: number;
  kills: number;
  bossKills: number;
  revives: number;
  score: number;
  combo: number;
  comboTimer: number;
  extracted: boolean;
  ready: boolean;
  connected: boolean;
  appearance?: PlayerAppearance;
  playerClass: PlayerClassId;
  abilityCooldown: number;
  abilityMaxCooldown: number;
  abilityActiveTimer: number;
  perks: PerkId[];
  selfReviveCharges: number;
  selfReviveProgress: number;
  streakMod: StreakModId | null;
  streakModTimer: number;
}

export interface PetSnapshot {
  ownerId: string;
  petId: PetId;
  x: number;
  y: number;
  angle: number;
  firing?: boolean;
}

export interface ZombieSnapshot {
  id: number;
  type: ZombieType;
  theme?: MapId;
  bossType?: BossType;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  hurtFlash: number;
  attacking: boolean;
  slowed?: boolean;
  burning?: boolean;
  mutation?: EliteMutation;
  cloaked?: boolean;
}

export interface DefenseSnapshot {
  id: number;
  ownerId: string;
  type: DefenseTypeId;
  kind: DefenseKind;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  firing?: boolean;
}

export interface BulletSnapshot {
  id: number;
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  isAcid?: boolean;
  isBoss?: boolean;
  isExplosive?: boolean;
  isReflected?: boolean;
}

export interface PickupSnapshot {
  id: number;
  type: PickupType;
  x: number;
  y: number;
  ttl: number;
  weaponId?: WeaponId;
}

export interface GroundHazardSnapshot {
  id: number;
  kind: 'acid' | 'fire' | 'cryo';
  x: number;
  y: number;
  radius: number;
  ttl: number;
}

export interface MysteryBoxState {
  rolling: boolean;
  rollerId: string | null;
  timer: number;
  displayWeapon: WeaponId;
  wonWeapon: WeaponId | null;
}

export interface GameEvent {
  type:
    | 'shot'
    | 'hit'
    | 'zombie_die'
    | 'boss_spawn'
    | 'boss_die'
    | 'player_hurt'
    | 'player_down'
    | 'player_revived'
    | 'pickup'
    | 'reload'
    | 'dash'
    | 'emp'
    | 'explosion'
    | 'box_spin'
    | 'box_win'
    | 'defense_place'
    | 'defense_break'
    | 'mine_trigger'
    | 'wave_start'
    | 'wave_clear'
    | 'horde_event'
    | 'map_change'
    | 'extraction_open'
    | 'ability_use'
    | 'perk_buy'
    | 'mission_start'
    | 'mission_complete'
    | 'mission_fail'
    | 'friendly_hit'
    | 'streak_mod'
    | 'ricochet'
    | 'mutation_pulse'
    | 'horde_mutation'
    | 'victory'
    | 'game_over';
  x?: number;
  y?: number;
  angle?: number;
  radius?: number;
  weapon?: WeaponId;
  defenseId?: DefenseTypeId;
  fromDefense?: boolean;
  firstHit?: boolean;
  isCrit?: boolean;
  isWall?: boolean;
  upgradeId?: UpgradeId;
  zombieType?: ZombieType;
  mutation?: EliteMutation;
  bossType?: BossType;
  value?: number;
  playerId?: string;
  label?: string;
  color?: string;
}

export type HordeEventId =
  | 'runners'
  | 'acid_rain'
  | 'brutes'
  | 'blood_frenzy'
  | 'double_boss';

export interface HordeEventInfo {
  id: HordeEventId;
  name: string;
  description: string;
  color: string;
  pointMult: number;
  clearBonus: number;
}

export interface ChatMessage {
  id: number;
  sender: string;
  color: string;
  text: string;
  timestamp: number;
}

export interface RoomSummary {
  code: string;
  mapId: MapId;
  mode: GameMode;
  chapterId?: number;
  paused?: boolean;
  hordeMutations?: EliteMutation[];
  hordeMutationTier?: number;
  nightmare?: boolean;
  challengeMod?: ChallengeModId;
  friendlyFire?: boolean;
  phase: GamePhase;
  playerCount: number;
  maxPlayers: number;
  wave: number;
  hostName: string;
}

export interface GameSnapshot {
  code: string;
  hostId: string;
  mapId: MapId;
  mode: GameMode;
  chapterId?: number;
  paused?: boolean;
  hordeMutations?: EliteMutation[];
  hordeMutationTier?: number;
  nightmare: boolean;
  challengeMod: ChallengeModId;
  friendlyFire: boolean;
  phase: GamePhase;
  wave: number;
  zombiesRemaining: number;
  waveTotalZombies: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  intermissionTimer: number;
  hordeEvent: HordeEventInfo | null;
  miniMission: MiniMissionState | null;
  extractionProgress: number; // 0..1
  extractionSecondsLeft: number;
  extractionPlayersInside: number;
  totalKills: number;
  teamScore: number;
  elapsedSeconds: number;
  isPublic: boolean;
  mysteryBox: MysteryBoxState;
  players: PlayerSnapshot[];
  pets: PetSnapshot[];
  zombies: ZombieSnapshot[];
  defenses: DefenseSnapshot[];
  bullets: BulletSnapshot[];
  pickups: PickupSnapshot[];
  hazards: GroundHazardSnapshot[];
  events: GameEvent[];
  chat: ChatMessage[];
  serverTime: number;
}

export interface PlayerInputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  firing: boolean;
  aim: number;
  interact: boolean;
}

export type ClientMessage =
  | { type: 'list_rooms' }
  | { type: 'create_room'; name: string; mapId: MapId; mode: GameMode; chapterId?: number; isPublic: boolean; nightmare?: boolean; challengeMod?: ChallengeModId; friendlyFire?: boolean; playerClass?: PlayerClassId; autoStart?: boolean; bonusPoints?: number; appearance?: PlayerAppearance }
  | { type: 'join_room'; code: string; name: string; playerClass?: PlayerClassId; bonusPoints?: number; appearance?: PlayerAppearance }
  | { type: 'leave_room' }
  | { type: 'set_map'; mapId: MapId }
  | { type: 'set_mode'; mode: GameMode }
  | { type: 'set_chapter'; chapterId: number }
  | { type: 'set_paused'; paused: boolean }
  | { type: 'set_nightmare'; nightmare: boolean }
  | { type: 'set_challenge_mod'; challengeMod: ChallengeModId }
  | { type: 'set_friendly_fire'; friendlyFire: boolean }
  | { type: 'set_class'; playerClass: PlayerClassId }
  | { type: 'set_public'; isPublic: boolean }
  | { type: 'set_appearance'; appearance: PlayerAppearance }
  | { type: 'start_game' }
  | { type: 'restart_game' }
  | { type: 'input'; input: PlayerInputState }
  | { type: 'switch_weapon'; weapon: WeaponId }
  | { type: 'switch_slot'; slot: number }
  | { type: 'reload' }
  | { type: 'dash' }
  | { type: 'use_ability' }
  | { type: 'use_mystery_box' }
  | { type: 'buy_perk'; perkId: PerkId }
  | { type: 'buy_weapon'; weaponId: WeaponId; slot?: number }
  | { type: 'equip_weapon'; weaponId: WeaponId; slot: number }
  | { type: 'buy_upgrade'; upgradeId: UpgradeId }
  | { type: 'buy_consumable'; item: 'medkit' | 'ammo' | 'emp' }
  | { type: 'unlock_defense'; defenseId: DefenseTypeId }
  | { type: 'select_defense'; defenseId: DefenseTypeId }
  | { type: 'place_defense'; defenseId?: DefenseTypeId; x?: number; y?: number }
  | { type: 'claim_reward_points'; amount: number; label: string }
  | { type: 'chat'; text: string };

export type ServerMessage =
  | { type: 'welcome'; playerId: string; rooms: RoomSummary[] }
  | { type: 'rooms_list'; rooms: RoomSummary[] }
  | { type: 'joined_room'; code: string; playerId: string; snapshot: GameSnapshot }
  | { type: 'left_room' }
  | { type: 'snapshot'; snapshot: GameSnapshot }
  | { type: 'error'; message: string };
