import type { MapId } from './types.ts';

// ===== 1. CLASES Y HABILIDADES ACTIVAS (Q / F) =====
export type PlayerClassId = 'asalto' | 'medico' | 'ingeniero' | 'explorador';

export interface PlayerClassDef {
  id: PlayerClassId;
  name: string;
  abilityName: string;
  description: string;
  cooldownSec: number;
  durationSec: number;
  color: string;
  accent: string;
}

export const CLASSES: Record<PlayerClassId, PlayerClassDef> = {
  asalto: {
    id: 'asalto',
    name: 'Asalto',
    abilityName: 'Adrenalina',
    description: '+55% cadencia, +25% velocidad y recarga instantánea durante 6 s.',
    cooldownSec: 22,
    durationSec: 6,
    color: '#ef4444',
    accent: '#fca5a5',
  },
  medico: {
    id: 'medico',
    name: 'Médico',
    abilityName: 'Pulso Curativo',
    description: 'Cura +55 HP a aliados cercanos y revive caídos en 220 px.',
    cooldownSec: 26,
    durationSec: 1.2,
    color: '#22c55e',
    accent: '#bbf7d0',
  },
  ingeniero: {
    id: 'ingeniero',
    name: 'Ingeniero',
    abilityName: 'Sobrecarga',
    description: 'Repara tus defensas, despliega una mini-torreta y duplica el daño 7 s.',
    cooldownSec: 28,
    durationSec: 7,
    color: '#38bdf8',
    accent: '#bae6fd',
  },
  explorador: {
    id: 'explorador',
    name: 'Explorador',
    abilityName: 'Granada Flash',
    description: 'Aturde, ralentiza 65% y daña zombies en un radio de 230 px.',
    cooldownSec: 20,
    durationSec: 4,
    color: '#eab308',
    accent: '#fef08a',
  },
};

export const CLASS_LIST: PlayerClassDef[] = [
  CLASSES.asalto,
  CLASSES.medico,
  CLASSES.ingeniero,
  CLASSES.explorador,
];

// ===== 2. SUEROS / PERKS EN PARTIDA =====
export type PerkId =
  | 'titan_serum'
  | 'speed_cola'
  | 'double_tap'
  | 'sprint_juice'
  | 'self_revive';

export interface PerkDef {
  id: PerkId;
  name: string;
  shortName: string;
  description: string;
  cost: number;
  color: string;
  accent: string;
  consumable?: boolean;
}

export const PERKS: Record<PerkId, PerkDef> = {
  titan_serum: {
    id: 'titan_serum',
    name: 'Suero Titán',
    shortName: 'TITÁN',
    description: '+60 Vida máxima y cura completa.',
    cost: 1200,
    color: '#ef4444',
    accent: '#fca5a5',
  },
  speed_cola: {
    id: 'speed_cola',
    name: 'Reflejos X',
    shortName: 'RECARGA',
    description: 'Recarga un 40% más rápido.',
    cost: 1000,
    color: '#22c55e',
    accent: '#bbf7d0',
  },
  double_tap: {
    id: 'double_tap',
    name: 'Doble Disparo',
    shortName: 'DAÑO',
    description: '+30% daño y +18% cadencia.',
    cost: 1500,
    color: '#f59e0b',
    accent: '#fde68a',
  },
  sprint_juice: {
    id: 'sprint_juice',
    name: 'Impulso Vital',
    shortName: 'VELOZ',
    description: '+22% velocidad y -30% espera de Dash.',
    cost: 900,
    color: '#38bdf8',
    accent: '#bae6fd',
  },
  self_revive: {
    id: 'self_revive',
    name: 'Auto-Reanimar',
    shortName: 'REVIVE',
    description: 'Te levantas solo al caer (1 carga).',
    cost: 1100,
    color: '#eab308',
    accent: '#fef9c3',
    consumable: true,
  },
};

export const PERK_LIST: PerkDef[] = [
  PERKS.titan_serum,
  PERKS.speed_cola,
  PERKS.double_tap,
  PERKS.sprint_juice,
  PERKS.self_revive,
];

export interface PerkStation {
  perkId: PerkId;
  x: number;
  y: number;
}

