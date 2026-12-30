import {
  AMMO_SHOP_COST,
  DEFENSES,
  EMP_SHOP_COST,
  EXTRACTION_HOLD_SECONDS,
  EXTRACTION_UNLOCK_WAVE,
  HORDE_EVENTS,
  HORDE_EVENT_INTERVAL,
  MEDKIT_SHOP_COST,
  MYSTERY_BOX_COST,
  UPGRADES,
  WAVES_PER_MAP,
  WEAPONS,
  WEAPON_LIST,
  getUpgradeCost,
  type DefenseKind,
  type DefenseTypeId,
  type UpgradeId,
  type WeaponId,
} from '../shared/catalog.ts';
import {
  sanitizeAppearance,
  type PlayerAppearance,
} from '../shared/cosmetics.ts';
import {
  CAMPAIGN_CHAPTERS,
  CAMPAIGN_CHAPTERS_BY_ID,
} from '../shared/campaign.ts';
import {
  CHALLENGE_MODS,
  CLASSES,
  PERKS,
  PETS,
  STREAK_MODS,
  STREAK_MOD_INTERVAL,
  STREAK_MOD_LIST,
  STREAK_MOD_THRESHOLD,
  WEAPON_SKINS,
  getPerkStations,
  type ChallengeModId,
  type MiniMissionState,
  type PerkId,
  type PlayerClassId,
  type StreakModId,
} from '../shared/features.ts';
import {
  BOSS_NAMES,
  BOSS_ORDER,
  ELITE_MUTATIONS,
  ELITE_MUTATION_ORDER,
  HORDE_MUTATION_INTERVAL,
  MAPS,
  MAP_ORDER,
  PLAYER_COLORS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type BossType,
  type BulletSnapshot,
  type ChatMessage,
  type DefenseSnapshot,
  type EliteMutation,
  type GameEvent,
  type GameMode,
  type GamePhase,
  type GameSnapshot,
  type GroundHazardSnapshot,
  type HordeEventId,
  type HordeEventInfo,
  type MapDef,
  type MapId,
  type MysteryBoxState,
  type PickupSnapshot,
  type PickupType,
  type PlayerInputState,
  type PlayerSnapshot,
  type RectObstacle,
  type RoomSummary,
  type ZombieSnapshot,
  type ZombieType,
} from '../shared/types.ts';

interface InternalPlayer extends PlayerSnapshot {
  input: PlayerInputState;
  lastShotAt: number;
  reloadEndsAt: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  invulnTimer: number;
  hurtCooldown: number;
  lastDamageAt: number;
  startingBonusPoints: number;
  bonusApplied: boolean;
  petX: number;
  petY: number;
  petAngle: number;
  petFireTimer: number;
  petFiringTimer: number;
  interactCooldown: number;
}

interface InternalZombie extends ZombieSnapshot {
  radius: number;
  speed: number;
  damage: number;
  scoreValue: number;
  attackCooldown: number;
  specialCooldown: number;
  slowTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  revealTimer: number;
  mutationTimer: number;
  fuseTriggered?: boolean;
  lastAttackerId?: string;
  lastAttackerWeapon?: WeaponId;
  vx: number;
  vy: number;
}

interface InternalDefense extends DefenseSnapshot {
  lastFireAt: number;
  radius: number;
}

interface InternalBullet extends BulletSnapshot {
  damage: number;
  piercingLeft: number;
  knockback: number;
  traveled: number;
  maxRange: number;
  hitIds: Set<number>;
  isAcid: boolean;
  isBoss: boolean;
  isExplosive: boolean;
  blastRadius: number;
  special: 'none' | 'explosive' | 'frost' | 'burn' | 'chain' | 'acid';
  dualCryo?: boolean;
  fromPlayer: boolean;
  weaponId?: WeaponId;
  fromDefense?: boolean;
  countedHit?: boolean;
}

interface InternalHazard extends GroundHazardSnapshot {
  friendly: boolean;
  tickCooldown: number;
  ownerId: string;
}

const PLAYER_RADIUS = 12;
const MAX_PLAYERS_PER_ROOM = 4;
const TICK_RATE_HZ = 25;
const BASE_PLAYER_SPEED = 154;
const DOWNED_SPEED = 36;
const DASH_SPEED = 420;
const DASH_DURATION = 0.16;
const DASH_COOLDOWN = 1.5;
const REVIVE_RADIUS = 46;
const REVIVE_TIME_SEC = 2.0;
const BLEED_OUT_SEC = 25.0;
const EXTRACTION_RADIUS = 88;
// BOSS_ORDER imported from ../shared/types.ts
const MAP_BOSS_OFFSET: Record<MapId, number> = {
  plaza: 0,       // titan
  metro: 5,       // cyborg
  hospital: 7,    // plague_doctor
  bosque: 3,      // necromancer
  laboratorio: 1, // acid_queen
  puerto: 4,      // cryo_goliath
};

// Base spawn probabilities per map (walker, runner, spitter, brute)
const MAP_ZOMBIE_WEIGHTS: Record<
  MapId,
  { walker: number; runner: number; spitter: number; brute: number }
