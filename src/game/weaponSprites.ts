import { WEAPONS, type WeaponId } from '../../shared/catalog.ts';

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function getWeaponGrip(weaponId: WeaponId): {
  mainX: number;
  mainY: number;
  offX: number;
  offY: number;
  dual?: boolean;
} {
  if (weaponId === 'dual_9mm') {
    return { mainX: 6, mainY: 5, offX: 6, offY: -6, dual: true };
  }
  const cat = WEAPONS[weaponId]?.category || 'pistol';
  switch (cat) {
    case 'pistol':
      return { mainX: 5, mainY: 3, offX: 3, offY: 5 };
    case 'shotgun':
      return { mainX: 4, mainY: 4, offX: 11, offY: 2 };
    case 'smg':
      return { mainX: 4, mainY: 4, offX: 9, offY: 2 };
    case 'assault':
      return { mainX: 4, mainY: 4, offX: 11, offY: 2 };
    case 'sniper':
      return { mainX: 4, mainY: 4, offX: 12, offY: 2 };
    case 'heavy':
      return weaponId === 'minigun'
        ? { mainX: 4, mainY: 5, offX: 10, offY: -3 }
        : weaponId === 'rpg7'
        ? { mainX: 5, mainY: 5, offX: 11, offY: 5 }
        : { mainX: 4, mainY: 5, offX: 10, offY: 2 };
    case 'special':
      return { mainX: 4, mainY: 5, offX: 10, offY: 2 };
  }
}

