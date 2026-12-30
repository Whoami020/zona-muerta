import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Award, Crown, Sparkles } from 'lucide-react';
import type { AchievementRarity } from '../../shared/achievements.ts';
import type { LevelUpEvent } from '../game/progression.ts';

export type BurstTheme = AchievementRarity | 'reward' | 'levelup' | 'milestone';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  shape: 'square' | 'cross' | 'diamond' | 'streak';
  spin: number;
  angle: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

interface FloatingLabel {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface BannerItem {
  id: number;
  event: LevelUpEvent;
}

interface EdgeFlash {
  id: number;
  color: string;
}

export interface CelebrationEffectsHandle {
  burstAt: (
    x: number,
    y: number,
    theme: BurstTheme,
    options?: { intensity?: number; labels?: { text: string; color: string }[] }
  ) => void;
  achievementUnlock: (rarity: AchievementRarity, index?: number) => void;
  levelUp: (event: LevelUpEvent) => void;
}

const PALETTES: Record<BurstTheme, string[]> = {
  bronce: ['#fbbf24', '#d97706', '#b45309', '#fde68a', '#78350f'],
  plata: ['#f8fafc', '#e2e8f0', '#94a3b8', '#cbd5e1', '#38bdf8'],
  oro: ['#fef08a', '#facc15', '#f59e0b', '#ffffff', '#fb923c'],
  platino: ['#e0f2fe', '#7dd3fc', '#38bdf8', '#f0abfc', '#ffffff'],
  reward: ['#fef08a', '#facc15', '#84cc16', '#38bdf8', '#ffffff'],
  levelup: ['#fef08a', '#facc15', '#f59e0b', '#fb923c', '#ffffff', '#a3e635'],
  milestone: ['#fef08a', '#38bdf8', '#e879f9', '#4ade80', '#ffffff', '#facc15'],
};

const FLASH_COLORS: Record<BurstTheme, string> = {
  bronce: 'rgba(217, 119, 6, 0.3)',
  plata: 'rgba(226, 232, 240, 0.28)',
  oro: 'rgba(250, 204, 21, 0.35)',
  platino: 'rgba(56, 189, 248, 0.42)',
  reward: 'rgba(250, 204, 21, 0.24)',
  levelup: 'rgba(250, 204, 21, 0.48)',
  milestone: 'rgba(56, 189, 248, 0.55)',
};

export const CelebrationEffects = forwardRef<CelebrationEffectsHandle>(function CelebrationEffects(
  _props,
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);
  const labelsRef = useRef<FloatingLabel[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);
  const seqRef = useRef(0);

  const [banner, setBanner] = useState<BannerItem | null>(null);
  const [edgeFlash, setEdgeFlash] = useState<EdgeFlash | null>(null);

  const triggerFlash = (color: string) => {
    const id = ++seqRef.current;
    setEdgeFlash({ id, color });
    const tid = window.setTimeout(() => {
      setEdgeFlash((prev) => (prev && prev.id === id ? null : prev));
    }, 580);
    timersRef.current.push(tid);
  };

  const ensureLoop = () => {
    if (rafRef.current !== null) return;
    lastTsRef.current = performance.now();

    const step = (ts: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTsRef.current) / 1000));
      lastTsRef.current = ts;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = false;

