import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crosshair,
  MapPin,
  Search,
  Skull,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENT_CATEGORY_LABELS,
  ALL_ACHIEVEMENTS,
  formatCountdown,
  getMsUntilNextDay,
  getMsUntilNextWeek,
  type AchievementCategory,
  type AchievementRarity,
} from '../../shared/achievements.ts';
import { BOSS_NAMES, MAPS, MAP_ORDER, type BossType, type ZombieType } from '../../shared/types.ts';
import type { ChallengeView, ProgressionView } from '../game/progression.ts';

export type AchievementsModalTab = 'challenges' | 'achievements' | 'profile';
type StatusFilter = 'all' | 'claimable' | 'unlocked' | 'locked';

function formatPlaytime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  if (mins > 0) return `${mins}m ${String(secs).padStart(2, '0')}s`;
  return `${secs}s`;
}

const ZOMBIE_CATEGORY_META: { id: ZombieType; label: string; color: string }[] = [
  { id: 'walker', label: 'Caminantes', color: 'bg-lime-500' },
  { id: 'runner', label: 'Corredores', color: 'bg-amber-400' },
  { id: 'brute', label: 'Brutos', color: 'bg-red-500' },
  { id: 'spitter', label: 'Escupidores', color: 'bg-emerald-400' },
];

const BOSS_CATEGORY_META: { id: BossType; color: string }[] = [
  { id: 'titan', color: 'bg-red-500' },
  { id: 'acid_queen', color: 'bg-emerald-400' },
  { id: 'pyro_lord', color: 'bg-orange-500' },
  { id: 'necromancer', color: 'bg-purple-400' },
  { id: 'cryo_goliath', color: 'bg-cyan-300' },
  { id: 'cyborg', color: 'bg-sky-400' },
  { id: 'shadow_stalker', color: 'bg-fuchsia-500' },
  { id: 'plague_doctor', color: 'bg-teal-400' },
  { id: 'volt_warden', color: 'bg-blue-400' },
  { id: 'void_overlord', color: 'bg-pink-500' },
];

const PAGE_SIZE = 24;

const RARITY_STYLES: Record<AchievementRarity, { border: string; text: string; bg: string; label: string }> = {
  bronce: { border: 'border-amber-700/70', text: 'text-amber-500', bg: 'bg-amber-950/20', label: 'Bronce' },
  plata: { border: 'border-slate-400/60', text: 'text-slate-200', bg: 'bg-slate-800/35', label: 'Plata' },
  oro: { border: 'border-amber-400/80', text: 'text-amber-300', bg: 'bg-amber-950/30', label: 'Oro' },
  platino: { border: 'border-sky-300/80', text: 'text-sky-300', bg: 'bg-sky-950/30', label: 'Platino' },
};

const CATEGORY_KEYS: (AchievementCategory | 'all')[] = [
  'all',
  'armas',
  'bajas',
  'escenarios',
  'defensas',
  'armeria',
  'supervivencia',
  'jefes',
  'mejoras',
  'infectados',
  'cooperativo',
  'extraccion',
];

interface AchievementsModalProps {
  open: boolean;
  inMatch: boolean;
  initialTab?: AchievementsModalTab;
  view: ProgressionView;
  onClose: () => void;
  onClaimAchievement: (id: string, origin?: { x: number; y: number }) => void;
  onClaimAllAchievements: (origin?: { x: number; y: number }) => void;
  onClaimChallenge: (id: string, origin?: { x: number; y: number }) => void;
  onOpenAdvancedStats: () => void;
}