> = {
  plaza: { walker: 0.44, runner: 0.28, spitter: 0.14, brute: 0.14 },
  metro: { walker: 0.34, runner: 0.38, spitter: 0.15, brute: 0.13 },
  hospital: { walker: 0.32, runner: 0.24, spitter: 0.28, brute: 0.16 },
  bosque: { walker: 0.30, runner: 0.34, spitter: 0.16, brute: 0.20 },
  laboratorio: { walker: 0.24, runner: 0.26, spitter: 0.30, brute: 0.20 },
  puerto: { walker: 0.34, runner: 0.24, spitter: 0.18, brute: 0.24 },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function resolveCircleRect(
  x: number,
  y: number,
  r: number,
  rect: { x: number; y: number; w: number; h: number }
): { x: number; y: number } {
  const closestX = clamp(x, rect.x, rect.x + rect.w);
  const closestY = clamp(y, rect.y, rect.y + rect.h);
  const dx = x - closestX;
  const dy = y - closestY;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return { x, y };
  const d = Math.sqrt(d2);
  if (d > 0.0001) {
    const overlap = r - d;
    return { x: x + (dx / d) * overlap, y: y + (dy / d) * overlap };
  }
  const leftPen = x - rect.x + r;
  const rightPen = rect.x + rect.w - x + r;
  const topPen = y - rect.y + r;
  const bottomPen = rect.y + rect.h - y + r;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
  if (minPen === leftPen) return { x: rect.x - r, y };
  if (minPen === rightPen) return { x: rect.x + rect.w + r, y };
  if (minPen === topPen) return { x, y: rect.y - r };
  return { x, y: rect.y + rect.h + r };
}

function pointInRect(x: number, y: number, rect: RectObstacle): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function segmentHitsCircle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  r: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 0.0001) return distSq(x1, y1, cx, cy) <= r * r;
  const t = clamp(((cx - x1) * dx + (cy - y1) * dy) / lenSq, 0, 1);
  return distSq(x1 + t * dx, y1 + t * dy, cx, cy) <= r * r;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function sanitizeName(raw: string): string {
  const clean = String(raw || '')
    .trim()
    .replace(/[<>&"']/g, '')
    .slice(0, 16);
  return clean || 'Superviviente';
}

export class GameRoom {
  public readonly code: string;
  public hostId: string;
  public mapId: MapId;
  public mode: GameMode;
  public chapterId = 1;
  public paused = false;
  public hordeMutations: EliteMutation[] = [];
  public hordeMutationTier = 0;
  public nightmare = false;
  public challengeMod: ChallengeModId = 'none';
  public friendlyFire = false;
  public isPublic: boolean;
  public phase: GamePhase = 'lobby';
  public wave = 1;
  public waveTotalZombies = 0;
  public waveSpawnQueue = 0;
  public bossSpawnedThisWave = false;
  public spawnTimer = 0;
  public intermissionTimer = 0;
  public activeHordeEvent: HordeEventInfo | null = null;
  public miniMission: MiniMissionState | null = null;
  private lastHordeEventId: HordeEventId | null = null;
  private acidRainTimer = 2.6;
  private turretOverdriveTimer = 0;
  public extractionProgress = 0;
  public totalKills = 0;
  public teamScore = 0;
  public elapsedSeconds = 0;
  public emptySince: number | null = null;

  private players = new Map<string, InternalPlayer>();
  private zombies: InternalZombie[] = [];
  private defenses: InternalDefense[] = [];
  private bullets: InternalBullet[] = [];
  private pickups: PickupSnapshot[] = [];
  private hazards: InternalHazard[] = [];
  private pendingEvents: GameEvent[] = [];
  private chat: ChatMessage[] = [];
  private mysteryBox: MysteryBoxState = {
    rolling: false,
    rollerId: null,
    timer: 0,
    displayWeapon: 'raygun' as WeaponId,
    wonWeapon: null,
  };
  private boxCycleTimer = 0;
  private nextEntityId = 1;
  private nextChatId = 1;
  private supplyDropTimer = 15;
  private onBroadcast: (room: GameRoom, snapshot: GameSnapshot) => void;

  constructor(
    code: string,
    hostId: string,
    mapId: MapId,
    mode: GameMode,
    isPublic: boolean,
    onBroadcast: (room: GameRoom, snapshot: GameSnapshot) => void,
    nightmare = false,
    challengeMod: ChallengeModId = 'none',
    friendlyFire = false,
    chapterId = 1
  ) {
    this.code = code;
    this.hostId = hostId;
    this.chapterId = clamp(Math.round(Number(chapterId) || 1), 1, CAMPAIGN_CHAPTERS.length);
    this.mode =
      mode === 'extraction'
        ? 'extraction'
        : mode === 'campaign'
        ? 'campaign'
        : mode === 'horde'
        ? 'horde'
        : 'survival';
    this.mapId =
      this.mode === 'campaign'
        ? CAMPAIGN_CHAPTERS_BY_ID[this.chapterId]?.mapId || mapId
        : mapId;
    this.isPublic = isPublic;
    this.nightmare = Boolean(nightmare);
    this.challengeMod = challengeMod in CHALLENGE_MODS ? challengeMod : 'none';
    this.friendlyFire = Boolean(friendlyFire);
    this.mysteryBox.displayWeapon = 'ak47';
    this.onBroadcast = onBroadcast;
  }

  get map(): MapDef {
    return MAPS[this.mapId];
  }

  get playerCount(): number {
    return this.players.size;
  }

  getPlayerIds(): string[] {
    return Array.from(this.players.keys());
  }

  getSummary(): RoomSummary {
    const host = this.players.get(this.hostId);
    return {
      code: this.code,
      mapId: this.mapId,
      mode: this.mode,
      chapterId: this.mode === 'campaign' ? this.chapterId : undefined,
      paused: this.paused || undefined,
      hordeMutations: this.mode === 'horde' ? [...this.hordeMutations] : undefined,
      hordeMutationTier: this.mode === 'horde' ? this.hordeMutationTier : undefined,
      nightmare: this.nightmare,
      challengeMod: this.challengeMod,
      friendlyFire: this.friendlyFire,
      phase: this.phase,
      playerCount: this.players.size,
      maxPlayers: MAX_PLAYERS_PER_ROOM,
      wave: this.wave,
      hostName: host ? host.name : 'Anfitrión',
    };
  }

  private getAvailableSlot(): number {
    const used = new Set(Array.from(this.players.values()).map((p) => p.slot));
    for (let i = 0; i < MAX_PLAYERS_PER_ROOM; i++) {
      if (!used.has(i)) return i;
    }
    return 0;
  }

  private getMaxReserve(p: InternalPlayer, weaponId: WeaponId): number {
    const def = WEAPONS[weaponId];
    if (def.maxReserve < 0) return -1;
    const ammoLvl = p.upgrades?.ammo || 0;
    return Math.round(def.maxReserve * (1 + ammoLvl * 0.25));
  }

  private getDamageMult(p: InternalPlayer): number {
    const perkMult = p.perks.includes('double_tap') ? 1.3 : 1;
    const streakMult =
      p.streakMod === 'cryo_burn'
        ? 1.3
        : p.streakMod === 'hyper_fire'
        ? 1.25
        : p.streakMod === 'vampire_rush'
        ? 1.2
        : 1;
    return (1 + (p.upgrades?.damage || 0) * 0.16) * perkMult * streakMult;
  }

  private getSpeedMult(p: InternalPlayer): number {
    const perkMult = p.perks.includes('sprint_juice') ? 1.22 : 1;
    const abilityMult = p.playerClass === 'asalto' && p.abilityActiveTimer > 0 ? 1.25 : 1;
    const streakMult = p.streakMod === 'vampire_rush' ? 1.25 : 1;
    return (1 + (p.upgrades?.speed || 0) * 0.08) * perkMult * abilityMult * streakMult;
  }

  private activateStreakMod(p: InternalPlayer, forceFirst = false): void {
    let nextId: StreakModId;
    if (forceFirst) {
      nextId = 'explosive_rounds';
    } else {
      const pool = STREAK_MOD_LIST.filter((m) => m.id !== p.streakMod);
      nextId = pool[Math.floor(Math.random() * pool.length)].id;
    }
    const def = STREAK_MODS[nextId];
    p.streakMod = nextId;
    p.streakModTimer = def.durationSec;
    this.pendingEvents.push({
      type: 'streak_mod',
      playerId: p.id,
      x: p.x,
      y: p.y,
      label: `¡${def.name.toUpperCase()}!`,
      color: def.color,
      value: p.combo,
    });
    this.pushSystemChat(
      `¡${p.name} alcanzó racha x${p.combo}! Activó ${def.name} (${def.durationSec}s).`
    );
  }

  private getReloadMult(p: InternalPlayer): number {
    const perkMult = p.perks.includes('speed_cola') ? 0.6 : 1;
    return Math.max(0.25, (1 - (p.upgrades?.reload || 0) * 0.14) * perkMult);
  }

  private initFreshWeapons(p: InternalPlayer): void {
    const shotgunOnly = this.challengeMod === 'shotguns_only';
    p.weapon = shotgunOnly ? 'shotgun' : 'pistol';
    p.loadout = shotgunOnly ? ['shotgun', 'sawed_off', 'double_barrel', 'auto_shotty'] : ['pistol', 'shotgun', 'smg', 'rifle'];
    p.unlockedWeapons = shotgunOnly ? ['shotgun'] : ['pistol'];
    p.mag = {};
    p.reserve = {};
    for (const w of WEAPON_LIST) {
      p.mag[w.id] = w.magSize;
      p.reserve[w.id] = w.maxReserve < 0 ? -1 : w.maxReserve;
    }
  }

  addPlayer(
    id: string,
    rawName: string,
    bonusPoints = 0,
    rawAppearance?: PlayerAppearance,
    rawClass?: PlayerClassId
  ): { ok: boolean; error?: string } {
    if (this.players.size >= MAX_PLAYERS_PER_ROOM) {
      return { ok: false, error: 'La sala está llena (máx. 4 jugadores).' };
    }
    const safeBonus = clamp(Math.round(Number(bonusPoints) || 0), 0, 10000);
    const slot = this.getAvailableSlot();
    const spawn = this.map.playerSpawns[slot % this.map.playerSpawns.length];
    const name = sanitizeName(rawName);
    const appearance = sanitizeAppearance(rawAppearance);
    const playerClass: PlayerClassId = rawClass && rawClass in CLASSES ? rawClass : 'asalto';
    const player: InternalPlayer = {
      id,
      slot,
      name,
      color: PLAYER_COLORS[slot % PLAYER_COLORS.length],
      appearance,
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      aim: 0,
      hp: 100,
      maxHp: 100,
      alive: true,
      downed: false,
      bleedOutTimer: BLEED_OUT_SEC,
      reviveProgress: 0,
      weapon: 'pistol',
      loadout: ['pistol', 'shotgun', 'smg', 'rifle'],
      unlockedWeapons: ['pistol'],
      unlockedDefenses: ['fence_wood', 'mine_frag', 'turret_mg'],
      selectedFence: 'fence_wood',
      selectedMine: 'mine_frag',
      selectedTurret: 'turret_mg',
      upgrades: { damage: 0, maxHp: 0, speed: 0, reload: 0, ammo: 0, regen: 0 },
      points: 450 + safeBonus,
      mag: {},
      reserve: {},
      reloading: false,
      reloadProgress: 0,
      dashCooldown: 0,
      dashing: false,
      hurtFlash: 0,
      kills: 0,
      bossKills: 0,
      revives: 0,
      score: 0,
      combo: 1,
      comboTimer: 0,
      extracted: false,
      ready: true,
      connected: true,
      input: {
        up: false,
        down: false,
        left: false,
        right: false,
        firing: false,
        aim: 0,
        interact: false,
      },
      lastShotAt: 0,
      reloadEndsAt: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      invulnTimer: 1.5,
      hurtCooldown: 0,
      lastDamageAt: 0,
      startingBonusPoints: safeBonus,
      bonusApplied: false,
      playerClass,
      abilityCooldown: 0,
      abilityMaxCooldown: CLASSES[playerClass].cooldownSec,
      abilityActiveTimer: 0,
      perks: [],
      selfReviveCharges: 0,
      selfReviveProgress: 0,
      streakMod: null,
      streakModTimer: 0,
      petX: spawn.x - 24,
      petY: spawn.y - 20,
      petAngle: 0,
      petFireTimer: 0,
      petFiringTimer: 0,
      interactCooldown: 0,
    };
    this.initFreshWeapons(player);
    this.players.set(id, player);
    if (this.players.size > 1 && this.paused) {
      this.paused = false;
    }
    this.emptySince = null;
    this.pushSystemChat(`${name} se unió al escuadrón.`);
    return { ok: true };
  }

  removePlayer(id: string): void {
    const p = this.players.get(id);
    if (!p) return;
    this.players.delete(id);
    this.pushSystemChat(`${p.name} salió de la sala.`);
    if (this.hostId === id) {
      const next = this.players.keys().next().value;
      if (next) this.hostId = next;
    }
    if (this.players.size === 0) {
      this.emptySince = Date.now();
    }
  }

  private pushSystemChat(text: string): void {
    this.chat.push({
      id: this.nextChatId++,
      sender: 'Sistema',
      color: '#94a3b8',
      text,
      timestamp: Date.now(),
    });
    if (this.chat.length > 26) this.chat.shift();
  }

  addChat(playerId: string, text: string): void {
    const p = this.players.get(playerId);
    if (!p) return;
    const clean = String(text || '').trim().slice(0, 120);
    if (!clean) return;
    this.chat.push({
      id: this.nextChatId++,
      sender: p.name,
      color: p.color,
      text: clean,
      timestamp: Date.now(),
    });
    if (this.chat.length > 26) this.chat.shift();
  }

  setMap(playerId: string, mapId: MapId): void {
    if (playerId !== this.hostId) return;
    if (this.phase !== 'lobby' && this.phase !== 'game_over' && this.phase !== 'victory') return;
    if (!MAPS[mapId]) return;
    this.mapId = mapId;
    for (const p of this.players.values()) {
      const sp = this.map.playerSpawns[p.slot % this.map.playerSpawns.length];
      p.x = sp.x;
      p.y = sp.y;
    }
  }

  setMode(playerId: string, mode: GameMode): void {
    if (playerId !== this.hostId) return;
    if (this.phase !== 'lobby' && this.phase !== 'game_over' && this.phase !== 'victory') return;
    this.mode =
      mode === 'extraction'
        ? 'extraction'
        : mode === 'campaign'
        ? 'campaign'
        : mode === 'horde'
        ? 'horde'
        : 'survival';
    if (this.mode === 'campaign') {
      const ch = CAMPAIGN_CHAPTERS_BY_ID[this.chapterId] || CAMPAIGN_CHAPTERS[0];
      this.chapterId = ch.id;
      this.mapId = ch.mapId;
      for (const p of this.players.values()) {
        const sp = this.map.playerSpawns[p.slot % this.map.playerSpawns.length];
        p.x = sp.x;
        p.y = sp.y;
      }
      this.pushSystemChat(`Campaña seleccionada: Cap. ${ch.roman} · ${ch.title}.`);
    } else if (this.mode === 'horde') {
      this.paused = false;
      this.pushSystemChat(
        `Horda Sin Fin seleccionada: mutaciones globales cada ${HORDE_MUTATION_INTERVAL} oleadas.`
      );
    } else {
      this.paused = false;
    }
  }

  setChapter(playerId: string, chapterId: number): void {
    if (playerId !== this.hostId) return;
    if (this.phase !== 'lobby' && this.phase !== 'game_over' && this.phase !== 'victory') return;
    const ch = CAMPAIGN_CHAPTERS_BY_ID[clamp(Math.round(Number(chapterId) || 1), 1, CAMPAIGN_CHAPTERS.length)];
    if (!ch) return;
    this.mode = 'campaign';
    this.chapterId = ch.id;
    this.mapId = ch.mapId;
    for (const p of this.players.values()) {
      const sp = this.map.playerSpawns[p.slot % this.map.playerSpawns.length];
      p.x = sp.x;
      p.y = sp.y;
    }
    this.pushSystemChat(`Capítulo ${ch.roman}: ${ch.title} (${MAPS[ch.mapId].name}).`);
  }

  setPaused(playerId: string, paused: boolean): void {
    if (this.mode !== 'campaign') return;
    if (this.players.size > 1) {
      this.paused = false;
      return;
    }
    if (playerId !== this.hostId) return;
    this.paused = Boolean(paused);
  }

  setNightmare(playerId: string, nightmare: boolean): void {
    if (playerId !== this.hostId) return;
    if (this.phase !== 'lobby' && this.phase !== 'game_over' && this.phase !== 'victory') return;
    const next = Boolean(nightmare);
    if (this.nightmare === next) return;
    this.nightmare = next;
    this.pushSystemChat(
      next
        ? 'Modo Pesadilla activado: zombies más rápidos, oleadas ×2 y puntos ×2.'
        : 'Modo Pesadilla desactivado.'
    );
  }

  setChallengeMod(playerId: string, mod: ChallengeModId): void {
    if (playerId !== this.hostId) return;
    if (this.phase !== 'lobby' && this.phase !== 'game_over' && this.phase !== 'victory') return;
    if (!(mod in CHALLENGE_MODS)) return;
    this.challengeMod = mod;
    this.pushSystemChat(`Desafío activo: ${CHALLENGE_MODS[mod].name} (${CHALLENGE_MODS[mod].pointBonusLabel} pts).`);
  }

  setFriendlyFire(playerId: string, enabled: boolean): void {
    if (playerId !== this.hostId) return;
    if (this.phase !== 'lobby' && this.phase !== 'game_over' && this.phase !== 'victory') return;
    this.friendlyFire = Boolean(enabled);
    this.pushSystemChat(
      this.friendlyFire ? 'Fuego Amigo ACTIVADO (+30% pts).' : 'Fuego Amigo desactivado.'
    );
  }

  setClass(playerId: string, playerClass: PlayerClassId): void {
    const p = this.players.get(playerId);
    if (!p || !(playerClass in CLASSES)) return;
    p.playerClass = playerClass;
    p.abilityMaxCooldown = CLASSES[playerClass].cooldownSec;
    p.abilityCooldown = 0;
    p.abilityActiveTimer = 0;
  }

  setPublic(playerId: string, isPublic: boolean): void {
    if (playerId !== this.hostId) return;
    this.isPublic = Boolean(isPublic);
  }

  setAppearance(playerId: string, rawAppearance: PlayerAppearance): void {
    const p = this.players.get(playerId);
    if (!p) return;
    p.appearance = sanitizeAppearance(rawAppearance);
  }

  buyPerk(playerId: string, perkId: PerkId): void {
    const p = this.players.get(playerId);
    const def = PERKS[perkId];
    if (!p || !def || !p.alive || p.downed) return;
    if (this.phase === 'lobby' || this.phase === 'game_over' || this.phase === 'victory') return;
    if (perkId === 'self_revive') {
      if (p.selfReviveCharges >= 1) return;
    } else if (p.perks.includes(perkId)) {
      return;
    }
    if (p.points < def.cost) return;
    p.points -= def.cost;
    if (perkId === 'self_revive') {
      p.selfReviveCharges = 1;
    } else {
      p.perks.push(perkId);
      if (perkId === 'titan_serum') {
        p.maxHp += 60;
        p.hp = p.maxHp;
      }
    }
    this.pendingEvents.push({
      type: 'perk_buy',
      playerId: p.id,
      x: p.x,
      y: p.y,
      label: def.name.toUpperCase(),
      color: def.color,
    });
    this.pushSystemChat(`${p.name} activó ${def.name}.`);
  }

  useAbility(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || !p.alive || p.downed) return;
    if (this.phase !== 'playing' && this.phase !== 'extraction' && this.phase !== 'wave_intermission') return;
    if (p.abilityCooldown > 0) return;

    const cls = CLASSES[p.playerClass];
    p.abilityCooldown = cls.cooldownSec;
    p.abilityMaxCooldown = cls.cooldownSec;
    p.abilityActiveTimer = cls.durationSec;

    if (p.playerClass === 'asalto') {
      // Instant reload + adrenaline buff
      const wdef = WEAPONS[p.weapon];
      p.mag[p.weapon] = wdef.magSize;
      p.reloading = false;
      p.reloadProgress = 0;
    } else if (p.playerClass === 'medico') {
      // Heal + revive nearby allies within 220 px
      for (const ally of this.players.values()) {
        if (!ally.alive) continue;
        if (distSq(p.x, p.y, ally.x, ally.y) <= 220 * 220) {
          if (ally.downed) {
            ally.downed = false;
            ally.reviveProgress = 0;
            ally.hp = Math.round(ally.maxHp * 0.7);
            ally.invulnTimer = 2;
            if (ally.id !== p.id) p.revives++;
            this.pendingEvents.push({
              type: 'player_revived',
              playerId: ally.id,
              x: ally.x,
              y: ally.y,
              label: 'PULSO MÉDICO',
              color: '#4ade80',
            });
          } else {
            ally.hp = Math.min(ally.maxHp, ally.hp + 55);
          }
        }
      }
    } else if (p.playerClass === 'ingeniero') {
      // Repair all defenses + overdrive turrets 7s
      this.turretOverdriveTimer = Math.max(this.turretOverdriveTimer, cls.durationSec);
      for (const d of this.defenses) {
        d.hp = d.maxHp;
      }
      // Spawn mini overdrive turret near engineer if under cap (pushed clear of walls)
      if (this.defenses.length < 18) {
        let tx = clamp(p.x + Math.cos(p.aim) * 28, 56, WORLD_WIDTH - 56);
        let ty = clamp(p.y + Math.sin(p.aim) * 28, 56, WORLD_HEIGHT - 56);
        for (const obs of this.map.obstacles) {
          if (obs.blocksBullets) {
            const res = resolveCircleRect(tx, ty, 16, obs);
            tx = res.x;
            ty = res.y;
          }
        }
        this.defenses.push({
          id: this.nextEntityId++,
          ownerId: p.id,
          type: 'turret_mg',
          kind: 'turret',
          x: tx,
          y: ty,
          angle: p.aim,
          hp: 140,
          maxHp: 140,
          lastFireAt: 0,
          radius: 16,
          firing: false,
        });
      }
    } else if (p.playerClass === 'explorador') {
      // Flash grenade stuns/slows & damages nearby zombies
      for (const z of this.zombies) {
        if (distSq(p.x, p.y, z.x, z.y) <= 230 * 230) {
          z.slowTimer = Math.max(z.slowTimer, 4.5);
          z.hp -= 55;
          z.hurtFlash = 1;
          z.lastAttackerId = p.id;
          if (z.hp <= 0) {
            this.handleZombieDeath(z, p.id);
          }
        }
      }
      this.zombies = this.zombies.filter((z) => z.hp > 0);
    }

    this.pendingEvents.push({
      type: 'ability_use',
      playerId: p.id,
      x: p.x,
      y: p.y,
      radius: p.playerClass === 'medico' ? 220 : p.playerClass === 'explorador' ? 230 : 60,
      label: cls.abilityName.toUpperCase(),
      color: cls.color,
    });
  }

  startGame(playerId?: string): void {
    if (playerId && playerId !== this.hostId) return;
    const fromLobby = this.phase === 'lobby';
    this.resetWorldState(fromLobby);
    this.phase = 'playing';
    this.beginWave(1);
  }

  private resetWorldState(preserveLobbyPurchases = false): void {
    this.wave = 1;
    this.paused = false;
    this.hordeMutations = [];
    this.hordeMutationTier = 0;
    this.totalKills = 0;
    this.teamScore = 0;
    this.elapsedSeconds = 0;
    this.zombies = [];
    this.defenses = [];
    this.bullets = [];
    this.pickups = [];
    this.hazards = [];
    this.pendingEvents = [];
    this.supplyDropTimer = 15;
    this.intermissionTimer = 0;
    this.activeHordeEvent = null;
    this.miniMission = null;
    this.turretOverdriveTimer = 0;
    this.lastHordeEventId = null;
    this.acidRainTimer = 2.6;
    this.extractionProgress = 0;
    this.bossSpawnedThisWave = false;
    this.mysteryBox = {
      rolling: false,
      rollerId: null,
      timer: 0,
      displayWeapon: 'ak47',
      wonWeapon: null,
    };

    for (const p of this.players.values()) {
      const sp = this.map.playerSpawns[p.slot % this.map.playerSpawns.length];
      p.x = sp.x;
      p.y = sp.y;
      p.vx = 0;
      p.vy = 0;
      p.petX = sp.x - 24;
      p.petY = sp.y - 20;
      p.alive = true;
      p.downed = false;
      p.bleedOutTimer = BLEED_OUT_SEC;
      p.reviveProgress = 0;
      p.abilityCooldown = 0;
      p.abilityActiveTimer = 0;
      p.perks = [];
      p.selfReviveCharges = 0;
      p.selfReviveProgress = 0;
      if (preserveLobbyPurchases) {
        p.maxHp = 100 + (p.upgrades?.maxHp || 0) * 25;
        p.hp = p.maxHp;
        p.bonusApplied = true;
        p.startingBonusPoints = 0;
        for (const w of WEAPON_LIST) {
          p.mag[w.id] = w.magSize;
          if (w.maxReserve >= 0) {
            p.reserve[w.id] = this.getMaxReserve(p, w.id);
          }
        }
      } else {
        p.maxHp = 100;
        p.hp = 100;
        p.upgrades = { damage: 0, maxHp: 0, speed: 0, reload: 0, ammo: 0, regen: 0 };
        p.unlockedDefenses = ['fence_wood', 'mine_frag', 'turret_mg'];
        p.selectedFence = 'fence_wood';
        p.selectedMine = 'mine_frag';
        p.selectedTurret = 'turret_mg';
        const bonus = p.bonusApplied ? 0 : p.startingBonusPoints;
        p.points = 450 + bonus;
        p.bonusApplied = true;
        p.startingBonusPoints = 0;
        this.initFreshWeapons(p);
      }
      p.reloading = false;
      p.reloadProgress = 0;
      p.dashCooldown = 0;
      p.dashing = false;
      p.dashTimer = 0;
      p.hurtFlash = 0;
      p.invulnTimer = 1.5;
      p.hurtCooldown = 0;
      p.kills = 0;
      p.bossKills = 0;
      p.revives = 0;
      p.score = 0;
      p.combo = 1;
      p.comboTimer = 0;
      p.streakMod = null;
      p.streakModTimer = 0;
      p.extracted = false;
    }
  }

  private rotateToMap(nextMapId: MapId, waveNum: number): void {
    this.mapId = nextMapId;
    this.defenses = [];
    this.bullets = [];
    this.pickups = [];
    this.hazards = [];
    this.mysteryBox = {
      rolling: false,
      rollerId: null,
      timer: 0,
      displayWeapon: this.mysteryBox.displayWeapon,
      wonWeapon: null,
    };

    for (const p of this.players.values()) {
      const sp = this.map.playerSpawns[p.slot % this.map.playerSpawns.length];
      p.x = sp.x;
      p.y = sp.y;
      p.petX = sp.x - 24;
      p.petY = sp.y - 20;
      p.vx = 0;
      p.vy = 0;
      p.alive = true;
      p.downed = false;
      p.hp = p.maxHp;
      p.reviveProgress = 0;
      p.invulnTimer = 2.5;
    }

    this.pendingEvents.push({
      type: 'map_change',
      value: waveNum,
      label: `ESCENARIO: ${this.map.name.toUpperCase()}`,
      color: '#38bdf8',
    });
    this.pushSystemChat(
      `Oleada ${waveNum}: cambio automático de escenario a ${this.map.name}.`
    );
  }

  private beginWave(waveNum: number): void {
    this.wave = waveNum;
    this.activeHordeEvent = null;
    this.acidRainTimer = 2.2;

    if (
      this.mode !== 'campaign' &&
      this.mode !== 'horde' &&
      waveNum > 1 &&
      (waveNum - 1) % WAVES_PER_MAP === 0
    ) {
      const curIdx = MAP_ORDER.indexOf(this.mapId);
      const nextMapId = MAP_ORDER[(curIdx + 1) % MAP_ORDER.length];
      this.rotateToMap(nextMapId, waveNum);
    }

    // Dynamic global mutation evolution every 5 waves in Horda Sin Fin
    if (
      this.mode === 'horde' &&
      waveNum >= HORDE_MUTATION_INTERVAL &&
      waveNum % HORDE_MUTATION_INTERVAL === 0
    ) {
      this.hordeMutationTier = Math.floor(waveNum / HORDE_MUTATION_INTERVAL);
      const remaining = ELITE_MUTATION_ORDER.filter((m) => !this.hordeMutations.includes(m));
      let added: EliteMutation | undefined;
      if (remaining.length > 0) {
        added = remaining[Math.floor(Math.random() * remaining.length)];
        this.hordeMutations.push(added);
      }
      const multPct = Math.round(
        (this.hordeMutations.length * 0.2 + Math.max(0, this.hordeMutationTier - 1) * 0.15) * 100
      );
      if (added) {
        const def = ELITE_MUTATIONS[added];
        this.pendingEvents.push({
          type: 'horde_mutation',
          value: waveNum,
          mutation: added,
          label: `¡MUTACIÓN: ${def.name.toUpperCase()}!`,
          color: def.color,
        });
        this.pushSystemChat(
          `Oleada ${waveNum} — Mutación global "${def.name}" activada (Nivel ${this.hordeMutationTier} · +${multPct}% pts).`
        );
      } else {
        this.pendingEvents.push({
          type: 'horde_mutation',
          value: waveNum,
          label: `¡EVOLUCIÓN HORDA NV. ${this.hordeMutationTier}!`,
          color: '#f43f5e',
        });
        this.pushSystemChat(
          `Oleada ${waveNum} — ¡Todas las mutaciones suben a Nivel ${this.hordeMutationTier} (+${multPct}% pts)!`
        );
      }
    }

    if (waveNum > 0 && waveNum % HORDE_EVENT_INTERVAL === 0) {
      const pool = HORDE_EVENTS.filter((ev) => ev.id !== this.lastHordeEventId);
      const chosen = pool[Math.floor(Math.random() * pool.length)] || HORDE_EVENTS[0];
      this.lastHordeEventId = chosen.id;
      this.activeHordeEvent = {
        id: chosen.id,
        name: chosen.name,
        description: chosen.description,
        color: chosen.color,
        pointMult: chosen.pointMult,
        clearBonus: chosen.clearBonus,
      };
    }

    const pCount = Math.max(1, this.players.size);
    const baseTotal = Math.round(7 + waveNum * 4 + (pCount - 1) * (3 + waveNum * 2));
    const eventQtyMult = this.activeHordeEvent?.id === 'blood_frenzy' ? 1.25 : 1;
    const total = Math.round((this.nightmare ? baseTotal * 2 : baseTotal) * eventQtyMult);
    this.waveTotalZombies = total;
    this.waveSpawnQueue = total;
    this.bossSpawnedThisWave = false;
    this.spawnTimer = this.nightmare ? 0.35 : 0.6;
    this.phase = 'playing';

    for (const p of this.players.values()) {
      if (!p.alive) {
        const sp = this.map.playerSpawns[p.slot % this.map.playerSpawns.length];
        p.alive = true;
        p.downed = false;
        p.hp = Math.round(p.maxHp * 0.65);
        p.x = sp.x;
        p.y = sp.y;
        p.petX = sp.x - 24;
        p.petY = sp.y - 20;
        p.invulnTimer = 2.0;
      } else if (p.downed) {
        p.downed = false;
        p.hp = Math.round(p.maxHp * 0.65);
        p.reviveProgress = 0;
        p.invulnTimer = 1.5;
      }
    }

    if (this.activeHordeEvent) {
      this.pendingEvents.push({
        type: 'horde_event',
        value: waveNum,
        label: this.activeHordeEvent.name.toUpperCase(),
        color: this.activeHordeEvent.color,
      });
      this.pushSystemChat(
        `¡EVENTO DE OLEADA ${waveNum}: ${this.activeHordeEvent.name}! (${this.activeHordeEvent.description})`
      );
    } else {
      this.pendingEvents.push({
        type: 'wave_start',
        value: waveNum,
        label: `OLEADA ${waveNum}`,
      });
    }

    // Mini-mission every 3 waves (3, 6, 9, ...)
    if (waveNum >= 3 && waveNum % 3 === 0) {
      this.startRandomMiniMission(waveNum);
    } else {
      this.miniMission = null;
    }
  }

  private startRandomMiniMission(waveNum: number): void {
    const roll = Math.floor(Math.random() * 3);
    const reward = Math.round((900 + waveNum * 150) * (this.nightmare ? 2 : 1));
    if (roll === 0) {
      this.miniMission = {
        type: 'protect_gen',
        title: 'Protege el Generador',
        objective: 'Aguanta cerca del generador 25 s',
        timeLeft: 25,
        maxTime: 25,
        progress: 0,
        target: 25,
        rewardPoints: reward,
        genX: WORLD_WIDTH / 2,
        genY: WORLD_HEIGHT / 2 + 120,
        genHp: 220,
        genMaxHp: 220,
      };
    } else if (roll === 1) {
      this.miniMission = {
        type: 'activate_antennas',
        title: 'Activa 3 Antenas',
        objective: 'Pulsa E en las 3 antenas de señal',
        timeLeft: 45,
        maxTime: 45,
        progress: 0,
        target: 3,
        rewardPoints: reward,
        antennas: [
          { id: 1, x: 260, y: 200, activated: false },
          { id: 2, x: WORLD_WIDTH - 260, y: 200, activated: false },
          { id: 3, x: WORLD_WIDTH / 2, y: WORLD_HEIGHT - 160, activated: false },
        ],
      };
    } else {
      this.miniMission = {
        type: 'kill_rush',
        title: 'Exterminio Rápido',
        objective: 'Elimina 15 zombies en 25 s',
        timeLeft: 25,
        maxTime: 25,
        progress: 0,
        target: 15,
        rewardPoints: reward,
      };
    }
    this.pendingEvents.push({
      type: 'mission_start',
      label: `MISIÓN: ${this.miniMission.title.toUpperCase()}`,
      color: '#38bdf8',
    });
    this.pushSystemChat(`Mini-misión: ${this.miniMission.title} (${this.miniMission.objective}).`);
  }

  private spawnSingleBoss(bossType: BossType, offsetIndex = 0): void {
    const spawns = this.map.zombieSpawns;
    const sp = spawns[(Math.floor(Math.random() * spawns.length) + offsetIndex) % spawns.length];
    const pScale = 1 + (Math.max(1, this.players.size) - 1) * 0.45;
    const wScale = 1 + (this.wave - 1) * 0.55;
    const statsByBoss: Record<BossType, { hp: number; speed: number; radius: number; damage: number; score: number }> = {
      titan: { hp: 680, speed: 58, radius: 23, damage: 28, score: 800 },
      acid_queen: { hp: 580, speed: 44, radius: 22, damage: 24, score: 820 },
      necromancer: { hp: 520, speed: 48, radius: 21, damage: 22, score: 850 },
      cyborg: { hp: 820, speed: 44, radius: 24, damage: 30, score: 900 },
      pyro_lord: { hp: 700, speed: 50, radius: 23, damage: 26, score: 880 },
      cryo_goliath: { hp: 780, speed: 42, radius: 24, damage: 26, score: 880 },
      shadow_stalker: { hp: 540, speed: 78, radius: 20, damage: 25, score: 920 },
      plague_doctor: { hp: 620, speed: 46, radius: 22, damage: 23, score: 900 },
      volt_warden: { hp: 740, speed: 54, radius: 23, damage: 27, score: 950 },
      void_overlord: { hp: 960, speed: 50, radius: 25, damage: 34, score: 1200 },
    };
    const st = statsByBoss[bossType];
    const hp = Math.round(st.hp * pScale * wScale);

    this.zombies.push({
      id: this.nextEntityId++,
      type: 'brute',
      bossType,
      x: sp.x,
      y: sp.y,
      angle: 0,
      hp,
      maxHp: hp,
      hurtFlash: 0,
      attacking: false,
      radius: st.radius,
      speed: Math.round(
        st.speed *
          (this.nightmare ? 1.35 : 1) *
          (this.activeHordeEvent?.id === 'blood_frenzy' ? 1.2 : 1)
      ),
      damage: st.damage + this.wave * 3,
      scoreValue: st.score + this.wave * 250,
      attackCooldown: 0,
      specialCooldown: 2.0,
      slowTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      revealTimer: 0,
      mutationTimer: 0,
      vx: 0,
      vy: 0,
    });

    this.pendingEvents.push({
      type: 'boss_spawn',
      bossType,
      x: sp.x,
      y: sp.y,
      label: BOSS_NAMES[bossType],
    });
    this.pushSystemChat(`¡JEFE DE OLEADA: ${BOSS_NAMES[bossType]}!`);
  }

  private spawnBoss(): void {
    this.bossSpawnedThisWave = true;
    const offset = MAP_BOSS_OFFSET[this.mapId] ?? 0;
    let firstBoss = BOSS_ORDER[(offset + this.wave - 1) % BOSS_ORDER.length];
    if (this.mode === 'campaign') {
      const ch = CAMPAIGN_CHAPTERS_BY_ID[this.chapterId];
      if (ch) {
        if (this.wave >= ch.bossWave || this.challengeMod === 'boss_every_wave') {
          firstBoss = ch.bossType;
        } else if (firstBoss === ch.bossType) {
          firstBoss = BOSS_ORDER[(offset + this.wave) % BOSS_ORDER.length];
        }
      }
    }
    this.spawnSingleBoss(firstBoss, 0);
    if (this.activeHordeEvent?.id === 'double_boss' || this.challengeMod === 'boss_every_wave') {
      const secondBoss = BOSS_ORDER[(offset + this.wave) % BOSS_ORDER.length];
      this.spawnSingleBoss(secondBoss, 1);
    }
  }

  private spawnPickupNear(cx: number, cy: number, type: PickupType, weaponId?: WeaponId): void {
    let x = clamp(cx + (Math.random() - 0.5) * 40, 80, WORLD_WIDTH - 80);
    let y = clamp(cy + (Math.random() - 0.5) * 40, 80, WORLD_HEIGHT - 80);
    for (const obs of this.map.obstacles) {
      const res = resolveCircleRect(x, y, 16, obs);
      x = res.x;
      y = res.y;
    }
    this.pickups.push({
      id: this.nextEntityId++,
      type,
      x,
      y,
      ttl: 34,
      weaponId,
    });
  }

  // ---------------- SHOP / MYSTERY BOX / DEFENSES ACTIONS ----------------

  useMysteryBox(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || !p.alive || p.downed) return;
    if (this.phase === 'lobby' || this.phase === 'game_over' || this.phase === 'victory') return;
    if (this.mysteryBox.rolling) return;

    const bp = this.map.mysteryBoxPos;
    if (distSq(p.x, p.y, bp.x, bp.y) > 78 * 78) return;
    if (p.points < MYSTERY_BOX_COST) return;

    p.points -= MYSTERY_BOX_COST;
    this.mysteryBox.rolling = true;
    this.mysteryBox.rollerId = p.id;
    this.mysteryBox.timer = 1.85;
    this.mysteryBox.wonWeapon = null;
    this.boxCycleTimer = 0.08;
    this.pendingEvents.push({ type: 'box_spin', x: bp.x, y: bp.y, playerId: p.id });
  }

  private finishMysteryBoxRoll(): void {
    const p = this.mysteryBox.rollerId ? this.players.get(this.mysteryBox.rollerId) : undefined;
    this.mysteryBox.rolling = false;
    this.mysteryBox.rollerId = null;
    if (!p) return;

    // Weight towards rare/epic/legendary weapons!
    const locked = WEAPON_LIST.filter((w) => w.id !== 'pistol' && !p.unlockedWeapons.includes(w.id));
    const pool = locked.length > 0 ? locked : WEAPON_LIST.filter((w) => w.rarity !== 'comun');
    const weighted: WeaponId[] = [];
    for (const w of pool) {
      const weight = w.rarity === 'legendario' ? 3 : w.rarity === 'epico' ? 4 : w.rarity === 'raro' ? 3 : 1;
      for (let i = 0; i < weight; i++) weighted.push(w.id);
    }
    const won = weighted[Math.floor(Math.random() * weighted.length)] || 'ak47';
    this.mysteryBox.displayWeapon = won;
    this.mysteryBox.wonWeapon = won;

    this.grantWeapon(p, won, true);
    this.pendingEvents.push({
      type: 'box_win',
      x: this.map.mysteryBoxPos.x,
      y: this.map.mysteryBoxPos.y,
      playerId: p.id,
      weapon: won,
      label: `¡${WEAPONS[won].name.toUpperCase()}!`,
      color: WEAPONS[won].color,
    });
    this.pushSystemChat(`${p.name} obtuvo ${WEAPONS[won].name} en la Caja Misteriosa.`);
  }

  private grantWeapon(p: InternalPlayer, weaponId: WeaponId, autoEquip: boolean): void {
    if (!p.unlockedWeapons.includes(weaponId)) {
      p.unlockedWeapons.push(weaponId);
    }
    const def = WEAPONS[weaponId];
    p.mag[weaponId] = def.magSize;
    p.reserve[weaponId] = this.getMaxReserve(p, weaponId);

    if (autoEquip) {
      const emptyIdx = p.loadout.findIndex((id) => !p.unlockedWeapons.includes(id));
      if (p.loadout.includes(weaponId)) {
        p.weapon = weaponId;
      } else if (emptyIdx >= 0) {
        p.loadout[emptyIdx] = weaponId;
        p.weapon = weaponId;
      } else {
        const curSlot = p.loadout.indexOf(p.weapon);
        const replaceIdx = curSlot > 0 ? curSlot : 1;
        p.loadout[replaceIdx] = weaponId;
        p.weapon = weaponId;
      }
      p.reloading = false;
    }
  }

  buyWeapon(playerId: string, weaponId: WeaponId, slot?: number): void {
    if (this.challengeMod === 'no_shop' && this.phase !== 'lobby') return;
    const p = this.players.get(playerId);
    const def = WEAPONS[weaponId];
    if (!p || !def) return;
    if (this.challengeMod === 'shotguns_only' && def.category !== 'shotgun') return;

    if (p.unlockedWeapons.includes(weaponId)) {
      // Refill ammo cheap or equip directly
      this.equipWeapon(playerId, weaponId, slot ?? Math.max(0, p.loadout.indexOf(p.weapon)));
      return;
    }
    if (p.points < def.cost) return;
    p.points -= def.cost;
    if (typeof slot === 'number' && slot >= 0 && slot < 4) {
      if (!p.unlockedWeapons.includes(weaponId)) p.unlockedWeapons.push(weaponId);
      p.loadout[slot] = weaponId;
      p.mag[weaponId] = def.magSize;
      p.reserve[weaponId] = this.getMaxReserve(p, weaponId);
      p.weapon = weaponId;
      p.reloading = false;
    } else {
      this.grantWeapon(p, weaponId, true);
    }
    this.pendingEvents.push({
      type: 'pickup',
      playerId: p.id,
      weapon: weaponId,
      x: p.x,
      y: p.y,
      label: def.name.toUpperCase(),
      color: def.color,
    });
  }

  equipWeapon(playerId: string, weaponId: WeaponId, slot: number): void {
    const p = this.players.get(playerId);
    if (!p || !p.unlockedWeapons.includes(weaponId)) return;
    const s = clamp(Math.floor(slot), 0, 3);
    const existing = p.loadout.indexOf(weaponId);
    if (existing >= 0 && existing !== s) {
      // Swap slots cleanly
      const tmp = p.loadout[s];
      p.loadout[s] = weaponId;
      p.loadout[existing] = tmp;
    } else {
      p.loadout[s] = weaponId;
    }
    p.weapon = weaponId;
    p.reloading = false;
  }

  buyUpgrade(playerId: string, upgradeId: UpgradeId): void {
    if (this.challengeMod === 'no_shop' && this.phase !== 'lobby') return;
    const p = this.players.get(playerId);
    const def = UPGRADES[upgradeId];
    if (!p || !def) return;
    const lvl = p.upgrades[upgradeId] || 0;
    if (lvl >= def.maxLevel) return;
    const cost = getUpgradeCost(upgradeId, lvl);
    if (p.points < cost) return;

    p.points -= cost;
    p.upgrades[upgradeId] = lvl + 1;

    if (upgradeId === 'maxHp') {
      p.maxHp += 25;
      p.hp = p.maxHp;
    } else if (upgradeId === 'ammo') {
      for (const wid of p.unlockedWeapons) {
        const w = WEAPONS[wid];
        if (w.maxReserve >= 0) {
          p.reserve[wid] = this.getMaxReserve(p, wid);
        }
      }
    }

    this.pendingEvents.push({
      type: 'pickup',
      playerId: p.id,
      upgradeId,
      x: p.x,
      y: p.y,
      label: `${def.name.toUpperCase()} NV.${lvl + 1}`,
      color: '#4ade80',
    });
  }

  buyConsumable(playerId: string, item: 'medkit' | 'ammo' | 'emp'): void {
    if (this.challengeMod === 'no_shop' && this.phase !== 'lobby') return;
    const p = this.players.get(playerId);
    if (!p || !p.alive) return;

    if (item === 'medkit') {
      if (p.points < MEDKIT_SHOP_COST) return;
      p.points -= MEDKIT_SHOP_COST;
      p.hp = p.maxHp;
      p.downed = false;
      p.reviveProgress = 0;
      p.selfReviveProgress = 0;
      p.bleedOutTimer = BLEED_OUT_SEC;
      this.pendingEvents.push({ type: 'pickup', playerId: p.id, x: p.x, y: p.y, label: 'CURACIÓN TOTAL', color: '#4ade80' });
    } else if (item === 'ammo') {
      if (p.points < AMMO_SHOP_COST) return;
      p.points -= AMMO_SHOP_COST;
      for (const wid of p.unlockedWeapons) {
        const w = WEAPONS[wid];
        p.mag[wid] = w.magSize;
        if (w.maxReserve >= 0) p.reserve[wid] = this.getMaxReserve(p, wid);
      }
      this.pendingEvents.push({ type: 'pickup', playerId: p.id, x: p.x, y: p.y, label: 'MUNICIÓN LLENA', color: '#fbbf24' });
    } else if (item === 'emp') {
      if (this.phase === 'lobby' || this.phase === 'game_over' || this.phase === 'victory') return;
      if (p.points < EMP_SHOP_COST) return;
      p.points -= EMP_SHOP_COST;
      this.triggerEmpAt(p.x, p.y, p.id);
    }
  }

  unlockDefense(playerId: string, defenseId: DefenseTypeId): void {
    const p = this.players.get(playerId);
    const def = DEFENSES[defenseId];
    if (!p || !def) return;
    if (p.unlockedDefenses.includes(defenseId)) {
      this.selectDefense(playerId, defenseId);
      return;
    }
    if (p.points < def.unlockCost) return;
    p.points -= def.unlockCost;
    p.unlockedDefenses.push(defenseId);
    this.selectDefense(playerId, defenseId);
    this.pendingEvents.push({
      type: 'pickup',
      playerId: p.id,
      x: p.x,
      y: p.y,
      label: `DESBLOQ: ${def.shortName.toUpperCase()}`,
      color: def.color,
    });
  }

  selectDefense(playerId: string, defenseId: DefenseTypeId): void {
    const p = this.players.get(playerId);
    const def = DEFENSES[defenseId];
    if (!p || !def || !p.unlockedDefenses.includes(defenseId)) return;
    if (def.kind === 'fence') p.selectedFence = defenseId;
    else if (def.kind === 'mine') p.selectedMine = defenseId;
    else if (def.kind === 'turret') p.selectedTurret = defenseId;
  }

  placeDefense(playerId: string, defenseId?: DefenseTypeId, x?: number, y?: number): void {
    const p = this.players.get(playerId);
    if (!p || !p.alive || p.downed) return;
    if (this.phase === 'lobby' || this.phase === 'game_over' || this.phase === 'victory') return;
    const chosenId = defenseId || p.selectedTurret;
    const def = DEFENSES[chosenId];
    if (!def || !p.unlockedDefenses.includes(chosenId)) return;
    if (p.points < def.cost) return;
    if (this.defenses.length >= 28) return;

    const placeDist = 34;
    let px = typeof x === 'number' && Number.isFinite(x) ? x : p.x + Math.cos(p.aim) * placeDist;
    let py = typeof y === 'number' && Number.isFinite(y) ? y : p.y + Math.sin(p.aim) * placeDist;
    px = clamp(px, 56, WORLD_WIDTH - 56);
    py = clamp(py, 56, WORLD_HEIGHT - 56);
    const dRadius = def.kind === 'fence' ? 20 : def.kind === 'turret' ? 14 : 11;
    for (const obs of this.map.obstacles) {
      if (obs.blocksBullets) {
        const res = resolveCircleRect(px, py, dRadius, obs);
        px = res.x;
        py = res.y;
      }
    }

    p.points -= def.cost;
    this.defenses.push({
      id: this.nextEntityId++,
      ownerId: p.id,
      type: chosenId,
      kind: def.kind,
      x: px,
      y: py,
      angle: p.aim,
      hp: def.hp,
      maxHp: def.hp,
      lastFireAt: 0,
      radius: def.kind === 'fence' ? 20 : def.kind === 'turret' ? 14 : 11,
      firing: false,
    });
    this.pendingEvents.push({
      type: 'defense_place',
      x: px,
      y: py,
      playerId: p.id,
      defenseId: chosenId,
      label: def.shortName.toUpperCase(),
      color: def.color,
    });
  }

  claimRewardPoints(playerId: string, amount: number, label: string): void {
    const p = this.players.get(playerId);
    if (!p) return;
    const safeAmount = clamp(Math.round(Number(amount) || 0), 0, 5000);
    if (safeAmount <= 0) return;
    p.points += safeAmount;
    const safeLabel = String(label || `+${safeAmount} PTS`).slice(0, 32).toUpperCase();
    this.pendingEvents.push({
      type: 'pickup',
      playerId: p.id,
      x: p.x,
      y: p.y,
      value: safeAmount,
      label: safeLabel,
      color: '#fde047',
    });
  }

  // ---------------- INPUT HANDLING ----------------

  updateInput(playerId: string, input: PlayerInputState): void {
    const p = this.players.get(playerId);
    if (!p) return;
    p.input = {
      up: Boolean(input.up),
      down: Boolean(input.down),
      left: Boolean(input.left),
      right: Boolean(input.right),
      firing: Boolean(input.firing),
      aim: Number.isFinite(input.aim) ? input.aim : 0,
      interact: Boolean(input.interact),
    };
  }

  switchWeapon(playerId: string, weapon: WeaponId): void {
    const p = this.players.get(playerId);
    if (!p || !p.alive || p.downed) return;
    if (!p.unlockedWeapons.includes(weapon)) return;
    p.weapon = weapon;
    p.reloading = false;
    p.reloadProgress = 0;
  }

  switchSlot(playerId: string, slot: number): void {
    const p = this.players.get(playerId);
    if (!p || !p.alive || p.downed) return;
    const wid = p.loadout[slot - 1];
    if (wid && p.unlockedWeapons.includes(wid)) {
      p.weapon = wid;
      p.reloading = false;
      p.reloadProgress = 0;
    }
  }

  triggerReload(playerId: string, now = Date.now()): void {
    const p = this.players.get(playerId);
    if (!p || !p.alive || p.downed || p.reloading) return;
    const def = WEAPONS[p.weapon];
    if ((p.mag[p.weapon] ?? 0) >= def.magSize) return;
    if (def.maxReserve >= 0 && (p.reserve[p.weapon] ?? 0) <= 0) return;
    p.reloading = true;
    const dur = Math.round(def.reloadMs * this.getReloadMult(p));
    p.reloadEndsAt = now + dur;
    p.reloadProgress = 0;
    this.pendingEvents.push({ type: 'reload', playerId: p.id, x: p.x, y: p.y, weapon: p.weapon });
  }

  triggerDash(playerId: string): void {
    const p = this.players.get(playerId);
    if (!p || !p.alive || p.downed) return;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;
    let dx = (p.input.right ? 1 : 0) - (p.input.left ? 1 : 0);
    let dy = (p.input.down ? 1 : 0) - (p.input.up ? 1 : 0);
    if (dx === 0 && dy === 0) {
      dx = Math.cos(p.input.aim);
      dy = Math.sin(p.input.aim);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }
    p.dashDirX = dx;
    p.dashDirY = dy;
    p.dashTimer = DASH_DURATION;
    p.dashing = true;
    p.dashCooldown = DASH_COOLDOWN * (p.perks.includes('sprint_juice') ? 0.7 : 1);
    p.invulnTimer = Math.max(p.invulnTimer, DASH_DURATION + 0.08);
    this.pendingEvents.push({ type: 'dash', playerId: p.id, x: p.x, y: p.y });
  }

  // ---------------- SIMULATION LOOP ----------------

  step(dt: number, now = Date.now()): void {
    if (this.players.size === 0) return;
    const clampedDt = Math.min(dt, 0.06);

    if (this.phase === 'lobby' || this.phase === 'game_over' || this.phase === 'victory') {
      for (const p of this.players.values()) p.aim = p.input.aim;
      this.onBroadcast(this, this.buildSnapshot(now));
      this.pendingEvents = [];
      return;
    }

    if (this.paused && this.players.size <= 1) {
      this.onBroadcast(this, this.buildSnapshot(now));
      this.pendingEvents = [];
      return;
    }

    this.elapsedSeconds += clampedDt;

    // Mystery box roulette timer
    if (this.mysteryBox.rolling) {
      this.mysteryBox.timer -= clampedDt;
      this.boxCycleTimer -= clampedDt;
      if (this.boxCycleTimer <= 0) {
        this.boxCycleTimer = 0.09;
        const randW = WEAPON_LIST[Math.floor(Math.random() * WEAPON_LIST.length)];
        this.mysteryBox.displayWeapon = randW.id;
      }
      if (this.mysteryBox.timer <= 0) {
        this.finishMysteryBoxRoll();
      }
    }

    if (this.phase === 'wave_intermission') {
      this.intermissionTimer -= clampedDt;
      if (this.intermissionTimer <= 0) {
        this.beginWave(this.wave + 1);
      }
    }

    // 1. Update players
    this.updatePlayers(clampedDt, now);

    // 2. Spawn horde zombies & wave boss
    if (this.phase === 'playing') {
      if (this.activeHordeEvent?.id === 'acid_rain') {
        this.acidRainTimer -= clampedDt;
        if (this.acidRainTimer <= 0) {
          this.acidRainTimer = this.nightmare ? 1.9 : 2.6;
          const ax = 140 + Math.random() * (WORLD_WIDTH - 280);
          const ay = 140 + Math.random() * (WORLD_HEIGHT - 280);
          this.spawnHazard('acid', ax, ay, 36, 6.5, false, 'zombie');
        }
      }

      if (this.waveSpawnQueue > 0) {
        this.spawnTimer -= clampedDt;
        const baseMax = Math.min(48, 12 + this.wave * 4 + (this.players.size - 1) * 6);
        const maxActive = this.nightmare ? Math.min(72, Math.round(baseMax * 1.65)) : baseMax;
        if (this.spawnTimer <= 0 && this.zombies.length < maxActive) {
          this.spawnZombie();
          this.waveSpawnQueue--;
          const baseInterval = Math.max(0.28, 1.0 - this.wave * 0.07 - (this.players.size - 1) * 0.07);
          const eventIntervalMult =
            this.activeHordeEvent?.id === 'runners'
              ? 0.72
              : this.activeHordeEvent?.id === 'brutes'
              ? 1.18
              : 1;
          const interval = (this.nightmare ? baseInterval * 0.5 : baseInterval) * eventIntervalMult;
          this.spawnTimer = interval * (0.75 + Math.random() * 0.5);
        }
      } else if (!this.bossSpawnedThisWave && this.zombies.length <= 2) {
        // Boss enters at the end of EVERY wave!
        this.spawnBoss();
      }
    } else if (this.phase === 'extraction') {
      // Relentless extraction horde!
      this.spawnTimer -= clampedDt;
      const maxExtract = this.nightmare ? 56 : 38;
      if (this.spawnTimer <= 0 && this.zombies.length < maxExtract) {
        this.spawnZombie(true);
        this.spawnTimer = this.nightmare ? 0.34 : 0.62;
      }
      this.updateExtraction(clampedDt);
    }

    // 3. Periodic supply drops
    if (this.phase === 'playing' || this.phase === 'extraction') {
      this.supplyDropTimer -= clampedDt;
      if (this.supplyDropTimer <= 0) {
        this.supplyDropTimer = 17 + Math.random() * 8;
        if (this.pickups.length < 7) {
          const r = Math.random();
          const type: PickupType = r < 0.4 ? 'medkit' : r < 0.8 ? 'ammo' : 'emp';
          this.spawnPickupNear(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, type);
        }
      }
    }

    // 4. Update defenses (turrets, mines, electric fences) & pets
    if (this.turretOverdriveTimer > 0) this.turretOverdriveTimer = Math.max(0, this.turretOverdriveTimer - clampedDt);
    this.updateDefenses(clampedDt, now);
    this.updatePets(clampedDt);

    // 5. Update bullets
    this.updateBullets(clampedDt);

    // 6. Update zombies & bosses
    this.updateZombies(clampedDt);

    // 7. Update ground hazards (acid/fire/cryo) & mini-mission
    this.updateHazards(clampedDt);
    this.updateMiniMission(clampedDt);

    // 8. Update pickups
    this.updatePickups(clampedDt);

    // 9. Check wave clear
    if (
      this.phase === 'playing' &&
      this.waveSpawnQueue <= 0 &&
      this.bossSpawnedThisWave &&
      this.zombies.length === 0
    ) {
      const baseWaveBonus = 250 + this.wave * 100;
      const eventBonus = this.activeHordeEvent
        ? Math.round(this.activeHordeEvent.clearBonus * (this.nightmare ? 2 : 1))
        : 0;
      const waveBonus = baseWaveBonus + eventBonus;
      this.teamScore += waveBonus;
      for (const p of this.players.values()) {
        p.points += waveBonus;
      }
      if (this.activeHordeEvent && eventBonus > 0) {
        this.pushSystemChat(
          `¡Evento "${this.activeHordeEvent.name}" superado! Bono especial: +${eventBonus.toLocaleString('es-ES')} pts.`
        );
      }

      const campaignChapter = this.mode === 'campaign' ? CAMPAIGN_CHAPTERS_BY_ID[this.chapterId] : undefined;
      if (
        (this.mode === 'extraction' && this.wave >= EXTRACTION_UNLOCK_WAVE) ||
        (campaignChapter && campaignChapter.hasExtraction && this.wave >= campaignChapter.waves)
      ) {
        this.phase = 'extraction';
        this.extractionProgress = 0;
        this.spawnTimer = 0.5;
        this.pendingEvents.push({
          type: 'extraction_open',
          x: this.map.extractionPos.x,
          y: this.map.extractionPos.y,
          label: '¡ZONA DE EXTRACCIÓN ACTIVA!',
        });
        this.pushSystemChat(
          `¡Helipuerto abierto! Aguanta ${EXTRACTION_HOLD_SECONDS}s en la zona H para escapar.`
        );
      } else if (campaignChapter && !campaignChapter.hasExtraction && this.wave >= campaignChapter.waves) {
        this.phase = 'victory';
        const bonus = Math.round(campaignChapter.rewardPoints * (this.nightmare ? 2 : 1));
        this.teamScore += bonus;
        for (const p of this.players.values()) {
          p.score += bonus;
          p.points += bonus;
        }
        this.pendingEvents.push({
          type: 'victory',
          value: campaignChapter.id,
          label: `¡CAPÍTULO ${campaignChapter.roman} COMPLETADO!`,
        });
        this.pushSystemChat(
          `¡Capítulo ${campaignChapter.roman} "${campaignChapter.title}" completado! Bono: +${bonus.toLocaleString('es-ES')} pts.`
        );
      } else {
        const willRotateMap =
          this.mode !== 'campaign' && this.mode !== 'horde' && this.wave % WAVES_PER_MAP === 0;
        const upcomingHordeMutation =
          this.mode === 'horde' && (this.wave + 1) % HORDE_MUTATION_INTERVAL === 0;
        this.phase = 'wave_intermission';
        this.intermissionTimer = willRotateMap ? 8.5 : upcomingHordeMutation ? 7.5 : 6.5;
        this.pendingEvents.push({
          type: 'wave_clear',
          value: this.wave,
          label: willRotateMap
            ? `OLEADA ${this.wave} · CAMBIANDO DE MAPA`
            : upcomingHordeMutation
            ? `OLEADA ${this.wave} · ¡MUTACIÓN PRÓXIMA!`
            : `OLEADA ${this.wave} COMPLETADA`,
        });
        if (willRotateMap) {
          const curIdx = MAP_ORDER.indexOf(this.mapId);
          const nextMap = MAPS[MAP_ORDER[(curIdx + 1) % MAP_ORDER.length]];
          this.pushSystemChat(
            `¡${this.wave} oleadas completadas! Próximo escenario: ${nextMap.name}.`
          );
        } else if (upcomingHordeMutation) {
          this.pushSystemChat(
            `¡Prepárate! La oleada ${this.wave + 1} activará una nueva mutación global.`
          );
        }
      }
    }

    // 10. Game over check
    const standing = Array.from(this.players.values()).filter((p) => p.alive && !p.downed);
    if (standing.length === 0 && this.players.size > 0 && (this.phase as GamePhase) !== 'victory') {
      this.phase = 'game_over';
      this.pendingEvents.push({ type: 'game_over', value: this.wave });
    }

    this.onBroadcast(this, this.buildSnapshot(now));
    this.pendingEvents = [];
  }

  private updateExtraction(dt: number): void {
    const ep = this.map.extractionPos;
    let inside = 0;
    for (const p of this.players.values()) {
      if (!p.alive || p.downed) continue;
      if (distSq(p.x, p.y, ep.x, ep.y) <= EXTRACTION_RADIUS * EXTRACTION_RADIUS) {
        inside++;
      }
    }
    if (inside > 0) {
      this.extractionProgress = Math.min(1, this.extractionProgress + dt / EXTRACTION_HOLD_SECONDS);
    } else {
      this.extractionProgress = Math.max(0, this.extractionProgress - dt * 0.04);
    }
    if (this.extractionProgress >= 1) {
      this.phase = 'victory';
      const campaignChapter = this.mode === 'campaign' ? CAMPAIGN_CHAPTERS_BY_ID[this.chapterId] : undefined;
      const baseBonus = campaignChapter ? campaignChapter.rewardPoints : 2500;
      const bonus = Math.round(baseBonus * (this.nightmare ? 2 : 1));
      this.teamScore += bonus;
      for (const p of this.players.values()) {
        if (p.alive) {
          p.extracted = true;
          p.score += bonus;
          p.points += bonus;
        }
      }
      this.pendingEvents.push({
        type: 'victory',
        value: campaignChapter?.id,
        label: campaignChapter
          ? `¡CAPÍTULO ${campaignChapter.roman} COMPLETADO!`
          : '¡EXTRACCIÓN EXITOSA!',
      });
      this.pushSystemChat(
        campaignChapter
          ? `¡El helicóptero despegó! Campaña "${campaignChapter.title}" completada.`
          : '¡El helicóptero despegó! Misión completada.'
      );
    }
  }

  private updatePlayers(dt: number, now: number): void {
    const list = Array.from(this.players.values());
    for (const p of list) {
      p.aim = p.input.aim;
      p.hurtFlash = Math.max(0, p.hurtFlash - dt * 4.5);
      p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      p.hurtCooldown = Math.max(0, p.hurtCooldown - dt);
      p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      p.abilityCooldown = Math.max(0, p.abilityCooldown - dt);
      p.abilityActiveTimer = Math.max(0, p.abilityActiveTimer - dt);
      p.interactCooldown = Math.max(0, p.interactCooldown - dt);

      if (p.comboTimer > 0) {
        p.comboTimer -= dt;
        if (p.comboTimer <= 0) {
          p.combo = 1;
          p.streakMod = null;
          p.streakModTimer = 0;
        }
      }
      if (p.streakModTimer > 0) {
        p.streakModTimer -= dt;
        if (p.streakModTimer <= 0) {
          if (p.combo >= STREAK_MOD_THRESHOLD && p.alive && !p.downed) {
            this.activateStreakMod(p, false);
          } else {
            p.streakMod = null;
            p.streakModTimer = 0;
          }
        }
      }

      if (!p.alive) {
        p.vx = 0;
        p.vy = 0;
        continue;
      }

      // Passive Nano-Regen upgrade
      const regenLvl = p.upgrades?.regen || 0;
      if (regenLvl > 0 && !p.downed && p.hp < p.maxHp && now - p.lastDamageAt > 4000) {
        p.hp = Math.min(p.maxHp, p.hp + regenLvl * 3.5 * dt);
      }

      // Reload completion
      if (p.reloading) {
        const def = WEAPONS[p.weapon];
        const totalMs = Math.round(def.reloadMs * this.getReloadMult(p));
        p.reloadProgress = clamp(1 - (p.reloadEndsAt - now) / totalMs, 0, 1);
        if (now >= p.reloadEndsAt) {
          p.reloading = false;
          p.reloadProgress = 0;
          const needed = def.magSize - (p.mag[p.weapon] ?? 0);
          if (def.maxReserve < 0) {
            p.mag[p.weapon] = def.magSize;
          } else {
            const take = Math.min(needed, p.reserve[p.weapon] ?? 0);
            p.mag[p.weapon] = (p.mag[p.weapon] ?? 0) + take;
            p.reserve[p.weapon] = (p.reserve[p.weapon] ?? 0) - take;
          }
        }
      }

      // Movement
      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        p.dashing = p.dashTimer > 0;
        p.vx = p.dashDirX * DASH_SPEED;
        p.vy = p.dashDirY * DASH_SPEED;
      } else {
        p.dashing = false;
        let mx = (p.input.right ? 1 : 0) - (p.input.left ? 1 : 0);
        let my = (p.input.down ? 1 : 0) - (p.input.up ? 1 : 0);
        if (mx !== 0 && my !== 0) {
          const inv = 1 / Math.SQRT2;
          mx *= inv;
          my *= inv;
        }
        const spd = p.downed ? DOWNED_SPEED : BASE_PLAYER_SPEED * this.getSpeedMult(p);
        p.vx = mx * spd;
        p.vy = my * spd;
      }

      p.x = clamp(p.x + p.vx * dt, PLAYER_RADIUS, WORLD_WIDTH - PLAYER_RADIUS);
      p.y = clamp(p.y + p.vy * dt, PLAYER_RADIUS, WORLD_HEIGHT - PLAYER_RADIUS);

      for (const obs of this.map.obstacles) {
        const res = resolveCircleRect(p.x, p.y, PLAYER_RADIUS, obs);
        p.x = res.x;
        p.y = res.y;
      }

      if (p.downed) {
        if (p.selfReviveCharges > 0) {
          p.selfReviveProgress = Math.min(1, p.selfReviveProgress + dt / 2.6);
          if (p.selfReviveProgress >= 1) {
            p.selfReviveCharges = 0;
            p.selfReviveProgress = 0;
            p.downed = false;
            p.hp = Math.round(p.maxHp * 0.75);
            p.bleedOutTimer = BLEED_OUT_SEC;
            p.invulnTimer = 2.5;
            this.pendingEvents.push({
              type: 'player_revived',
              playerId: p.id,
              x: p.x,
              y: p.y,
              label: 'AUTO-REANIMADO',
              color: '#facc15',
            });
            this.pushSystemChat(`${p.name} usó Auto-Reanimar.`);
            continue;
          }
        } else {
          p.selfReviveProgress = 0;
        }
        p.bleedOutTimer -= dt;
        if (p.bleedOutTimer <= 0) {
          p.alive = false;
          p.downed = false;
          p.reviveProgress = 0;
          this.pushSystemChat(`${p.name} ha caído en combate.`);
        }
        continue;
      }

      // Interact [E] with Perk Stations or Mini-Mission Antennas
      if (p.input.interact && p.interactCooldown <= 0) {
        // Perk stations
        const stations = getPerkStations(this.mapId);
        for (const st of stations) {
          if (distSq(p.x, p.y, st.x, st.y) <= 46 * 46) {
            this.buyPerk(p.id, st.perkId);
            p.interactCooldown = 0.45;
            break;
          }
        }
        // Mini-mission antennas
        if (this.miniMission && this.miniMission.type === 'activate_antennas' && this.miniMission.antennas) {
          for (const ant of this.miniMission.antennas) {
            if (!ant.activated && distSq(p.x, p.y, ant.x, ant.y) <= 48 * 48) {
              ant.activated = true;
              this.miniMission.progress++;
              p.interactCooldown = 0.4;
              this.pendingEvents.push({
                type: 'pickup',
                playerId: p.id,
                x: ant.x,
                y: ant.y,
                label: `ANTENA ${this.miniMission.progress}/3`,
                color: '#38bdf8',
              });
              if (this.miniMission.progress >= this.miniMission.target) {
                this.completeMiniMission();
              }
              break;
            }
          }
        }
      }

      if (p.input.firing && !p.reloading) {
        this.tryFireWeapon(p, now);
      }
    }

    // Co-op revive
    for (const target of list) {
      if (!target.alive || !target.downed) {
        target.reviveProgress = 0;
        continue;
      }
      let reviver: InternalPlayer | null = null;
      let rateMult = 1;
      for (const ally of list) {
        if (ally.id === target.id || !ally.alive || ally.downed) continue;
        if (distSq(ally.x, ally.y, target.x, target.y) <= REVIVE_RADIUS * REVIVE_RADIUS) {
          reviver = ally;
          rateMult = ally.input.interact ? 1.55 : 0.9;
          break;
        }
      }
      if (reviver) {
        target.reviveProgress = Math.min(1, target.reviveProgress + (dt / REVIVE_TIME_SEC) * rateMult);
        if (target.reviveProgress >= 1) {
          target.downed = false;
          target.hp = Math.round(target.maxHp * 0.6);
          target.bleedOutTimer = BLEED_OUT_SEC;
          target.reviveProgress = 0;
          target.invulnTimer = 2.0;
          reviver.revives++;
          reviver.score += 180;
          reviver.points += 180;
          this.teamScore += 180;
          this.pendingEvents.push({
            type: 'player_revived',
            playerId: target.id,
            x: target.x,
            y: target.y,
            label: '+REVIVIDO',
            color: '#4ade80',
          });
          this.pushSystemChat(`${reviver.name} revivió a ${target.name}.`);
        }
      } else {
        target.reviveProgress = Math.max(0, target.reviveProgress - dt * 0.4);
      }
    }
  }

  private tryFireWeapon(p: InternalPlayer, now: number): void {
    const def = WEAPONS[p.weapon];
    const hyperFire = p.streakMod === 'hyper_fire';
    const rofMult =
      (p.perks.includes('double_tap') ? 1 / 1.18 : 1) *
      (p.playerClass === 'asalto' && p.abilityActiveTimer > 0 ? 1 / 1.55 : 1) *
      (hyperFire ? 1 / 1.6 : 1);
    if (now - p.lastShotAt < def.fireRateMs * rofMult) return;

    const curMag = p.mag[p.weapon] ?? 0;
    if (!hyperFire && curMag <= 0) {
      if (def.maxReserve < 0 || (p.reserve[p.weapon] ?? 0) > 0) {
        this.triggerReload(p.id, now);
      } else {
        p.weapon = this.challengeMod === 'shotguns_only' ? 'shotgun' : 'pistol';
      }
      return;
    }

    p.lastShotAt = now;
    if (!hyperFire) {
      p.mag[p.weapon] = Math.max(0, curMag - 1);
    }
    const dmg = Math.round(def.damage * this.getDamageMult(p));
    const skin = p.appearance?.weaponSkin ? WEAPON_SKINS[p.appearance.weaponSkin] : undefined;
    const modDef = p.streakMod ? STREAK_MODS[p.streakMod] : undefined;
    const bulletColor = modDef?.color || skin?.tracerColor || def.color;
    const isExplosiveBullet = def.special === 'explosive' || p.streakMod === 'explosive_rounds';
    const bulletBlastRadius = isExplosiveBullet
      ? Math.max(def.blastRadius || 0, p.streakMod === 'explosive_rounds' ? 56 : 0)
      : def.blastRadius || 0;
    const bulletSpecial =
      p.streakMod === 'chain_lightning'
        ? 'chain'
        : p.streakMod === 'cryo_burn'
        ? 'burn'
        : def.special;
    const dualCryo = p.streakMod === 'cryo_burn';

    const muzzleDist = 16;
    const mx = p.x + Math.cos(p.aim) * muzzleDist;
    const my = p.y + Math.sin(p.aim) * muzzleDist;

    for (let i = 0; i < def.pellets; i++) {
      const spread = (Math.random() - 0.5) * def.spreadRad;
      const angle = p.aim + spread;
      this.bullets.push({
        id: this.nextEntityId++,
        ownerId: p.id,
        x: mx,
        y: my,
        vx: Math.cos(angle) * def.bulletSpeed,
        vy: Math.sin(angle) * def.bulletSpeed,
        color: bulletColor,
        damage: dmg,
        piercingLeft: def.piercing,
        knockback: def.knockback,
        traveled: 0,
        maxRange: def.range,
        hitIds: new Set<number>(),
        isAcid: false,
        isBoss: false,
        isExplosive: isExplosiveBullet,
        blastRadius: bulletBlastRadius,
        special: bulletSpecial,
        dualCryo,
        fromPlayer: true,
        weaponId: p.weapon,
      });
    }

    this.pendingEvents.push({
      type: 'shot',
      playerId: p.id,
      weapon: p.weapon,
      x: mx,
      y: my,
      angle: p.aim,
    });

    if (!hyperFire && p.mag[p.weapon] === 0 && (def.maxReserve < 0 || (p.reserve[p.weapon] ?? 0) > 0)) {
      this.triggerReload(p.id, now);
    }
  }

  private updateDefenses(dt: number, now: number): void {
    for (const d of this.defenses) {
      d.firing = false;
      if (d.hp <= 0) continue;
      const def = DEFENSES[d.type];

      if (d.kind === 'mine') {
        // Detonate when any zombie steps near
        const triggered = this.zombies.some(
          (z) => distSq(d.x, d.y, z.x, z.y) <= (z.radius + 18) ** 2
        );
        if (triggered) {
          d.hp = 0;
          this.pendingEvents.push({
            type: 'mine_trigger',
            x: d.x,
            y: d.y,
            radius: def.range,
            color: def.color,
          });
          if (d.type === 'mine_frag') {
            this.triggerExplosion(d.x, d.y, def.range, def.damage, d.ownerId, '#ef4444', { fromDefense: true });
          } else if (d.type === 'mine_cryo') {
            this.hazards.push({
              id: this.nextEntityId++,
              kind: 'cryo',
              x: d.x,
              y: d.y,
              radius: def.range,
              ttl: 4.5,
              friendly: true,
              tickCooldown: 0,
              ownerId: d.ownerId,
            });
            for (const z of this.zombies) {
              if (distSq(d.x, d.y, z.x, z.y) <= def.range * def.range) {
                z.hp -= def.damage;
                z.slowTimer = Math.max(z.slowTimer, 4.5);
                z.hurtFlash = 1;
                if (z.hp <= 0) this.handleZombieDeath(z, d.ownerId, { fromDefense: true });
              }
            }
            this.zombies = this.zombies.filter((z) => z.hp > 0);
          } else if (d.type === 'mine_fire') {
            this.triggerExplosion(d.x, d.y, def.range * 0.8, def.damage, d.ownerId, '#f97316', { fromDefense: true });
            this.hazards.push({
              id: this.nextEntityId++,
              kind: 'fire',
              x: d.x,
              y: d.y,
              radius: def.range * 0.85,
              ttl: 5.5,
              friendly: true,
              tickCooldown: 0,
              ownerId: d.ownerId,
            });
          }
        }
        continue;
      }

      if (d.kind === 'fence' && d.type === 'fence_electric') {
        if (now - d.lastFireAt >= def.fireRateMs) {
          let zapped = false;
          for (const z of this.zombies) {
            if (distSq(d.x, d.y, z.x, z.y) <= (def.range + z.radius) ** 2) {
              z.hp -= def.damage;
              z.slowTimer = Math.max(z.slowTimer, 1.5);
              z.hurtFlash = 0.8;
              zapped = true;
              if (z.hp <= 0) this.handleZombieDeath(z, d.ownerId, { fromDefense: true });
            }
          }
          if (zapped) {
            d.lastFireAt = now;
            d.firing = true;
            this.zombies = this.zombies.filter((z) => z.hp > 0);
          }
        }
        continue;
      }

      if (d.kind === 'turret' && this.zombies.length > 0) {
        let best: InternalZombie | null = null;
        let bestD2 = def.range * def.range;
        for (const z of this.zombies) {
          const d2 = distSq(d.x, d.y, z.x, z.y);
          if (d2 <= bestD2) {
            bestD2 = d2;
            best = z;
          }
        }
        if (best) {
          d.angle = Math.atan2(best.y - d.y, best.x - d.x);
          const fireRate = def.fireRateMs * (this.turretOverdriveTimer > 0 ? 0.55 : 1);
          if (now - d.lastFireAt >= fireRate) {
            d.lastFireAt = now;
            d.firing = true;
            const mx = d.x + Math.cos(d.angle) * 14;
            const my = d.y + Math.sin(d.angle) * 14;
            const pellets = d.type === 'turret_shotgun' ? 4 : 1;
            const spread = d.type === 'turret_shotgun' ? 0.34 : 0.04;
            for (let i = 0; i < pellets; i++) {
              const a = d.angle + (Math.random() - 0.5) * spread;
              this.bullets.push({
                id: this.nextEntityId++,
                ownerId: d.ownerId,
                x: mx,
                y: my,
                vx: Math.cos(a) * (d.type === 'turret_laser' ? 760 : d.type === 'turret_rocket' ? 390 : 540),
                vy: Math.sin(a) * (d.type === 'turret_laser' ? 760 : d.type === 'turret_rocket' ? 390 : 540),
                color: def.color,
                damage: def.damage,
                piercingLeft: d.type === 'turret_laser' ? 3 : 0,
                knockback: d.type === 'turret_shotgun' ? 38 : 16,
                traveled: 0,
                maxRange: def.range + 40,
                hitIds: new Set<number>(),
                isAcid: false,
                isBoss: false,
                isExplosive: d.type === 'turret_rocket',
                blastRadius: d.type === 'turret_rocket' ? 68 : 0,
                special: d.type === 'turret_rocket' ? 'explosive' : d.type === 'turret_laser' ? 'chain' : 'none',
                fromPlayer: true,
                fromDefense: true,
              });
            }
          }
        }
      }
      void dt;
    }
    this.defenses = this.defenses.filter((d) => d.hp > 0);
  }

  private spawnZombie(extractionBoost = false): void {
    const spawns = this.map.zombieSpawns;
    const sp = spawns[Math.floor(Math.random() * spawns.length)];
    const r = Math.random();
    let type: ZombieType = 'walker';
    const evId = this.activeHordeEvent?.id;
    if (evId === 'runners') {
      type = r < 0.8 ? 'runner' : 'walker';
    } else if (evId === 'acid_rain') {
      type = r < 0.7 ? 'spitter' : 'walker';
    } else if (evId === 'brutes') {
      type = r < 0.6 ? 'brute' : r < 0.85 ? 'spitter' : 'walker';
    } else if (evId === 'blood_frenzy') {
      type = r < 0.35 ? 'runner' : r < 0.6 ? 'spitter' : r < 0.85 ? 'brute' : 'walker';
    } else {
      const w = MAP_ZOMBIE_WEIGHTS[this.mapId] ?? MAP_ZOMBIE_WEIGHTS.plaza;
      if (this.wave === 1 && !extractionBoost) {
        // Gentle wave 1 ramp while still introducing the map's signature threat
        if (r < w.walker + 0.18) type = 'walker';
        else if (r < w.walker + 0.18 + w.runner * 0.7) type = 'runner';
        else type = this.mapId === 'hospital' || this.mapId === 'laboratorio' ? 'spitter' : 'walker';
      } else if (this.wave === 2 && !extractionBoost) {
        // Wave 2 introduces runners and spitters heavily by map theme
        if (r < w.spitter * 0.95) type = 'spitter';
        else if (r < w.spitter * 0.95 + w.runner) type = 'runner';
        else if (r < w.spitter * 0.95 + w.runner + (this.mapId === 'puerto' || this.mapId === 'bosque' ? 0.08 : 0)) type = 'brute';
        else type = 'walker';
      } else {
        if (r < w.brute) type = 'brute';
        else if (r < w.brute + w.spitter) type = 'spitter';
        else if (r < w.brute + w.spitter + w.runner) type = 'runner';
        else type = 'walker';
      }
    }

    const waveHpScale = 1 + (this.wave - 1) * 0.18;
    const playerHpScale = 1 + (Math.max(1, this.players.size) - 1) * 0.14;

    let hp = 48 * waveHpScale * playerHpScale;
    let speed = 58 + Math.min(30, this.wave * 3);
    let radius = 11;
    let damage = 14;
    let scoreValue = 60;

    if (type === 'runner') {
      hp = 32 * waveHpScale * playerHpScale;
      speed = 108 + Math.min(36, this.wave * 4);
      radius = 10;
      damage = 11;
      scoreValue = 80;
    } else if (type === 'brute') {
      hp = 195 * waveHpScale * playerHpScale;
      speed = 40 + Math.min(18, this.wave * 2);
      radius = 16;
      damage = 26;
      scoreValue = 190;
    } else if (type === 'spitter') {
      hp = 58 * waveHpScale * playerHpScale;
      speed = 52 + Math.min(18, this.wave * 2);
      radius = 12;
      damage = 12;
      scoreValue = 120;
    }

    if (this.nightmare) {
      speed = Math.round(speed * 1.38);
    }
    if (evId === 'blood_frenzy') {
      speed = Math.round(speed * 1.22);
    }

    // Roll random elite mutation for tactical variety in all waves
    let mutation: EliteMutation | undefined;
    const isHordeBoosted = this.mode === 'horde' && this.hordeMutations.length > 0;
    const baseChance = isHordeBoosted
      ? Math.min(0.84, 0.35 + this.hordeMutationTier * 0.1)
      : Math.min(0.55, 0.14 + (this.wave - 1) * 0.06);
    const boostChance =
      (this.nightmare ? 0.12 : 0) +
      (extractionBoost ? 0.08 : 0) +
      (evId === 'blood_frenzy' ? 0.1 : 0);
    if (Math.random() < Math.min(isHordeBoosted ? 0.9 : 0.68, baseChance + boostChance)) {
      if (isHordeBoosted && Math.random() < 0.8) {
        mutation = this.hordeMutations[Math.floor(Math.random() * this.hordeMutations.length)];
      } else {
        mutation = this.rollEliteMutation(type);
      }
      const mDef = ELITE_MUTATIONS[mutation];
      const tierBonus = isHordeBoosted ? Math.max(0, this.hordeMutationTier - 1) : 0;
      hp *= mDef.hpMult * (1 + tierBonus * 0.08);
      speed = Math.round(speed * mDef.speedMult * (1 + tierBonus * 0.03));
      scoreValue = Math.round(scoreValue * mDef.scoreMult);
    }

    this.zombies.push({
      id: this.nextEntityId++,
      type,
      theme: this.mapId,
      mutation,
      cloaked: mutation === 'invisible' || undefined,
      x: sp.x + (Math.random() - 0.5) * 20,
      y: sp.y + (Math.random() - 0.5) * 20,
      angle: 0,
      hp: Math.round(hp),
      maxHp: Math.round(hp),
      hurtFlash: 0,
      attacking: false,
      radius,
      speed,
      damage,
      scoreValue,
      attackCooldown: 0,
      specialCooldown: 1.5 + Math.random() * 1.5,
      slowTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      revealTimer: 0,
      mutationTimer: 1.8 + Math.random() * 1.4,
      vx: 0,
      vy: 0,
    });
  }

  private rollEliteMutation(type: ZombieType): EliteMutation {
    const r = Math.random();
    if (type === 'runner') {
      if (r < 0.34) return 'explosive';
      if (r < 0.62) return 'invisible';
      if (r < 0.86) return 'electric';
      return 'vampiric';
    }
    if (type === 'brute') {
      if (r < 0.4) return 'reflective';
      if (r < 0.64) return 'vampiric';
      if (r < 0.82) return 'explosive';
      return 'toxic';
    }
    if (type === 'spitter') {
      if (r < 0.38) return 'toxic';
      if (r < 0.62) return 'invisible';
      if (r < 0.82) return 'electric';
      return 'reflective';
    }
    // Walker balanced mix of all 6 mutations
    if (r < 0.2) return 'explosive';
    if (r < 0.38) return 'reflective';
    if (r < 0.54) return 'invisible';
    if (r < 0.7) return 'toxic';
    if (r < 0.85) return 'vampiric';
    return 'electric';
  }

  private triggerExplosion(
    x: number,
    y: number,
    radius: number,
    damage: number,
    ownerId: string,
    color = '#f97316',
    meta?: { weapon?: WeaponId; fromDefense?: boolean }
  ): void {
    this.pendingEvents.push({ type: 'explosion', x, y, radius, color });
    for (const z of this.zombies) {
      if (z.hp <= 0) continue;
      const d = Math.hypot(z.x - x, z.y - y);
      if (d <= radius + z.radius) {
        const falloff = 1 - Math.min(0.65, (d / radius) * 0.65);
        const dmg = Math.round(damage * falloff);
        z.hp -= dmg;
        z.hurtFlash = 1;
        const nx = d > 1 ? (z.x - x) / d : 1;
        const ny = d > 1 ? (z.y - y) / d : 0;
        const kb = z.bossType ? 12 : 42;
        z.x += nx * kb;
        z.y += ny * kb;
        if (z.hp <= 0) {
          this.handleZombieDeath(z, ownerId, meta);
        }
      }
    }
    this.zombies = this.zombies.filter((z) => z.hp > 0);
  }

  private triggerEmpAt(x: number, y: number, ownerId: string): void {
    const empRadius = 220;
    for (const z of this.zombies) {
      if (distSq(x, y, z.x, z.y) <= empRadius * empRadius) {
        z.hp -= z.bossType ? 120 : 220;
        z.slowTimer = Math.max(z.slowTimer, 2.5);
        z.hurtFlash = 1;
        if (z.hp <= 0) this.handleZombieDeath(z, ownerId);
      }
    }
    this.zombies = this.zombies.filter((z) => z.hp > 0);
    this.pendingEvents.push({ type: 'emp', x, y, playerId: ownerId });
  }

  private updateBullets(dt: number): void {
    const alive: InternalBullet[] = [];

    for (const b of this.bullets) {
      const prevX = b.x;
      const prevY = b.y;
      const stepX = b.vx * dt;
      const stepY = b.vy * dt;
      b.x += stepX;
      b.y += stepY;
      b.traveled += Math.hypot(stepX, stepY);

      if (
        b.traveled >= b.maxRange ||
        b.x < 0 ||
        b.x > WORLD_WIDTH ||
        b.y < 0 ||
        b.y > WORLD_HEIGHT
      ) {
        if (b.isAcid) this.spawnHazard('acid', clamp(b.x, 48, WORLD_WIDTH - 48), clamp(b.y, 48, WORLD_HEIGHT - 48), 26, 5, false, 'zombie');
        else if (b.isExplosive) this.triggerExplosion(b.x, b.y, b.blastRadius, b.damage, b.ownerId, b.color, { weapon: b.weaponId, fromDefense: b.fromDefense });
        continue;
      }

      let hitWall = false;
      for (const obs of this.map.obstacles) {
        if (obs.blocksBullets && pointInRect(b.x, b.y, obs)) {
          hitWall = true;
          break;
        }
      }
      if (hitWall) {
        if (b.isAcid) this.spawnHazard('acid', prevX, prevY, 26, 5, false, 'zombie');
        else if (b.isExplosive) this.triggerExplosion(prevX, prevY, b.blastRadius, b.damage, b.ownerId, b.color, { weapon: b.weaponId, fromDefense: b.fromDefense });
        else {
          this.pendingEvents.push({
            type: 'hit',
            isWall: true,
            x: prevX,
            y: prevY,
            angle: Math.atan2(-b.vy, -b.vx),
            color: b.color,
          });
        }
        continue;
      }

      if (!b.fromPlayer) {
        let hitPlayer = false;
        for (const p of this.players.values()) {
          if (!p.alive || p.downed) continue;
          if (segmentHitsCircle(prevX, prevY, b.x, b.y, p.x, p.y, PLAYER_RADIUS + 4)) {
            this.damagePlayer(p, b.damage);
            if (b.isAcid) this.spawnHazard('acid', b.x, b.y, 26, 5, false, 'zombie');
            hitPlayer = true;
            break;
          }
        }
        if (!hitPlayer) alive.push(b);
        continue;
      }

      let remove = false;
      if (this.friendlyFire && !b.fromDefense) {
        for (const ally of this.players.values()) {
          if (ally.id === b.ownerId || !ally.alive || ally.downed) continue;
          if (segmentHitsCircle(prevX, prevY, b.x, b.y, ally.x, ally.y, PLAYER_RADIUS + 2)) {
            this.damagePlayer(ally, Math.max(4, Math.round(b.damage * 0.25)));
            this.pendingEvents.push({
              type: 'friendly_hit',
              playerId: ally.id,
              x: ally.x,
              y: ally.y,
              label: '¡FUEGO AMIGO!',
              color: '#f87171',
            });
            remove = true;
            break;
          }
        }
        if (remove) continue;
      }

      for (const z of this.zombies) {
        if (z.hp <= 0 || b.hitIds.has(z.id)) continue;
        if (segmentHitsCircle(prevX, prevY, b.x, b.y, z.x, z.y, z.radius + 4)) {
          b.hitIds.add(z.id);

          const shooter = this.players.get(b.ownerId);
          const wDef = b.weaponId ? WEAPONS[b.weaponId] : undefined;
          let critChance = 0.12;
          if (shooter) {
            if (shooter.playerClass === 'explorador') critChance += 0.05;
            if (shooter.perks.includes('double_tap')) critChance += 0.06;
            if (shooter.streakMod === 'cryo_burn' || shooter.streakMod === 'hyper_fire') critChance += 0.12;
          }
          if (wDef?.category === 'sniper') critChance += 0.08;
          const isCrit = !b.fromDefense && Math.random() < Math.min(0.6, critChance);
          const dealtDamage = isCrit ? Math.round(b.damage * 2) : b.damage;

          // Invisible elite reveals on any hit
          if (z.mutation === 'invisible') {
            z.revealTimer = 1.65;
            z.cloaked = false;
          }

          // Reflective armor deflects direct non-explosive player bullets
          let effectiveDamage = dealtDamage;
          if (!b.isExplosive && !b.isReflected && z.mutation === 'reflective') {
            if (Math.random() < 0.4) {
              const targetX = shooter ? shooter.x : prevX - b.vx;
              const targetY = shooter ? shooter.y : prevY - b.vy;
              const rdx = targetX - z.x;
              const rdy = targetY - z.y;
              const rLen = Math.hypot(rdx, rdy) || 1;
              const reflSpeed = 335;
              alive.push({
                id: this.nextEntityId++,
                ownerId: 'zombie',
                x: z.x + (rdx / rLen) * (z.radius + 6),
                y: z.y + (rdy / rLen) * (z.radius + 6),
                vx: (rdx / rLen) * reflSpeed,
                vy: (rdy / rLen) * reflSpeed,
                color: '#38bdf8',
                damage: Math.max(8, Math.min(22, Math.round(b.damage * 0.45))),
                piercingLeft: 0,
                knockback: 0,
                traveled: 0,
                maxRange: 340,
                hitIds: new Set<number>(),
                isAcid: false,
                isBoss: false,
                isExplosive: false,
                isReflected: true,
                blastRadius: 0,
                special: 'none',
                fromPlayer: false,
              });
              z.hurtFlash = 0.55;
              this.pendingEvents.push({
                type: 'ricochet',
                x: z.x,
                y: z.y,
                angle: Math.atan2(rdy, rdx),
                color: '#38bdf8',
                label: 'REFLEJO',
                playerId: b.ownerId,
              });
              remove = true;
              break;
            }
            effectiveDamage = Math.max(1, Math.round(dealtDamage * 0.75));
          }

          if (b.isExplosive) {
            if (!b.countedHit) {
              b.countedHit = true;
              this.pendingEvents.push({
                type: 'hit',
                playerId: b.ownerId,
                weapon: b.weaponId,
                fromDefense: b.fromDefense || undefined,
                firstHit: true,
                isCrit: isCrit || undefined,
                x: b.x,
                y: b.y,
                value: dealtDamage,
                color: isCrit ? '#fde047' : b.color,
              });
            }
            this.triggerExplosion(b.x, b.y, b.blastRadius, dealtDamage, b.ownerId, b.color, { weapon: b.weaponId, fromDefense: b.fromDefense });
            remove = true;
            break;
          }

          z.hp -= effectiveDamage;
          z.hurtFlash = 1;
          z.lastAttackerId = b.ownerId;
          z.lastAttackerWeapon = b.weaponId;
          const bLen = Math.hypot(b.vx, b.vy) || 1;
          const kbMult = z.bossType ? 0.08 : z.type === 'brute' ? 0.25 : 0.45;
          z.x += (b.vx / bLen) * b.knockback * kbMult * (isCrit ? 1.35 : 1);
          z.y += (b.vy / bLen) * b.knockback * kbMult * (isCrit ? 1.35 : 1);

          if (b.special === 'frost' || b.dualCryo) z.slowTimer = Math.max(z.slowTimer, 3.2);
          if (b.special === 'burn' || b.dualCryo) z.burnTimer = Math.max(z.burnTimer, 3.0);
          if (b.special === 'acid') {
            this.spawnHazard('acid', z.x, z.y, 28, 3.2, true, b.ownerId);
          }
          if (b.special === 'chain') {
            // Jump electric arc to up to 2 nearby zombies
            let jumps = 0;
            for (const other of this.zombies) {
              if (other.id === z.id || other.hp <= 0 || jumps >= 2) continue;
              if (distSq(z.x, z.y, other.x, other.y) <= 110 * 110) {
                other.hp -= Math.round(effectiveDamage * 0.55);
                other.hurtFlash = 0.9;
                if (other.mutation === 'invisible') {
                  other.revealTimer = 1.65;
                  other.cloaked = false;
                }
                if (other.hp <= 0) this.handleZombieDeath(other, b.ownerId, { weapon: b.weaponId, fromDefense: b.fromDefense });
                jumps++;
              }
            }
          }

          const isFirstHit = !b.countedHit;
          b.countedHit = true;
          this.pendingEvents.push({
            type: 'hit',
            playerId: b.ownerId,
            weapon: b.weaponId,
            fromDefense: b.fromDefense || undefined,
            firstHit: isFirstHit || undefined,
            isCrit: isCrit || undefined,
            x: z.x,
            y: z.y,
            value: effectiveDamage,
            color: isCrit ? '#fde047' : '#ef4444',
          });

          if (z.hp <= 0) this.handleZombieDeath(z, b.ownerId, { weapon: b.weaponId, fromDefense: b.fromDefense });
          if (b.piercingLeft > 0) b.piercingLeft--;
          else {
            remove = true;
            break;
          }
        }
      }

      if (!remove) alive.push(b);
    }

    this.bullets = alive;
    this.zombies = this.zombies.filter((z) => z.hp > 0);
  }

  private spawnHazard(
    kind: 'acid' | 'fire' | 'cryo',
    x: number,
    y: number,
    radius: number,
    ttl: number,
    friendly: boolean,
    ownerId: string
  ): void {
    this.hazards.push({
      id: this.nextEntityId++,
      kind,
      x,
      y,
      radius,
      ttl,
      friendly,
      tickCooldown: 0,
      ownerId,
    });
    if (this.hazards.length > 26) this.hazards.shift();
  }

  private handleZombieDeath(
    z: InternalZombie,
    killerId: string,
    meta?: { weapon?: WeaponId; fromDefense?: boolean }
  ): void {
    this.totalKills++;
    const resolvedKiller = killerId || z.lastAttackerId || '';
    const resolvedWeapon = meta?.weapon ?? (killerId ? undefined : z.lastAttackerWeapon);
    const killer = this.players.get(resolvedKiller);
    const nightmareMult = this.nightmare ? 2 : 1;
    const eventMult = this.activeHordeEvent ? this.activeHordeEvent.pointMult : 1;
    const hordeMult =
      this.mode === 'horde'
        ? 1 + this.hordeMutations.length * 0.2 + Math.max(0, this.hordeMutationTier - 1) * 0.15
        : 1;
    const modMult = CHALLENGE_MODS[this.challengeMod].pointMult * (this.friendlyFire ? 1.3 : 1);
    const totalMult = nightmareMult * eventMult * modMult * hordeMult;
    let points = Math.round(z.scoreValue * totalMult);
    if (killer) {
      killer.kills++;
      if (z.bossType) killer.bossKills++;
      const prevCombo = killer.combo;
      killer.combo = Math.min(999, killer.combo + 1);
      killer.comboTimer = z.bossType
        ? 5.5
        : killer.combo >= STREAK_MOD_THRESHOLD
        ? 4.6
        : 4.0;
      const comboMult =
        killer.combo <= 10
          ? 1 + (killer.combo - 1) * 0.14
          : Math.min(3.2, 2.26 + (killer.combo - 10) * 0.015);
      points = Math.round(z.scoreValue * comboMult * totalMult);
      killer.score += points;
      killer.points += points;

      // Vampire rush heals on every kill
      if (killer.streakMod === 'vampire_rush' && killer.alive && !killer.downed) {
        killer.hp = Math.min(killer.maxHp, killer.hp + 6);
      }

      // Auto-trigger combat modifiers on x50+ kill streaks
      if (killer.combo >= STREAK_MOD_THRESHOLD && killer.alive && !killer.downed) {
        if (prevCombo < STREAK_MOD_THRESHOLD) {
          this.activateStreakMod(killer, true);
        } else if ((killer.combo - STREAK_MOD_THRESHOLD) % STREAK_MOD_INTERVAL === 0) {
          this.activateStreakMod(killer, false);
        }
      }
    }
    this.teamScore += points;

    // Kill rush mini-mission progress
    if (this.miniMission && this.miniMission.type === 'kill_rush') {
      this.miniMission.progress++;
      if (this.miniMission.progress >= this.miniMission.target) {
        this.completeMiniMission();
      }
    }

    // Elite mutation death effects (guarded against recursive chain blasts)
    if (!z.bossType && !z.fuseTriggered) {
      if (z.mutation === 'explosive') {
        z.fuseTriggered = true;
        const r = 82;
        this.pendingEvents.push({
          type: 'explosion',
          x: z.x,
          y: z.y,
          radius: r,
          color: '#f97316',
        });
        this.spawnHazard('fire', z.x, z.y, 30, 2.8, false, 'zombie');
        for (const ally of this.players.values()) {
          if (ally.alive && !ally.downed && distSq(z.x, z.y, ally.x, ally.y) <= r * r) {
            this.damagePlayer(ally, 22);
          }
        }
        for (const other of this.zombies) {
          if (other.id === z.id || other.hp <= 0) continue;
          const d = Math.hypot(other.x - z.x, other.y - z.y);
          if (d <= r + other.radius) {
            const falloff = 1 - Math.min(0.6, (d / r) * 0.6);
            other.hp -= Math.round(58 * falloff);
            other.hurtFlash = 1;
            if (other.hp <= 0) {
              this.handleZombieDeath(other, resolvedKiller, { weapon: resolvedWeapon, fromDefense: meta?.fromDefense });
            }
          }
        }
      } else if (z.mutation === 'toxic') {
        z.fuseTriggered = true;
        this.spawnHazard('acid', z.x, z.y, 36, 5.5, false, 'zombie');
        this.pendingEvents.push({
          type: 'mutation_pulse',
          x: z.x,
          y: z.y,
          radius: 46,
          color: '#84cc16',
          mutation: 'toxic',
        });
      } else if (z.mutation === 'electric') {
        z.fuseTriggered = true;
        const r = 78;
        this.pendingEvents.push({
          type: 'mutation_pulse',
          x: z.x,
          y: z.y,
          radius: r,
          color: '#facc15',
          label: '¡DESCARGA!',
          mutation: 'electric',
        });
        for (const ally of this.players.values()) {
          if (ally.alive && !ally.downed && distSq(z.x, z.y, ally.x, ally.y) <= r * r) {
            this.damagePlayer(ally, 12);
          }
        }
        for (const other of this.zombies) {
          if (other.id === z.id || other.hp <= 0) continue;
          if (distSq(z.x, z.y, other.x, other.y) <= r * r) {
            other.hp -= 28;
            other.slowTimer = Math.max(other.slowTimer, 1.4);
            other.hurtFlash = 0.9;
            if (other.hp <= 0) {
              this.handleZombieDeath(other, resolvedKiller, { weapon: resolvedWeapon, fromDefense: meta?.fromDefense });
            }
          }
        }
      }
    }

    // Explosive zombies challenge mod (skip if already exploded via mutation)
    if (this.challengeMod === 'explosive_zombies' && !z.bossType && !z.fuseTriggered) {
      z.fuseTriggered = true;
      this.pendingEvents.push({ type: 'explosion', x: z.x, y: z.y, radius: 52, color: '#f97316' });
      for (const ally of this.players.values()) {
        if (ally.alive && !ally.downed && distSq(z.x, z.y, ally.x, ally.y) <= 52 * 52) {
          this.damagePlayer(ally, 14);
        }
      }
    }

    if (z.bossType) {
      this.pendingEvents.push({
        type: 'boss_die',
        playerId: resolvedKiller || undefined,
        weapon: resolvedWeapon,
        fromDefense: meta?.fromDefense || undefined,
        x: z.x,
        y: z.y,
        bossType: z.bossType,
        value: points,
        label: `¡${BOSS_NAMES[z.bossType]} ELIMINADO!`,
      });
      this.spawnPickupNear(z.x, z.y, 'medkit');
      this.spawnPickupNear(z.x, z.y, 'ammo');
      // Small squad bonus
      for (const ally of this.players.values()) {
        if (ally.id !== resolvedKiller) ally.points += Math.round(points * 0.4);
      }
      return;
    }

    this.pendingEvents.push({
      type: 'zombie_die',
      playerId: resolvedKiller || undefined,
      weapon: resolvedWeapon,
      fromDefense: meta?.fromDefense || undefined,
      x: z.x,
      y: z.y,
      zombieType: z.type,
      mutation: z.mutation,
      value: points,
    });

    const baseDropChance = z.type === 'brute' ? 0.65 : z.type === 'spitter' ? 0.2 : 0.09;
    const dropChance = baseDropChance + (z.mutation ? ELITE_MUTATIONS[z.mutation].dropBonus : 0);
    if (Math.random() < dropChance && this.pickups.length < 9) {
      const r = Math.random();
      const type: PickupType = r < 0.36 ? 'medkit' : r < 0.85 ? 'ammo' : 'emp';
      this.spawnPickupNear(z.x, z.y, type);
    }
  }

  private updateZombies(dt: number): void {
    const activePlayers = Array.from(this.players.values()).filter((p) => p.alive && !p.downed);
    const targets = activePlayers.length > 0
      ? activePlayers
      : Array.from(this.players.values()).filter((p) => p.alive);
    if (targets.length === 0) return;

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      z.hurtFlash = Math.max(0, z.hurtFlash - dt * 5.0);
      z.attackCooldown = Math.max(0, z.attackCooldown - dt);
      z.specialCooldown = Math.max(0, z.specialCooldown - dt);
      z.slowTimer = Math.max(0, z.slowTimer - dt);
      z.revealTimer = Math.max(0, z.revealTimer - dt);
      z.mutationTimer = Math.max(0, z.mutationTimer - dt);
      z.attacking = z.attackCooldown > 0.35;

      // Burn damage over time
      if (z.burnTimer > 0) {
        z.burnTimer -= dt;
        z.burnTickTimer -= dt;
        if (z.burnTickTimer <= 0) {
          z.burnTickTimer = 0.45;
          z.hp -= 12;
          z.hurtFlash = 0.6;
          if (z.hp <= 0) {
            this.handleZombieDeath(z, '');
            continue;
          }
        }
      }

      let best = targets[0];
      let bestD2 = distSq(z.x, z.y, best.x, best.y);
      for (let j = 1; j < targets.length; j++) {
        const d2 = distSq(z.x, z.y, targets[j].x, targets[j].y);
        if (d2 < bestD2) {
          bestD2 = d2;
          best = targets[j];
        }
      }

      const dist = Math.sqrt(bestD2) || 1;
      const dx = (best.x - z.x) / dist;
      const dy = (best.y - z.y) / dist;
      z.angle = Math.atan2(dy, dx);

      // Boss special attacks!
      if (z.bossType && z.specialCooldown <= 0) {
        if (z.bossType === 'acid_queen') {
          z.specialCooldown = 3.1;
          for (let k = 0; k < 8; k++) {
            const a = z.angle + (k * Math.PI * 2) / 8;
            this.bullets.push({
              id: this.nextEntityId++,
              ownerId: 'boss',
              x: z.x,
              y: z.y,
              vx: Math.cos(a) * 185,
              vy: Math.sin(a) * 185,
              color: '#a3e635',
              damage: 16,
              piercingLeft: 0,
              knockback: 0,
              traveled: 0,
              maxRange: 280,
              hitIds: new Set<number>(),
              isAcid: true,
              isBoss: true,
              isExplosive: false,
              blastRadius: 0,
              special: 'none',
              fromPlayer: false,
            });
          }
        } else if (z.bossType === 'necromancer') {
          z.specialCooldown = 4.2;
          if (this.zombies.length < 44) {
          for (let k = 0; k < 3; k++) {
            const a = Math.random() * Math.PI * 2;
            this.zombies.push({
              id: this.nextEntityId++,
              type: 'runner',
              theme: this.mapId,
              x: clamp(z.x + Math.cos(a) * 44, 60, WORLD_WIDTH - 60),
              y: clamp(z.y + Math.sin(a) * 44, 60, WORLD_HEIGHT - 60),
              angle: 0,
              hp: Math.round(32 * (1 + (this.wave - 1) * 0.14)),
              maxHp: Math.round(32 * (1 + (this.wave - 1) * 0.14)),
              hurtFlash: 0,
              attacking: false,
              radius: 10,
              speed: 112,
              damage: 11,
              scoreValue: 55,
              attackCooldown: 0,
              specialCooldown: 0,
              slowTimer: 0,
              burnTimer: 0,
              burnTickTimer: 0,
              revealTimer: 0,
              mutationTimer: 0,
              vx: 0,
              vy: 0,
            });
          }
          }
        } else if (z.bossType === 'cyborg') {
          z.specialCooldown = 2.4;
          for (let k = -2; k <= 2; k++) {
            const a = z.angle + k * 0.19;
            this.bullets.push({
              id: this.nextEntityId++,
              ownerId: 'boss',
              x: z.x + Math.cos(a) * 24,
              y: z.y + Math.sin(a) * 24,
              vx: Math.cos(a) * 280,
              vy: Math.sin(a) * 280,
              color: '#f43f5e',
              damage: 18,
              piercingLeft: 0,
              knockback: 0,
              traveled: 0,
              maxRange: 380,
              hitIds: new Set<number>(),
              isAcid: false,
              isBoss: true,
              isExplosive: false,
              blastRadius: 0,
              special: 'none',
              fromPlayer: false,
            });
          }
        } else if (z.bossType === 'titan') {
          z.specialCooldown = 3.5;
          // Lunge toward target
          z.x = clamp(z.x + dx * 62, 60, WORLD_WIDTH - 60);
          z.y = clamp(z.y + dy * 62, 60, WORLD_HEIGHT - 60);
          this.pendingEvents.push({ type: 'explosion', x: z.x, y: z.y, radius: 64, color: '#f59e0b' });
        } else if (z.bossType === 'pyro_lord') {
          z.specialCooldown = 2.9;
          // Fire spread + ring of flame hazard around boss
          this.spawnHazard('fire', z.x, z.y, 48, 4.5, false, 'boss');
          for (let k = -2; k <= 2; k++) {
            const a = z.angle + k * 0.24;
            this.bullets.push({
              id: this.nextEntityId++,
              ownerId: 'boss',
              x: z.x + Math.cos(a) * 20,
              y: z.y + Math.sin(a) * 20,
              vx: Math.cos(a) * 240,
              vy: Math.sin(a) * 240,
              color: '#f97316',
              damage: 17,
              piercingLeft: 0,
              knockback: 0,
              traveled: 0,
              maxRange: 310,
              hitIds: new Set<number>(),
              isAcid: false,
              isBoss: true,
              isExplosive: false,
              blastRadius: 0,
              special: 'burn',
              fromPlayer: false,
            });
          }
        } else if (z.bossType === 'cryo_goliath') {
          z.specialCooldown = 3.4;
          // Frost nova + cryo ground hazard
          this.spawnHazard('cryo', best.x, best.y, 46, 5.0, false, 'boss');
          for (let k = 0; k < 6; k++) {
            const a = z.angle + (k * Math.PI * 2) / 6;
            this.bullets.push({
              id: this.nextEntityId++,
              ownerId: 'boss',
              x: z.x + Math.cos(a) * 22,
              y: z.y + Math.sin(a) * 22,
              vx: Math.cos(a) * 210,
              vy: Math.sin(a) * 210,
              color: '#67e8f9',
              damage: 15,
              piercingLeft: 0,
              knockback: 0,
              traveled: 0,
              maxRange: 320,
              hitIds: new Set<number>(),
              isAcid: false,
              isBoss: true,
              isExplosive: false,
              blastRadius: 0,
              special: 'frost',
              fromPlayer: false,
            });
          }
        } else if (z.bossType === 'shadow_stalker') {
          z.specialCooldown = 2.8;
          // Blink close behind/near the target with a dark burst
          const blinkAngle = Math.atan2(z.y - best.y, z.x - best.x) + (Math.random() - 0.5) * 1.4;
          z.x = clamp(best.x + Math.cos(blinkAngle) * 76, 60, WORLD_WIDTH - 60);
          z.y = clamp(best.y + Math.sin(blinkAngle) * 76, 60, WORLD_HEIGHT - 60);
          this.pendingEvents.push({ type: 'explosion', x: z.x, y: z.y, radius: 46, color: '#a855f7' });
        } else if (z.bossType === 'plague_doctor') {
          z.specialCooldown = 3.8;
          // Launch 3 toxic acid pools + summon a spitter minion
          for (let k = -1; k <= 1; k++) {
            const a = z.angle + k * 0.34;
            this.bullets.push({
              id: this.nextEntityId++,
              ownerId: 'boss',
              x: z.x + Math.cos(a) * 20,
              y: z.y + Math.sin(a) * 20,
              vx: Math.cos(a) * 205,
              vy: Math.sin(a) * 205,
              color: '#2dd4bf',
              damage: 16,
              piercingLeft: 0,
              knockback: 0,
              traveled: 0,
              maxRange: 320,
              hitIds: new Set<number>(),
              isAcid: true,
              isBoss: true,
              isExplosive: false,
              blastRadius: 0,
              special: 'acid',
              fromPlayer: false,
            });
          }
          if (this.zombies.length < 44) {
            this.zombies.push({
              id: this.nextEntityId++,
              type: 'spitter',
              theme: this.mapId,
              x: clamp(z.x + (Math.random() - 0.5) * 70, 60, WORLD_WIDTH - 60),
              y: clamp(z.y + (Math.random() - 0.5) * 70, 60, WORLD_HEIGHT - 60),
              angle: 0,
              hp: Math.round(52 * (1 + (this.wave - 1) * 0.14)),
              maxHp: Math.round(52 * (1 + (this.wave - 1) * 0.14)),
              hurtFlash: 0,
              attacking: false,
              radius: 12,
              speed: 56,
              damage: 12,
              scoreValue: 80,
              attackCooldown: 0,
              specialCooldown: 1.5,
              slowTimer: 0,
              burnTimer: 0,
              burnTickTimer: 0,
              revealTimer: 0,
              mutationTimer: 0,
              vx: 0,
              vy: 0,
            });
          }
        } else if (z.bossType === 'volt_warden') {
          z.specialCooldown = 2.6;
          // 10-way electric plasma radial burst
          const phase = (this.elapsedSeconds * 1.3) % (Math.PI * 2);
          for (let k = 0; k < 10; k++) {
            const a = phase + (k * Math.PI * 2) / 10;
            this.bullets.push({
              id: this.nextEntityId++,
              ownerId: 'boss',
              x: z.x + Math.cos(a) * 22,
              y: z.y + Math.sin(a) * 22,
              vx: Math.cos(a) * 245,
              vy: Math.sin(a) * 245,
              color: '#38bdf8',
              damage: 15,
              piercingLeft: 0,
              knockback: 0,
              traveled: 0,
              maxRange: 340,
              hitIds: new Set<number>(),
              isAcid: false,
              isBoss: true,
              isExplosive: false,
              blastRadius: 0,
              special: 'chain',
              fromPlayer: false,
            });
          }
        } else if (z.bossType === 'void_overlord') {
          z.specialCooldown = 3.0;
          // Apex boss: 12-way void spiral + summons 2 runners
          const spin = (this.elapsedSeconds * 1.8) % (Math.PI * 2);
          for (let k = 0; k < 12; k++) {
            const a = spin + (k * Math.PI * 2) / 12;
            this.bullets.push({
              id: this.nextEntityId++,
              ownerId: 'boss',
              x: z.x + Math.cos(a) * 24,
              y: z.y + Math.sin(a) * 24,
              vx: Math.cos(a) * 235,
              vy: Math.sin(a) * 235,
              color: '#e879f9',
              damage: 18,
              piercingLeft: 0,
              knockback: 0,
              traveled: 0,
              maxRange: 360,
              hitIds: new Set<number>(),
              isAcid: false,
              isBoss: true,
              isExplosive: false,
              blastRadius: 0,
              special: 'none',
              fromPlayer: false,
            });
          }
          if (this.zombies.length < 44) {
            for (let k = 0; k < 2; k++) {
              const a = Math.random() * Math.PI * 2;
              this.zombies.push({
                id: this.nextEntityId++,
                type: 'runner',
                theme: this.mapId,
                x: clamp(z.x + Math.cos(a) * 52, 60, WORLD_WIDTH - 60),
                y: clamp(z.y + Math.sin(a) * 52, 60, WORLD_HEIGHT - 60),
                angle: 0,
                hp: Math.round(38 * (1 + (this.wave - 1) * 0.14)),
                maxHp: Math.round(38 * (1 + (this.wave - 1) * 0.14)),
                hurtFlash: 0,
                attacking: false,
                radius: 10,
                speed: 118,
                damage: 12,
                scoreValue: 65,
                attackCooldown: 0,
                specialCooldown: 0,
                slowTimer: 0,
                burnTimer: 0,
                burnTickTimer: 0,
                revealTimer: 0,
                mutationTimer: 0,
                vx: 0,
                vy: 0,
              });
            }
          }
        }
      }

      // Normal spitter ranged attack
      if (z.type === 'spitter' && !z.bossType && dist < 290 && dist > 95 && z.specialCooldown <= 0) {
        z.specialCooldown = 2.6 + Math.random() * 1.1;
        this.bullets.push({
          id: this.nextEntityId++,
          ownerId: 'zombie',
          x: z.x + dx * 12,
          y: z.y + dy * 12,
          vx: dx * 205,
          vy: dy * 205,
          color: '#a3e635',
          damage: 14,
          piercingLeft: 0,
          knockback: 0,
          traveled: 0,
          maxRange: 300,
          hitIds: new Set<number>(),
          isAcid: true,
          isBoss: false,
          isExplosive: false,
          blastRadius: 0,
          special: 'none',
          fromPlayer: false,
        });
      }

      // Separation
      let sepX = 0;
      let sepY = 0;
      for (let j = 0; j < this.zombies.length; j++) {
        if (i === j) continue;
        const other = this.zombies[j];
        const minD = z.radius + other.radius + 2;
        const ddx = z.x - other.x;
        const ddy = z.y - other.y;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 < minD * minD && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const push = (minD - d) / minD;
          sepX += (ddx / d) * push * 58;
          sepY += (ddy / d) * push * 58;
        }
      }

      const slowFactor = z.slowTimer > 0 ? 0.45 : 1;
      const moveFactor = z.type === 'spitter' && !z.bossType && dist < 175 ? 0.25 : 1;
      z.vx = dx * z.speed * moveFactor * slowFactor + sepX;
      z.vy = dy * z.speed * moveFactor * slowFactor + sepY;

      z.x = clamp(z.x + z.vx * dt, 10, WORLD_WIDTH - 10);
      z.y = clamp(z.y + z.vy * dt, 10, WORLD_HEIGHT - 10);

      for (const obs of this.map.obstacles) {
        const res = resolveCircleRect(z.x, z.y, z.radius, obs);
        z.x = res.x;
        z.y = res.y;
      }

      // Collide & attack fences/turrets
      for (const d of this.defenses) {
        if (d.kind === 'mine' || d.hp <= 0) continue;
        const minDist = z.radius + d.radius;
        const d2 = distSq(z.x, z.y, d.x, d.y);
        if (d2 < minDist * minDist) {
          const distDef = Math.sqrt(d2) || 1;
          const overlap = minDist - distDef;
          z.x += ((z.x - d.x) / distDef) * overlap;
          z.y += ((z.y - d.y) / distDef) * overlap;
          if (z.attackCooldown <= 0) {
            z.attackCooldown = 0.75;
            d.hp -= z.damage;
            if (d.type === 'fence_spike') {
              z.hp -= DEFENSES.fence_spike.damage;
              z.hurtFlash = 0.8;
              if (z.hp <= 0) {
                this.handleZombieDeath(z, d.ownerId, { fromDefense: true });
                break;
              }
            }
            if (d.hp <= 0) {
              this.pendingEvents.push({ type: 'defense_break', x: d.x, y: d.y });
            }
          }
        }
      }

      // Elite mutation passive updates
      if (!z.bossType) {
        if (z.mutation === 'invisible') {
          z.cloaked = z.revealTimer <= 0 && dist > 125 && !z.attacking;
        }
        if (z.mutation === 'toxic' && z.mutationTimer <= 0 && dist < 340) {
          z.mutationTimer = 2.8 + Math.random() * 1.1;
          this.spawnHazard('acid', z.x, z.y, 22, 3.6, false, 'zombie');
        }
      }

      // Melee bite damage & mutation on-hit triggers
      if (z.hp > 0 && !best.downed && dist < z.radius + PLAYER_RADIUS + 4 && z.attackCooldown <= 0) {
        if (z.mutation === 'explosive' && !z.bossType) {
          // Explosive elite detonates on close contact!
          z.hp = 0;
          this.handleZombieDeath(z, '');
          continue;
        }
        z.attackCooldown = z.type === 'runner' ? 0.58 : z.bossType ? 1.0 : 0.78;
        this.damagePlayer(best, z.damage);
        if (z.mutation === 'invisible') {
          z.revealTimer = 1.65;
          z.cloaked = false;
        }
        if (z.mutation === 'vampiric' && z.hp < z.maxHp) {
          const heal = Math.round(z.maxHp * 0.22);
          z.hp = Math.min(z.maxHp, z.hp + heal);
          this.pendingEvents.push({
            type: 'mutation_pulse',
            x: z.x,
            y: z.y,
            radius: 28,
            color: '#ef4444',
            label: `+${heal}`,
            mutation: 'vampiric',
          });
        }
      }
    }
    this.zombies = this.zombies.filter((z) => z.hp > 0);
    this.defenses = this.defenses.filter((d) => d.hp > 0);
  }

  private damagePlayer(p: InternalPlayer, amount: number): void {
    if (!p.alive || p.downed || p.invulnTimer > 0 || p.hurtCooldown > 0) return;
    p.hp = Math.max(0, p.hp - amount);
    p.hurtFlash = 1;
    p.hurtCooldown = 0.28;
    p.lastDamageAt = Date.now();
    p.combo = Math.max(1, Math.floor(p.combo * 0.75));
    if (p.combo < STREAK_MOD_THRESHOLD) {
      p.streakMod = null;
      p.streakModTimer = 0;
    }

    this.pendingEvents.push({ type: 'player_hurt', playerId: p.id, x: p.x, y: p.y, value: amount });

    if (p.hp <= 0) {
      const otherStanding = Array.from(this.players.values()).some(
        (other) => other.id !== p.id && other.alive && !other.downed
      );
      if (otherStanding) {
        p.downed = true;
        p.bleedOutTimer = BLEED_OUT_SEC;
        p.reviveProgress = 0;
        p.reloading = false;
        p.streakMod = null;
        p.streakModTimer = 0;
        this.pendingEvents.push({ type: 'player_down', playerId: p.id, x: p.x, y: p.y, label: 'CAÍDO' });
        this.pushSystemChat(`${p.name} está caído — ¡revívelo cerca de él!`);
      } else {
        p.alive = false;
        p.downed = false;
      }
    }
  }

  private updateHazards(dt: number): void {
    for (const h of this.hazards) {
      h.ttl -= dt;
      h.tickCooldown -= dt;
      if (h.tickCooldown > 0) continue;
      h.tickCooldown = 0.35;

      if (!h.friendly) {
        for (const p of this.players.values()) {
          if (!p.alive || p.downed || p.dashing) continue;
          if (distSq(p.x, p.y, h.x, h.y) <= (h.radius + PLAYER_RADIUS * 0.4) ** 2) {
            this.damagePlayer(p, 7);
          }
        }
      } else {
        for (const z of this.zombies) {
          if (distSq(z.x, z.y, h.x, h.y) <= (h.radius + z.radius) ** 2) {
            if (h.kind === 'cryo') {
              z.slowTimer = Math.max(z.slowTimer, 2.0);
            } else {
              z.hp -= h.kind === 'fire' ? 16 : 12;
              z.hurtFlash = 0.5;
              if (z.hp <= 0) this.handleZombieDeath(z, h.ownerId, { fromDefense: h.kind === 'fire' });
            }
          }
        }
        this.zombies = this.zombies.filter((z) => z.hp > 0);
      }
    }
    this.hazards = this.hazards.filter((h) => h.ttl > 0);
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.ttl -= dt;
      if (item.ttl <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }
      let picked = false;
      for (const p of this.players.values()) {
        if (!p.alive || p.downed) continue;
        if (distSq(p.x, p.y, item.x, item.y) <= 28 * 28) {
          if (item.type === 'medkit') {
            p.hp = Math.min(p.maxHp, p.hp + 45);
            this.pendingEvents.push({ type: 'pickup', playerId: p.id, x: p.x, y: p.y, label: '+45 SALUD', color: '#4ade80' });
          } else if (item.type === 'ammo') {
            for (const wid of p.unlockedWeapons) {
              const def = WEAPONS[wid];
              if (def.maxReserve >= 0) {
                p.reserve[wid] = Math.min(this.getMaxReserve(p, wid), (p.reserve[wid] ?? 0) + Math.round(def.maxReserve * 0.5));
              }
            }
            this.pendingEvents.push({ type: 'pickup', playerId: p.id, x: p.x, y: p.y, label: '+MUNICIÓN', color: '#fbbf24' });
          } else if (item.type === 'emp') {
            this.triggerEmpAt(p.x, p.y, p.id);
          }
          picked = true;
          break;
        }
      }
      if (picked) this.pickups.splice(i, 1);
    }
  }

  private updatePets(dt: number): void {
    for (const p of this.players.values()) {
      const petId = p.appearance?.pet && p.appearance.pet in PETS ? p.appearance.pet : 'none';
      if (petId === 'none' || !p.alive) continue;

      p.petFiringTimer = Math.max(0, p.petFiringTimer - dt);
      p.petFireTimer = Math.max(0, p.petFireTimer - dt);

      // Desired orbit/follow point behind player
      let tx = p.x - Math.cos(p.aim) * 28;
      let ty = p.y - Math.sin(p.aim) * 28;

      // K-9 fetches nearby dropped pickups automatically
      if (petId === 'k9' && this.pickups.length > 0) {
        let nearIdx = -1;
        let nearD2 = 175 * 175;
        for (let i = 0; i < this.pickups.length; i++) {
          const pk = this.pickups[i];
          if (pk.type === 'weapon') continue;
          if (p.downed && pk.type === 'medkit') continue;
          const d2 = distSq(p.x, p.y, pk.x, pk.y);
          if (d2 < nearD2) {
            nearD2 = d2;
            nearIdx = i;
          }
        }
        if (nearIdx >= 0) {
          const pk = this.pickups[nearIdx];
          tx = pk.x;
          ty = pk.y;
          if (distSq(p.petX, p.petY, pk.x, pk.y) <= 18 * 18) {
            if (pk.type === 'medkit') p.hp = Math.min(p.maxHp, p.hp + 45);
            else if (pk.type === 'ammo') {
              for (const wid of p.unlockedWeapons) {
                const wdef = WEAPONS[wid];
                if (wdef.maxReserve >= 0) p.reserve[wid] = this.getMaxReserve(p, wid);
              }
            } else if (pk.type === 'emp') {
              this.triggerEmpAt(pk.x, pk.y, p.id);
            }
            this.pendingEvents.push({
              type: 'pickup',
              playerId: p.id,
              x: pk.x,
              y: pk.y,
              label: pk.type === 'medkit' ? 'K-9 BOTIQUÍN' : pk.type === 'ammo' ? 'K-9 MUNICIÓN' : 'K-9 EMP',
              color: '#fde68a',
            });
            this.pickups.splice(nearIdx, 1);
          }
        }
      }

      const speed = petId === 'k9' ? 8.5 : 6.5;
      p.petX = clamp(p.petX + (tx - p.petX) * Math.min(1, dt * speed), 16, WORLD_WIDTH - 16);
      p.petY = clamp(p.petY + (ty - p.petY) * Math.min(1, dt * speed), 16, WORLD_HEIGHT - 16);

      // Find nearest zombie in range
      const range = petId === 'k9' ? 120 : 250;
      let target: InternalZombie | null = null;
      let bestD2 = range * range;
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const d2 = distSq(p.petX, p.petY, z.x, z.y);
        if (d2 < bestD2) {
          bestD2 = d2;
          target = z;
        }
      }
      if (!target) continue;
      p.petAngle = Math.atan2(target.y - p.petY, target.x - p.petX);
      if (p.petFireTimer > 0) continue;

      if (petId === 'k9') {
        p.petFireTimer = 0.65;
        p.petFiringTimer = 0.16;
        target.hp -= 24;
        target.hurtFlash = 1;
        target.lastAttackerId = p.id;
        if (target.hp <= 0) {
          this.handleZombieDeath(target, p.id);
          this.zombies = this.zombies.filter((z) => z.hp > 0);
        }
      } else {
        const isLaser = petId === 'drone_laser';
        p.petFireTimer = isLaser ? 0.68 : 0.42;
        p.petFiringTimer = 0.14;
        this.bullets.push({
          id: this.nextEntityId++,
          ownerId: p.id,
          x: p.petX,
          y: p.petY,
          vx: Math.cos(p.petAngle) * 560,
          vy: Math.sin(p.petAngle) * 560,
          color: isLaser ? '#e879f9' : '#38bdf8',
          damage: isLaser ? 22 : 14,
          piercingLeft: isLaser ? 1 : 0,
          knockback: 6,
          traveled: 0,
          maxRange: 270,
          hitIds: new Set<number>(),
          isAcid: false,
          isBoss: false,
          isExplosive: false,
          blastRadius: 0,
          special: isLaser ? 'frost' : 'none',
          fromPlayer: true,
          fromDefense: true,
        });
      }
    }
  }

  private completeMiniMission(): void {
    if (!this.miniMission) return;
    const reward = this.miniMission.rewardPoints;
    const title = this.miniMission.title;
    this.miniMission = null;
    this.teamScore += reward;
    for (const p of this.players.values()) {
      if (p.alive) p.points += reward;
    }
    this.spawnPickupNear(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, 'medkit');
    this.spawnPickupNear(WORLD_WIDTH / 2 + 24, WORLD_HEIGHT / 2, 'ammo');
    this.pendingEvents.push({
      type: 'mission_complete',
      value: reward,
      label: `¡MISIÓN COMPLETADA! +${reward} PTS`,
      color: '#4ade80',
    });
    this.pushSystemChat(`¡Mini-misión "${title}" completada! +${reward.toLocaleString('es-ES')} pts para todos.`);
  }

  private updateMiniMission(dt: number): void {
    const m = this.miniMission;
    if (!m) return;
    m.timeLeft = Math.max(0, m.timeLeft - dt);

    if (m.type === 'protect_gen' && m.genX != null && m.genY != null && m.genHp != null) {
      let playerNear = false;
      for (const p of this.players.values()) {
        if (p.alive && !p.downed && distSq(p.x, p.y, m.genX, m.genY) <= 170 * 170) {
          playerNear = true;
          break;
        }
      }
      if (playerNear) {
        m.progress = Math.min(m.target, m.progress + dt);
      }
      for (const z of this.zombies) {
        if (distSq(z.x, z.y, m.genX, m.genY) <= (z.radius + 26) ** 2) {
          m.genHp = Math.max(0, m.genHp - 18 * dt);
        }
      }
      if (m.progress >= m.target) {
        this.completeMiniMission();
        return;
      }
      if (m.genHp <= 0) {
        this.miniMission = null;
        this.pendingEvents.push({ type: 'mission_fail', label: 'GENERADOR DESTRUIDO', color: '#ef4444' });
        this.pushSystemChat('El generador fue destruido. Misión fallida.');
        return;
      }
    }

    if (m.timeLeft <= 0) {
      this.miniMission = null;
      this.pendingEvents.push({ type: 'mission_fail', label: 'MISIÓN EXPIRADA', color: '#f97316' });
      this.pushSystemChat('Se agotó el tiempo de la mini-misión.');
    }
  }

  buildSnapshot(now = Date.now()): GameSnapshot {
    const boss = this.zombies.find((z) => z.bossType);
    let insideExtract = 0;
    if (this.phase === 'extraction') {
      const ep = this.map.extractionPos;
      for (const p of this.players.values()) {
        if (p.alive && !p.downed && distSq(p.x, p.y, ep.x, ep.y) <= EXTRACTION_RADIUS * EXTRACTION_RADIUS) {
          insideExtract++;
        }
      }
    }

    return {
      code: this.code,
      hostId: this.hostId,
      mapId: this.mapId,
      mode: this.mode,
      chapterId: this.mode === 'campaign' ? this.chapterId : undefined,
      paused: this.paused || undefined,
      hordeMutations: this.mode === 'horde' ? [...this.hordeMutations] : undefined,
      hordeMutationTier: this.mode === 'horde' ? this.hordeMutationTier : undefined,
      nightmare: this.nightmare,
      challengeMod: this.challengeMod,
      friendlyFire: this.friendlyFire,
      phase: this.phase,
      wave: this.wave,
      zombiesRemaining: this.zombies.length + this.waveSpawnQueue,
      waveTotalZombies: this.waveTotalZombies,
      bossActive: Boolean(boss),
      bossName: boss?.bossType ? BOSS_NAMES[boss.bossType] : '',
      bossHp: boss ? boss.hp : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      intermissionTimer: Math.max(0, Math.round(this.intermissionTimer * 10) / 10),
      hordeEvent: this.activeHordeEvent ? { ...this.activeHordeEvent } : null,
      miniMission: this.miniMission
        ? {
            ...this.miniMission,
            antennas: this.miniMission.antennas?.map((a) => ({ ...a })),
          }
        : null,
      extractionProgress: Math.round(this.extractionProgress * 1000) / 1000,
      extractionSecondsLeft: Math.max(
        0,
        Math.ceil((1 - this.extractionProgress) * EXTRACTION_HOLD_SECONDS)
      ),
      extractionPlayersInside: insideExtract,
      totalKills: this.totalKills,
      teamScore: this.teamScore,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      isPublic: this.isPublic,
      mysteryBox: { ...this.mysteryBox },
      pets: Array.from(this.players.values())
        .filter((p) => p.alive && p.appearance?.pet && p.appearance.pet !== 'none')
        .map((p) => ({
          ownerId: p.id,
          petId: p.appearance!.pet!,
          x: Math.round(p.petX),
          y: Math.round(p.petY),
          angle: Math.round(p.petAngle * 100) / 100,
          firing: p.petFiringTimer > 0 || undefined,
        })),
      players: Array.from(this.players.values()).map((p) => ({
        id: p.id,
        slot: p.slot,
        name: p.name,
        color: p.color,
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        vx: Math.round(p.vx),
        vy: Math.round(p.vy),
        aim: Math.round(p.aim * 100) / 100,
        hp: Math.round(p.hp),
        maxHp: p.maxHp,
        alive: p.alive,
        downed: p.downed,
        bleedOutTimer: Math.max(0, Math.round(p.bleedOutTimer * 10) / 10),
        reviveProgress: Math.round(p.reviveProgress * 100) / 100,
        weapon: p.weapon,
        loadout: [...p.loadout],
        unlockedWeapons: [...p.unlockedWeapons],
        unlockedDefenses: [...p.unlockedDefenses],
        selectedFence: p.selectedFence,
        selectedMine: p.selectedMine,
        selectedTurret: p.selectedTurret,
        upgrades: { ...p.upgrades },
        points: Math.round(p.points),
        mag: { ...p.mag },
        reserve: { ...p.reserve },
        reloading: p.reloading,
        reloadProgress: Math.round(p.reloadProgress * 100) / 100,
        dashCooldown: Math.max(0, Math.round(p.dashCooldown * 10) / 10),
        dashing: p.dashing,
        hurtFlash: Math.round(p.hurtFlash * 100) / 100,
        kills: p.kills,
        bossKills: p.bossKills,
        revives: p.revives,
        score: p.score,
        combo: p.combo,
        comboTimer: Math.round(p.comboTimer * 10) / 10,
        extracted: p.extracted,
        ready: p.ready,
        connected: p.connected,
        appearance: p.appearance ? { ...p.appearance } : undefined,
        playerClass: p.playerClass,
        abilityCooldown: Math.max(0, Math.round(p.abilityCooldown * 10) / 10),
        abilityMaxCooldown: p.abilityMaxCooldown,
        abilityActiveTimer: Math.max(0, Math.round(p.abilityActiveTimer * 10) / 10),
        perks: [...p.perks],
        selfReviveCharges: p.selfReviveCharges,
        selfReviveProgress: Math.round(p.selfReviveProgress * 100) / 100,
        streakMod: p.streakMod,
        streakModTimer: Math.max(0, Math.round(p.streakModTimer * 10) / 10),
      })),
      zombies: this.zombies.map((z) => ({
        id: z.id,
        type: z.type,
        theme: z.theme,
        bossType: z.bossType,
        x: Math.round(z.x * 10) / 10,
        y: Math.round(z.y * 10) / 10,
        angle: Math.round(z.angle * 100) / 100,
        hp: z.hp,
        maxHp: z.maxHp,
        hurtFlash: Math.round(z.hurtFlash * 100) / 100,
        attacking: z.attacking,
        slowed: z.slowTimer > 0 || undefined,
        burning: z.burnTimer > 0 || undefined,
        mutation: z.mutation,
        cloaked: z.cloaked || undefined,
      })),
      defenses: this.defenses.map((d) => ({
        id: d.id,
        ownerId: d.ownerId,
        type: d.type,
        kind: d.kind,
        x: Math.round(d.x),
        y: Math.round(d.y),
        angle: Math.round(d.angle * 100) / 100,
        hp: Math.round(d.hp),
        maxHp: d.maxHp,
        firing: d.firing,
      })),
      bullets: this.bullets.map((b) => ({
        id: b.id,
        ownerId: b.ownerId,
        x: Math.round(b.x),
        y: Math.round(b.y),
        vx: Math.round(b.vx),
        vy: Math.round(b.vy),
        color: b.color,
        isAcid: b.isAcid || undefined,
        isBoss: b.isBoss || undefined,
        isExplosive: b.isExplosive || undefined,
        isReflected: b.isReflected || undefined,
      })),
      pickups: this.pickups.map((p) => ({ ...p })),
      hazards: this.hazards.map((h) => ({
        id: h.id,
        kind: h.kind,
        x: Math.round(h.x),
        y: Math.round(h.y),
        radius: h.radius,
        ttl: Math.round(h.ttl * 10) / 10,
      })),
      events: this.pendingEvents,
      chat: this.chat.slice(-16),
      serverTime: now,
    };
  }
}

