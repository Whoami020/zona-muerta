import {
  ELITE_MUTATIONS,
  MAPS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type DefenseKind,
  type EliteMutation,
  type GameEvent,
  type GameSnapshot,
  type MapId,
  type PlayerInputState,
} from '../../shared/types.ts';
import { retroAudio } from './audio.ts';
import { WeatherSystem } from './weather.ts';
import {
  drawDefense,
  drawExtractionZone,
  drawMysteryBox,
  drawObstacle,
  drawPickup,
  drawShopTerminal,
  drawSurvivor,
  drawZombie,
  drawPerkStation,
  drawMiniMissionWorld,
  drawPet,
  getMapGroundCanvas,
} from './sprites.ts';
import { STREAK_MODS, getPerkStations } from '../../shared/features.ts';

type ParticleShape = 'square' | 'diamond' | 'shard' | 'bubble' | 'smoke' | 'cross';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  ttl: number;
  maxTtl: number;
  spark?: boolean;
  stampOnLand?: boolean;
  stampColor?: string;
  drag?: number;
  shape?: ParticleShape;
  gravity?: number;
  grow?: boolean;
  rot?: number;
  vrot?: number;
  flicker?: boolean;
  wobblePhase?: number;
  accent?: string;
}

interface FloatingText {
  x: number;
  y: number;
  vx?: number;
  vy: number;
  text: string;
  color: string;
  ttl: number;
  maxTtl: number;
  isCrit?: boolean;
  isElite?: boolean;
  subText?: string;
  scale?: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  ttl: number;
  maxTtl?: number;
  lineWidth?: number;
  diamond?: boolean;
}

interface LightBurst {
  x: number;
  y: number;
  radius: number;
  color: string;
  ttl: number;
  maxTtl: number;
}

interface LightningArc {
  points: { x: number; y: number }[];
  color: string;
  accent: string;
  ttl: number;
  maxTtl: number;
}

interface SpectralEcho {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  ttl: number;
  maxTtl: number;
  diamond?: boolean;
}

interface MuzzleFlash {
  x: number;
  y: number;
  angle: number;
  color: string;
  ttl: number;
}

interface InterpEntity {
  x: number;
  y: number;
}

const VIEW_W = 640;
const VIEW_H = 360;

export class RetroGameClient {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private buffer: HTMLCanvasElement;
  private bctx: CanvasRenderingContext2D;
  private decals: HTMLCanvasElement;
  private dctx: CanvasRenderingContext2D;

  private localPlayerId: string | null = null;
  private snapshot: GameSnapshot | null = null;
  private currentMapId: MapId | null = null;
  private lastWave = 0;

  private rafId: number | null = null;
  private lastFrameAt = performance.now();
  private camX = WORLD_WIDTH / 2 - VIEW_W / 2;
  private camY = WORLD_HEIGHT / 2 - VIEW_H / 2;
  private shakeMag = 0;
  private hurtVignette = 0;
  private critAlertTtl = 0;
  private critAlertLabel = '';
  private heartbeatTimer = 0.6;
  private heartbeatPulse = 0;
  private lastCountdownSec = -1;
  private lastLocalAmmo = -1;
  private lastLocalWeapon = '';
  private bannerText = '';
  private bannerSub = '';
  private bannerTtl = 0;
  private footstepTimer = 0;
  private roarTimer = 1.8;
  private weather: WeatherSystem;

  private particles: Particle[] = [];
  private floats: FloatingText[] = [];
  private waves: Shockwave[] = [];
  private flashes: MuzzleFlash[] = [];
  private lightBursts: LightBurst[] = [];
  private lightningArcs: LightningArc[] = [];
  private spectralEchoes: SpectralEcho[] = [];
  private playerInterp = new Map<string, InterpEntity>();
  private zombieInterp = new Map<number, InterpEntity>();
  private playerRecoil = new Map<string, number>();

  private keys = new Set<string>();
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseDown = false;
  private touchMode = true;
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualAimX = 0;
  private virtualAimY = 0;
  private virtualFiring = false;
  private virtualInteract = false;
  private lastTouchAim = 0;
  private uiBlocked = false;
  private resizeObserver: ResizeObserver | null = null;
  private inputSendTimer: number | null = null;
  private fpsFrames = 0;
  private fpsLastAt = performance.now();
  private glowCache = new Map<string, HTMLCanvasElement>();
  private vignetteCanvas: HTMLCanvasElement;

  private callbacks: {
    onInput: (input: PlayerInputState) => void;
    onReload: () => void;
    onDash: () => void;
    onSwitchSlot: (slot: number) => void;
    onUseMysteryBox: () => void;
    onUseAbility: () => void;
    onPlaceDefenseKind: (kind: DefenseKind) => void;
    onFpsUpdate?: (fps: number) => void;
    onPlayerAction?: (action: string) => void;
  };

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: {
      onInput: (input: PlayerInputState) => void;
      onReload: () => void;
      onDash: () => void;
      onSwitchSlot: (slot: number) => void;
      onUseMysteryBox: () => void;
      onUseAbility: () => void;
      onPlaceDefenseKind: (kind: DefenseKind) => void;
      onFpsUpdate?: (fps: number) => void;
      onPlayerAction?: (action: string) => void;
    }
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.buffer = document.createElement('canvas');
    this.buffer.width = VIEW_W;
    this.buffer.height = VIEW_H;
    this.bctx = this.buffer.getContext('2d')!;

    this.decals = document.createElement('canvas');
    this.decals.width = WORLD_WIDTH;
    this.decals.height = WORLD_HEIGHT;
    this.dctx = this.decals.getContext('2d')!;

    this.callbacks = callbacks;
    this.vignetteCanvas = document.createElement('canvas');
    this.vignetteCanvas.width = VIEW_W;
    this.vignetteCanvas.height = VIEW_H;
    const vctx = this.vignetteCanvas.getContext('2d')!;
    const vig = vctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.34, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(5,8,14,0.48)');
    vctx.fillStyle = vig;
    vctx.fillRect(0, 0, VIEW_W, VIEW_H);

