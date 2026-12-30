import {
  DEFENSE_LIST,
  UPGRADE_LIST,
  WEAPON_LIST,
  type DefenseKind,
  type DefenseTypeId,
  type UpgradeId,
  type WeaponId,
} from './catalog.ts';
import { BOSS_NAMES, BOSS_ORDER, MAPS, MAP_ORDER, type BossType, type GameMode, type MapId, type ZombieType } from './types.ts';

export interface MatchHistoryEntry {
  id: string;
  endedAt: number;
  result: 'victory' | 'game_over';
  mapId: MapId;
  mode: GameMode;
  nightmare: boolean;
  wave: number;
  kills: number;
  bossKills: number;
  revives: number;
  score: number;
  durationSeconds: number;
  playersCount: number;
  accuracyPct: number;
}

export type AchievementCategory =
  | 'armas'
  | 'bajas'
  | 'escenarios'
  | 'defensas'
  | 'armeria'
  | 'supervivencia'
  | 'jefes'
  | 'mejoras'
  | 'infectados'
  | 'cooperativo'
  | 'extraccion'
  | 'legendarios';

export type AchievementRarity = 'bronce' | 'plata' | 'oro' | 'platino';

export const ACHIEVEMENT_CATEGORY_LABELS: Record<AchievementCategory | 'all', string> = {
  all: 'Todas',
  legendarios: 'Legendarios (40)',
  armas: 'Armas (120)',
  bajas: 'Bajas y Rachas',
  escenarios: 'Escenarios',
  defensas: 'Defensas',
  armeria: 'Armería y Caja',
  supervivencia: 'Supervivencia',
  jefes: 'Jefes',
  mejoras: 'Mejoras',
  infectados: 'Infectados',
  cooperativo: 'Cooperativo',
  extraccion: 'Extracción',
};

export interface PlayerProgressStats {
  totalKills: number;
  maxKillsInMatch: number;
  maxCombo: number;
  bossKillsTotal: number;
  bossKillsByType: Record<BossType, number>;
  zombieKillsByType: Record<ZombieType, number>;
  weaponKills: Record<string, number>;
  weaponKillsWithTurret: number;
  defenseKills: number;
  defensesPlacedTotal: number;
  defensesPlacedByType: Record<string, number>;
  defensesUnlocked: string[];
  weaponsOwnedEver: string[];
  weaponsBoughtTotal: number;
  mysteryBoxSpins: number;
  legendaryBoxWins: number;
  pointsEarnedTotal: number;
  pointsSpentTotal: number;
  upgradesBoughtTotal: number;
  upgradeMaxLevelByType: Record<string, number>;
  dashesUsed: number;
  empsUsed: number;
  medkitsUsed: number;
  ammoUsed: number;
  reloadsDone: number;
  revivesTotal: number;
  coopMatchesPlayed: number;
  chatMessagesSent: number;
  matchesPlayed: number;
  maxWaveReached: number;
  totalMinutesSurvived: number;
  totalPlaySeconds: number;
  shotsFired: number;
  shotsHit: number;
  shotsFiredByCategory: Record<string, number>;
  shotsHitByCategory: Record<string, number>;
  matchHistory: MatchHistoryEntry[];
  extractionsActivated: number;
  extractionsCompleted: number;
  coopExtractionsCompleted: number;
  noDownExtractions: number;
  mapPlays: Record<string, number>;
  mapMaxWave: Record<string, number>;
  mapBossKills: Record<string, number>;
  mapExtractions: Record<string, number>;
  nightmareKills: number;
  nightmareBossKills: number;
  nightmareMaxWave: number;
  nightmareExtractions: number;
  hordeEventsCleared: number;
}

export function createEmptyStats(): PlayerProgressStats {
  return {
    totalKills: 0,
    maxKillsInMatch: 0,
    maxCombo: 1,
    bossKillsTotal: 0,
    bossKillsByType: {
      titan: 0,
      acid_queen: 0,
      necromancer: 0,
      cyborg: 0,
      pyro_lord: 0,
      cryo_goliath: 0,
      shadow_stalker: 0,
      plague_doctor: 0,
      volt_warden: 0,
      void_overlord: 0,
    },
    zombieKillsByType: { walker: 0, runner: 0, brute: 0, spitter: 0 },
    weaponKills: {},
    weaponKillsWithTurret: 0,
    defenseKills: 0,
    defensesPlacedTotal: 0,
    defensesPlacedByType: {},
    defensesUnlocked: ['fence_wood', 'mine_frag', 'turret_mg'],
    weaponsOwnedEver: ['pistol'],
    weaponsBoughtTotal: 0,
    mysteryBoxSpins: 0,
    legendaryBoxWins: 0,
    pointsEarnedTotal: 0,
    pointsSpentTotal: 0,
    upgradesBoughtTotal: 0,
    upgradeMaxLevelByType: {},
    dashesUsed: 0,
    empsUsed: 0,
    medkitsUsed: 0,
    ammoUsed: 0,
    reloadsDone: 0,
    revivesTotal: 0,
    coopMatchesPlayed: 0,
    chatMessagesSent: 0,
    matchesPlayed: 0,
    maxWaveReached: 0,
    totalMinutesSurvived: 0,
    totalPlaySeconds: 0,
    shotsFired: 0,
    shotsHit: 0,
    shotsFiredByCategory: {},
    shotsHitByCategory: {},
    matchHistory: [],
    extractionsActivated: 0,
    extractionsCompleted: 0,
    coopExtractionsCompleted: 0,
    noDownExtractions: 0,
    mapPlays: {},
    mapMaxWave: {},
    mapBossKills: {},
    mapExtractions: {},
    nightmareKills: 0,
    nightmareBossKills: 0,
    nightmareMaxWave: 0,
    nightmareExtractions: 0,
    hordeEventsCleared: 0,
  };
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  target: number;
  rewardPoints: number;
  rewardXp: number;
  getProgress: (s: PlayerProgressStats) => number;
}