export class GameServerManager {
  private rooms = new Map<string, GameRoom>();
  private playerToRoom = new Map<string, string>();
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private lastTickAt = Date.now();
  private onBroadcast: (room: GameRoom, snapshot: GameSnapshot) => void;
  private onRoomsChanged: () => void;

  constructor(
    onBroadcast: (room: GameRoom, snapshot: GameSnapshot) => void,
    onRoomsChanged: () => void
  ) {
    this.onBroadcast = onBroadcast;
    this.onRoomsChanged = onRoomsChanged;
  }

  start(): void {
    if (this.tickInterval) return;
    this.lastTickAt = Date.now();
    this.tickInterval = setInterval(() => {
      const now = Date.now();
      const dt = (now - this.lastTickAt) / 1000;
      this.lastTickAt = now;
      for (const [code, room] of this.rooms.entries()) {
        if (room.playerCount === 0) {
          if (room.emptySince && now - room.emptySince > 30000) {
            this.rooms.delete(code);
            this.onRoomsChanged();
          }
          continue;
        }
        room.step(dt, now);
      }
    }, Math.round(1000 / TICK_RATE_HZ));
  }

  stop(): void {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  listPublicRooms(): RoomSummary[] {
    const out: RoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (
        room.isPublic &&
        room.playerCount > 0 &&
        room.phase !== 'game_over' &&
        room.phase !== 'victory'
      ) {
        out.push(room.getSummary());
      }
    }
    return out.sort((a, b) => b.playerCount - a.playerCount);
  }

