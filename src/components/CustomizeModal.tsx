import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Lock,
  RotateCcw,
  RotateCw,
  Search,
  Shuffle,
  Sparkles,
  X,
  Footprints,
} from 'lucide-react';
import { ACHIEVEMENTS_BY_ID } from '../../shared/achievements.ts';
import {
  COSMETICS_BY_SLOT,
  COSMETIC_SLOTS,
  COSMETIC_SLOT_LABELS,
  DEFAULT_APPEARANCE,
  getCosmeticById,
  type CosmeticItem,
  type CosmeticSlot,
  type PlayerAppearance,
} from '../../shared/cosmetics.ts';
import {
  PET_LIST,
  WEAPON_SKIN_LIST,
  type PetId,
  type WeaponSkinId,
} from '../../shared/features.ts';
import type { WeaponId } from '../../shared/types.ts';
import { drawSurvivorPreview } from '../game/sprites.ts';
import type { ProgressionView } from '../game/progression.ts';

interface CustomizeModalProps {
  open: boolean;
  appearance: PlayerAppearance;
  progression: ProgressionView;
  previewWeapon?: WeaponId;
  onChange: (next: PlayerAppearance) => void;
  onClose: () => void;
}

type LegendaryFilter = 'all' | 'unlocked' | 'locked';

function ItemSwatch({ item }: { item: CosmeticItem }) {
  if (item.style === 'none') {
    return (
      <div className="h-7 w-7 shrink-0 border border-slate-700 bg-slate-950/90 flex items-center justify-center text-[10px] text-slate-500">
        —
      </div>
    );
  }
  const isLeg = item.slot === 'legendary';
  return (
    <div
      className={`h-7 w-7 shrink-0 border relative overflow-hidden ${
        isLeg ? 'border-amber-400/80' : 'border-slate-700'
      }`}
      style={{ backgroundColor: item.secondary === 'transparent' ? '#0f172a' : item.secondary }}
    >
      <div
        className="absolute inset-x-0 top-0 h-3/5"
        style={{ backgroundColor: item.primary === 'transparent' ? '#334155' : item.primary }}
      />
      <div
        className="absolute right-0.5 bottom-0.5 h-2 w-2 border border-slate-950/60"
        style={{ backgroundColor: item.accent === 'transparent' ? '#94a3b8' : item.accent }}
      />
    </div>
  );
}

