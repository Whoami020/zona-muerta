import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FastForward, Pause, Play, SkipForward } from 'lucide-react';
import type {
  CinematicDef,
  CinematicSceneId,
  CinematicShot,
  CinematicWeather,
  PortraitId,
} from '../../shared/campaign.ts';
import type { PlayerAppearance } from '../../shared/cosmetics.ts';
import { retroAudio } from '../game/audio.ts';
import { drawSurvivorPreview } from '../game/sprites.ts';

export const SCENE_W = 320;
export const SCENE_H = 180;

// Deterministic PRNG helper for crisp consistent pixel art details
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function drawSkyGradient(ctx: CanvasRenderingContext2D, top: string, mid: string, bot: string) {
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, SCENE_W, 70);
  ctx.fillStyle = mid;
  ctx.fillRect(0, 70, SCENE_W, 50);
  ctx.fillStyle = bot;
  ctx.fillRect(0, 120, SCENE_W, 60);
}

function drawMoon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, halo: string) {
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawPixelBolt(ctx: CanvasRenderingContext2D, x0: number, y0: number, y1: number, color: string, seed: number) {
  let x = x0;
  let y = y0;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  while (y < y1) {
    x += (hash(seed + y) - 0.5) * 26;
    y += 12 + hash(seed + y + 5) * 14;
    ctx.lineTo(Math.round(x), Math.round(Math.min(y, y1)));
  }
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawSkyline(ctx: CanvasRenderingContext2D, t: number, yBase: number, buildingColor: string, windowColor: string, pan: number, fire = false) {
  for (let i = -2; i < 20; i++) {
    const bw = 18 + Math.floor(hash(i * 11) * 18);
    const bh = 36 + Math.floor(hash(i * 23) * 68);
    const bx = Math.round(i * 20 - (pan % 20));
    const by = yBase - bh;
    ctx.fillStyle = buildingColor;
    ctx.fillRect(bx, by, bw, bh);
    // Subtle roof trim
    ctx.fillStyle = '#090d14';
    ctx.fillRect(bx, by, bw, 2);
    // Windows
    for (let wy = by + 6; wy < yBase - 8; wy += 7) {
      for (let wx = bx + 3; wx < bx + bw - 4; wx += 5) {
        const lit = hash(i * 97 + wx * 3 + wy * 7) > 0.55;
        if (lit) {
          const blink = hash(i * 13 + wx + wy) > 0.9 ? Math.sin(t * 7 + i) > 0 : true;
          if (blink) {
            ctx.fillStyle = fire && hash(i + wy) > 0.72 ? '#f97316' : windowColor;
            ctx.fillRect(wx, wy, 2, 3);
          }
        }
      }
    }
    if (fire && hash(i * 31) > 0.75) {
      const fh = 6 + Math.sin(t * 10 + i) * 3;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
      ctx.fillRect(bx + 4, by - fh, 6, fh);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(bx + 5, by - fh * 0.5, 4, fh * 0.5);
    }
  }
}

function drawZombieSilhouettes(ctx: CanvasRenderingContext2D, t: number, count: number, yBase: number, color: string, eyeColor: string, pan = 0, scale = 1) {
  for (let i = 0; i < count; i++) {
    const base = hash(i * 41) * SCENE_W;
    const x = Math.round(((base + t * (5 + hash(i * 19) * 8) - pan * 0.3) % (SCENE_W + 30)) - 15);
    const bob = Math.abs(Math.sin(t * 4 + i)) * 2;
    const y = Math.round(yBase - bob);
    const s = scale * (0.85 + hash(i * 7) * 0.3);
    ctx.fillStyle = color;
    // Legs
    ctx.fillRect(x - Math.round(2 * s), y - Math.round(6 * s), Math.round(2 * s), Math.round(6 * s));
    ctx.fillRect(x + Math.round(1 * s), y - Math.round(6 * s), Math.round(2 * s), Math.round(6 * s));
    // Torso
    ctx.fillRect(x - Math.round(3 * s), y - Math.round(14 * s), Math.round(7 * s), Math.round(9 * s));
    // Outstretched arms
    ctx.fillRect(x + Math.round(3 * s), y - Math.round(13 * s), Math.round(5 * s), Math.round(2 * s));
    // Head
    ctx.fillRect(x - Math.round(2 * s), y - Math.round(19 * s), Math.round(5 * s), Math.round(5 * s));
    // Glowing eyes
    ctx.fillStyle = eyeColor;
    ctx.fillRect(x + Math.round(1 * s), y - Math.round(17 * s), 1, 1);
  }
}

function drawHelicopter(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, spotlight = true) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (spotlight) {
    const g = ctx.createLinearGradient(6, 10, 42, 110);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
    g.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(4, 10);
    ctx.lineTo(-28, 120);
    ctx.lineTo(64, 120);
    ctx.closePath();
    ctx.fill();
  }
  // Tail boom
  ctx.fillStyle = '#334155';
  ctx.fillRect(-38, -2, 24, 5);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-40, -9, 5, 11);
  // Tail rotor
  ctx.fillStyle = Math.sin(t * 48) > 0 ? '#94a3b8' : '#e2e8f0';
  ctx.fillRect(-42, -13, 2, 16);
  // Body
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-16, -8, 34, 16);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-14, -7, 28, 5);
  // Cockpit glass
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(8, -5, 9, 8);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(10, -4, 4, 3);
  // Red rescue stripe
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-12, 2, 18, 2);
  // Blinking nav lights
  if (Math.sin(t * 8) > 0) {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-39, -10, 2, 2);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(17, 0, 2, 2);
  }
  // Skids
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-12, 8, 2, 4);
  ctx.fillRect(8, 8, 2, 4);
  ctx.fillRect(-16, 12, 32, 2);
  // Main rotor mast & blades
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-1, -13, 3, 5);
  const bladeW = 28 + Math.sin(t * 54) * 20;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.fillRect(-bladeW, -14, bladeW * 2, 2);
  ctx.restore();
}