  createRoom(
    playerId: string,
    name: string,
    mapId: MapId,
    mode: GameMode,
    isPublic: boolean,
    bonusPoints = 0,
    nightmare = false,
    appearance?: PlayerAppearance,
    challengeMod: ChallengeModId = 'none',
    friendlyFire = false,
    playerClass: PlayerClassId = 'asalto',
    chapterId = 1
  ): { room: GameRoom; snapshot: GameSnapshot } {
    this.leaveRoom(playerId);
    let code = generateRoomCode();
    let guard = 0;
    while (this.rooms.has(code) && guard < 20) {
      code = generateRoomCode();
      guard++;
    }
    const validMode: GameMode =
      mode === 'extraction'
        ? 'extraction'
        : mode === 'campaign'
        ? 'campaign'
        : mode === 'horde'
        ? 'horde'
        : 'survival';
    const validChapter = clamp(Math.round(Number(chapterId) || 1), 1, CAMPAIGN_CHAPTERS.length);
    const validMap: MapId =
      validMode === 'campaign'
        ? CAMPAIGN_CHAPTERS_BY_ID[validChapter]?.mapId || 'plaza'
        : MAPS[mapId]
        ? mapId
        : 'plaza';
    const room = new GameRoom(
      code,
      playerId,
      validMap,
      validMode,
      isPublic,
      this.onBroadcast,
      nightmare,
      challengeMod,
      friendlyFire,
      validChapter
    );
    room.addPlayer(playerId, name, bonusPoints, appearance, playerClass);
    this.rooms.set(code, room);
    this.playerToRoom.set(playerId, code);
    this.onRoomsChanged();
    return { room, snapshot: room.buildSnapshot() };
  }

