import type { MapId } from '../../shared/types.ts';

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
}

interface FogWisp {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  alpha: number;
  phase: number;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

interface Splash {
  x: number;
  y: number;
  ttl: number;
  color: string;
}

interface LightningBolt {
  segments: { x1: number; y1: number; x2: number; y2: number; width: number }[];
  strikeX: number;
  strikeY: number;
  ttl: number;
  maxTtl: number;
  proximity: number;
  color: string;
}

interface StrikeSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  color: string;
}

export type WeatherKind =
  | 'rain'
  | 'acid_rain'
  | 'dense_fog'
  | 'quarantine_mist'
  | 'underground_haze'
  | 'coastal_storm';

interface WeatherConfig {
  kind: WeatherKind;
  rainCount: number;
  rainColor: string;
  rainAccent: string;
  rainSlope: number; // vx / vy
  splashColor: string;
  fogCount: number;
  fogColor: string;
  fogBaseAlpha: number;
  fogMaxAlpha: number;
  tintColor: string;
  tintAlpha: number;
  moteCount: number;
  moteColor: string;
  lightning: boolean;
  lightningColor?: string;
  lightningInterval?: [number, number];
  stormBolts?: boolean;
  alertPulse?: boolean;
}

const WEATHER_CONFIGS: Record<MapId, WeatherConfig> = {
  plaza: {
    kind: 'rain',
    rainCount: 90,
    rainColor: 'rgba(148, 197, 255, 0.42)',
    rainAccent: 'rgba(226, 232, 240, 0.55)',
    rainSlope: -0.22,
    splashColor: '#93c5fd',
    fogCount: 6,
    fogColor: '148, 163, 184',
    fogBaseAlpha: 0.05,
    fogMaxAlpha: 0.14,
    tintColor: 'rgba(8, 15, 32, 0.12)',
    tintAlpha: 0.12,
    moteCount: 0,
    moteColor: '#cbd5e1',
    lightning: true,
    lightningColor: '#e0f2fe',
    lightningInterval: [5.5, 11.5],
    stormBolts: true,
  },
  metro: {
    kind: 'underground_haze',
    rainCount: 0,
    rainColor: '',
    rainAccent: '',
    rainSlope: 0,
    splashColor: '',
    fogCount: 9,
    fogColor: '148, 163, 184',
    fogBaseAlpha: 0.07,
    fogMaxAlpha: 0.19,
    tintColor: 'rgba(12, 16, 24, 0.14)',
    tintAlpha: 0.14,
    moteCount: 28,
    moteColor: '#fde68a',
    lightning: false,
  },
  hospital: {
    kind: 'quarantine_mist',
    rainCount: 0,
    rainColor: '',
    rainAccent: '',
    rainSlope: 0,
    splashColor: '',
    fogCount: 11,
    fogColor: '165, 215, 224',
    fogBaseAlpha: 0.08,
    fogMaxAlpha: 0.24,
    tintColor: 'rgba(12, 28, 34, 0.14)',
    tintAlpha: 0.14,
    moteCount: 22,
    moteColor: '#99f6e4',
    lightning: false,
  },
  bosque: {
    kind: 'dense_fog',
    rainCount: 0,
    rainColor: '',
    rainAccent: '',
    rainSlope: 0,
    splashColor: '',
    fogCount: 14,
    fogColor: '148, 178, 168',
    fogBaseAlpha: 0.14,
    fogMaxAlpha: 0.36,
    tintColor: 'rgba(6, 18, 16, 0.2)',
    tintAlpha: 0.2,
    moteCount: 30,
    moteColor: '#bef264',
    lightning: true,
    lightningColor: '#dcfce7',
    lightningInterval: [6.5, 13],
    stormBolts: true,
  },
  laboratorio: {
    kind: 'acid_rain',
    rainCount: 95,
    rainColor: 'rgba(132, 204, 22, 0.5)',
    rainAccent: 'rgba(217, 249, 157, 0.65)',
    rainSlope: -0.18,
    splashColor: '#a3e635',
    fogCount: 10,
    fogColor: '101, 163, 13',
    fogBaseAlpha: 0.08,
    fogMaxAlpha: 0.22,
    tintColor: 'rgba(18, 30, 8, 0.16)',
    tintAlpha: 0.16,
    moteCount: 20,
    moteColor: '#a3e635',
    lightning: false,
    alertPulse: true,
  },
  puerto: {
    kind: 'coastal_storm',
    rainCount: 105,
    rainColor: 'rgba(125, 211, 252, 0.46)',
    rainAccent: 'rgba(186, 230, 253, 0.62)',
    rainSlope: -0.34,
    splashColor: '#7dd3fc',
    fogCount: 12,
    fogColor: '148, 182, 198',
    fogBaseAlpha: 0.11,
    fogMaxAlpha: 0.28,
    tintColor: 'rgba(8, 20, 30, 0.18)',
    tintAlpha: 0.18,
    moteCount: 0,
    moteColor: '#7dd3fc',
    lightning: true,
  },
};