export function getPerkStations(mapId: MapId): PerkStation[] {
  const presets: Record<MapId, PerkStation[]> = {
    plaza: [
      { perkId: 'titan_serum', x: 120, y: 120 },
      { perkId: 'speed_cola', x: 1150, y: 120 },
      { perkId: 'double_tap', x: 120, y: 650 },
      { perkId: 'sprint_juice', x: 1150, y: 650 },
      { perkId: 'self_revive', x: 640, y: 690 },
    ],
    metro: [
      { perkId: 'titan_serum', x: 120, y: 120 },
      { perkId: 'speed_cola', x: 1150, y: 120 },
      { perkId: 'double_tap', x: 120, y: 640 },
      { perkId: 'sprint_juice', x: 1150, y: 640 },
      { perkId: 'self_revive', x: 640, y: 105 },
    ],
    hospital: [
      { perkId: 'titan_serum', x: 120, y: 120 },
      { perkId: 'speed_cola', x: 1150, y: 120 },
      { perkId: 'double_tap', x: 120, y: 640 },
      { perkId: 'sprint_juice', x: 1150, y: 640 },
      { perkId: 'self_revive', x: 640, y: 650 },
    ],
    bosque: [
      { perkId: 'titan_serum', x: 125, y: 120 },
      { perkId: 'speed_cola', x: 1150, y: 120 },
      { perkId: 'double_tap', x: 125, y: 640 },
      { perkId: 'sprint_juice', x: 1150, y: 640 },
      { perkId: 'self_revive', x: 640, y: 640 },
    ],
    laboratorio: [
      { perkId: 'titan_serum', x: 120, y: 120 },
      { perkId: 'speed_cola', x: 1150, y: 120 },
      { perkId: 'double_tap', x: 120, y: 640 },
      { perkId: 'sprint_juice', x: 1150, y: 640 },
      { perkId: 'self_revive', x: 640, y: 650 },
    ],
    puerto: [
      { perkId: 'titan_serum', x: 120, y: 120 },
      { perkId: 'speed_cola', x: 1150, y: 120 },
      { perkId: 'double_tap', x: 120, y: 640 },
      { perkId: 'sprint_juice', x: 1150, y: 640 },
      { perkId: 'self_revive', x: 640, y: 640 },
    ],
  };
  return presets[mapId] || presets.plaza;
}

// ===== 3. SKINS DE ARMAS =====
export type WeaponSkinId =
  | 'default'
  | 'steel'
  | 'tactical'
  | 'blood'
  | 'emerald'
  | 'frost'
  | 'gold'
  | 'neon'
  | 'plasma'
  | 'void';

export interface WeaponSkinDef {
  id: WeaponSkinId;
  name: string;
  primary: string;
  accent: string;
  tracerColor: string | null;
  requiredTotalKills: number;
}

export const WEAPON_SKINS: Record<WeaponSkinId, WeaponSkinDef> = {
  default: {
    id: 'default',
    name: 'Estándar',
    primary: '#475569',
    accent: '#94a3b8',
    tracerColor: null,
    requiredTotalKills: 0,
  },
  steel: {
    id: 'steel',
    name: 'Acero Pulido',
    primary: '#94a3b8',
    accent: '#f8fafc',
    tracerColor: '#e2e8f0',
    requiredTotalKills: 15,
  },
  tactical: {
    id: 'tactical',
    name: 'Verde Táctico',
    primary: '#3f6212',
    accent: '#a3e635',
    tracerColor: '#a3e635',
    requiredTotalKills: 50,
  },
  blood: {
    id: 'blood',
    name: 'Carmesí',
    primary: '#991b1b',
    accent: '#f87171',
    tracerColor: '#ef4444',
    requiredTotalKills: 150,
  },
  emerald: {
    id: 'emerald',
    name: 'Esmeralda',
    primary: '#047857',
    accent: '#6ee7b7',
    tracerColor: '#34d399',
    requiredTotalKills: 300,
  },
  frost: {
    id: 'frost',
    name: 'Escarcha',
    primary: '#0284c7',
    accent: '#bae6fd',
    tracerColor: '#38bdf8',
    requiredTotalKills: 500,
  },
  gold: {
    id: 'gold',
    name: 'Oro Puro',
    primary: '#ca8a04',
    accent: '#fef08a',
    tracerColor: '#facc15',
    requiredTotalKills: 900,
  },
  neon: {
    id: 'neon',
    name: 'Ciber Neón',
    primary: '#db2777',
    accent: '#67e8f9',
    tracerColor: '#f472b6',
    requiredTotalKills: 1500,
  },
  plasma: {
    id: 'plasma',
    name: 'Plasma',
    primary: '#06b6d4',
    accent: '#ffffff',
    tracerColor: '#22d3ee',
    requiredTotalKills: 2500,
  },
  void: {
    id: 'void',
    name: 'Vacío Oscuro',
    primary: '#581c87',
    accent: '#e879f9',
    tracerColor: '#c084fc',
    requiredTotalKills: 4000,
  },
};