export function CustomizeModal({
  open,
  appearance,
  progression,
  previewWeapon = 'pistol',
  onChange,
  onClose,
}: CustomizeModalProps) {
  const [activeSlot, setActiveSlot] = useState<CosmeticSlot | 'skins' | 'pets'>('hat');
  const [search, setSearch] = useState('');
  const [legFilter, setLegFilter] = useState<LegendaryFilter>('all');
  const [viewMode, setViewMode] = useState<'front' | 'topdown'>('front');
  const [autoRotate, setAutoRotate] = useState(true);
  const [manualAngle, setManualAngle] = useState(-0.45);
  const [walkPreview, setWalkPreview] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const appearanceRef = useRef(appearance);
  const viewModeRef = useRef(viewMode);
  const autoRotateRef = useRef(autoRotate);
  const manualAngleRef = useRef(manualAngle);
  const walkRef = useRef(walkPreview);
  const weaponRef = useRef(previewWeapon);

  appearanceRef.current = appearance;
  viewModeRef.current = viewMode;
  autoRotateRef.current = autoRotate;
  manualAngleRef.current = manualAngle;
  walkRef.current = walkPreview;
  weaponRef.current = previewWeapon;

  const isLegendaryUnlocked = (item: CosmeticItem): { unlocked: boolean; current: number; target: number } => {
    if (item.slot !== 'legendary' || !item.achievementId) {
      return { unlocked: true, current: 1, target: 1 };
    }
    const def = ACHIEVEMENTS_BY_ID[item.achievementId];
    if (!def) {
      return { unlocked: progression.unlockedSet.has(item.achievementId), current: 0, target: 1 };
    }
    const current = Math.min(def.target, def.getProgress(progression.stats));
    const unlocked = progression.unlockedSet.has(item.achievementId) || current >= def.target;
    return { unlocked, current, target: def.target };
  };

  const legendaryStats = useMemo(() => {
    let unlocked = 0;
    for (const item of COSMETICS_BY_SLOT.legendary) {
      if (isLegendaryUnlocked(item).unlocked) unlocked++;
    }
    return { unlocked, total: COSMETICS_BY_SLOT.legendary.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progression.stats, progression.unlockedSet]);

  const filteredItems = useMemo(() => {
    if (activeSlot === 'skins' || activeSlot === 'pets') return [];
    const q = search.trim().toLowerCase();
    const list = COSMETICS_BY_SLOT[activeSlot];
    return list.filter((item) => {
      if (q) {
        const hay = `${item.name} ${item.unlockHint || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activeSlot === 'legendary' && legFilter !== 'all') {
        const st = isLegendaryUnlocked(item);
        if (legFilter === 'unlocked' && !st.unlocked) return false;
        if (legFilter === 'locked' && st.unlocked) return false;
      }
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSlot, search, legFilter, progression.stats, progression.unlockedSet]);

  // Live animated pixel-art survivor preview
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const t = (now - start) / 1000;
          const w = canvas.width;
          const h = canvas.height;
          ctx.imageSmoothingEnabled = false;

          // Subtle pixel dungeon floor backdrop
          ctx.fillStyle = '#090d14';
          ctx.fillRect(0, 0, w, h);
          const tile = 16;
          for (let gy = 0; gy < h; gy += tile) {
            for (let gx = 0; gx < w; gx += tile) {
              if (((gx / tile) + (gy / tile)) % 2 === 0) {
                ctx.fillStyle = '#0e1420';
                ctx.fillRect(gx, gy, tile, tile);
              }
            }
          }
          // Subtle spotlight beneath character
          const grad = ctx.createRadialGradient(w / 2, h / 2 + 4, 8, w / 2, h / 2 + 4, 90);
          grad.addColorStop(0, 'rgba(245, 158, 11, 0.14)');
          grad.addColorStop(1, 'rgba(9, 13, 20, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          const mode = viewModeRef.current;
          const aim = autoRotateRef.current ? t * 0.85 : manualAngleRef.current;
          drawSurvivorPreview(
            ctx,
            w / 2,
            mode === 'front' ? h / 2 + 12 : h / 2 + 4,
            mode === 'front' ? 3.5 : 3.6,
            aim,
            weaponRef.current,
            appearanceRef.current,
            t,
            walkRef.current,
            mode
          );
        }
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [open]);

  if (!open) return null;

  const handleSelectItem = (item: CosmeticItem) => {
    if (item.slot === 'legendary') {
      const st = isLegendaryUnlocked(item);
      if (!st.unlocked) return;
    }
    onChange({
      ...appearance,
      [item.slot]: item.id,
    });
  };

  const handleUnequipLegendary = () => {
    onChange({
      ...appearance,
      legendary: '',
    });
  };

  const handleRandomize = () => {
    const next: PlayerAppearance = { ...appearance };
    for (const slot of COSMETIC_SLOTS) {
      if (slot === 'legendary') {
        const unlockedLegs = COSMETICS_BY_SLOT.legendary.filter((i) => isLegendaryUnlocked(i).unlocked);
        if (unlockedLegs.length > 0 && Math.random() < 0.5) {
          next.legendary = unlockedLegs[Math.floor(Math.random() * unlockedLegs.length)].id;
        } else {
          next.legendary = '';
        }
        continue;
      }
      const list = COSMETICS_BY_SLOT[slot];
      next[slot] = list[Math.floor(Math.random() * list.length)].id;
    }
    onChange(next);
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_APPEARANCE });
  };

  const equippedLeg = appearance.legendary ? getCosmeticById(appearance.legendary) : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-[min(92vh,760px)] w-[min(96vw,1080px)] flex-col border border-slate-700 bg-[#0c1017] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0d131c] px-4 py-3">
          <div className="flex items-center gap-3">
            <h2
              className="text-lg font-bold tracking-wide text-amber-300"
              style={{ fontFamily: "'Pixelify Sans', sans-serif" }}
            >
              Personalizar Personaje
            </h2>
            <span className="border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300 tabular-nums">
              360 objetos
            </span>
            <span className="border border-amber-500/40 bg-amber-950/50 px-2 py-0.5 font-mono text-[11px] text-amber-300 tabular-nums">
              Legendarios {legendaryStats.unlocked}/{legendaryStats.total}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:border-amber-400 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Cerrar
          </button>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[290px_1fr]">
          {/* Left column: live preview + controls + equipped summary */}
          <div className="flex flex-col border-b border-slate-800 bg-[#0a0e15] p-3 md:border-r md:border-b-0">
            <div className="relative border border-slate-700 bg-[#090d14]">
              <canvas
                ref={canvasRef}
                width={260}
                height={200}
                className="block h-[200px] w-full"
                style={{ imageRendering: 'pixelated' }}
              />
              {equippedLeg && (
                <div className="border-t border-amber-500/40 bg-amber-950/40 px-2 py-1 text-center text-[11px] font-bold text-amber-300 truncate">
                  {equippedLeg.name}
                </div>
              )}
            </div>

            {/* Preview Controls */}
            <div className="mt-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === 'front' ? 'topdown' : 'front'))}
                className={`flex flex-1 items-center justify-center gap-1.5 border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                  viewMode === 'front'
                    ? 'border-amber-400/70 bg-amber-950/50 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                <RotateCw className="h-3 w-3" />
                {viewMode === 'front' ? 'De frente' : 'Vista juego'}
              </button>
              <button
                type="button"
                onClick={() => setWalkPreview((v) => !v)}
                className={`flex flex-1 items-center justify-center gap-1.5 border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                  walkPreview
                    ? 'border-sky-400/70 bg-sky-950/50 text-sky-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                <Footprints className="h-3 w-3" />
                {walkPreview ? 'Caminando' : 'Quieto'}
              </button>
            </div>

            {viewMode === 'topdown' && (
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className="border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-300 hover:border-amber-400 cursor-pointer shrink-0"
                >
                  {autoRotate ? 'Auto' : 'Manual'}
                </button>
                {!autoRotate && (
                  <input
                    type="range"
                    min={-Math.PI}
                    max={Math.PI}
                    step={0.05}
                    value={manualAngle}
                    onChange={(e) => setManualAngle(Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                )}
              </div>
            )}

            <div className="mt-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRandomize}
                className="flex flex-1 items-center justify-center gap-1.5 border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 hover:border-amber-400 cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5 text-amber-300" />
                Aleatorio
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex flex-1 items-center justify-center gap-1.5 border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 hover:border-slate-500 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-300" />
                Restablecer
              </button>
            </div>

            {/* Equipped summary */}
            <div className="mt-3 min-h-0 flex-1 overflow-y-auto border-t border-slate-800 pt-2">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Equipado actualmente
              </div>
              <div className="space-y-1">
                {COSMETIC_SLOTS.map((slot) => {
                  const id = appearance[slot];
                  const item = id ? getCosmeticById(id) : undefined;
                  const isActive = activeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setActiveSlot(slot)}
                      className={`flex w-full items-center justify-between gap-2 border px-2 py-1 text-left text-[11px] cursor-pointer ${
                        isActive
                          ? 'border-amber-400/70 bg-amber-950/30 text-amber-200'
                          : 'border-slate-800/80 bg-[#0f141c] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {COSMETIC_SLOT_LABELS[slot]}
                      </span>
                      <span className="truncate font-semibold">
                        {item ? item.name : 'Ninguno'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full border border-amber-400 bg-amber-500/20 px-3 py-2 text-xs font-bold uppercase tracking-wider text-amber-200 hover:bg-amber-500/30 cursor-pointer"
            >
              Guardar y Cerrar
            </button>
          </div>

          {/* Right column: tabs + search + 40-item grid */}
          <div className="flex min-h-0 flex-col bg-[#0c1017]">
            {/* 9 Slot tabs */}
            <div className="flex flex-wrap gap-1 border-b border-slate-800 bg-[#0d131c] p-2">
              {COSMETIC_SLOTS.map((slot) => {
                const isActive = activeSlot === slot;
                const isLeg = slot === 'legendary';
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      setActiveSlot(slot);
                      setSearch('');
                    }}
                    className={`flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                      isActive
                        ? isLeg
                          ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                          : 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : isLeg
                          ? 'border-amber-500/40 bg-amber-950/30 text-amber-300/90 hover:border-amber-400'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {isLeg && <Sparkles className="h-3 w-3 text-amber-300" />}
                    {COSMETIC_SLOT_LABELS[slot]}
                    <span className="font-mono text-[10px] opacity-70 tabular-nums">
                      {COSMETICS_BY_SLOT[slot].length}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setActiveSlot('skins');
                  setSearch('');
                }}
                className={`flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  activeSlot === 'skins'
                    ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                Skins de Arma
                <span className="font-mono text-[10px] opacity-70 tabular-nums">
                  {WEAPON_SKIN_LIST.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSlot('pets');
                  setSearch('');
                }}
                className={`flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  activeSlot === 'pets'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                Dron / Mascota
                <span className="font-mono text-[10px] opacity-70 tabular-nums">
                  {PET_LIST.length}
                </span>
              </button>
            </div>

            {/* Search & legendary filters */}
            {activeSlot !== 'skins' && activeSlot !== 'pets' && (
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-[#0f141c] px-3 py-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={`Buscar en ${COSMETIC_SLOT_LABELS[activeSlot].toLowerCase()}...`}
                    className="w-full border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

              {activeSlot === 'legendary' && (
                <div className="flex items-center gap-1">
                  {(
                    [
                      ['all', 'Todos'],
                      ['unlocked', 'Desbloqueados'],
                      ['locked', 'Bloqueados'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setLegFilter(val)}
                      className={`border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                        legFilter === val
                          ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  {appearance.legendary && (
                    <button
                      type="button"
                      onClick={handleUnequipLegendary}
                      className="border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:border-rose-400 cursor-pointer"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              )}
              </div>
            )}

            {activeSlot === 'legendary' && (
              <div className="border-b border-amber-500/20 bg-amber-950/20 px-3 py-1.5 text-[11px] text-amber-200/90">
                Los 40 objetos legendarios añaden auras, capas, alas, coronas, cuernos, halos u orbes animados. Se desbloquean únicamente al completar logros extremos.
              </div>
            )}

            {/* Items grid */}
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {activeSlot === 'skins' ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {WEAPON_SKIN_LIST.map((sk) => {
                    const unlocked = progression.stats.totalKills >= sk.requiredTotalKills;
                    const equipped = (appearance.weaponSkin || 'default') === sk.id;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onChange({ ...appearance, weaponSkin: sk.id as WeaponSkinId })}
                        className={`flex flex-col gap-1.5 border p-2.5 text-left ${
                          equipped
                            ? 'border-fuchsia-400 bg-fuchsia-950/40 text-fuchsia-100 cursor-pointer'
                            : !unlocked
                              ? 'border-slate-800 bg-[#0b0f16] text-slate-500 opacity-80 cursor-not-allowed'
                              : 'border-slate-800 bg-[#0f141c] text-slate-200 hover:border-slate-500 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className="h-7 w-10 shrink-0 border border-slate-700"
                            style={{
                              background: `linear-gradient(135deg, ${sk.primary} 55%, ${sk.accent} 100%)`,
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold">{sk.name}</div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {equipped
                                ? 'Equipada'
                                : unlocked
                                  ? 'Desbloqueada'
                                  : `Requiere ${sk.requiredTotalKills.toLocaleString('es-ES')} bajas`}
                            </div>
                          </div>
                        </div>
                        {!unlocked && (
                          <div className="h-1.5 bg-slate-900 border border-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-fuchsia-500/80"
                              style={{
                                width: `${Math.min(100, Math.round((progression.stats.totalKills / sk.requiredTotalKills) * 100))}%`,
                              }}
                            />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : activeSlot === 'pets' ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PET_LIST.map((pet) => {
                    const unlocked = progression.stats.totalKills >= pet.requiredTotalKills;
                    const equipped = (appearance.pet || 'drone_gun') === pet.id;
                    return (
                      <button
                        key={pet.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onChange({ ...appearance, pet: pet.id as PetId })}
                        className={`flex flex-col gap-1.5 border p-3 text-left ${
                          equipped
                            ? 'border-emerald-400 bg-emerald-950/40 text-emerald-100 cursor-pointer'
                            : !unlocked
                              ? 'border-slate-800 bg-[#0b0f16] text-slate-500 opacity-80 cursor-not-allowed'
                              : 'border-slate-800 bg-[#0f141c] text-slate-200 hover:border-slate-500 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className="h-8 w-8 shrink-0 border border-slate-700"
                            style={{ backgroundColor: pet.color }}
                          >
                            <div className="h-2.5 w-2.5 m-1" style={{ backgroundColor: pet.accent }} />
                          </div>
                          <div>
                            <div className="text-xs font-bold">{pet.name}</div>
                            <div className="font-mono text-[10px] text-slate-400">
                              {equipped
                                ? 'Activo'
                                : unlocked
                                  ? 'Desbloqueado'
                                  : `Requiere ${pet.requiredTotalKills} bajas`}
                            </div>
                          </div>
                        </div>
                        <div className="text-[11px] text-slate-300">{pet.description}</div>
                      </button>
                    );
                  })}
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No se encontraron objetos con ese filtro.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredItems.map((item) => {
                    const equipped = appearance[item.slot] === item.id;
                    const legStatus = isLegendaryUnlocked(item);
                    const locked = item.slot === 'legendary' && !legStatus.unlocked;
                    const pct =
                      legStatus.target > 0
                        ? Math.min(100, Math.round((legStatus.current / legStatus.target) * 100))
                        : 0;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={locked}
                        onClick={() => handleSelectItem(item)}
                        className={`flex flex-col gap-1.5 border p-2 text-left transition-colors ${
                          equipped
                            ? item.slot === 'legendary'
                              ? 'border-amber-400 bg-amber-950/45 text-amber-100 cursor-pointer'
                              : 'border-sky-400 bg-sky-950/45 text-sky-100 cursor-pointer'
                            : locked
                              ? 'border-slate-800 bg-[#0b0f16] text-slate-500 opacity-85 cursor-not-allowed'
                              : item.slot === 'legendary'
                                ? 'border-amber-500/40 bg-[#141214] text-amber-100 hover:border-amber-400 cursor-pointer'
                                : 'border-slate-800 bg-[#0f141c] text-slate-200 hover:border-slate-500 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <ItemSwatch item={item} />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold leading-tight">
                              {item.name}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-slate-400">
                              {equipped ? (
                                <span className="flex items-center gap-1 text-lime-300 font-bold">
                                  <Check className="h-3 w-3" />
                                  Equipado
                                </span>
                              ) : locked ? (
                                <span className="flex items-center gap-1 text-rose-300/90">
                                  <Lock className="h-2.5 w-2.5" />
                                  Bloqueado
                                </span>
                              ) : item.slot === 'legendary' ? (
                                <span className="text-amber-300">Desbloqueado</span>
                              ) : (
                                <span className="uppercase">{item.style}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {item.slot === 'legendary' && item.unlockHint && (
                          <div className="border-t border-slate-800/80 pt-1.5">
                            <div className="text-[10px] leading-snug text-slate-300">
                              {item.unlockHint}
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                              <div className="h-1.5 flex-1 bg-slate-900 border border-slate-800 overflow-hidden">
                                <div
                                  className={`h-full ${
                                    legStatus.unlocked ? 'bg-lime-400' : 'bg-amber-500/80'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
                                {legStatus.current.toLocaleString('es-ES')}/{legStatus.target.toLocaleString('es-ES')}
                              </span>
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
