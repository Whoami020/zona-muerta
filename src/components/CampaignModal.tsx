import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Film,
  Lock,
  Plane,
  Play,
  Skull,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  CAMPAIGN_CHAPTERS,
  CAMPAIGN_CINEMATICS,
  type CampaignProgress,
  type CinematicDef,
  type CinematicSceneId,
} from '../../shared/campaign.ts';
import type { PlayerAppearance } from '../../shared/cosmetics.ts';
import { BOSS_NAMES, MAPS } from '../../shared/types.ts';
import { SCENE_H, SCENE_W, renderCinematicScene } from './CinematicPlayer.tsx';

interface SceneThumbProps {
  scene: CinematicSceneId;
  appearance?: PlayerAppearance;
  locked?: boolean;
  className?: string;
}

function SceneThumb({ scene, appearance, locked = false, className = '' }: SceneThumbProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, SCENE_W, SCENE_H);
    renderCinematicScene(ctx, scene, 1.35, appearance);
    if (locked) {
      ctx.fillStyle = 'rgba(5, 8, 14, 0.72)';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    }
  }, [scene, appearance, locked]);

  return (
    <canvas
      ref={ref}
      width={SCENE_W}
      height={SCENE_H}
      className={className}
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

const KIND_LABELS: Record<CinematicDef['kind'], { label: string; color: string }> = {
  prologue: { label: 'PRÓLOGO', color: '#f59e0b' },
  intro: { label: 'INTRO', color: '#38bdf8' },
  boss: { label: 'JEFE', color: '#ef4444' },
  outro: { label: 'CIERRE', color: '#4ade80' },
  finale: { label: 'FINAL', color: '#facc15' },
};

type CampaignTab = 'chapters' | 'gallery';
type GalleryFilter = 'all' | 'unlocked' | 'boss' | 'story';

interface CampaignModalProps {
  open: boolean;
  progress: CampaignProgress;
  appearance?: PlayerAppearance;
  onClose: () => void;
  onStartChapter: (chapterId: number) => void;
  onWatchCinematic: (cinematicId: string) => void;
}

export function CampaignModal({
  open,
  progress,
  appearance,
  onClose,
  onStartChapter,
  onWatchCinematic,
}: CampaignModalProps) {
  const [tab, setTab] = useState<CampaignTab>('chapters');
  const [filter, setFilter] = useState<GalleryFilter>('all');

  if (!open) return null;

  const unlockedSet = new Set(progress.unlockedCinematics);
  const completedSet = new Set(progress.completedChapters);
  const totalStars = CAMPAIGN_CHAPTERS.reduce(
    (sum, ch) => sum + (progress.chapterBestStars[ch.id] || 0),
    0
  );
  const maxStars = CAMPAIGN_CHAPTERS.length * 3;

  const filteredCinematics = CAMPAIGN_CINEMATICS.filter((c) => {
    if (filter === 'unlocked') return unlockedSet.has(c.id);
    if (filter === 'boss') return c.kind === 'boss';
    if (filter === 'story') return c.kind !== 'boss';
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col border-2 border-amber-400/80 bg-[#0d131c] shadow-[0_0_60px_rgba(245,158,11,0.16)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#090e16] px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-amber-300" />
              <h2
                className="text-xl font-bold tracking-wide text-amber-300"
                style={{ fontFamily: "'Pixelify Sans', monospace" }}
              >
                MODO CAMPAÑA
              </h2>
              <span className="border border-amber-500/50 bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold text-amber-200 tabular-nums">
                {progress.completedChapters.length}/{CAMPAIGN_CHAPTERS.length} capítulos
              </span>
              <span className="border border-sky-500/50 bg-sky-950/60 px-2 py-0.5 text-[10px] font-bold text-sky-200 tabular-nums">
                {progress.unlockedCinematics.length}/{CAMPAIGN_CINEMATICS.length} cinemáticas
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 border border-yellow-500/40 bg-yellow-950/50 px-2 py-0.5 text-[10px] font-bold text-yellow-200 tabular-nums">
                <Star className="h-3 w-3 fill-yellow-300 text-yellow-300" />
                {totalStars}/{maxStars}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              6 capítulos de historia, jefes únicos y {CAMPAIGN_CINEMATICS.length} cinemáticas pixel art animadas.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onWatchCinematic('prologue')}
              className="flex items-center gap-1.5 border border-amber-400/70 bg-amber-950/60 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-900/70 cursor-pointer"
            >
              <Film className="h-3.5 w-3.5" />
              Ver Prólogo
            </button>
            <button
              type="button"
              onClick={onClose}
              className="border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-amber-400 hover:text-white cursor-pointer"
              aria-label="Cerrar campaña"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#0b1119] px-5 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('chapters')}
              className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                tab === 'chapters'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-950/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Capítulos (6)
            </button>
            <button
              type="button"
              onClick={() => setTab('gallery')}
              className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                tab === 'gallery'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-950/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              Galería de Cinemáticas ({CAMPAIGN_CINEMATICS.length})
            </button>
          </div>

          {tab === 'gallery' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'unlocked', label: 'Desbloqueadas' },
                  { id: 'story', label: 'Historia' },
                  { id: 'boss', label: 'Jefes' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                    filter === opt.id
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'chapters' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {CAMPAIGN_CHAPTERS.map((ch) => {
                const unlocked = ch.id <= progress.unlockedChapter;
                const completed = completedSet.has(ch.id);
                const stars = progress.chapterBestStars[ch.id] || 0;
                const bestScore = progress.chapterBestScores[ch.id] || 0;
                const mapInfo = MAPS[ch.mapId];
                const introUnlocked = unlocked || unlockedSet.has(ch.introCinematicId);

                return (
                  <div
                    key={ch.id}
                    className={`flex flex-col border bg-[#0b1118] transition ${
                      unlocked
                        ? 'border-slate-700 hover:border-amber-400/80'
                        : 'border-slate-800/80 opacity-75'
                    }`}
                    style={completed ? { borderColor: `${ch.accentColor}99` } : undefined}
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-video w-full overflow-hidden border-b border-slate-800 bg-black">
                      <SceneThumb
                        scene={ch.thumbnailScene}
                        appearance={appearance}
                        locked={!unlocked}
                        className="h-full w-full object-cover"
                      />
                      <div
                        className="absolute left-2 top-2 border px-1.5 py-0.5 text-[10px] font-bold"
                        style={{
                          borderColor: unlocked ? ch.accentColor : '#475569',
                          backgroundColor: 'rgba(9, 13, 20, 0.88)',
                          color: unlocked ? ch.accentColor : '#94a3b8',
                        }}
                      >
                        CAP. {ch.roman}
                      </div>
                      {completed && (
                        <div className="absolute right-2 top-2 flex items-center gap-1 border border-lime-400/80 bg-lime-950/90 px-1.5 py-0.5 text-[10px] font-bold text-lime-300">
                          <CheckCircle2 className="h-3 w-3" />
                          LISTO
                        </div>
                      )}
                      {!unlocked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-slate-300">
                          <Lock className="h-6 w-6 text-slate-400" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">
                            Completa Cap. {ch.id - 1}
                          </span>
                        </div>
                      )}
                      {ch.hasExtraction && unlocked && (
                        <div className="absolute bottom-2 left-2 flex items-center gap-1 border border-lime-400/70 bg-black/80 px-1.5 py-0.5 text-[9px] font-bold text-lime-300">
                          <Plane className="h-3 w-3" />
                          EXTRACCIÓN FINAL
                        </div>
                      )}
                      <div className="absolute bottom-2 right-2 flex items-center gap-0.5 bg-black/80 px-1.5 py-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-3 w-3 ${
                              s <= stars ? 'fill-yellow-300 text-yellow-300' : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex flex-1 flex-col p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3
                            className="text-base font-bold text-white leading-tight"
                            style={{ fontFamily: "'Pixelify Sans', monospace" }}
                          >
                            {ch.title}
                          </h3>
                          <div className="text-[11px] font-bold" style={{ color: ch.accentColor }}>
                            {mapInfo?.name || ch.subtitle}
                          </div>
                        </div>
                        <span className="border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 shrink-0 tabular-nums">
                          {ch.waves} oleadas
                        </span>
                      </div>

                      <p className="mt-2 text-[11px] leading-relaxed text-slate-400 flex-1">
                        {ch.synopsis}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-slate-800/80 pt-2 text-[10px]">
                        <span className="flex items-center gap-1 font-bold text-red-300">
                          <Skull className="h-3 w-3" />
                          {BOSS_NAMES[ch.bossType]}
                        </span>
                        <span className="flex items-center gap-1 font-bold text-amber-300 tabular-nums">
                          <Sparkles className="h-3 w-3" />+{ch.rewardPoints.toLocaleString('es-ES')} pts
                        </span>
                      </div>

                      {bestScore > 0 && (
                        <div className="mt-1 text-[10px] text-slate-400 tabular-nums">
                          Récord: <strong className="text-slate-200">{bestScore.toLocaleString('es-ES')}</strong> pts
                        </div>
                      )}

                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onStartChapter(ch.id)}
                          className="flex flex-1 items-center justify-center gap-1.5 border px-3 py-2 text-xs font-bold cursor-pointer disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-900 disabled:text-slate-500"
                          style={
                            unlocked
                              ? {
                                  borderColor: ch.accentColor,
                                  backgroundColor: `${ch.accentColor}26`,
                                  color: '#f8fafc',
                                }
                              : undefined
                          }
                        >
                          <Play className="h-3.5 w-3.5" />
                          {completed ? 'Rejugar' : 'Jugar Capítulo'}
                        </button>
                        <button
                          type="button"
                          disabled={!introUnlocked}
                          onClick={() => onWatchCinematic(ch.introCinematicId)}
                          className="flex items-center justify-center gap-1 border border-slate-600 bg-slate-900 px-2.5 py-2 text-[11px] font-bold text-slate-200 hover:border-sky-400 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                          title="Ver introducción del capítulo"
                        >
                          <Film className="h-3.5 w-3.5" />
                          Intro
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredCinematics.map((cin) => {
                const unlocked = unlockedSet.has(cin.id);
                const meta = KIND_LABELS[cin.kind];
                return (
                  <button
                    key={cin.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && onWatchCinematic(cin.id)}
                    className={`group flex flex-col border bg-[#0b1118] text-left transition ${
                      unlocked
                        ? 'border-slate-700 hover:border-amber-400 cursor-pointer'
                        : 'border-slate-800/80 opacity-65 cursor-not-allowed'
                    }`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden border-b border-slate-800 bg-black">
                      <SceneThumb
                        scene={cin.thumbnailScene}
                        appearance={appearance}
                        locked={!unlocked}
                        className="h-full w-full object-cover"
                      />
                      <span
                        className="absolute left-1.5 top-1.5 border px-1.5 py-0.5 text-[9px] font-bold"
                        style={{
                          borderColor: unlocked ? meta.color : '#475569',
                          backgroundColor: 'rgba(9,13,20,0.88)',
                          color: unlocked ? meta.color : '#94a3b8',
                        }}
                      >
                        {meta.label}
                      </span>
                      <span className="absolute right-1.5 bottom-1.5 bg-black/80 px-1.5 py-0.5 text-[9px] text-slate-300 tabular-nums">
                        {cin.shots.length} escenas
                      </span>
                      {!unlocked ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                          <Lock className="h-5 w-5 text-slate-400" />
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/35">
                          <span className="flex h-8 w-8 items-center justify-center border border-amber-300 bg-black/75 text-amber-300 opacity-0 transition group-hover:opacity-100">
                            <Play className="h-4 w-4 fill-amber-300" />
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="truncate text-xs font-bold text-slate-100">
                        {unlocked ? cin.title : 'Cinemática bloqueada'}
                      </div>
                      <div className="mt-0.5 truncate text-[10px] text-slate-400">
                        {unlocked
                          ? cin.subtitle
                          : cin.chapterId
                          ? `Avanza en el Capítulo ${cin.chapterId}`
                          : 'Completa la Campaña'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