function drawBossFigure(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  kind: 'titan' | 'cyborg' | 'plague' | 'necro' | 'acid' | 'void'
) {
  const bob = Math.round(Math.sin(t * 4) * 2);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  // Aura glow
  const auraColor =
    kind === 'titan'
      ? 'rgba(239, 68, 68, 0.25)'
      : kind === 'cyborg'
      ? 'rgba(244, 63, 94, 0.28)'
      : kind === 'plague'
      ? 'rgba(45, 212, 191, 0.26)'
      : kind === 'necro'
      ? 'rgba(168, 85, 247, 0.3)'
      : kind === 'acid'
      ? 'rgba(163, 230, 53, 0.28)'
      : 'rgba(232, 121, 249, 0.34)';
  ctx.fillStyle = auraColor;
  ctx.beginPath();
  ctx.arc(0, -18, 42 + Math.sin(t * 5) * 4, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-12, 4, 9, 20);
  ctx.fillRect(3, 4, 9, 20);

  if (kind === 'titan') {
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(-22, -32, 44, 38);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(-18, -28, 36, 26);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-28, -28, 10, 26);
    ctx.fillRect(18, -28, 10, 26);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-10, -48, 20, 18);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-6, -42, 4, 3);
    ctx.fillRect(2, -42, 4, 3);
  } else if (kind === 'cyborg') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-20, -34, 40, 40);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-16, -30, 32, 16);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-28, -24, 10, 18);
    ctx.fillRect(18, -24, 16, 8); // plasma cannon
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(32, -23, 5, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-9, -48, 18, 15);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(-6, -43, 12, 4);
  } else if (kind === 'plague') {
    ctx.fillStyle = '#115e59';
    ctx.fillRect(-18, -32, 36, 40);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-14, -28, 28, 32);
    // Cloak hood & crow beak
    ctx.fillStyle = '#134e4a';
    ctx.fillRect(-11, -50, 22, 20);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(2, -42, 14, 5);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(-5, -43, 4, 3);
    ctx.fillRect(3, -43, 4, 3);
    // Toxic lantern
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(-26, -12, 6, 9);
  } else if (kind === 'necro') {
    // Rotating runes behind boss
    for (let k = 0; k < 6; k++) {
      const a = t * 1.4 + (k * Math.PI * 2) / 6;
      ctx.fillStyle = k % 2 === 0 ? '#c084fc' : '#f0abfc';
      ctx.fillRect(Math.round(Math.cos(a) * 34), Math.round(-20 + Math.sin(a) * 20), 4, 4);
    }
    ctx.fillStyle = '#2e1065';
    ctx.fillRect(-16, -34, 32, 42);
    ctx.fillStyle = '#581c87';
    ctx.fillRect(-12, -30, 24, 30);
    // Hooded skull
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(-10, -52, 20, 20);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-6, -46, 12, 10);
    ctx.fillStyle = '#d946ef';
    ctx.fillRect(-4, -43, 3, 3);
    ctx.fillRect(1, -43, 3, 3);
    // Staff
    ctx.fillStyle = '#78350f';
    ctx.fillRect(18, -52, 3, 58);
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(16, -58, 7, 7);
  } else if (kind === 'acid') {
    ctx.fillStyle = '#365314';
    ctx.fillRect(-18, -32, 36, 38);
    ctx.fillStyle = '#65a30d';
    ctx.fillRect(-12, -26, 24, 24);
    // Glowing acid sacs
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(-24, -28, 8, 12);
    ctx.fillRect(16, -28, 8, 12);
    // Crown head
    ctx.fillStyle = '#4d7c0f';
    ctx.fillRect(-10, -50, 20, 18);
    ctx.fillStyle = '#d9f99d';
    ctx.fillRect(-8, -56, 3, 6);
    ctx.fillRect(-1, -59, 3, 9);
    ctx.fillRect(6, -56, 3, 6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-5, -43, 4, 3);
    ctx.fillRect(2, -43, 4, 3);
  } else {
    // Void Overlord
    const pulse = Math.sin(t * 6) * 4;
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -18, 36 + pulse, 44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1e0b36';
    ctx.fillRect(-20, -38, 40, 46);
    ctx.fillStyle = '#581c87';
    ctx.fillRect(-16, -34, 32, 34);
    ctx.fillStyle = '#090212';
    ctx.fillRect(-11, -56, 22, 20);
    ctx.fillStyle = '#f0abfc';
    ctx.fillRect(-6, -49, 4, 3);
    ctx.fillRect(2, -49, 4, 3);
    // Floating shards
    for (let s = 0; s < 4; s++) {
      const a = -t * 2 + (s * Math.PI) / 2;
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(Math.round(Math.cos(a) * 28), Math.round(-30 + Math.sin(a) * 14), 5, 5);
    }
  }
  ctx.restore();
}