export const WEAPON_SKIN_LIST: WeaponSkinDef[] = Object.values(WEAPON_SKINS);

// ===== 4. MASCOTA / DRON COMPAÑERO =====
export type PetId = 'none' | 'drone_gun' | 'drone_laser' | 'k9';

export interface PetDef {
  id: PetId;
  name: string;
  description: string;
  color: string;
  accent: string;
  requiredTotalKills: number;
}

export const PETS: Record<PetId, PetDef> = {
  none: {
    id: 'none',
    name: 'Sin compañero',
    description: 'Combates por tu cuenta.',
    color: '#475569',
    accent: '#94a3b8',
    requiredTotalKills: 0,
  },
  drone_gun: {
    id: 'drone_gun',
    name: 'Dron Táctico',
    description: 'Flota junto a ti y dispara ráfagas automáticas.',
    color: '#38bdf8',
    accent: '#e0f2fe',
    requiredTotalKills: 0,
  },
  drone_laser: {
    id: 'drone_laser',
    name: 'Dron Crioláser',
    description: 'Lanza rayos que dañan y ralentizan zombies.',
    color: '#a855f7',
    accent: '#f0abfc',
    requiredTotalKills: 200,
  },
  k9: {
    id: 'k9',
    name: 'Perro K-9',
    description: 'Muerde enemigos cercanos y recoge botiquines/munición.',
    color: '#d97706',
    accent: '#fde68a',
    requiredTotalKills: 100,
  },
};

export const PET_LIST: PetDef[] = [
  PETS.none,
  PETS.drone_gun,
  PETS.k9,
  PETS.drone_laser,
];

// ===== 5. DESAFÍOS ROTATIVOS / MODIFICADORES =====
export type ChallengeModId =
  | 'none'
  | 'shotguns_only'
  | 'no_shop'
  | 'explosive_zombies'
  | 'boss_every_wave';

export interface ChallengeModDef {
  id: ChallengeModId;
  name: string;
  description: string;
  pointBonusLabel: string;
  pointMult: number;
  color: string;
}

export const CHALLENGE_MODS: Record<ChallengeModId, ChallengeModDef> = {
  none: {
    id: 'none',
    name: 'Estándar',
    description: 'Reglas clásicas de Zona Muerta.',
    pointBonusLabel: '×1',
    pointMult: 1,
    color: '#94a3b8',
  },
  shotguns_only: {
    id: 'shotguns_only',
    name: 'Solo Escopetas',
    description: 'Empiezas con escopeta; solo armas de corto alcance.',
    pointBonusLabel: '+50%',
    pointMult: 1.5,
    color: '#f97316',
  },
  no_shop: {
    id: 'no_shop',
    name: 'Sin Tienda',
    description: 'Tienda bloqueada: depende de cajas y drops.',
    pointBonusLabel: '+75%',
    pointMult: 1.75,
    color: '#eab308',
  },
  explosive_zombies: {
    id: 'explosive_zombies',
    name: 'Zombies Explosivos',
    description: 'Cada zombie explota al morir y daña a quien esté cerca.',
    pointBonusLabel: '+60%',
    pointMult: 1.6,
    color: '#ef4444',
  },
  boss_every_wave: {
    id: 'boss_every_wave',
    name: 'Doble Jefe por Oleada',
    description: 'Dos jefes aparecen al final de cada oleada.',
    pointBonusLabel: '+100%',
    pointMult: 2,
    color: '#c084fc',
  },
};