export function AchievementsModal({
  open,
  inMatch,
  initialTab,
  view,
  onClose,
  onClaimAchievement,
  onClaimAllAchievements,
  onClaimChallenge,
  onOpenAdvancedStats,
}: AchievementsModalProps) {
  const [tab, setTab] = useState<AchievementsModalTab>(initialTab || 'challenges');
  const [category, setCategory] = useState<AchievementCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [xpFlashKey, setXpFlashKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    setXpFlashKey((k) => k + 1);
  }, [view.xp, open]);

  useEffect(() => {
    if (!open) return;
    if (initialTab) setTab(initialTab);
    setNowTick(Date.now());
    const id = window.setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, [open, initialTab]);

  useEffect(() => {
    setPage(0);
  }, [category, statusFilter, search]);

  const filteredAchievements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_ACHIEVEMENTS.filter((ach) => {
      if (category !== 'all' && ach.category !== category) return false;
      const unlocked = view.unlockedSet.has(ach.id);
      const claimed = view.claimedAchievementSet.has(ach.id);
      if (statusFilter === 'claimable' && !(unlocked && !claimed)) return false;
      if (statusFilter === 'unlocked' && !unlocked) return false;
      if (statusFilter === 'locked' && unlocked) return false;
      if (q) {
        const hay = `${ach.title} ${ach.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, statusFilter, search, view.unlockedSet, view.claimedAchievementSet]);

  if (!open) return null;

  const totalPages = Math.max(1, Math.ceil(filteredAchievements.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = filteredAchievements.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const nowDate = new Date(nowTick);
  const dailyCountdown = formatCountdown(getMsUntilNextDay(nowDate));
  const weeklyCountdown = formatCountdown(getMsUntilNextWeek(nowDate));
  const unlockedCount = view.unlockedSet.size;
  const pct = Math.round((unlockedCount / ALL_ACHIEVEMENTS.length) * 100);
  const s = view.stats;

  const renderChallengeCard = (ch: ChallengeView, isWeekly = false) => {
    const ratio = Math.min(1, ch.def.target > 0 ? ch.progress / ch.def.target : 0);
    return (
      <div
        key={ch.def.id}
        className={`border p-4 flex flex-col gap-2.5 ${
          isWeekly
            ? 'border-sky-400/70 bg-sky-950/20'
            : ch.completed && !ch.claimed
            ? 'border-amber-400 bg-amber-950/25'
            : 'border-slate-700/80 bg-[#0f1621]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div
              className={`text-[10px] font-mono uppercase tracking-[0.14em] ${
                isWeekly ? 'text-sky-300' : 'text-amber-300'
              }`}
            >
              {isWeekly ? `Especial semanal · reinicia en ${weeklyCountdown}` : `Diario · reinicia en ${dailyCountdown}`}
            </div>
            <h4 className="font-display text-lg text-white leading-tight mt-0.5">{ch.def.title}</h4>
            <p className="text-xs text-slate-300 mt-0.5">{ch.def.description}</p>
          </div>
          <div className="text-right shrink-0 font-mono text-xs tabular-nums">
            <div className="text-amber-300 font-bold">+{ch.def.rewardPoints.toLocaleString('es-ES')} PTS</div>
            <div className="text-sky-300">+{ch.def.rewardXp} XP</div>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-1">
          <div className="flex-1 h-2 bg-slate-900 border border-slate-700 overflow-hidden">
            <div
              className={`h-full transition-all ${
                ch.claimed ? 'bg-lime-500' : isWeekly ? 'bg-sky-400' : 'bg-amber-400'
              }`}
              style={{ width: `${Math.round(ratio * 100)}%` }}
            />
          </div>
          <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0 w-16 text-right">
            {ch.progress}/{ch.def.target}
          </span>
          {ch.claimed ? (
            <span className="px-3 py-1 text-xs font-mono uppercase bg-lime-950/60 border border-lime-600/60 text-lime-300 flex items-center gap-1 whitespace-nowrap">
              <Check className="w-3.5 h-3.5" /> Listo
            </span>
          ) : ch.completed ? (
            <button
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onClaimChallenge(ch.def.id, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
              }}
              className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-slate-950 whitespace-nowrap cursor-pointer shadow-[0_0_14px_rgba(251,191,36,0.45)] transition-transform active:scale-95"
            >
              Reclamar
            </button>
          ) : (
            <span className="px-3 py-1 text-xs font-mono uppercase border border-slate-700 text-slate-500 whitespace-nowrap">
              En curso
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-[#0d131c] border border-amber-400/80 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-[#0a0f16] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl text-white leading-none tracking-wide">
                Logros y Desafíos
              </h2>
              <div className="text-[11px] font-mono text-slate-400 tabular-nums mt-1">
                Nv. {view.levelInfo.level} · {view.levelInfo.rank} · {unlockedCount}/{ALL_ACHIEVEMENTS.length} logros ({pct}%)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right font-mono text-[11px] tabular-nums hidden sm:block">
              <div className="text-amber-300">
                {inMatch ? 'Recompensa inmediata en partida' : `Bono guardado: +${view.pendingBonusPoints.toLocaleString('es-ES')} PTS`}
              </div>
              <div className="text-slate-400">
                XP {view.levelInfo.currentXp}/{view.levelInfo.nextLevelXp}
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar logros"
              className="p-2 border border-slate-700 hover:border-amber-400 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-5 py-2 border-b border-slate-800 bg-[#0c1119] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('challenges')}
              className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider border flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                tab === 'challenges'
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              Desafíos
              {view.unclaimedChallengesCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] bg-amber-400 text-slate-950 font-bold tabular-nums">
                  {view.unclaimedChallengesCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setTab('achievements')}
              className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider border flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                tab === 'achievements'
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Logros ({ALL_ACHIEVEMENTS.length})
              {view.unclaimedAchievementsCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] bg-amber-400 text-slate-950 font-bold tabular-nums">
                  {view.unclaimedAchievementsCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setTab('profile')}
              className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider border flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                tab === 'profile'
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Perfil
            </button>
          </div>

          {tab === 'achievements' && view.unclaimedAchievementsCount > 0 && (
            <button
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onClaimAllAchievements({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
              }}
              className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider bg-lime-400 hover:bg-lime-300 text-slate-950 whitespace-nowrap cursor-pointer shadow-[0_0_16px_rgba(132,204,22,0.45)] transition-transform active:scale-95"
            >
              Reclamar todos ({view.unclaimedAchievementsCount})
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'challenges' && (
            <div className="flex flex-col gap-5">
              <div className="text-xs text-slate-400 font-mono">
                {inMatch
                  ? 'Al reclamar aquí durante la partida, los puntos se añaden al instante para la Armería, Caja y Defensas.'
                  : 'Fuera de partida, los puntos reclamados se guardan como bono inicial para tu próximo despliegue.'}
              </div>
              <div>
                <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-amber-300 mb-2.5">
                  3 Desafíos Diarios Rotativos
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {view.dailyChallenges.map((c) => renderChallengeCard(c, false))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-sky-300 mb-2.5">
                  Desafío Especial Semanal
                </h3>
                {renderChallengeCard(view.weeklyChallenge, true)}
              </div>
            </div>
          )}

          {tab === 'achievements' && (
            <div className="flex flex-col gap-4">
              {/* Search & Status Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar arma, jefe, escenario..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#090d13] border border-slate-700 text-white focus:border-amber-400 outline-none font-mono"
                  />
                </div>
                {([
                  ['all', 'Todos'],
                  ['claimable', `Por reclamar (${view.unclaimedAchievementsCount})`],
                  ['unlocked', `Desbloqueados (${unlockedCount})`],
                  ['locked', 'Pendientes'],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setStatusFilter(key)}
                    className={`px-2.5 py-1.5 text-[11px] font-mono uppercase border whitespace-nowrap cursor-pointer ${
                      statusFilter === key
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                        : 'border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Category Filters */}
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_KEYS.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 text-[11px] font-mono border whitespace-nowrap cursor-pointer ${
                      category === cat
                        ? 'border-sky-400 bg-sky-400/15 text-sky-200'
                        : 'border-slate-800 bg-[#0b1017] text-slate-400 hover:text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    {ACHIEVEMENT_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              {/* Grid */}
              {visible.length === 0 ? (
                <div className="py-12 text-center text-sm font-mono text-slate-500 border border-slate-800 bg-[#0b1017]">
                  No se encontraron logros con este filtro.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {visible.map((ach) => {
                    const prog = Math.min(ach.target, Math.max(0, Math.floor(ach.getProgress(s))));
                    const unlocked = view.unlockedSet.has(ach.id);
                    const claimed = view.claimedAchievementSet.has(ach.id);
                    const ratio = Math.min(1, ach.target > 0 ? prog / ach.target : 0);
                    const st = RARITY_STYLES[ach.rarity];
                    return (
                      <div
                        key={ach.id}
                        className={`border p-3 flex flex-col gap-2 ${
                          unlocked && !claimed
                            ? 'border-amber-400 bg-amber-950/25'
                            : unlocked
                            ? `${st.border} ${st.bg}`
                            : 'border-slate-800 bg-[#0b1017]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className={`text-[10px] font-mono uppercase tracking-[0.12em] ${st.text}`}>
                              {st.label}
                            </div>
                            <div className="text-sm font-bold text-white leading-snug mt-0.5">
                              {ach.title}
                            </div>
                          </div>
                          <span className="font-mono text-[10px] text-amber-300 tabular-nums shrink-0 text-right">
                            +{ach.rewardPoints} PTS
                            <br />
                            <span className="text-sky-300">+{ach.rewardXp} XP</span>
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug flex-1">{ach.description}</p>
                        <div className="flex items-center gap-2 pt-1">
                          <div className="flex-1 h-1.5 bg-slate-900 border border-slate-800 overflow-hidden">
                            <div
                              className={`h-full ${claimed ? 'bg-lime-500' : unlocked ? 'bg-amber-400' : 'bg-slate-500'}`}
                              style={{ width: `${Math.round(ratio * 100)}%` }}
                            />
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                            {prog}/{ach.target}
                          </span>
                          {unlocked && !claimed && (
                            <button
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                onClaimAchievement(ach.id, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
                              }}
                              className="px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow-[0_0_10px_rgba(251,191,36,0.4)] transition-transform active:scale-95"
                            >
                              Reclamar
                            </button>
                          )}
                          {claimed && <Check className="w-3.5 h-3.5 text-lime-400 shrink-0" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800 font-mono text-xs text-slate-400 tabular-nums">
                <span>
                  Mostrando {visible.length} de {filteredAchievements.length} logros
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={safePage === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="p-1.5 border border-slate-700 disabled:opacity-40 hover:border-amber-400 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span>
                    Pág. {safePage + 1} / {totalPages}
                  </span>
                  <button
                    disabled={safePage >= totalPages - 1}
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    className="p-1.5 border border-slate-700 disabled:opacity-40 hover:border-amber-400 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'profile' && (() => {
            const totalPlaySec = Math.max(0, Math.round(s.totalPlaySeconds || s.totalMinutesSurvived * 60));
            const avgMatchSec = s.matchesPlayed > 0 ? Math.round(totalPlaySec / s.matchesPlayed) : 0;
            const shotsFired = Math.max(0, s.shotsFired || 0);
            const shotsHit = Math.min(shotsFired, Math.max(0, s.shotsHit || 0));
            const accuracyPct = shotsFired > 0 ? (shotsHit / shotsFired) * 100 : 0;
            const avgKills = s.matchesPlayed > 0 ? (s.totalKills / s.matchesPlayed).toFixed(1) : '0';

            const zombieTotalByCat = ZOMBIE_CATEGORY_META.reduce(
              (acc, z) => acc + (s.zombieKillsByType[z.id] || 0),
              0
            );
            const bossTotalByCat = BOSS_CATEGORY_META.reduce(
              (acc, b) => acc + (s.bossKillsByType[b.id] || 0),
              0
            );
            const completedMapsCount = MAP_ORDER.filter((mid) => (s.mapExtractions[mid] || 0) > 0).length;

            return (
              <div className="flex flex-col gap-5">
                {/* Profile Banner */}
                <div className="border border-slate-700 bg-[#0f1621] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300">
                      Perfil Permanente · Guardado Local
                    </div>
                    <div className="font-display text-3xl text-white mt-1">
                      Nivel {view.levelInfo.level} · {view.levelInfo.rank}
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-1 tabular-nums">
                      XP Total: {view.xp.toLocaleString('es-ES')} · Siguiente nivel: {view.levelInfo.currentXp}/{view.levelInfo.nextLevelXp}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="border border-amber-400/60 bg-amber-950/25 px-4 py-2.5 text-right font-mono tabular-nums">
                      <div className="text-[10px] uppercase tracking-[0.12em] text-amber-300">
                        Bono próximo despliegue
                      </div>
                      <div className="text-xl font-bold text-white">
                        +{view.pendingBonusPoints.toLocaleString('es-ES')} PTS
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenAdvancedStats}
                      className="flex items-center gap-2 border border-sky-400 bg-sky-950/80 hover:bg-sky-900 px-4 py-3 text-xs font-mono font-bold uppercase tracking-wider text-sky-200 cursor-pointer whitespace-nowrap"
                    >
                      <BarChart3 className="w-4 h-4 text-sky-300" />
                      Estadísticas avanzadas
                    </button>
                  </div>
                  <div
                    key={xpFlashKey}
                    className={`w-full h-2.5 bg-slate-900 border border-slate-700 overflow-hidden ${xpFlashKey > 1 ? 'zm-animate-claim-pop' : ''}`}
                  >
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 via-amber-300 to-yellow-200 transition-all duration-700 ease-out"
                      style={{ width: `${Math.round(view.levelInfo.progress * 100)}%` }}
                    />
                  </div>
                </div>

                {/* 4 Primary Highlight KPIs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
                  <div className="border border-sky-500/40 bg-[#0b121c] p-3.5">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-sky-300">
                      <span>Tiempo de juego</span>
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-2xl font-bold text-white mt-1.5">
                      {formatPlaytime(totalPlaySec)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Media: {formatPlaytime(avgMatchSec)} / partida
                    </div>
                  </div>

                  <div className="border border-amber-500/40 bg-[#14110b] p-3.5">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-amber-300">
                      <span>Precisión global</span>
                      <Crosshair className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-2xl font-bold text-white mt-1.5">
                      {accuracyPct.toFixed(1)}%
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-slate-900 border border-slate-800 overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, accuracyPct)}%` }} />
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {shotsHit.toLocaleString('es-ES')} / {shotsFired.toLocaleString('es-ES')} impactos
                    </div>
                  </div>

                  <div className="border border-lime-500/40 bg-[#0c140e] p-3.5">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-lime-300">
                      <span>Mapas completados</span>
                      <MapPin className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-2xl font-bold text-white mt-1.5">
                      {completedMapsCount} / {MAP_ORDER.length}
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-slate-900 border border-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-lime-400"
                        style={{ width: `${Math.round((completedMapsCount / MAP_ORDER.length) * 100)}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {s.extractionsCompleted.toLocaleString('es-ES')} extracciones totales
                    </div>
                  </div>

                  <div className="border border-red-500/40 bg-[#140d0e] p-3.5">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-red-300">
                      <span>Bajas totales</span>
                      <Skull className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-2xl font-bold text-white mt-1.5">
                      {s.totalKills.toLocaleString('es-ES')}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Media: {avgKills} bajas / partida
                    </div>
                  </div>
                </div>

                {/* Detailed Breakdowns: Zombies by Category & Maps Completed */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Zombies & Bosses by category */}
                  <div className="border border-slate-800 bg-[#0b1017] p-4 flex flex-col gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-amber-300">
                          Zombies eliminados por categoría
                        </h3>
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                          Total: {zombieTotalByCat.toLocaleString('es-ES')}
                        </span>
                      </div>
                      <div className="space-y-2.5 font-mono tabular-nums">
                        {ZOMBIE_CATEGORY_META.map((cat) => {
                          const count = s.zombieKillsByType[cat.id] || 0;
                          const pctShare = zombieTotalByCat > 0 ? Math.round((count / zombieTotalByCat) * 100) : 0;
                          return (
                            <div key={cat.id}>
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="text-slate-200">{cat.label}</span>
                                <span className="text-slate-300">
                                  <strong className="text-white">{count.toLocaleString('es-ES')}</strong> · {pctShare}%
                                </span>
                              </div>
                              <div className="h-2 w-full bg-slate-900 border border-slate-800 overflow-hidden">
                                <div className={`h-full ${cat.color}`} style={{ width: `${pctShare}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-slate-800 pt-3.5">
                      <div className="flex items-center justify-between mb-2.5">
                        <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-red-300">
                          Jefes eliminados por tipo
                        </h3>
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                          Total: {bossTotalByCat.toLocaleString('es-ES')}
                        </span>
                      </div>
                      <div className="space-y-2 font-mono tabular-nums">
                        {BOSS_CATEGORY_META.map((b) => {
                          const count = s.bossKillsByType[b.id] || 0;
                          const pctShare = bossTotalByCat > 0 ? Math.round((count / bossTotalByCat) * 100) : 0;
                          return (
                            <div key={b.id}>
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="text-slate-200">{BOSS_NAMES[b.id]}</span>
                                <span className="text-slate-300">
                                  <strong className="text-white">{count.toLocaleString('es-ES')}</strong> · {pctShare}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-slate-900 border border-slate-800 overflow-hidden">
                                <div className={`h-full ${b.color}`} style={{ width: `${pctShare}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Maps completion breakdown */}
                  <div className="border border-slate-800 bg-[#0b1017] p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-lime-300">
                        Progreso por escenario
                      </h3>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {completedMapsCount}/{MAP_ORDER.length} completados
                      </span>
                    </div>
                    <div className="flex flex-col gap-2 font-mono tabular-nums">
                      {MAP_ORDER.map((mid) => {
                        const plays = s.mapPlays[mid] || 0;
                        const maxWave = s.mapMaxWave[mid] || 0;
                        const bosses = s.mapBossKills[mid] || 0;
                        const extracts = s.mapExtractions[mid] || 0;
                        const done = extracts > 0;
                        return (
                          <div
                            key={mid}
                            className={`border px-3 py-2.5 flex items-center justify-between gap-3 ${
                              done
                                ? 'border-lime-500/60 bg-lime-950/20'
                                : 'border-slate-800 bg-[#0f1621]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-white truncate">
                                  {MAPS[mid].name}
                                </span>
                                {done && <Check className="w-3.5 h-3.5 text-lime-400 shrink-0" />}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {plays} part. · Oleada máx. {maxWave} · {bosses} jefes
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div
                                className={`text-[10px] uppercase tracking-wider font-bold ${
                                  done ? 'text-lime-300' : 'text-slate-500'
                                }`}
                              >
                                {done ? 'Completado' : 'Pendiente'}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {extracts} {extracts === 1 ? 'extracción' : 'extracciones'}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Additional Career Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
                  {[
                    ['Logros desbloqueados', `${unlockedCount} / ${ALL_ACHIEVEMENTS.length}`],
                    ['Oleada máxima', String(s.maxWaveReached)],
                    ['Armas descubiertas', `${s.weaponsOwnedEver.length} / 40`],
                    ['Defensas desplegadas', s.defensesPlacedTotal.toLocaleString('es-ES')],
                    ['Bajas con defensas', s.defenseKills.toLocaleString('es-ES')],
                    ['Aliados revividos', s.revivesTotal.toLocaleString('es-ES')],
                    ['Giros de Caja', s.mysteryBoxSpins.toLocaleString('es-ES')],
                    ['Racha máxima', `x${s.maxCombo}`],
                  ].map(([label, val]) => (
                    <div key={label} className="border border-slate-800 bg-[#0b1017] p-3">
                      <div className="text-[10px] uppercase tracking-[0.1em] text-slate-400">{label}</div>
                      <div className="text-base font-bold text-white mt-0.5">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
