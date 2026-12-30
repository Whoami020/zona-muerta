import React from 'react';
import {
  Check,
  ChevronRight,
  Crosshair,
  Flame,
  HelpCircle,
  Shield,
  ShoppingCart,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

export interface TutorialStep {
  id: string;
  title: string;
  desc: string;
  badge: string[];
  accent: string;
  triggers: string[];
  icon: 'move' | 'dash' | 'turret' | 'mine' | 'ability';
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'move',
    title: '1. Muévete y dispara',
    desc: 'Usa el joystick izquierdo para caminar y el derecho para apuntar y disparar.',
    badge: ['JOYSTICK IZQ', 'JOYSTICK DER'],
    accent: '#fbbf24',
    triggers: ['move', 'shoot'],
    icon: 'move',
  },
  {
    id: 'dash',
    title: '2. Esquiva y recarga',
    desc: 'Toca DASH si un zombie se acerca mucho y REC para recargar rápido.',
    badge: ['DASH', 'REC'],
    accent: '#38bdf8',
    triggers: ['dash', 'reload'],
    icon: 'dash',
  },
  {
    id: 'turret',
    title: '3. ¡Pon una Torreta!',
    desc: 'Cuando tengas puntos, toca Torreta abajo al centro. ¡Dispara sola a los zombies!',
    badge: ['TOCA TORRETA'],
    accent: '#60a5fa',
    triggers: ['turret'],
    icon: 'turret',
  },
  {
    id: 'mine',
    title: '4. Minas y Vallas',
    desc: 'Toca Mina o Valla abajo para frenar y explotar a la horda.',
    badge: ['MINA', 'VALLA'],
    accent: '#f97316',
    triggers: ['mine', 'fence'],
    icon: 'mine',
  },
  {
    id: 'ability',
    title: '5. Poder y Tienda',
    desc: 'Toca PODER cuando estés en apuros y abre Tienda arriba para armas mejores.',
    badge: ['PODER', 'TIENDA'],
    accent: '#a3e635',
    triggers: ['ability', 'shop'],
    icon: 'ability',
  },
];

function StepIcon({ icon, color }: { icon: TutorialStep['icon']; color: string }) {
  const props = { className: 'h-4 w-4 shrink-0', style: { color } };
  if (icon === 'move') return <Crosshair {...props} />;
  if (icon === 'dash') return <Sparkles {...props} />;
  if (icon === 'turret') return <Wrench {...props} />;
  if (icon === 'mine') return <Flame {...props} />;
  return <Zap {...props} />;
}

interface TutorialOverlayProps {
  open: boolean;
  stepIndex: number;
  onNext: () => void;
  onSkip: () => void;
}

export function TutorialOverlay({ open, stepIndex, onNext, onSkip }: TutorialOverlayProps) {
  if (!open) return null;
  const step = TUTORIAL_STEPS[stepIndex] || TUTORIAL_STEPS[0];
  const isLast = stepIndex >= TUTORIAL_STEPS.length - 1;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-30 flex justify-center px-3">
      <div
        className="pointer-events-auto flex w-full max-w-sm flex-col gap-2 border-2 bg-[#0c1017]/95 px-3.5 py-2.5 shadow-2xl"
        style={{ borderColor: step.accent }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              className="flex h-7 w-7 items-center justify-center border bg-slate-900"
              style={{ borderColor: step.accent }}
            >
              <StepIcon icon={step.icon} color={step.accent} />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Guía táctil · Paso {stepIndex + 1}/{TUTORIAL_STEPS.length}
              </div>
              <h3
                className="text-sm font-bold leading-tight text-white"
                style={{ fontFamily: "'Pixelify Sans', sans-serif" }}
              >
                {step.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="flex items-center gap-0.5 border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-300 active:border-amber-400"
            title="Cerrar guía"
          >
            <X className="h-3 w-3" />
            Saltar
          </button>
        </div>

        <p className="text-xs leading-snug text-slate-200">{step.desc}</p>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1">
            {step.badge.map((b) => (
              <span
                key={b}
                className="border bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold"
                style={{ borderColor: step.accent, color: step.accent }}
              >
                {b}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={onNext}
            className="flex items-center gap-1 border-2 px-3 py-1.5 text-xs font-bold text-slate-950 active:scale-95"
            style={{ backgroundColor: step.accent, borderColor: '#ffffff' }}
          >
            {isLast ? (
              <>
                <Check className="h-3.5 w-3.5" />
                ¡A jugar!
              </>
            ) : (
              <>
                Siguiente
                <ChevronRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1 pt-0.5">
          {TUTORIAL_STEPS.map((s, idx) => (
            <div
              key={s.id}
              className="h-1 flex-1 transition-all"
              style={{
                backgroundColor: idx <= stepIndex ? step.accent : '#1e293b',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export interface ContextualHint {
  id: 'turret' | 'mine' | 'fence' | 'ability' | 'dash' | 'shop';
  actionLabel: string;
  text: string;
  color: string;
}

function HintIcon({ id, color }: { id: ContextualHint['id']; color: string }) {
  const props = { className: 'h-3.5 w-3.5 shrink-0', style: { color } };
  if (id === 'turret') return <Wrench {...props} />;
  if (id === 'mine') return <Flame {...props} />;
  if (id === 'fence') return <Shield {...props} />;
  if (id === 'ability') return <Zap {...props} />;
  if (id === 'shop') return <ShoppingCart {...props} />;
  return <HelpCircle {...props} />;
}

interface ActionHintToastProps {
  hint: ContextualHint | null;
  onTrigger: (id: ContextualHint['id']) => void;
  onDismiss: () => void;
}

export function ActionHintToast({ hint, onTrigger, onDismiss }: ActionHintToastProps) {
  if (!hint) return null;
  return (
    <div
      className="pointer-events-auto flex items-center gap-2 border-2 bg-[#0d131c]/95 px-2.5 py-1 text-[10px] shadow-xl"
      style={{ borderColor: hint.color }}
    >
      <button
        type="button"
        onClick={() => onTrigger(hint.id)}
        className="flex items-center gap-1.5 text-left active:scale-95"
      >
        <HintIcon id={hint.id} color={hint.color} />
        <span className="text-slate-100">
          {hint.text}{' '}
          <span
            className="ml-0.5 border px-1.5 py-0.5 font-mono text-[9px] font-bold"
            style={{
              borderColor: hint.color,
              color: hint.color,
              backgroundColor: `${hint.color}22`,
            }}
          >
            {hint.actionLabel}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onDismiss}
        className="p-0.5 text-slate-400 active:text-white"
        aria-label="Cerrar aviso"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
