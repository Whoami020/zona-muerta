export type WeaponCategory =
  | 'pistol'
  | 'shotgun'
  | 'smg'
  | 'assault'
  | 'sniper'
  | 'heavy'
  | 'special';

export type WeaponSpecial = 'none' | 'explosive' | 'frost' | 'burn' | 'chain' | 'acid';

export type WeaponId =
  | 'pistol'
  | 'revolver'
  | 'dual_9mm'
  | 'silenced_p'
  | 'deagle'
  | 'machine_p'
  | 'shotgun'
  | 'sawed_off'
  | 'auto_shotty'
  | 'riot_shotty'
  | 'double_barrel'
  | 'dragon_breath'
  | 'smg'
  | 'mp_compact'
  | 'vector_x'
  | 'p90_spec'
  | 'thompson'
  | 'nail_smg'
  | 'ak47'
  | 'm4_tac'
  | 'scar_h'
  | 'famas_b'
  | 'galil_z'
  | 'pulse_ar'
  | 'rifle'
  | 'bolt_sniper'
  | 'barrett_50'
  | 'dmr_recon'
  | 'railgun'
  | 'vampire_sniper'
  | 'minigun'
  | 'lmg_saw'
  | 'flamethrower'
  | 'grenade_launch'
  | 'rpg7'
  | 'plasma_cannon'
  | 'tesla_coil'
  | 'cryo_gun'
  | 'acid_sprayer'
  | 'bfg_omega';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  category: WeaponCategory;
  rarity: 'comun' | 'raro' | 'epico' | 'legendario';
  cost: number;
  damage: number;
  fireRateMs: number;
  magSize: number;
  maxReserve: number; // -1 for infinite
  reloadMs: number;
  pellets: number;
  spreadRad: number;
  bulletSpeed: number;
  piercing: number;
  knockback: number;
  range: number;
  color: string;
  special: WeaponSpecial;
  blastRadius?: number;
}