export function renderCinematicScene(
  ctx: CanvasRenderingContext2D,
  scene: CinematicSceneId,
  t: number,
  appearance?: PlayerAppearance
): void {
  ctx.imageSmoothingEnabled = false;
  const pan = t * 14;

  switch (scene) {
    case 'city_alarm': {
      drawSkyGradient(ctx, '#090512', '#260b1c', '#45121e');
      drawMoon(ctx, 250, 36, 13, '#fef3c7', 'rgba(239, 68, 68, 0.22)');
      drawSkyline(ctx, t, 148, '#0e131d', '#fde68a', pan * 0.4, true);
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(0, 146, SCENE_W, 34);
      // Sweeping red siren wash
      const s = 0.08 + Math.max(0, Math.sin(t * 6)) * 0.16;
      ctx.fillStyle = `rgba(239, 68, 68, ${s})`;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      break;
    }
    case 'police_crash': {
      drawSkyGradient(ctx, '#070b14', '#111b2e', '#1e293b');
      drawSkyline(ctx, t, 128, '#0b101b', '#93c5fd', pan * 0.2, false);
      ctx.fillStyle = '#181c24';
      ctx.fillRect(0, 126, SCENE_W, 54);
      // Crashed police car
      ctx.save();
      ctx.translate(155, 136);
      ctx.rotate(-0.08);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-38, -14, 76, 22);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-16, -24, 34, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-12, -22, 12, 8);
      ctx.fillRect(3, -22, 11, 8);
      // Flashing red/blue siren bar
      ctx.fillStyle = Math.sin(t * 14) > 0 ? '#ef4444' : '#3b82f6';
      ctx.fillRect(-4, -27, 8, 3);
      ctx.fillStyle = Math.sin(t * 14) > 0 ? 'rgba(239,68,68,0.28)' : 'rgba(59,130,246,0.28)';
      ctx.beginPath();
      ctx.arc(0, -26, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Rising smoke
      for (let i = 0; i < 6; i++) {
        const sy = 122 - ((t * 18 + i * 16) % 85);
        const sx = 125 + Math.sin(t * 2 + i) * 10;
        ctx.fillStyle = `rgba(30, 41, 59, ${0.65 - (122 - sy) / 140})`;
        ctx.fillRect(Math.round(sx), Math.round(sy), 14, 10);
      }
      if (Math.sin(t * 2.1) > 0.88) {
        drawPixelBolt(ctx, 82, 0, 128, '#bae6fd', Math.floor(t * 10));
      }
      break;
    }
    case 'squad_ready': {
      drawSkyGradient(ctx, '#090e18', '#152033', '#233247');
      drawSkyline(ctx, t, 134, '#0c121e', '#fbbf24', 0, false);
      ctx.fillStyle = '#11161f';
      ctx.fillRect(0, 132, SCENE_W, 48);
      // Warm streetlamp cone
      const lg = ctx.createRadialGradient(160, 118, 8, 160, 132, 95);
      lg.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
      lg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      // Flanking allies
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(104, 104, 14, 30);
      ctx.fillRect(202, 104, 14, 30);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(107, 100, 8, 6);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(205, 100, 8, 6);
      // Live player avatar cameo in the center
      if (appearance) {
        drawSurvivorPreview(ctx, 160, 124, 1.45, 0, 'rifle', appearance, t, false, 'front');
      } else {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(152, 96, 16, 36);
      }
      break;
    }
    case 'plaza_storm': {
      drawSkyGradient(ctx, '#070b15', '#101d35', '#1a2d4c');
      drawMoon(ctx, 64, 36, 11, '#e0f2fe', 'rgba(186, 230, 253, 0.2)');
      drawSkyline(ctx, t, 128, '#0c1220', '#fde68a', pan * 0.5, false);
      // Plaza ground & central fountain
      ctx.fillStyle = '#191e26';
      ctx.fillRect(0, 126, SCENE_W, 54);
      ctx.fillStyle = '#334155';
      ctx.fillRect(126, 120, 68, 20);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(132, 123, 56, 8);
      if (Math.sin(t * 2.6) > 0.72) {
        drawPixelBolt(ctx, 210, 0, 126, '#e0f2fe', Math.floor(t * 8));
        ctx.fillStyle = 'rgba(224, 242, 254, 0.24)';
        ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      }
      drawZombieSilhouettes(ctx, t, 5, 148, '#0a0f18', '#ef4444', pan);
      break;
    }
    case 'fountain_horde': {
      drawSkyGradient(ctx, '#0a0f19', '#1b1d2b', '#2b2131');
      ctx.fillStyle = '#191e26';
      ctx.fillRect(0, 108, SCENE_W, 72);
      ctx.fillStyle = '#475569';
      ctx.fillRect(122, 102, 76, 24);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(128, 106, 64, 8);
      drawZombieSilhouettes(ctx, t * 1.4, 13, 152, '#0f172a', '#f87171', pan, 1.05);
      // Sandbag barricade & muzzle flashes
      ctx.fillStyle = '#78716c';
      ctx.fillRect(12, 140, 48, 14);
      if (Math.sin(t * 18) > 0.5) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(58, 130, 14, 4);
      }
      break;
    }
    case 'boss_titan': {
      drawSkyGradient(ctx, '#16070a', '#2b0d12', '#451215');
      drawSkyline(ctx, t, 126, '#14080a', '#ef4444', 0, true);
      ctx.fillStyle = '#171216';
      ctx.fillRect(0, 124, SCENE_W, 56);
      drawBossFigure(ctx, 160, 118, t, 'titan');
      if (Math.sin(t * 3.1) > 0.8) drawPixelBolt(ctx, 160, 0, 75, '#fca5a5', Math.floor(t * 12));
      break;
    }
    case 'plaza_escape': {
      drawSkyGradient(ctx, '#0a1220', '#16253b', '#213652');
      drawSkyline(ctx, t, 124, '#0c131f', '#fde047', -pan * 0.4, false);
      ctx.fillStyle = '#18202c';
      ctx.fillRect(0, 122, SCENE_W, 58);
      // Glowing metro stairs entrance
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(120, 92, 80, 38);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(126, 98, 68, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(136, 112, 48, 2);
      ctx.fillRect(142, 118, 36, 2);
      ctx.fillRect(148, 124, 24, 2);
      if (appearance) {
        drawSurvivorPreview(ctx, 160 + Math.sin(t * 2) * 3, 134, 1.15, 0, 'shotgun', appearance, t, true, 'front');
      }
      break;
    }
    case 'metro_descent': {
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      // Concrete tunnel arches
      for (let i = 0; i < 6; i++) {
        const inset = i * 24;
        ctx.strokeStyle = `rgba(51, 65, 85, ${0.9 - i * 0.12})`;
        ctx.lineWidth = 6;
        ctx.strokeRect(inset, inset * 0.5, SCENE_W - inset * 2, SCENE_H - inset);
      }
      // Flickering fluorescent strips
      if (Math.sin(t * 15) > -0.6) {
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(128, 18, 64, 3);
      }
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(140, 44, 40, 2);
      drawZombieSilhouettes(ctx, t, 4, 148, '#090d14', '#38bdf8', 0, 1.1);
      break;
    }
    case 'metro_train': {
      ctx.fillStyle = '#11161f';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      // Tile wall backdrop
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 22, SCENE_W, 82);
      for (let tx = 0; tx < SCENE_W; tx += 16) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(tx, 22, 1, 82);
      }
      // Passing subway car
      const trainX = Math.round(((t * 68) % (SCENE_W + 220)) - 220);
      ctx.fillStyle = '#334155';
      ctx.fillRect(trainX, 62, 190, 56);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(trainX, 92, 190, 5);
      for (let wx = 12; wx < 175; wx += 26) {
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(trainX + wx, 72, 16, 14);
      }
      // Platform
      ctx.fillStyle = '#181c22';
      ctx.fillRect(0, 118, SCENE_W, 62);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 118, SCENE_W, 3);
      break;
    }
    case 'boss_cyborg': {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 122, SCENE_W, 58);
      // Horizontal laser scan lines
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.fillRect(0, Math.round((t * 90) % 140), SCENE_W, 3);
      drawBossFigure(ctx, 160, 118, t, 'cyborg');
      break;
    }
    case 'metro_breakout': {
      ctx.fillStyle = '#0d141f';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.fillStyle = '#182430';
      ctx.fillRect(0, 110, SCENE_W, 70);
      // Radio console waveform
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(88, 52, 144, 64);
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 96; x < 224; x += 4) {
        const y = 84 + Math.sin(t * 14 + x * 0.25) * (8 + Math.sin(t * 3 + x) * 6);
        if (x === 96) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      break;
    }
    case 'hospital_exterior': {
      drawSkyGradient(ctx, '#091519', '#122930', '#1c3e45');
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(62, 34, 196, 108);
      ctx.fillStyle = '#334155';
      ctx.fillRect(62, 34, 196, 8);
      // Red hospital cross
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(154, 48, 12, 32);
      ctx.fillRect(144, 58, 32, 12);
      // Parked ambulance with flashing lights
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(28, 118, 66, 28);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(28, 130, 66, 4);
      ctx.fillStyle = Math.sin(t * 12) > 0 ? '#ef4444' : '#38bdf8';
      ctx.fillRect(74, 114, 10, 4);
      ctx.fillStyle = '#131d21';
      ctx.fillRect(0, 144, SCENE_W, 36);
      break;
    }
    case 'hospital_corridor': {
      ctx.fillStyle = '#132024';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      // Sterile tiled corridor perspective
      ctx.fillStyle = '#1e2d33';
      ctx.fillRect(0, 112, SCENE_W, 68);
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = '#0f171c';
        ctx.fillRect(i * 34, 24, 2, 88);
      }
      // Emergency green/cyan flicker
      const glow = Math.sin(t * 9) > -0.3 ? 'rgba(45, 212, 191, 0.2)' : 'rgba(239, 68, 68, 0.16)';
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      drawZombieSilhouettes(ctx, t, 6, 146, '#0d1a1f', '#2dd4bf', pan * 0.6);
      break;
    }
    case 'boss_plague': {
      drawSkyGradient(ctx, '#061414', '#0d2b2b', '#134e4a');
      ctx.fillStyle = '#0d1e20';
      ctx.fillRect(0, 122, SCENE_W, 58);
      drawBossFigure(ctx, 160, 120, t, 'plague');
      break;
    }
    case 'serum_recovery': {
      ctx.fillStyle = '#0b181d';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      // Glowing antiviral vial pedestal
      const vg = ctx.createRadialGradient(160, 88, 4, 160, 88, 70);
      vg.addColorStop(0, 'rgba(45, 212, 191, 0.45)');
      vg.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.fillStyle = '#334155';
      ctx.fillRect(142, 110, 36, 52);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(154, 68, 12, 36);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(156, 78 + Math.sin(t * 4) * 2, 8, 22);
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(157, 80, 2, 14);
      break;
    }
    case 'forest_fog': {
      drawSkyGradient(ctx, '#060f0d', '#0f231e', '#19352b');
      drawMoon(ctx, 232, 38, 13, '#dcfce7', 'rgba(134, 239, 172, 0.22)');
      // Parallax pine trees
      for (let i = 0; i < 16; i++) {
        const tx = Math.round(((i * 26 - pan * 0.6) % (SCENE_W + 40) + SCENE_W + 40) % (SCENE_W + 40) - 20);
        const th = 58 + hash(i * 17) * 44;
        ctx.fillStyle = '#071410';
        ctx.beginPath();
        ctx.moveTo(tx, 148 - th);
        ctx.lineTo(tx - 16, 148);
        ctx.lineTo(tx + 16, 148);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#0d1a14';
      ctx.fillRect(0, 146, SCENE_W, 34);
      if (Math.sin(t * 2.3) > 0.78) {
        drawPixelBolt(ctx, 110, 0, 132, '#dcfce7', Math.floor(t * 9));
      }
      break;
    }
    case 'cabin_radio': {
      drawSkyGradient(ctx, '#081210', '#112620', '#1a332a');
      // Cabin silhouette
      ctx.fillStyle = '#291a12';
      ctx.fillRect(102, 84, 116, 62);
      ctx.fillStyle = '#1c120d';
      ctx.beginPath();
      ctx.moveTo(92, 86);
      ctx.lineTo(160, 48);
      ctx.lineTo(228, 86);
      ctx.closePath();
      ctx.fill();
      // Warm window glow + radio mast
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(124, 102, 22, 18);
      ctx.fillRect(174, 102, 22, 18);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(204, 24, 2, 48);
      if (Math.sin(t * 8) > 0) {
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(205, 24, 8 + Math.sin(t * 16) * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#0c1712';
      ctx.fillRect(0, 144, SCENE_W, 36);
      break;
    }
    case 'boss_necro': {
      drawSkyGradient(ctx, '#0b0517', '#1e0b36', '#321054');
      ctx.fillStyle = '#0f0a1c';
      ctx.fillRect(0, 124, SCENE_W, 56);
      drawBossFigure(ctx, 160, 120, t, 'necro');
      break;
    }
    case 'forest_clearing': {
      drawSkyGradient(ctx, '#081412', '#132622', '#1b352e');
      ctx.fillStyle = '#111d18';
      ctx.fillRect(0, 116, SCENE_W, 64);
      // Secret Bio-X hatch opening with green light
      ctx.fillStyle = '#334155';
      ctx.fillRect(114, 108, 92, 34);
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(126, 116, 68, 18);
      const hg = ctx.createLinearGradient(160, 40, 160, 130);
      hg.addColorStop(0, 'rgba(163, 230, 53, 0)');
      hg.addColorStop(1, 'rgba(163, 230, 53, 0.36)');
      ctx.fillStyle = hg;
      ctx.fillRect(120, 40, 80, 80);
      break;
    }
    case 'lab_airlock': {
      ctx.fillStyle = '#0c131d';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      // Heavy blast doors
      const open = Math.min(28, Math.max(0, (t - 0.8) * 14));
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 160 - open, SCENE_H);
      ctx.fillRect(160 + open, 0, 160 - open, SCENE_H);
      // Red warning stripes
      ctx.fillStyle = Math.sin(t * 10) > 0 ? '#ef4444' : '#7f1d1d';
      ctx.fillRect(0, 16, SCENE_W, 6);
      ctx.fillRect(0, 146, SCENE_W, 6);
      // Glowing interior behind doors
      ctx.fillStyle = '#164e63';
      ctx.fillRect(160 - open, 0, open * 2, SCENE_H);
      break;
    }
    case 'bio_breach': {
      drawSkyGradient(ctx, '#0a140d', '#112612', '#1a3514');
      ctx.fillStyle = '#111821';
      ctx.fillRect(0, 120, SCENE_W, 60);
      // 4 glowing bio containment vats
      for (let i = 0; i < 4; i++) {
        const vx = 42 + i * 68;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(vx, 42, 32, 82);
        ctx.fillStyle = i === 1 ? '#365314' : '#84cc16';
        ctx.fillRect(vx + 4, 48, 24, 68);
        // Rising bubbles
        const by = 110 - ((t * 28 + i * 19) % 58);
        ctx.fillStyle = '#d9f99d';
        ctx.fillRect(vx + 10 + Math.sin(t * 4 + i) * 4, by, 4, 4);
      }
      break;
    }
    case 'boss_acid': {
      drawSkyGradient(ctx, '#0b1908', '#1a3510', '#2e4f16');
      ctx.fillStyle = '#111b0d';
      ctx.fillRect(0, 124, SCENE_W, 56);
      drawBossFigure(ctx, 160, 120, t, 'acid');
      break;
    }
    case 'lab_meltdown': {
      drawSkyGradient(ctx, '#260808', '#4d130a', '#7c2d12');
      ctx.fillStyle = '#1c1010';
      ctx.fillRect(0, 124, SCENE_W, 56);
      // Pulsing core overload flash
      const pulse = 0.25 + Math.max(0, Math.sin(t * 14)) * 0.35;
      ctx.fillStyle = `rgba(249, 115, 22, ${pulse})`;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      // Broken vats & rising fire
      for (let i = 0; i < 5; i++) {
        const fx = 30 + i * 60;
        const fh = 22 + Math.sin(t * 12 + i) * 14;
        ctx.fillStyle = '#f97316';
        ctx.fillRect(fx, 124 - fh, 26, fh);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(fx + 6, 124 - fh * 0.6, 14, fh * 0.6);
      }
      break;
    }
    case 'port_storm': {
      drawSkyGradient(ctx, '#07111c', '#0f2338', '#1c3b57');
      drawSkyline(ctx, t, 126, '#0d1926', '#fbbf24', pan * 0.3, false);
      // Ocean waves
      ctx.fillStyle = '#0c2740';
      ctx.fillRect(0, 126, SCENE_W, 54);
      for (let wx = 0; wx < SCENE_W; wx += 22) {
        const wy = 134 + Math.sin(t * 4 + wx * 0.1) * 3;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(wx, wy, 12, 2);
      }
      // Harbor crane silhouette
      ctx.fillStyle = '#0b1119';
      ctx.fillRect(216, 40, 10, 92);
      ctx.fillRect(160, 44, 110, 6);
      if (Math.sin(t * 2.8) > 0.78) {
        drawPixelBolt(ctx, 90, 0, 126, '#bae6fd', Math.floor(t * 11));
      }
      break;
    }
    case 'container_standoff': {
      drawSkyGradient(ctx, '#08121d', '#14263b', '#1e3a52');
      ctx.fillStyle = '#181e24';
      ctx.fillRect(0, 116, SCENE_W, 64);
      // Colorful shipping containers
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(16, 78, 92, 46);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(212, 78, 92, 46);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(126, 92, 68, 32);
      if (appearance) {
        drawSurvivorPreview(ctx, 160, 134, 1.35, 0, 'minigun', appearance, t, false, 'front');
      }
      break;
    }
    case 'boss_void': {
      drawSkyGradient(ctx, '#0b0314', '#22093b', '#3b0f5e');
      ctx.fillStyle = '#0e0717';
      ctx.fillRect(0, 126, SCENE_W, 54);
      drawBossFigure(ctx, 160, 122, t, 'void');
      if (Math.sin(t * 3.5) > 0.8) drawPixelBolt(ctx, 160, 0, 90, '#f0abfc', Math.floor(t * 14));
      break;
    }
    case 'heli_approach': {
      drawSkyGradient(ctx, '#08111d', '#12243a', '#1d3654');
      ctx.fillStyle = '#181e24';
      ctx.fillRect(0, 136, SCENE_W, 44);
      // Helipad H marking
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.strokeRect(126, 144, 68, 22);
      drawHelicopter(ctx, 160 + Math.sin(t * 1.4) * 14, 54 + Math.sin(t * 2) * 5, t, true);
      break;
    }
    case 'heli_escape': {
      drawSkyGradient(ctx, '#1b1124', '#4d2236', '#9a4026');
      drawSkyline(ctx, t, 148, '#170f19', '#fde047', pan * 0.8, true);
      const hx = Math.round(90 + t * 24);
      const hy = Math.round(74 - t * 6);
      drawHelicopter(ctx, Math.min(240, hx), Math.max(36, hy), t, false);
      break;
    }
    case 'dawn_city': {
      drawSkyGradient(ctx, '#1f2347', '#6d3b4d', '#d97706');
      // Rising golden dawn sun
      drawMoon(ctx, 160, Math.round(126 - Math.min(28, t * 5)), 24, '#fef08a', 'rgba(251, 191, 36, 0.35)');
      drawSkyline(ctx, t, 146, '#14111c', '#fde68a', pan * 0.2, true);
      ctx.fillStyle = '#120e17';
      ctx.fillRect(0, 144, SCENE_W, 36);
      break;
    }
    case 'radio_cliffhanger': {
      ctx.fillStyle = '#06030d';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      // Mysterious purple radar & waveform
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.32)';
      ctx.lineWidth = 1;
      for (let r = 18; r <= 78; r += 20) {
        ctx.beginPath();
        ctx.arc(160, 82, r + Math.sin(t * 3) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 60; x <= 260; x += 4) {
        const env = Math.sin(((x - 60) / 200) * Math.PI);
        const y = 82 + Math.sin(t * 18 + x * 0.22) * 24 * env;
        if (x === 60) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#f0abfc';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SECTOR 02 — SEÑAL ACTIVA', 160, 142);
      break;
    }
  }
}

function renderWeather(ctx: CanvasRenderingContext2D, weather: CinematicWeather, t: number) {
  if (weather === 'none') return;
  if (weather === 'rain' || weather === 'storm' || weather === 'acid') {
    ctx.strokeStyle =
      weather === 'acid' ? 'rgba(163, 230, 53, 0.55)' : 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = 1;
    const count = weather === 'storm' ? 62 : 42;
    for (let i = 0; i < count; i++) {
      const rx = ((hash(i * 19) * SCENE_W - t * 90) % SCENE_W + SCENE_W) % SCENE_W;
      const ry = ((hash(i * 37) * SCENE_H + t * 230) % SCENE_H + SCENE_H) % SCENE_H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 11);
      ctx.stroke();
    }
  } else if (weather === 'fog') {
    for (let i = 0; i < 6; i++) {
      const fx = ((hash(i * 23) * SCENE_W + t * 12) % (SCENE_W + 100)) - 50;
      const fy = 90 + i * 14;
      ctx.fillStyle = 'rgba(203, 213, 225, 0.14)';
      ctx.fillRect(Math.round(fx - 40), fy, 80, 18);
    }
  } else if (weather === 'embers' || weather === 'spores') {
    for (let i = 0; i < 28; i++) {
      const ex = ((hash(i * 13) * SCENE_W + Math.sin(t * 2 + i) * 14) % SCENE_W + SCENE_W) % SCENE_W;
      const ey = ((hash(i * 29) * SCENE_H - t * (weather === 'embers' ? 32 : 12)) % SCENE_H + SCENE_H) % SCENE_H;
      ctx.fillStyle = weather === 'embers' ? (i % 2 === 0 ? '#fde047' : '#f97316') : '#a3e635';
      ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
    }
  }
}