function makeAch(def: AchievementDef): AchievementDef {
  return def;
}

function buildAllAchievements(): AchievementDef[] {
  const list: AchievementDef[] = [];

  // 1. Maestría de Armas (40 × 3 = 120 logros)
  for (const w of WEAPON_LIST) {
    const tiers: { suffix: string; label: string; target: number; rarity: AchievementRarity; pts: number; xp: number }[] = [
      { suffix: 't1', label: 'Aprendiz', target: 25, rarity: 'bronce', pts: 150, xp: 60 },
      { suffix: 't2', label: 'Tirador', target: 100, rarity: 'plata', pts: 350, xp: 140 },
      { suffix: 't3', label: 'Maestro', target: 300, rarity: 'oro', pts: 750, xp: 300 },
    ];
    for (const t of tiers) {
      list.push(
        makeAch({
          id: `wpn_${w.id}_${t.suffix}`,
          title: `${t.label}: ${w.name}`,
          description: `Elimina ${t.target} zombies usando ${w.name}.`,
          category: 'armas',
          rarity: t.rarity,
          target: t.target,
          rewardPoints: t.pts,
          rewardXp: t.xp,
          getProgress: (s) => s.weaponKills[w.id] || 0,
        })
      );
    }
  }

  // 2. Bajas y Rachas (36 logros)
  const killMilestones: [number, AchievementRarity, number, number][] = [
    [10, 'bronce', 100, 40],
    [25, 'bronce', 150, 60],
    [50, 'bronce', 200, 80],
    [100, 'bronce', 250, 100],
    [200, 'plata', 320, 130],
    [350, 'plata', 380, 150],
    [500, 'plata', 450, 180],
    [750, 'plata', 550, 210],
    [1000, 'oro', 700, 280],
    [1500, 'oro', 800, 320],
    [2000, 'oro', 900, 360],
    [3000, 'oro', 1050, 420],
    [5000, 'oro', 1250, 500],
    [7500, 'platino', 1500, 600],
    [10000, 'platino', 1800, 750],
    [15000, 'platino', 2200, 900],
    [25000, 'platino', 2800, 1200],
    [50000, 'platino', 4000, 1800],
  ];
  for (const [n, rarity, pts, xp] of killMilestones) {
    list.push(
      makeAch({
        id: `kills_total_${n}`,
        title: `Cazador ${n.toLocaleString('es-ES')}`,
        description: `Acumula ${n.toLocaleString('es-ES')} bajas de zombies en total.`,
        category: 'bajas',
        rarity,
        target: n,
        rewardPoints: pts,
        rewardXp: xp,
        getProgress: (s) => s.totalKills,
      })
    );
  }
  const matchKills: [number, AchievementRarity, number, number][] = [
    [20, 'bronce', 120, 50],
    [40, 'bronce', 180, 75],
    [75, 'plata', 280, 120],
    [120, 'plata', 400, 160],
    [180, 'oro', 550, 230],
    [250, 'oro', 750, 300],
    [350, 'oro', 950, 380],
    [500, 'platino', 1400, 550],
    [750, 'platino', 2000, 800],
  ];
  for (const [n, rarity, pts, xp] of matchKills) {
    list.push(
      makeAch({
        id: `kills_match_${n}`,
        title: `Masacre de ${n}`,
        description: `Consigue ${n} bajas en una sola partida.`,
        category: 'bajas',
        rarity,
        target: n,
        rewardPoints: pts,
        rewardXp: xp,
        getProgress: (s) => s.maxKillsInMatch,
      })
    );
  }
  for (let c = 2; c <= 10; c++) {
    list.push(
      makeAch({
        id: `combo_${c}`,
        title: `Racha Imparable x${c}`,
        description: `Alcanza una racha de bajas x${c}.`,
        category: 'bajas',
        rarity: c <= 4 ? 'bronce' : c <= 7 ? 'plata' : c <= 9 ? 'oro' : 'platino',
        target: c,
        rewardPoints: c * 85,
        rewardXp: c * 35,
        getProgress: (s) => s.maxCombo,
      })
    );
  }

  // 3. Escenarios (6 mapas × 6 = 36 logros)
  for (const mapId of MAP_ORDER) {
    const m = MAPS[mapId];
    list.push(
      makeAch({ id: `map_${mapId}_play`, title: `Explorador: ${m.name}`, description: `Juega una partida en ${m.name}.`, category: 'escenarios', rarity: 'bronce', target: 1, rewardPoints: 120, rewardXp: 50, getProgress: (s) => s.mapPlays[mapId] || 0 }),
      makeAch({ id: `map_${mapId}_w3`, title: `Superviviente: ${m.name}`, description: `Llega a la oleada 3 en ${m.name}.`, category: 'escenarios', rarity: 'bronce', target: 3, rewardPoints: 220, rewardXp: 90, getProgress: (s) => s.mapMaxWave[mapId] || 0 }),
      makeAch({ id: `map_${mapId}_w5`, title: `Veterano: ${m.name}`, description: `Llega a la oleada 5 en ${m.name}.`, category: 'escenarios', rarity: 'plata', target: 5, rewardPoints: 420, rewardXp: 170, getProgress: (s) => s.mapMaxWave[mapId] || 0 }),
      makeAch({ id: `map_${mapId}_w10`, title: `Leyenda: ${m.name}`, description: `Llega a la oleada 10 en ${m.name}.`, category: 'escenarios', rarity: 'oro', target: 10, rewardPoints: 950, rewardXp: 380, getProgress: (s) => s.mapMaxWave[mapId] || 0 }),
      makeAch({ id: `map_${mapId}_boss`, title: `Cazajefes: ${m.name}`, description: `Elimina un jefe en ${m.name}.`, category: 'escenarios', rarity: 'plata', target: 1, rewardPoints: 350, rewardXp: 150, getProgress: (s) => s.mapBossKills[mapId] || 0 }),
      makeAch({ id: `map_${mapId}_ext`, title: `Escape: ${m.name}`, description: `Completa una extracción en ${m.name}.`, category: 'escenarios', rarity: 'oro', target: 1, rewardPoints: 750, rewardXp: 320, getProgress: (s) => s.mapExtractions[mapId] || 0 }),
    );
  }

  // 4. Defensas Tácticas (35 logros)
  for (const d of DEFENSE_LIST) {
    list.push(
      makeAch({
        id: `def_use_${d.id}`,
        title: `Ingeniero: ${d.name}`,
        description: `Despliega 1 ${d.name} en combate.`,
        category: 'defensas',
        rarity: d.unlockCost === 0 ? 'bronce' : 'plata',
        target: 1,
        rewardPoints: 180,
        rewardXp: 75,
        getProgress: (s) => s.defensesPlacedByType[d.id] || 0,
      })
    );
  }
  const lockedDefs = DEFENSE_LIST.filter((d) => d.unlockCost > 0);
  for (const d of lockedDefs) {
    list.push(
      makeAch({
        id: `def_unlock_${d.id}`,
        title: `Plano: ${d.shortName}`,
        description: `Desbloquea el plano de ${d.name}.`,
        category: 'defensas',
        rarity: 'plata',
        target: 1,
        rewardPoints: 260,
        rewardXp: 110,
        getProgress: (s) => (s.defensesUnlocked.includes(d.id) ? 1 : 0),
      })
    );
  }
  for (const t of [5, 10, 25, 50, 100, 250]) {
    list.push(
      makeAch({
        id: `def_placed_${t}`,
        title: `Fortaleza x${t}`,
        description: `Coloca ${t} defensas en total.`,
        category: 'defensas',
        rarity: t <= 10 ? 'bronce' : t <= 50 ? 'plata' : 'oro',
        target: t,
        rewardPoints: Math.min(1200, 120 + t * 5),
        rewardXp: Math.min(500, 50 + t * 2),
        getProgress: (s) => s.defensesPlacedTotal,
      })
    );
  }
  for (const k of [10, 25, 50, 100, 250, 500]) {
    list.push(
      makeAch({
        id: `def_kills_${k}`,
        title: `Defensa Letal ${k}`,
        description: `Logra ${k} bajas con torretas, minas o cercas.`,
        category: 'defensas',
        rarity: k <= 25 ? 'bronce' : k <= 100 ? 'plata' : 'oro',
        target: k,
        rewardPoints: Math.min(1500, 140 + k * 3),
        rewardXp: Math.min(600, 60 + k),
        getProgress: (s) => s.defenseKills,
      })
    );
  }
  for (const d of DEFENSE_LIST.slice(0, 6)) {
    list.push(
      makeAch({
        id: `def_master_${d.id}`,
        title: `Maestro: ${d.shortName}`,
        description: `Despliega ${d.name} 10 veces.`,
        category: 'defensas',
        rarity: 'oro',
        target: 10,
        rewardPoints: 450,
        rewardXp: 190,
        getProgress: (s) => s.defensesPlacedByType[d.id] || 0,
      })
    );
  }

  // 5. Armería y Caja Misteriosa (35 logros)
  for (const n of [2, 4, 6, 10, 15, 20, 25, 30, 35, 40]) {
    list.push(
      makeAch({
        id: `arm_col_${n}`,
        title: `Coleccionista (${n}/40)`,
        description: `Posee ${n} armas distintas en tu historial.`,
        category: 'armeria',
        rarity: n <= 6 ? 'bronce' : n <= 20 ? 'plata' : n <= 35 ? 'oro' : 'platino',
        target: n,
        rewardPoints: n * 60,
        rewardXp: n * 25,
        getProgress: (s) => s.weaponsOwnedEver.length,
      })
    );
  }
  for (const n of [1, 3, 5, 10, 20, 35, 50, 100]) {
    list.push(
      makeAch({
        id: `box_spin_${n}`,
        title: `Giro Misterioso x${n}`,
        description: `Usa la Caja Misteriosa ${n} veces.`,
        category: 'armeria',
        rarity: n <= 3 ? 'bronce' : n <= 10 ? 'plata' : n <= 35 ? 'oro' : 'platino',
        target: n,
        rewardPoints: 140 + n * 25,
        rewardXp: 60 + n * 12,
        getProgress: (s) => s.mysteryBoxSpins,
      })
    );
  }
  for (const n of [1, 3, 5, 10, 20]) {
    list.push(
      makeAch({
        id: `box_leg_${n}`,
        title: `Suerte Legendaria x${n}`,
        description: `Consigue ${n} armas legendarias en la Caja Misteriosa.`,
        category: 'armeria',
        rarity: n === 1 ? 'plata' : n <= 5 ? 'oro' : 'platino',
        target: n,
        rewardPoints: 300 + n * 150,
        rewardXp: 140 + n * 60,
        getProgress: (s) => s.legendaryBoxWins,
      })
    );
  }
  for (const pts of [1000, 2500, 5000, 10000, 25000, 50000, 100000]) {
    list.push(
      makeAch({
        id: `pts_earn_${pts}`,
        title: `Fortuna ${pts.toLocaleString('es-ES')}`,
        description: `Acumula ${pts.toLocaleString('es-ES')} puntos ganados.`,
        category: 'armeria',
        rarity: pts <= 5000 ? 'bronce' : pts <= 25000 ? 'plata' : 'oro',
        target: pts,
        rewardPoints: Math.min(1800, 150 + Math.round(pts * 0.02)),
        rewardXp: Math.min(700, 70 + Math.round(pts * 0.01)),
        getProgress: (s) => s.pointsEarnedTotal,
      })
    );
  }
  for (const n of [1, 5, 15, 30, 60]) {
    list.push(
      makeAch({
        id: `shop_buy_${n}`,
        title: `Cliente Fiel x${n}`,
        description: `Compra ${n} armas en la armería.`,
        category: 'armeria',
        rarity: n <= 5 ? 'bronce' : n <= 15 ? 'plata' : 'oro',
        target: n,
        rewardPoints: 150 + n * 20,
        rewardXp: 65 + n * 10,
        getProgress: (s) => s.weaponsBoughtTotal,
      })
    );
  }

  // 6. Supervivencia y Oleadas (32 logros)
  const waveMilestones = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 25];
  for (const w of waveMilestones) {
    list.push(
      makeAch({
        id: `wave_reach_${w}`,
        title: `Oleada ${w} Superada`,
        description: `Alcanza la oleada ${w} en cualquier escenario.`,
        category: 'supervivencia',
        rarity: w <= 4 ? 'bronce' : w <= 9 ? 'plata' : w <= 16 ? 'oro' : 'platino',
        target: w,
        rewardPoints: 100 + w * 75,
        rewardXp: 45 + w * 30,
        getProgress: (s) => s.maxWaveReached,
      })
    );
  }
  for (const m of [1, 5, 10, 25, 50, 100, 200]) {
    list.push(
      makeAch({
        id: `matches_${m}`,
        title: `Veterano ${m} Partidas`,
        description: `Juega ${m} partidas en Zona Muerta.`,
        category: 'supervivencia',
        rarity: m <= 5 ? 'bronce' : m <= 25 ? 'plata' : m <= 100 ? 'oro' : 'platino',
        target: m,
        rewardPoints: 120 + m * 10,
        rewardXp: 50 + m * 5,
        getProgress: (s) => s.matchesPlayed,
      })
    );
  }
  for (const min of [5, 15, 30, 60, 120, 240, 480, 600, 1000]) {
    list.push(
      makeAch({
        id: `time_min_${min}`,
        title: `Resistente ${min}m`,
        description: `Sobrevive ${min} minutos acumulados en combate.`,
        category: 'supervivencia',
        rarity: min <= 30 ? 'bronce' : min <= 120 ? 'plata' : min <= 480 ? 'oro' : 'platino',
        target: min,
        rewardPoints: Math.min(2000, 150 + min * 2),
        rewardXp: Math.min(800, 60 + min),
        getProgress: (s) => Math.floor(s.totalMinutesSurvived),
      })
    );
  }

  // 7. Jefes de Oleada (58 logros)
  const bosses: BossType[] = BOSS_ORDER;
  for (const bt of bosses) {
    for (const n of [1, 3, 5, 10, 20]) {
      list.push(
        makeAch({
          id: `boss_${bt}_${n}`,
          title: `Verdugo: ${BOSS_NAMES[bt]} x${n}`,
          description: `Derrota a ${BOSS_NAMES[bt]} ${n} ${n === 1 ? 'vez' : 'veces'}.`,
          category: 'jefes',
          rarity: n === 1 ? 'bronce' : n <= 5 ? 'plata' : n === 10 ? 'oro' : 'platino',
          target: n,
          rewardPoints: 250 + n * 100,
          rewardXp: 110 + n * 45,
          getProgress: (s) => s.bossKillsByType[bt] || 0,
        })
      );
    }
  }
  for (const n of [1, 3, 5, 10, 20, 35, 50, 100]) {
    list.push(
      makeAch({
        id: `boss_total_${n}`,
        title: `Cazador de Jefes x${n}`,
        description: `Elimina ${n} jefes de oleada en total.`,
        category: 'jefes',
        rarity: n <= 3 ? 'bronce' : n <= 10 ? 'plata' : n <= 35 ? 'oro' : 'platino',
        target: n,
        rewardPoints: 220 + n * 40,
        rewardXp: 95 + n * 18,
        getProgress: (s) => s.bossKillsTotal,
      })
    );
  }

  // 8. Mejoras y Habilidades (28 logros)
  for (const u of UPGRADE_LIST) {
    for (const lvl of [1, 3, u.maxLevel]) {
      list.push(
        makeAch({
          id: `upg_${u.id}_${lvl}`,
          title: `${u.name} Nv.${lvl}`,
          description: `Alcanza el nivel ${lvl} en ${u.name}.`,
          category: 'mejoras',
          rarity: lvl === 1 ? 'bronce' : lvl === 3 ? 'plata' : 'oro',
          target: lvl,
          rewardPoints: lvl * 180,
          rewardXp: lvl * 75,
          getProgress: (s) => s.upgradeMaxLevelByType[u.id] || 0,
        })
      );
    }
  }
  for (const n of [10, 50, 150, 400, 1000]) {
    list.push(
      makeAch({
        id: `dash_${n}`,
        title: `Reflejos Felinos x${n}`,
        description: `Usa la esquiva táctica ${n} veces.`,
        category: 'mejoras',
        rarity: n <= 50 ? 'bronce' : n <= 400 ? 'plata' : 'oro',
        target: n,
        rewardPoints: 100 + Math.round(n * 0.8),
        rewardXp: 45 + Math.round(n * 0.3),
        getProgress: (s) => s.dashesUsed,
      })
    );
  }
  for (const n of [1, 5, 15, 40, 100]) {
    list.push(
      makeAch({
        id: `emp_${n}`,
        title: `Choque EMP x${n}`,
        description: `Activa ${n} pulsos EMP.`,
        category: 'mejoras',
        rarity: n <= 5 ? 'bronce' : n <= 40 ? 'plata' : 'oro',
        target: n,
        rewardPoints: 140 + n * 15,
        rewardXp: 60 + n * 8,
        getProgress: (s) => s.empsUsed,
      })
    );
  }

  // 9. Tipos de Infectados (28 logros)
  const zLabels: Record<ZombieType, string> = {
    walker: 'Caminantes',
    runner: 'Corredores',
    brute: 'Brutos',
    spitter: 'Escupidores',
  };
  const zTypes: ZombieType[] = ['walker', 'runner', 'brute', 'spitter'];
  for (const zt of zTypes) {
    const targets = zt === 'walker' ? [25, 100, 250, 500, 1000, 2500, 5000] : [10, 25, 60, 120, 250, 500, 1000];
    for (const n of targets) {
      list.push(
        makeAch({
          id: `z_${zt}_${n}`,
          title: `Extermina ${zLabels[zt]} ${n}`,
          description: `Elimina ${n} ${zLabels[zt].toLowerCase()}.`,
          category: 'infectados',
          rarity: n <= 60 ? 'bronce' : n <= 250 ? 'plata' : n <= 1000 ? 'oro' : 'platino',
          target: n,
          rewardPoints: Math.min(1800, 120 + Math.round(n * 0.6)),
          rewardXp: Math.min(700, 50 + Math.round(n * 0.25)),
          getProgress: (s) => s.zombieKillsByType[zt] || 0,
        })
      );
    }
  }

  // 10. Cooperativo y Rescates (25 logros)
  for (const n of [1, 3, 5, 10, 20, 35, 50, 100]) {
    list.push(
      makeAch({
        id: `coop_match_${n}`,
        title: `Escuadrón x${n}`,
        description: `Juega ${n} partidas en modo cooperativo.`,
        category: 'cooperativo',
        rarity: n <= 5 ? 'bronce' : n <= 20 ? 'plata' : n <= 50 ? 'oro' : 'platino',
        target: n,
        rewardPoints: 160 + n * 18,
        rewardXp: 70 + n * 8,
        getProgress: (s) => s.coopMatchesPlayed,
      })
    );
  }
  for (const n of [1, 3, 5, 10, 20, 35, 50, 75, 100]) {
    list.push(
      makeAch({
        id: `revive_${n}`,
        title: `Médico de Campo x${n}`,
        description: `Revive a aliados caídos ${n} veces.`,
        category: 'cooperativo',
        rarity: n <= 3 ? 'bronce' : n <= 20 ? 'plata' : n <= 50 ? 'oro' : 'platino',
        target: n,
        rewardPoints: 200 + n * 25,
        rewardXp: 90 + n * 12,
        getProgress: (s) => s.revivesTotal,
      })
    );
  }
  for (const n of [1, 5, 15, 30, 60, 100, 200, 300]) {
    list.push(
      makeAch({
        id: `chat_${n}`,
        title: `Comunicador x${n}`,
        description: `Envía ${n} mensajes en el chat del equipo.`,
        category: 'cooperativo',
        rarity: n <= 15 ? 'bronce' : n <= 60 ? 'plata' : 'oro',
        target: n,
        rewardPoints: 90 + n * 4,
        rewardXp: 40 + n * 2,
        getProgress: (s) => s.chatMessagesSent,
      })
    );
  }

  // 11. Modo Extracción (25 logros)
  for (const n of [1, 3, 5, 10, 20, 35, 50]) {
    list.push(
      makeAch({
        id: `ext_act_${n}`,
        title: `Llamada al Helicóptero x${n}`,
        description: `Activa la zona de extracción ${n} veces.`,
        category: 'extraccion',
        rarity: n <= 3 ? 'bronce' : n <= 10 ? 'plata' : n <= 35 ? 'oro' : 'platino',
        target: n,
        rewardPoints: 220 + n * 40,
        rewardXp: 90 + n * 18,
        getProgress: (s) => s.extractionsActivated,
      })
    );
  }
  for (const n of [1, 2, 3, 5, 10, 20, 35, 50]) {
    list.push(
      makeAch({
        id: `ext_win_${n}`,
        title: `Escape Exitoso x${n}`,
        description: `Completa ${n} extracciones exitosas.`,
        category: 'extraccion',
        rarity: n <= 2 ? 'plata' : n <= 10 ? 'oro' : 'platino',
        target: n,
        rewardPoints: 400 + n * 90,
        rewardXp: 180 + n * 40,
        getProgress: (s) => s.extractionsCompleted,
      })
    );
  }
  for (const n of [1, 3, 5, 10, 20]) {
    list.push(
      makeAch({
        id: `ext_coop_${n}`,
        title: `Evacuación en Equipo x${n}`,
        description: `Completa ${n} extracciones en cooperativo.`,
        category: 'extraccion',
        rarity: n === 1 ? 'plata' : n <= 5 ? 'oro' : 'platino',
        target: n,
        rewardPoints: 500 + n * 120,
        rewardXp: 220 + n * 55,
        getProgress: (s) => s.coopExtractionsCompleted,
      })
    );
  }
  for (const n of [1, 3, 5, 10, 20]) {
    list.push(
      makeAch({
        id: `ext_clean_${n}`,
        title: `Extracción Intacta x${n}`,
        description: `Extrae sin caer ni una sola vez (${n} veces).`,
        category: 'extraccion',
        rarity: n === 1 ? 'oro' : 'platino',
        target: n,
        rewardPoints: 650 + n * 150,
        rewardXp: 280 + n * 70,
        getProgress: (s) => s.noDownExtractions,
      })
    );
  }

  // 12. Logros Legendarios Ultra-Difíciles (40 logros — desbloquean los 40 ítems legendarios)
  const legDefs: Array<{
    id: string;
    title: string;
    description: string;
    target: number;
    pts: number;
    xp: number;
    getProgress: (s: PlayerProgressStats) => number;
  }> = [
    { id: 'leg_kills_10000', title: 'Cosechador de Ceniza', description: 'Elimina 10,000 zombies en total.', target: 10000, pts: 3000, xp: 1500, getProgress: (s) => s.totalKills },
    { id: 'leg_kills_25000', title: 'Segador Implacable', description: 'Elimina 25,000 zombies en total.', target: 25000, pts: 4000, xp: 2000, getProgress: (s) => s.totalKills },
    { id: 'leg_kills_50000', title: 'Verdugo de la Horda', description: 'Elimina 50,000 zombies en total.', target: 50000, pts: 5000, xp: 2500, getProgress: (s) => s.totalKills },
    { id: 'leg_kills_100000', title: 'Sol de Exterminio', description: 'Elimina 100,000 zombies en total.', target: 100000, pts: 7000, xp: 3500, getProgress: (s) => s.totalKills },
    { id: 'leg_kills_250000', title: 'Dios del Apocalipsis', description: 'Elimina 250,000 zombies en total.', target: 250000, pts: 10000, xp: 5000, getProgress: (s) => s.totalKills },

    { id: 'leg_nm_kills_1000', title: 'Pesadilla Naciente', description: 'Elimina 1,000 zombies en Modo Pesadilla.', target: 1000, pts: 3000, xp: 1500, getProgress: (s) => s.nightmareKills },
    { id: 'leg_nm_kills_2500', title: 'Sangre en Pesadilla', description: 'Elimina 2,500 zombies en Modo Pesadilla.', target: 2500, pts: 4000, xp: 2000, getProgress: (s) => s.nightmareKills },
    { id: 'leg_nm_kills_5000', title: 'Purgatorio Carmesí', description: 'Elimina 5,000 zombies en Modo Pesadilla.', target: 5000, pts: 5500, xp: 2600, getProgress: (s) => s.nightmareKills },
    { id: 'leg_nm_kills_10000', title: 'Señor de la Pesadilla', description: 'Elimina 10,000 zombies en Modo Pesadilla.', target: 10000, pts: 7500, xp: 3600, getProgress: (s) => s.nightmareKills },
    { id: 'leg_nm_kills_25000', title: 'Abismo Eterno', description: 'Elimina 25,000 zombies en Modo Pesadilla.', target: 25000, pts: 10000, xp: 5000, getProgress: (s) => s.nightmareKills },

    { id: 'leg_boss_50', title: 'Quebrantatitanes', description: 'Derrota 50 jefes de oleada.', target: 50, pts: 3200, xp: 1600, getProgress: (s) => s.bossKillsTotal },
    { id: 'leg_boss_100', title: 'Cazador de Colosos', description: 'Derrota 100 jefes de oleada.', target: 100, pts: 4500, xp: 2200, getProgress: (s) => s.bossKillsTotal },
    { id: 'leg_boss_250', title: 'Azote de Titanes', description: 'Derrota 250 jefes de oleada.', target: 250, pts: 6000, xp: 3000, getProgress: (s) => s.bossKillsTotal },
    { id: 'leg_boss_500', title: 'Exterminio Omega', description: 'Derrota 500 jefes de oleada.', target: 500, pts: 8000, xp: 4000, getProgress: (s) => s.bossKillsTotal },
    { id: 'leg_boss_1000', title: 'Mataleviatanes', description: 'Derrota 1,000 jefes de oleada.', target: 1000, pts: 12000, xp: 6000, getProgress: (s) => s.bossKillsTotal },

    { id: 'leg_nm_boss_10', title: 'Domador de Pesadilla', description: 'Derrota 10 jefes en Modo Pesadilla.', target: 10, pts: 3000, xp: 1500, getProgress: (s) => s.nightmareBossKills },
    { id: 'leg_nm_boss_25', title: 'Espectro Letal', description: 'Derrota 25 jefes en Modo Pesadilla.', target: 25, pts: 4200, xp: 2100, getProgress: (s) => s.nightmareBossKills },
    { id: 'leg_nm_boss_50', title: 'Verdugo del Vacío', description: 'Derrota 50 jefes en Modo Pesadilla.', target: 50, pts: 6000, xp: 3000, getProgress: (s) => s.nightmareBossKills },
    { id: 'leg_nm_boss_100', title: 'Sombra Inmortal', description: 'Derrota 100 jefes en Modo Pesadilla.', target: 100, pts: 8500, xp: 4200, getProgress: (s) => s.nightmareBossKills },
    { id: 'leg_nm_boss_250', title: 'Monarca del Vacío', description: 'Derrota 250 jefes en Modo Pesadilla.', target: 250, pts: 12000, xp: 6000, getProgress: (s) => s.nightmareBossKills },

    { id: 'leg_wave_35', title: 'Muralla de Acero', description: 'Alcanza la oleada 35 en una partida.', target: 35, pts: 3000, xp: 1500, getProgress: (s) => s.maxWaveReached },
    { id: 'leg_wave_50', title: 'Conquistador de Sector', description: 'Alcanza la oleada 50 y rota de mapa.', target: 50, pts: 5000, xp: 2500, getProgress: (s) => s.maxWaveReached },
    { id: 'leg_wave_75', title: 'Superviviente Glaciar', description: 'Alcanza la oleada 75 en Supervivencia.', target: 75, pts: 6500, xp: 3200, getProgress: (s) => s.maxWaveReached },
    { id: 'leg_wave_100', title: 'Centurión Eterno', description: 'Alcanza la oleada 100 en Supervivencia.', target: 100, pts: 9000, xp: 4500, getProgress: (s) => s.maxWaveReached },
    { id: 'leg_wave_150', title: 'Inmortal de Zona Muerta', description: 'Alcanza la oleada 150 en Supervivencia.', target: 150, pts: 15000, xp: 7500, getProgress: (s) => s.maxWaveReached },

    { id: 'leg_nm_wave_15', title: 'Heredero del Rayo', description: 'Alcanza la oleada 15 en Modo Pesadilla.', target: 15, pts: 3500, xp: 1800, getProgress: (s) => s.nightmareMaxWave },
    { id: 'leg_nm_wave_25', title: 'Corazón de Tormenta', description: 'Alcanza la oleada 25 en Modo Pesadilla.', target: 25, pts: 5000, xp: 2500, getProgress: (s) => s.nightmareMaxWave },
    { id: 'leg_nm_wave_40', title: 'Tempestad Imparable', description: 'Alcanza la oleada 40 en Modo Pesadilla.', target: 40, pts: 7500, xp: 3800, getProgress: (s) => s.nightmareMaxWave },
    { id: 'leg_nm_wave_50', title: 'Leyenda de Pesadilla', description: 'Alcanza la oleada 50 en Modo Pesadilla.', target: 50, pts: 12000, xp: 6000, getProgress: (s) => s.nightmareMaxWave },

    { id: 'leg_nm_ext_1', title: 'Fuga Imposible', description: 'Completa 1 extracción en Modo Pesadilla.', target: 1, pts: 3500, xp: 1700, getProgress: (s) => s.nightmareExtractions },
    { id: 'leg_nm_ext_5', title: 'Piloto Bio-X', description: 'Completa 5 extracciones en Modo Pesadilla.', target: 5, pts: 6000, xp: 3000, getProgress: (s) => s.nightmareExtractions },
    { id: 'leg_nm_ext_15', title: 'Fantasma de Evacuación', description: 'Completa 15 extracciones en Modo Pesadilla.', target: 15, pts: 10000, xp: 5000, getProgress: (s) => s.nightmareExtractions },

    { id: 'leg_weapons_40', title: 'Arsenal Absoluto', description: 'Desbloquea las 40 armas del juego.', target: 40, pts: 4500, xp: 2200, getProgress: (s) => s.weaponsOwnedEver.length },
    { id: 'leg_def_kills_500', title: 'Arquitecto Mortal', description: 'Consigue 500 bajas con defensas.', target: 500, pts: 4000, xp: 2000, getProgress: (s) => s.defenseKills },
    { id: 'leg_box_100', title: 'Señor de la Fortuna', description: 'Gira la Caja Misteriosa 100 veces.', target: 100, pts: 4000, xp: 2000, getProgress: (s) => s.mysteryBoxSpins },

    { id: 'leg_ext_clean_10', title: 'Intocable', description: 'Completa 10 extracciones sin caer nunca.', target: 10, pts: 5500, xp: 2800, getProgress: (s) => s.noDownExtractions },
    { id: 'leg_events_50', title: 'Rompe-Hordas', description: 'Supera 50 eventos de horda especial.', target: 50, pts: 5500, xp: 2800, getProgress: (s) => s.hordeEventsCleared },
    { id: 'leg_revives_50', title: 'Ángel de Guerra', description: 'Revive a aliados caídos 50 veces.', target: 50, pts: 4500, xp: 2200, getProgress: (s) => s.revivesTotal },
    { id: 'leg_points_500k', title: 'Magnate de Guerra', description: 'Acumula 500,000 puntos totales.', target: 500000, pts: 6500, xp: 3200, getProgress: (s) => s.pointsEarnedTotal },
    { id: 'leg_match_kills_500', title: 'Tormenta de Plomo', description: 'Consigue 500 bajas en una sola partida.', target: 500, pts: 6000, xp: 3000, getProgress: (s) => s.maxKillsInMatch },
  ];
  for (const d of legDefs) {
    list.push(
      makeAch({
        id: d.id,
        title: d.title,
        description: d.description,
        category: 'legendarios',
        rarity: 'platino',
        target: d.target,
        rewardPoints: d.pts,
        rewardXp: d.xp,
        getProgress: d.getProgress,
      })
    );
  }

  return list;
}

