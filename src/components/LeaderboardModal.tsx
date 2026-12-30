import React, { useEffect, useRef, useState } from 'react';
import { Crown, Flame, RefreshCw, Skull, Target, Trophy, Upload, X, ShieldCheck } from 'lucide-react';
import {
  CLASSES,
  type LeaderboardEntry,
  type LeaderboardSort,
  type PlayerClassId,
} from '../../shared/features.ts';
import { DEFAULT_APPEARANCE, sanitizeAppearance, type PlayerAppearance } from '../../shared/cosmetics.ts';
import { drawSurvivorPreview } from '../game/sprites.ts';
import {
  IS_STANDALONE,
  localLeaderboardList,
  localLeaderboardSubmit,
} from '../game/localTransport.ts';

interface LeaderboardModalProps {
  open: boolean;
  onClose: () => void;
  playerName: string;
  playerClass: PlayerClassId;
  appearance: PlayerAppearance;
  maxWave: number;
  nightmareKills: number;
  cleanExtractions: number;
  totalKills: number;
  highScore: number;
  hordeMaxWave?: number;
  hordeHighScore?: number;
  hordeKills?: number;
  initialSection?: 'global' | 'horde';
}

function AvatarThumb({ appearance }: { appearance: LeaderboardEntry['appearance'] }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawSurvivorPreview(
      ctx,
      canvas.width / 2,
      canvas.height / 2 + 6,
      1.15,
      0,
      'pistol',
      sanitizeAppearance(appearance),
      0,
      false,
      'front'
    );
  }, [appearance]);

  return (
    <canvas
      ref={ref}
      width={44}
      height={48}
      className="h-11 w-10 shrink-0 border border-slate-700 bg-[#090d14]"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export function LeaderboardModal({
  open,
  onClose,
  playerName,
  playerClass,
  appearance,
  maxWave,
  nightmareKills,
  cleanExtractions,
  totalKills,
  highScore,
  hordeMaxWave = 0,
  hordeHighScore = 0,
  hordeKills = 0,
  initialSection = 'global',
}: LeaderboardModalProps) {
  const [section, setSection] = useState<'global' | 'horde'>(initialSection);
  const [sort, setSort] = useState<LeaderboardSort>(
    initialSection === 'horde' ? 'hordeMaxWave' : 'maxWave'
  );
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSection(initialSection);
    setSort(initialSection === 'horde' ? 'hordeMaxWave' : 'maxWave');
  }, [open, initialSection]);

  const fetchList = async (sortBy: LeaderboardSort) => {
    setLoading(true);
    setStatusMsg(null);
    if (IS_STANDALONE) {
      setEntries(localLeaderboardList(sortBy));
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`/api/leaderboard?sort=${sortBy}`);
      if (!res.ok) throw new Error('Error de red');
      const data = (await res.json()) as { entries: LeaderboardEntry[] };
      setEntries(Array.isArray(data.entries) ? data.entries : []);
    } catch {
      setStatusMsg('No se pudo cargar la clasificación.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    fetchList(sort);
  }, [open, sort]);

  const handleSubmit = async () => {
    const cleanName = playerName.trim() || 'Cazador';
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const app = sanitizeAppearance(appearance ?? DEFAULT_APPEARANCE);
      const payload = {
        id: cleanName.toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
        name: cleanName,
        playerClass,
        maxWave,
        nightmareKills,
        cleanExtractions,
        totalKills,
        highScore,
        hordeMaxWave,
        hordeHighScore,
        hordeKills,
        appearance: {
          hat: app.hat,
          vest: app.vest,
          shirt: app.shirt,
          pants: app.pants,
          shoes: app.shoes,
          hair: app.hair,
          glasses: app.glasses,
          gloves: app.gloves,
          legendary: app.legendary,
        },
      };
      if (IS_STANDALONE) {
        const saved = localLeaderboardSubmit(payload);
        if (!saved) throw new Error('Error');
        setStatusMsg('¡Récord guardado en tu ranking local!');
        await fetchList(sort);
        return;
      }
      const res = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Error');
      setStatusMsg('¡Récord publicado en el ranking!');
      await fetchList(sort);
    } catch {
      setStatusMsg('No se pudo enviar tu récord.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-[min(88vh,680px)] w-[min(96vw,820px)] flex-col border border-slate-700 bg-[#0c1017] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0d131c] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Crown className="h-5 w-5 text-amber-400" />
            <h2
              className="text-lg font-bold tracking-wide text-amber-300"
              style={{ fontFamily: "'Pixelify Sans', sans-serif" }}
            >
              Clasificación Global
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-1.5 border border-emerald-400/70 bg-emerald-950/60 px-2.5 py-1 text-xs font-bold text-emerald-200 hover:bg-emerald-900/80 disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              {submitting ? 'Enviando...' : 'Publicar mi récord'}
            </button>
            <button
              type="button"
              onClick={() => fetchList(sort)}
              className="border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-amber-400 cursor-pointer"
              title="Actualizar"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:border-amber-400 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Cerrar
            </button>
          </div>
        </div>

        {/* Section switcher */}
        <div className="flex items-center gap-2 border-b border-slate-800 bg-[#0d131c] px-4 py-2">
          <button
            type="button"
            onClick={() => {
              setSection('global');
              setSort('maxWave');
            }}
            className={`flex items-center gap-1.5 border px-3 py-1 text-xs font-bold cursor-pointer ${
              section === 'global'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:border-slate-500'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Ranking General
          </button>
          <button
            type="button"
            onClick={() => {
              setSection('horde');
              setSort('hordeMaxWave');
            }}
            className={`flex items-center gap-1.5 border px-3 py-1 text-xs font-bold cursor-pointer ${
              section === 'horde'
                ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:border-slate-500'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Horda Sin Fin
          </button>
          {section === 'horde' && (
            <span className="ml-auto hidden sm:inline text-[11px] text-rose-200/80 font-mono tabular-nums">
              Tu marca: O{hordeMaxWave} · {hordeHighScore.toLocaleString('es-ES')} pts · {hordeKills.toLocaleString('es-ES')} bajas
            </span>
          )}
        </div>

        {/* Sort tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#0f141c] px-4 py-2">
          {(section === 'horde'
            ? ([
                ['hordeMaxWave', 'Oleada Horda', Flame],
                ['hordeHighScore', 'Puntos Horda', Crown],
                ['hordeKills', 'Bajas Horda', Target],
              ] as const)
            : ([
                ['maxWave', 'Oleada más alta', Trophy],
                ['nightmareKills', 'Bajas Pesadilla', Skull],
                ['cleanExtractions', 'Extracciones Limpias', ShieldCheck],
              ] as const)
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSort(id)}
              className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                sort === id
                  ? section === 'horde'
                    ? 'border-rose-400 bg-rose-950/60 text-rose-200'
                    : 'border-amber-400 bg-amber-950/60 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
          {statusMsg && (
            <span className="ml-auto text-xs text-lime-300 font-semibold">{statusMsg}</span>
          )}
        </div>

        {/* Entries list */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {loading && entries.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              Cargando ranking...
            </div>
          ) : (() => {
            const visibleEntries =
              section === 'horde'
                ? entries.filter(
                    (e) =>
                      (e.hordeMaxWave || 0) > 0 ||
                      (e.hordeHighScore || 0) > 0 ||
                      (e.hordeKills || 0) > 0
                  )
                : entries;
            if (visibleEntries.length === 0) {
              return (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-slate-400">
                  {section === 'horde' ? (
                    <>
                      <Flame className="h-8 w-8 text-rose-500/60" />
                      <p>Aún no hay récords en Horda Sin Fin.</p>
                      <p className="text-slate-500">Sobrevive a oleadas con mutaciones y pulsa «Publicar mi récord».</p>
                    </>
                  ) : (
                    <>
                      <Crown className="h-8 w-8 text-slate-600" />
                      <p>Aún no hay récords registrados en este servidor.</p>
                      <p className="text-slate-500">Pulsa «Publicar mi récord» para aparecer primero con tu personaje.</p>
                    </>
                  )}
                </div>
              );
            }
            return (
              <div className="space-y-1.5">
                {visibleEntries.map((e, idx) => {
                  const cls = CLASSES[e.playerClass] || CLASSES.asalto;
                  const rankColor =
                    idx === 0
                      ? 'text-amber-300 border-amber-400/70 bg-amber-950/30'
                      : idx === 1
                        ? 'text-slate-200 border-slate-400/60 bg-slate-900/80'
                        : idx === 2
                          ? 'text-orange-300 border-orange-500/50 bg-orange-950/20'
                          : 'text-slate-400 border-slate-800 bg-[#0f141c]';
                  return (
                    <div
                      key={e.id}
                      className={`flex items-center gap-3 border px-3 py-2 ${rankColor}`}
                    >
                      <span className="w-7 text-center font-mono text-sm font-bold tabular-nums">
                        #{idx + 1}
                      </span>
                      <AvatarThumb appearance={e.appearance} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-slate-100">
                            {e.name}
                          </span>
                          <span
                            className="border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] font-bold uppercase"
                            style={{ color: cls.color }}
                          >
                            {cls.name}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                          {section === 'horde' ? (
                            <>
                              Mejor oleada Horda: {e.hordeMaxWave || 0} · Bajas totales:{' '}
                              {e.totalKills.toLocaleString('es-ES')}
                            </>
                          ) : (
                            <>
                              Bajas totales: {e.totalKills.toLocaleString('es-ES')} · Récord pts:{' '}
                              {e.highScore.toLocaleString('es-ES')}
                            </>
                          )}
                        </div>
                      </div>
                      {section === 'horde' ? (
                        <div className="grid grid-cols-3 gap-3 text-right font-mono tabular-nums">
                          <div>
                            <div className="text-[10px] text-slate-500">OLEADA</div>
                            <div className={`text-sm font-bold ${sort === 'hordeMaxWave' ? 'text-rose-300' : 'text-slate-200'}`}>
                              {e.hordeMaxWave || 0}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500">PUNTOS</div>
                            <div className={`text-sm font-bold ${sort === 'hordeHighScore' ? 'text-amber-300' : 'text-slate-200'}`}>
                              {(e.hordeHighScore || 0).toLocaleString('es-ES')}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500">BAJAS</div>
                            <div className={`text-sm font-bold ${sort === 'hordeKills' ? 'text-lime-300' : 'text-slate-200'}`}>
                              {(e.hordeKills || 0).toLocaleString('es-ES')}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-3 text-right font-mono tabular-nums">
                          <div>
                            <div className="text-[10px] text-slate-500">OLEADA</div>
                            <div className={`text-sm font-bold ${sort === 'maxWave' ? 'text-amber-300' : 'text-slate-200'}`}>
                              {e.maxWave}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500">PESADILLA</div>
                            <div className={`text-sm font-bold ${sort === 'nightmareKills' ? 'text-rose-300' : 'text-slate-200'}`}>
                              {e.nightmareKills.toLocaleString('es-ES')}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500">EXT.</div>
                            <div className={`text-sm font-bold ${sort === 'cleanExtractions' ? 'text-emerald-300' : 'text-slate-200'}`}>
                              {e.cleanExtractions}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