export class WeatherSystem {
  private viewW: number;
  private viewH: number;
  private mapId: MapId | null = null;
  private drops: RainDrop[] = [];
  private fogs: FogWisp[] = [];
  private motes: Mote[] = [];
  private splashes: Splash[] = [];
  private lightningFlash = 0;
  private flashPatternTimer = 0;
  private flashPatternStage = 0;
  private nextLightningTimer = 6;
  private bolts: LightningBolt[] = [];
  private strikeSparks: StrikeSpark[] = [];
  private intensity = 0.5;
  private onThunder: ((proximity: number) => void) | null = null;
  private fogSprite: HTMLCanvasElement | null = null;
  private shroudSprite: HTMLCanvasElement | null = null;
  private alertSprite: HTMLCanvasElement | null = null;
  private strikeGlowSprite: HTMLCanvasElement | null = null;

  constructor(viewW: number, viewH: number) {
    this.viewW = viewW;
    this.viewH = viewH;
    this.strikeGlowSprite = this.makeRadialSprite(128, 128, [
      [0, 'rgba(255,255,255,0.52)'],
      [0.45, 'rgba(186,230,253,0.24)'],
      [1, 'rgba(186,230,253,0)'],
    ]);
    this.alertSprite = this.makeRadialSprite(
      256,
      144,
      [
        [0, 'rgba(220,38,38,0)'],
        [0.45, 'rgba(220,38,38,0)'],
        [1, 'rgba(220,38,38,0.24)'],
      ],
      true
    );
  }