export const ALL_ACHIEVEMENTS: AchievementDef[] = buildAllAchievements();
export const ACHIEVEMENTS_BY_ID: Record<string, AchievementDef> = ALL_ACHIEVEMENTS.reduce(
  (acc, a) => {
    acc[a.id] = a;
    return acc;
  },
  {} as Record<string, AchievementDef>
);

// ---------------- DAILY (3) & WEEKLY (1) CHALLENGES ----------------
export type ChallengeMetric =
  | 'kills'
  | 'boss_kills'
  | 'waves'
  | 'defenses_placed'
  | 'box_spins'
  | 'upgrades_bought'
  | 'dashes'
  | 'revives'
  | 'extractions'
  | 'runner_kills'
  | 'brute_kills'
  | 'spitter_kills';

export interface ChallengeDef {
  id: string;
  slot: 'daily' | 'weekly';
  title: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  rewardPoints: number;
  rewardXp: number;
}

const DAILY_POOL: Omit<ChallengeDef, 'id' | 'slot'>[] = [
  { title: 'Limpieza Rápida', description: 'Elimina 45 zombies hoy.', metric: 'kills', target: 45, rewardPoints: 500, rewardXp: 220 },
  { title: 'Frenesí de Horda', description: 'Elimina 90 zombies hoy.', metric: 'kills', target: 90, rewardPoints: 850, rewardXp: 360 },
  { title: 'Cazador de Jefes', description: 'Derrota 2 jefes de oleada.', metric: 'boss_kills', target: 2, rewardPoints: 750, rewardXp: 320 },
  { title: 'Fortificación', description: 'Coloca 5 defensas (cercas, minas o torretas).', metric: 'defenses_placed', target: 5, rewardPoints: 550, rewardXp: 240 },
  { title: 'Giro de Suerte', description: 'Usa la Caja Misteriosa 2 veces.', metric: 'box_spins', target: 2, rewardPoints: 650, rewardXp: 260 },
  { title: 'Arsenal Mejorado', description: 'Compra 3 mejoras en la tienda.', metric: 'upgrades_bought', target: 3, rewardPoints: 550, rewardXp: 240 },
  { title: 'Acrobacia Letal', description: 'Usa la esquiva táctica 20 veces.', metric: 'dashes', target: 20, rewardPoints: 400, rewardXp: 180 },
  { title: 'Cero Piedad: Corredores', description: 'Elimina 18 corredores.', metric: 'runner_kills', target: 18, rewardPoints: 600, rewardXp: 250 },
  { title: 'Titán Abatido', description: 'Elimina 8 brutos.', metric: 'brute_kills', target: 8, rewardPoints: 650, rewardXp: 280 },
  { title: 'Control Tóxico', description: 'Elimina 12 escupidores.', metric: 'spitter_kills', target: 12, rewardPoints: 600, rewardXp: 250 },
  { title: 'Supervivencia Diaria', description: 'Completa 4 oleadas.', metric: 'waves', target: 4, rewardPoints: 650, rewardXp: 290 },
  { title: 'Escape de Hoy', description: 'Completa 1 extracción exitosa.', metric: 'extractions', target: 1, rewardPoints: 950, rewardXp: 420 },
];