function PortraitBox({
  portrait,
  color,
  appearance,
}: {
  portrait: PortraitId;
  color: string;
  appearance?: PlayerAppearance;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, 48, 48);

    if (portrait === 'player' && appearance) {
      drawSurvivorPreview(ctx, 24, 34, 1.35, 0, 'pistol', appearance, 0, false, 'front');
      return;
    }

    if (portrait === 'commander') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(10, 32, 28, 16);
      ctx.fillStyle = '#f1c27d';
      ctx.fillRect(15, 14, 18, 18);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(12, 8, 24, 8);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(18, 10, 12, 2);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(18, 21, 3, 3);
      ctx.fillRect(27, 21, 3, 3);
    } else if (portrait === 'doctor') {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(10, 32, 28, 16);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(20, 34, 8, 10);
      ctx.fillStyle = '#f5d0b5';
      ctx.fillRect(15, 14, 18, 18);
      ctx.fillStyle = '#334155';
      ctx.fillRect(13, 9, 22, 10);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(17, 20, 14, 4);
    } else if (portrait === 'tech') {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(10, 32, 28, 16);
      ctx.fillStyle = '#f1c27d';
      ctx.fillRect(15, 14, 18, 18);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(14, 9, 20, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(16, 20, 16, 4);
    } else if (portrait === 'pilot') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(10, 32, 28, 16);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(13, 10, 22, 20);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(16, 17, 16, 7);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(18, 19, 12, 3);
    } else if (portrait === 'boss') {
      ctx.fillStyle = '#1f080e';
      ctx.fillRect(0, 0, 48, 48);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(12, 10, 24, 28);
      ctx.fillStyle = color;
      ctx.fillRect(16, 21, 5, 4);
      ctx.fillRect(27, 21, 5, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(17, 30, 14, 4);
    } else if (portrait === 'radio') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(12, 12, 24, 28);
      ctx.fillStyle = color;
      ctx.fillRect(16, 16, 16, 8);
      ctx.fillStyle = '#475569';
      ctx.fillRect(16, 28, 16, 8);
      ctx.fillRect(30, 4, 2, 10);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(14, 14, 20, 20);
      ctx.fillStyle = color;
      ctx.fillRect(20, 20, 8, 8);
    }
  }, [portrait, color, appearance]);

  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      className="h-14 w-14 shrink-0 border-2 bg-[#090d14]"
      style={{ borderColor: color, imageRendering: 'pixelated' }}
    />
  );
}