  private makeRadialSprite(
    w: number,
    h: number,
    stops: [number, string][],
    fullRect = false
  ): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const gctx = c.getContext('2d')!;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.max(cx, cy);
    const g = gctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    for (const [stop, col] of stops) g.addColorStop(stop, col);
    gctx.fillStyle = g;
    if (fullRect) {
      gctx.fillRect(0, 0, w, h);
    } else {
      gctx.beginPath();
      gctx.ellipse(cx, cy, cx, cy, 0, 0, Math.PI * 2);
      gctx.fill();
    }
    return c;
  }

  setThunderCallback(cb: (proximity: number) => void): void {
    this.onThunder = cb;
  }

  setMap(mapId: MapId): void {
    if (this.mapId === mapId) return;
    this.mapId = mapId;
    const cfg = WEATHER_CONFIGS[mapId];
    this.drops = [];
    this.fogs = [];
    this.motes = [];
    this.splashes = [];
    this.bolts = [];
    this.strikeSparks = [];
    this.lightningFlash = 0;
    this.flashPatternTimer = 0;
    this.flashPatternStage = 0;
    const [minL, maxL] = cfg.lightningInterval || [9, 17];
    this.nextLightningTimer = minL * 0.7 + Math.random() * (maxL - minL) * 0.65;

    this.fogSprite = this.makeRadialSprite(160, 80, [
      [0, `rgba(${cfg.fogColor}, 1)`],
      [0.58, `rgba(${cfg.fogColor}, 0.52)`],
      [1, `rgba(${cfg.fogColor}, 0)`],
    ]);
    this.shroudSprite =
      cfg.kind === 'dense_fog' ||
      cfg.kind === 'quarantine_mist' ||
      cfg.kind === 'coastal_storm' ||
      cfg.kind === 'acid_rain'
        ? this.makeRadialSprite(
            320,
            180,
            [
              [0, `rgba(${cfg.fogColor}, 0)`],
              [cfg.kind === 'dense_fog' ? 0.36 : 0.44, `rgba(${cfg.fogColor}, 0)`],
              [1, `rgba(${cfg.fogColor}, 1)`],
            ],
            true
          )
        : null;

    for (let i = 0; i < cfg.rainCount; i++) {
      this.drops.push({
        x: Math.random() * (this.viewW + 120),
        y: Math.random() * this.viewH,
        speed: 210 + Math.random() * 140,
        len: 7 + Math.random() * 9,
        alpha: 0.55 + Math.random() * 0.45,
      });
    }

    const fogCap = Math.min(8, cfg.fogCount);
    for (let i = 0; i < fogCap; i++) {
      this.fogs.push({
        x: Math.random() * (this.viewW + 240) - 120,
        y: Math.random() * this.viewH,
        rx: 105 + Math.random() * 125,
        ry: 44 + Math.random() * 58,
        speed: (Math.random() < 0.5 ? 1 : 0.7) * (8 + Math.random() * 16),
        alpha: 0.65 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = 0; i < cfg.moteCount; i++) {
      this.motes.push({
        x: Math.random() * this.viewW,
        y: Math.random() * this.viewH,
        vx: -8 + Math.random() * 16,
        vy: -10 + Math.random() * 14,
        size: Math.random() < 0.35 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnLightningBolt(cfg: WeatherConfig, proximity: number): void {
    const startX = 60 + Math.random() * (this.viewW - 120);
    const strikeX = Math.max(36, Math.min(this.viewW - 36, startX + (Math.random() - 0.5) * 90));
    const strikeY = this.viewH * (0.38 + Math.random() * 0.44);
    const segments: LightningBolt['segments'] = [];
    const steps = 10 + Math.floor(Math.random() * 4);
    let cx = startX;
    let cy = 0;
    const color = cfg.lightningColor || '#e0f2fe';

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const targetX = startX + (strikeX - startX) * t + (i < steps ? (Math.random() - 0.5) * 28 : 0);
      const targetY = strikeY * t;
      segments.push({ x1: cx, y1: cy, x2: targetX, y2: targetY, width: i < steps * 0.5 ? 2.5 : 1.75 });

      // Branching side forks
      if (i > 1 && i < steps - 1 && Math.random() < 0.42) {
        let fx = targetX;
        let fy = targetY;
        const dir = Math.random() < 0.5 ? -1 : 1;
        const branchSteps = 2 + Math.floor(Math.random() * 3);
        for (let b = 0; b < branchSteps; b++) {
          const nx = fx + dir * (10 + Math.random() * 16);
          const ny = fy + 10 + Math.random() * 18;
          segments.push({ x1: fx, y1: fy, x2: nx, y2: ny, width: 1 });
          fx = nx;
          fy = ny;
        }
      }
      cx = targetX;
      cy = targetY;
    }

    this.bolts.push({
      segments,
      strikeX,
      strikeY,
      ttl: 0.28 + proximity * 0.14,
      maxTtl: 0.28 + proximity * 0.14,
      proximity,
      color,
    });

    if (proximity > 0.45) {
      const sparkCount = Math.round(7 + proximity * 10);
      for (let i = 0; i < sparkCount; i++) {
        const ang = -Math.PI * Math.random();
        const spd = 45 + Math.random() * 95;
        this.strikeSparks.push({
          x: strikeX,
          y: strikeY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          ttl: 0.25 + Math.random() * 0.22,
          color: i % 2 === 0 ? '#ffffff' : color,
        });
      }
    }
  }

  updateAndRender(
    ctx: CanvasRenderingContext2D,
    dt: number,
    timeSec: number,
    mapId: MapId,
    wave: number,
    isExtraction: boolean,
    playerScreenX: number,
    playerScreenY: number
  ): void {
    this.setMap(mapId);
    const cfg = WEATHER_CONFIGS[mapId];

    // Smooth variable weather intensity (calmer lulls -> tense storms/fog swells)
    const waveBoost = Math.min(0.25, Math.max(0, (wave - 1) * 0.045));
    const extBoost = isExtraction ? 0.2 : 0;
    const cycle = 0.5 + 0.5 * Math.sin(timeSec * 0.22) * Math.cos(timeSec * 0.09);
    const targetIntensity = Math.min(1, 0.28 + cycle * 0.58 + waveBoost + extBoost);
    this.intensity += (targetIntensity - this.intensity) * Math.min(1, dt * 1.4);

    // 1. Subtle atmospheric color grade
    ctx.save();
    ctx.fillStyle = cfg.tintColor;
    ctx.globalAlpha = 0.55 + this.intensity * 0.65;
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    ctx.globalAlpha = 1;

    // 2. Variable layered fog / mist banks (cached radial sprite — zero per-frame gradients)
    if (this.fogs.length > 0 && this.fogSprite) {
      const fogAlphaScale = cfg.fogBaseAlpha + (cfg.fogMaxAlpha - cfg.fogBaseAlpha) * this.intensity;
      for (const f of this.fogs) {
        f.x += f.speed * (0.7 + this.intensity * 0.65) * dt;
        const bobY = Math.sin(timeSec * 0.35 + f.phase) * 6;
        if (f.x - f.rx > this.viewW + 40) {
          f.x = -f.rx - 20;
          f.y = Math.random() * this.viewH;
        }
        ctx.globalAlpha = Math.min(1, fogAlphaScale * f.alpha * 1.15);
        ctx.drawImage(this.fogSprite, f.x - f.rx, f.y + bobY - f.ry, f.rx * 2, f.ry * 2);
      }
      ctx.globalAlpha = 1;
    }

    // 3. Drifting atmospheric spores / dust motes
    if (this.motes.length > 0) {
      ctx.fillStyle = cfg.moteColor;
      for (const m of this.motes) {
        m.x += (m.vx + Math.sin(timeSec * 0.8 + m.phase) * 5) * dt;
        m.y += (m.vy + Math.cos(timeSec * 0.6 + m.phase) * 4) * dt;
        if (m.x < -4) m.x = this.viewW + 4;
        if (m.x > this.viewW + 4) m.x = -4;
        if (m.y < -4) m.y = this.viewH + 4;
        if (m.y > this.viewH + 4) m.y = -4;
        ctx.globalAlpha = (0.18 + 0.36 * (0.5 + 0.5 * Math.sin(timeSec * 2.4 + m.phase))) * (0.65 + this.intensity * 0.45);
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
      }
      ctx.globalAlpha = 1;
    }

    // 4. Pixel-art rain / acid rain streaks (batched into 2 draw calls) + splashes
    if (this.drops.length > 0) {
      const activeDrops = Math.max(18, Math.round(this.drops.length * (0.32 + this.intensity * 0.58)));
      ctx.lineWidth = 1;

      const baseSegs: number[] = [];
      const accentSegs: number[] = [];
      for (let i = 0; i < activeDrops; i++) {
        const d = this.drops[i];
        const vy = d.speed * (0.85 + this.intensity * 0.35);
        const vx = vy * cfg.rainSlope;
        d.x += vx * dt;
        d.y += vy * dt;

        if (d.y > this.viewH + 12 || d.x < -24) {
          if (d.y > this.viewH - 6 && this.splashes.length < 22 && Math.random() < 0.4) {
            this.splashes.push({
              x: Math.max(4, Math.min(this.viewW - 4, d.x)),
              y: Math.random() * this.viewH,
              ttl: 0.14 + Math.random() * 0.08,
              color: cfg.splashColor,
            });
          }
          d.x = Math.random() * (this.viewW + 140);
          d.y = -Math.random() * 40;
        }

        const sx = Math.round(d.x);
        const sy = Math.round(d.y);
        const ex = Math.round(d.x + cfg.rainSlope * d.len);
        const ey = Math.round(d.y + d.len);
        if (i % 4 === 0) accentSegs.push(sx, sy, ex, ey);
        else baseSegs.push(sx, sy, ex, ey);
      }

      if (baseSegs.length > 0) {
        ctx.strokeStyle = cfg.rainColor;
        ctx.globalAlpha = 0.65 + this.intensity * 0.3;
        ctx.beginPath();
        for (let i = 0; i < baseSegs.length; i += 4) {
          ctx.moveTo(baseSegs[i], baseSegs[i + 1]);
          ctx.lineTo(baseSegs[i + 2], baseSegs[i + 3]);
        }
        ctx.stroke();
      }
      if (accentSegs.length > 0) {
        ctx.strokeStyle = cfg.rainAccent;
        ctx.globalAlpha = 0.72 + this.intensity * 0.25;
        ctx.beginPath();
        for (let i = 0; i < accentSegs.length; i += 4) {
          ctx.moveTo(accentSegs[i], accentSegs[i + 1]);
          ctx.lineTo(accentSegs[i + 2], accentSegs[i + 3]);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (let i = this.splashes.length - 1; i >= 0; i--) {
        const sp = this.splashes[i];
        sp.ttl -= dt;
        if (sp.ttl <= 0) {
          this.splashes.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, sp.ttl * 4);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x - 1), Math.round(sp.y), 3, 1);
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y - 1), 1, 1);
      }
      ctx.globalAlpha = 1;
    }

    // 5. Tension shroud with clear visibility pocket (cached sprite)
    if (this.shroudSprite) {
      const shroudMax =
        (cfg.kind === 'dense_fog' ? 0.44 : cfg.kind === 'coastal_storm' ? 0.28 : 0.22) *
        (0.65 + this.intensity * 0.45) *
        Math.max(0.18, 1 - this.lightningFlash * 0.85);
      const sw = this.viewW * 1.4;
      const sh = this.viewH * 1.4;
      const ox = playerScreenX - sw / 2;
      const oy = playerScreenY - sh / 2;
      ctx.globalAlpha = Math.min(1, shroudMax);
      ctx.drawImage(this.shroudSprite, ox, oy, sw, sh);
      // Fill outer edges if player stands far off-center
      ctx.fillStyle = `rgb(${cfg.fogColor})`;
      if (ox > 0) ctx.fillRect(0, 0, ox, this.viewH);
      if (ox + sw < this.viewW) ctx.fillRect(ox + sw, 0, this.viewW - (ox + sw), this.viewH);
      if (oy > 0) ctx.fillRect(0, 0, this.viewW, oy);
      if (oy + sh < this.viewH) ctx.fillRect(0, oy + sh, this.viewW, this.viewH - (oy + sh));
      ctx.globalAlpha = 1;
    }

    // 6. Bio-X red emergency pulse rim (cached sprite)
    if (cfg.alertPulse && this.alertSprite) {
      const pulse = Math.pow(Math.max(0, Math.sin(timeSec * 1.9)), 4);
      if (pulse > 0.05) {
        ctx.globalAlpha = pulse;
        ctx.drawImage(this.alertSprite, 0, 0, this.viewW, this.viewH);
        ctx.globalAlpha = 1;
      }
    }

    // 7. Dynamic intermittent lightning bolts, double-flash illumination & thunder
    if (cfg.lightning) {
      this.nextLightningTimer -= dt;
      if (this.nextLightningTimer <= 0) {
        const proximity = 0.28 + Math.random() * 0.72;
        const [minL, maxL] = cfg.lightningInterval || [10, 18];
        const intensityScale = 0.72 + this.intensity * 0.55;
        this.nextLightningTimer = (minL + Math.random() * (maxL - minL)) / intensityScale;

        // Pre-flash pulse followed by intense main bolt strike
        this.lightningFlash = 0.55 + proximity * 0.45;
        this.flashPatternStage = 1;
        this.flashPatternTimer = 0.08 + Math.random() * 0.05;

        if (cfg.stormBolts) {
          this.spawnLightningBolt(cfg, proximity);
        }
        this.onThunder?.(proximity);
      }

      // Secondary dramatic strobe flash on each bolt
      if (this.flashPatternStage === 1) {
        this.flashPatternTimer -= dt;
        if (this.flashPatternTimer <= 0) {
          this.flashPatternStage = 0;
          this.lightningFlash = Math.max(this.lightningFlash, 0.92);
        }
      }

      // Render glowing strike illumination pools & jagged pixel bolts
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const bolt = this.bolts[i];
        bolt.ttl -= dt;
        if (bolt.ttl <= 0) {
          this.bolts.splice(i, 1);
          continue;
        }
        const a = Math.max(0, bolt.ttl / bolt.maxTtl);

        // Localized ground light pool illuminating arena around the strike (cached sprite)
        if (this.strikeGlowSprite) {
          const glowR = 135 + bolt.proximity * 130;
          ctx.globalAlpha = a;
          ctx.drawImage(this.strikeGlowSprite, bolt.strikeX - glowR, bolt.strikeY - glowR, glowR * 2, glowR * 2);
          ctx.globalAlpha = 1;
        }

        // Outer electric halo pass
        ctx.save();
        ctx.lineCap = 'square';
        ctx.globalAlpha = a * 0.55;
        ctx.strokeStyle = bolt.color;
        for (const seg of bolt.segments) {
          ctx.lineWidth = seg.width + 3;
          ctx.beginPath();
          ctx.moveTo(Math.round(seg.x1), Math.round(seg.y1));
          ctx.lineTo(Math.round(seg.x2), Math.round(seg.y2));
          ctx.stroke();
        }
        // Crisp white-hot pixel core pass
        ctx.globalAlpha = Math.min(1, a * 1.15);
        ctx.strokeStyle = '#ffffff';
        for (const seg of bolt.segments) {
          ctx.lineWidth = Math.max(1, seg.width);
          ctx.beginPath();
          ctx.moveTo(Math.round(seg.x1), Math.round(seg.y1));
          ctx.lineTo(Math.round(seg.x2), Math.round(seg.y2));
          ctx.stroke();
        }
        ctx.restore();
      }

      // Ground impact sparks
      for (let i = this.strikeSparks.length - 1; i >= 0; i--) {
        const sp = this.strikeSparks[i];
        sp.ttl -= dt;
        if (sp.ttl <= 0) {
          this.strikeSparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 180 * dt;
        ctx.globalAlpha = Math.min(1, sp.ttl * 3);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2);
      }
      ctx.globalAlpha = 1;

      // Full-screen atmospheric lightning illumination flash
      if (this.lightningFlash > 0.01) {
        const rgb = mapId === 'bosque' ? '210, 250, 224' : '224, 242, 254';
        ctx.fillStyle = `rgba(${rgb}, ${(this.lightningFlash * 0.42).toFixed(3)})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.35);
      }
    }

    ctx.restore();
  }
}