// Exactly 40 distinct weapons across 7 categories
export const WEAPON_LIST: WeaponDef[] = [
  // 1-6: Pistolas (6)
  { id: 'pistol', name: 'Pistola 9mm', shortName: '9MM', category: 'pistol', rarity: 'comun', cost: 0, damage: 24, fireRateMs: 210, magSize: 12, maxReserve: -1, reloadMs: 850, pellets: 1, spreadRad: 0.035, bulletSpeed: 540, piercing: 0, knockback: 18, range: 460, color: '#fcd34d', special: 'none' },
  { id: 'revolver', name: 'Revólver .357', shortName: '.357', category: 'pistol', rarity: 'comun', cost: 450, damage: 52, fireRateMs: 420, magSize: 6, maxReserve: 72, reloadMs: 1150, pellets: 1, spreadRad: 0.02, bulletSpeed: 600, piercing: 1, knockback: 38, range: 490, color: '#fde68a', special: 'none' },
  { id: 'dual_9mm', name: 'Dobles Beretta', shortName: 'D-9M', category: 'pistol', rarity: 'raro', cost: 700, damage: 22, fireRateMs: 115, magSize: 28, maxReserve: 220, reloadMs: 1200, pellets: 1, spreadRad: 0.09, bulletSpeed: 540, piercing: 0, knockback: 15, range: 440, color: '#fbbf24', special: 'none' },
  { id: 'silenced_p', name: 'Pistola Táctica S', shortName: 'TAC-S', category: 'pistol', rarity: 'raro', cost: 650, damage: 34, fireRateMs: 180, magSize: 15, maxReserve: 150, reloadMs: 720, pellets: 1, spreadRad: 0.015, bulletSpeed: 620, piercing: 1, knockback: 14, range: 500, color: '#cbd5e1', special: 'none' },
  { id: 'deagle', name: 'Águila del Desierto', shortName: 'D-EAG', category: 'pistol', rarity: 'epico', cost: 1100, damage: 84, fireRateMs: 360, magSize: 7, maxReserve: 63, reloadMs: 1100, pellets: 1, spreadRad: 0.025, bulletSpeed: 640, piercing: 2, knockback: 50, range: 510, color: '#f59e0b', special: 'none' },
  { id: 'machine_p', name: 'Glock Automática', shortName: 'G-18', category: 'pistol', rarity: 'raro', cost: 850, damage: 17, fireRateMs: 75, magSize: 24, maxReserve: 240, reloadMs: 950, pellets: 1, spreadRad: 0.14, bulletSpeed: 510, piercing: 0, knockback: 10, range: 380, color: '#fde047', special: 'none' },

  // 7-12: Escopetas (6)
  { id: 'shotgun', name: 'Escopeta Táctica', shortName: 'ESC', category: 'shotgun', rarity: 'comun', cost: 500, damage: 19, fireRateMs: 630, magSize: 6, maxReserve: 42, reloadMs: 1300, pellets: 5, spreadRad: 0.34, bulletSpeed: 470, piercing: 0, knockback: 54, range: 260, color: '#fb923c', special: 'none' },
  { id: 'sawed_off', name: 'Recortada', shortName: 'REC', category: 'shotgun', rarity: 'comun', cost: 400, damage: 22, fireRateMs: 520, magSize: 2, maxReserve: 36, reloadMs: 950, pellets: 6, spreadRad: 0.48, bulletSpeed: 440, piercing: 0, knockback: 68, range: 205, color: '#f97316', special: 'none' },
  { id: 'double_barrel', name: 'Doble Cañón', shortName: 'D-CAÑ', category: 'shotgun', rarity: 'raro', cost: 950, damage: 24, fireRateMs: 380, magSize: 2, maxReserve: 40, reloadMs: 1100, pellets: 8, spreadRad: 0.38, bulletSpeed: 490, piercing: 1, knockback: 76, range: 245, color: '#ea580c', special: 'none' },
  { id: 'riot_shotty', name: 'Antidisturbios M4', shortName: 'M4-A', category: 'shotgun', rarity: 'epico', cost: 1350, damage: 20, fireRateMs: 310, magSize: 8, maxReserve: 64, reloadMs: 1250, pellets: 6, spreadRad: 0.28, bulletSpeed: 510, piercing: 0, knockback: 48, range: 280, color: '#fdba74', special: 'none' },
  { id: 'auto_shotty', name: 'Escopeta AA-12', shortName: 'AA12', category: 'shotgun', rarity: 'epico', cost: 1750, damage: 17, fireRateMs: 215, magSize: 16, maxReserve: 96, reloadMs: 1550, pellets: 5, spreadRad: 0.35, bulletSpeed: 480, piercing: 0, knockback: 44, range: 255, color: '#fb923c', special: 'none' },
  { id: 'dragon_breath', name: 'Aliento de Dragón', shortName: 'DRAG', category: 'shotgun', rarity: 'legendario', cost: 2200, damage: 22, fireRateMs: 490, magSize: 6, maxReserve: 48, reloadMs: 1400, pellets: 6, spreadRad: 0.36, bulletSpeed: 460, piercing: 1, knockback: 50, range: 255, color: '#ef4444', special: 'burn' },

  // 13-18: Subfusiles (6)
  { id: 'smg', name: 'Subfusil SMG', shortName: 'SMG', category: 'smg', rarity: 'comun', cost: 600, damage: 16, fireRateMs: 85, magSize: 32, maxReserve: 224, reloadMs: 1120, pellets: 1, spreadRad: 0.12, bulletSpeed: 520, piercing: 0, knockback: 12, range: 390, color: '#fde047', special: 'none' },
  { id: 'mp_compact', name: 'MP5 Compacto', shortName: 'MP5', category: 'smg', rarity: 'comun', cost: 750, damage: 20, fireRateMs: 92, magSize: 30, maxReserve: 210, reloadMs: 980, pellets: 1, spreadRad: 0.075, bulletSpeed: 550, piercing: 0, knockback: 14, range: 430, color: '#fef08a', special: 'none' },
  { id: 'vector_x', name: 'Vector X', shortName: 'VEC-X', category: 'smg', rarity: 'epico', cost: 1450, damage: 18, fireRateMs: 52, magSize: 40, maxReserve: 280, reloadMs: 1050, pellets: 1, spreadRad: 0.1, bulletSpeed: 570, piercing: 0, knockback: 11, range: 400, color: '#eab308', special: 'none' },
  { id: 'p90_spec', name: 'P90 Espectral', shortName: 'P90', category: 'smg', rarity: 'raro', cost: 1200, damage: 19, fireRateMs: 74, magSize: 50, maxReserve: 250, reloadMs: 1300, pellets: 1, spreadRad: 0.09, bulletSpeed: 560, piercing: 1, knockback: 13, range: 420, color: '#facc15', special: 'none' },
  { id: 'thompson', name: 'Subfusil Tommy', shortName: 'TOMMY', category: 'smg', rarity: 'raro', cost: 1300, damage: 25, fireRateMs: 95, magSize: 45, maxReserve: 225, reloadMs: 1350, pellets: 1, spreadRad: 0.11, bulletSpeed: 540, piercing: 0, knockback: 20, range: 410, color: '#d97706', special: 'none' },
  { id: 'nail_smg', name: 'Clavadora Rápida', shortName: 'CLAV', category: 'smg', rarity: 'epico', cost: 1550, damage: 26, fireRateMs: 88, magSize: 36, maxReserve: 216, reloadMs: 1150, pellets: 1, spreadRad: 0.06, bulletSpeed: 640, piercing: 2, knockback: 18, range: 440, color: '#94a3b8', special: 'none' },

  // 19-24: Rifles de Asalto (6)
  { id: 'ak47', name: 'AK-47 Clásico', shortName: 'AK47', category: 'assault', rarity: 'raro', cost: 1100, damage: 34, fireRateMs: 125, magSize: 30, maxReserve: 180, reloadMs: 1280, pellets: 1, spreadRad: 0.07, bulletSpeed: 610, piercing: 1, knockback: 24, range: 520, color: '#f59e0b', special: 'none' },
  { id: 'm4_tac', name: 'Carabina M4', shortName: 'M4', category: 'assault', rarity: 'raro', cost: 1250, damage: 29, fireRateMs: 100, magSize: 30, maxReserve: 210, reloadMs: 1050, pellets: 1, spreadRad: 0.045, bulletSpeed: 640, piercing: 1, knockback: 19, range: 540, color: '#cbd5e1', special: 'none' },
  { id: 'scar_h', name: 'SCAR-H Pesado', shortName: 'SCAR', category: 'assault', rarity: 'epico', cost: 1650, damage: 46, fireRateMs: 138, magSize: 24, maxReserve: 168, reloadMs: 1220, pellets: 1, spreadRad: 0.038, bulletSpeed: 660, piercing: 2, knockback: 32, range: 560, color: '#fcd34d', special: 'none' },
  { id: 'famas_b', name: 'FAMAS Ráfaga', shortName: 'FAMAS', category: 'assault', rarity: 'raro', cost: 1150, damage: 24, fireRateMs: 220, magSize: 30, maxReserve: 180, reloadMs: 1100, pellets: 3, spreadRad: 0.07, bulletSpeed: 620, piercing: 0, knockback: 16, range: 500, color: '#fef08a', special: 'none' },
  { id: 'galil_z', name: 'Galil Cazador', shortName: 'GALIL', category: 'assault', rarity: 'epico', cost: 1500, damage: 36, fireRateMs: 112, magSize: 35, maxReserve: 210, reloadMs: 1200, pellets: 1, spreadRad: 0.055, bulletSpeed: 630, piercing: 1, knockback: 22, range: 540, color: '#a3e635', special: 'none' },
  { id: 'pulse_ar', name: 'Rifle de Pulso', shortName: 'PULSO', category: 'assault', rarity: 'legendario', cost: 2400, damage: 48, fireRateMs: 115, magSize: 36, maxReserve: 216, reloadMs: 1100, pellets: 1, spreadRad: 0.03, bulletSpeed: 760, piercing: 2, knockback: 26, range: 590, color: '#38bdf8', special: 'chain' },

  // 25-30: Francotiradores (6)
  { id: 'rifle', name: 'Rifle Perforador', shortName: 'RIF', category: 'sniper', rarity: 'raro', cost: 1000, damage: 82, fireRateMs: 500, magSize: 8, maxReserve: 48, reloadMs: 1400, pellets: 1, spreadRad: 0.01, bulletSpeed: 760, piercing: 3, knockback: 42, range: 640, color: '#38bdf8', special: 'none' },
  { id: 'bolt_sniper', name: 'Cerrojo M24', shortName: 'M24', category: 'sniper', rarity: 'epico', cost: 1500, damage: 155, fireRateMs: 740, magSize: 5, maxReserve: 35, reloadMs: 1500, pellets: 1, spreadRad: 0.005, bulletSpeed: 840, piercing: 4, knockback: 60, range: 700, color: '#e2e8f0', special: 'none' },
  { id: 'dmr_recon', name: 'DMR Reconocimiento', shortName: 'DMR', category: 'sniper', rarity: 'epico', cost: 1650, damage: 76, fireRateMs: 265, magSize: 14, maxReserve: 84, reloadMs: 1200, pellets: 1, spreadRad: 0.012, bulletSpeed: 780, piercing: 2, knockback: 36, range: 660, color: '#bae6fd', special: 'none' },
  { id: 'barrett_50', name: 'Barrett .50 Cal', shortName: '.50C', category: 'sniper', rarity: 'legendario', cost: 2600, damage: 270, fireRateMs: 880, magSize: 5, maxReserve: 25, reloadMs: 1750, pellets: 1, spreadRad: 0.004, bulletSpeed: 920, piercing: 6, knockback: 90, range: 760, color: '#fbbf24', special: 'explosive', blastRadius: 56 },
  { id: 'railgun', name: 'Cañón de Riel', shortName: 'RIEL', category: 'sniper', rarity: 'legendario', cost: 3100, damage: 340, fireRateMs: 790, magSize: 4, maxReserve: 24, reloadMs: 1650, pellets: 1, spreadRad: 0.002, bulletSpeed: 980, piercing: 10, knockback: 80, range: 820, color: '#22d3ee', special: 'chain' },
  { id: 'vampire_sniper', name: 'Fusil Espectral', shortName: 'ESP-S', category: 'sniper', rarity: 'legendario', cost: 2800, damage: 185, fireRateMs: 520, magSize: 6, maxReserve: 36, reloadMs: 1350, pellets: 1, spreadRad: 0.008, bulletSpeed: 860, piercing: 4, knockback: 45, range: 720, color: '#f472b6', special: 'none' },

  // 31-35: Pesadas (5)
  { id: 'lmg_saw', name: 'Ametralladora SAW', shortName: 'SAW', category: 'heavy', rarity: 'epico', cost: 1900, damage: 30, fireRateMs: 92, magSize: 75, maxReserve: 300, reloadMs: 1900, pellets: 1, spreadRad: 0.09, bulletSpeed: 620, piercing: 1, knockback: 22, range: 520, color: '#fbbf24', special: 'none' },
  { id: 'minigun', name: 'Minigun Vulcan', shortName: 'MINI', category: 'heavy', rarity: 'legendario', cost: 2900, damage: 28, fireRateMs: 48, magSize: 120, maxReserve: 480, reloadMs: 2200, pellets: 1, spreadRad: 0.14, bulletSpeed: 640, piercing: 1, knockback: 18, range: 520, color: '#f97316', special: 'none' },
  { id: 'grenade_launch', name: 'Lanzagranadas M79', shortName: 'M79', category: 'heavy', rarity: 'epico', cost: 2100, damage: 145, fireRateMs: 760, magSize: 6, maxReserve: 24, reloadMs: 1650, pellets: 1, spreadRad: 0.04, bulletSpeed: 380, piercing: 0, knockback: 85, range: 430, color: '#f97316', special: 'explosive', blastRadius: 76 },
  { id: 'rpg7', name: 'Lanzacohetes RPG-7', shortName: 'RPG7', category: 'heavy', rarity: 'legendario', cost: 2950, damage: 280, fireRateMs: 1180, magSize: 2, maxReserve: 12, reloadMs: 1950, pellets: 1, spreadRad: 0.02, bulletSpeed: 420, piercing: 0, knockback: 110, range: 580, color: '#ef4444', special: 'explosive', blastRadius: 105 },
  { id: 'flamethrower', name: 'Lanzallamas Ígneo', shortName: 'FUEGO', category: 'heavy', rarity: 'epico', cost: 1850, damage: 16, fireRateMs: 65, magSize: 80, maxReserve: 320, reloadMs: 1600, pellets: 2, spreadRad: 0.24, bulletSpeed: 290, piercing: 3, knockback: 8, range: 215, color: '#fb923c', special: 'burn' },

  // 36-40: Especiales / Ciencia Ficción (5)
  { id: 'plasma_cannon', name: 'Cañón de Plasma', shortName: 'PLAS', category: 'special', rarity: 'legendario', cost: 2700, damage: 115, fireRateMs: 390, magSize: 12, maxReserve: 60, reloadMs: 1400, pellets: 1, spreadRad: 0.025, bulletSpeed: 580, piercing: 2, knockback: 55, range: 560, color: '#38bdf8', special: 'explosive', blastRadius: 58 },
  { id: 'tesla_coil', name: 'Fusil Tesla', shortName: 'TESLA', category: 'special', rarity: 'legendario', cost: 2850, damage: 62, fireRateMs: 210, magSize: 20, maxReserve: 120, reloadMs: 1300, pellets: 1, spreadRad: 0.05, bulletSpeed: 700, piercing: 3, knockback: 18, range: 470, color: '#7dd3fc', special: 'chain' },
  { id: 'cryo_gun', name: 'Rifle Criogénico', shortName: 'CRYO', category: 'special', rarity: 'epico', cost: 2000, damage: 42, fireRateMs: 190, magSize: 24, maxReserve: 144, reloadMs: 1250, pellets: 1, spreadRad: 0.06, bulletSpeed: 520, piercing: 2, knockback: 20, range: 420, color: '#67e8f9', special: 'frost' },
  { id: 'acid_sprayer', name: 'Rociador Tóxico', shortName: 'ACID', category: 'special', rarity: 'epico', cost: 2050, damage: 34, fireRateMs: 145, magSize: 30, maxReserve: 180, reloadMs: 1350, pellets: 2, spreadRad: 0.16, bulletSpeed: 420, piercing: 2, knockback: 14, range: 350, color: '#a3e635', special: 'acid' },
  { id: 'bfg_omega', name: 'Omega X-9000', shortName: 'OMEGA', category: 'special', rarity: 'legendario', cost: 4500, damage: 420, fireRateMs: 1250, magSize: 3, maxReserve: 12, reloadMs: 2100, pellets: 1, spreadRad: 0.01, bulletSpeed: 360, piercing: 12, knockback: 130, range: 640, color: '#c084fc', special: 'explosive', blastRadius: 145 },
];