export function drawWeaponSprite(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  timeSec: number,
  recoil = 0
): void {
  const def = WEAPONS[weaponId];
  const acc = def?.color || '#94a3b8';
  const rx = -Math.round(recoil * 3);

  ctx.save();
  ctx.translate(rx, 0);

  switch (weaponId) {
    // ────────── PISTOLAS (6) ──────────
    case 'pistol':
      px(ctx, 5, 1, 10, 4, '#0f172a');
      px(ctx, 6, 2, 8, 2, '#64748b');
      px(ctx, 7, 2, 5, 1, '#cbd5e1');
      px(ctx, 13, 2, 2, 2, acc);
      break;

    case 'revolver':
      px(ctx, 4, 1, 13, 4, '#0f172a');
      px(ctx, 5, 2, 4, 2, '#78350f');
      px(ctx, 8, 1, 3, 4, '#94a3b8');
      px(ctx, 9, 2, 1, 2, acc);
      px(ctx, 11, 2, 6, 2, '#cbd5e1');
      px(ctx, 16, 1, 1, 1, '#fde68a');
      break;

    case 'dual_9mm':
      // Right gun
      px(ctx, 5, 4, 10, 4, '#0f172a');
      px(ctx, 6, 5, 8, 2, '#94a3b8');
      px(ctx, 12, 5, 2, 2, acc);
      // Left gun
      px(ctx, 5, -8, 10, 4, '#0f172a');
      px(ctx, 6, -7, 8, 2, '#94a3b8');
      px(ctx, 12, -7, 2, 2, acc);
      break;

    case 'silenced_p':
      px(ctx, 5, 1, 15, 4, '#0f172a');
      px(ctx, 6, 2, 6, 2, '#475569');
      px(ctx, 12, 2, 7, 2, '#334155');
      px(ctx, 13, 2, 5, 1, '#94a3b8');
      px(ctx, 9, 1, 2, 1, acc);
      break;

    case 'deagle':
      px(ctx, 4, 0, 14, 5, '#0f172a');
      px(ctx, 5, 1, 12, 3, '#cbd5e1');
      px(ctx, 6, 1, 10, 1, '#f8fafc');
      px(ctx, 11, 2, 5, 2, acc);
      px(ctx, 16, 1, 2, 3, '#64748b');
      break;

    case 'machine_p':
      px(ctx, 5, 1, 12, 4, '#0f172a');
      px(ctx, 6, 2, 9, 2, '#475569');
      px(ctx, 7, 4, 3, 2, '#1e293b');
      px(ctx, 14, 2, 3, 2, acc);
      px(ctx, 8, 1, 4, 1, '#cbd5e1');
      break;

    // ────────── ESCOPETAS (6) ──────────
    case 'shotgun':
      px(ctx, 1, 1, 19, 5, '#0f172a');
      px(ctx, 2, 2, 5, 3, '#78350f');
      px(ctx, 7, 2, 6, 3, '#475569');
      px(ctx, 10, 3, 4, 2, '#92400e');
      px(ctx, 13, 2, 6, 2, '#94a3b8');
      px(ctx, 18, 2, 2, 2, acc);
      break;

    case 'sawed_off':
      px(ctx, 3, 1, 13, 5, '#0f172a');
      px(ctx, 4, 2, 4, 3, '#7c2d12');
      px(ctx, 8, 2, 7, 2, '#64748b');
      px(ctx, 8, 4, 7, 1, '#334155');
      px(ctx, 14, 2, 2, 3, acc);
      break;

    case 'double_barrel':
      px(ctx, 1, 0, 20, 6, '#0f172a');
      px(ctx, 2, 1, 5, 4, '#7c2d12');
      px(ctx, 7, 1, 4, 4, '#94a3b8');
      px(ctx, 11, 1, 9, 2, '#cbd5e1');
      px(ctx, 11, 3, 9, 2, '#64748b');
      px(ctx, 18, 1, 2, 4, acc);
      break;

    case 'riot_shotty':
      px(ctx, 1, 1, 20, 5, '#0f172a');
      px(ctx, 2, 2, 5, 3, '#1e293b');
      px(ctx, 7, 2, 8, 3, '#334155');
      px(ctx, 9, 1, 5, 1, acc);
      px(ctx, 15, 2, 5, 2, '#64748b');
      px(ctx, 17, 2, 1, 2, '#e2e8f0');
      px(ctx, 19, 2, 1, 2, '#fdba74');
      break;

    case 'auto_shotty':
      px(ctx, 1, 0, 20, 6, '#0f172a');
      px(ctx, 2, 1, 14, 4, '#334155');
      px(ctx, 8, 4, 5, 4, '#1e293b');
      px(ctx, 9, 5, 3, 2, acc);
      px(ctx, 16, 1, 4, 3, '#64748b');
      px(ctx, 5, 1, 8, 1, '#94a3b8');
      break;

    case 'dragon_breath': {
      const ember = Math.sin(timeSec * 14) > 0 ? '#fef08a' : '#f97316';
      px(ctx, 1, 1, 21, 5, '#0f172a');
      px(ctx, 2, 2, 5, 3, '#450a0a');
      px(ctx, 7, 2, 9, 3, '#334155');
      px(ctx, 10, 2, 5, 1, '#ef4444');
      px(ctx, 16, 2, 5, 3, '#7f1d1d');
      px(ctx, 17, 3, 2, 1, ember);
      px(ctx, 20, 2, 2, 3, ember);
      break;
    }

    // ────────── SUBFUSILES (6) ──────────
    case 'smg':
      px(ctx, 4, 1, 15, 4, '#0f172a');
      px(ctx, 5, 2, 10, 2, '#334155');
      px(ctx, 9, 4, 2, 3, '#1e293b');
      px(ctx, 15, 2, 3, 2, '#64748b');
      px(ctx, 7, 1, 5, 1, acc);
      break;

    case 'mp_compact':
      px(ctx, 2, 1, 17, 4, '#0f172a');
      px(ctx, 3, 2, 3, 2, '#1e293b');
      px(ctx, 6, 2, 9, 2, '#334155');
      px(ctx, 10, 4, 2, 4, '#475569');
      px(ctx, 15, 2, 3, 2, '#94a3b8');
      px(ctx, 8, 1, 3, 1, acc);
      break;

    case 'vector_x':
      px(ctx, 2, 0, 17, 6, '#0f172a');
      px(ctx, 3, 2, 4, 2, '#1e293b');
      px(ctx, 7, 1, 7, 4, '#475569');
      px(ctx, 9, 2, 4, 2, acc);
      px(ctx, 14, 2, 4, 2, '#cbd5e1');
      px(ctx, 11, 5, 2, 3, '#1e293b');
      break;

    case 'p90_spec':
      px(ctx, 2, 0, 17, 5, '#0f172a');
      px(ctx, 3, 1, 13, 3, '#334155');
      px(ctx, 5, 0, 9, 2, acc);
      px(ctx, 7, 1, 5, 1, '#fef9c3');
      px(ctx, 16, 2, 3, 2, '#94a3b8');
      break;

    case 'thompson':
      px(ctx, 1, 1, 20, 4, '#0f172a');
      px(ctx, 2, 2, 5, 2, '#78350f');
      px(ctx, 7, 2, 8, 2, '#334155');
      px(ctx, 9, 3, 4, 4, '#1e293b');
      px(ctx, 10, 4, 2, 2, acc);
      px(ctx, 15, 2, 5, 2, '#94a3b8');
      break;

    case 'nail_smg':
      px(ctx, 3, 0, 16, 6, '#0f172a');
      px(ctx, 4, 1, 11, 4, '#d97706');
      px(ctx, 5, 2, 5, 2, '#fbbf24');
      px(ctx, 11, 4, 4, 3, '#475569');
      px(ctx, 15, 2, 4, 2, '#cbd5e1');
      break;

    // ────────── ASALTO (6) ──────────
    case 'ak47':
      px(ctx, 0, 1, 22, 4, '#0f172a');
      px(ctx, 1, 2, 5, 2, '#92400e');
      px(ctx, 6, 2, 7, 2, '#334155');
      px(ctx, 9, 4, 2, 4, '#1e293b');
      px(ctx, 10, 6, 3, 2, '#475569');
      px(ctx, 13, 2, 4, 2, '#b45309');
      px(ctx, 17, 2, 4, 1, '#94a3b8');
      px(ctx, 20, 2, 2, 2, acc);
      break;

    case 'm4_tac':
      px(ctx, 0, 1, 22, 4, '#0f172a');
      px(ctx, 1, 2, 4, 2, '#1e293b');
      px(ctx, 5, 2, 10, 2, '#334155');
      px(ctx, 8, 1, 4, 1, '#cbd5e1');
      px(ctx, 10, 4, 2, 3, '#475569');
      px(ctx, 15, 2, 6, 2, '#64748b');
      px(ctx, 19, 2, 2, 2, acc);
      break;

    case 'scar_h':
      px(ctx, 0, 0, 23, 5, '#0f172a');
      px(ctx, 1, 1, 5, 3, '#ca8a04');
      px(ctx, 6, 1, 10, 3, '#eab308');
      px(ctx, 8, 0, 5, 1, '#1e293b');
      px(ctx, 11, 4, 2, 3, '#1e293b');
      px(ctx, 16, 2, 6, 2, '#475569');
      px(ctx, 21, 1, 2, 3, acc);
      break;

    case 'famas_b':
      px(ctx, 1, 0, 20, 5, '#0f172a');
      px(ctx, 2, 1, 12, 3, '#334155');
      px(ctx, 5, 0, 8, 1, '#94a3b8');
      px(ctx, 4, 4, 2, 3, '#1e293b');
      px(ctx, 14, 2, 6, 2, '#64748b');
      px(ctx, 17, 2, 3, 1, acc);
      break;

    case 'galil_z':
      px(ctx, 0, 1, 22, 4, '#0f172a');
      px(ctx, 1, 2, 5, 2, '#365314');
      px(ctx, 6, 2, 10, 2, '#334155');
      px(ctx, 10, 4, 2, 4, '#1e293b');
      px(ctx, 13, 2, 4, 2, '#4d7c0f');
      px(ctx, 17, 2, 4, 2, acc);
      break;

    case 'pulse_ar': {
      const glow = Math.sin(timeSec * 10) > 0 ? '#bae6fd' : '#38bdf8';
      px(ctx, 0, 0, 23, 5, '#0f172a');
      px(ctx, 1, 1, 16, 3, '#e2e8f0');
      px(ctx, 4, 2, 14, 1, '#1e293b');
      px(ctx, 7, 2, 10, 1, glow);
      px(ctx, 17, 1, 5, 3, '#334155');
      px(ctx, 20, 2, 3, 1, '#7dd3fc');
      break;
    }

    // ────────── FRANCOTIRADORES (6) ──────────
    case 'rifle':
      px(ctx, -1, 1, 26, 4, '#0f172a');
      px(ctx, 0, 2, 7, 2, '#475569');
      px(ctx, 7, 2, 6, 2, '#1e293b');
      px(ctx, 8, 1, 5, 1, acc);
      px(ctx, 13, 2, 11, 2, '#94a3b8');
      px(ctx, 23, 1, 2, 4, '#38bdf8');
      break;

    case 'bolt_sniper':
      px(ctx, -2, 1, 28, 4, '#0f172a');
      px(ctx, -1, 2, 9, 2, '#3f6212');
      px(ctx, 7, 0, 7, 2, '#1e293b');
      px(ctx, 9, 0, 4, 1, '#94a3b8');
      px(ctx, 8, 2, 17, 2, '#cbd5e1');
      px(ctx, 24, 1, 2, 3, '#334155');
      break;

    case 'dmr_recon':
      px(ctx, -1, 1, 25, 4, '#0f172a');
      px(ctx, 0, 2, 12, 2, '#334155');
      px(ctx, 6, 0, 6, 2, '#0284c7');
      px(ctx, 9, 4, 2, 3, '#1e293b');
      px(ctx, 12, 2, 11, 2, '#64748b');
      px(ctx, 18, 2, 5, 2, '#1e293b');
      break;

    case 'barrett_50':
      px(ctx, -2, 0, 30, 6, '#0f172a');
      px(ctx, -1, 1, 12, 4, '#334155');
      px(ctx, 5, 0, 7, 2, '#1e293b');
      px(ctx, 6, 0, 4, 1, acc);
      px(ctx, 11, 2, 14, 2, '#94a3b8');
      px(ctx, 24, 1, 4, 4, '#f59e0b');
      px(ctx, 26, 2, 1, 2, '#0f172a');
      break;

    case 'railgun': {
      const pulse = Math.sin(timeSec * 15) > 0 ? '#e0f2fe' : '#22d3ee';
      px(ctx, -2, 0, 30, 6, '#0f172a');
      px(ctx, -1, 1, 11, 4, '#1e293b');
      px(ctx, 10, 0, 17, 2, '#cbd5e1');
      px(ctx, 10, 4, 17, 2, '#cbd5e1');
      px(ctx, 10, 2, 16, 2, pulse);
      px(ctx, 26, 1, 2, 4, '#38bdf8');
      break;
    }

    case 'vampire_sniper':
      px(ctx, -2, 1, 27, 4, '#0f172a');
      px(ctx, -1, 2, 10, 2, '#3b0764');
      px(ctx, 6, 0, 6, 2, '#db2777');
      px(ctx, 9, 2, 15, 2, '#1e1b4b');
      px(ctx, 12, 2, 10, 1, '#f472b6');
      px(ctx, 23, 1, 2, 4, '#f472b6');
      break;

    // ────────── PESADAS (5) ──────────
    case 'lmg_saw':
      px(ctx, 0, 0, 23, 6, '#0f172a');
      px(ctx, 1, 1, 15, 4, '#334155');
      px(ctx, 7, 4, 6, 4, '#3f6212');
      px(ctx, 8, 5, 4, 2, '#fbbf24');
      px(ctx, 16, 2, 6, 2, '#94a3b8');
      px(ctx, 18, 1, 3, 1, acc);
      break;

    case 'minigun': {
      const spin = Math.floor(timeSec * 20) % 2 === 0;
      px(ctx, -1, -2, 25, 10, '#0f172a');
      px(ctx, 0, -1, 10, 8, '#334155');
      px(ctx, 2, 0, 6, 6, '#1e293b');
      px(ctx, 4, 2, 4, 2, '#fbbf24');
      px(ctx, 10, -1, 13, 2, spin ? '#94a3b8' : '#64748b');
      px(ctx, 10, 2, 13, 2, spin ? '#cbd5e1' : '#94a3b8');
      px(ctx, 10, 5, 13, 2, spin ? '#64748b' : '#cbd5e1');
      px(ctx, 19, -1, 2, 8, acc);
      break;
    }

    case 'grenade_launch':
      px(ctx, 1, 0, 21, 6, '#0f172a');
      px(ctx, 2, 1, 5, 4, '#78350f');
      px(ctx, 7, 0, 6, 6, '#475569');
      px(ctx, 9, 1, 2, 4, acc);
      px(ctx, 13, 1, 8, 4, '#334155');
      px(ctx, 20, 1, 2, 4, '#f97316');
      break;

    case 'rpg7':
      px(ctx, -5, 1, 29, 5, '#0f172a');
      px(ctx, -4, 2, 22, 3, '#3f6212');
      px(ctx, 4, 2, 6, 3, '#78350f');
      px(ctx, 17, 1, 5, 5, '#991b1b');
      px(ctx, 22, 2, 4, 3, '#ef4444');
      px(ctx, 25, 3, 2, 1, '#fef08a');
      break;

    case 'flamethrower': {
      const pilot = Math.sin(timeSec * 22) > 0 ? '#fef08a' : '#f97316';
      px(ctx, 1, 0, 22, 6, '#0f172a');
      px(ctx, 2, -2, 8, 4, '#dc2626');
      px(ctx, 3, -1, 6, 2, '#f97316');
      px(ctx, 2, 2, 16, 3, '#475569');
      px(ctx, 18, 1, 4, 4, '#94a3b8');
      px(ctx, 22, 2, 3, 2, pilot);
      break;
    }

    // ────────── ESPECIALES (5) ──────────
    case 'plasma_cannon': {
      const core = Math.sin(timeSec * 12) > 0 ? '#e0f2fe' : '#38bdf8';
      px(ctx, 1, -1, 22, 8, '#0f172a');
      px(ctx, 2, 0, 14, 6, '#334155');
      px(ctx, 5, 1, 8, 4, '#0284c7');
      px(ctx, 7, 2, 6, 2, core);
      px(ctx, 16, 0, 6, 2, '#94a3b8');
      px(ctx, 16, 4, 6, 2, '#94a3b8');
      px(ctx, 21, 1, 2, 4, core);
      break;
    }

    case 'tesla_coil': {
      const arc = Math.sin(timeSec * 26) > 0 ? '#e0f2fe' : '#7dd3fc';
      px(ctx, 1, 0, 22, 6, '#0f172a');
      px(ctx, 2, 1, 12, 4, '#334155');
      px(ctx, 10, 0, 2, 6, '#b45309');
      px(ctx, 13, 0, 2, 6, '#b45309');
      px(ctx, 16, 0, 2, 6, '#b45309');
      px(ctx, 18, 2, 5, 2, '#cbd5e1');
      px(ctx, 21, 1, 2, 4, arc);
      break;
    }

    case 'cryo_gun': {
      const mist = Math.sin(timeSec * 10) > 0 ? '#ecfeff' : '#67e8f9';
      px(ctx, 1, -1, 21, 7, '#0f172a');
      px(ctx, 2, -2, 8, 3, '#0284c7');
      px(ctx, 3, -1, 6, 1, mist);
      px(ctx, 2, 1, 15, 4, '#cbd5e1');
      px(ctx, 6, 2, 9, 2, '#0891b2');
      px(ctx, 17, 0, 5, 6, '#67e8f9');
      px(ctx, 20, 1, 2, 4, mist);
      break;
    }

    case 'acid_sprayer': {
      const drip = Math.sin(timeSec * 12) > 0 ? '#ecfccb' : '#a3e635';
      px(ctx, 1, -1, 21, 7, '#0f172a');
      px(ctx, 2, -2, 8, 3, '#365314');
      px(ctx, 3, -1, 6, 1, drip);
      px(ctx, 2, 1, 15, 4, '#334155');
      px(ctx, 6, 2, 9, 2, '#65a30d');
      px(ctx, 17, 1, 5, 4, '#84cc16');
      px(ctx, 21, 2, 2, 2, drip);
      break;
    }

    case 'bfg_omega': {
      const sing = Math.sin(timeSec * 14) > 0 ? '#f5d0fe' : '#c084fc';
      px(ctx, -1, -2, 26, 10, '#0f172a');
      px(ctx, 0, -1, 14, 8, '#1e293b');
      px(ctx, 3, 0, 8, 6, '#581c87');
      px(ctx, 5, 1, 5, 4, sing);
      px(ctx, 14, -1, 9, 3, '#64748b');
      px(ctx, 14, 4, 9, 3, '#64748b');
      px(ctx, 14, 2, 9, 2, '#a855f7');
      px(ctx, 22, 0, 3, 6, sing);
      break;
    }
  }

  ctx.restore();
}