  joinRoom(
    playerId: string,
    rawCode: string,
    name: string,
    bonusPoints = 0,
    appearance?: PlayerAppearance,
    playerClass: PlayerClassId = 'asalto'
  ): { ok: true; room: GameRoom; snapshot: GameSnapshot } | { ok: false; error: string } {
    const code = String(rawCode || '').trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `No existe ninguna sala con el código "${code}".` };
    }
    if (room.playerCount >= MAX_PLAYERS_PER_ROOM && !room.getPlayerIds().includes(playerId)) {
      return { ok: false, error: 'La sala está llena (máx. 4 jugadores).' };
    }
    this.leaveRoom(playerId);
    const added = room.addPlayer(playerId, name, bonusPoints, appearance, playerClass);
    if (!added.ok) return { ok: false, error: added.error || 'No se pudo entrar.' };
    this.playerToRoom.set(playerId, code);
    this.onRoomsChanged();
    return { ok: true, room, snapshot: room.buildSnapshot() };
  }

  leaveRoom(playerId: string): void {
    const code = this.playerToRoom.get(playerId);
    if (!code) return;
    this.playerToRoom.delete(playerId);
    const room = this.rooms.get(code);
    if (room) {
      room.removePlayer(playerId);
      if (room.playerCount === 0) this.rooms.delete(code);
      else this.onBroadcast(room, room.buildSnapshot());
      this.onRoomsChanged();
    }
  }

  getRoomForPlayer(playerId: string): GameRoom | undefined {
    const code = this.playerToRoom.get(playerId);
    return code ? this.rooms.get(code) : undefined;
  }
}
