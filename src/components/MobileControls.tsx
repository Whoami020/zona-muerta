import React, { useRef, useState, useEffect } from 'react';
import {
  Crosshair,
  Flame,
  Hand,
  RotateCcw,
  Shield,
  Smartphone,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { DEFENSES } from '../../shared/catalog.ts';
import { CLASSES } from '../../shared/features.ts';
import type { PlayerSnapshot } from '../../shared/types.ts';

interface VirtualStickProps {
  size: number;
  label: string;
  accent: string;
  activeAccent?: string;
  icon: React.ReactNode;
  onChange: (dx: number, dy: number, active: boolean) => void;
}

function VirtualStick({
  size,
  label,
  accent,
  activeAccent,
  icon,
  onChange,
}: VirtualStickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [engaged, setEngaged] = useState(false);

  const maxRadius = size * 0.36;

  const updateKnob = (clientX: number, clientY: number) => {
    const rawX = clientX - centerRef.current.x;
    const rawY = clientY - centerRef.current.y;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, maxRadius);
    const angle = dist > 0.001 ? Math.atan2(rawY, rawX) : 0;
    const ox = Math.cos(angle) * clamped;
    const oy = Math.sin(angle) * clamped;
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
    }
    const nx = dist > 4 ? ox / maxRadius : 0;
    const ny = dist > 4 ? oy / maxRadius : 0;
    onChange(nx, ny, true);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setEngaged(false);
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    onChange(0, 0, false);
  };

  const curColor = engaged && activeAccent ? activeAccent : accent;

  return (
    <div className="pointer-events-auto zm-touch-none flex flex-col items-center gap-1">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          if (pointerIdRef.current !== null) return;
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          const rect = e.currentTarget.getBoundingClientRect();
          centerRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
          setEngaged(true);
          updateKnob(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.preventDefault();
          e.stopPropagation();
          updateKnob(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.preventDefault();
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        className="relative flex items-center justify-center rounded-full border-2 bg-[#0c1017]/55 backdrop-blur-[1px]"
        style={{
          width: size,
          height: size,
          borderColor: engaged ? curColor : `${accent}88`,
          boxShadow: engaged ? `0 0 18px ${curColor}55` : 'none',
        }}
      >
        <div
          className="pointer-events-none absolute inset-3 rounded-full border border-dashed"
          style={{ borderColor: `${curColor}40` }}
        />
        <div
          ref={knobRef}
          className="pointer-events-none flex items-center justify-center rounded-full border-2 bg-slate-900/90 shadow-lg will-change-transform"
          style={{
            width: Math.round(size * 0.44),
            height: Math.round(size * 0.44),
            borderColor: curColor,
            color: curColor,
          }}
        >
          {icon}
        </div>
      </div>
      <span
        className="text-[9px] font-bold uppercase tracking-wider drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]"
        style={{ color: curColor }}
      >
        {label}
      </span>
    </div>
  );
}

interface MobileControlsProps {
  visible: boolean;
  localPlayer: PlayerSnapshot | null;
  onMove: (dx: number, dy: number) => void;
  onAimFire: (dx: number, dy: number, firing: boolean) => void;
  onInteractChange: (active: boolean) => void;
  onReload: () => void;
  onDash: () => void;
  onAbility: () => void;
  onPlaceDefense: (kind: 'fence' | 'mine' | 'turret') => void;
}

export function MobileControls({
  visible,
  localPlayer,
  onMove,
  onAimFire,
  onInteractChange,
  onReload,
  onDash,
  onAbility,
  onPlaceDefense,
}: MobileControlsProps) {
  const [portrait, setPortrait] = useState(
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [hideRotateTip, setHideRotateTip] = useState(false);

  useEffect(() => {
    const check = () => setPortrait(window.innerHeight > window.innerWidth);
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!visible || !localPlayer) return null;

  const cls = CLASSES[localPlayer.playerClass] || CLASSES.asalto;
  const abilityReady = localPlayer.abilityCooldown <= 0.05;
  const abilityActive = localPlayer.abilityActiveTimer > 0;
  const fenceDef = DEFENSES[localPlayer.selectedFence];
  const mineDef = DEFENSES[localPlayer.selectedMine];
  const turretDef = DEFENSES[localPlayer.selectedTurret];
  const canFence = localPlayer.points >= fenceDef.cost;
  const canMine = localPlayer.points >= mineDef.cost;
  const canTurret = localPlayer.points >= turretDef.cost;
  const stickSize = portrait ? 98 : 108;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 zm-touch-none">
      {/* Compact rotate suggestion on portrait phones */}
      {portrait && !hideRotateTip && (
        <div className="pointer-events-auto fixed left-1/2 top-24 z-30 flex -translate-x-1/2 items-center gap-2 border border-amber-400/80 bg-[#0c1017]/92 px-3 py-1.5 text-[10px] font-bold text-amber-200 shadow-lg whitespace-nowrap">
          <Smartphone className="h-3.5 w-3.5 rotate-90 text-amber-300" />
          <span>Gira tu teléfono para mejor vista</span>
          <button
            type="button"
            onClick={() => setHideRotateTip(true)}
            className="ml-1 text-slate-400 active:text-white"
            aria-label="Cerrar aviso"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Left Thumb: Movement Stick */}
      <div
        className="fixed bottom-3 left-3 flex flex-col items-start gap-2"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingLeft: 'env(safe-area-inset-left, 0px)',
        }}
      >
        <VirtualStick
          size={stickSize}
          label="Mover"
          accent="#fbbf24"
          activeAccent="#fde047"
          icon={<div className="h-3 w-3 rounded-full bg-amber-300/90" />}
          onChange={(dx, dy, active) => {
            onMove(active ? dx : 0, active ? dy : 0);
          }}
        />
      </div>

      {/* Bottom Center: Quick Defense Placement Buttons */}
      <div
        className="pointer-events-auto fixed bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onPlaceDefense('fence');
          }}
          className={`flex flex-col items-center border-2 px-2 py-1 text-[9px] font-bold leading-tight active:scale-95 ${
            canFence
              ? 'border-amber-400 bg-[#0c1017]/88 text-amber-100'
              : 'border-slate-800 bg-[#0c1017]/65 text-slate-500'
          }`}
        >
          <Shield className={`h-3.5 w-3.5 ${canFence ? 'text-amber-400' : 'text-slate-600'}`} />
          <span>Valla</span>
          <span className="tabular-nums text-[8px]">{fenceDef.cost}</span>
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onPlaceDefense('mine');
          }}
          className={`flex flex-col items-center border-2 px-2 py-1 text-[9px] font-bold leading-tight active:scale-95 ${
            canMine
              ? 'border-orange-400 bg-[#0c1017]/88 text-orange-100'
              : 'border-slate-800 bg-[#0c1017]/65 text-slate-500'
          }`}
        >
          <Flame className={`h-3.5 w-3.5 ${canMine ? 'text-orange-400' : 'text-slate-600'}`} />
          <span>Mina</span>
          <span className="tabular-nums text-[8px]">{mineDef.cost}</span>
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onPlaceDefense('turret');
          }}
          className={`flex flex-col items-center border-2 px-2 py-1 text-[9px] font-bold leading-tight active:scale-95 ${
            canTurret
              ? 'border-sky-400 bg-[#0c1017]/88 text-sky-100 shadow-[0_0_10px_rgba(56,189,248,0.28)]'
              : 'border-slate-800 bg-[#0c1017]/65 text-slate-500'
          }`}
        >
          <Wrench className={`h-3.5 w-3.5 ${canTurret ? 'text-sky-400' : 'text-slate-600'}`} />
          <span>Torreta</span>
          <span className="tabular-nums text-[8px]">{turretDef.cost}</span>
        </button>
      </div>

      {/* Right Thumb: Action Buttons + Aim & Fire Stick */}
      <div
        className="fixed bottom-3 right-3 flex flex-col items-end gap-2"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingRight: 'env(safe-area-inset-right, 0px)',
        }}
      >
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAbility();
            }}
            disabled={!abilityReady}
            className="flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 bg-[#0c1017]/85 text-[8px] font-bold leading-none active:scale-95 disabled:opacity-55"
            style={{
              borderColor: abilityReady || abilityActive ? cls.color : '#334155',
              color: abilityReady || abilityActive ? cls.accent : '#64748b',
              boxShadow: abilityReady ? `0 0 12px ${cls.color}44` : 'none',
            }}
            aria-label="Poder especial"
          >
            <Zap className="h-4 w-4" />
            <span className="tabular-nums">
              {abilityActive
                ? `${localPlayer.abilityActiveTimer.toFixed(0)}s`
                : abilityReady
                ? 'PODER'
                : `${Math.ceil(localPlayer.abilityCooldown)}s`}
            </span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onReload();
            }}
            className="flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-amber-400/80 bg-[#0c1017]/85 text-[8px] font-bold text-amber-200 leading-none active:scale-95"
            aria-label="Recargar"
          >
            <RotateCcw className="h-4 w-4" />
            <span>REC</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onDash();
            }}
            className="flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-sky-400/85 bg-[#0c1017]/85 text-[8px] font-bold text-sky-200 leading-none active:scale-95"
            aria-label="Esquivar"
          >
            <Sparkles className="h-4 w-4" />
            <span>DASH</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onInteractChange(true);
            }}
            onPointerUp={() => onInteractChange(false)}
            onPointerCancel={() => onInteractChange(false)}
            onPointerLeave={() => onInteractChange(false)}
            className="flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-lime-400/85 bg-[#0c1017]/85 text-[8px] font-bold text-lime-200 leading-none active:scale-95"
            aria-label="Usar o Revivir"
          >
            <Hand className="h-4 w-4" />
            <span>USAR</span>
          </button>
        </div>

        <VirtualStick
          size={stickSize}
          label="Disparar"
          accent="#f97316"
          activeAccent="#ef4444"
          icon={<Crosshair className="h-5 w-5" />}
          onChange={(dx, dy, active) => {
            onAimFire(active ? dx : 0, active ? dy : 0, active);
          }}
        />
      </div>
    </div>
  );
}