export const WEAPONS: Record<WeaponId, WeaponDef> = WEAPON_LIST.reduce(
  (acc, w) => {
    acc[w.id] = w;
    return acc;
  },
  {} as Record<WeaponId, WeaponDef>
);

export const WEAPON_CATEGORY_LABELS: Record<WeaponCategory | 'all', string> = {
  all: 'Todas (40)',
  pistol: 'Pistolas',
  shotgun: 'Escopetas',
  smg: 'Subfusiles',
  assault: 'Asalto',
  sniper: 'Francot.',
  heavy: 'Pesadas',
  special: 'Especial',
};

// ---------------- UPGRADES ----------------
export type UpgradeId = 'damage' | 'maxHp' | 'speed' | 'reload' | 'ammo' | 'regen';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  baseCost: number;
  costStep: number;
  maxLevel: number;
}

export const UPGRADE_LIST: UpgradeDef[] = [
  { id: 'damage', name: 'Balas Blindadas', description: '+16% daño con todas las armas', baseCost: 400, costStep: 320, maxLevel: 5 },
  { id: 'maxHp', name: 'Chaleco Táctico', description: '+25 salud máxima y cura total', baseCost: 350, costStep: 280, maxLevel: 5 },
  { id: 'speed', name: 'Botas Ligeras', description: '+8% velocidad de movimiento', baseCost: 300, costStep: 250, maxLevel: 5 },
  { id: 'reload', name: 'Recarga Veloz', description: '+16% velocidad de recarga', baseCost: 350, costStep: 260, maxLevel: 5 },
  { id: 'ammo', name: 'Mochila Munición', description: '+25% munición de reserva', baseCost: 300, costStep: 220, maxLevel: 5 },
  { id: 'regen', name: 'Nano-Curación', description: 'Regenera salud fuera de peligro', baseCost: 600, costStep: 450, maxLevel: 4 },
];