interface CinematicPlayerProps {
  cinematic: CinematicDef;
  appearance?: PlayerAppearance;
  onComplete: () => void;
  onSkip: () => void;
}

export function CinematicPlayer({
  cinematic,
  appearance,
  onComplete,
  onSkip,
}: CinematicPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shotIdx, setShotIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const shotStartRef = useRef(performance.now());
  const shot: CinematicShot = cinematic.shots[shotIdx] || cinematic.shots[0];

  // Reset on cinematic change
  useEffect(() => {
    setShotIdx(0);
    setTypedLen(0);
    shotStartRef.current = performance.now();
  }, [cinematic.id]);

  // Reset typewriter on shot change
  useEffect(() => {
    setTypedLen(0);
    shotStartRef.current = performance.now();
  }, [shotIdx, cinematic.id]);

  // Typewriter text + retro blips
  useEffect(() => {
    if (typedLen >= shot.text.length) return;
    const tid = window.setTimeout(() => {
      const ch = shot.text[typedLen];
      setTypedLen((n) => n + 1);
      if (ch && ch !== ' ' && ch !== '.' && ch !== ',') {
        retroAudio.playDialogueBlip(shot.voicePitch ?? 1);
      }
    }, 26);
    return () => clearTimeout(tid);
  }, [typedLen, shot.text, shot.voicePitch]);

  // Auto-advance timer
  useEffect(() => {
    if (!autoPlay) return;
    const tid = window.setTimeout(() => {
      if (shotIdx < cinematic.shots.length - 1) {
        setShotIdx((i) => i + 1);
      } else {
        onComplete();
      }
    }, shot.durationSec * 1000);
    return () => clearTimeout(tid);
  }, [autoPlay, shotIdx, shot.durationSec, cinematic.shots.length, onComplete]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
        e.preventDefault();
        if (typedLen < shot.text.length) {
          setTypedLen(shot.text.length);
        } else if (shotIdx < cinematic.shots.length - 1) {
          setShotIdx((i) => i + 1);
        } else {
          onComplete();
        }
      } else if (e.code === 'ArrowLeft' && shotIdx > 0) {
        e.preventDefault();
        setShotIdx((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shotIdx, typedLen, shot.text.length, cinematic.shots.length, onComplete, onSkip]);

  // Canvas animation loop
  useEffect(() => {
    let raf = 0;
    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const t = (now - shotStartRef.current) / 1000;
          ctx.save();
          if (shot.shake && t < 0.65) {
            const mag = (1 - t / 0.65) * 3;
            ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
          }
          renderCinematicScene(ctx, shot.scene, t, appearance);
          renderWeather(ctx, shot.weather, t);

          // Dramatic intro flash
          if (shot.flashColor && t < 0.35) {
            ctx.fillStyle = shot.flashColor;
            ctx.globalAlpha = Math.max(0, (1 - t / 0.35) * 0.55);
            ctx.fillRect(0, 0, SCENE_W, SCENE_H);
            ctx.globalAlpha = 1;
          }

          // Fade-in from black per shot
          if (t < 0.35) {
            ctx.fillStyle = '#05070c';
            ctx.globalAlpha = Math.max(0, 1 - t / 0.35);
            ctx.fillRect(0, 0, SCENE_W, SCENE_H);
            ctx.globalAlpha = 1;
          }

          // Subtle cinematic vignette
          const vig = ctx.createRadialGradient(SCENE_W / 2, SCENE_H / 2, 75, SCENE_W / 2, SCENE_H / 2, 200);
          vig.addColorStop(0, 'rgba(0,0,0,0)');
          vig.addColorStop(1, 'rgba(5,7,12,0.58)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, SCENE_W, SCENE_H);

          // Optional bold title stamp
          if (shot.title && t < 3.6) {
            const a = t < 0.4 ? t / 0.4 : t > 2.9 ? (3.6 - t) / 0.7 : 1;
            ctx.globalAlpha = Math.max(0, Math.min(1, a));
            ctx.fillStyle = 'rgba(5, 7, 12, 0.7)';
            ctx.fillRect(36, 16, SCENE_W - 72, 24);
            ctx.strokeStyle = shot.speakerColor;
            ctx.lineWidth = 1;
            ctx.strokeRect(36, 16, SCENE_W - 72, 24);
            ctx.fillStyle = shot.speakerColor;
            ctx.font = 'bold 11px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(shot.title, SCENE_W / 2, 32);
            ctx.globalAlpha = 1;
          }
          ctx.restore();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [shot, appearance]);

  const handleAdvance = () => {
    retroAudio.unlock();
    if (typedLen < shot.text.length) {
      setTypedLen(shot.text.length);
    } else if (shotIdx < cinematic.shots.length - 1) {
      setShotIdx((i) => i + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex flex-col justify-between bg-[#05070c] text-slate-100">
      {/* Top letterbox bar */}
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#05070c] px-5 py-2.5">
        <div>
          <div
            className="text-sm font-bold tracking-wider text-amber-300"
            style={{ fontFamily: "'Pixelify Sans', sans-serif" }}
          >
            {cinematic.title}
          </div>
          <div className="text-[11px] font-mono text-slate-400">{cinematic.subtitle}</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="flex items-center gap-1 border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 hover:border-amber-400 cursor-pointer"
          >
            {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {autoPlay ? 'Auto' : 'Manual'}
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="flex items-center gap-1 border border-amber-500/70 bg-amber-950/60 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-900/70 cursor-pointer"
          >
            <SkipForward className="h-3 w-3" />
            Omitir (Esc)
          </button>
        </div>
      </div>

      {/* Main pixel-art widescreen canvas */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden bg-black px-4 py-3 cursor-pointer"
        onClick={handleAdvance}
      >
        <div className="relative aspect-video w-full max-w-4xl border-2 border-slate-800 bg-black shadow-[0_0_60px_rgba(0,0,0,0.9)]">
          <canvas
            ref={canvasRef}
            width={SCENE_W}
            height={SCENE_H}
            className="h-full w-full"
            style={{ imageRendering: 'pixelated' }}
          />
          {/* Subtle scanlines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 1px, transparent 1px, transparent 3px)',
            }}
          />
        </div>
      </div>

      {/* Bottom dialogue box letterbox */}
      <div className="border-t border-slate-800/80 bg-[#05070c] px-4 py-3">
        <div className="mx-auto flex max-w-4xl flex-col gap-2.5 border-2 border-slate-700 bg-[#0c1017]/95 p-3.5 sm:flex-row sm:items-center sm:gap-4">
          <PortraitBox
            portrait={shot.portrait}
            color={shot.speakerColor}
            appearance={appearance}
          />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: shot.speakerColor, fontFamily: "'Pixelify Sans', sans-serif" }}
              >
                {shot.speaker}
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                ESCENA {shotIdx + 1} / {cinematic.shots.length}
              </span>
            </div>
            <p className="min-h-[2.6rem] font-mono text-sm leading-relaxed text-slate-100">
              {shot.text.slice(0, typedLen)}
              {typedLen < shot.text.length && (
                <span className="ml-0.5 inline-block h-3.5 w-2 animate-pulse bg-amber-400 align-middle" />
              )}
            </p>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-1.5 sm:flex-col">
            <button
              type="button"
              onClick={handleAdvance}
              className="flex items-center gap-1 border border-amber-400 bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/35 cursor-pointer"
            >
              {shotIdx < cinematic.shots.length - 1 ? (
                <>
                  Siguiente
                  <ChevronRight className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Continuar
                  <FastForward className="h-3.5 w-3.5" />
                </>
              )}
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={shotIdx === 0}
                onClick={() => setShotIdx((i) => Math.max(0, i - 1))}
                className="border border-slate-700 bg-slate-900 p-1 text-slate-300 disabled:opacity-35 cursor-pointer disabled:cursor-default"
                title="Escena anterior"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-center gap-1 px-1">
                {cinematic.shots.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 w-3 ${idx === shotIdx ? 'bg-amber-400' : idx < shotIdx ? 'bg-amber-700' : 'bg-slate-700'}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