export const CHALLENGE_MOD_LIST: ChallengeModDef[] = Object.values(CHALLENGE_MODS);

// ===== 6. MINI-MISIONES EN PARTIDA =====
export type MiniMissionType = 'protect_gen' | 'activate_antennas' | 'kill_rush';

export interface MissionAntenna {
  id: number;
  x: number;
  y: number;
  activated: boolean;
}

export interface MiniMissionState {
  type: MiniMissionType;
  title: string;
  objective: string;
  timeLeft: number;
  maxTime: number;
  progress: number;
  target: number;
  rewardPoints: number;
  genX?: number;
  genY?: number;
  genHp?: number;
  genMaxHp?: number;
  antennas?: MissionAntenna[];
}

// ===== 7. TABLA DE CLASIFICACIÓN (RANKING) =====
export type LeaderboardSort =
  | 'maxWave'
  | 'nightmareKills'
  | 'cleanExtractions'
  | 'hordeMaxWave'
  | 'hordeHighScore'
  | 'hordeKills';

export interface LeaderboardEntry {
  id: string;
  name: string;
  maxWave: number;
  nightmareKills: number;
  cleanExtractions: number;
  totalKills: number;
  highScore: number;
  hordeMaxWave: number;
  hordeHighScore: number;
  hordeKills: number;
  playerClass: PlayerClassId;
  appearance: {
    hat: string;
    vest: string;
    shirt: string;
    pants: string;
    shoes: string;
    hair: string;
    glasses: string;
    gloves: string;
    legendary: string;
  };
  updatedAt: number;
}

// ===== 8. MODIFICADORES DE COMBATE POR RACHA (x50+) =====
export const STREAK_MOD_THRESHOLD = 50;
export const STREAK_MOD_INTERVAL = 15;
export const STREAK_MOD_DURATION_SEC = 16;

export type StreakModId =
  | 'explosive_rounds'
  | 'hyper_fire'
  | 'chain_lightning'
  | 'cryo_burn'
  | 'vampire_rush';

export interface StreakModDef {
  id: StreakModId;
  name: string;
  shortName: string;
  description: string;
  durationSec: number;
  color: string;
  accent: string;
}

export const STREAK_MODS: Record<StreakModId, StreakModDef> = {
  explosive_rounds: {
    id: 'explosive_rounds',
    name: 'Balas Explosivas',
    shortName: 'EXPLOSIVAS',
    description: 'Cada disparo detona en área (56 px) al impactar.',
    durationSec: STREAK_MOD_DURATION_SEC,
    color: '#f97316',
    accent: '#fed7aa',
  },
  hyper_fire: {
    id: 'hyper_fire',
    name: 'Cadencia Infernal',
    shortName: 'HIPERFUEGO',
    description: '+60% cadencia, +25% daño y cargador infinito.',
    durationSec: STREAK_MOD_DURATION_SEC,
    color: '#ef4444',
    accent: '#fecaca',
  },
  chain_lightning: {
    id: 'chain_lightning',
    name: 'Tormenta Eléctrica',
    shortName: 'RAYOS',
    description: 'Cada bala libera arcos eléctricos entre zombies.',
    durationSec: STREAK_MOD_DURATION_SEC,
    color: '#38bdf8',
    accent: '#bae6fd',
  },
  cryo_burn: {
    id: 'cryo_burn',
    name: 'Furia Térmica',
    shortName: 'CRIO-FUEGO',
    description: 'Congela, quema y otorga +30% de daño.',
    durationSec: STREAK_MOD_DURATION_SEC,
    color: '#e879f9',
    accent: '#f5d0fe',
  },
  vampire_rush: {
    id: 'vampire_rush',
    name: 'Sed de Sangre',
    shortName: 'VAMPÍRICO',
    description: '+25% vel., +20% daño y +6 HP por cada baja.',
    durationSec: STREAK_MOD_DURATION_SEC,
    color: '#4ade80',
    accent: '#bbf7d0',
  },
};

export const STREAK_MOD_LIST: StreakModDef[] = Object.values(STREAK_MODS);