export const UPGRADES: Record<UpgradeId, UpgradeDef> = UPGRADE_LIST.reduce(
  (acc, u) => {
    acc[u.id] = u;
    return acc;
  },
  {} as Record<UpgradeId, UpgradeDef>
);

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number {
  const def = UPGRADES[id];
  return def.baseCost + currentLevel * def.costStep;
}

// ---------------- DEFENSES ----------------
export type DefenseKind = 'fence' | 'mine' | 'turret';

export type DefenseTypeId =
  | 'fence_wood'
  | 'fence_spike'
  | 'fence_electric'
  | 'mine_frag'
  | 'mine_cryo'
  | 'mine_fire'
  | 'turret_mg'
  | 'turret_shotgun'
  | 'turret_laser'
  | 'turret_rocket';

export interface DefenseDef {
  id: DefenseTypeId;
  kind: DefenseKind;
  name: string;
  shortName: string;
  description: string;
  cost: number;
  unlockCost: number; // cost to unlock blueprint (0 = unlocked by default)
  hp: number;
  range: number;
  damage: number;
  fireRateMs: number;
  color: string;
}

export const DEFENSE_LIST: DefenseDef[] = [
  // Fences (3)
  { id: 'fence_wood', kind: 'fence', name: 'Cerca de Madera', shortName: 'Madera', description: 'Barricada básica que frena zombies.', cost: 120, unlockCost: 0, hp: 200, range: 0, damage: 0, fireRateMs: 0, color: '#92400e' },
  { id: 'fence_spike', kind: 'fence', name: 'Cerca de Púas', shortName: 'Púas', description: 'Daña a cada zombie que la golpea.', cost: 240, unlockCost: 450, hp: 310, range: 0, damage: 18, fireRateMs: 500, color: '#94a3b8' },
  { id: 'fence_electric', kind: 'fence', name: 'Barrera Eléctrica', shortName: 'Eléctrica', description: 'Electrocuta y ralentiza hordas.', cost: 420, unlockCost: 900, hp: 420, range: 36, damage: 28, fireRateMs: 420, color: '#38bdf8' },

  // Mines (3)
  { id: 'mine_frag', kind: 'mine', name: 'Mina Explosiva', shortName: 'Explosiva', description: 'Gran explosión de área al contacto.', cost: 180, unlockCost: 0, hp: 1, range: 86, damage: 190, fireRateMs: 0, color: '#ef4444' },
  { id: 'mine_cryo', kind: 'mine', name: 'Mina Criogénica', shortName: 'Cryo', description: 'Congela zombies cercanos por 4s.', cost: 260, unlockCost: 500, hp: 1, range: 96, damage: 55, fireRateMs: 0, color: '#67e8f9' },
  { id: 'mine_fire', kind: 'mine', name: 'Mina Incendiaria', shortName: 'Fuego', description: 'Detona y deja fuego ardiente 5s.', cost: 300, unlockCost: 650, hp: 1, range: 90, damage: 110, fireRateMs: 0, color: '#f97316' },

  // Turrets (4)
  { id: 'turret_mg', kind: 'turret', name: 'Torreta Ametralladora', shortName: 'T-MG', description: 'Fuego continuo de largo alcance.', cost: 450, unlockCost: 0, hp: 220, range: 220, damage: 16, fireRateMs: 190, color: '#fbbf24' },
  { id: 'turret_shotgun', kind: 'turret', name: 'Torreta Escopeta', shortName: 'T-ESC', description: 'Disparo en abanico que empuja.', cost: 650, unlockCost: 700, hp: 260, range: 155, damage: 15, fireRateMs: 680, color: '#fb923c' },
  { id: 'turret_laser', kind: 'turret', name: 'Torreta Láser', shortName: 'T-LAS', description: 'Rayo perforante de alta precisión.', cost: 950, unlockCost: 1100, hp: 290, range: 290, damage: 56, fireRateMs: 520, color: '#22d3ee' },
  { id: 'turret_rocket', kind: 'turret', name: 'Torreta Misiles', shortName: 'T-RPG', description: 'Lanza cohetes explosivos de área.', cost: 1350, unlockCost: 1600, hp: 340, range: 310, damage: 115, fireRateMs: 1350, color: '#f43f5e' },
];

