import { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Crosshair,
  Shield,
  Skull,
  Target,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  WEAPON_CATEGORY_LABELS,
  WEAPON_LIST,
  type WeaponCategory,
} from '../../shared/catalog.ts';
import { MAPS, MAP_ORDER, type MapId } from '../../shared/types.ts';
import type { MatchHistoryEntry } from '../../shared/achievements.ts';
import type { ProgressionView } from '../game/progression.ts';

type StatsTab = 'charts' | 'weapons' | 'history';
type HistoryFilter = 'victory' | 'all' | 'game_over';

const WEAPON_CATEGORY_ORDER: WeaponCategory[] = [
  'pistol',
  'shotgun',
  'smg',
  'assault',
  'sniper',
  'heavy',
  'special',
];

const CATEGORY_COLORS: Record<WeaponCategory, string> = {
  pistol: '#94a3b8',
  shotgun: '#f59e0b',
  smg: '#38bdf8',
  assault: '#84cc16',
  sniper: '#c084fc',
  heavy: '#f87171',
  special: '#2dd4bf',
};

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

function formatDateTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

interface AdvancedStatsModalProps {
  open: boolean;
  view: ProgressionView;
  onClose: () => void;
}

export function AdvancedStatsModal({ open, view, onClose }: AdvancedStatsModalProps) {
  const [tab, setTab] = useState<StatsTab>('charts');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('victory');
  const [mapFilter, setMapFilter] = useState<MapId | 'all'>('all');
  const [onlyNightmare, setOnlyNightmare] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const s = view.stats;
  const history: MatchHistoryEntry[] = useMemo(
    () => (Array.isArray(s.matchHistory) ? s.matchHistory : []),
    [s.matchHistory]
  );

  // Per-weapon-category accuracy & kills aggregation
  const categoryRows = useMemo(() => {
    return WEAPON_CATEGORY_ORDER.map((cat) => {
      const fired = Math.max(0, Math.floor(s.shotsFiredByCategory?.[cat] || 0));
      const hit = Math.min(fired, Math.max(0, Math.floor(s.shotsHitByCategory?.[cat] || 0)));
      const accuracy = fired > 0 ? (hit / fired) * 100 : 0;

      const catWeapons = WEAPON_LIST.filter((w) => w.category === cat);
      let kills = 0;
      let topWeaponName = '—';
      let topWeaponKills = 0;
      for (const w of catWeapons) {
        const wk = s.weaponKills[w.id] || 0;
        kills += wk;
        if (wk > topWeaponKills) {
          topWeaponKills = wk;
          topWeaponName = w.name;
        }
      }

      return {
        category: cat,
        label: WEAPON_CATEGORY_LABELS[cat],
        color: CATEGORY_COLORS[cat],
        fired,
        hit,
        accuracy,
        kills,
        topWeaponName,
        topWeaponKills,
      };
    });
  }, [s.shotsFiredByCategory, s.shotsHitByCategory, s.weaponKills]);

  const bestAccCat = useMemo(() => {
    const withShots = categoryRows.filter((r) => r.fired >= 5);
    if (withShots.length === 0) return categoryRows.find((r) => r.fired > 0) || null;
    return withShots.reduce((best, cur) => (cur.accuracy > best.accuracy ? cur : best));
  }, [categoryRows]);

  const topKillsCat = useMemo(() => {
    const withKills = categoryRows.filter((r) => r.kills > 0);
    if (withKills.length === 0) return null;
    return withKills.reduce((best, cur) => (cur.kills > best.kills ? cur : best));
  }, [categoryRows]);

  // Filtered match history
  const filteredHistory = useMemo(() => {
    return history.filter((entry) => {
      if (historyFilter === 'victory' && entry.result !== 'victory') return false;
      if (historyFilter === 'game_over' && entry.result !== 'game_over') return false;
      if (mapFilter !== 'all' && entry.mapId !== mapFilter) return false;
      if (onlyNightmare && !entry.nightmare) return false;
      return true;
    });
  }, [history, historyFilter, mapFilter, onlyNightmare]);

  // Chronological recent matches for performance charts (oldest -> newest)
  const chartSeries = useMemo(() => {
    return history.slice(0, 16).reverse();
  }, [history]);

  const victoriesCount = useMemo(
    () => Math.max(s.extractionsCompleted, history.filter((h) => h.result === 'victory').length),
    [s.extractionsCompleted, history]
  );

  const bestScore = useMemo(() => {
    return history.reduce((max, h) => Math.max(max, h.score), 0);
  }, [history]);

  const winRate =
    s.matchesPlayed > 0 ? Math.min(100, Math.round((victoriesCount / s.matchesPlayed) * 100)) : 0;

  const globalAccPct =
    s.shotsFired > 0 ? Math.min(100, (Math.min(s.shotsFired, s.shotsHit) / s.shotsFired) * 100) : 0;

  const favoriteMapId = useMemo(() => {
    let best: MapId | null = null;
    let maxPlays = 0;
    for (const mid of MAP_ORDER) {
      const p = s.mapPlays[mid] || 0;
      if (p > maxPlays) {
        maxPlays = p;
        best = mid;
      }
    }
    return best;
  }, [s.mapPlays]);

  if (!open) return null;

  // SVG dimensions for dual performance chart
  const cw = 680;
  const ch = 190;
  const padL = 46;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = cw - padL - padR;
  const innerH = ch - padT - padB;

  const maxKills = Math.max(10, ...chartSeries.map((d) => d.kills));
  const maxScore = Math.max(500, ...chartSeries.map((d) => d.score));
  const xFor = (i: number) =>
    chartSeries.length <= 1 ? padL + innerW / 2 : padL + (i / (chartSeries.length - 1)) * innerW;
  const yKills = (v: number) => padT + innerH - (v / maxKills) * innerH;
  const yScore = (v: number) => padT + innerH - (v / maxScore) * innerH;

  const killsPoints = chartSeries.map((d, i) => `${xFor(i)},${yKills(d.kills)}`).join(' ');
  const scorePoints = chartSeries.map((d, i) => `${xFor(i)},${yScore(d.score)}`).join(' ');
  const killsArea =
    chartSeries.length > 1
      ? `${padL},${padT + innerH} ${killsPoints} ${xFor(chartSeries.length - 1)},${padT + innerH}`
      : '';

  const hoveredEntry =
    hoveredIdx !== null && chartSeries[hoveredIdx] ? chartSeries[hoveredIdx] : null;

  const mapMaxWavePeak = Math.max(
    4,
    ...MAP_ORDER.map((mid) => s.mapMaxWave[mid] || 0)
  );
  const mapMaxWinsPeak = Math.max(
    1,
    ...MAP_ORDER.map((mid) => s.mapExtractions[mid] || 0)
  );

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/82 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-[#0b1119] border-2 border-sky-400/80 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-[#080d14] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BarChart3 className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2
                className="text-xl sm:text-2xl font-bold text-white leading-none tracking-wide"
                style={{ fontFamily: "'Pixelify Sans', monospace" }}
              >
                ESTADÍSTICAS AVANZADAS
              </h2>
              <div className="text-[11px] font-mono text-slate-400 tabular-nums mt-1">
                Nv. {view.levelInfo.level} · {view.levelInfo.rank} · {history.length} partidas registradas
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar estadísticas avanzadas"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-slate-700 bg-slate-900 hover:border-sky-400 text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            Volver al perfil
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-5 py-2 border-b border-slate-800 bg-[#0a0f17] flex flex-wrap items-center gap-2">
          {(
            [
              ['charts', 'Gráficos de rendimiento', TrendingUp],
              ['weapons', 'Precisión por arma', Crosshair],
              ['history', `Historial de ganadas (${history.filter((h) => h.result === 'victory').length})`, Trophy],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider border flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'border-sky-400 bg-sky-400/15 text-sky-200'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* ---------------- CHARTS TAB ---------------- */}
          {tab === 'charts' && (
            <div className="flex flex-col gap-5">
              {/* Top KPI Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono tabular-nums">
                <div className="border border-lime-500/40 bg-[#0c140f] p-3">
                  <div className="text-[10px] uppercase text-lime-300">Ganadas</div>
                  <div className="text-xl font-bold text-white mt-1">{victoriesCount}</div>
                </div>
                <div className="border border-amber-500/40 bg-[#14110b] p-3">
                  <div className="text-[10px] uppercase text-amber-300">% Victoria</div>
                  <div className="text-xl font-bold text-white mt-1">{winRate}%</div>
                </div>
                <div className="border border-sky-500/40 bg-[#0b131d] p-3">
                  <div className="text-[10px] uppercase text-sky-300">Precisión</div>
                  <div className="text-xl font-bold text-white mt-1">{globalAccPct.toFixed(1)}%</div>
                </div>
                <div className="border border-red-500/40 bg-[#140d0f] p-3">
                  <div className="text-[10px] uppercase text-red-300">Récord bajas</div>
                  <div className="text-xl font-bold text-white mt-1">{s.maxKillsInMatch}</div>
                </div>
                <div className="border border-purple-500/40 bg-[#120e1a] p-3">
                  <div className="text-[10px] uppercase text-purple-300">Mejor puntaje</div>
                  <div className="text-xl font-bold text-white mt-1">{bestScore.toLocaleString('es-ES')}</div>
                </div>
                <div className="border border-slate-700 bg-[#0f1621] p-3">
                  <div className="text-[10px] uppercase text-slate-400">Mapa favorito</div>
                  <div className="text-xs font-bold text-white mt-1.5 truncate">
                    {favoriteMapId ? MAPS[favoriteMapId].name : '—'}
                  </div>
                </div>
              </div>

              {/* Dual-series Line Chart: Kills & Score */}
              <div className="border border-slate-800 bg-[#090e15] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-sky-300">
                      Evolución de bajas y puntuación (últimas {chartSeries.length} partidas)
                    </h3>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5 h-4 tabular-nums">
                      {hoveredEntry ? (
                        <span>
                          {MAPS[hoveredEntry.mapId].name} · {hoveredEntry.result === 'victory' ? 'Victoria' : 'Derrota'}
                          {hoveredEntry.nightmare ? ' · Pesadilla' : ''} ·{' '}
                          <strong className="text-lime-300">{hoveredEntry.kills} bajas</strong> ·{' '}
                          <strong className="text-amber-300">{hoveredEntry.score.toLocaleString('es-ES')} pts</strong> ·{' '}
                          {hoveredEntry.accuracyPct.toFixed(1)}% prec.
                        </span>
                      ) : chartSeries.length > 0 ? (
                        'Pasa el cursor sobre los puntos para inspeccionar cada partida.'
                      ) : (
                        'Juega una partida completa para generar tu curva de rendimiento.'
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-mono">
                    <span className="flex items-center gap-1.5 text-lime-300">
                      <span className="inline-block w-2.5 h-0.5 bg-lime-400" /> Bajas
                    </span>
                    <span className="flex items-center gap-1.5 text-amber-300">
                      <span className="inline-block w-2.5 h-0.5 bg-amber-400" /> Puntuación
                    </span>
                    <span className="flex items-center gap-1.5 text-red-300">
                      <span className="inline-block w-2 h-2 border border-red-400 bg-red-500/40" /> Pesadilla
                    </span>
                  </div>
                </div>

                {chartSeries.length === 0 ? (
                  <div className="h-44 border border-dashed border-slate-800 flex items-center justify-center text-xs font-mono text-slate-500">
                    Sin partidas finalizadas todavía.
                  </div>
                ) : (
                  <svg viewBox={`0 0 ${cw} ${ch}`} className="w-full h-48 overflow-visible">
                    {[0, 0.25, 0.5, 0.75, 1].map((r) => {
                      const y = padT + innerH * r;
                      const labelVal = Math.round(maxKills * (1 - r));
                      return (
                        <g key={r}>
                          <line x1={padL} y1={y} x2={cw - padR} y2={y} stroke="#1e293b" strokeWidth="1" />
                          <text x={padL - 6} y={y + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                            {labelVal}
                          </text>
                        </g>
                      );
                    })}
                    {killsArea && <polygon points={killsArea} fill="rgba(132,204,22,0.12)" />}
                    {chartSeries.length > 1 && (
                      <>
                        <polyline points={scorePoints} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
                        <polyline points={killsPoints} fill="none" stroke="#84cc16" strokeWidth="2.5" />
                      </>
                    )}
                    {chartSeries.map((d, i) => {
                      const cx = xFor(i);
                      const cyK = yKills(d.kills);
                      const cyS = yScore(d.score);
                      const isActive = hoveredIdx === i;
                      return (
                        <g
                          key={d.id}
                          onMouseEnter={() => setHoveredIdx(i)}
                          onMouseLeave={() => setHoveredIdx(null)}
                          className="cursor-pointer"
                        >
                          <rect x={cx - 12} y={padT} width={24} height={innerH + 14} fill="transparent" />
                          <circle
                            cx={cx}
                            cy={cyS}
                            r={isActive ? 4.5 : 3}
                            fill="#fbbf24"
                            stroke="#0b1119"
                            strokeWidth="1"
                          />
                          <circle
                            cx={cx}
                            cy={cyK}
                            r={isActive ? 5.5 : 4}
                            fill={d.nightmare ? '#ef4444' : d.result === 'victory' ? '#84cc16' : '#38bdf8'}
                            stroke={isActive ? '#ffffff' : '#0b1119'}
                            strokeWidth={isActive ? 1.5 : 1}
                          />
                          <text x={cx} y={ch - 8} textAnchor="middle" fill="#64748b" fontSize="8.5" fontFamily="monospace">
                            O{d.wave}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                )}
              </div>

              {/* Lower 2-column charts: Match Accuracy & Map Performance */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Per-match accuracy bars */}
                <div className="border border-slate-800 bg-[#090e15] p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-amber-300">
                      Precisión por partida (%)
                    </h3>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                      Media global: {globalAccPct.toFixed(1)}%
                    </span>
                  </div>
                  {chartSeries.length === 0 ? (
                    <div className="h-36 border border-dashed border-slate-800 flex items-center justify-center text-xs font-mono text-slate-500">
                      Sin datos aún.
                    </div>
                  ) : (
                    <div className="relative h-40 pt-3 flex items-end gap-1.5 border-b border-slate-800 px-1">
                      <div
                        className="pointer-events-none absolute inset-x-0 border-t border-dashed border-amber-400/60"
                        style={{ bottom: `${Math.min(100, globalAccPct)}%` }}
                      />
                      {chartSeries.map((d) => {
                        const h = Math.max(4, Math.min(100, d.accuracyPct));
                        return (
                          <div
                            key={d.id}
                            title={`${MAPS[d.mapId].name}: ${d.accuracyPct.toFixed(1)}% (${d.result === 'victory' ? 'Victoria' : 'Derrota'})`}
                            className="flex-1 flex flex-col items-center justify-end h-full min-w-[10px]"
                          >
                            <div className="text-[8px] font-mono text-slate-400 tabular-nums mb-0.5 hidden sm:block">
                              {Math.round(d.accuracyPct)}
                            </div>
                            <div
                              className={`w-full transition-all ${
                                d.result === 'victory'
                                  ? 'bg-lime-400/85'
                                  : d.nightmare
                                  ? 'bg-red-500/80'
                                  : 'bg-sky-400/75'
                              }`}
                              style={{ height: `${h}%` }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Map performance comparison */}
                <div className="border border-slate-800 bg-[#090e15] p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-lime-300">
                      Rendimiento por escenario
                    </h3>
                    <div className="flex items-center gap-2 text-[10px] font-mono">
                      <span className="text-amber-300">Oleada máx.</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-lime-300">Victorias</span>
                    </div>
                  </div>
                  <div className="space-y-2.5 font-mono tabular-nums">
                    {MAP_ORDER.map((mid) => {
                      const wave = s.mapMaxWave[mid] || 0;
                      const wins = s.mapExtractions[mid] || 0;
                      const wPct = Math.round((wave / mapMaxWavePeak) * 100);
                      const vPct = wins > 0 ? Math.max(8, Math.round((wins / mapMaxWinsPeak) * 100)) : 0;
                      return (
                        <div key={mid} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-200 truncate">{MAPS[mid].name}</span>
                            <span className="text-slate-400 shrink-0">
                              O{wave} · <strong className="text-lime-300">{wins}V</strong>
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="h-1.5 bg-slate-900 border border-slate-800 overflow-hidden">
                              <div className="h-full bg-amber-400" style={{ width: `${wPct}%` }} />
                            </div>
                            <div className="h-1.5 bg-slate-900 border border-slate-800 overflow-hidden">
                              <div className="h-full bg-lime-400" style={{ width: `${vPct}%` }} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------------- WEAPON ACCURACY TAB ---------------- */}
          {tab === 'weapons' && (
            <div className="flex flex-col gap-5">
              {/* Highlight cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono tabular-nums">
                <div className="border border-amber-500/40 bg-[#14110b] p-3.5">
                  <div className="flex items-center justify-between text-[10px] uppercase text-amber-300">
                    <span>Precisión global</span>
                    <Crosshair className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-2xl font-bold text-white mt-1">{globalAccPct.toFixed(1)}%</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {s.shotsHit.toLocaleString('es-ES')} / {s.shotsFired.toLocaleString('es-ES')} disparos
                  </div>
                </div>
                <div className="border border-sky-500/40 bg-[#0b131d] p-3.5">
                  <div className="flex items-center justify-between text-[10px] uppercase text-sky-300">
                    <span>Tipo más preciso</span>
                    <Target className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-lg font-bold text-white mt-1 truncate">
                    {bestAccCat ? bestAccCat.label : '—'}
                  </div>
                  <div className="text-[11px] text-sky-300 mt-0.5">
                    {bestAccCat ? `${bestAccCat.accuracy.toFixed(1)}% de impacto` : 'Dispara en partida'}
                  </div>
                </div>
                <div className="border border-lime-500/40 bg-[#0c140f] p-3.5">
                  <div className="flex items-center justify-between text-[10px] uppercase text-lime-300">
                    <span>Tipo más letal</span>
                    <Skull className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-lg font-bold text-white mt-1 truncate">
                    {topKillsCat ? topKillsCat.label : '—'}
                  </div>
                  <div className="text-[11px] text-lime-300 mt-0.5">
                    {topKillsCat ? `${topKillsCat.kills.toLocaleString('es-ES')} eliminaciones` : 'Sin bajas aún'}
                  </div>
                </div>
              </div>

              {/* Comparative bar chart */}
              <div className="border border-slate-800 bg-[#090e15] p-4">
                <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-amber-300 mb-3">
                  Comparativa de precisión por tipo de arma
                </h3>
                <div className="space-y-3 font-mono tabular-nums">
                  {categoryRows.map((row) => (
                    <div key={row.category}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-slate-200 flex items-center gap-2">
                          <span className="inline-block w-2.5 h-2.5" style={{ backgroundColor: row.color }} />
                          {row.label}
                        </span>
                        <span className="text-slate-300">
                          <strong className="text-white">{row.accuracy.toFixed(1)}%</strong>{' '}
                          <span className="text-slate-500">
                            ({row.hit.toLocaleString('es-ES')}/{row.fired.toLocaleString('es-ES')})
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-900 border border-slate-800 overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{ width: `${Math.min(100, row.accuracy)}%`, backgroundColor: row.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detailed Table */}
              <div className="border border-slate-800 bg-[#090e15] overflow-x-auto">
                <table className="w-full text-left font-mono text-xs tabular-nums">
                  <thead className="border-b border-slate-800 bg-[#0d141e] text-[10px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-3.5 py-2.5">Categoría</th>
                      <th className="px-3 py-2.5 text-right">Impactos</th>
                      <th className="px-3 py-2.5 text-right">Disparos</th>
                      <th className="px-3 py-2.5 text-right">Precisión</th>
                      <th className="px-3 py-2.5 text-right">Bajas</th>
                      <th className="px-3.5 py-2.5">Arma líder</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {categoryRows.map((row) => (
                      <tr key={row.category} className="hover:bg-slate-900/60">
                        <td className="px-3.5 py-2.5 font-bold text-slate-100">{row.label}</td>
                        <td className="px-3 py-2.5 text-right text-slate-300">{row.hit.toLocaleString('es-ES')}</td>
                        <td className="px-3 py-2.5 text-right text-slate-400">{row.fired.toLocaleString('es-ES')}</td>
                        <td className="px-3 py-2.5 text-right font-bold" style={{ color: row.fired > 0 ? row.color : '#64748b' }}>
                          {row.fired > 0 ? `${row.accuracy.toFixed(1)}%` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right text-lime-300">{row.kills.toLocaleString('es-ES')}</td>
                        <td className="px-3.5 py-2.5 text-slate-300 truncate max-w-[180px]">
                          {row.topWeaponKills > 0 ? `${row.topWeaponName} (${row.topWeaponKills})` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] font-mono text-slate-500">
                Nota: El desglose por tipo de arma se actualiza en tiempo real con cada disparo e impacto desde esta versión.
              </p>
            </div>
          )}

          {/* ---------------- MATCH HISTORY TAB ---------------- */}
          {tab === 'history' && (
            <div className="flex flex-col gap-4">
              {/* Filters */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['victory', 'Solo ganadas'],
                      ['all', 'Todas'],
                      ['game_over', 'Derrotas'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setHistoryFilter(key)}
                      className={`px-2.5 py-1.5 text-[11px] font-mono uppercase border cursor-pointer ${
                        historyFilter === key
                          ? 'border-lime-400 bg-lime-400/15 text-lime-200'
                          : 'border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setOnlyNightmare((v) => !v)}
                    className={`px-2.5 py-1.5 text-[11px] font-mono uppercase border flex items-center gap-1 cursor-pointer ${
                      onlyNightmare
                        ? 'border-red-500 bg-red-950/60 text-red-200'
                        : 'border-slate-700 text-slate-400 hover:border-red-500/50'
                    }`}
                  >
                    <Skull className="w-3 h-3" />
                    Pesadilla
                  </button>
                </div>

                <select
                  value={mapFilter}
                  onChange={(e) => setMapFilter(e.target.value as MapId | 'all')}
                  className="border border-slate-700 bg-[#090d13] px-2.5 py-1.5 text-xs font-mono text-slate-200 focus:border-sky-400 focus:outline-none"
                >
                  <option value="all">Todos los escenarios</option>
                  {MAP_ORDER.map((mid) => (
                    <option key={mid} value={mid}>
                      {MAPS[mid].name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Match List */}
              {filteredHistory.length === 0 ? (
                <div className="border border-dashed border-slate-800 bg-[#090e15] py-12 px-4 text-center">
                  <Shield className="w-7 h-7 text-slate-600 mx-auto mb-2" />
                  <div className="text-sm font-mono text-slate-300">
                    {historyFilter === 'victory'
                      ? 'Aún no hay partidas ganadas registradas con estos filtros.'
                      : 'No hay partidas registradas con estos filtros.'}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-1">
                    Completa una extracción para añadir la victoria al historial permanente de este navegador.
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2 font-mono tabular-nums">
                  {filteredHistory.map((m) => {
                    const isWin = m.result === 'victory';
                    return (
                      <div
                        key={m.id}
                        className={`border px-3.5 py-3 flex flex-wrap items-center justify-between gap-3 ${
                          isWin
                            ? 'border-lime-500/50 bg-lime-950/15'
                            : 'border-slate-800 bg-[#0f1621]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-bold uppercase border ${
                                isWin
                                  ? 'border-lime-400 bg-lime-500/20 text-lime-200'
                                  : 'border-red-500/60 bg-red-950/60 text-red-300'
                              }`}
                            >
                              {isWin ? 'Victoria' : 'Derrota'}
                            </span>
                            <span className="text-sm font-bold text-white">{MAPS[m.mapId]?.name || m.mapId}</span>
                            {m.nightmare && (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold border border-red-500/70 bg-red-950/70 text-red-300">
                                PESADILLA ×2
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap items-center gap-x-2.5">
                            <span>
                              {m.mode === 'extraction'
                                ? 'Extracción'
                                : m.mode === 'campaign'
                                ? 'Campaña'
                                : m.mode === 'horde'
                                ? 'Horda Sin Fin'
                                : 'Supervivencia'}
                            </span>
                            <span>·</span>
                            <span>Oleada {m.wave}</span>
                            <span>·</span>
                            <span>{m.playersCount} {m.playersCount === 1 ? 'jugador' : 'jugadores'}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {formatDuration(m.durationSeconds)}
                            </span>
                            <span>·</span>
                            <span>{formatDateTime(m.endedAt)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-right shrink-0">
                          <div>
                            <div className="text-[10px] text-slate-400 uppercase">Bajas</div>
                            <div className="text-sm font-bold text-white">{m.kills}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400 uppercase">Jefes</div>
                            <div className="text-sm font-bold text-red-300">{m.bossKills}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-400 uppercase">Prec.</div>
                            <div className="text-sm font-bold text-amber-300">{m.accuracyPct.toFixed(1)}%</div>
                          </div>
                          <div className="min-w-[74px]">
                            <div className="text-[10px] text-slate-400 uppercase">Puntos</div>
                            <div className="text-sm font-bold text-lime-300">{m.score.toLocaleString('es-ES')}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