    this.weather = new WeatherSystem(VIEW_W, VIEW_H);
    this.weather.setThunderCallback((proximity) => {
      retroAudio.playThunder(proximity);
      if (proximity > 0.58) {
        this.shakeMag = Math.max(this.shakeMag, (proximity - 0.4) * 7.5);
      }
    });
    this.bindEvents();
    this.resizeCanvas();
  }

  setInputBlocked(blocked: boolean): void {
    this.uiBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.mouseDown = false;
      this.virtualMoveX = 0;
      this.virtualMoveY = 0;
      this.virtualAimX = 0;
      this.virtualAimY = 0;
      this.virtualFiring = false;
      this.virtualInteract = false;
      this.emitInput();
    }
  }

  setTouchMode(enabled: boolean): void {
    this.touchMode = enabled;
  }

  setVirtualMove(dx: number, dy: number): void {
    this.virtualMoveX = Math.max(-1, Math.min(1, dx));
    this.virtualMoveY = Math.max(-1, Math.min(1, dy));
    if (Math.hypot(this.virtualMoveX, this.virtualMoveY) > 0.25 && Math.hypot(this.virtualAimX, this.virtualAimY) <= 0.2) {
      this.lastTouchAim = Math.atan2(this.virtualMoveY, this.virtualMoveX);
    }
  }

  setVirtualAim(dx: number, dy: number, firing: boolean): void {
    this.virtualAimX = Math.max(-1, Math.min(1, dx));
    this.virtualAimY = Math.max(-1, Math.min(1, dy));
    this.virtualFiring = firing;
    if (Math.hypot(this.virtualAimX, this.virtualAimY) > 0.2) {
      this.lastTouchAim = Math.atan2(this.virtualAimY, this.virtualAimX);
    }
  }

  setVirtualInteract(active: boolean): void {
    this.virtualInteract = active;
  }

  private computeTouchAim(px: number, py: number): number {
    const stickMag = Math.hypot(this.virtualAimX, this.virtualAimY);
    if (stickMag > 0.2) {
      const stickAngle = Math.atan2(this.virtualAimY, this.virtualAimX);
      let bestAngle = stickAngle;
      let bestDiff = 0.28; // ~16 deg gentle assist cone
      if (this.snapshot) {
        for (const z of this.snapshot.zombies) {
          const dist = Math.hypot(z.x - px, z.y - py);
          if (dist > 280) continue;
          const za = Math.atan2(z.y - py, z.x - px);
          let diff = za - stickAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) < bestDiff) {
            bestDiff = Math.abs(diff);
            bestAngle = za;
          }
        }
      }
      this.lastTouchAim = bestAngle;
      return bestAngle;
    }

    if (this.virtualFiring && this.snapshot && this.snapshot.zombies.length > 0) {
      let bestDist = 420;
      let bestAngle = this.lastTouchAim;
      let found = false;
      for (const z of this.snapshot.zombies) {
        const d = Math.hypot(z.x - px, z.y - py);
        if (d < bestDist) {
          bestDist = d;
          bestAngle = Math.atan2(z.y - py, z.x - px);
          found = true;
        }
      }
      if (found) {
        this.lastTouchAim = bestAngle;
        return bestAngle;
      }
    }

    return this.lastTouchAim;
  }

  setLocalPlayerId(id: string | null): void {
    this.localPlayerId = id;
  }

  clearDecals(): void {
    this.dctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.particles = [];
    this.floats = [];
    this.waves = [];
    this.flashes = [];
    this.lightBursts = [];
    this.lightningArcs = [];
    this.spectralEchoes = [];
    this.critAlertTtl = 0;
    this.critAlertLabel = '';
    this.heartbeatPulse = 0;
    this.heartbeatTimer = 0.6;
    this.lastCountdownSec = -1;
    this.lastLocalAmmo = -1;
    this.lastLocalWeapon = '';
    this.playerInterp.clear();
    this.zombieInterp.clear();
    this.playerRecoil.clear();
  }

  applySnapshot(snap: GameSnapshot): void {
    if (
      this.currentMapId !== snap.mapId ||
      (snap.phase === 'playing' && snap.wave === 1 && this.lastWave > 1)
    ) {
      this.clearDecals();
      this.currentMapId = snap.mapId;
    }
    if (snap.phase === 'lobby' && this.snapshot && this.snapshot.phase !== 'lobby') {
      this.clearDecals();
    }
    this.lastWave = snap.wave;
    this.snapshot = snap;

    // Dynamic chiptune synthwave track switching
    if (snap.phase === 'extraction') {
      retroAudio.setMusicMode('extraction');
    } else if (snap.bossActive) {
      retroAudio.setMusicMode('boss');
    } else if (snap.phase === 'wave_intermission' || snap.phase === 'lobby') {
      retroAudio.setMusicMode('explore');
    } else if (snap.phase === 'victory' || snap.phase === 'game_over') {
      retroAudio.stopMusic();
    } else if (snap.phase === 'playing') {
      retroAudio.setMusicMode(snap.zombies.length <= 2 ? 'explore' : 'horde');
    }

    for (const ev of snap.events) this.handleEvent(ev);
  }

  private spawnBloodBurst(
    x: number,
    y: number,
    scale = 1,
    zombieType?: string,
    bossType?: string
  ): void {
    const isAcid = zombieType === 'spitter' || bossType === 'acid_queen' || bossType === 'plague_doctor';
    const isNecro = bossType === 'necromancer' || bossType === 'shadow_stalker' || bossType === 'void_overlord';
    const isCyborg = bossType === 'cyborg' || bossType === 'volt_warden';
    const isFrost = bossType === 'cryo_goliath';
    const isFire = bossType === 'pyro_lord';

    const poolPalette = isAcid
      ? ['#365314', '#4d7c0f', '#65a30d', '#a3e635']
      : isFrost
      ? ['#164e63', '#0e7490', '#38bdf8', '#e0f2fe']
      : isFire
      ? ['#431407', '#9a3412', '#ea580c', '#fde047']
      : isNecro
      ? ['#2e1065', '#4c1d95', '#6b21a8', '#d946ef']
      : isCyborg
      ? ['#0f172a', '#1e293b', '#0284c7', '#38bdf8']
      : ['#450a0a', '#7f1d1d', '#991b1b', '#b91c1c'];

    // Persistent multi-layered pixel-art blood pool on the ground
    const blocks = Math.round(7 * scale);
    const baseR = Math.round(6 * scale);
    this.dctx.fillStyle = poolPalette[0];
    this.dctx.fillRect(Math.round(x - baseR * 0.7), Math.round(y - baseR * 0.55), Math.round(baseR * 1.4), Math.round(baseR * 1.1));
    for (let i = 0; i < blocks; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * (baseR * 1.15);
      const bx = Math.round(x + Math.cos(a) * dist);
      const by = Math.round(y + Math.sin(a) * dist);
      const bw = Math.random() < 0.45 ? 4 : 3;
      const bh = Math.random() < 0.45 ? 4 : 2;
      this.dctx.fillStyle = poolPalette[Math.floor(Math.random() * 3)];
      this.dctx.fillRect(bx - Math.floor(bw / 2), by - Math.floor(bh / 2), bw, bh);
    }

    // Small persistent satellite pixel flecks
    const flecks = Math.round(9 * scale);
    for (let i = 0; i < flecks; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = baseR * (0.9 + Math.random() * 1.9);
      const fx = Math.round(x + Math.cos(a) * dist);
      const fy = Math.round(y + Math.sin(a) * dist);
      const fs = Math.random() < 0.35 ? 3 : 2;
      this.dctx.fillStyle = poolPalette[1 + Math.floor(Math.random() * 2)];
      this.dctx.fillRect(fx, fy, fs, Math.random() < 0.3 ? 1 : fs);
    }

    // Flying pixel droplets that persist where they land on the floor decal canvas
    const dropCount = Math.min(28, Math.round(11 * scale));
    for (let i = 0; i < dropCount; i++) {
      if (this.particles.length >= 360) break;
      const a = Math.random() * Math.PI * 2;
      const sp = (42 + Math.random() * 115) * (0.85 + scale * 0.2);
      const col = poolPalette[1 + Math.floor(Math.random() * (poolPalette.length - 1))];
      const ttl = 0.24 + Math.random() * 0.26;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: Math.random() < 0.3 ? 3 : 2,
        color: col,
        ttl,
        maxTtl: ttl,
        stampOnLand: true,
        stampColor: poolPalette[Math.random() < 0.4 ? 0 : 1],
        drag: 0.87,
      });
    }
  }

  private pushParticle(p: Particle, maxCap = 240): void {
    if (this.particles.length >= maxCap) return;
    this.particles.push(p);
  }

  private getGlowSprite(color: string): HTMLCanvasElement {
    let cached = this.glowCache.get(color);
    if (!cached) {
      if (this.glowCache.size > 32) this.glowCache.clear();
      cached = document.createElement('canvas');
      cached.width = 96;
      cached.height = 96;
      const gctx = cached.getContext('2d')!;
      const g = gctx.createRadialGradient(48, 48, 4, 48, 48, 48);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      gctx.fillStyle = g;
      gctx.fillRect(0, 0, 96, 96);
      this.glowCache.set(color, cached);
    }
    return cached;
  }

  private spawnLightBurst(x: number, y: number, radius: number, color: string, ttl = 0.36): void {
    if (this.lightBursts.length >= 16) this.lightBursts.shift();
    this.lightBursts.push({ x, y, radius, color, ttl, maxTtl: ttl });
  }

  private spawnLightningArc(
    x: number,
    y: number,
    angle: number,
    length: number,
    color = '#facc15',
    accent = '#fefce8',
    ttl = 0.26
  ): void {
    if (this.lightningArcs.length >= 32) this.lightningArcs.shift();
    const segs = 5 + Math.floor(Math.random() * 3);
    const points: { x: number; y: number }[] = [{ x, y }];
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const jitter = i === segs ? 0 : (Math.random() - 0.5) * 18 * (1 - t * 0.3);
      points.push({
        x: x + Math.cos(angle) * (length * t) + perpX * jitter,
        y: y + Math.sin(angle) * (length * t) + perpY * jitter,
      });
    }
    this.lightningArcs.push({ points, color, accent, ttl, maxTtl: ttl });
  }

  private stampMutationDecal(
    x: number,
    y: number,
    mutation: EliteMutation,
    scale = 1
  ): void {
    const d = this.dctx;
    d.save();
    switch (mutation) {
      case 'explosive': {
        // Charred blast crater with radial soot rays and faint ember flecks
        const r = Math.round(16 * scale);
        d.fillStyle = 'rgba(12, 10, 9, 0.72)';
        d.fillRect(Math.round(x - r * 0.75), Math.round(y - r * 0.6), Math.round(r * 1.5), Math.round(r * 1.2));
        d.fillStyle = 'rgba(28, 25, 23, 0.65)';
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
          const len = r * (0.85 + Math.random() * 0.75);
          d.fillRect(Math.round(x + Math.cos(a) * len) - 2, Math.round(y + Math.sin(a) * len) - 2, 4, 3);
        }
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * Math.PI * 2;
          const dist = Math.random() * r * 0.9;
          d.fillStyle = i % 2 === 0 ? 'rgba(249, 115, 22, 0.55)' : 'rgba(250, 204, 21, 0.4)';
          d.fillRect(Math.round(x + Math.cos(a) * dist), Math.round(y + Math.sin(a) * dist), 2, 2);
        }
        break;
      }
      case 'reflective': {
        // Scattered shimmering mirror/crystal shards on the floor
        for (let i = 0; i < 10; i++) {
          const a = Math.random() * Math.PI * 2;
          const dist = (4 + Math.random() * 19) * scale;
          const sx = Math.round(x + Math.cos(a) * dist);
          const sy = Math.round(y + Math.sin(a) * dist);
          d.fillStyle = i % 3 === 0 ? 'rgba(224, 242, 254, 0.75)' : 'rgba(56, 189, 248, 0.58)';
          d.fillRect(sx, sy, i % 2 === 0 ? 3 : 2, i % 3 === 0 ? 2 : 3);
          d.fillStyle = 'rgba(2, 132, 199, 0.45)';
          d.fillRect(sx + 1, sy + 1, 2, 1);
        }
        break;
      }
      case 'invisible': {
        // Dark violet void-ink blotch with fading pixel flecks
        const r = Math.round(11 * scale);
        d.fillStyle = 'rgba(30, 12, 56, 0.65)';
        d.fillRect(Math.round(x - r * 0.8), Math.round(y - r * 0.6), Math.round(r * 1.6), Math.round(r * 1.2));
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * Math.PI * 2;
          const dist = r * (0.6 + Math.random() * 1.4);
          d.fillStyle = i % 2 === 0 ? 'rgba(168, 85, 247, 0.48)' : 'rgba(240, 171, 252, 0.35)';
          d.fillRect(Math.round(x + Math.cos(a) * dist), Math.round(y + Math.sin(a) * dist), 2, 2);
        }
        break;
      }
      case 'toxic': {
        // Glowing bubbling olive-lime acid puddle
        const r = Math.round(13 * scale);
        d.fillStyle = 'rgba(54, 83, 20, 0.72)';
        d.fillRect(Math.round(x - r), Math.round(y - r * 0.7), Math.round(r * 2), Math.round(r * 1.4));
        for (let i = 0; i < 9; i++) {
          const a = Math.random() * Math.PI * 2;
          const dist = Math.random() * r * 1.15;
          d.fillStyle = i % 3 === 0 ? 'rgba(190, 242, 100, 0.68)' : 'rgba(132, 204, 22, 0.58)';
          d.fillRect(Math.round(x + Math.cos(a) * dist) - 2, Math.round(y + Math.sin(a) * dist) - 2, 4, 3);
        }
        break;
      }
      case 'vampiric': {
        // Deep crimson splatter ring with bright ruby accents
        const r = Math.round(12 * scale);
        d.fillStyle = 'rgba(69, 10, 10, 0.75)';
        d.fillRect(Math.round(x - r * 0.9), Math.round(y - r * 0.7), Math.round(r * 1.8), Math.round(r * 1.4));
        for (let i = 0; i < 10; i++) {
          const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.25;
          const dist = r * (0.8 + Math.random() * 0.9);
          d.fillStyle = i % 2 === 0 ? 'rgba(220, 38, 38, 0.68)' : 'rgba(153, 27, 27, 0.72)';
          d.fillRect(Math.round(x + Math.cos(a) * dist) - 1, Math.round(y + Math.sin(a) * dist) - 1, 3, 2);
        }
        break;
      }
      case 'electric': {
        // Scorched star mark with cyan & yellow ionized flecks
        d.fillStyle = 'rgba(15, 23, 42, 0.72)';
        d.fillRect(Math.round(x - 8 * scale), Math.round(y - 6 * scale), Math.round(16 * scale), Math.round(12 * scale));
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 + Math.random() * 0.35;
          for (let s = 1; s <= 4; s++) {
            const px = Math.round(x + Math.cos(a) * s * 4.5 * scale + (Math.random() - 0.5) * 2);
            const py = Math.round(y + Math.sin(a) * s * 4.5 * scale + (Math.random() - 0.5) * 2);
            d.fillStyle = s === 4 ? 'rgba(250, 204, 21, 0.55)' : 'rgba(30, 41, 59, 0.7)';
            d.fillRect(px, py, 2, 2);
          }
        }
        break;
      }
    }
    d.restore();
  }

  private spawnMutationDeathVfx(
    x: number,
    y: number,
    mutation: EliteMutation,
    scale = 1
  ): void {
    const def = ELITE_MUTATIONS[mutation];
    this.stampMutationDecal(x, y, mutation, scale);

    switch (mutation) {
      case 'explosive': {
        // Twin blast rings + warm ground illumination + embers + rising dark smoke
        this.waves.push(
          { x, y, radius: 5, maxRadius: 46 * scale, color: '#fef08a', ttl: 0.28, maxTtl: 0.28, lineWidth: 3 },
          { x, y, radius: 8, maxRadius: 68 * scale, color: '#f97316', ttl: 0.44, maxTtl: 0.44, lineWidth: 4 }
        );
        this.spawnLightBurst(x, y, 88 * scale, 'rgba(251, 146, 60, 0.65)', 0.42);
        this.shakeMag = Math.max(this.shakeMag, 4.8);
        for (let i = 0; i < 16; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 75 + Math.random() * 145;
          const ttl = 0.32 + Math.random() * 0.28;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 12,
            size: i % 3 === 0 ? 4 : 3,
            color: i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? '#fef08a' : '#f97316',
            accent: '#ea580c',
            ttl,
            maxTtl: ttl,
            shape: i % 2 === 0 ? 'shard' : 'square',
            spark: i % 3 === 0,
            gravity: 65,
            drag: 0.89,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 14,
            stampOnLand: i < 5,
            stampColor: '#7c2d12',
          });
        }
        // Rising soot smoke puffs
        for (let i = 0; i < 9; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 14 + Math.random() * 38;
          const ttl = 0.55 + Math.random() * 0.4;
          this.pushParticle({
            x: x + Math.cos(a) * 5,
            y: y + Math.sin(a) * 4,
            vx: Math.cos(a) * sp,
            vy: -18 - Math.random() * 28,
            size: 5 + Math.random() * 3,
            color: i % 2 === 0 ? '#1c1917' : '#44403c',
            ttl,
            maxTtl: ttl,
            shape: 'smoke',
            grow: true,
            gravity: -16,
            drag: 0.93,
          });
        }
        break;
      }

      case 'reflective': {
        // Crystalline diamond shatter + icy flash + spinning mirror shards + star glints
        this.waves.push(
          { x, y, radius: 4, maxRadius: 48 * scale, color: '#e0f2fe', ttl: 0.34, maxTtl: 0.34, lineWidth: 2.5, diamond: true },
          { x, y, radius: 6, maxRadius: 34 * scale, color: '#38bdf8', ttl: 0.46, maxTtl: 0.46, lineWidth: 2 }
        );
        this.spawnLightBurst(x, y, 76 * scale, 'rgba(125, 211, 252, 0.58)', 0.34);
        this.shakeMag = Math.max(this.shakeMag, 3.2);
        for (let i = 0; i < 16; i++) {
          const a = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3;
          const sp = 68 + Math.random() * 135;
          const ttl = 0.42 + Math.random() * 0.32;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: i % 3 === 0 ? 5 : 4,
            color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#bae6fd' : '#38bdf8',
            accent: '#0284c7',
            ttl,
            maxTtl: ttl,
            shape: 'shard',
            rot: a,
            vrot: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 10),
            drag: 0.88,
            stampOnLand: i < 6,
            stampColor: '#7dd3fc',
          });
        }
        // Sparkling star glints
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 25 + Math.random() * 65;
          const ttl = 0.32 + Math.random() * 0.25;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: 4,
            color: i % 2 === 0 ? '#ffffff' : '#e0f2fe',
            ttl,
            maxTtl: ttl,
            shape: 'cross',
            flicker: true,
            drag: 0.9,
          });
        }
        break;
      }

      case 'invisible': {
        // Spectral violet afterimage pulse + flickering shadow diamonds + dark stealth smoke
        this.spectralEchoes.push({
          x,
          y,
          radius: 8,
          maxRadius: 34 * scale,
          color: '#c084fc',
          ttl: 0.52,
          maxTtl: 0.52,
          diamond: true,
        });
        this.waves.push(
          { x, y, radius: 12, maxRadius: 46 * scale, color: '#a855f7', ttl: 0.42, maxTtl: 0.42, lineWidth: 2.5, diamond: true },
          { x, y, radius: 4, maxRadius: 28 * scale, color: '#f0abfc', ttl: 0.3, maxTtl: 0.3, lineWidth: 2 }
        );
        this.spawnLightBurst(x, y, 72 * scale, 'rgba(192, 132, 252, 0.52)', 0.4);
        this.shakeMag = Math.max(this.shakeMag, 2.8);
        for (let i = 0; i < 16; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 35 + Math.random() * 92;
          const ttl = 0.42 + Math.random() * 0.38;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 14,
            size: i % 2 === 0 ? 4 : 3,
            color: i % 3 === 0 ? '#f5d0fe' : i % 2 === 0 ? '#a855f7' : '#581c87',
            ttl,
            maxTtl: ttl,
            shape: 'diamond',
            flicker: true,
            gravity: -18,
            drag: 0.91,
          });
        }
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * Math.PI * 2;
          const ttl = 0.5 + Math.random() * 0.35;
          this.pushParticle({
            x: x + Math.cos(a) * 6,
            y: y + Math.sin(a) * 6,
            vx: Math.cos(a) * 22,
            vy: -16 - Math.random() * 20,
            size: 5 + Math.random() * 2,
            color: '#2e1065',
            ttl,
            maxTtl: ttl,
            shape: 'smoke',
            grow: true,
            drag: 0.94,
          });
        }
        break;
      }

      case 'toxic': {
        // Bubbling acid cloud + glowing lime mist + rising wobbling bubbles
        this.waves.push(
          { x, y, radius: 5, maxRadius: 50 * scale, color: '#84cc16', ttl: 0.42, maxTtl: 0.42, lineWidth: 3 },
          { x, y, radius: 8, maxRadius: 34 * scale, color: '#d9f99d', ttl: 0.28, maxTtl: 0.28, lineWidth: 2 }
        );
        this.spawnLightBurst(x, y, 74 * scale, 'rgba(132, 204, 22, 0.5)', 0.42);
        this.shakeMag = Math.max(this.shakeMag, 2.8);
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 28 + Math.random() * 72;
          const ttl = 0.48 + Math.random() * 0.45;
          this.pushParticle({
            x: x + Math.cos(a) * 4,
            y: y + Math.sin(a) * 4,
            vx: Math.cos(a) * sp * 0.45,
            vy: -22 - Math.random() * 34,
            size: 3 + (i % 3),
            color: i % 3 === 0 ? '#ecfccb' : '#84cc16',
            accent: '#3f6212',
            ttl,
            maxTtl: ttl,
            shape: 'bubble',
            wobblePhase: Math.random() * Math.PI * 2,
            gravity: -14,
            drag: 0.95,
          });
        }
        for (let i = 0; i < 12; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 55 + Math.random() * 110;
          const ttl = 0.28 + Math.random() * 0.26;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: i % 2 === 0 ? 3 : 2,
            color: i % 3 === 0 ? '#bef264' : '#65a30d',
            ttl,
            maxTtl: ttl,
            stampOnLand: true,
            stampColor: '#4d7c0f',
            drag: 0.87,
          });
        }
        break;
      }

      case 'vampiric': {
        // Crimson soul burst + swirling ruby diamonds + rising blood-mist wisps
        this.spectralEchoes.push({
          x,
          y,
          radius: 6,
          maxRadius: 36 * scale,
          color: '#ef4444',
          ttl: 0.48,
          maxTtl: 0.48,
        });
        this.waves.push(
          { x, y, radius: 5, maxRadius: 48 * scale, color: '#ef4444', ttl: 0.4, maxTtl: 0.4, lineWidth: 3 },
          { x, y, radius: 10, maxRadius: 30 * scale, color: '#fecaca', ttl: 0.26, maxTtl: 0.26, lineWidth: 2 }
        );
        this.spawnLightBurst(x, y, 76 * scale, 'rgba(239, 68, 68, 0.56)', 0.4);
        this.shakeMag = Math.max(this.shakeMag, 3.2);
        for (let i = 0; i < 14; i++) {
          const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.25;
          const sp = 42 + Math.random() * 88;
          const ttl = 0.45 + Math.random() * 0.35;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 24,
            size: i % 3 === 0 ? 4 : 3,
            color: i % 3 === 0 ? '#fecaca' : i % 2 === 0 ? '#ef4444' : '#991b1b',
            ttl,
            maxTtl: ttl,
            shape: 'diamond',
            wobblePhase: Math.random() * Math.PI * 2,
            gravity: -28,
            drag: 0.92,
          });
        }
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 35 + Math.random() * 68;
          const ttl = 0.34 + Math.random() * 0.28;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: 3,
            color: i % 2 === 0 ? '#ffffff' : '#fca5a5',
            ttl,
            maxTtl: ttl,
            shape: 'cross',
            drag: 0.89,
          });
        }
        break;
      }

      case 'electric': {
        // Intense high-voltage discharge: twin shockwaves + 6 jagged lightning arcs + crackling sparks
        this.waves.push(
          { x, y, radius: 4, maxRadius: 42 * scale, color: '#ffffff', ttl: 0.22, maxTtl: 0.22, lineWidth: 2.5 },
          { x, y, radius: 8, maxRadius: 62 * scale, color: '#facc15', ttl: 0.36, maxTtl: 0.36, lineWidth: 3.5 }
        );
        this.spawnLightBurst(x, y, 92 * scale, 'rgba(250, 204, 21, 0.65)', 0.36);
        this.shakeMag = Math.max(this.shakeMag, 4.5);
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.45;
          const len = (32 + Math.random() * 26) * scale;
          this.spawnLightningArc(x, y, a, len, i % 2 === 0 ? '#facc15' : '#38bdf8', '#fefce8', 0.28 + Math.random() * 0.12);
        }
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 85 + Math.random() * 170;
          const ttl = 0.2 + Math.random() * 0.24;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: i % 3 === 0 ? 3 : 2,
            color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#fde047' : '#38bdf8',
            ttl,
            maxTtl: ttl,
            spark: true,
            flicker: true,
            drag: 0.87,
          });
        }
        break;
      }
    }

    // Center white-hot core flash star
    this.pushParticle({
      x,
      y,
      vx: 0,
      vy: 0,
      size: Math.round(9 * scale),
      color: '#ffffff',
      accent: def.color,
      ttl: 0.16,
      maxTtl: 0.16,
      shape: 'cross',
      drag: 1,
    });
  }

  private spawnWallSparks(x: number, y: number, bounceAngle: number, count = 8, markWall = true): void {
    const sparkColors = ['#ffffff', '#fef08a', '#fbbf24', '#f97316'];
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 280) break;
      const spread = (Math.random() - 0.5) * 1.45;
      const a = bounceAngle + spread;
      const sp = 75 + Math.random() * 165;
      const ttl = 0.14 + Math.random() * 0.16;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: Math.random() < 0.4 ? 2 : 1,
        color: sparkColors[Math.floor(Math.random() * sparkColors.length)],
        ttl,
        maxTtl: ttl,
        spark: true,
        drag: 0.89,
      });
    }
    if (markWall) {
      // Subtle persistent pixel chip / scorch mark on the impact edge
      this.dctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      this.dctx.fillRect(Math.round(x - 1), Math.round(y - 1), 2, 2);
      this.dctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
      this.dctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }

  private checkNearWallMuzzleSparks(mx: number, my: number, angle: number): void {
    if (!this.snapshot) return;
    const map = MAPS[this.snapshot.mapId];
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const probeSteps = [6, 14, 22, 30];
    for (const d of probeSteps) {
      const px = mx + cos * d;
      const py = my + sin * d;
      for (const obs of map.obstacles) {
        if (!obs.blocksBullets) continue;
        if (px >= obs.x - 2 && px <= obs.x + obs.w + 2 && py >= obs.y - 2 && py <= obs.y + obs.h + 2) {
          this.spawnWallSparks(px, py, angle + Math.PI, d <= 14 ? 7 : 4, false);
          return;
        }
      }
    }
    // Side graze when barrel is flush against a wall
    for (const obs of map.obstacles) {
      if (!obs.blocksBullets) continue;
      const cx = Math.max(obs.x, Math.min(mx, obs.x + obs.w));
      const cy = Math.max(obs.y, Math.min(my, obs.y + obs.h));
      const dist = Math.hypot(mx - cx, my - cy);
      if (dist <= 16) {
        this.spawnWallSparks(cx, cy, Math.atan2(my - cy, mx - cx), 5, false);
        return;
      }
    }
  }

  private handleEvent(ev: GameEvent): void {
    const isLocal = ev.playerId === this.localPlayerId;

    switch (ev.type) {
      case 'shot': {
        if (ev.x !== undefined && ev.y !== undefined && ev.angle !== undefined) {
          if (this.flashes.length < 40) {
            this.flashes.push({
              x: ev.x,
              y: ev.y,
              angle: ev.angle,
              color: ev.weapon === 'railgun' || ev.weapon === 'tesla_coil' ? '#7dd3fc' : '#fde047',
              ttl: 0.055,
            });
          }
          // Small muzzle spark flecks
          if (this.particles.length < 270) {
            for (let i = 0; i < 2; i++) {
              const a = ev.angle + (Math.random() - 0.5) * 0.6;
              const sp = 90 + Math.random() * 90;
              this.particles.push({
                x: ev.x,
                y: ev.y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                size: 1,
                color: i === 0 ? '#fef08a' : '#fb923c',
                ttl: 0.09,
                maxTtl: 0.09,
                spark: true,
                drag: 0.85,
              });
            }
          }
          // Bright sparks when firing close to a wall
          this.checkNearWallMuzzleSparks(ev.x, ev.y, ev.angle);
          if (Math.random() < 0.65) {
            const perp = ev.angle + Math.PI / 2 + (Math.random() - 0.5) * 0.7;
            this.dctx.fillStyle = '#d97706';
            this.dctx.fillRect(
              Math.round(ev.x + Math.cos(perp) * 10),
              Math.round(ev.y + Math.sin(perp) * 10),
              2,
              2
            );
          }
        }
        if (ev.weapon) retroAudio.playShot(ev.weapon, isLocal ? 1 : 0.38);
        if (ev.playerId) this.playerRecoil.set(ev.playerId, 1);
        if (isLocal) this.shakeMag = Math.max(this.shakeMag, 1.8);
        break;
      }
      case 'hit': {
        if (ev.x !== undefined && ev.y !== undefined) {
          if (ev.isWall) {
            this.spawnWallSparks(ev.x, ev.y, ev.angle ?? Math.random() * Math.PI * 2, 9, true);
          } else if (ev.isCrit) {
            // Punchy critical hit ring + golden diamond burst + animated crit popup
            this.waves.push({
              x: ev.x,
              y: ev.y,
              radius: 3,
              maxRadius: 24,
              color: '#fef08a',
              ttl: 0.22,
            });
            for (let i = 0; i < 10; i++) {
              if (this.particles.length >= 290) break;
              const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.35;
              const sp = 75 + Math.random() * 115;
              this.particles.push({
                x: ev.x,
                y: ev.y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                size: i % 3 === 0 ? 3 : 2,
                color: i % 2 === 0 ? '#ffffff' : i % 3 === 0 ? '#fb923c' : '#fde047',
                ttl: 0.3,
                maxTtl: 0.3,
                spark: true,
                drag: 0.86,
              });
            }
            if (ev.value && this.floats.length < 38) {
              this.floats.push({
                x: ev.x + (Math.random() - 0.5) * 14,
                y: ev.y - 14,
                vx: (Math.random() - 0.5) * 26,
                vy: -42,
                text: `CRÍT! ${ev.value}`,
                color: '#fde047',
                ttl: 0.85,
                maxTtl: 0.85,
                isCrit: true,
                scale: 1.45,
              });
            }
            if (isLocal) {
              this.shakeMag = Math.max(this.shakeMag, 3.0);
              retroAudio.playCritHit();
            }
          } else {
            for (let i = 0; i < 5; i++) {
              if (this.particles.length >= 280) break;
              const a = Math.random() * Math.PI * 2;
              const sp = 40 + Math.random() * 75;
              const ttl = 0.22;
              this.particles.push({
                x: ev.x,
                y: ev.y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                size: 2,
                color: i === 0 ? '#dc2626' : ev.color || '#ef4444',
                ttl,
                maxTtl: ttl,
                stampOnLand: i < 2,
                stampColor: '#7f1d1d',
                drag: 0.88,
              });
            }
          }
        }
        break;
      }
      case 'explosion':
      case 'mine_trigger': {
        if (ev.x !== undefined && ev.y !== undefined) {
          const r = ev.radius || 75;
          this.waves.push({
            x: ev.x,
            y: ev.y,
            radius: 10,
            maxRadius: r,
            color: ev.color || '#f97316',
            ttl: 0.42,
          });
          for (let i = 0; i < 18; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 50 + Math.random() * 140;
            this.particles.push({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              size: Math.random() < 0.5 ? 4 : 2,
              color: i % 2 === 0 ? '#fef08a' : ev.color || '#f97316',
              ttl: 0.4,
              maxTtl: 0.4,
            });
          }
          this.dctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
          this.dctx.beginPath();
          this.dctx.arc(ev.x, ev.y, r * 0.4, 0, Math.PI * 2);
          this.dctx.fill();
          this.shakeMag = Math.max(this.shakeMag, 7.5);
          const localP = this.snapshot?.players.find((p) => p.id === this.localPlayerId);
          let expVol = 1;
          if (localP) {
            const dist = Math.hypot(ev.x - localP.x, ev.y - localP.y);
            expVol = Math.max(0.28, Math.min(1, 1 - dist / 620));
          }
          const intensity = Math.min(1.45, Math.max(0.85, r / 75));
          retroAudio.playExplosion(expVol, intensity);
        }
        break;
      }
      case 'zombie_die': {
        if (ev.x !== undefined && ev.y !== undefined) {
          const zScale = ev.zombieType === 'brute' ? 1.55 : ev.zombieType === 'runner' ? 0.9 : 1.08;
          this.spawnBloodBurst(ev.x, ev.y, zScale, ev.zombieType);
          if (ev.mutation) {
            const def = ELITE_MUTATIONS[ev.mutation];
            this.spawnMutationDeathVfx(ev.x, ev.y, ev.mutation, zScale);
            if (this.floats.length < 44) {
              this.floats.push({
                x: ev.x,
                y: ev.y - 16,
                vx: (Math.random() - 0.5) * 18,
                vy: -38,
                text: ev.value ? `+${ev.value}` : def.shortLabel,
                subText: def.shortLabel,
                color: def.accent,
                ttl: 0.95,
                maxTtl: 0.95,
                isElite: true,
              });
            }
            retroAudio.playMutationDie(ev.mutation);
          } else if (ev.value) {
            this.floats.push({
              x: ev.x,
              y: ev.y - 10,
              vy: -26,
              text: `+${ev.value}`,
              color: '#fde68a',
              ttl: 0.65,
              maxTtl: 0.65,
            });
          }
          retroAudio.playZombieDie(ev.zombieType || 'walker');
        }
        break;
      }
      case 'boss_spawn': {
        this.bannerText = ev.label || '¡JEFE!';
        this.bannerSub = 'JEFE DE OLEADA — ELIMÍNALO';
        this.bannerTtl = 3.2;
        this.shakeMag = Math.max(this.shakeMag, 8);
        retroAudio.playBossSpawn();
        break;
      }
      case 'boss_die': {
        this.bannerText = ev.label || 'JEFE ELIMINADO';
        this.bannerSub = 'RECOMPENSA OTORGADA AL ESCUADRÓN';
        this.bannerTtl = 2.6;
        if (ev.x !== undefined && ev.y !== undefined) {
          this.spawnBloodBurst(ev.x, ev.y, 2.35, undefined, ev.bossType);
          this.waves.push({
            x: ev.x,
            y: ev.y,
            radius: 18,
            maxRadius: 150,
            color: '#fbbf24',
            ttl: 0.6,
          });
        }
        retroAudio.playExplosion(1, 1.4);
        retroAudio.playZombieRoar('boss', 0.95);
        retroAudio.playBossKillFanfare();
        break;
      }
      case 'box_spin': {
        retroAudio.playBoxSpin();
        break;
      }
      case 'box_win': {
        retroAudio.playBoxWin();
        if (ev.x !== undefined && ev.y !== undefined && ev.label) {
          this.floats.push({
            x: ev.x,
            y: ev.y - 26,
            vy: -22,
            text: ev.label,
            color: ev.color || '#fde047',
            ttl: 2.0,
            maxTtl: 2.0,
          });
        }
        break;
      }
      case 'defense_place': {
        retroAudio.playDefensePlace();
        if (ev.x !== undefined && ev.y !== undefined && ev.label) {
          this.floats.push({
            x: ev.x,
            y: ev.y - 16,
            vy: -20,
            text: ev.label,
            color: ev.color || '#38bdf8',
            ttl: 1.0,
            maxTtl: 1.0,
          });
        }
        break;
      }
      case 'player_hurt': {
        if (isLocal) {
          const dmg = ev.value ?? 10;
          const local = this.snapshot?.players.find((p) => p.id === this.localPlayerId);
          const hpRatio = local ? local.hp / Math.max(1, local.maxHp) : 1;
          const isCritical = dmg >= 20 || (hpRatio <= 0.35 && dmg >= 8);

          this.shakeMag = Math.max(this.shakeMag, isCritical ? 8.5 : 5.2);
          this.hurtVignette = Math.max(this.hurtVignette, isCritical ? 1.0 : 0.68);
          retroAudio.playPlayerHurt(dmg, hpRatio);

          if (isCritical) {
            this.critAlertTtl = 1.5;
            this.critAlertLabel = hpRatio <= 0.22 ? '¡SALUD CRÍTICA!' : '¡DAÑO CRÍTICO!';
            retroAudio.playCriticalDamageAlert(hpRatio <= 0.25 ? 1.2 : 1.0);
          }

          if (ev.x !== undefined && ev.y !== undefined && ev.value && this.floats.length < 44) {
            this.floats.push({
              x: ev.x + (Math.random() - 0.5) * 10,
              y: ev.y - 18,
              vy: isCritical ? -40 : -28,
              text: isCritical ? `-${dmg}!` : `-${dmg}`,
              subText: isCritical ? 'ALERTA' : undefined,
              color: isCritical ? '#fecaca' : '#f87171',
              ttl: isCritical ? 0.92 : 0.62,
              maxTtl: isCritical ? 0.92 : 0.62,
              isElite: isCritical,
            });
          }
        }
        break;
      }
      case 'player_down': {
        if (ev.x !== undefined && ev.y !== undefined) {
          this.floats.push({ x: ev.x, y: ev.y - 18, vy: -20, text: '¡CAÍDO!', color: '#f87171', ttl: 1.5, maxTtl: 1.5 });
        }
        if (isLocal) {
          this.critAlertTtl = 2.2;
          this.critAlertLabel = '¡AGENTE CAÍDO!';
        }
        retroAudio.playPlayerDown(isLocal);
        break;
      }
      case 'player_revived': {
        if (ev.x !== undefined && ev.y !== undefined) {
          this.waves.push({ x: ev.x, y: ev.y, radius: 10, maxRadius: 54, color: '#4ade80', ttl: 0.45 });
        }
        retroAudio.playRevive();
        break;
      }
      case 'pickup': {
        if (ev.x !== undefined && ev.y !== undefined && ev.label) {
          this.floats.push({ x: ev.x, y: ev.y - 14, vy: -26, text: ev.label, color: ev.color || '#fde047', ttl: 1.2, maxTtl: 1.2 });
        }
        if (isLocal) {
          const txt = (ev.label || '').toLowerCase();
          const kind =
            txt.includes('salud') || txt.includes('botiqu') || txt.includes('hp') || txt.includes('+') && ev.color === '#4ade80'
              ? 'medkit'
              : txt.includes('emp') || txt.includes('pem')
              ? 'emp'
              : txt.includes('mun') || txt.includes('bala')
              ? 'ammo'
              : undefined;
          retroAudio.playPickupKind(kind);
        }
        break;
      }
      case 'reload': {
        if (isLocal) retroAudio.playReload();
        break;
      }
      case 'dash': {
        if (isLocal) retroAudio.playDash();
        break;
      }
      case 'emp': {
        if (ev.x !== undefined && ev.y !== undefined) {
          this.waves.push({ x: ev.x, y: ev.y, radius: 16, maxRadius: 220, color: '#38bdf8', ttl: 0.55 });
          this.shakeMag = Math.max(this.shakeMag, 8);
          retroAudio.playEmp();
        }
        break;
      }
      case 'ricochet': {
        if (ev.x !== undefined && ev.y !== undefined) {
          this.waves.push({
            x: ev.x,
            y: ev.y,
            radius: 4,
            maxRadius: 22,
            color: ev.color || '#38bdf8',
            ttl: 0.2,
          });
          for (let i = 0; i < 8; i++) {
            if (this.particles.length >= 290) break;
            const a = (ev.angle ?? 0) + (Math.random() - 0.5) * 1.4;
            const sp = 70 + Math.random() * 110;
            this.particles.push({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              size: 2,
              color: i % 2 === 0 ? '#e0f2fe' : '#38bdf8',
              ttl: 0.24,
              maxTtl: 0.24,
              spark: true,
              drag: 0.88,
            });
          }
          if (ev.label && this.floats.length < 38) {
            this.floats.push({
              x: ev.x,
              y: ev.y - 16,
              vy: -30,
              text: ev.label,
              color: '#7dd3fc',
              ttl: 0.58,
              maxTtl: 0.58,
            });
          }
          retroAudio.playRicochet();
        }
        break;
      }
      case 'mutation_pulse': {
        if (ev.x !== undefined && ev.y !== undefined) {
          const col = ev.color || '#facc15';
          const r = ev.radius || 52;
          this.waves.push({
            x: ev.x,
            y: ev.y,
            radius: 6,
            maxRadius: r,
            color: col,
            ttl: 0.34,
            maxTtl: 0.34,
            lineWidth: 2.5,
          });
          this.spawnLightBurst(ev.x, ev.y, r * 1.15, `${col}80`, 0.3);
          if (ev.mutation === 'electric') {
            for (let i = 0; i < 4; i++) {
              const a = (Math.PI * 2 * i) / 4 + Math.random() * 0.6;
              this.spawnLightningArc(ev.x, ev.y, a, r * 0.9, '#facc15', '#fefce8', 0.24);
            }
          }
          for (let i = 0; i < 12; i++) {
            const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.25;
            const sp = 55 + Math.random() * 95;
            this.pushParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              size: i % 3 === 0 ? 3 : 2,
              color: i % 2 === 0 ? '#ffffff' : col,
              ttl: 0.32,
              maxTtl: 0.32,
              spark: ev.mutation === 'electric',
              flicker: ev.mutation === 'electric',
              shape: ev.mutation === 'toxic' ? 'bubble' : ev.mutation === 'vampiric' ? 'diamond' : 'square',
              drag: 0.88,
            });
          }
          if (ev.label && this.floats.length < 40) {
            this.floats.push({
              x: ev.x,
              y: ev.y - 18,
              vy: -28,
              text: ev.label,
              color: col,
              ttl: 0.72,
              maxTtl: 0.72,
            });
          }
          if (ev.mutation === 'electric') {
            retroAudio.playElectricPulse();
            this.shakeMag = Math.max(this.shakeMag, 3.5);
          }
        }
        break;
      }
      case 'horde_mutation': {
        this.bannerText = ev.label || '¡MUTACIÓN GLOBAL!';
        this.bannerSub = `OLEADA ${ev.value ?? ''} — LOS ZOMBIES HAN EVOLUCIONADO`;
        this.bannerTtl = 3.6;
        this.shakeMag = Math.max(this.shakeMag, 7.5);
        this.waves.push({
          x: WORLD_WIDTH / 2,
          y: WORLD_HEIGHT / 2,
          radius: 40,
          maxRadius: 420,
          color: ev.color || '#f43f5e',
          ttl: 0.75,
        });
        retroAudio.playElectricPulse();
        retroAudio.playMutationAlarm();
        break;
      }
      case 'streak_mod': {
        const col = ev.color || '#f97316';
        if (ev.x !== undefined && ev.y !== undefined) {
          this.waves.push({ x: ev.x, y: ev.y, radius: 10, maxRadius: 110, color: col, ttl: 0.6 });
          for (let i = 0; i < 18; i++) {
            const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
            const spd = 65 + Math.random() * 120;
            this.particles.push({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              size: 2.5 + Math.random() * 2,
              color: i % 3 === 0 ? '#ffffff' : col,
              ttl: 0.45 + Math.random() * 0.25,
              maxTtl: 0.7,
              spark: true,
              drag: 0.92,
            });
          }
          if (ev.label) {
            this.floats.push({
              x: ev.x,
              y: ev.y - 26,
              vy: -24,
              text: ev.label,
              color: col,
              ttl: 2.1,
              maxTtl: 2.1,
            });
          }
        }
        if (isLocal) {
          this.shakeMag = Math.max(this.shakeMag, 6.5);
          this.bannerText = ev.label || '¡MODIFICADOR DE RACHA!';
          this.bannerSub = `RACHA x${ev.value ?? 50} · POTENCIADOR TEMPORAL`;
          this.bannerTtl = 2.4;
          retroAudio.playStreakModActivate();
        }
        break;
      }
      case 'wave_start': {
        this.bannerText = ev.label || `OLEADA ${ev.value}`;
        this.bannerSub = 'PREPÁRATE — JEFE AL FINAL';
        this.bannerTtl = 2.5;
        retroAudio.playWaveStart();
        break;
      }
      case 'wave_clear': {
        this.bannerText = ev.label || 'OLEADA COMPLETADA';
        this.bannerSub = 'TOCA TIENDA ARRIBA PARA MEJORAR';
        this.bannerTtl = 3.0;
        retroAudio.playWaveClear();
        break;
      }
      case 'horde_event': {
        this.bannerText = ev.label || 'HORDA ESPECIAL';
        this.bannerSub = `OLEADA ${ev.value ?? ''} — BONIFICACIÓN ESPECIAL DE PUNTOS`;
        this.bannerTtl = 3.8;
        this.shakeMag = Math.max(this.shakeMag, 7);
        retroAudio.playMutationAlarm();
        break;
      }
      case 'map_change': {
        this.bannerText = ev.label || 'CAMBIO DE ESCENARIO';
        this.bannerSub = `OLEADA ${ev.value ?? ''} — TU EQUIPO Y PUNTOS SE CONSERVAN`;
        this.bannerTtl = 4.2;
        this.shakeMag = Math.max(this.shakeMag, 6);
        retroAudio.playExtractionAlert();
        break;
      }
      case 'extraction_open': {
        this.bannerText = '¡ZONA DE EXTRACCIÓN!';
        this.bannerSub = 'VE AL HELIPUERTO (H) Y RESISTE';
        this.bannerTtl = 3.8;
        retroAudio.playExtractionAlert();
        break;
      }
      case 'victory': {
        retroAudio.playVictory();
        break;
      }
      case 'game_over': {
        retroAudio.playGameOver();
        break;
      }
    }
  }

  start(): void {
    if (this.rafId !== null) return;
    this.lastFrameAt = performance.now();
    this.fpsLastAt = this.lastFrameAt;
    this.fpsFrames = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastFrameAt) / 1000);
      this.lastFrameAt = now;
      this.fpsFrames++;
      const elapsed = now - this.fpsLastAt;
      if (elapsed >= 400) {
        const fps = Math.max(1, Math.min(240, Math.round((this.fpsFrames * 1000) / elapsed)));
        this.callbacks.onFpsUpdate?.(fps);
        this.fpsFrames = 0;
        this.fpsLastAt = now;
      }
      this.render(dt, now / 1000);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
    this.inputSendTimer = window.setInterval(() => this.emitInput(), 33);
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.inputSendTimer !== null) {
      clearInterval(this.inputSendTimer);
      this.inputSendTimer = null;
    }
    this.unbindEvents();
  }

  private resizeCanvas = (): void => {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.canvas.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
    this.canvas.height = Math.max(240, Math.floor(rect?.height || window.innerHeight));
    this.ctx.imageSmoothingEnabled = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.uiBlocked) return;
    const code = e.code;
    if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space') {
      e.preventDefault();
    }
    this.keys.add(code);
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      this.callbacks.onPlayerAction?.('move');
    }
    if (code === 'KeyR') {
      this.callbacks.onPlayerAction?.('reload');
      this.callbacks.onReload();
    } else if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
      this.callbacks.onPlayerAction?.('dash');
      this.callbacks.onDash();
    } else if (code === 'Digit1') this.callbacks.onSwitchSlot(1);
    else if (code === 'Digit2') this.callbacks.onSwitchSlot(2);
    else if (code === 'Digit3') this.callbacks.onSwitchSlot(3);
    else if (code === 'Digit4') this.callbacks.onSwitchSlot(4);
    else if (code === 'KeyE') {
      this.callbacks.onPlayerAction?.('interact');
      this.callbacks.onUseMysteryBox();
    } else if (code === 'KeyQ') {
      this.callbacks.onPlayerAction?.('ability');
      this.callbacks.onUseAbility();
    } else if (code === 'KeyF') {
      this.callbacks.onPlayerAction?.('fence');
      this.callbacks.onPlaceDefenseKind('fence');
    } else if (code === 'KeyG') {
      this.callbacks.onPlayerAction?.('mine');
      this.callbacks.onPlaceDefenseKind('mine');
    } else if (code === 'KeyT') {
      this.callbacks.onPlayerAction?.('turret');
      this.callbacks.onPlaceDefenseKind('turret');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (e.button === 0 && !this.uiBlocked) {
      retroAudio.unlock();
      this.mouseDown = true;
      this.callbacks.onPlayerAction?.('shoot');
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDown = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.uiBlocked || !this.snapshot || !this.localPlayerId) return;
    const local = this.snapshot.players.find((p) => p.id === this.localPlayerId);
    if (!local) return;
    const curSlot = Math.max(0, local.loadout.indexOf(local.weapon));
    for (let step = 1; step <= 4; step++) {
      const idx = (curSlot + (e.deltaY > 0 ? step : -step) + 4) % 4;
      const wid = local.loadout[idx];
      if (wid && local.unlockedWeapons.includes(wid)) {
        this.callbacks.onSwitchSlot(idx + 1);
        break;
      }
    }
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.mouseDown = false;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(this.resizeCanvas);
      this.resizeObserver.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', this.resizeCanvas);
    }
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    } else {
      window.removeEventListener('resize', this.resizeCanvas);
    }
  }

  private getViewportRect(): { drawX: number; drawY: number; drawW: number; drawH: number } {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const targetRatio = VIEW_W / VIEW_H;
    const canvasRatio = cw / ch;
    if (canvasRatio > targetRatio) {
      const drawH = ch;
      const drawW = ch * targetRatio;
      return { drawX: (cw - drawW) / 2, drawY: 0, drawW, drawH };
    } else {
      const drawW = cw;
      const drawH = cw / targetRatio;
      return { drawX: 0, drawY: (ch - drawH) / 2, drawW, drawH };
    }
  }

  private screenToWorld(sx: number, sy: number): { wx: number; wy: number } {
    const vp = this.getViewportRect();
    return {
      wx: this.camX + ((sx - vp.drawX) / vp.drawW) * VIEW_W,
      wy: this.camY + ((sy - vp.drawY) / vp.drawH) * VIEW_H,
    };
  }

  private emitInput(): void {
    if (!this.snapshot || !this.localPlayerId) return;
    const local = this.snapshot.players.find((p) => p.id === this.localPlayerId);
    let aim = 0;
    if (local) {
      if (this.touchMode) {
        aim = this.computeTouchAim(local.x, local.y);
      } else {
        const { wx, wy } = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
        aim = Math.atan2(wy - local.y, wx - local.x);
      }
    }
    this.callbacks.onInput({
      up: !this.uiBlocked && (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualMoveY < -0.25),
      down: !this.uiBlocked && (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualMoveY > 0.25),
      left: !this.uiBlocked && (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualMoveX < -0.25),
      right: !this.uiBlocked && (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualMoveX > 0.25),
      firing: !this.uiBlocked && (this.mouseDown || this.virtualFiring),
      aim,
      interact: !this.uiBlocked && (this.keys.has('KeyE') || this.virtualInteract),
    });
  }

  private render(dt: number, timeSec: number): void {
    const bctx = this.bctx;
    bctx.imageSmoothingEnabled = false;
    bctx.fillStyle = '#0c1017';
    bctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const snap = this.snapshot;
    if (!snap) return;

    const map = MAPS[snap.mapId];
    const local = snap.players.find((p) => p.id === this.localPlayerId);

    let targetX = WORLD_WIDTH / 2;
    let targetY = WORLD_HEIGHT / 2;
    if (local) {
      const lp = this.playerInterp.get(local.id) || local;
      if (this.touchMode) {
        const aimAngle = this.computeTouchAim(lp.x, lp.y);
        targetX = lp.x + Math.cos(aimAngle) * 20;
        targetY = lp.y + Math.sin(aimAngle) * 14;
      } else {
        const { wx, wy } = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
        const lookX = Math.max(-50, Math.min(50, (wx - lp.x) * 0.13));
        const lookY = Math.max(-34, Math.min(34, (wy - lp.y) * 0.13));
        targetX = lp.x + lookX;
        targetY = lp.y + lookY;
      }
    }

    this.camX += (Math.max(0, Math.min(WORLD_WIDTH - VIEW_W, targetX - VIEW_W / 2)) - this.camX) * Math.min(1, dt * 8.5);
    this.camY += (Math.max(0, Math.min(WORLD_HEIGHT - VIEW_H, targetY - VIEW_H / 2)) - this.camY) * Math.min(1, dt * 8.5);

    this.shakeMag = Math.max(0, this.shakeMag - dt * 18);
    this.hurtVignette = Math.max(0, this.hurtVignette - dt * 2.2);
    this.critAlertTtl = Math.max(0, this.critAlertTtl - dt);
    this.heartbeatPulse = Math.max(0, this.heartbeatPulse - dt * 2.8);
    if (this.bannerTtl > 0) this.bannerTtl = Math.max(0, this.bannerTtl - dt);

    // Dynamic critical HP heartbeat pulse + low-ammo mechanical click
    if (
      local &&
      (snap.phase === 'playing' || snap.phase === 'wave_intermission' || snap.phase === 'extraction')
    ) {
      const hpRatio = local.hp / Math.max(1, local.maxHp);
      if (local.alive && !local.downed && hpRatio > 0 && hpRatio <= 0.35) {
        this.heartbeatTimer -= dt;
        if (this.heartbeatTimer <= 0) {
          const urgency = 1 - hpRatio / 0.35;
          retroAudio.playHeartbeat(urgency);
          this.heartbeatPulse = Math.min(1, 0.55 + urgency * 0.45);
          this.heartbeatTimer = Math.max(0.46, 0.46 + hpRatio * 1.65);
        }
      } else {
        this.heartbeatTimer = 0.45;
      }

      const curAmmo = local.mag[local.weapon] ?? 0;
      if (
        this.lastLocalWeapon === local.weapon &&
        this.lastLocalAmmo > 0 &&
        curAmmo === 0 &&
        !local.reloading
      ) {
        retroAudio.playLowAmmoClick();
      }
      this.lastLocalAmmo = curAmmo;
      this.lastLocalWeapon = local.weapon;
    }

    // Tactical sonar countdown tick during final 3 seconds before next wave
    if (snap.phase === 'wave_intermission') {
      const sec = Math.ceil(snap.intermissionTimer);
      if (sec >= 1 && sec <= 3 && sec !== this.lastCountdownSec) {
        this.lastCountdownSec = sec;
        retroAudio.playCountdownTick(sec === 1);
      }
    } else {
      this.lastCountdownSec = -1;
    }

    // Surface-aware footsteps for local survivor
    if (
      local &&
      local.alive &&
      !local.downed &&
      !local.dashing &&
      (snap.phase === 'playing' || snap.phase === 'wave_intermission' || snap.phase === 'extraction')
    ) {
      const speed = Math.hypot(local.vx, local.vy);
      if (speed > 26) {
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          const speedRatio = Math.min(1.25, speed / 155);
          retroAudio.playFootstep(snap.mapId, Math.min(1, speedRatio));
          this.footstepTimer = Math.max(0.21, 0.34 / Math.max(0.65, speedRatio));
        }
      } else {
        this.footstepTimer = 0.08;
      }
    }

    // Proximity zombie ambient roars
    if (local && (snap.phase === 'playing' || snap.phase === 'extraction') && snap.zombies.length > 0) {
      this.roarTimer -= dt;
      if (this.roarTimer <= 0) {
        let closest = snap.zombies[0];
        let bestDist = Infinity;
        for (const z of snap.zombies) {
          const d = Math.hypot(z.x - local.x, z.y - local.y);
          if (d < bestDist) {
            bestDist = d;
            closest = z;
          }
        }
        if (bestDist < 420) {
          const vol = Math.max(0.18, Math.min(0.85, 1 - bestDist / 440));
          retroAudio.playZombieRoar(closest.bossType ? 'boss' : closest.type, vol);
        }
        this.roarTimer = 2.0 + Math.random() * 2.6;
      }
    }

    const shakeX = (Math.random() - 0.5) * this.shakeMag * 2;
    const shakeY = (Math.random() - 0.5) * this.shakeMag * 2;

    const viewOx = Math.round(this.camX + shakeX);
    const viewOy = Math.round(this.camY + shakeY);
    const vMinX = viewOx - 72;
    const vMaxX = viewOx + VIEW_W + 72;
    const vMinY = viewOy - 72;
    const vMaxY = viewOy + VIEW_H + 72;

    bctx.save();
    bctx.translate(-viewOx, -viewOy);

    // 1. Floor (cropped strictly to viewport)
    const sx = Math.max(0, viewOx);
    const sy = Math.max(0, viewOy);
    const sw = Math.min(WORLD_WIDTH - sx, VIEW_W + Math.min(0, viewOx) + 2);
    const sh = Math.min(WORLD_HEIGHT - sy, VIEW_H + Math.min(0, viewOy) + 2);
    if (sw > 0 && sh > 0) {
      bctx.drawImage(getMapGroundCanvas(snap.mapId), sx, sy, sw, sh, sx, sy, sw, sh);
      // 2. Decals (cropped strictly to viewport)
      bctx.drawImage(this.decals, sx, sy, sw, sh, sx, sy, sw, sh);
    }

    // 3. Extraction helipad (always visible in extraction mode, pulsing when active)
    if (snap.mode === 'extraction') {
      drawExtractionZone(
        bctx,
        map.extractionPos.x,
        map.extractionPos.y,
        snap.phase === 'extraction',
        snap.extractionProgress,
        timeSec
      );
    }

    // 4. Hazards (acid / fire / cryo — viewport culled)
    for (const h of snap.hazards) {
      if (h.x + h.radius < vMinX || h.x - h.radius > vMaxX || h.y + h.radius < vMinY || h.y - h.radius > vMaxY) {
        continue;
      }
      const alpha = Math.min(0.65, h.ttl * 0.25);
      bctx.fillStyle =
        h.kind === 'fire'
          ? `rgba(249, 115, 22, ${alpha})`
          : h.kind === 'cryo'
          ? `rgba(103, 232, 249, ${alpha * 0.85})`
          : `rgba(132, 204, 22, ${alpha})`;
      bctx.beginPath();
      bctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
      bctx.fill();
      if (h.kind === 'fire') {
        bctx.fillStyle = `rgba(254, 240, 138, ${alpha * 0.6})`;
        bctx.beginPath();
        bctx.arc(h.x + Math.sin(timeSec * 14 + h.id) * 6, h.y, h.radius * 0.45, 0, Math.PI * 2);
        bctx.fill();
      }
    }

    // 5. Mystery box & Shop terminal
    const nearBox = Boolean(local && Math.hypot(local.x - map.mysteryBoxPos.x, local.y - map.mysteryBoxPos.y) < 76);
    const nearShop = Boolean(local && Math.hypot(local.x - map.shopPos.x, local.y - map.shopPos.y) < 76);
    if (map.mysteryBoxPos.x >= vMinX && map.mysteryBoxPos.x <= vMaxX && map.mysteryBoxPos.y >= vMinY && map.mysteryBoxPos.y <= vMaxY) {
      drawMysteryBox(
        bctx,
        map.mysteryBoxPos.x,
        map.mysteryBoxPos.y,
        snap.mysteryBox.rolling,
        snap.mysteryBox.displayWeapon,
        nearBox,
        timeSec
      );
    }
    if (map.shopPos.x >= vMinX && map.shopPos.x <= vMaxX && map.shopPos.y >= vMinY && map.shopPos.y <= vMaxY) {
      drawShopTerminal(bctx, map.shopPos.x, map.shopPos.y, nearShop, timeSec);
    }

    // 5b. Perk vending machines
    const perkStations = getPerkStations(snap.mapId);
    for (const st of perkStations) {
      if (st.x < vMinX || st.x > vMaxX || st.y < vMinY || st.y > vMaxY) continue;
      const owned =
        st.perkId === 'self_revive'
          ? Boolean(local && local.selfReviveCharges > 0)
          : Boolean(local && local.perks?.includes(st.perkId));
      const near = Boolean(local && Math.hypot(local.x - st.x, local.y - st.y) < 52);
      drawPerkStation(bctx, st.x, st.y, st.perkId, owned, near, timeSec);
    }

    // 5c. Active Mini-Mission world objects
    if (snap.miniMission) {
      drawMiniMissionWorld(bctx, snap.miniMission, local?.x ?? null, local?.y ?? null, timeSec);
    }

    // 6. Pickups (culled)
    for (const item of snap.pickups) {
      if (item.x < vMinX || item.x > vMaxX || item.y < vMinY || item.y > vMaxY) continue;
      drawPickup(bctx, item.x, item.y, item.type, item.ttl, timeSec);
    }

    // 7. Deployed Defenses & Pets/Drones (culled)
    for (const d of snap.defenses) {
      if (d.x < vMinX || d.x > vMaxX || d.y < vMinY || d.y > vMaxY) continue;
      drawDefense(bctx, d.x, d.y, d.angle, d.type, d.hp, d.maxHp, Boolean(d.firing), timeSec);
    }
    if (snap.pets) {
      for (const pet of snap.pets) {
        if (pet.x < vMinX || pet.x > vMaxX || pet.y < vMinY || pet.y > vMaxY) continue;
        drawPet(bctx, pet.x, pet.y, pet.angle, pet.petId, Boolean(pet.firing), timeSec);
      }
    }

    // 8. Obstacles (culled)
    for (const obs of map.obstacles) {
      if (obs.x + obs.w < vMinX || obs.x > vMaxX || obs.y + obs.h < vMinY || obs.y > vMaxY) continue;
      drawObstacle(bctx, obs, timeSec);
    }

    // 9. Zombies & Bosses (culled)
    const activeZ = new Set<number>();
    for (const z of snap.zombies) {
      activeZ.add(z.id);
      let ie = this.zombieInterp.get(z.id);
      if (!ie) {
        ie = { x: z.x, y: z.y };
        this.zombieInterp.set(z.id, ie);
      } else {
        ie.x += (z.x - ie.x) * Math.min(1, dt * 16);
        ie.y += (z.y - ie.y) * Math.min(1, dt * 16);
      }
      if (ie.x < vMinX || ie.x > vMaxX || ie.y < vMinY || ie.y > vMaxY) continue;
      drawZombie(
        bctx,
        ie.x,
        ie.y,
        z.angle,
        z.type,
        z.bossType,
        z.hp,
        z.maxHp,
        z.hurtFlash,
        z.attacking,
        z.slowed,
        z.burning,
        timeSec,
        z.id,
        z.theme ?? snap.mapId,
        z.mutation,
        z.cloaked
      );
    }
    for (const id of this.zombieInterp.keys()) if (!activeZ.has(id)) this.zombieInterp.delete(id);

    // 10. Players
    const activeP = new Set<string>();
    for (const p of snap.players) {
      if (!p.alive) continue;
      activeP.add(p.id);
      let ie = this.playerInterp.get(p.id);
      if (!ie) {
        ie = { x: p.x, y: p.y };
        this.playerInterp.set(p.id, ie);
      } else {
        ie.x += (p.x - ie.x) * Math.min(1, dt * (p.id === this.localPlayerId ? 22 : 16));
        ie.y += (p.y - ie.y) * Math.min(1, dt * (p.id === this.localPlayerId ? 22 : 16));
      }
      const isLocal = p.id === this.localPlayerId;
      let aim = p.aim;
      if (isLocal && !this.uiBlocked) {
        if (this.touchMode) {
          aim = this.computeTouchAim(ie.x, ie.y);
        } else {
          const { wx, wy } = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
          aim = Math.atan2(wy - ie.y, wx - ie.x);
        }
      }

      if (p.downed && p.reviveProgress > 0) {
        bctx.strokeStyle = '#4ade80';
        bctx.lineWidth = 3;
        bctx.beginPath();
        bctx.arc(Math.round(ie.x), Math.round(ie.y), 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.reviveProgress);
        bctx.stroke();
      }

      const rec = Math.max(0, (this.playerRecoil.get(p.id) || 0) - dt * 9);
      if (rec > 0) this.playerRecoil.set(p.id, rec);
      else this.playerRecoil.delete(p.id);

      if (p.streakMod && p.alive && !p.downed) {
        const smDef = STREAK_MODS[p.streakMod];
        if (smDef) {
          bctx.save();
          bctx.globalAlpha = 0.65 + Math.sin(timeSec * 12) * 0.2;
          bctx.strokeStyle = smDef.color;
          bctx.lineWidth = 1.5;
          bctx.beginPath();
          bctx.arc(Math.round(ie.x), Math.round(ie.y), 16, 0, Math.PI * 2);
          bctx.stroke();
          // Orbiting crisp pixel energy nodes
          for (let k = 0; k < 3; k++) {
            const a = timeSec * 5 + (k * Math.PI * 2) / 3;
            const ox = Math.round(ie.x + Math.cos(a) * 16);
            const oy = Math.round(ie.y + Math.sin(a) * 16);
            bctx.fillStyle = k === 0 ? '#ffffff' : smDef.accent;
            bctx.fillRect(ox - 1, oy - 1, 3, 3);
          }
          bctx.restore();
        }
      }

      drawSurvivor(
        bctx,
        ie.x,
        ie.y,
        aim,
        p.color,
        p.weapon,
        Math.hypot(p.vx, p.vy) > 10,
        p.downed,
        p.hurtFlash,
        p.dashing,
        timeSec,
        p.name,
        isLocal,
        rec,
        p.appearance
      );

      if (isLocal && p.reloading) {
        bctx.fillStyle = '#0f172a';
        bctx.fillRect(Math.round(ie.x - 13), Math.round(ie.y + 16), 26, 4);
        bctx.fillStyle = '#fbbf24';
        bctx.fillRect(Math.round(ie.x - 12), Math.round(ie.y + 17), Math.round(24 * p.reloadProgress), 2);
      }
    }
    for (const id of this.playerInterp.keys()) if (!activeP.has(id)) this.playerInterp.delete(id);

    // 11. Bullets (viewport culled)
    for (const b of snap.bullets) {
      if (b.x < vMinX || b.x > vMaxX || b.y < vMinY || b.y > vMaxY) continue;
      if (b.isAcid) {
        bctx.fillStyle = '#a3e635';
        bctx.fillRect(Math.round(b.x - 3), Math.round(b.y - 3), 6, 6);
      } else if (b.isBoss) {
        bctx.fillStyle = b.color;
        bctx.beginPath();
        bctx.arc(Math.round(b.x), Math.round(b.y), 4, 0, Math.PI * 2);
        bctx.fill();
      } else if (b.isReflected) {
        bctx.save();
        bctx.fillStyle = '#38bdf8';
        bctx.beginPath();
        bctx.arc(Math.round(b.x), Math.round(b.y), 4.5, 0, Math.PI * 2);
        bctx.fill();
        bctx.fillStyle = '#e0f2fe';
        bctx.fillRect(Math.round(b.x - 2), Math.round(b.y - 2), 4, 4);
        bctx.restore();
      } else if (b.isExplosive) {
        bctx.fillStyle = b.color;
        bctx.beginPath();
        bctx.arc(Math.round(b.x), Math.round(b.y), 3.5, 0, Math.PI * 2);
        bctx.fill();
      } else {
        const len = Math.hypot(b.vx, b.vy) || 1;
        bctx.strokeStyle = b.color;
        bctx.lineWidth = 2;
        bctx.beginPath();
        bctx.moveTo(b.x - (b.vx / len) * 9, b.y - (b.vy / len) * 9);
        bctx.lineTo(b.x, b.y);
        bctx.stroke();
      }
    }

    // 12. Flashes, spectral echoes, waves, lightning arcs, particles, floats
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.ttl -= dt;
      if (f.ttl <= 0) {
        this.flashes.splice(i, 1);
        continue;
      }
      bctx.fillStyle = f.color;
      bctx.beginPath();
      bctx.arc(Math.round(f.x), Math.round(f.y), 6, 0, Math.PI * 2);
      bctx.fill();
    }
    for (let i = this.spectralEchoes.length - 1; i >= 0; i--) {
      const e = this.spectralEchoes[i];
      e.ttl -= dt;
      e.radius += (e.maxRadius - e.radius) * Math.min(1, dt * 8);
      if (e.ttl <= 0) {
        this.spectralEchoes.splice(i, 1);
        continue;
      }
      const ratio = Math.max(0, e.ttl / e.maxTtl);
      bctx.save();
      bctx.translate(Math.round(e.x), Math.round(e.y));
      bctx.fillStyle = e.color;
      bctx.globalAlpha = ratio * 0.28;
      if (e.diamond) {
        bctx.rotate(Math.PI / 4);
        const s = Math.round(e.radius * 1.15);
        bctx.fillRect(-s / 2, -s / 2, s, s);
      } else {
        bctx.beginPath();
        bctx.arc(0, 0, e.radius * 0.75, 0, Math.PI * 2);
        bctx.fill();
      }
      bctx.restore();
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.ttl -= dt;
      w.radius += (w.maxRadius - w.radius) * Math.min(1, dt * 10);
      if (w.ttl <= 0) {
        this.waves.splice(i, 1);
        continue;
      }
      const maxTtl = w.maxTtl || 0.5;
      bctx.save();
      bctx.strokeStyle = w.color;
      bctx.globalAlpha = Math.max(0, Math.min(1, (w.ttl / maxTtl) * 1.15));
      bctx.lineWidth = w.lineWidth || 3;
      if (w.diamond) {
        const r = Math.round(w.radius);
        const cx = Math.round(w.x);
        const cy = Math.round(w.y);
        bctx.beginPath();
        bctx.moveTo(cx, cy - r);
        bctx.lineTo(cx + r, cy);
        bctx.lineTo(cx, cy + r);
        bctx.lineTo(cx - r, cy);
        bctx.closePath();
        bctx.stroke();
      } else {
        bctx.beginPath();
        bctx.arc(Math.round(w.x), Math.round(w.y), w.radius, 0, Math.PI * 2);
        bctx.stroke();
      }
      bctx.restore();
    }
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const arc = this.lightningArcs[i];
      arc.ttl -= dt;
      if (arc.ttl <= 0) {
        this.lightningArcs.splice(i, 1);
        continue;
      }
      if (Math.random() < 0.22) continue; // electric flicker frame
      const ratio = Math.max(0, arc.ttl / arc.maxTtl);
      bctx.save();
      bctx.lineCap = 'square';
      bctx.globalAlpha = ratio * 0.9;
      bctx.strokeStyle = arc.color;
      bctx.lineWidth = 3;
      bctx.beginPath();
      arc.points.forEach((pt, idx) => {
        if (idx === 0) bctx.moveTo(Math.round(pt.x), Math.round(pt.y));
        else bctx.lineTo(Math.round(pt.x), Math.round(pt.y));
      });
      bctx.stroke();
      bctx.strokeStyle = arc.accent;
      bctx.lineWidth = 1.2;
      bctx.globalAlpha = Math.min(1, ratio * 1.25);
      bctx.stroke();
      bctx.restore();
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.ttl -= dt;
      if (p.ttl <= 0) {
        if (p.stampOnLand) {
          this.dctx.fillStyle = p.stampColor || p.color;
          this.dctx.globalAlpha = 0.78;
          this.dctx.fillRect(Math.round(p.x), Math.round(p.y), Math.max(2, Math.round(p.size * 0.8)), Math.max(2, Math.round(p.size * 0.8)));
          this.dctx.globalAlpha = 1;
        }
        this.particles.splice(i, 1);
        continue;
      }
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.wobblePhase !== undefined) {
        p.x += Math.sin(timeSec * 11 + p.wobblePhase) * 16 * dt;
      }
      if (p.rot !== undefined && p.vrot) {
        p.rot += p.vrot * dt;
      }
      const drag = p.drag ?? 0.92;
      p.vx *= drag;
      p.vy *= drag;
      if (p.flicker && Math.random() < 0.28) continue;
      const alpha = Math.max(0, p.ttl / p.maxTtl);
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      const sz = p.grow ? p.size * (1 + (1 - alpha) * 1.15) : p.size;
      bctx.globalAlpha = p.spark ? Math.min(1, alpha * 1.4) : p.shape === 'smoke' ? alpha * 0.62 : alpha;
      bctx.fillStyle = p.color;
      if (p.shape === 'diamond') {
        bctx.save();
        bctx.translate(px, py);
        bctx.rotate(Math.PI / 4);
        const hs = Math.max(1, Math.round(sz));
        bctx.fillRect(-Math.floor(hs / 2), -Math.floor(hs / 2), hs, hs);
        bctx.restore();
      } else if (p.shape === 'shard') {
        bctx.save();
        bctx.translate(px, py);
        bctx.rotate(p.rot || 0);
        const sw = Math.max(2, Math.round(sz * 1.6));
        const sh = Math.max(1, Math.round(sz * 0.65));
        bctx.fillRect(-Math.floor(sw / 2), -Math.floor(sh / 2), sw, sh);
        if (p.accent) {
          bctx.fillStyle = p.accent;
          bctx.fillRect(-Math.floor(sw / 2), Math.floor(sh / 2), sw, 1);
        }
        bctx.restore();
      } else if (p.shape === 'bubble') {
        const bs = Math.max(2, Math.round(sz));
        const r = Math.floor(bs / 2);
        bctx.fillStyle = p.accent || '#3f6212';
        bctx.fillRect(px - r, py - r, bs, bs);
        bctx.fillStyle = p.color;
        bctx.fillRect(px - r + 1, py - r + 1, Math.max(1, bs - 2), Math.max(1, bs - 2));
        bctx.fillStyle = '#ffffff';
        bctx.fillRect(px - r + 1, py - r + 1, 1, 1);
      } else if (p.shape === 'cross') {
        const arm = Math.max(2, Math.round(sz * (0.6 + alpha * 0.55)));
        if (p.accent) {
          bctx.fillStyle = p.accent;
          bctx.fillRect(px - arm - 1, py - 1, arm * 2 + 2, 2);
          bctx.fillRect(px - 1, py - arm - 1, 2, arm * 2 + 2);
        }
        bctx.fillStyle = p.color;
        bctx.fillRect(px - arm, py, arm * 2 + 1, 1);
        bctx.fillRect(px, py - arm, 1, arm * 2 + 1);
      } else if (p.shape === 'smoke') {
        const s = Math.max(3, Math.round(sz));
        bctx.fillRect(px - Math.floor(s / 2), py - Math.floor(s / 2), s, s);
      } else if (p.spark) {
        const len = Math.hypot(p.vx, p.vy) || 1;
        const tx = Math.round(p.x - (p.vx / len) * 5);
        const ty = Math.round(p.y - (p.vy / len) * 5);
        bctx.fillRect(tx, ty, p.size, p.size);
        bctx.fillRect(px, py, p.size, p.size);
      } else {
        bctx.fillRect(px, py, Math.round(sz), Math.round(sz));
      }
    }
    bctx.globalAlpha = 1;

    bctx.textAlign = 'center';
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const ft = this.floats[i];
      ft.ttl -= dt;
      if (ft.ttl <= 0) {
        this.floats.splice(i, 1);
        continue;
      }
      if (ft.vx) {
        ft.x += ft.vx * dt;
        ft.vx *= 0.92;
      }
      ft.y += ft.vy * dt;
      if (ft.isCrit) {
        // Gravity deceleration on crit popups so they hang briefly at peak
        ft.vy += 68 * dt;
        const lifeRatio = ft.ttl / ft.maxTtl;
        const elapsed = 1 - lifeRatio;
        // Elastic punch-in scale bounce
        const bounce =
          elapsed < 0.16
            ? 0.9 + (elapsed / 0.16) * 0.72
            : elapsed < 0.32
            ? 1.62 - ((elapsed - 0.16) / 0.16) * 0.42
            : 1.2;
        const alpha = Math.min(1, lifeRatio * 1.8);
        const color =
          elapsed < 0.14 ? '#ffffff' : elapsed < 0.5 ? '#fde047' : '#f97316';
        bctx.save();
        bctx.globalAlpha = alpha;
        bctx.translate(Math.round(ft.x), Math.round(ft.y));
        bctx.scale(bounce, bounce);
        bctx.font = 'bold 9px monospace';
        bctx.lineWidth = 2.5;
        bctx.strokeStyle = '#090d14';
        bctx.strokeText(ft.text, 0, 0);
        bctx.fillStyle = color;
        bctx.fillText(ft.text, 0, 0);
        bctx.restore();
      } else if (ft.isElite) {
        ft.vy += 50 * dt;
        const lifeRatio = ft.ttl / ft.maxTtl;
        const elapsed = 1 - lifeRatio;
        const bounce =
          elapsed < 0.18
            ? 0.85 + (elapsed / 0.18) * 0.55
            : elapsed < 0.35
            ? 1.4 - ((elapsed - 0.18) / 0.17) * 0.25
            : 1.15;
        const alpha = Math.min(1, lifeRatio * 1.65);
        bctx.save();
        bctx.globalAlpha = alpha;
        bctx.translate(Math.round(ft.x), Math.round(ft.y));
        bctx.scale(bounce, bounce);
        bctx.font = 'bold 9px monospace';
        bctx.lineWidth = 2.5;
        bctx.strokeStyle = '#090d14';
        if (ft.subText) {
          bctx.font = 'bold 6px monospace';
          bctx.strokeText(`★ ${ft.subText}`, 0, -8);
          bctx.fillStyle = elapsed < 0.14 ? '#ffffff' : ft.color;
          bctx.fillText(`★ ${ft.subText}`, 0, -8);
          bctx.font = 'bold 9px monospace';
        }
        bctx.strokeText(ft.text, 0, 0);
        bctx.fillStyle = elapsed < 0.12 ? '#ffffff' : ft.color;
        bctx.fillText(ft.text, 0, 0);
        bctx.restore();
      } else {
        bctx.font = 'bold 9px monospace';
        bctx.globalAlpha = Math.min(1, (ft.ttl / ft.maxTtl) * 1.4);
        bctx.fillStyle = '#090d16';
        bctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
        bctx.fillStyle = ft.color;
        bctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      }
    }
    bctx.globalAlpha = 1;

    // 13. Lighting pools + transient mutation light bursts (cached glow sprites — zero per-frame gradients)
    bctx.globalCompositeOperation = 'lighter';
    for (const lamp of map.lamps) {
      if (lamp.x + lamp.radius < vMinX || lamp.x - lamp.radius > vMaxX || lamp.y + lamp.radius < vMinY || lamp.y - lamp.radius > vMaxY) {
        continue;
      }
      if (lamp.flicker && Math.sin(timeSec * 19 + lamp.x) > 0.72) continue;
      const sprite = this.getGlowSprite(lamp.color);
      bctx.drawImage(sprite, lamp.x - lamp.radius, lamp.y - lamp.radius, lamp.radius * 2, lamp.radius * 2);
    }
    for (let i = this.lightBursts.length - 1; i >= 0; i--) {
      const lb = this.lightBursts[i];
      lb.ttl -= dt;
      if (lb.ttl <= 0) {
        this.lightBursts.splice(i, 1);
        continue;
      }
      if (lb.x + lb.radius < vMinX || lb.x - lb.radius > vMaxX || lb.y + lb.radius < vMinY || lb.y - lb.radius > vMaxY) {
        continue;
      }
      const ratio = Math.max(0, lb.ttl / lb.maxTtl);
      const r = lb.radius * (0.55 + (1 - ratio) * 0.55);
      bctx.globalAlpha = ratio;
      const sprite = this.getGlowSprite(lb.color);
      bctx.drawImage(sprite, lb.x - r, lb.y - r, r * 2, r * 2);
    }
    bctx.globalAlpha = 1;
    bctx.globalCompositeOperation = 'source-over';
    bctx.restore();

    // Dynamic per-map weather & atmosphere (acid rain, dense variable fog, storms, spores)
    const pScreenX = local
      ? (this.playerInterp.get(local.id)?.x ?? local.x) - this.camX
      : VIEW_W / 2;
    const pScreenY = local
      ? (this.playerInterp.get(local.id)?.y ?? local.y) - this.camY
      : VIEW_H / 2;
    this.weather.updateAndRender(
      bctx,
      dt,
      timeSec,
      snap.mapId,
      snap.wave,
      snap.phase === 'extraction',
      pScreenX,
      pScreenY
    );

    // Subtle atmospheric overlay during special horde events
    if (snap.hordeEvent && snap.phase === 'playing') {
      const pulse = 0.045 + Math.sin(timeSec * 2.2) * 0.02;
      bctx.save();
      bctx.globalAlpha = pulse;
      bctx.fillStyle = snap.hordeEvent.color;
      bctx.fillRect(0, 0, VIEW_W, VIEW_H);
      bctx.restore();
    }

    // Off-screen Extraction edge beacon
    if (snap.phase === 'extraction') {
      const sx = map.extractionPos.x - this.camX;
      const sy = map.extractionPos.y - this.camY;
      if (sx < 16 || sx > VIEW_W - 16 || sy < 16 || sy > VIEW_H - 16) {
        const ix = Math.max(26, Math.min(VIEW_W - 26, sx));
        const iy = Math.max(38, Math.min(VIEW_H - 26, sy));
        bctx.fillStyle = Math.floor(timeSec * 8) % 2 === 0 ? '#4ade80' : '#facc15';
        bctx.beginPath();
        bctx.arc(ix, iy, 10, 0, Math.PI * 2);
        bctx.fill();
        bctx.fillStyle = '#052e16';
        bctx.font = 'bold 11px monospace';
        bctx.textAlign = 'center';
        bctx.fillText('H', ix, iy + 4);
      }
    }

    // Off-screen downed ally edge marker
    for (const p of snap.players) {
      if (!p.alive || !p.downed || p.id === this.localPlayerId) continue;
      const sx = p.x - this.camX;
      const sy = p.y - this.camY;
      if (sx >= 16 && sx <= VIEW_W - 16 && sy >= 16 && sy <= VIEW_H - 16) continue;
      const ix = Math.max(24, Math.min(VIEW_W - 24, sx));
      const iy = Math.max(24, Math.min(VIEW_H - 24, sy));
      bctx.fillStyle = '#ef4444';
      bctx.beginPath();
      bctx.arc(ix, iy, 9, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = '#fff';
      bctx.font = 'bold 10px monospace';
      bctx.textAlign = 'center';
      bctx.fillText('!', ix, iy + 3);
    }

    // Vignette + hurt flash (cached canvas)
    bctx.drawImage(this.vignetteCanvas, 0, 0);

    const localHpRatio = local ? local.hp / Math.max(1, local.maxHp) : 1;
    const lowHpActive =
      Boolean(local && local.alive && !local.downed && localHpRatio > 0 && localHpRatio <= 0.35) &&
      (snap.phase === 'playing' || snap.phase === 'wave_intermission' || snap.phase === 'extraction');
    const redAlpha = Math.min(
      0.52,
      this.hurtVignette * 0.34 + (lowHpActive ? this.heartbeatPulse * 0.24 : 0)
    );
    if (redAlpha > 0.02) {
      bctx.fillStyle = `rgba(220, 38, 38, ${redAlpha})`;
      bctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // Tactical corner warning brackets & compact alert readout on critical damage / low HP
    if (this.critAlertTtl > 0 || lowHpActive) {
      const pulse = 0.55 + Math.sin(timeSec * 14) * 0.45;
      const bracketAlpha = Math.max(
        this.critAlertTtl > 0 ? Math.min(1, this.critAlertTtl * 1.4) : 0,
        lowHpActive ? pulse * 0.85 : 0
      );
      bctx.save();
      bctx.globalAlpha = bracketAlpha;
      bctx.fillStyle = this.critAlertTtl > 0 && Math.floor(timeSec * 16) % 2 === 0 ? '#fef08a' : '#ef4444';
      const pad = 10;
      const len = 18;
      const th = 3;
      // Top-left
      bctx.fillRect(pad, pad, len, th);
      bctx.fillRect(pad, pad, th, len);
      // Top-right
      bctx.fillRect(VIEW_W - pad - len, pad, len, th);
      bctx.fillRect(VIEW_W - pad - th, pad, th, len);
      // Bottom-left
      bctx.fillRect(pad, VIEW_H - pad - th, len, th);
      bctx.fillRect(pad, VIEW_H - pad - len, th, len);
      // Bottom-right
      bctx.fillRect(VIEW_W - pad - len, VIEW_H - pad - th, len, th);
      bctx.fillRect(VIEW_W - pad - th, VIEW_H - pad - len, th, len);

      if (this.critAlertTtl > 0 && this.critAlertLabel) {
        const bw = 132;
        const bh = 18;
        const bx = Math.round(VIEW_W / 2 - bw / 2);
        const by = 40;
        bctx.fillStyle = 'rgba(24, 6, 10, 0.88)';
        bctx.fillRect(bx, by, bw, bh);
        bctx.strokeStyle = pulse > 0.55 ? '#ef4444' : '#fbbf24';
        bctx.lineWidth = 1.5;
        bctx.strokeRect(bx, by, bw, bh);
        bctx.fillStyle = pulse > 0.65 ? '#fef08a' : '#fca5a5';
        bctx.font = 'bold 9px monospace';
        bctx.textAlign = 'center';
        bctx.fillText(`⚠ ${this.critAlertLabel}`, VIEW_W / 2, by + 12);
      } else if (lowHpActive && localHpRatio <= 0.22 && Math.floor(timeSec * 4) % 2 === 0) {
        bctx.fillStyle = '#fca5a5';
        bctx.font = 'bold 8px monospace';
        bctx.textAlign = 'center';
        bctx.fillText('⚠ SALUD CRÍTICA', VIEW_W / 2, VIEW_H - 18);
      }
      bctx.restore();
    }

    // Banner
    if (this.bannerTtl > 0) {
      bctx.save();
      bctx.globalAlpha = Math.min(1, this.bannerTtl * 1.4);
      bctx.fillStyle = 'rgba(10, 14, 22, 0.84)';
      bctx.fillRect(VIEW_W / 2 - 150, 56, 300, 44);
      bctx.strokeStyle = '#f59e0b';
      bctx.lineWidth = 2;
      bctx.strokeRect(VIEW_W / 2 - 150, 56, 300, 44);
      bctx.fillStyle = '#fde68a';
      bctx.font = 'bold 14px monospace';
      bctx.textAlign = 'center';
      bctx.fillText(this.bannerText, VIEW_W / 2, 76);
      bctx.fillStyle = '#cbd5e1';
      bctx.font = 'bold 8px monospace';
      bctx.fillText(this.bannerSub, VIEW_W / 2, 91);
      bctx.restore();
    }

    // Crosshair (desktop mouse reticle or touch directional aim dot)
    if (!this.uiBlocked && (snap.phase === 'playing' || snap.phase === 'wave_intermission' || snap.phase === 'extraction')) {
      if (this.touchMode && local && local.alive) {
        const lp = this.playerInterp.get(local.id) || local;
        const aimAngle = this.computeTouchAim(lp.x, lp.y);
        const cx = Math.round(lp.x + Math.cos(aimAngle) * 44 - this.camX);
        const cy = Math.round(lp.y + Math.sin(aimAngle) * 44 - this.camY);
        bctx.fillStyle = this.virtualFiring ? '#ef4444' : '#fde047';
        bctx.fillRect(cx - 3, cy, 2, 1);
        bctx.fillRect(cx + 2, cy, 2, 1);
        bctx.fillRect(cx, cy - 3, 1, 2);
        bctx.fillRect(cx, cy + 2, 1, 2);
      } else if (!this.touchMode) {
        const { wx, wy } = this.screenToWorld(this.mouseScreenX, this.mouseScreenY);
        const cx = Math.round(wx - this.camX);
        const cy = Math.round(wy - this.camY);
        bctx.fillStyle = '#fde047';
        bctx.fillRect(cx - 6, cy, 4, 1);
        bctx.fillRect(cx + 3, cy, 4, 1);
        bctx.fillRect(cx, cy - 6, 1, 4);
        bctx.fillRect(cx, cy + 3, 1, 4);
        bctx.fillStyle = '#ef4444';
        bctx.fillRect(cx, cy, 1, 1);
      }
    }

    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#090c11';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const vp = this.getViewportRect();
    ctx.drawImage(this.buffer, vp.drawX, vp.drawY, vp.drawW, vp.drawH);
  }
}