export const DEFENSES: Record<DefenseTypeId, DefenseDef> = DEFENSE_LIST.reduce(
  (acc, d) => {
    acc[d.id] = d;
    return acc;
  },
  {} as Record<DefenseTypeId, DefenseDef>
);

export const MYSTERY_BOX_COST = 950;
export const MEDKIT_SHOP_COST = 280;
export const AMMO_SHOP_COST = 220;
export const EMP_SHOP_COST = 420;
export const EXTRACTION_UNLOCK_WAVE = 3;
export const EXTRACTION_HOLD_SECONDS = 25;
export const WAVES_PER_MAP = 50;
export const HORDE_EVENT_INTERVAL = 5;

export interface HordeEventDef {
  id: 'runners' | 'acid_rain' | 'brutes' | 'blood_frenzy' | 'double_boss';
  name: string;
  description: string;
  color: string;
  pointMult: number;
  clearBonus: number;
}

export const HORDE_EVENTS: HordeEventDef[] = [
  {
    id: 'runners',
    name: 'Invasión de Corredores',
    description: 'Oleada veloz de corredores · Puntos ×1.5',
    color: '#fbbf24',
    pointMult: 1.5,
    clearBonus: 600,
  },
  {
    id: 'acid_rain',
    name: 'Lluvia de Ácidos',
    description: 'Escupidores y charcos tóxicos del cielo · Puntos ×1.75',
    color: '#a3e635',
    pointMult: 1.75,
    clearBonus: 750,
  },
  {
    id: 'brutes',
    name: 'Marcha de Titanes',
    description: 'Horda pesada llena de brutos · Puntos ×2',
    color: '#f87171',
    pointMult: 2,
    clearBonus: 900,
  },
  {
    id: 'blood_frenzy',
    name: 'Frenesí de Sangre',
    description: 'Enemigos +25% y velocidad +22% · Puntos ×2',
    color: '#ef4444',
    pointMult: 2,
    clearBonus: 1000,
  },
  {
    id: 'double_boss',
    name: 'Asalto de Jefes',
    description: 'Dos jefes simultáneos al final de la oleada · Puntos ×2',
    color: '#c084fc',
    pointMult: 2,
    clearBonus: 1200,
  },
];