const WEEKLY_POOL: Omit<ChallengeDef, 'id' | 'slot'>[] = [
  { title: 'Exterminio Semanal', description: 'Elimina 500 zombies esta semana.', metric: 'kills', target: 500, rewardPoints: 2200, rewardXp: 1100 },
  { title: 'Reino de Jefes', description: 'Derrota 8 jefes de oleada esta semana.', metric: 'boss_kills', target: 8, rewardPoints: 2500, rewardXp: 1250 },
  { title: 'Operación Evacuación', description: 'Completa 4 extracciones esta semana.', metric: 'extractions', target: 4, rewardPoints: 2800, rewardXp: 1400 },
  { title: 'Ingeniero Jefe', description: 'Despliega 25 defensas esta semana.', metric: 'defenses_placed', target: 25, rewardPoints: 2000, rewardXp: 1000 },
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekKey(date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay() || 7; // Mon=1..Sun=7
  d.setDate(d.getDate() - (day - 1));
  return `${d.getFullYear()}-W${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getDailyChallenges(dayKey = getTodayKey()): ChallengeDef[] {
  const seed = hashString(`daily:${dayKey}`);
  const picked: number[] = [];
  let cursor = seed;
  while (picked.length < 3) {
    const idx = cursor % DAILY_POOL.length;
    if (!picked.includes(idx)) picked.push(idx);
    cursor = Math.imul(cursor ^ 0x9e3779b9, 1664525) >>> 0;
  }
  return picked.map((idx, slotIdx) => ({
    ...DAILY_POOL[idx],
    id: `daily_${dayKey}_${slotIdx}`,
    slot: 'daily',
  }));
}

export function getWeeklyChallenge(weekKey = getWeekKey()): ChallengeDef {
  const idx = hashString(`weekly:${weekKey}`) % WEEKLY_POOL.length;
  return {
    ...WEEKLY_POOL[idx],
    id: `weekly_${weekKey}`,
    slot: 'weekly',
  };
}

// ---------------- PROFILE LEVEL & RANKS ----------------
export function getLevelFromXp(xp: number): {
  level: number;
  currentXp: number;
  nextLevelXp: number;
  progress: number;
  rank: string;
} {
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp));
  let req = 250;
  while (remaining >= req) {
    remaining -= req;
    level++;
    req = Math.round(250 + (level - 1) * 140);
  }
  let rank = 'Recluta';
  if (level >= 40) rank = 'Leyenda Zona Muerta';
  else if (level >= 30) rank = 'Élite Bio-X';
  else if (level >= 22) rank = 'Comandante';
  else if (level >= 15) rank = 'Veterano';
  else if (level >= 10) rank = 'Exterminador';
  else if (level >= 6) rank = 'Cazador';
  else if (level >= 3) rank = 'Vigía';
  return {
    level,
    currentXp: remaining,
    nextLevelXp: req,
    progress: req > 0 ? Math.min(1, remaining / req) : 0,
    rank,
  };
}

export function getMsUntilNextDay(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

export function getMsUntilNextWeek(now = new Date()): number {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() + (8 - day));
  return Math.max(0, d.getTime() - now.getTime());
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `${days}d ${hrs}h`;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}