      // 1. Expanding pixel shockwave rings
      const nextRings: ShockRing[] = [];
      for (const r of ringsRef.current) {
        r.life += dt;
        if (r.life >= r.maxLife) continue;
        const t = r.life / r.maxLife;
        const ease = 1 - Math.pow(1 - t, 3);
        r.radius = r.maxRadius * ease;
        const alpha = (1 - t) * 0.85;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1, r.lineWidth * (1 - t * 0.6));
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        nextRings.push(r);
      }
      ringsRef.current = nextRings;

      // 2. Crisp pixel particles
      const nextParticles: Particle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        const t = p.life / p.maxLife;
        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy *= Math.pow(p.drag, dt * 60);
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        p.alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        const sz = Math.max(2, Math.round(p.size * (t > 0.7 ? 1 - (t - 0.7) * 1.4 : 1)));

        if (p.shape === 'square') {
          ctx.translate(Math.round(p.x), Math.round(p.y));
          if (Math.abs(p.spin) > 0.01) ctx.rotate(p.angle);
          ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        } else if (p.shape === 'diamond') {
          ctx.translate(Math.round(p.x), Math.round(p.y));
          ctx.rotate(Math.PI / 4 + p.angle);
          ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        } else if (p.shape === 'cross') {
          const cx = Math.round(p.x);
          const cy = Math.round(p.y);
          const arm = Math.max(2, Math.round(sz * 1.15));
          ctx.fillRect(cx - arm, cy - 1, arm * 2, 2);
          ctx.fillRect(cx - 1, cy - arm, 2, arm * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 1, cy - 1, 2, 2);
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.fillRect(-sz * 1.6, -1.5, sz * 3.2, 3);
        }
        ctx.restore();
        nextParticles.push(p);
      }
      particlesRef.current = nextParticles;

      // 3. Rising floating micro-labels (+PTS, +XP)
      const nextLabels: FloatingLabel[] = [];
      for (const lb of labelsRef.current) {
        lb.life += dt;
        if (lb.life >= lb.maxLife) continue;
        const t = lb.life / lb.maxLife;
        lb.y += lb.vy * dt;
        lb.vy *= 0.94;
        const alpha = t < 0.15 ? t / 0.15 : t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `bold ${Math.round(13 * lb.scale)}px "IBM Plex Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(7, 10, 16, 0.92)';
        ctx.strokeText(lb.text, lb.x, lb.y);
        ctx.fillStyle = lb.color;
        ctx.fillText(lb.text, lb.x, lb.y);
        ctx.restore();
        nextLabels.push(lb);
      }
      labelsRef.current = nextLabels;

      if (
        particlesRef.current.length > 0 ||
        ringsRef.current.length > 0 ||
        labelsRef.current.length > 0
      ) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, w, h);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  const spawnBurst = (
    x: number,
    y: number,
    theme: BurstTheme,
    options?: { intensity?: number; labels?: { text: string; color: string }[] }
  ) => {
    const intensity = options?.intensity ?? 1;
    const palette = PALETTES[theme];
    const count = Math.round(28 * intensity);

    // Shockwave ring(s)
    ringsRef.current.push({
      x,
      y,
      radius: 4,
      maxRadius: 56 * intensity,
      color: palette[0],
      life: 0,
      maxLife: 0.42 + intensity * 0.12,
      lineWidth: intensity > 1.2 ? 3.5 : 2.5,
    });
    if (intensity >= 1.25) {
      ringsRef.current.push({
        x,
        y,
        radius: 2,
        maxRadius: 88 * intensity,
        color: palette[1] || palette[0],
        life: 0,
        maxLife: 0.65,
        lineWidth: 2,
      });
    }

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = (95 + Math.random() * 235) * Math.sqrt(intensity);
      const r = Math.random();
      const shape: Particle['shape'] =
        r < 0.42 ? 'square' : r < 0.66 ? 'cross' : r < 0.85 ? 'diamond' : 'streak';
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45 * Math.sqrt(intensity),
        size: shape === 'cross' ? 4 + Math.random() * 3 : 4 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.65,
        gravity: 260 + Math.random() * 140,
        drag: 0.945,
        shape,
        spin: (Math.random() - 0.5) * 8,
        angle: Math.random() * Math.PI,
      });
    }

    // Floating labels (+PTS / +XP)
    if (options?.labels?.length) {
      options.labels.forEach((lb, idx) => {
        labelsRef.current.push({
          x: x + (idx - (options.labels!.length - 1) / 2) * 58,
          y: y - 10 - idx * 14,
          vy: -68 - idx * 8,
          text: lb.text,
          color: lb.color,
          life: 0,
          maxLife: 1.25,
          scale: intensity > 1.2 ? 1.15 : 1,
        });
      });
    }

    ensureLoop();
  };

  useImperativeHandle(ref, () => ({
    burstAt: (x, y, theme, options) => {
      spawnBurst(x, y, theme, options);
      if (theme === 'reward' && (options?.intensity ?? 1) >= 1.35) {
        triggerFlash(FLASH_COLORS.reward);
      }
    },
    achievementUnlock: (rarity, index = 0) => {
      const w = window.innerWidth;
      const x = Math.max(120, w - 170);
      const y = 96 + Math.min(2, index) * 78;
      const intensity = rarity === 'platino' ? 1.45 : rarity === 'oro' ? 1.18 : 0.92;
      spawnBurst(x, y, rarity, { intensity });
      if (rarity === 'oro' || rarity === 'platino') {
        triggerFlash(FLASH_COLORS[rarity]);
      }
    },
    levelUp: (event) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const theme: BurstTheme = event.isMilestone ? 'milestone' : 'levelup';
      const id = ++seqRef.current;

      setBanner({ id, event });
      triggerFlash(FLASH_COLORS[theme]);

      // Central grand burst behind banner
      spawnBurst(w * 0.5, h * 0.24, theme, { intensity: event.isMilestone ? 2.0 : 1.6 });

      // Staggered side fireworks
      const schedule = [
        { delay: 140, x: w * 0.28, y: h * 0.34, intensity: 1.25 },
        { delay: 230, x: w * 0.72, y: h * 0.34, intensity: 1.25 },
        { delay: 420, x: w * 0.38, y: h * 0.2, intensity: 1.05 },
        { delay: 520, x: w * 0.62, y: h * 0.2, intensity: 1.05 },
      ];
      if (event.isMilestone) {
        schedule.push(
          { delay: 680, x: w * 0.2, y: h * 0.24, intensity: 1.35 },
          { delay: 760, x: w * 0.8, y: h * 0.24, intensity: 1.35 },
          { delay: 920, x: w * 0.5, y: h * 0.16, intensity: 1.55 }
        );
      }

      for (const s of schedule) {
        const tid = window.setTimeout(() => {
          spawnBurst(s.x, s.y, theme, { intensity: s.intensity });
        }, s.delay);
        timersRef.current.push(tid);
      }

      const hideTid = window.setTimeout(() => {
        setBanner((prev) => (prev && prev.id === id ? null : prev));
      }, 3150);
      timersRef.current.push(hideTid);
    },
  }));

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      timersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const isMilestone = banner?.event.isMilestone;

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      {/* Subtle full-screen edge glow flash */}
      {edgeFlash && (
        <div
          key={edgeFlash.id}
          aria-hidden="true"
          className="zm-animate-edge-flash absolute inset-0"
          style={{
            boxShadow: `inset 0 0 110px 24px ${edgeFlash.color}`,
          }}
        />
      )}

      {/* Pixel particle canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Iconic retro Level-Up banner */}
      {banner && (
        <div
          key={banner.id}
          className={`zm-animate-level-banner fixed left-1/2 top-16 flex flex-col items-center border-2 px-7 py-4 shadow-[0_12px_40px_rgba(0,0,0,0.8)] overflow-hidden ${
            isMilestone
              ? 'border-sky-300 bg-[#081523]/95'
              : 'border-amber-300 bg-[#171209]/95'
          }`}
        >
          {/* Corner pixel notches */}
          <span className={`absolute left-0 top-0 h-2 w-2 ${isMilestone ? 'bg-fuchsia-400' : 'bg-amber-300'}`} />
          <span className={`absolute right-0 top-0 h-2 w-2 ${isMilestone ? 'bg-fuchsia-400' : 'bg-amber-300'}`} />
          <span className={`absolute bottom-0 left-0 h-2 w-2 ${isMilestone ? 'bg-sky-300' : 'bg-orange-400'}`} />
          <span className={`absolute bottom-0 right-0 h-2 w-2 ${isMilestone ? 'bg-sky-300' : 'bg-orange-400'}`} />

          {/* Diagonal sheen sweep */}
          <span
            aria-hidden="true"
            className="zm-animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/30 to-transparent"
          />

          <div
            className={`flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.22em] ${
              isMilestone ? 'text-sky-300' : 'text-amber-300'
            }`}
          >
            {isMilestone ? <Crown className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            {isMilestone ? 'Hito de rango alcanzado' : '¡Subiste de nivel!'}
            {isMilestone ? <Crown className="h-4 w-4" /> : <Award className="h-4 w-4" />}
          </div>

          <div
            className={`mt-1 text-4xl font-bold leading-none tracking-wider drop-shadow-[0_3px_0_rgba(0,0,0,0.9)] ${
              isMilestone ? 'text-white' : 'text-amber-200'
            }`}
            style={{ fontFamily: "'Pixelify Sans', sans-serif" }}
          >
            NV. {banner.event.newLevel}
          </div>

          <div className="mt-1.5 flex items-center gap-2 text-xs font-mono text-slate-200">
            <span className="text-slate-400">Nv. {banner.event.prevLevel} →</span>
            <span className={isMilestone ? 'font-bold text-sky-300' : 'font-bold text-lime-300'}>
              {banner.event.rank}
            </span>
          </div>
        </div>
      )}
    </div>
  );
});
