import { Award, CalendarClock, Sparkles } from 'lucide-react';
import type { AchievementRarity } from '../../shared/achievements.ts';
import type { UnlockToastItem } from '../game/progression.ts';

const RARITY_STYLES: Record<
  AchievementRarity,
  {
    border: string;
    bg: string;
    label: string;
    text: string;
    accent: string;
    bar: string;
    shadow: string;
  }
> = {
  bronce: {
    border: 'border-amber-700',
    bg: 'bg-[#120d0a]/95',
    label: 'BRONCE',
    text: 'text-amber-400',
    accent: 'bg-amber-600',
    bar: 'bg-amber-600',
    shadow: '0 0 22px rgba(217,119,6,0.28)',
  },
  plata: {
    border: 'border-slate-300',
    bg: 'bg-[#0c1118]/95',
    label: 'PLATA',
    text: 'text-slate-100',
    accent: 'bg-slate-200',
    bar: 'bg-slate-200',
    shadow: '0 0 26px rgba(226,232,240,0.32)',
  },
  oro: {
    border: 'border-amber-300',
    bg: 'bg-[#161208]/95',
    label: 'ORO',
    text: 'text-amber-300',
    accent: 'bg-amber-300',
    bar: 'bg-amber-300',
    shadow: '0 0 32px rgba(250,204,21,0.38)',
  },
  platino: {
    border: 'border-sky-300',
    bg: 'bg-[#071522]/95',
    label: 'PLATINO',
    text: 'text-sky-200',
    accent: 'bg-fuchsia-300',
    bar: 'bg-gradient-to-r from-sky-300 via-fuchsia-300 to-sky-300',
    shadow: '0 0 38px rgba(56,189,248,0.48)',
  },
};

export function AchievementToast({ items }: { items: UnlockToastItem[] }) {
  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-16 z-50 flex flex-col gap-2.5 w-[320px] max-w-[calc(100vw-2rem)]">
      {items.slice(0, 3).map((item) => {
        const st = RARITY_STYLES[item.rarity];
        const Icon =
          item.kind === 'challenge'
            ? CalendarClock
            : item.rarity === 'platino'
            ? Sparkles
            : Award;
        return (
          <div
            key={`${item.kind}_${item.id}`}
            className={`zm-animate-toast-in relative overflow-hidden border-2 ${st.border} ${st.bg} px-3.5 py-2.5`}
            style={{ boxShadow: st.shadow }}
          >
            {/* Corner pixel highlights */}
            <span className={`absolute left-0 top-0 h-1.5 w-1.5 ${st.accent}`} />
            <span className={`absolute right-0 top-0 h-1.5 w-1.5 ${st.accent}`} />

            {/* Diagonal metallic sheen sweep */}
            <span
              aria-hidden="true"
              className="zm-animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            />

            <div className="relative flex items-start gap-2.5">
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border ${st.border} bg-black/40 ${st.text}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em]">
                  <span className={`font-bold ${st.text}`}>
                    {item.kind === 'challenge' ? 'Desafío completado' : `Logro · ${st.label}`}
                  </span>
                  <span className="text-slate-400 tabular-nums">[J]</span>
                </div>
                <div className="mt-0.5 truncate text-sm font-bold leading-tight text-white">
                  {item.title}
                </div>
                <div className="mt-1 flex items-center gap-2 font-mono text-[11px] tabular-nums">
                  <span className="font-bold text-amber-300">
                    +{item.rewardPoints.toLocaleString('es-ES')} PTS
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="font-bold text-sky-300">+{item.rewardXp} XP</span>
                </div>
              </div>
            </div>

            {/* Countdown bar */}
            <div className="mt-2 h-0.5 w-full bg-slate-900/80 overflow-hidden">
              <div className={`zm-animate-countdown h-full w-full ${st.bar}`} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
