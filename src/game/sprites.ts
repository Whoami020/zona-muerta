import { WEAPONS, type DefenseTypeId, type WeaponId } from '../../shared/catalog.ts';
import {
  ELITE_MUTATIONS,
  MAPS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type BossType,
  type EliteMutation,
  type MapId,
  type PickupType,
  type RectObstacle,
  type ZombieType,
} from '../../shared/types.ts';
import { drawWeaponSprite, getWeaponGrip } from './weaponSprites.ts';
import {
  DEFAULT_APPEARANCE,
  getCosmeticById,
  sanitizeAppearance,
  type PlayerAppearance,
} from '../../shared/cosmetics.ts';
import {
  PERKS,
  PETS,
  WEAPON_SKINS,
  type MiniMissionState,
  type PerkId,
  type PetId,
} from '../../shared/features.ts';

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawPx(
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

function drawCrack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  color: string,
  rand: () => number
): void {
  let cx = x;
  let cy = y;
  for (let i = 0; i < len; i++) {
    drawPx(ctx, cx, cy, 2, 2, color);
    cx += rand() < 0.5 ? 2 : -1;
    cy += rand() < 0.6 ? 2 : 0;
  }
}

const groundCache = new Map<MapId, HTMLCanvasElement>();

export function getMapGroundCanvas(mapId: MapId): HTMLCanvasElement {
  const cached = groundCache.get(mapId);
  if (cached) return cached;

  const map = MAPS[mapId];
  const c = makeCanvas(WORLD_WIDTH, WORLD_HEIGHT);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  let seed = mapId.charCodeAt(0) * 997 + mapId.charCodeAt(1) * 131 + mapId.length * 53;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  if (mapId === 'plaza') {
    // Deep asphalt base
    drawPx(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, '#171c24');
    // Subtle asphalt grain
    for (let y = 0; y < WORLD_HEIGHT; y += 6) {
      for (let x = 0; x < WORLD_WIDTH; x += 6) {
        const v = rand();
        if (v < 0.22) drawPx(ctx, x, y, 2, 2, '#1e2530');
        else if (v > 0.88) drawPx(ctx, x, y, 2, 2, '#10141c');
      }
    }
    // Sidewalks with tiled paving slabs & bevel curbs
    const drawSidewalk = (sx: number, sy: number, sw: number, sh: number) => {
      drawPx(ctx, sx, sy, sw, sh, '#2c3442');
      for (let y = sy; y < sy + sh; y += 24) {
        for (let x = sx; x < sx + sw; x += 24) {
          drawPx(ctx, x, y, 23, 23, ((x / 24 + y / 24) | 0) % 2 === 0 ? '#313a49' : '#2a323f');
          if (rand() < 0.14) drawPx(ctx, x + 3, y + 3, 5, 4, '#242b36');
        }
      }
    };
    drawSidewalk(0, 0, WORLD_WIDTH, 114);
    drawSidewalk(0, WORLD_HEIGHT - 106, WORLD_WIDTH, 106);
    drawSidewalk(0, 114, 112, WORLD_HEIGHT - 220);
    drawSidewalk(WORLD_WIDTH - 112, 114, 112, WORLD_HEIGHT - 220);
    // Curb edges
    drawPx(ctx, 112, 112, WORLD_WIDTH - 224, 4, '#475569');
    drawPx(ctx, 112, WORLD_HEIGHT - 108, WORLD_WIDTH - 224, 4, '#1e2430');
    drawPx(ctx, 110, 112, 4, WORLD_HEIGHT - 218, '#475569');
    drawPx(ctx, WORLD_WIDTH - 114, 112, 4, WORLD_HEIGHT - 218, '#1e2430');

    // Central cobblestone plaza medallion
    drawPx(ctx, 456, 224, 368, 320, '#2a323f');
    drawPx(ctx, 462, 230, 356, 308, '#232a35');
    for (let y = 234; y < 534; y += 16) {
      for (let x = 466; x < 814; x += 16) {
        const alt = ((x / 16 + y / 16) | 0) % 2 === 0;
        drawPx(ctx, x, y, 15, 15, alt ? '#28303d' : '#212834');
      }
    }
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(462, 230, 356, 308);
    // Subtle decorative corner planters
    const planters = [
      [476, 244],
      [776, 244],
      [476, 496],
      [776, 496],
    ];
    for (const [px, py] of planters) {
      drawPx(ctx, px, py, 28, 28, '#3f4959');
      drawPx(ctx, px + 3, py + 3, 22, 22, '#2d2219');
      drawPx(ctx, px + 7, py + 7, 14, 14, '#14532d');
      drawPx(ctx, px + 10, py + 10, 8, 6, '#16a34a');
    }

    // Dashed yellow road lanes
    for (let x = 136; x < 440; x += 46) drawPx(ctx, x, 381, 26, 6, '#a17a23');
    for (let x = 842; x < WORLD_WIDTH - 136; x += 46) drawPx(ctx, x, 381, 26, 6, '#a17a23');
    for (let y = 136; y < 220; y += 36) drawPx(ctx, 637, y, 6, 18, '#a17a23');
    for (let y = 552; y < WORLD_HEIGHT - 120; y += 36) drawPx(ctx, 637, y, 6, 18, '#a17a23');

    // Crosswalks (N, S, W, E)
    for (let i = 0; i < 6; i++) {
      drawPx(ctx, 514 + i * 42, 66, 24, 38, '#64748b');
      drawPx(ctx, 514 + i * 42, 68, 24, 4, '#94a3b8');
      drawPx(ctx, 514 + i * 42, WORLD_HEIGHT - 96, 24, 38, '#64748b');
      drawPx(ctx, 514 + i * 42, WORLD_HEIGHT - 94, 24, 4, '#94a3b8');
    }
    for (let i = 0; i < 5; i++) {
      drawPx(ctx, 66, 286 + i * 40, 38, 22, '#64748b');
      drawPx(ctx, WORLD_WIDTH - 104, 286 + i * 40, 38, 22, '#64748b');
    }

    // Manhole covers, storm drains, cracks, newspapers, oil stains
    const manholes = [
      [340, 384],
      [940, 384],
      [640, 175],
      [640, 588],
    ];
    for (const [mx, my] of manholes) {
      drawPx(ctx, mx - 12, my - 12, 24, 24, '#0f141c');
      drawPx(ctx, mx - 10, my - 10, 20, 20, '#334155');
      for (let sy = my - 6; sy <= my + 6; sy += 4) drawPx(ctx, mx - 7, sy, 14, 2, '#1e293b');
    }
    for (let i = 0; i < 16; i++) {
      drawCrack(ctx, 130 + rand() * 1000, 120 + rand() * 520, 5 + Math.floor(rand() * 6), '#0d1118', rand);
    }
    // Rain puddles
    for (let i = 0; i < 6; i++) {
      const px = 140 + rand() * 980;
      const py = 130 + rand() * 500;
      drawPx(ctx, px, py, 26 + rand() * 18, 12 + rand() * 8, 'rgba(30, 58, 95, 0.35)');
      drawPx(ctx, px + 4, py + 2, 10, 2, 'rgba(147, 197, 253, 0.25)');
    }
    // Scattered debris / flyers
    for (let i = 0; i < 24; i++) {
      const fx = 60 + rand() * (WORLD_WIDTH - 120);
      const fy = 60 + rand() * (WORLD_HEIGHT - 120);
      drawPx(ctx, fx, fy, 4, 3, rand() < 0.5 ? '#94a3b8' : '#cbd5e1');
    }
  } else if (mapId === 'metro') {
    // Subterranean tiled floor
    drawPx(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, '#181e27');
    // Outer track trenches
    drawPx(ctx, 0, 42, WORLD_WIDTH, 114, '#12161d');
    drawPx(ctx, 0, WORLD_HEIGHT - 156, WORLD_WIDTH, 114, '#12161d');
    for (let y = 46; y < 156; y += 22) {
      for (let x = 0; x < WORLD_WIDTH; x += 22) {
        drawPx(ctx, x, y, 21, 21, ((x / 22 + y / 22) | 0) % 2 === 0 ? '#1e2530' : '#19202a');
      }
    }
    for (let y = WORLD_HEIGHT - 156; y < WORLD_HEIGHT - 42; y += 22) {
      for (let x = 0; x < WORLD_WIDTH; x += 22) {
        drawPx(ctx, x, y, 21, 21, ((x / 22 + y / 22) | 0) % 2 === 0 ? '#1e2530' : '#19202a');
      }
    }
    // Dual recessed railway pits
    drawPx(ctx, 0, 158, WORLD_WIDTH, 108, '#0b0e13');
    drawPx(ctx, 0, 502, WORLD_WIDTH, 108, '#0b0e13');
    // Gravel ballast
    for (let x = 0; x < WORLD_WIDTH; x += 10) {
      if (rand() < 0.7) drawPx(ctx, x, 162 + rand() * 96, 3, 2, '#1f232b');
      if (rand() < 0.7) drawPx(ctx, x, 506 + rand() * 96, 3, 2, '#1f232b');
    }
    // Wooden railway sleepers
    for (let x = 6; x < WORLD_WIDTH; x += 24) {
      drawPx(ctx, x, 170, 9, 84, '#2f241c');
      drawPx(ctx, x + 1, 172, 7, 80, '#3b2e24');
      drawPx(ctx, x, 514, 9, 84, '#2f241c');
      drawPx(ctx, x + 1, 516, 7, 80, '#3b2e24');
    }
    // Steel rails with specular shine
    const railYs = [184, 240, 528, 584];
    for (const ry of railYs) {
      drawPx(ctx, 0, ry, WORLD_WIDTH, 6, '#334155');
      drawPx(ctx, 0, ry + 1, WORLD_WIDTH, 2, '#94a3b8');
      drawPx(ctx, 0, ry + 4, WORLD_WIDTH, 1, '#0f172a');
    }
    // Electrified 3rd rail accent
    drawPx(ctx, 0, 255, WORLD_WIDTH, 3, '#b45309');
    drawPx(ctx, 0, 510, WORLD_WIDTH, 3, '#b45309');

    // Main center platform checkered tiles
    for (let y = 266; y < 502; y += 22) {
      for (let x = 0; x < WORLD_WIDTH; x += 22) {
        const alt = ((x / 22 + y / 22) | 0) % 2 === 0;
        drawPx(ctx, x, y, 21, 21, alt ? '#2a3340' : '#232b36');
        if (rand() < 0.08) drawPx(ctx, x + 4, y + 4, 6, 4, '#1b222c');
      }
    }
    // Platform edge warning strips (tactile bumps)
    for (let x = 0; x < WORLD_WIDTH; x += 14) {
      drawPx(ctx, x, 266, 12, 10, '#ca8a04');
      drawPx(ctx, x + 2, 268, 3, 3, '#fde047');
      drawPx(ctx, x + 7, 271, 3, 3, '#a16207');
      drawPx(ctx, x, 492, 12, 10, '#ca8a04');
      drawPx(ctx, x + 2, 494, 3, 3, '#fde047');
      drawPx(ctx, x + 7, 497, 3, 3, '#a16207');
    }
    // Painted line indicator
    drawPx(ctx, 180, 381, WORLD_WIDTH - 360, 6, '#334155');
    drawPx(ctx, 180, 382, WORLD_WIDTH - 360, 4, '#ea580c');
    // Subtle cracks & litter
    for (let i = 0; i < 18; i++) {
      drawCrack(ctx, 100 + rand() * 1080, 280 + rand() * 200, 4 + Math.floor(rand() * 5), '#141922', rand);
    }
    for (let i = 0; i < 20; i++) {
      drawPx(ctx, 80 + rand() * 1120, 280 + rand() * 200, 4, 3, rand() < 0.5 ? '#64748b' : '#a8a29e');
    }
  } else if (mapId === 'hospital') {
    // Sterile blue-grey linoleum grid
    drawPx(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, '#1d272c');
    for (let y = 0; y < WORLD_HEIGHT; y += 28) {
      for (let x = 0; x < WORLD_WIDTH; x += 28) {
        const alt = ((x / 28 + y / 28) | 0) % 2 === 0;
        drawPx(ctx, x, y, 27, 27, alt ? '#25333a' : '#202c32');
        if (rand() < 0.06) drawPx(ctx, x + 6, y + 6, 4, 4, '#1a2429');
      }
    }
    // Emergency triage cross-corridors
    drawPx(ctx, 560, 0, 160, WORLD_HEIGHT, '#2a373f');
    drawPx(ctx, 0, 330, WORLD_WIDTH, 110, '#27343b');
    drawPx(ctx, 636, 42, 8, WORLD_HEIGHT - 84, '#991b1b');
    drawPx(ctx, 42, 381, WORLD_WIDTH - 84, 8, '#0f766e');
    // Triage floor emblem
    drawPx(ctx, 622, 366, 36, 36, '#1e293b');
    drawPx(ctx, 635, 370, 10, 28, '#dc2626');
    drawPx(ctx, 626, 379, 28, 10, '#dc2626');
    // Quarantine bay stripes near ambulance
    for (let x = 130; x < 310; x += 18) {
      drawPx(ctx, x, 326, 10, 6, '#eab308');
      drawPx(ctx, x, 416, 10, 6, '#eab308');
    }
    // Floor drains
    const drains = [
      [340, 260],
      [920, 260],
      [340, 500],
      [920, 500],
    ];
    for (const [dx, dy] of drains) {
      drawPx(ctx, dx - 8, dy - 8, 16, 16, '#0f172a');
      for (let i = -5; i <= 5; i += 4) drawPx(ctx, dx + i, dy - 6, 2, 12, '#334155');
    }
    // Scattered medical charts, overturned bandages & dried blood smears
    for (let i = 0; i < 20; i++) {
      const bx = 80 + rand() * 1120;
      const by = 80 + rand() * 600;
      drawPx(ctx, bx, by, 10 + rand() * 12, 6 + rand() * 8, 'rgba(127, 29, 29, 0.28)');
    }
    for (let i = 0; i < 16; i++) {
      drawPx(ctx, 90 + rand() * 1100, 90 + rand() * 580, 5, 4, '#cbd5e1');
    }
    // Caution bio-stripe top corridor
    for (let x = 470; x < 590; x += 16) drawPx(ctx, x, 56, 8, 5, '#ca8a04');
    for (let x = 730; x < 840; x += 16) drawPx(ctx, x, 56, 8, 5, '#ca8a04');
  } else if (mapId === 'bosque') {
    // Rich dark woodland floor
    drawPx(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, '#132117');
    for (let y = 0; y < WORLD_HEIGHT; y += 8) {
      for (let x = 0; x < WORLD_WIDTH; x += 8) {
        const r = rand();
        if (r < 0.26) drawPx(ctx, x, y, 4, 3, '#1a2e1f');
        else if (r < 0.34) drawPx(ctx, x, y, 2, 3, '#1f3a25');
        else if (r > 0.88) drawPx(ctx, x, y, 3, 2, '#0e1911');
      }
    }
    // Worn muddy trails & clearing
    drawPx(ctx, 578, 0, 124, WORLD_HEIGHT, '#2c2319');
    drawPx(ctx, 0, 340, WORLD_WIDTH, 104, '#2c2319');
    drawPx(ctx, 412, 248, 456, 284, '#33281d');
    // Soft ragged grass borders along clearing
    for (let i = 0; i < 110; i++) {
      const gx = 408 + rand() * 464;
      const gy = rand() < 0.5 ? 244 + rand() * 14 : 522 + rand() * 14;
      drawPx(ctx, gx, gy, 8, 5, '#192b1e');
    }
    // Dirt pebbles & wheel ruts
    for (let i = 0; i < 120; i++) {
      drawPx(ctx, 420 + rand() * 440, 260 + rand() * 260, 4, 3, rand() < 0.5 ? '#241c14' : '#3f3225');
    }
    // Stepping stones leading to cabin
    for (let y = 382; y < 510; y += 22) {
      drawPx(ctx, 628 + (y % 44 === 0 ? -6 : 4), y, 20, 14, '#475569');
      drawPx(ctx, 630 + (y % 44 === 0 ? -6 : 4), y + 2, 16, 4, '#64748b');
    }
    // Fallen mossy logs
    const logs = [
      [110, 280],
      [1010, 120],
      [1020, 620],
      [180, 640],
    ];
    for (const [lx, ly] of logs) {
      drawPx(ctx, lx, ly, 46, 12, '#2d1c0f');
      drawPx(ctx, lx + 2, ly + 2, 42, 6, '#4a2f1a');
      drawPx(ctx, lx + 8, ly + 1, 10, 4, '#166534');
      drawPx(ctx, lx + 28, ly + 2, 8, 3, '#15803d');
    }
    // Glowing forest mushrooms & wildflower specks
    for (let i = 0; i < 28; i++) {
      const mx = 60 + rand() * (WORLD_WIDTH - 120);
      const my = 60 + rand() * (WORLD_HEIGHT - 120);
      if (mx > 440 && mx < 840 && my > 260 && my < 510) continue;
      const mCol = rand() < 0.45 ? '#a3e635' : rand() < 0.75 ? '#f87171' : '#fde047';
      drawPx(ctx, mx, my, 3, 2, mCol);
      drawPx(ctx, mx + 1, my + 2, 1, 2, '#d6d3d1');
    }
    // Campfire pit south of cabin (unlit ember glow base)
    drawPx(ctx, 626, 412, 28, 28, '#1c1917');
    drawPx(ctx, 630, 416, 20, 20, '#44403c');
    drawPx(ctx, 634, 420, 12, 12, '#7c2d12');
    drawPx(ctx, 637, 423, 6, 6, '#f97316');
  } else if (mapId === 'laboratorio') {
    // High-tech sterile slate metal tiles
    drawPx(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, '#0f1620');
    for (let y = 0; y < WORLD_HEIGHT; y += 36) {
      for (let x = 0; x < WORLD_WIDTH; x += 36) {
        drawPx(ctx, x + 1, y + 1, 34, 34, '#152030');
        drawPx(ctx, x + 3, y + 3, 2, 2, '#223146');
        drawPx(ctx, x + 31, y + 3, 2, 2, '#223146');
        drawPx(ctx, x + 3, y + 31, 2, 2, '#223146');
        drawPx(ctx, x + 31, y + 31, 2, 2, '#223146');
      }
    }
    // Metal ventilation grates
    const grates = [
      [160, 360],
      [1040, 360],
      [600, 160],
      [600, 560],
    ];
    for (const [gx, gy] of grates) {
      drawPx(ctx, gx, gy, 76, 42, '#0a0f18');
      for (let sy = gy + 4; sy < gy + 38; sy += 6) {
        drawPx(ctx, gx + 4, sy, 68, 3, '#223044');
      }
    }
    // Sub-floor glowing power conduits linking the 5 bio-vats
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(277, 227);
    ctx.lineTo(640, 384);
    ctx.lineTo(1003, 227);
    ctx.moveTo(277, 537);
    ctx.lineTo(640, 384);
    ctx.lineTo(1003, 537);
    ctx.stroke();

    // Containment zone stripes
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(190, 140, 900, 488);
    for (let x = 190; x < 1090; x += 24) {
      drawPx(ctx, x, 134, 12, 5, '#ca8a04');
      drawPx(ctx, x, 629, 12, 5, '#ca8a04');
    }

    // Center bio-containment rings
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, 384, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.arc(640, 384, 96, 0, Math.PI * 2);
    ctx.stroke();

    // Broken glass shards & toxic spill puddles
    for (let i = 0; i < 12; i++) {
      const sx = 180 + rand() * 920;
      const sy = 140 + rand() * 480;
      drawPx(ctx, sx, sy, 14 + rand() * 14, 10 + rand() * 8, 'rgba(132, 204, 22, 0.16)');
    }
    for (let i = 0; i < 24; i++) {
      drawPx(ctx, 180 + rand() * 920, 140 + rand() * 480, 3, 2, '#67e8f9');
    }
  } else {
    // Puerto de carga: weathered dock concrete + wood pier + deep sea
    drawPx(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, '#192029');
    for (let y = 0; y < WORLD_HEIGHT; y += 28) {
      for (let x = 0; x < WORLD_WIDTH - 48; x += 28) {
        const alt = ((x / 28 + y / 28) | 0) % 2 === 0;
        drawPx(ctx, x, y, 27, 27, alt ? '#1f2834' : '#1b232e');
        if (rand() < 0.15) drawPx(ctx, x + 5, y + 5, 8, 5, '#151c25');
      }
    }
    // Weathered timber boarding along east pier
    drawPx(ctx, WORLD_WIDTH - 118, 0, 76, WORLD_HEIGHT, '#3b2b1d');
    for (let y = 0; y < WORLD_HEIGHT; y += 12) {
      drawPx(ctx, WORLD_WIDTH - 118, y, 76, 10, (y / 12) % 2 === 0 ? '#4a3625' : '#3f2e1f');
      drawPx(ctx, WORLD_WIDTH - 112, y + 4, 2, 2, '#1c1917');
      drawPx(ctx, WORLD_WIDTH - 52, y + 4, 2, 2, '#1c1917');
    }
    // Mooring bollards
    for (let y = 90; y < WORLD_HEIGHT - 80; y += 140) {
      drawPx(ctx, WORLD_WIDTH - 58, y, 12, 12, '#0f172a');
      drawPx(ctx, WORLD_WIDTH - 56, y + 2, 8, 8, '#eab308');
    }
    // Dock ocean strip on right side
    drawPx(ctx, WORLD_WIDTH - 42, 0, 42, WORLD_HEIGHT, '#0c4a6e');
    for (let y = 0; y < WORLD_HEIGHT; y += 18) {
      drawPx(ctx, WORLD_WIDTH - 42, y, 6, 10, 'rgba(186, 230, 253, 0.35)');
      if (rand() < 0.55) drawPx(ctx, WORLD_WIDTH - 28 + rand() * 14, y + 4, 12, 2, 'rgba(125, 211, 252, 0.25)');
    }
    // Painted cargo bay lanes & chevron markings
    for (let x = 70; x < WORLD_WIDTH - 140; x += 38) {
      drawPx(ctx, x, 274, 22, 6, '#ca8a04');
      drawPx(ctx, x, 488, 22, 6, '#ca8a04');
    }
    // Container bay outline boxes
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(175, 155, 210, 84);
    ctx.strokeRect(175, 530, 210, 84);
    ctx.strokeRect(750, 155, 210, 84);
    ctx.strokeRect(750, 530, 210, 84);
    // Oil stains & puddles
    for (let i = 0; i < 10; i++) {
      const ox = 100 + rand() * 980;
      const oy = 90 + rand() * 580;
      drawPx(ctx, ox, oy, 22 + rand() * 20, 12 + rand() * 10, 'rgba(15, 23, 42, 0.45)');
    }
    for (let i = 0; i < 16; i++) {
      drawCrack(ctx, 80 + rand() * 1000, 80 + rand() * 600, 4 + Math.floor(rand() * 5), '#10161e', rand);
    }
  }

  // Ground ambient shadows under all obstacles
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  for (const obs of map.obstacles) {
    ctx.fillRect(obs.x + 6, obs.y + 8, obs.w, obs.h);
  }

  groundCache.set(mapId, c);
  return c;
}

export function drawObstacle(ctx: CanvasRenderingContext2D, obs: RectObstacle, timeSec: number): void {
  const { x, y, w, h, kind } = obs;

  if (kind === 'wall') {
    drawPx(ctx, x, y, w, h, '#0f141c');
    drawPx(ctx, x + 1, y + 1, w - 2, h - 2, '#2d3748');
    drawPx(ctx, x + 1, y + 1, w - 2, 6, '#4a5568');
    drawPx(ctx, x + 1, y + 2, w - 2, 2, '#64748b');
    drawPx(ctx, x + 1, y + h - 8, w - 2, 7, '#1a202c');
    ctx.fillStyle = '#1e2532';
    for (let bx = x + 18; bx < x + w - 4; bx += 24) {
      ctx.fillRect(bx, y + 7, 2, h - 15);
    }
    // Brick horizontal seam
    if (h > 30) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.fillRect(x + 2, y + Math.round(h / 2), w - 4, 2);
    }
    return;
  }

  if (kind === 'kiosk') {
    drawPx(ctx, x, y, w, h, '#0f141c');
    drawPx(ctx, x + 2, y + 2, w - 4, h - 4, '#334155');
    drawPx(ctx, x + 4, y + 4, w - 8, h - 14, '#1e293b');
    // Roof AC unit / chimney detail
    drawPx(ctx, x + 8, y + 6, 16, 12, '#475569');
    drawPx(ctx, x + 10, y + 8, 12, 8, '#334155');
    const awning =
      obs.label === 'FARMACIA'
        ? '#0f766e'
        : obs.label === 'CABAÑA'
        ? '#7c2d12'
        : obs.label === 'URGENCIAS'
        ? '#b91c1c'
        : '#9a3412';
    for (let sx = x + 2; sx < x + w - 2; sx += 12) {
      drawPx(ctx, sx, y + h - 13, 6, 11, awning);
      drawPx(ctx, sx + 6, y + h - 13, Math.min(6, x + w - 2 - (sx + 6)), 11, '#e2e8f0');
    }
    drawPx(ctx, x + 2, y + h - 3, w - 4, 2, 'rgba(0,0,0,0.45)');
    if (obs.label) {
      ctx.fillStyle = '#090d16';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(obs.label, x + w / 2 + 1, y + 23);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(obs.label, x + w / 2, y + 22);
    }
    return;
  }

  if (kind === 'tree') {
    const sway = Math.round(Math.sin(timeSec * 1.6 + x * 0.05) * 1.2);
    // Ground root shadow + trunk
    drawPx(ctx, x + w / 2 - 10, y + h - 16, 20, 16, '#271203');
    drawPx(ctx, x + w / 2 - 7, y + h - 15, 14, 14, '#52290a');
    drawPx(ctx, x + w / 2 - 4, y + h - 14, 4, 12, '#713f12');
    // Layered pine/woodland canopy
    drawPx(ctx, x + 2 + sway, y + 6, w - 4, h - 16, '#052e16');
    drawPx(ctx, x + 4 + sway, y + 4, w - 8, h - 16, '#14532d');
    drawPx(ctx, x + 8 + sway, y + 1, w - 16, h - 22, '#166534');
    drawPx(ctx, x + 13 + sway, y + 5, w - 26, h - 30, '#22c55e');
    // Highlight leaf clusters
    drawPx(ctx, x + 18 + sway, y + 7, 8, 6, '#4ade80');
    drawPx(ctx, x + w - 24 + sway, y + 12, 6, 5, '#4ade80');
    return;
  }

  if (kind === 'vat') {
    // Metal base & pipe connectors
    drawPx(ctx, x - 2, y + h / 2 - 4, w + 4, 8, '#334155');
    drawPx(ctx, x, y, w, h, '#0f172a');
    drawPx(ctx, x + 2, y + 2, w - 4, h - 4, '#334155');
    drawPx(ctx, x + 5, y + 5, w - 10, h - 10, '#083344');
    drawPx(ctx, x + 7, y + 7, w - 14, h - 14, '#0891b2');
    // Animated bubbles inside glowing bio-fluid
    const b1 = Math.sin(timeSec * 3.8 + x) * 5;
    const b2 = Math.cos(timeSec * 3.1 + y) * 5;
    drawPx(ctx, x + 14, y + 18 + b1, 8, 8, '#67e8f9');
    drawPx(ctx, x + 16, y + 19 + b1, 3, 3, '#ecfeff');
    drawPx(ctx, x + 30, y + 26 + b2, 7, 7, '#a3e635');
    // Glass glare diagonal
    drawPx(ctx, x + 9, y + 9, 4, 16, 'rgba(255,255,255,0.28)');
    drawPx(ctx, x + 13, y + 9, 2, 10, 'rgba(255,255,255,0.18)');
    // Corner bolts
    drawPx(ctx, x + 3, y + 3, 3, 3, '#94a3b8');
    drawPx(ctx, x + w - 6, y + 3, 3, 3, '#94a3b8');
    drawPx(ctx, x + 3, y + h - 6, 3, 3, '#94a3b8');
    drawPx(ctx, x + w - 6, y + h - 6, 3, 3, '#94a3b8');
    return;
  }

  if (kind === 'container') {
    const col = obs.color || '#b91c1c';
    drawPx(ctx, x, y, w, h, '#0b1018');
    drawPx(ctx, x + 3, y + 3, w - 6, h - 6, col);
    // Corrugated steel ridges
    for (let sx = x + 10; sx < x + w - 10; sx += 12) {
      drawPx(ctx, sx, y + 6, 4, h - 12, 'rgba(0,0,0,0.25)');
      drawPx(ctx, sx + 4, y + 6, 2, h - 12, 'rgba(255,255,255,0.1)');
    }
    // Corner castings & bevels
    drawPx(ctx, x + 2, y + 2, 8, 8, '#334155');
    drawPx(ctx, x + w - 10, y + 2, 8, 8, '#334155');
    drawPx(ctx, x + 2, y + h - 10, 8, 8, '#334155');
    drawPx(ctx, x + w - 10, y + h - 10, 8, 8, '#334155');
    drawPx(ctx, x + 3, y + 3, w - 6, 4, 'rgba(255,255,255,0.2)');
    drawPx(ctx, x + 3, y + h - 7, w - 6, 4, 'rgba(0,0,0,0.25)');
    // Stencil mark
    drawPx(ctx, x + 18, y + h / 2 - 4, 24, 8, 'rgba(255,255,255,0.22)');
    return;
  }

  if (kind === 'ambulance') {
    // Tires
    drawPx(ctx, x + 12, y - 3, 18, 6, '#090b0f');
    drawPx(ctx, x + w - 30, y - 3, 18, 6, '#090b0f');
    drawPx(ctx, x + 12, y + h - 3, 18, 6, '#090b0f');
    drawPx(ctx, x + w - 30, y + h - 3, 18, 6, '#090b0f');
    // Body
    drawPx(ctx, x, y, w, h, '#0f172a');
    drawPx(ctx, x + 2, y + 2, w - 4, h - 4, '#e2e8f0');
    drawPx(ctx, x + 4, y + 4, w - 38, h - 8, '#f8fafc');
    drawPx(ctx, x + 2, y + h / 2 - 4, w - 4, 8, '#dc2626');
    // Windshield
    drawPx(ctx, x + w - 32, y + 7, 14, h - 14, '#0c4a6e');
    drawPx(ctx, x + w - 30, y + 9, 5, h - 18, '#38bdf8');
    // Roof red cross
    drawPx(ctx, x + 36, y + 14, 10, 30, '#dc2626');
    drawPx(ctx, x + 26, y + 24, 30, 10, '#dc2626');
    // Flashing siren bar
    const flash = Math.floor(timeSec * 7) % 2 === 0;
    drawPx(ctx, x + w - 46, y + 6, 9, 14, flash ? '#ef4444' : '#450a0a');
    drawPx(ctx, x + w - 46, y + h - 20, 9, 14, !flash ? '#38bdf8' : '#082f49');
    return;
  }

  if (kind === 'fountain') {
    drawPx(ctx, x, y, w, h, '#1e2430');
    drawPx(ctx, x + 2, y + 2, w - 4, h - 4, '#475569');
    drawPx(ctx, x + 6, y + 6, w - 12, h - 12, '#64748b');
    drawPx(ctx, x + 10, y + 10, w - 20, h - 20, '#0f2b3c');
    drawPx(ctx, x + 12, y + 12, w - 24, h - 24, '#0c4a6e');
    // Animated water ripples
    const r = (timeSec * 12) % 14;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 28 - r * 0.6, y + 24 - r * 0.6, w - 56 + r * 1.2, h - 48 + r * 1.2);
    // Stone centerpiece pedestal & water spout
    drawPx(ctx, x + w / 2 - 16, y + h / 2 - 16, 32, 32, '#334155');
    drawPx(ctx, x + w / 2 - 13, y + h / 2 - 13, 26, 26, '#64748b');
    drawPx(ctx, x + w / 2 - 7, y + h / 2 - 7, 14, 14, '#38bdf8');
    drawPx(ctx, x + w / 2 - 3, y + h / 2 - 3, 6, 6, '#e0f2fe');
    return;
  }

  if (kind === 'car_police' || kind === 'car_taxi') {
    const body = kind === 'car_police' ? '#1f2937' : '#ca8a04';
    const roof = kind === 'car_police' ? '#f1f5f9' : '#facc15';
    const stripe = kind === 'car_police' ? '#334155' : '#1e293b';
    // Wheels
    drawPx(ctx, x + 10, y - 3, 18, 6, '#090b0f');
    drawPx(ctx, x + w - 28, y - 3, 18, 6, '#090b0f');
    drawPx(ctx, x + 10, y + h - 3, 18, 6, '#090b0f');
    drawPx(ctx, x + w - 28, y + h - 3, 18, 6, '#090b0f');
    // Side mirrors
    drawPx(ctx, x + w - 34, y - 3, 5, 3, body);
    drawPx(ctx, x + w - 34, y + h, 5, 3, body);
    // Chassis + outline
    drawPx(ctx, x, y, w, h, '#0b0f17');
    drawPx(ctx, x + 2, y + 2, w - 4, h - 4, body);
    drawPx(ctx, x + 4, y + 4, w - 8, 3, 'rgba(255,255,255,0.16)');
    // Hood lines
    drawPx(ctx, x + w - 18, y + 10, 12, 2, stripe);
    drawPx(ctx, x + w - 18, y + h - 12, 12, 2, stripe);
    // Headlights / taillights
    drawPx(ctx, x + w - 3, y + 6, 3, 8, '#fef08a');
    drawPx(ctx, x + w - 3, y + h - 14, 3, 8, '#fef08a');
    drawPx(ctx, x, y + 6, 3, 8, '#ef4444');
    drawPx(ctx, x, y + h - 14, 3, 8, '#ef4444');
    // Roof & glass
    drawPx(ctx, x + 25, y + 6, w - 52, h - 12, roof);
    drawPx(ctx, x + 18, y + 8, 10, h - 16, '#1e3a5f');
    drawPx(ctx, x + 20, y + 10, 4, h - 20, '#38bdf8');
    drawPx(ctx, x + w - 28, y + 8, 11, h - 16, '#0c4a6e');
    drawPx(ctx, x + w - 26, y + 10, 4, h - 20, '#7dd3fc');
    if (kind === 'car_police') {
      const flashRed = Math.floor(timeSec * 6) % 2 === 0;
      drawPx(ctx, x + w / 2 - 6, y + 9, 10, 13, flashRed ? '#ef4444' : '#450a0a');
      drawPx(ctx, x + w / 2 - 6, y + h - 22, 10, 13, !flashRed ? '#38bdf8' : '#082f49');
    } else {
      drawPx(ctx, x + w / 2 - 6, y + h / 2 - 10, 12, 20, '#0f172a');
      drawPx(ctx, x + w / 2 - 4, y + h / 2 - 8, 8, 16, '#fef08a');
    }
    return;
  }

  if (kind === 'train_car') {
    drawPx(ctx, x, y, w, h, '#0a0e14');
    drawPx(ctx, x + 3, y + 3, w - 6, h - 6, '#334155');
    drawPx(ctx, x + 6, y + 6, w - 12, h - 12, '#64748b');
    drawPx(ctx, x + 6, y + 8, w - 12, 6, '#94a3b8');
    // Metro orange stripe
    drawPx(ctx, x + 3, y + h - 12, w - 6, 6, '#ea580c');
    drawPx(ctx, x + 3, y + 8, w - 6, 4, '#ea580c');
    // Roof AC pods & skylights
    for (let vx = x + 28; vx < x + w - 42; vx += 62) {
      drawPx(ctx, vx, y + 18, 36, 26, '#1e293b');
      drawPx(ctx, vx + 3, y + 21, 30, 20, '#334155');
      drawPx(ctx, vx + 7, y + 25, 10, 12, '#475569');
      drawPx(ctx, vx + 20, y + 25, 10, 12, '#475569');
    }
    // Headlights at front edge
    drawPx(ctx, x + w - 5, y + 12, 4, 8, '#fde047');
    drawPx(ctx, x + w - 5, y + h - 20, 4, 8, '#fde047');
    return;
  }

  if (kind === 'barrier') {
    drawPx(ctx, x, y, w, h, '#0f172a');
    drawPx(ctx, x + 1, y + 1, w - 2, h - 2, '#64748b');
    drawPx(ctx, x + 1, y + 1, w - 2, 4, '#cbd5e1');
    drawPx(ctx, x + 1, y + h - 5, w - 2, 4, '#334155');
    for (let sx = x + 4; sx < x + w - 8; sx += 16) {
      drawPx(ctx, sx, y + 5, 8, 6, '#f59e0b');
      drawPx(ctx, sx + 8, y + 5, 4, 6, '#1e293b');
    }
    return;
  }

  if (kind === 'sandbag') {
    for (let sy = y; sy < y + h; sy += 12) {
      const offset = ((sy - y) / 12) % 2 === 0 ? 0 : 4;
      for (let sx = x; sx < x + w; sx += 18) {
        drawPx(ctx, sx + 1, sy + 1, 16, 10, '#3b3126');
        drawPx(ctx, sx + 2, sy + 2, 14, 8, '#7c6a52');
        drawPx(ctx, sx + 3 + (offset > 0 ? 1 : 0), sy + 2, 10, 4, '#a89274');
      }
    }
    return;
  }

  if (kind === 'crate') {
    drawPx(ctx, x, y, w, h, '#1c120a');
    drawPx(ctx, x + 2, y + 2, w - 4, h - 4, '#7c532e');
    drawPx(ctx, x + 4, y + 4, w - 8, h - 8, '#92623a');
    // Outer planks & diagonal brace
    drawPx(ctx, x + 4, y + 4, w - 8, 4, '#5c3d22');
    drawPx(ctx, x + 4, y + h - 8, w - 8, 4, '#5c3d22');
    ctx.strokeStyle = '#4a2f1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 7, y + 7);
    ctx.lineTo(x + w - 7, y + h - 7);
    ctx.stroke();
    // Nails
    drawPx(ctx, x + 5, y + 5, 2, 2, '#cbd5e1');
    drawPx(ctx, x + w - 7, y + 5, 2, 2, '#cbd5e1');
    drawPx(ctx, x + 5, y + h - 7, 2, 2, '#cbd5e1');
    drawPx(ctx, x + w - 7, y + h - 7, 2, 2, '#cbd5e1');
    return;
  }

  if (kind === 'pillar') {
    drawPx(ctx, x, y, w, h, '#0f172a');
    drawPx(ctx, x + 2, y + 2, w - 4, h - 4, '#334155');
    drawPx(ctx, x + 5, y + 5, w - 10, h - 10, '#475569');
    drawPx(ctx, x + 7, y + 7, w - 14, 4, '#64748b');
    for (let sx = x + 4; sx < x + w - 6; sx += 10) {
      drawPx(ctx, sx, y + h - 9, 6, 5, '#eab308');
    }
  }
}

export function drawMysteryBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rolling: boolean,
  displayWeapon: WeaponId,
  nearLocal: boolean,
  timeSec: number
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const pulse = 0.55 + 0.45 * Math.sin(timeSec * 5);

  // Lightweight pulsing halo (avoids per-frame radial gradient allocation)
  const glowColor = rolling ? '#c084fc' : '#fbbf24';
  ctx.save();
  ctx.fillStyle = glowColor;
  ctx.globalAlpha = (rolling ? 0.16 : 0.08 + pulse * 0.08);
  ctx.beginPath();
  ctx.arc(px, py, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = (rolling ? 0.28 : 0.14 + pulse * 0.12);
  ctx.beginPath();
  ctx.arc(px, py, 29, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawPx(ctx, px - 25, py - 15, 50, 30, '#0f172a');
  drawPx(ctx, px - 23, py - 13, 46, 26, '#78350f');
  drawPx(ctx, px - 23, py - 13, 46, 6, '#f59e0b');
  drawPx(ctx, px - 23, py + 7, 46, 6, '#451a03');
  // Metal latches
  drawPx(ctx, px - 19, py - 11, 5, 22, '#94a3b8');
  drawPx(ctx, px + 14, py - 11, 5, 22, '#94a3b8');
  drawPx(ctx, px - 7, py - 5, 14, 10, '#f59e0b');
  drawPx(ctx, px - 5, py - 3, 10, 6, '#fef08a');

  ctx.textAlign = 'center';
  if (rolling) {
    const w = WEAPONS[displayWeapon];
    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 8px monospace';
    ctx.fillText(w ? w.shortName : '???', px + 1, py - 20);
    ctx.fillStyle = w?.color || '#ffffff';
    ctx.fillText(w ? w.shortName : '???', px, py - 21);
  } else {
    ctx.fillStyle = '#451a03';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('?', px, py + 4);
    if (nearLocal) {
      ctx.fillStyle = '#090d16';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('USAR CAJA 950', px + 1, py - 20);
      ctx.fillStyle = '#fde68a';
      ctx.fillText('USAR CAJA 950', px, py - 21);
    }
  }
}

export function drawShopTerminal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  nearLocal: boolean,
  timeSec: number
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const glow = 0.35 + 0.2 * Math.sin(timeSec * 4);
  ctx.fillStyle = `rgba(56, 189, 248, ${glow})`;
  ctx.beginPath();
  ctx.arc(px, py, 34, 0, Math.PI * 2);
  ctx.fill();

  drawPx(ctx, px - 19, py - 15, 38, 30, '#0f172a');
  drawPx(ctx, px - 17, py - 13, 34, 24, '#334155');
  drawPx(ctx, px - 14, py - 10, 28, 15, '#0284c7');
  drawPx(ctx, px - 12, py - 8, 24, 11, '#38bdf8');
  drawPx(ctx, px - 10, py - 6, 8, 2, '#e0f2fe');
  drawPx(ctx, px - 10, py - 2, 16, 2, '#bae6fd');
  drawPx(ctx, px - 12, py + 8, 24, 4, '#64748b');

  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  const lbl = nearLocal ? 'TOCAR TIENDA' : 'TIENDA';
  ctx.fillStyle = '#090d16';
  ctx.fillText(lbl, px + 1, py - 20);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(lbl, px, py - 21);
}

export function drawExtractionZone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  progress: number,
  timeSec: number
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const r = 74;

  ctx.save();
  ctx.strokeStyle = active
    ? Math.floor(timeSec * 6) % 2 === 0
      ? '#4ade80'
      : '#facc15'
    : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = active ? 4 : 2;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (active && progress > 0) {
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(px, py, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
  }

  ctx.fillStyle = active ? 'rgba(74, 222, 128, 0.16)' : 'rgba(100, 116, 139, 0.08)';
  ctx.beginPath();
  ctx.arc(px, py, r - 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = active ? '#86efac' : 'rgba(148, 163, 184, 0.45)';
  ctx.font = 'bold 42px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('H', px, py + 14);
  if (active) {
    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('¡EXTRACCIÓN!', px + 1, py - r - 11);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('¡EXTRACCIÓN!', px, py - r - 12);
  }
  ctx.restore();
}

export function drawDefense(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  type: DefenseTypeId,
  hp: number,
  maxHp: number,
  firing: boolean,
  timeSec: number
): void {
  const px = Math.round(x);
  const py = Math.round(y);

  if (type.startsWith('fence_')) {
    const col =
      type === 'fence_wood' ? '#92400e' : type === 'fence_spike' ? '#64748b' : '#0284c7';
    drawPx(ctx, px - 23, py - 9, 46, 18, '#0f172a');
    drawPx(ctx, px - 21, py - 7, 42, 14, col);
    drawPx(ctx, px - 21, py - 7, 42, 3, 'rgba(255,255,255,0.2)');
    for (let sx = px - 18; sx <= px + 14; sx += 8) {
      drawPx(
        ctx,
        sx,
        py - 10,
        4,
        20,
        type === 'fence_spike' ? '#e2e8f0' : type === 'fence_electric' ? '#7dd3fc' : '#b45309'
      );
      if (type === 'fence_spike') {
        drawPx(ctx, sx + 1, py - 12, 2, 3, '#f8fafc');
      }
    }
    if (type === 'fence_electric' && (firing || Math.floor(timeSec * 12) % 2 === 0)) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 24, py - 11, 48, 22);
    }
  } else if (type.startsWith('mine_')) {
    const col =
      type === 'mine_frag' ? '#ef4444' : type === 'mine_cryo' ? '#67e8f9' : '#f97316';
    drawPx(ctx, px - 10, py - 10, 20, 20, '#0f172a');
    drawPx(ctx, px - 8, py - 8, 16, 16, '#334155');
    drawPx(ctx, px - 6, py - 6, 12, 12, '#475569');
    const blink = Math.floor(timeSec * 6) % 2 === 0;
    drawPx(ctx, px - 3, py - 3, 6, 6, blink ? col : '#1e293b');
    if (blink) drawPx(ctx, px - 1, py - 1, 2, 2, '#ffffff');
  } else {
    drawPx(ctx, px - 13, py - 13, 26, 26, '#0f172a');
    drawPx(ctx, px - 11, py - 11, 22, 22, '#334155');
    drawPx(ctx, px - 8, py - 8, 16, 16, '#475569');
    const accent =
      type === 'turret_mg'
        ? '#fbbf24'
        : type === 'turret_shotgun'
        ? '#fb923c'
        : type === 'turret_laser'
        ? '#22d3ee'
        : '#f43f5e';
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    drawPx(ctx, -7, -8, 16, 16, '#0f172a');
    drawPx(ctx, -6, -7, 14, 14, accent);
    drawPx(ctx, -4, -5, 10, 3, 'rgba(255,255,255,0.28)');
    drawPx(ctx, 4, -3, firing ? 14 : 17, 6, '#e2e8f0');
    drawPx(ctx, 6, -2, 11, 2, '#94a3b8');
    if (firing) drawPx(ctx, 18, -4, 6, 8, '#fef08a');
    ctx.restore();
  }

  if (!type.startsWith('mine_') && hp < maxHp) {
    drawPx(ctx, px - 14, py - 19, 28, 3, '#0f172a');
    drawPx(ctx, px - 14, py - 19, Math.max(2, (28 * hp) / maxHp), 3, '#38bdf8');
  }
}

function drawLegendaryBehind(
  ctx: CanvasRenderingContext2D,
  style: string,
  primary: string,
  secondary: string,
  accent: string,
  timeSec: number,
  moving: boolean
): void {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.5);
  const flap = Math.sin(timeSec * (moving ? 9.5 : 5)) * 2.2;

  if (style === 'aura') {
    const r = 15 + pulse * 3;
    ctx.save();
    ctx.globalAlpha = 0.24 + pulse * 0.14;
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
    ctx.stroke();
    // Rising pixel sparks
    for (let i = 0; i < 4; i++) {
      const a = timeSec * 2.2 + (i * Math.PI) / 2;
      drawPx(ctx, Math.cos(a) * (r - 2) - 1, Math.sin(a) * (r - 2) - 1, 2, 2, accent);
    }
    ctx.restore();
    return;
  }

  if (style === 'cape') {
    const sway = Math.sin(timeSec * (moving ? 11 : 4)) * 2;
    drawPx(ctx, -20, -8 + sway * 0.4, 13, 16, '#090d16');
    drawPx(ctx, -19, -7 + sway * 0.4, 11, 14, primary);
    drawPx(ctx, -19, -7 + sway * 0.4, 4, 14, secondary);
    drawPx(ctx, -20, -6 + sway * 0.6, 2, 12, accent);
    // Tattered trailing tips
    drawPx(ctx, -23, -6 + sway, 4, 3, primary);
    drawPx(ctx, -24, -1 + sway * 0.7, 5, 3, secondary);
    drawPx(ctx, -22, 4 + sway * 0.5, 4, 3, primary);
    return;
  }

  if (style === 'wings' || style === 'wings_crown') {
    // Left wing
    drawPx(ctx, -18 - flap * 0.4, -19 - flap, 11, 5, '#090d16');
    drawPx(ctx, -17 - flap * 0.4, -18 - flap, 9, 3, primary);
    drawPx(ctx, -14 - flap * 0.3, -15 - flap * 0.7, 10, 4, '#090d16');
    drawPx(ctx, -13 - flap * 0.3, -14 - flap * 0.7, 8, 2, secondary);
    drawPx(ctx, -11 - flap * 0.2, -12 - flap * 0.4, 7, 3, accent);
    drawPx(ctx, -19 - flap * 0.5, -20 - flap, 3, 2, accent);
    // Right wing
    drawPx(ctx, -18 - flap * 0.4, 14 + flap, 11, 5, '#090d16');
    drawPx(ctx, -17 - flap * 0.4, 15 + flap, 9, 3, primary);
    drawPx(ctx, -14 - flap * 0.3, 11 + flap * 0.7, 10, 4, '#090d16');
    drawPx(ctx, -13 - flap * 0.3, 12 + flap * 0.7, 8, 2, secondary);
    drawPx(ctx, -11 - flap * 0.2, 9 + flap * 0.4, 7, 3, accent);
    drawPx(ctx, -19 - flap * 0.5, 18 + flap, 3, 2, accent);
    return;
  }

  if (style === 'orbs') {
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = primary;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawLegendaryFront(
  ctx: CanvasRenderingContext2D,
  style: string,
  primary: string,
  secondary: string,
  accent: string,
  timeSec: number
): void {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5);

  if (style === 'crown' || style === 'wings_crown') {
    // Glowing floating crown on top of head
    drawPx(ctx, -2, -8, 6, 16, '#090d16');
    drawPx(ctx, -1, -7, 4, 14, primary);
    drawPx(ctx, -1, -6, 2, 12, secondary);
    // Crown spikes facing right/out
    drawPx(ctx, 2, -8, 3, 3, primary);
    drawPx(ctx, 3, -7, 1, 2, accent);
    drawPx(ctx, 3, -1, 3, 3, primary);
    drawPx(ctx, 4, 0, 2, 1, accent);
    drawPx(ctx, 2, 5, 3, 3, primary);
    drawPx(ctx, 3, 6, 1, 2, accent);
    return;
  }

  if (style === 'halo') {
    ctx.save();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.72 + pulse * 0.25;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 6, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 5, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (style === 'horns') {
    // Twin curved horns jutting from sides of head
    drawPx(ctx, -2, -10, 5, 4, '#090d16');
    drawPx(ctx, -1, -9, 3, 2, primary);
    drawPx(ctx, 2, -12, 4, 3, '#090d16');
    drawPx(ctx, 3, -11, 2, 2, accent);

    drawPx(ctx, -2, 6, 5, 4, '#090d16');
    drawPx(ctx, -1, 7, 3, 2, primary);
    drawPx(ctx, 2, 9, 4, 3, '#090d16');
    drawPx(ctx, 3, 9, 2, 2, accent);
    return;
  }

  if (style === 'orbs') {
    for (let i = 0; i < 3; i++) {
      const a = timeSec * 3.1 + (i * Math.PI * 2) / 3;
      const ox = Math.cos(a) * 17;
      const oy = Math.sin(a) * 17;
      drawPx(ctx, ox - 3, oy - 3, 6, 6, '#090d16');
      drawPx(ctx, ox - 2, oy - 2, 4, 4, primary);
      drawPx(ctx, ox - 1, oy - 1, 2, 2, accent);
    }
  }
}

export function drawSurvivor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  aim: number,
  color: string,
  weapon: WeaponId,
  moving: boolean,
  downed: boolean,
  hurtFlash: number,
  dashing: boolean,
  timeSec: number,
  name: string,
  isLocal: boolean,
  recoil = 0,
  appearance?: PlayerAppearance
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const app = appearance ?? DEFAULT_APPEARANCE;

  const hatItem = getCosmeticById(app.hat) ?? getCosmeticById(DEFAULT_APPEARANCE.hat)!;
  const vestItem = getCosmeticById(app.vest) ?? getCosmeticById(DEFAULT_APPEARANCE.vest)!;
  const shirtItem = getCosmeticById(app.shirt) ?? getCosmeticById(DEFAULT_APPEARANCE.shirt)!;
  const pantsItem = getCosmeticById(app.pants) ?? getCosmeticById(DEFAULT_APPEARANCE.pants)!;
  const shoesItem = getCosmeticById(app.shoes) ?? getCosmeticById(DEFAULT_APPEARANCE.shoes)!;
  const hairItem = getCosmeticById(app.hair) ?? getCosmeticById(DEFAULT_APPEARANCE.hair)!;
  const glassesItem = getCosmeticById(app.glasses) ?? getCosmeticById(DEFAULT_APPEARANCE.glasses)!;
  const glovesItem = getCosmeticById(app.gloves) ?? getCosmeticById(DEFAULT_APPEARANCE.gloves)!;
  const legItem = app.legendary ? getCosmeticById(app.legendary) : undefined;

  ctx.save();
  ctx.translate(rx, ry);

  // Subtle ground ring under local survivor for crisp readability in chaos
  if (isLocal && !downed) {
    ctx.strokeStyle = legItem ? `${legItem.primary}88` : 'rgba(253, 224, 71, 0.28)';
    ctx.lineWidth = legItem ? 1.5 : 1;
    ctx.beginPath();
    ctx.arc(0, 2, 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft pixel shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fillRect(-10, downed ? 2 : 7, 20, 7);

  if (downed) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.42 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(aim);
    drawPx(ctx, -12, -6, 18, 12, '#0f172a');
    drawPx(ctx, -11, -5, 16, 10, hurtFlash > 0.3 ? '#ffffff' : shirtItem.primary);
    drawPx(ctx, 1, -5, 10, 10, '#0f172a');
    drawPx(ctx, 2, -4, 8, 8, '#e2b494');
    ctx.restore();
    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('¡CAÍDO!', rx + 1, ry - 17);
    ctx.fillStyle = '#fca5a5';
    ctx.fillText('¡CAÍDO!', rx, ry - 18);
    return;
  }

  const stride = moving ? Math.sin(timeSec * 15) * 3.5 : 0;
  const breath = moving ? Math.abs(Math.sin(timeSec * 15)) * -1 : Math.sin(timeSec * 3.5) * 0.5;
  const flash = hurtFlash > 0.35;
  const darkCol = flash ? '#e2e8f0' : '#0f172a';
  const skin = flash ? '#ffffff' : '#f1c29b';
  const skinShade = flash ? '#ffffff' : '#d69e74';

  // Pants & Shoes stepping behind torso
  const drawLeg = (lx: number, ly: number) => {
    // Pant leg
    drawPx(ctx, lx - 1, ly - 5, 6, 6, '#090d16');
    drawPx(ctx, lx, ly - 4, 4, 4, flash ? '#ffffff' : pantsItem.primary);
    if (!flash) {
      if (pantsItem.style === 'stripe') {
        drawPx(ctx, lx, ly - 4, 1, 4, pantsItem.accent);
      } else if (pantsItem.style === 'cargo') {
        drawPx(ctx, lx, ly - 3, 2, 2, pantsItem.secondary);
        drawPx(ctx, lx + 2, ly - 2, 1, 1, pantsItem.accent);
      } else if (pantsItem.style === 'camo') {
        drawPx(ctx, lx, ly - 4, 2, 2, pantsItem.secondary);
        drawPx(ctx, lx + 2, ly - 2, 2, 2, pantsItem.accent);
      } else if (pantsItem.style === 'armor') {
        drawPx(ctx, lx, ly - 3, 4, 2, pantsItem.accent);
      } else if (pantsItem.style === 'torn') {
        drawPx(ctx, lx + 1, ly - 2, 2, 1, skinShade);
      }
    }
    // Shoe
    const isHeavy = shoesItem.style === 'heavy';
    const shW = isHeavy ? 7 : 6;
    const shH = isHeavy ? 6 : 5;
    drawPx(ctx, lx - 1, ly, shW, shH, '#090d16');
    drawPx(ctx, lx, ly + 1, shW - 2, shH - 2, flash ? '#ffffff' : shoesItem.primary);
    if (!flash) {
      if (shoesItem.style === 'sneaker') {
        drawPx(ctx, lx, ly + shH - 2, shW - 2, 1, shoesItem.accent);
      } else if (shoesItem.style === 'neon') {
        drawPx(ctx, lx, ly + shH - 2, shW - 2, 1, shoesItem.accent);
        drawPx(ctx, lx + 1, ly + 1, 2, 1, shoesItem.accent);
      } else if (shoesItem.style === 'heavy') {
        drawPx(ctx, lx, ly + 1, shW - 2, 1, shoesItem.accent);
        drawPx(ctx, lx, ly + shH - 2, shW - 2, 1, shoesItem.secondary);
      } else {
        drawPx(ctx, lx, ly + 1, shW - 2, 1, shoesItem.accent);
      }
    }
  };

  drawLeg(-6, 7 + stride);
  drawLeg(2, 7 - stride);

  if (dashing) ctx.globalAlpha = 0.6;

  ctx.save();
  ctx.translate(0, Math.round(breath));
  ctx.rotate(aim);

  // Legendary back layer (aura, cape, wings, orb ring)
  if (legItem) {
    drawLegendaryBehind(ctx, legItem.style, legItem.primary, legItem.secondary, legItem.accent, timeSec, moving);
  }

  // Tactical backpack with pouches & radio antenna
  drawPx(ctx, -14, -7, 7, 14, darkCol);
  drawPx(ctx, -13, -6, 5, 12, vestItem.style === 'med' ? '#e2e8f0' : '#334155');
  drawPx(ctx, -12, -5, 3, 4, vestItem.style === 'med' ? '#dc2626' : '#475569');
  drawPx(ctx, -12, 1, 3, 4, vestItem.style === 'hazmat' ? '#eab308' : '#1e293b');
  if (isLocal || legItem) {
    drawPx(ctx, -15, -8, 1, 6, legItem ? legItem.accent : '#94a3b8');
  }

  // Torso outline + SHIRT layer
  const shirtMain = flash ? '#ffffff' : shirtItem.primary;
  drawPx(ctx, -8, -10, 15, 20, darkCol);
  drawPx(ctx, -7, -9, 13, 18, shirtMain);
  if (!flash) {
    if (shirtItem.style === 'plaid') {
      drawPx(ctx, -7, -5, 13, 2, shirtItem.secondary);
      drawPx(ctx, -7, 3, 13, 2, shirtItem.secondary);
      drawPx(ctx, -3, -9, 2, 18, shirtItem.secondary);
      drawPx(ctx, 2, -9, 1, 18, shirtItem.accent);
    } else if (shirtItem.style === 'stripe') {
      for (let sy = -7; sy <= 7; sy += 4) {
        drawPx(ctx, -7, sy, 13, 2, shirtItem.secondary);
      }
    } else if (shirtItem.style === 'camo') {
      drawPx(ctx, -6, -7, 4, 4, shirtItem.secondary);
      drawPx(ctx, -1, -3, 5, 4, shirtItem.secondary);
      drawPx(ctx, -5, 3, 4, 4, shirtItem.accent);
      drawPx(ctx, 1, -8, 3, 3, shirtItem.accent);
    } else if (shirtItem.style === 'jacket') {
      drawPx(ctx, -7, -9, 13, 18, shirtMain);
      drawPx(ctx, 3, -4, 3, 8, shirtItem.secondary);
      drawPx(ctx, 1, -9, 2, 18, shirtItem.accent);
    } else if (shirtItem.style === 'coat') {
      drawPx(ctx, -8, -9, 14, 18, shirtMain);
      drawPx(ctx, 2, -3, 3, 6, shirtItem.accent);
      drawPx(ctx, -2, -9, 1, 18, shirtItem.secondary);
    } else if (shirtItem.style === 'hazard') {
      drawPx(ctx, -3, -9, 2, 18, shirtItem.accent);
      drawPx(ctx, 2, -9, 2, 18, shirtItem.secondary);
    } else if (shirtItem.style === 'suit') {
      drawPx(ctx, 2, -3, 4, 6, '#e2e8f0');
      drawPx(ctx, 3, -1, 3, 2, '#dc2626');
      drawPx(ctx, -1, -9, 2, 18, shirtItem.secondary);
    } else if (shirtItem.style === 'neon') {
      drawPx(ctx, -6, -8, 11, 1, shirtItem.accent);
      drawPx(ctx, -6, 7, 11, 1, shirtItem.accent);
      drawPx(ctx, 2, -6, 2, 12, shirtItem.accent);
    } else if (shirtItem.style === 'torn') {
      drawPx(ctx, -5, -4, 4, 3, shirtItem.accent);
      drawPx(ctx, -2, 3, 5, 2, shirtItem.secondary);
    }
  }
  // Subtle left/right depth shading
  drawPx(ctx, -7, -9, 3, 18, 'rgba(0,0,0,0.18)');
  drawPx(ctx, 3, -6, 2, 12, 'rgba(255,255,255,0.14)');

  // VEST layer over shirt
  if (vestItem.style !== 'none' && !flash) {
    if (vestItem.style === 'open') {
      drawPx(ctx, -5, -9, 9, 4, vestItem.primary);
      drawPx(ctx, -5, 5, 9, 4, vestItem.primary);
      drawPx(ctx, 2, -9, 1, 4, vestItem.accent);
      drawPx(ctx, 2, 5, 1, 4, vestItem.accent);
    } else if (vestItem.style === 'harness') {
      drawPx(ctx, -4, -9, 2, 18, vestItem.primary);
      drawPx(ctx, 0, -9, 2, 18, vestItem.primary);
      drawPx(ctx, -1, -6, 3, 3, vestItem.accent);
      drawPx(ctx, -1, 3, 3, 3, vestItem.accent);
      drawPx(ctx, 2, -2, 2, 4, vestItem.accent);
    } else if (vestItem.style === 'heavy') {
      drawPx(ctx, -6, -10, 11, 20, '#090d16');
      drawPx(ctx, -5, -9, 9, 18, vestItem.primary);
      drawPx(ctx, -4, -7, 7, 14, vestItem.secondary);
      drawPx(ctx, -2, -6, 4, 12, vestItem.accent);
      drawPx(ctx, -5, -10, 4, 4, vestItem.accent);
      drawPx(ctx, -5, 6, 4, 4, vestItem.accent);
    } else if (vestItem.style === 'plate') {
      drawPx(ctx, -5, -8, 9, 16, '#090d16');
      drawPx(ctx, -4, -7, 7, 14, vestItem.primary);
      drawPx(ctx, -2, -5, 4, 10, vestItem.secondary);
      drawPx(ctx, 1, -4, 2, 8, vestItem.accent);
    } else if (vestItem.style === 'med') {
      drawPx(ctx, -5, -8, 9, 16, vestItem.primary);
      drawPx(ctx, -2, -1, 5, 2, vestItem.accent);
      drawPx(ctx, 0, -3, 2, 6, vestItem.accent);
    } else if (vestItem.style === 'hi_vis') {
      drawPx(ctx, -5, -8, 9, 16, vestItem.primary);
      drawPx(ctx, -5, -5, 9, 2, vestItem.accent);
      drawPx(ctx, -5, 3, 9, 2, vestItem.accent);
    } else if (vestItem.style === 'camo') {
      drawPx(ctx, -5, -8, 9, 16, vestItem.primary);
      drawPx(ctx, -4, -6, 4, 4, vestItem.secondary);
      drawPx(ctx, -1, 1, 4, 4, vestItem.accent);
    } else if (vestItem.style === 'hazmat') {
      drawPx(ctx, -5, -8, 9, 16, vestItem.primary);
      drawPx(ctx, -3, -8, 2, 16, vestItem.accent);
      drawPx(ctx, 1, -5, 2, 10, vestItem.secondary);
    } else {
      // 'tac'
      drawPx(ctx, -5, -8, 9, 16, vestItem.secondary);
      drawPx(ctx, -4, -6, 7, 12, vestItem.primary);
      drawPx(ctx, 1, -6, 2, 4, vestItem.accent);
      drawPx(ctx, 1, 2, 2, 4, vestItem.accent);
    }
  }

  // Arms gripping equipped weapon (shirt sleeve + GLOVES layer)
  const grip = getWeaponGrip(weapon);
  const drawGlove = (gx: number, gy: number, gw: number, gh: number) => {
    if (flash) {
      drawPx(ctx, gx, gy, gw, gh, '#ffffff');
      return;
    }
    if (glovesItem.style === 'bare') {
      drawPx(ctx, gx, gy, gw, gh, skin);
      return;
    }
    drawPx(ctx, gx, gy, gw, gh, glovesItem.primary);
    if (glovesItem.style === 'fingerless') {
      drawPx(ctx, gx + gw - 1, gy, 1, gh, glovesItem.secondary);
      drawPx(ctx, gx, gy, 1, gh, glovesItem.accent);
    } else if (glovesItem.style === 'armor' || glovesItem.style === 'neon') {
      drawPx(ctx, gx, gy, 2, gh, glovesItem.accent);
    }
  };

  // Right (primary) arm
  drawPx(ctx, -1, 5, grip.mainX + 3, 5, darkCol);
  drawPx(ctx, 0, 6, grip.mainX + 1, 3, shirtMain);
  drawGlove(grip.mainX, grip.mainY, 3, 3);
  // Left (support) arm
  if (grip.dual) {
    drawPx(ctx, -1, -10, grip.offX + 3, 5, darkCol);
    drawPx(ctx, 0, -9, grip.offX + 1, 3, shirtMain);
    drawGlove(grip.offX, grip.offY, 3, 3);
  } else {
    drawPx(ctx, 1, -8, Math.max(4, grip.offX), 4, darkCol);
    drawPx(ctx, 2, -7, Math.max(2, grip.offX - 2), 2, shirtMain);
    drawGlove(grip.offX - 1, grip.offY - 4, 3, 4);
  }

  // Individual pixel-art weapon sprite + optional skin accent glow
  drawWeaponSprite(ctx, weapon, timeSec, recoil);
  const wSkin = app.weaponSkin && app.weaponSkin !== 'default' ? WEAPON_SKINS[app.weaponSkin] : undefined;
  if (wSkin && !flash) {
    ctx.save();
    ctx.globalAlpha = 0.65;
    drawPx(ctx, 8 - recoil * 2.5, 4, 8, 2, wSkin.primary);
    drawPx(ctx, 11 - recoil * 2.5, 4, 4, 1, wSkin.accent);
    ctx.restore();
  }

  // Head with crisp dark outline
  drawPx(ctx, -5, -6, 12, 12, darkCol);
  drawPx(ctx, -4, -5, 10, 10, skin);
  drawPx(ctx, -4, -5, 3, 10, skinShade);

  // HAIR layer (under hat, visible around edges / when hatless)
  if (hairItem.style !== 'none' && !flash) {
    if (hairItem.style === 'short') {
      drawPx(ctx, -5, -6, 8, 12, hairItem.primary);
      drawPx(ctx, -4, -5, 6, 10, hairItem.secondary);
      drawPx(ctx, -2, -5, 2, 10, hairItem.accent);
    } else if (hairItem.style === 'mohawk') {
      drawPx(ctx, -6, -2, 11, 4, '#090d16');
      drawPx(ctx, -5, -1, 10, 2, hairItem.secondary);
      drawPx(ctx, -4, -1, 7, 2, hairItem.accent);
    } else if (hairItem.style === 'spiky') {
      drawPx(ctx, -6, -6, 9, 12, hairItem.primary);
      drawPx(ctx, -8, -4, 3, 2, hairItem.secondary);
      drawPx(ctx, -8, 1, 3, 2, hairItem.secondary);
      drawPx(ctx, -7, -1, 3, 2, hairItem.accent);
      drawPx(ctx, -3, -7, 3, 2, hairItem.accent);
      drawPx(ctx, -3, 5, 3, 2, hairItem.accent);
    } else if (hairItem.style === 'long') {
      drawPx(ctx, -9, -6, 12, 12, hairItem.primary);
      drawPx(ctx, -8, -5, 10, 10, hairItem.secondary);
      drawPx(ctx, -10, -4, 3, 8, hairItem.primary);
      drawPx(ctx, -5, -5, 3, 10, hairItem.accent);
    } else if (hairItem.style === 'ponytail') {
      drawPx(ctx, -5, -6, 8, 12, hairItem.primary);
      drawPx(ctx, -7, -2, 2, 4, hairItem.accent); // tie
      drawPx(ctx, -11, -3, 4, 6, hairItem.primary);
      drawPx(ctx, -10, -2, 3, 4, hairItem.secondary);
    } else if (hairItem.style === 'afro') {
      drawPx(ctx, -8, -8, 11, 16, '#090d16');
      drawPx(ctx, -7, -7, 9, 14, hairItem.primary);
      drawPx(ctx, -6, -6, 6, 12, hairItem.secondary);
      drawPx(ctx, -4, -4, 3, 4, hairItem.accent);
    }
  }

  // Expressive base eyes (when not covered by opaque glasses)
  if (!['shades', 'visor', 'nvg', 'ski', 'cyber', 'mask'].includes(glassesItem.style)) {
    drawPx(ctx, 3, -3, 2, 2, '#0f172a');
    drawPx(ctx, 3, 1, 2, 2, '#0f172a');
  }

  // GLASSES layer
  if (glassesItem.style !== 'none' && !flash) {
    if (glassesItem.style === 'shades' || glassesItem.style === 'aviator') {
      drawPx(ctx, 2, -5, 4, 10, glassesItem.primary);
      drawPx(ctx, 3, -4, 2, 3, glassesItem.secondary);
      drawPx(ctx, 3, 1, 2, 3, glassesItem.secondary);
      drawPx(ctx, 4, -4, 1, 1, glassesItem.accent);
      drawPx(ctx, 4, 1, 1, 1, glassesItem.accent);
    } else if (glassesItem.style === 'visor' || glassesItem.style === 'ski') {
      drawPx(ctx, 1, -5, 5, 10, glassesItem.primary);
      drawPx(ctx, 2, -4, 3, 8, glassesItem.secondary);
      drawPx(ctx, 3, -3, 2, 2, glassesItem.accent);
      drawPx(ctx, 3, 1, 2, 2, glassesItem.accent);
    } else if (glassesItem.style === 'nvg') {
      drawPx(ctx, 1, -5, 4, 10, glassesItem.primary);
      drawPx(ctx, 4, -4, 4, 3, glassesItem.primary);
      drawPx(ctx, 4, 1, 4, 3, glassesItem.primary);
      drawPx(ctx, 6, -3, 2, 1, glassesItem.secondary);
      drawPx(ctx, 6, 2, 2, 1, glassesItem.secondary);
      drawPx(ctx, 7, -3, 1, 1, glassesItem.accent);
      drawPx(ctx, 7, 2, 1, 1, glassesItem.accent);
    } else if (glassesItem.style === 'cyber') {
      drawPx(ctx, 2, -6, 4, 12, glassesItem.primary);
      drawPx(ctx, 3, -5, 2, 10, glassesItem.secondary);
      drawPx(ctx, 4, -4, 1, 8, glassesItem.accent);
    } else if (glassesItem.style === 'round') {
      drawPx(ctx, 2, -4, 3, 3, glassesItem.primary);
      drawPx(ctx, 2, 1, 3, 3, glassesItem.primary);
      drawPx(ctx, 3, -3, 1, 1, glassesItem.accent);
      drawPx(ctx, 3, 2, 1, 1, glassesItem.accent);
      drawPx(ctx, 3, -1, 1, 2, glassesItem.primary);
    } else if (glassesItem.style === 'patch_l') {
      drawPx(ctx, 2, -4, 3, 3, glassesItem.primary);
      drawPx(ctx, -2, -5, 4, 1, glassesItem.accent);
    } else if (glassesItem.style === 'patch_r') {
      drawPx(ctx, 2, 1, 3, 3, glassesItem.primary);
      drawPx(ctx, -2, 4, 4, 1, glassesItem.accent);
    } else if (glassesItem.style === 'mono') {
      drawPx(ctx, 2, 1, 3, 3, glassesItem.primary);
      drawPx(ctx, 3, 2, 1, 1, glassesItem.secondary);
      drawPx(ctx, 1, 4, 1, 2, glassesItem.accent);
    } else if (glassesItem.style === 'mask') {
      drawPx(ctx, 1, -6, 4, 12, glassesItem.primary);
      drawPx(ctx, 3, -3, 2, 2, glassesItem.accent);
      drawPx(ctx, 3, 1, 2, 2, glassesItem.accent);
    }
  }

  // HAT layer
  if (hatItem.style !== 'none' && !flash) {
    if (hatItem.style === 'cap') {
      drawPx(ctx, -6, -6, 10, 12, hatItem.primary);
      drawPx(ctx, -5, -5, 8, 10, hatItem.secondary);
      drawPx(ctx, 2, -5, 5, 10, hatItem.primary); // visor brim
      drawPx(ctx, 4, -4, 2, 8, hatItem.accent);
    } else if (hatItem.style === 'helmet') {
      drawPx(ctx, -6, -6, 10, 12, '#090d16');
      drawPx(ctx, -5, -5, 8, 10, hatItem.primary);
      drawPx(ctx, -4, -4, 5, 8, hatItem.secondary);
      drawPx(ctx, 1, -5, 2, 10, hatItem.accent);
    } else if (hatItem.style === 'helmet_med') {
      drawPx(ctx, -6, -6, 10, 12, '#090d16');
      drawPx(ctx, -5, -5, 8, 10, hatItem.primary);
      drawPx(ctx, -3, -1, 5, 2, hatItem.accent);
      drawPx(ctx, -1, -3, 2, 6, hatItem.accent);
    } else if (hatItem.style === 'riot') {
      drawPx(ctx, -6, -7, 11, 14, '#090d16');
      drawPx(ctx, -5, -6, 9, 12, hatItem.primary);
      drawPx(ctx, 3, -6, 3, 12, hatItem.accent); // face shield
      drawPx(ctx, 4, -5, 1, 10, 'rgba(255,255,255,0.4)');
    } else if (hatItem.style === 'moto') {
      drawPx(ctx, -6, -7, 13, 14, '#090d16');
      drawPx(ctx, -5, -6, 11, 12, hatItem.primary);
      drawPx(ctx, -3, -1, 8, 2, hatItem.accent);
      drawPx(ctx, 3, -5, 3, 10, hatItem.secondary);
    } else if (hatItem.style === 'beret') {
      drawPx(ctx, -6, -7, 9, 13, '#090d16');
      drawPx(ctx, -5, -6, 7, 11, hatItem.primary);
      drawPx(ctx, -4, -5, 5, 8, hatItem.secondary);
      drawPx(ctx, -1, -7, 3, 2, hatItem.accent);
    } else if (hatItem.style === 'beanie') {
      drawPx(ctx, -6, -6, 9, 12, hatItem.primary);
      drawPx(ctx, 1, -6, 2, 12, hatItem.secondary); // folded cuff
      drawPx(ctx, -7, -2, 3, 4, hatItem.accent); // pom
    } else if (hatItem.style === 'cowboy') {
      drawPx(ctx, -7, -8, 12, 16, '#090d16');
      drawPx(ctx, -6, -7, 10, 14, hatItem.primary);
      drawPx(ctx, -4, -5, 6, 10, hatItem.secondary);
      drawPx(ctx, -3, -4, 4, 8, hatItem.accent);
    } else if (hatItem.style === 'bandana') {
      drawPx(ctx, -5, -6, 7, 12, hatItem.primary);
      drawPx(ctx, -2, -6, 3, 12, hatItem.accent);
      drawPx(ctx, -9, -3, 4, 2, hatItem.primary);
      drawPx(ctx, -8, 1, 3, 2, hatItem.secondary);
    } else if (hatItem.style === 'ushanka') {
      drawPx(ctx, -6, -8, 9, 16, hatItem.primary);
      drawPx(ctx, -4, -7, 6, 14, hatItem.secondary);
      drawPx(ctx, -2, -8, 3, 3, hatItem.accent);
      drawPx(ctx, -2, 5, 3, 3, hatItem.accent);
      drawPx(ctx, 1, -4, 2, 8, hatItem.accent);
    } else if (hatItem.style === 'hood') {
      drawPx(ctx, -8, -8, 13, 16, '#090d16');
      drawPx(ctx, -7, -7, 11, 14, hatItem.primary);
      drawPx(ctx, -5, -5, 7, 10, hatItem.secondary);
      drawPx(ctx, -1, -6, 2, 12, hatItem.accent);
    } else if (hatItem.style === 'astro') {
      drawPx(ctx, -7, -8, 15, 16, '#090d16');
      drawPx(ctx, -6, -7, 13, 14, hatItem.primary);
      drawPx(ctx, 1, -5, 5, 10, hatItem.accent);
      drawPx(ctx, 2, -4, 2, 3, '#ffffff');
    }
  }

  // Legendary front layer (crown, halo, horns, orbiting orbs)
  if (legItem) {
    drawLegendaryFront(ctx, legItem.style, legItem.primary, legItem.secondary, legItem.accent, timeSec);
  }

  ctx.restore();
  ctx.restore();

  if (!isLocal && name) {
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090d16';
    ctx.fillText(name, rx + 1, ry - 17);
    ctx.fillStyle = legItem ? legItem.accent : color;
    ctx.fillText(name, rx, ry - 18);
  }
}

function drawSurvivorFront(
  ctx: CanvasRenderingContext2D,
  appearance: PlayerAppearance,
  timeSec: number,
  moving: boolean
): void {
  const safe = sanitizeAppearance(appearance);
  const hatItem = getCosmeticById(safe.hat) ?? getCosmeticById(DEFAULT_APPEARANCE.hat)!;
  const vestItem = getCosmeticById(safe.vest) ?? getCosmeticById(DEFAULT_APPEARANCE.vest)!;
  const shirtItem = getCosmeticById(safe.shirt) ?? getCosmeticById(DEFAULT_APPEARANCE.shirt)!;
  const pantsItem = getCosmeticById(safe.pants) ?? getCosmeticById(DEFAULT_APPEARANCE.pants)!;
  const shoesItem = getCosmeticById(safe.shoes) ?? getCosmeticById(DEFAULT_APPEARANCE.shoes)!;
  const hairItem = getCosmeticById(safe.hair) ?? getCosmeticById(DEFAULT_APPEARANCE.hair)!;
  const glassesItem = getCosmeticById(safe.glasses) ?? getCosmeticById(DEFAULT_APPEARANCE.glasses)!;
  const glovesItem = getCosmeticById(safe.gloves) ?? getCosmeticById(DEFAULT_APPEARANCE.gloves)!;
  const legItem = safe.legendary ? getCosmeticById(safe.legendary) : undefined;

  const skin = '#f1c29b';
  const skinShade = '#d69e74';
  const ol = '#090d16';

  const walk = moving ? Math.sin(timeSec * 8) : 0;
  const bob = moving ? Math.abs(Math.sin(timeSec * 8)) * -1 : Math.sin(timeSec * 3) * 0.6;
  const legL = Math.round(walk * 1.4);
  const legR = Math.round(-walk * 1.4);
  const armL = Math.round(-walk * 1.5);
  const armR = Math.round(walk * 1.5);
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.5);
  const flap = Math.sin(timeSec * (moving ? 8 : 4.2)) * 2.2;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(-10, 17, 20, 4);

  // Legendary BACK layers (aura, cape, wings, back orbs)
  if (legItem) {
    const ls = legItem.style;
    if (ls === 'aura') {
      ctx.save();
      const r = 17 + pulse * 3;
      ctx.globalAlpha = 0.24 + pulse * 0.14;
      ctx.fillStyle = legItem.primary;
      ctx.beginPath();
      ctx.arc(0, -1, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = legItem.accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, -1, r - 1, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = timeSec * 1.8 + (i * Math.PI) / 3;
        drawPx(ctx, Math.cos(a) * (r - 2) - 1, -1 + Math.sin(a) * (r - 2) - 1, 2, 2, legItem.accent);
      }
      ctx.restore();
    } else if (ls === 'cape') {
      const sway = Math.sin(timeSec * (moving ? 7 : 3.5)) * 1.5;
      drawPx(ctx, -11, -5 + bob, 22, 18, ol);
      drawPx(ctx, -10, -4 + bob, 20, 16, legItem.primary);
      drawPx(ctx, -10, -4 + bob, 4, 16, legItem.secondary);
      drawPx(ctx, 6, -4 + bob, 4, 16, legItem.secondary);
      // Billowing bottom edge
      drawPx(ctx, -12 + sway * 0.5, 11 + bob, 24, 5, ol);
      drawPx(ctx, -11 + sway * 0.5, 11 + bob, 22, 4, legItem.primary);
      drawPx(ctx, -11 + sway * 0.5, 14 + bob, 22, 1, legItem.accent);
    } else if (ls === 'wings' || ls === 'wings_crown') {
      const fy = flap;
      // Left wing
      drawPx(ctx, -23, -12 + bob - fy, 16, 6, ol);
      drawPx(ctx, -22, -11 + bob - fy, 14, 4, legItem.primary);
      drawPx(ctx, -20, -7 + bob - fy * 0.65, 14, 5, ol);
      drawPx(ctx, -19, -6 + bob - fy * 0.65, 12, 3, legItem.secondary);
      drawPx(ctx, -16, -3 + bob - fy * 0.35, 10, 4, ol);
      drawPx(ctx, -15, -2 + bob - fy * 0.35, 8, 2, legItem.accent);
      drawPx(ctx, -23, -13 + bob - fy, 3, 2, legItem.accent);
      // Right wing
      drawPx(ctx, 7, -12 + bob - fy, 16, 6, ol);
      drawPx(ctx, 8, -11 + bob - fy, 14, 4, legItem.primary);
      drawPx(ctx, 6, -7 + bob - fy * 0.65, 14, 5, ol);
      drawPx(ctx, 7, -6 + bob - fy * 0.65, 12, 3, legItem.secondary);
      drawPx(ctx, 6, -3 + bob - fy * 0.35, 10, 4, ol);
      drawPx(ctx, 7, -2 + bob - fy * 0.35, 8, 2, legItem.accent);
      drawPx(ctx, 20, -13 + bob - fy, 3, 2, legItem.accent);
    } else if (ls === 'orbs') {
      for (let i = 0; i < 3; i++) {
        const a = timeSec * 2.5 + (i * Math.PI * 2) / 3;
        if (Math.sin(a) < 0) {
          const ox = Math.cos(a) * 18;
          const oy = -2 + Math.sin(a) * 5;
          drawPx(ctx, ox - 3, oy - 3, 6, 6, ol);
          drawPx(ctx, ox - 2, oy - 2, 4, 4, legItem.primary);
          drawPx(ctx, ox - 1, oy - 1, 2, 2, legItem.accent);
        }
      }
    }
  }

  // Long hair hanging behind shoulders
  if (hairItem.style === 'long') {
    drawPx(ctx, -8, -13 + bob, 16, 15, ol);
    drawPx(ctx, -7, -12 + bob, 14, 13, hairItem.primary);
    drawPx(ctx, -7, -5 + bob, 3, 6, hairItem.secondary);
    drawPx(ctx, 4, -5 + bob, 3, 6, hairItem.secondary);
  } else if (hairItem.style === 'ponytail') {
    drawPx(ctx, 5, -14 + bob, 5, 10, ol);
    drawPx(ctx, 6, -13 + bob, 3, 8, hairItem.primary);
    drawPx(ctx, 6, -13 + bob, 3, 2, hairItem.accent);
  }

  // PANTS (pelvis + left & right legs)
  const drawPantLeg = (lx: number, ly: number, isLeft: boolean) => {
    drawPx(ctx, lx - 1, ly - 1, 7, 10, ol);
    drawPx(ctx, lx, ly, 5, 8, pantsItem.primary);
    drawPx(ctx, lx + (isLeft ? 0 : 4), ly, 1, 8, pantsItem.secondary);
    if (pantsItem.style === 'stripe') {
      drawPx(ctx, lx + (isLeft ? 0 : 4), ly, 1, 8, pantsItem.accent);
    } else if (pantsItem.style === 'cargo') {
      drawPx(ctx, lx + (isLeft ? 0 : 2), ly + 3, 3, 3, pantsItem.secondary);
      drawPx(ctx, lx + (isLeft ? 1 : 3), ly + 3, 1, 1, pantsItem.accent);
    } else if (pantsItem.style === 'camo') {
      drawPx(ctx, lx + 1, ly + 1, 2, 2, pantsItem.secondary);
      drawPx(ctx, lx + 2, ly + 4, 2, 2, pantsItem.accent);
    } else if (pantsItem.style === 'armor') {
      drawPx(ctx, lx, ly + 2, 5, 3, pantsItem.accent);
      drawPx(ctx, lx + 1, ly + 3, 3, 1, pantsItem.secondary);
    } else if (pantsItem.style === 'torn') {
      drawPx(ctx, lx + 1, ly + 3, 3, 2, skinShade);
      drawPx(ctx, lx + 2, ly + 3, 1, 1, skin);
    }
  };

  drawPantLeg(-6, 6 + legL, true);
  drawPantLeg(1, 6 + legR, false);

  // Waistband / belt
  drawPx(ctx, -7, 4 + bob, 14, 3, ol);
  drawPx(ctx, -6, 5 + bob, 12, 2, '#1e293b');
  drawPx(ctx, -1, 5 + bob, 2, 2, '#fbbf24');

  // SHOES (left & right front-facing boots/sneakers)
  const drawShoe = (sx: number, sy: number, isLeft: boolean) => {
    const heavy = shoesItem.style === 'heavy';
    const w = heavy ? 7 : 6;
    const h = heavy ? 6 : 5;
    const xOff = isLeft ? sx - (w - 5) : sx;
    drawPx(ctx, xOff - 1, sy - 1, w + 2, h + 1, ol);
    drawPx(ctx, xOff, sy, w, h - 1, shoesItem.primary);
    // Sole
    drawPx(
      ctx,
      xOff,
      sy + h - 2,
      w,
      1,
      shoesItem.style === 'neon' || shoesItem.style === 'sneaker'
        ? shoesItem.accent
        : '#0f172a'
    );
    if (shoesItem.style === 'heavy') {
      drawPx(ctx, xOff, sy, w, 2, shoesItem.accent);
      drawPx(ctx, xOff + 1, sy + 2, w - 2, 1, shoesItem.secondary);
    } else if (shoesItem.style === 'sneaker') {
      drawPx(ctx, xOff + 2, sy + 1, 2, 1, shoesItem.accent);
    } else if (shoesItem.style === 'neon') {
      drawPx(ctx, xOff + 1, sy + 1, w - 2, 1, shoesItem.accent);
    } else {
      drawPx(ctx, xOff, sy, w, 1, shoesItem.accent);
    }
  };
  drawShoe(-6, 14 + legL, true);
  drawShoe(1, 14 + legR, false);

  // Translate torso & head with idle/walk bob
  ctx.save();
  ctx.translate(0, Math.round(bob));

  // TORSO / SHIRT
  drawPx(ctx, -8, -7, 16, 13, ol);
  drawPx(ctx, -7, -6, 14, 11, shirtItem.primary);
  if (shirtItem.style === 'plaid') {
    drawPx(ctx, -7, -3, 14, 2, shirtItem.secondary);
    drawPx(ctx, -7, 1, 14, 2, shirtItem.secondary);
    drawPx(ctx, -4, -6, 2, 11, shirtItem.secondary);
    drawPx(ctx, 2, -6, 2, 11, shirtItem.secondary);
    drawPx(ctx, -1, -6, 1, 11, shirtItem.accent);
  } else if (shirtItem.style === 'stripe') {
    for (let sy = -5; sy <= 3; sy += 3) {
      drawPx(ctx, -7, sy, 14, 1, shirtItem.secondary);
    }
  } else if (shirtItem.style === 'camo') {
    drawPx(ctx, -6, -5, 4, 3, shirtItem.secondary);
    drawPx(ctx, 1, -2, 5, 3, shirtItem.secondary);
    drawPx(ctx, -4, 1, 4, 3, shirtItem.accent);
    drawPx(ctx, 2, -6, 3, 2, shirtItem.accent);
  } else if (shirtItem.style === 'jacket') {
    drawPx(ctx, -2, -6, 4, 11, shirtItem.secondary);
    drawPx(ctx, -3, -6, 1, 11, shirtItem.accent);
    drawPx(ctx, 2, -6, 1, 11, shirtItem.accent);
  } else if (shirtItem.style === 'coat') {
    drawPx(ctx, -8, 3, 16, 6, ol);
    drawPx(ctx, -7, -6, 14, 14, shirtItem.primary);
    drawPx(ctx, -1, -6, 2, 14, shirtItem.secondary);
    drawPx(ctx, 2, -2, 2, 2, shirtItem.accent);
  } else if (shirtItem.style === 'hazard') {
    drawPx(ctx, -7, 0, 14, 2, shirtItem.accent);
    drawPx(ctx, -2, -6, 4, 11, shirtItem.secondary);
    drawPx(ctx, -1, -6, 2, 11, shirtItem.accent);
  } else if (shirtItem.style === 'suit') {
    drawPx(ctx, -2, -6, 4, 6, '#e2e8f0');
    drawPx(ctx, -1, -5, 2, 6, '#dc2626');
    drawPx(ctx, -3, -6, 1, 8, shirtItem.secondary);
    drawPx(ctx, 2, -6, 1, 8, shirtItem.secondary);
  } else if (shirtItem.style === 'neon') {
    drawPx(ctx, -6, -5, 12, 1, shirtItem.accent);
    drawPx(ctx, -6, 2, 12, 1, shirtItem.accent);
    drawPx(ctx, -1, -6, 2, 11, shirtItem.accent);
  } else if (shirtItem.style === 'torn') {
    drawPx(ctx, -5, -2, 4, 3, shirtItem.accent);
    drawPx(ctx, 2, 0, 4, 2, shirtItem.secondary);
  }
  // Collar shading
  drawPx(ctx, -3, -6, 6, 2, skinShade);

  // VEST layered over shirt
  if (vestItem.style !== 'none') {
    if (vestItem.style === 'open') {
      drawPx(ctx, -7, -6, 5, 10, ol);
      drawPx(ctx, -6, -5, 4, 8, vestItem.primary);
      drawPx(ctx, -3, -5, 1, 8, vestItem.accent);
      drawPx(ctx, 2, -6, 5, 10, ol);
      drawPx(ctx, 2, -5, 4, 8, vestItem.primary);
      drawPx(ctx, 2, -5, 1, 8, vestItem.accent);
    } else if (vestItem.style === 'harness') {
      drawPx(ctx, -6, -6, 2, 11, vestItem.primary);
      drawPx(ctx, 4, -6, 2, 11, vestItem.primary);
      drawPx(ctx, -4, -3, 8, 2, vestItem.primary);
      drawPx(ctx, -3, -3, 2, 2, vestItem.accent);
      drawPx(ctx, 1, -3, 2, 2, vestItem.accent);
      drawPx(ctx, -5, 1, 3, 3, vestItem.accent);
      drawPx(ctx, 2, 1, 3, 3, vestItem.accent);
    } else if (vestItem.style === 'heavy') {
      drawPx(ctx, -8, -7, 16, 12, ol);
      drawPx(ctx, -7, -6, 14, 10, vestItem.primary);
      drawPx(ctx, -5, -4, 10, 7, vestItem.secondary);
      drawPx(ctx, -4, -3, 8, 4, vestItem.accent);
      // Shoulder pauldrons
      drawPx(ctx, -10, -7, 4, 5, ol);
      drawPx(ctx, -9, -6, 3, 3, vestItem.accent);
      drawPx(ctx, 6, -7, 4, 5, ol);
      drawPx(ctx, 6, -6, 3, 3, vestItem.accent);
    } else if (vestItem.style === 'plate') {
      drawPx(ctx, -6, -6, 2, 3, vestItem.secondary);
      drawPx(ctx, 4, -6, 2, 3, vestItem.secondary);
      drawPx(ctx, -6, -4, 12, 9, ol);
      drawPx(ctx, -5, -3, 10, 7, vestItem.primary);
      drawPx(ctx, -3, -2, 6, 5, vestItem.secondary);
      drawPx(ctx, -2, -1, 4, 2, vestItem.accent);
    } else if (vestItem.style === 'med') {
      drawPx(ctx, -6, -5, 12, 9, ol);
      drawPx(ctx, -5, -4, 10, 7, vestItem.primary);
      drawPx(ctx, -3, -1, 6, 2, vestItem.accent);
      drawPx(ctx, -1, -3, 2, 6, vestItem.accent);
    } else if (vestItem.style === 'hi_vis') {
      drawPx(ctx, -6, -5, 12, 9, vestItem.primary);
      drawPx(ctx, -6, -1, 12, 2, vestItem.accent);
      drawPx(ctx, -4, -5, 2, 9, vestItem.accent);
      drawPx(ctx, 2, -5, 2, 9, vestItem.accent);
    } else if (vestItem.style === 'camo') {
      drawPx(ctx, -6, -5, 12, 9, ol);
      drawPx(ctx, -5, -4, 10, 7, vestItem.primary);
      drawPx(ctx, -4, -3, 4, 3, vestItem.secondary);
      drawPx(ctx, 1, -1, 4, 3, vestItem.accent);
    } else if (vestItem.style === 'hazmat') {
      drawPx(ctx, -6, -5, 12, 9, ol);
      drawPx(ctx, -5, -4, 10, 7, vestItem.primary);
      drawPx(ctx, -2, -4, 4, 7, vestItem.accent);
      drawPx(ctx, -1, -2, 2, 3, vestItem.secondary);
    } else {
      // 'tac'
      drawPx(ctx, -6, -5, 12, 9, ol);
      drawPx(ctx, -5, -4, 10, 7, vestItem.primary);
      drawPx(ctx, -4, 0, 3, 2, vestItem.accent);
      drawPx(ctx, 1, 0, 3, 2, vestItem.accent);
      drawPx(ctx, -3, -3, 6, 2, vestItem.secondary);
    }
  }

  // ARMS (shirt sleeves) + GLOVES
  const drawArm = (ax: number, ay: number) => {
    // Sleeve
    drawPx(ctx, ax - 1, ay - 1, 5, 9, ol);
    drawPx(ctx, ax, ay, 3, 6, shirtItem.primary);
    // Glove
    const gy = ay + 5;
    drawPx(ctx, ax - 1, gy, 5, 5, ol);
    if (glovesItem.style === 'bare') {
      drawPx(ctx, ax, gy + 1, 3, 3, skin);
    } else {
      drawPx(ctx, ax, gy + 1, 3, 3, glovesItem.primary);
      if (glovesItem.style === 'fingerless') {
        drawPx(ctx, ax, gy + 3, 3, 1, glovesItem.secondary);
        drawPx(ctx, ax, gy + 1, 3, 1, glovesItem.accent);
      } else if (glovesItem.style === 'armor' || glovesItem.style === 'neon') {
        drawPx(ctx, ax, gy + 1, 3, 1, glovesItem.accent);
      }
    }
  };
  drawArm(-11, -5 + armL);
  drawArm(8, -5 + armR);

  // HEAD (front view, 12x12 skin inside dark outline)
  drawPx(ctx, -7, -18, 14, 13, ol);
  drawPx(ctx, -6, -17, 12, 11, skin);
  // Subtle cheek/jaw shading
  drawPx(ctx, -6, -8, 12, 2, skinShade);
  drawPx(ctx, -6, -17, 2, 9, skinShade);

  // HAIR layer (front view)
  if (hairItem.style !== 'none') {
    if (hairItem.style === 'short') {
      drawPx(ctx, -7, -19, 14, 5, ol);
      drawPx(ctx, -6, -18, 12, 4, hairItem.primary);
      drawPx(ctx, -5, -17, 9, 2, hairItem.secondary);
      drawPx(ctx, -3, -18, 4, 1, hairItem.accent);
      // Sideburns
      drawPx(ctx, -6, -15, 2, 4, hairItem.primary);
      drawPx(ctx, 4, -15, 2, 4, hairItem.primary);
    } else if (hairItem.style === 'mohawk') {
      drawPx(ctx, -3, -24, 6, 8, ol);
      drawPx(ctx, -2, -23, 4, 7, hairItem.primary);
      drawPx(ctx, -1, -22, 2, 5, hairItem.accent);
    } else if (hairItem.style === 'spiky') {
      drawPx(ctx, -7, -19, 14, 5, ol);
      drawPx(ctx, -6, -18, 12, 4, hairItem.primary);
      drawPx(ctx, -6, -22, 3, 4, hairItem.secondary);
      drawPx(ctx, -2, -23, 4, 5, hairItem.accent);
      drawPx(ctx, 3, -22, 3, 4, hairItem.secondary);
      drawPx(ctx, -8, -16, 2, 3, hairItem.primary);
      drawPx(ctx, 6, -16, 2, 3, hairItem.primary);
    } else if (hairItem.style === 'long') {
      drawPx(ctx, -7, -19, 14, 5, ol);
      drawPx(ctx, -6, -18, 12, 4, hairItem.primary);
      drawPx(ctx, -5, -17, 4, 2, hairItem.accent);
      drawPx(ctx, -6, -15, 2, 6, hairItem.primary);
      drawPx(ctx, 4, -15, 2, 6, hairItem.primary);
    } else if (hairItem.style === 'ponytail') {
      drawPx(ctx, -7, -19, 14, 5, ol);
      drawPx(ctx, -6, -18, 12, 4, hairItem.primary);
      drawPx(ctx, -4, -17, 5, 2, hairItem.accent);
      drawPx(ctx, -6, -15, 2, 3, hairItem.primary);
      drawPx(ctx, 4, -15, 2, 3, hairItem.primary);
    } else if (hairItem.style === 'afro') {
      drawPx(ctx, -9, -23, 18, 12, ol);
      drawPx(ctx, -8, -22, 16, 10, hairItem.primary);
      drawPx(ctx, -6, -21, 12, 6, hairItem.secondary);
      drawPx(ctx, -4, -20, 4, 3, hairItem.accent);
    }
  }

  // Base EYES & mouth (when not fully covered by opaque mask/visor/goggles)
  const hideEyes = ['shades', 'aviator', 'visor', 'nvg', 'ski', 'cyber', 'mask'].includes(
    glassesItem.style
  );
  if (!hideEyes) {
    drawPx(ctx, -4, -13, 2, 3, ol);
    drawPx(ctx, 2, -13, 2, 3, ol);
    drawPx(ctx, -4, -13, 1, 1, '#f8fafc');
    drawPx(ctx, 2, -13, 1, 1, '#f8fafc');
  }
  if (glassesItem.style !== 'mask' && hatItem.style !== 'astro' && hatItem.style !== 'moto') {
    drawPx(ctx, -2, -8, 4, 1, '#854d38');
  }

  // GLASSES layer (front view)
  if (glassesItem.style !== 'none') {
    if (glassesItem.style === 'shades' || glassesItem.style === 'aviator') {
      drawPx(ctx, -6, -14, 12, 4, glassesItem.primary);
      drawPx(ctx, -5, -13, 4, 2, glassesItem.secondary);
      drawPx(ctx, 1, -13, 4, 2, glassesItem.secondary);
      drawPx(ctx, -4, -13, 1, 1, glassesItem.accent);
      drawPx(ctx, 2, -13, 1, 1, glassesItem.accent);
    } else if (glassesItem.style === 'visor' || glassesItem.style === 'ski') {
      drawPx(ctx, -6, -14, 12, 5, glassesItem.primary);
      drawPx(ctx, -5, -13, 10, 3, glassesItem.secondary);
      drawPx(ctx, -4, -13, 3, 1, glassesItem.accent);
      drawPx(ctx, 2, -13, 2, 1, glassesItem.accent);
    } else if (glassesItem.style === 'nvg') {
      drawPx(ctx, -6, -14, 12, 4, glassesItem.primary);
      drawPx(ctx, -5, -14, 4, 4, ol);
      drawPx(ctx, -4, -13, 2, 2, glassesItem.secondary);
      drawPx(ctx, -4, -13, 1, 1, glassesItem.accent);
      drawPx(ctx, 1, -14, 4, 4, ol);
      drawPx(ctx, 2, -13, 2, 2, glassesItem.secondary);
      drawPx(ctx, 2, -13, 1, 1, glassesItem.accent);
    } else if (glassesItem.style === 'cyber') {
      drawPx(ctx, -6, -14, 12, 4, glassesItem.primary);
      drawPx(ctx, -5, -13, 10, 2, glassesItem.secondary);
      drawPx(ctx, -5, -13, 10, 1, glassesItem.accent);
    } else if (glassesItem.style === 'round') {
      drawPx(ctx, -5, -14, 4, 4, glassesItem.primary);
      drawPx(ctx, -4, -13, 2, 2, glassesItem.accent);
      drawPx(ctx, 1, -14, 4, 4, glassesItem.primary);
      drawPx(ctx, 2, -13, 2, 2, glassesItem.accent);
      drawPx(ctx, -1, -13, 2, 1, glassesItem.primary);
    } else if (glassesItem.style === 'patch_l') {
      drawPx(ctx, -6, -14, 5, 4, glassesItem.primary);
      drawPx(ctx, -1, -14, 7, 1, glassesItem.accent);
    } else if (glassesItem.style === 'patch_r') {
      drawPx(ctx, 1, -14, 5, 4, glassesItem.primary);
      drawPx(ctx, -6, -14, 7, 1, glassesItem.accent);
    } else if (glassesItem.style === 'mono') {
      drawPx(ctx, 1, -14, 4, 4, glassesItem.primary);
      drawPx(ctx, 2, -13, 2, 2, glassesItem.secondary);
      drawPx(ctx, 4, -10, 1, 3, glassesItem.accent);
    } else if (glassesItem.style === 'mask') {
      drawPx(ctx, -6, -15, 12, 6, glassesItem.primary);
      drawPx(ctx, -4, -13, 2, 2, glassesItem.accent);
      drawPx(ctx, 2, -13, 2, 2, glassesItem.accent);
    }
  }

  // HAT layer (front view)
  if (hatItem.style !== 'none') {
    if (hatItem.style === 'cap') {
      drawPx(ctx, -7, -21, 14, 6, ol);
      drawPx(ctx, -6, -20, 12, 5, hatItem.primary);
      drawPx(ctx, -5, -19, 10, 3, hatItem.secondary);
      drawPx(ctx, -7, -16, 14, 2, hatItem.primary); // front brim
      drawPx(ctx, -2, -19, 4, 2, hatItem.accent);
    } else if (hatItem.style === 'helmet') {
      drawPx(ctx, -8, -21, 16, 8, ol);
      drawPx(ctx, -7, -20, 14, 6, hatItem.primary);
      drawPx(ctx, -5, -19, 10, 4, hatItem.secondary);
      drawPx(ctx, -6, -16, 12, 2, hatItem.accent);
    } else if (hatItem.style === 'helmet_med') {
      drawPx(ctx, -8, -21, 16, 8, ol);
      drawPx(ctx, -7, -20, 14, 6, hatItem.primary);
      drawPx(ctx, -2, -18, 4, 2, hatItem.accent);
      drawPx(ctx, -1, -19, 2, 4, hatItem.accent);
    } else if (hatItem.style === 'riot') {
      drawPx(ctx, -8, -21, 16, 9, ol);
      drawPx(ctx, -7, -20, 14, 7, hatItem.primary);
      // Translucent shield over upper face
      drawPx(ctx, -6, -14, 12, 5, `${hatItem.accent}99`);
      drawPx(ctx, -5, -13, 3, 2, 'rgba(255,255,255,0.55)');
    } else if (hatItem.style === 'moto') {
      drawPx(ctx, -8, -21, 16, 15, ol);
      drawPx(ctx, -7, -20, 14, 13, hatItem.primary);
      drawPx(ctx, -1, -20, 2, 13, hatItem.accent);
      drawPx(ctx, -6, -14, 12, 5, hatItem.secondary);
      drawPx(ctx, -4, -13, 3, 2, 'rgba(255,255,255,0.4)');
    } else if (hatItem.style === 'beret') {
      drawPx(ctx, -8, -22, 16, 7, ol);
      drawPx(ctx, -7, -21, 14, 5, hatItem.primary);
      drawPx(ctx, -5, -20, 9, 3, hatItem.secondary);
      drawPx(ctx, -4, -18, 2, 2, hatItem.accent);
    } else if (hatItem.style === 'beanie') {
      drawPx(ctx, -7, -22, 14, 7, ol);
      drawPx(ctx, -6, -21, 12, 5, hatItem.primary);
      drawPx(ctx, -6, -17, 12, 2, hatItem.secondary);
      drawPx(ctx, -2, -24, 4, 3, ol);
      drawPx(ctx, -1, -23, 2, 2, hatItem.accent);
    } else if (hatItem.style === 'cowboy') {
      drawPx(ctx, -6, -23, 12, 7, ol);
      drawPx(ctx, -5, -22, 10, 6, hatItem.primary);
      drawPx(ctx, -5, -18, 10, 2, hatItem.accent);
      drawPx(ctx, -10, -17, 20, 3, ol);
      drawPx(ctx, -9, -16, 18, 2, hatItem.secondary);
    } else if (hatItem.style === 'bandana') {
      drawPx(ctx, -7, -18, 14, 3, ol);
      drawPx(ctx, -6, -17, 12, 2, hatItem.primary);
      drawPx(ctx, -2, -17, 4, 1, hatItem.accent);
      // Side knot tails
      drawPx(ctx, 6, -16, 3, 2, hatItem.primary);
      drawPx(ctx, 7, -14, 2, 2, hatItem.secondary);
    } else if (hatItem.style === 'ushanka') {
      drawPx(ctx, -8, -22, 16, 8, ol);
      drawPx(ctx, -7, -21, 14, 6, hatItem.primary);
      drawPx(ctx, -8, -16, 3, 7, hatItem.secondary);
      drawPx(ctx, 5, -16, 3, 7, hatItem.secondary);
      drawPx(ctx, -2, -19, 4, 3, hatItem.accent);
    } else if (hatItem.style === 'hood') {
      drawPx(ctx, -9, -22, 18, 17, ol);
      drawPx(ctx, -8, -21, 16, 15, hatItem.primary);
      drawPx(ctx, -6, -17, 12, 11, skin);
      // Re-draw shadow + eyes inside hood
      drawPx(ctx, -6, -17, 12, 2, skinShade);
      drawPx(ctx, -8, -21, 16, 2, hatItem.accent);
      if (!hideEyes) {
        drawPx(ctx, -4, -13, 2, 3, ol);
        drawPx(ctx, 2, -13, 2, 3, ol);
      }
      if (glassesItem.style === 'shades' || glassesItem.style === 'aviator' || glassesItem.style === 'visor' || glassesItem.style === 'ski' || glassesItem.style === 'cyber' || glassesItem.style === 'nvg' || glassesItem.style === 'mask') {
        drawPx(ctx, -6, -14, 12, 4, glassesItem.primary);
        drawPx(ctx, -5, -13, 10, 2, glassesItem.secondary);
      }
    } else if (hatItem.style === 'astro') {
      drawPx(ctx, -9, -22, 18, 17, ol);
      drawPx(ctx, -8, -21, 16, 15, hatItem.primary);
      drawPx(ctx, -6, -17, 12, 9, hatItem.secondary);
      drawPx(ctx, -5, -16, 10, 7, hatItem.accent);
      drawPx(ctx, -4, -15, 3, 2, '#ffffff');
    }
  }

  // Legendary FRONT layers (crown, halo, horns, front orbs)
  if (legItem) {
    const ls = legItem.style;
    if (ls === 'crown' || ls === 'wings_crown') {
      const cy = hatItem.style === 'none' ? -24 : -27;
      drawPx(ctx, -6, cy, 12, 5, ol);
      drawPx(ctx, -5, cy + 1, 10, 3, legItem.primary);
      drawPx(ctx, -5, cy + 3, 10, 1, legItem.secondary);
      // 3 spikes
      drawPx(ctx, -5, cy - 3, 2, 4, legItem.primary);
      drawPx(ctx, -1, cy - 4, 2, 5, legItem.primary);
      drawPx(ctx, 3, cy - 3, 2, 4, legItem.primary);
      drawPx(ctx, -5, cy - 3, 1, 1, legItem.accent);
      drawPx(ctx, -1, cy - 4, 2, 1, legItem.accent);
      drawPx(ctx, 4, cy - 3, 1, 1, legItem.accent);
    } else if (ls === 'halo') {
      const hy = (hatItem.style === 'none' ? -23 : -26) + Math.sin(timeSec * 4) * 1;
      ctx.save();
      ctx.strokeStyle = legItem.primary;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.8 + pulse * 0.2;
      ctx.beginPath();
      ctx.ellipse(0, hy, 8, 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = legItem.accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, hy, 7, 1.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (ls === 'horns') {
      const hy = hatItem.style === 'none' ? -20 : -22;
      // Left horn
      drawPx(ctx, -9, hy, 4, 3, ol);
      drawPx(ctx, -8, hy + 1, 3, 2, legItem.primary);
      drawPx(ctx, -11, hy - 3, 4, 4, ol);
      drawPx(ctx, -10, hy - 2, 2, 3, legItem.accent);
      // Right horn
      drawPx(ctx, 5, hy, 4, 3, ol);
      drawPx(ctx, 5, hy + 1, 3, 2, legItem.primary);
      drawPx(ctx, 7, hy - 3, 4, 4, ol);
      drawPx(ctx, 8, hy - 2, 2, 3, legItem.accent);
    } else if (ls === 'orbs') {
      for (let i = 0; i < 3; i++) {
        const a = timeSec * 2.5 + (i * Math.PI * 2) / 3;
        if (Math.sin(a) >= 0) {
          const ox = Math.cos(a) * 18;
          const oy = -2 + Math.sin(a) * 5;
          drawPx(ctx, ox - 3, oy - 3, 6, 6, ol);
          drawPx(ctx, ox - 2, oy - 2, 4, 4, legItem.primary);
          drawPx(ctx, ox - 1, oy - 1, 2, 2, legItem.accent);
        }
      }
    }
  }

  ctx.restore();
}

export function drawSurvivorPreview(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  aim: number,
  weapon: WeaponId,
  appearance: PlayerAppearance,
  timeSec: number,
  moving = false,
  view: 'front' | 'topdown' = 'front'
): void {
  const safe = sanitizeAppearance(appearance);
  const legItem = safe.legendary ? getCosmeticById(safe.legendary) : undefined;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (view === 'front') {
    drawSurvivorFront(ctx, safe, timeSec, moving);
    ctx.restore();
    return;
  }

  // Top-down gameplay view
  drawSurvivor(
    ctx,
    0,
    0,
    aim,
    legItem ? legItem.primary : '#f59e0b',
    weapon,
    moving,
    false,
    0,
    false,
    timeSec,
    '',
    false,
    0,
    safe
  );
  ctx.restore();
}

export function drawPerkStation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  perkId: PerkId,
  owned: boolean,
  near: boolean,
  timeSec: number
): void {
  const def = PERKS[perkId];
  if (!def) return;
  const rx = Math.round(x);
  const ry = Math.round(y);
  const glow = 0.5 + 0.5 * Math.sin(timeSec * 4);

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(rx - 14, ry + 8, 28, 7);

  // Subtle colored aura
  ctx.strokeStyle = owned ? 'rgba(74, 222, 128, 0.35)' : `${def.color}${near ? 'aa' : '44'}`;
  ctx.lineWidth = near ? 2 : 1;
  ctx.beginPath();
  ctx.arc(rx, ry, 20 + (near ? glow * 2 : 0), 0, Math.PI * 2);
  ctx.stroke();

  // Vending machine cabinet
  drawPx(ctx, rx - 12, ry - 14, 24, 26, '#090d16');
  drawPx(ctx, rx - 11, ry - 13, 22, 24, owned ? '#1e293b' : def.color);
  drawPx(ctx, rx - 9, ry - 11, 18, 12, '#0f172a');
  // Glowing bottle inside
  drawPx(ctx, rx - 3, ry - 9, 6, 8, owned ? '#4ade80' : def.accent);
  drawPx(ctx, rx - 2, ry - 10, 4, 2, '#f8fafc');
  // Dispenser slot
  drawPx(ctx, rx - 7, ry + 4, 14, 5, '#090d16');
  drawPx(ctx, rx - 5, ry + 5, 10, 2, '#334155');

  // Short label
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#090d16';
  ctx.fillText(def.shortName, rx + 1, ry - 17);
  ctx.fillStyle = owned ? '#4ade80' : def.accent;
  ctx.fillText(def.shortName, rx, ry - 18);

  if (near && !owned) {
    ctx.fillStyle = 'rgba(9,13,22,0.9)';
    ctx.fillRect(rx - 28, ry + 16, 56, 12);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`USAR ${def.cost}`, rx, ry + 25);
  }
  ctx.restore();
}

export function drawMiniMissionWorld(
  ctx: CanvasRenderingContext2D,
  mission: MiniMissionState,
  localX: number | null,
  localY: number | null,
  timeSec: number
): void {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6);
  ctx.save();

  if (mission.type === 'protect_gen' && mission.genX != null && mission.genY != null) {
    const gx = Math.round(mission.genX);
    const gy = Math.round(mission.genY);
    // Defense zone ring
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.35 + pulse * 0.3})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(gx, gy, 170, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Generator sprite
    drawPx(ctx, gx - 16, gy - 14, 32, 28, '#090d16');
    drawPx(ctx, gx - 15, gy - 13, 30, 26, '#334155');
    drawPx(ctx, gx - 12, gy - 10, 24, 12, '#0c4a6e');
    drawPx(ctx, gx - 8, gy - 7, 16, 6, pulse > 0.5 ? '#38bdf8' : '#7dd3fc');
    drawPx(ctx, gx - 10, gy + 5, 6, 4, '#facc15');
    drawPx(ctx, gx + 4, gy + 5, 6, 4, '#ef4444');

    // HP bar
    if (mission.genMaxHp && mission.genHp != null) {
      const pct = Math.max(0, Math.min(1, mission.genHp / mission.genMaxHp));
      drawPx(ctx, gx - 20, gy - 22, 40, 5, '#090d16');
      drawPx(ctx, gx - 19, gy - 21, Math.round(38 * pct), 3, pct > 0.4 ? '#38bdf8' : '#ef4444');
    }
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('GENERADOR', gx, gy - 26);
  } else if (mission.type === 'activate_antennas' && mission.antennas) {
    for (const ant of mission.antennas) {
      const ax = Math.round(ant.x);
      const ay = Math.round(ant.y);
      ctx.strokeStyle = ant.activated ? 'rgba(74, 222, 128, 0.5)' : `rgba(56, 189, 248, ${0.4 + pulse * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ax, ay, ant.activated ? 18 : 22 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();

      drawPx(ctx, ax - 8, ay - 6, 16, 16, '#090d16');
      drawPx(ctx, ax - 7, ay - 5, 14, 14, ant.activated ? '#166534' : '#334155');
      drawPx(ctx, ax - 2, ay - 22, 4, 18, '#94a3b8');
      drawPx(ctx, ax - 4, ay - 24, 8, 5, ant.activated ? '#4ade80' : pulse > 0.5 ? '#38bdf8' : '#facc15');

      const near =
        !ant.activated &&
        localX != null &&
        localY != null &&
        Math.hypot(localX - ax, localY - ay) <= 56;
      if (near) {
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('USAR', ax, ay + 24);
      }
    }
  }
  ctx.restore();
}

export function drawPet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  petId: PetId,
  firing: boolean,
  timeSec: number
): void {
  const def = PETS[petId];
  if (!def || petId === 'none') return;
  const rx = Math.round(x);
  const ry = Math.round(y);
  const hover = petId === 'k9' ? 0 : Math.sin(timeSec * 6) * 2;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(rx - 7, ry + 5, 14, 4);

  ctx.translate(rx, Math.round(ry + hover));
  ctx.rotate(angle);

  if (petId === 'k9') {
    // Armored pixel K-9 companion
    drawPx(ctx, -8, -5, 15, 10, '#090d16');
    drawPx(ctx, -7, -4, 13, 8, def.color);
    drawPx(ctx, -4, -4, 5, 8, '#334155'); // tactical vest
    drawPx(ctx, 4, -4, 6, 8, '#090d16'); // head
    drawPx(ctx, 5, -3, 4, 6, def.accent);
    drawPx(ctx, 8, -1, 2, 2, '#090d16'); // nose
    drawPx(ctx, -11, -1, 4, 2, def.color); // wagging tail
  } else {
    // Hovering combat drone
    drawPx(ctx, -7, -7, 14, 14, '#090d16');
    drawPx(ctx, -6, -6, 12, 12, def.color);
    drawPx(ctx, -3, -3, 6, 6, def.accent);
    drawPx(ctx, 4, -2, 6, 4, '#0f172a'); // barrel
    if (firing) {
      drawPx(ctx, 10, -2, 5, 4, def.accent);
    }
    // Spinning corner rotors
    const r = Math.floor(timeSec * 24) % 2 === 0;
    drawPx(ctx, -9, -9, r ? 5 : 3, 2, '#cbd5e1');
    drawPx(ctx, -9, 7, r ? 3 : 5, 2, '#cbd5e1');
    drawPx(ctx, 4, -9, r ? 3 : 5, 2, '#cbd5e1');
    drawPx(ctx, 4, 7, r ? 5 : 3, 2, '#cbd5e1');
  }

  ctx.restore();
}

interface ZombieStyle {
  skin: string;
  skinDark: string;
  coat: string;
  accent: string;
  eye: string;
  headgear?: 'cap' | 'hardhat' | 'mask' | 'surgical' | 'hat' | 'hazmat' | 'diver' | 'sailor' | 'hood' | 'antlers' | 'bio_tank';
  headCol?: string;
}

function getThemedZombieStyle(
  type: ZombieType,
  theme: MapId,
  variant: number
): ZombieStyle {
  if (theme === 'plaza') {
    if (type === 'brute') {
      return {
        skin: '#557a1f',
        skinDark: '#365314',
        coat: '#1e293b', // Riot police armor
        accent: '#3b82f6',
        eye: '#facc15',
        headgear: 'cap',
        headCol: '#0f172a',
      };
    }
    if (type === 'runner') {
      return {
        skin: '#9ca38c',
        skinDark: '#6b7260',
        coat: variant === 0 ? '#7f1d1d' : variant === 1 ? '#374151' : '#78350f',
        accent: '#cbd5e1',
        eye: '#ff2a2a',
      };
    }
    if (type === 'spitter') {
      return {
        skin: '#84cc16',
        skinDark: '#4d7c0f',
        coat: '#3f6212',
        accent: '#bef264',
        eye: '#fef08a',
        headgear: 'bio_tank',
      };
    }
    // Walkers: police / construction / civilian
    if (variant === 0) {
      return {
        skin: '#65a30d',
        skinDark: '#3f6212',
        coat: '#1e3a8a',
        accent: '#fbbf24',
        eye: '#ef4444',
        headgear: 'cap',
        headCol: '#172554',
      };
    }
    if (variant === 1) {
      return {
        skin: '#739f26',
        skinDark: '#4a6b15',
        coat: '#c2410c',
        accent: '#fde047',
        eye: '#ef4444',
        headgear: 'hardhat',
        headCol: '#facc15',
      };
    }
    return {
      skin: '#65a30d',
      skinDark: '#3f6212',
      coat: '#475569',
      accent: '#94a3b8',
      eye: '#ef4444',
    };
  }

  if (theme === 'metro') {
    if (type === 'brute') {
      return {
        skin: '#576850',
        skinDark: '#33402e',
        coat: '#ea580c', // Heavy rail worker vest
        accent: '#fef08a',
        eye: '#fbbf24',
        headgear: 'hardhat',
        headCol: '#f97316',
      };
    }
    if (type === 'runner') {
      return {
        skin: '#949e93',
        skinDark: '#5b665a',
        coat: variant === 0 ? '#334155' : '#44403c',
        accent: '#f97316',
        eye: '#ff3b30',
      };
    }
    if (type === 'spitter') {
      return {
        skin: '#84a832',
        skinDark: '#4d661a',
        coat: '#1e293b',
        accent: '#a3e635',
        eye: '#fef08a',
        headgear: 'bio_tank',
      };
    }
    return variant === 0
      ? {
          skin: '#6c8a47',
          skinDark: '#3e5227',
          coat: '#1e293b',
          accent: '#facc15', // Conductor
          eye: '#ef4444',
          headgear: 'cap',
          headCol: '#334155',
        }
      : {
          skin: '#748f50',
          skinDark: '#42542b',
          coat: '#b45309', // Reflective vest
          accent: '#fef08a',
          eye: '#ef4444',
          headgear: variant === 1 ? 'hardhat' : undefined,
          headCol: '#eab308',
        };
  }

  if (theme === 'hospital') {
    if (type === 'brute') {
      return {
        skin: '#6c8f78',
        skinDark: '#3f5948',
        coat: '#0f766e', // Heavy quarantine orderly
        accent: '#e2e8f0',
        eye: '#fef08a',
        headgear: 'mask',
        headCol: '#cbd5e1',
      };
    }
    if (type === 'runner') {
      return {
        skin: '#b7c4ba', // Pale infected patient
        skinDark: '#7a8f7f',
        coat: '#7dd3fc', // Hospital gown
        accent: '#b91c1c', // Blood smear
        eye: '#dc2626',
      };
    }
    if (type === 'spitter') {
      return {
        skin: '#84cc16',
        skinDark: '#4d7c0f',
        coat: '#115e59',
        accent: '#bef264',
        eye: '#ecfccb',
        headgear: 'surgical',
        headCol: '#5eead4',
      };
    }
    return variant === 0
      ? {
          skin: '#7da183',
          skinDark: '#49664d',
          coat: '#e2e8f0', // Doctor coat
          accent: '#991b1b',
          eye: '#ef4444',
          headgear: 'surgical',
          headCol: '#cbd5e1',
        }
      : {
          skin: '#769c7e',
          skinDark: '#435e48',
          coat: '#0d9488', // Surgeon scrubs
          accent: '#99f6e4',
          eye: '#ef4444',
          headgear: 'surgical',
          headCol: '#14b8a6',
        };
  }

  if (theme === 'bosque') {
    if (type === 'brute') {
      return {
        skin: '#4b6b28',
        skinDark: '#2e4416',
        coat: '#7f1d1d', // Lumberjack flannel
        accent: '#1c1917',
        eye: '#facc15',
        headgear: 'antlers',
        headCol: '#78350f',
      };
    }
    if (type === 'runner') {
      return {
        skin: '#738252',
        skinDark: '#414c2b',
        coat: '#2d3b22', // Feral moss stalker
        accent: '#22c55e',
        eye: '#f97316',
      };
    }
    if (type === 'spitter') {
      return {
        skin: '#84cc16',
        skinDark: '#3f6212',
        coat: '#14532d',
        accent: '#d9f99d',
        eye: '#fef08a',
        headgear: 'bio_tank',
      };
    }
    return variant === 0
      ? {
          skin: '#5c7f28',
          skinDark: '#364d16',
          coat: '#365314', // Park ranger
          accent: '#a3e635',
          eye: '#f59e0b',
          headgear: 'hat',
          headCol: '#57534e',
        }
      : {
          skin: '#5e7a2b',
          skinDark: '#354916',
          coat: variant === 1 ? '#7c2d12' : '#422006',
          accent: '#166534',
          eye: '#f97316',
        };
  }

  if (theme === 'laboratorio') {
    if (type === 'brute') {
      return {
        skin: '#5c9178',
        skinDark: '#2f5242',
        coat: '#1e293b', // Mutant juggernaut with cyan tubes
        accent: '#22d3ee',
        eye: '#e0f2fe',
        headgear: 'mask',
        headCol: '#0891b2',
      };
    }
    if (type === 'runner') {
      return {
        skin: '#a7c9c2', // Pale test subject
        skinDark: '#638c84',
        coat: '#334155',
        accent: '#38bdf8',
        eye: '#22d3ee',
      };
    }
    if (type === 'spitter') {
      return {
        skin: '#84cc16',
        skinDark: '#3f6212',
        coat: '#ca8a04', // Torn Hazmat suit
        accent: '#bef264',
        eye: '#ecfccb',
        headgear: 'hazmat',
        headCol: '#facc15',
      };
    }
    return variant === 0
      ? {
          skin: '#7ca87b',
          skinDark: '#476947',
          coat: '#eab308', // Hazmat walker
          accent: '#0f172a',
          eye: '#a3e635',
          headgear: 'hazmat',
          headCol: '#facc15',
        }
      : {
          skin: '#7ea684',
          skinDark: '#4a6b4f',
          coat: '#cbd5e1', // Lab scientist coat
          accent: '#06b6d4',
          eye: '#38bdf8',
        };
  }

  // Puerto de carga
  if (type === 'brute') {
    return {
      skin: '#577368',
      skinDark: '#33453e',
      coat: '#78350f', // Heavy rusted diver/dock giant
      accent: '#f59e0b',
      eye: '#38bdf8',
      headgear: 'diver',
      headCol: '#b45309',
    };
  }
  if (type === 'runner') {
    return {
      skin: '#8ca198',
      skinDark: '#51635b',
      coat: variant === 0 ? '#1d4ed8' : '#0f766e',
      accent: '#e2e8f0',
      eye: '#ff3b30',
    };
  }
  if (type === 'spitter') {
    return {
      skin: '#84cc16',
      skinDark: '#4d7c0f',
      coat: '#0e7490',
      accent: '#a3e635',
      eye: '#fef08a',
      headgear: 'bio_tank',
    };
  }
  return variant === 0
    ? {
        skin: '#648f6e',
        skinDark: '#3b5c43',
        coat: '#1e3a8a', // Sailor striped coat
        accent: '#f8fafc',
        eye: '#ef4444',
        headgear: 'sailor',
        headCol: '#e2e8f0',
      }
    : {
        skin: '#6f8f54',
        skinDark: '#42592e',
        coat: '#d97706', // Dock worker vest
        accent: '#fde047',
        eye: '#ef4444',
        headgear: 'hardhat',
        headCol: '#f59e0b',
      };
}

export function drawZombie(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  type: ZombieType,
  bossType: BossType | undefined,
  hp: number,
  maxHp: number,
  hurtFlash: number,
  attacking: boolean,
  slowed: boolean | undefined,
  burning: boolean | undefined,
  timeSec: number,
  id: number,
  theme: MapId = 'plaza',
  mutation?: EliteMutation,
  cloaked?: boolean
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.save();
  ctx.translate(rx, ry);

  const scale = bossType ? 2.15 : type === 'brute' ? 1.48 : type === 'runner' ? 0.9 : 1.02;
  const mutDef = !bossType && mutation ? ELITE_MUTATIONS[mutation] : undefined;
  const isCloaked = Boolean(cloaked && mutation === 'invisible' && !bossType);
  if (isCloaked) {
    ctx.globalAlpha = 0.16 + Math.sin(timeSec * 9 + id) * 0.05;
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fillRect(-10 * scale, 6 * scale, 20 * scale, 6 * scale);

  // Elite mutation ground aura beneath body
  if (mutDef && !isCloaked) {
    const pulse = 0.55 + Math.sin(timeSec * (mutation === 'explosive' ? 14 : 7) + id) * 0.25;
    ctx.save();
    ctx.globalAlpha = pulse * 0.55;
    ctx.strokeStyle = mutDef.color;
    ctx.lineWidth = mutation === 'reflective' ? 2 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, (type === 'brute' ? 19 : 13) + Math.sin(timeSec * 8 + id) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (bossType) {
    const auraColors: Record<BossType, string> = {
      titan: 'rgba(245, 158, 11, 0.44)',
      acid_queen: 'rgba(163, 230, 53, 0.44)',
      necromancer: 'rgba(192, 132, 252, 0.44)',
      cyborg: 'rgba(244, 63, 94, 0.44)',
      pyro_lord: 'rgba(249, 115, 22, 0.48)',
      cryo_goliath: 'rgba(103, 232, 249, 0.46)',
      shadow_stalker: 'rgba(168, 85, 247, 0.48)',
      plague_doctor: 'rgba(45, 212, 191, 0.44)',
      volt_warden: 'rgba(56, 189, 248, 0.48)',
      void_overlord: 'rgba(232, 121, 249, 0.5)',
    };
    ctx.strokeStyle = auraColors[bossType];
    ctx.lineWidth = bossType === 'void_overlord' ? 4 : 3;
    ctx.beginPath();
    ctx.arc(0, 0, (bossType === 'void_overlord' ? 32 : 27) + Math.sin(timeSec * 6) * 3, 0, Math.PI * 2);
    ctx.stroke();

    // Floating orbital shards for void overlord
    if (bossType === 'void_overlord') {
      for (let i = 0; i < 4; i++) {
        const oa = timeSec * 2.5 + (i * Math.PI) / 2;
        drawPx(ctx, Math.cos(oa) * 31 - 3, Math.sin(oa) * 31 - 3, 6, 6, '#e879f9');
        drawPx(ctx, Math.cos(oa) * 31 - 1, Math.sin(oa) * 31 - 1, 2, 2, '#f5d0fe');
      }
    }
  }

  const fast = type === 'runner' || bossType === 'shadow_stalker';
  const wobble = Math.sin(timeSec * (fast ? 16 : 8) + id * 1.3) * 2.4;
  const step = Math.sin(timeSec * (fast ? 14 : 7) + id) * 2.5;
  const flash = hurtFlash > 0.35;

  // Feet visible behind body
  if (!bossType || bossType !== 'void_overlord') {
    drawPx(ctx, -5 * scale, (6 + step) * scale, 4 * scale, 4 * scale, '#0f172a');
    drawPx(ctx, 1 * scale, (6 - step) * scale, 4 * scale, 4 * scale, '#0f172a');
  }

  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // ────────── BOSSES (10 detailed multi-layered silhouettes) ──────────
  if (bossType) {
    let skin = '#991b1b';
    let coat = '#1f2937';
    let accent = '#f59e0b';
    let eye = '#fde047';

    if (bossType === 'acid_queen') {
      skin = '#84cc16';
      coat = '#14532d';
      accent = '#bef264';
      eye = '#ecfccb';
    } else if (bossType === 'necromancer') {
      skin = '#6b21a8';
      coat = '#1e1b4b';
      accent = '#e879f9';
      eye = '#f5d0fe';
    } else if (bossType === 'cyborg') {
      skin = '#64748b';
      coat = '#0f172a';
      accent = '#f43f5e';
      eye = '#fb7185';
    } else if (bossType === 'pyro_lord') {
      skin = '#ea580c';
      coat = '#1c1917';
      accent = '#fde047';
      eye = '#fef9c3';
    } else if (bossType === 'cryo_goliath') {
      skin = '#38bdf8';
      coat = '#164e63';
      accent = '#e0f2fe';
      eye = '#f0f9ff';
    } else if (bossType === 'shadow_stalker') {
      skin = '#581c87';
      coat = '#09090b';
      accent = '#e879f9';
      eye = '#f0abfc';
    } else if (bossType === 'plague_doctor') {
      skin = '#2dd4bf';
      coat = '#134e4a';
      accent = '#fef9c3';
      eye = '#fef08a';
    } else if (bossType === 'volt_warden') {
      skin = '#0284c7';
      coat = '#0f172a';
      accent = '#38bdf8';
      eye = '#fde047';
    } else if (bossType === 'void_overlord') {
      skin = '#701a75';
      coat = '#09090f';
      accent = '#e879f9';
      eye = '#fb7185';
    }

    if (slowed) {
      skin = '#67e8f9';
      coat = '#0e7490';
    }
    if (flash) {
      skin = '#ffffff';
      coat = '#f8fafc';
      accent = '#ffffff';
      eye = '#ffffff';
    }

    const armPush = attacking ? 5 : wobble * 0.6;
    const outline = flash ? '#e2e8f0' : '#05070c';

    // Flowing cloak/tail for caster bosses
    if (bossType === 'necromancer' || bossType === 'void_overlord' || bossType === 'shadow_stalker') {
      drawPx(ctx, -13, -9, 8, 18, outline);
      drawPx(ctx, -12, -8, 6, 16, coat);
      drawPx(ctx, -12, -5, 3, 10, accent);
    }

    // Arms with dark outline
    drawPx(ctx, 3, -11, 12 + armPush, 6, outline);
    drawPx(ctx, 4, -10, 10 + armPush, 4, skin);
    drawPx(ctx, 3, 5, 12 - armPush * 0.5, 6, outline);
    drawPx(ctx, 4, 6, 10 - armPush * 0.5, 4, skin);

    // Boss weapon / claw appendages
    if (!flash) {
      if (bossType === 'titan') {
        drawPx(ctx, 11 + armPush, -11, 7, 3, '#cbd5e1'); // cleaver blade
        drawPx(ctx, 16 + armPush, -12, 2, 5, '#dc2626');
      } else if (bossType === 'shadow_stalker') {
        drawPx(ctx, 11 + armPush, -11, 9, 2, '#e879f9');
        drawPx(ctx, 11 - armPush * 0.5, 9, 9, 2, '#e879f9');
      } else if (bossType === 'cyborg') {
        drawPx(ctx, 6, -12, 12, 4, '#475569');
        drawPx(ctx, 16, -11, 3, 2, '#f43f5e');
      } else if (bossType === 'necromancer') {
        drawPx(ctx, 10, -11, 10, 2, '#78350f');
        drawPx(ctx, 18, -13, 4, 6, '#e879f9');
      } else if (bossType === 'plague_doctor') {
        drawPx(ctx, 11, 7, 5, 5, '#a3e635'); // toxin flask
      }
    }

    // Heavy torso with pauldrons
    drawPx(ctx, -9, -10, 16, 20, outline);
    drawPx(ctx, -8, -9, 14, 18, coat);
    // Boss back/chest signature core
    if (!flash) {
      if (bossType === 'acid_queen') {
        drawPx(ctx, -7, -6, 8, 12, '#65a30d');
        drawPx(ctx, -5, -4, 5, 8, '#bef264');
      } else if (bossType === 'pyro_lord') {
        drawPx(ctx, -8, -7, 5, 14, '#7c2d12');
        drawPx(ctx, -6, -5, 3, 10, '#f97316');
        drawPx(ctx, -3, -3, 3, 6, '#fef08a');
      } else if (bossType === 'cryo_goliath') {
        drawPx(ctx, -7, -11, 6, 4, '#e0f2fe');
        drawPx(ctx, -7, 7, 6, 4, '#e0f2fe');
        drawPx(ctx, -3, -4, 4, 8, '#7dd3fc');
      } else if (bossType === 'volt_warden') {
        drawPx(ctx, -7, -11, 5, 4, '#38bdf8');
        drawPx(ctx, -7, 7, 5, 4, '#38bdf8');
        drawPx(ctx, -4, -3, 3, 6, '#fde047');
      } else if (bossType === 'void_overlord') {
        drawPx(ctx, -7, -8, 6, 16, '#a21caf');
        drawPx(ctx, -5, -4, 4, 8, '#f43f5e');
      } else if (bossType === 'cyborg') {
        drawPx(ctx, -7, -10, 6, 3, '#94a3b8');
        drawPx(ctx, -7, 7, 6, 3, '#94a3b8');
        drawPx(ctx, -4, -3, 4, 6, '#f43f5e');
      } else if (bossType === 'titan') {
        drawPx(ctx, -6, -10, 5, 3, '#e5e7eb');
        drawPx(ctx, -6, 7, 5, 3, '#e5e7eb');
      } else if (bossType === 'plague_doctor') {
        drawPx(ctx, -6, -6, 4, 12, '#0f766e');
      }
    }

    // Head with outline
    drawPx(ctx, -5, -6, 12, 12, outline);
    drawPx(ctx, -4, -5, 10, 10, skin);

    // Distinct boss headgear/horns/mask
    if (!flash) {
      if (bossType === 'titan' || bossType === 'pyro_lord') {
        drawPx(ctx, -4, -9, 3, 4, accent);
        drawPx(ctx, -4, 5, 3, 4, accent);
      } else if (bossType === 'plague_doctor') {
        drawPx(ctx, -6, -7, 10, 14, '#0f172a'); // wide-brim hat
        drawPx(ctx, 5, -2, 7, 4, '#f8fafc'); // white beak
      } else if (bossType === 'void_overlord' || bossType === 'necromancer') {
        drawPx(ctx, -7, -7, 4, 14, accent); // tall crown/hood
      } else if (bossType === 'cryo_goliath') {
        drawPx(ctx, -5, -8, 3, 3, '#e0f2fe');
        drawPx(ctx, -5, 5, 3, 3, '#e0f2fe');
        drawPx(ctx, -6, -2, 3, 4, '#bae6fd');
      } else if (bossType === 'volt_warden') {
        drawPx(ctx, -5, -8, 2, 16, '#fde047');
      } else if (bossType === 'acid_queen') {
        drawPx(ctx, -6, -7, 4, 14, '#bef264');
      }
    }

    // Glowing boss eyes
    drawPx(ctx, 3, -3, 2, 2, eye);
    drawPx(ctx, 3, 1, 2, 2, eye);

    ctx.restore();
  } else {
    // ────────── MAP-THEMED ZOMBIES (6 themes × 4 types × 3 variants) ──────────
    const variant = id % 3;
    const st = getThemedZombieStyle(type, theme, variant);
    let skin = st.skin;
    let skinDark = st.skinDark;
    let coat = st.coat;
    let accent = st.accent;
    let eye = st.eye;

    if (slowed) {
      skin = '#67e8f9';
      skinDark = '#0891b2';
      coat = '#0e7490';
    }
    if (flash) {
      skin = '#ffffff';
      skinDark = '#e2e8f0';
      coat = '#f8fafc';
      accent = '#ffffff';
      eye = '#ffffff';
    }

    const armPush = attacking ? 5 : wobble * 0.65;
    const outline = flash ? '#e2e8f0' : '#090c12';

    // Reaching clawed arms with dark outline
    drawPx(ctx, 3, -10, 11 + armPush, 5, outline);
    drawPx(ctx, 4, -9, 9 + armPush, 3, skin);
    drawPx(ctx, 3, 5, 11 - armPush * 0.45, 5, outline);
    drawPx(ctx, 4, 6, 9 - armPush * 0.45, 3, skin);

    // Body with outline
    drawPx(ctx, -8, -9, 14, 18, outline);
    drawPx(ctx, -7, -8, 12, 16, coat);
    // Shading / ragged torn stripes
    if (!flash) {
      if (theme === 'puerto' && type === 'walker' && variant === 0) {
        // Sailor stripes
        drawPx(ctx, -5, -7, 2, 14, accent);
        drawPx(ctx, -1, -7, 2, 14, accent);
      } else if (theme === 'metro' || (theme === 'puerto' && variant !== 0)) {
        // Reflective high-vis vest stripes
        drawPx(ctx, -4, -7, 2, 14, accent);
        drawPx(ctx, 1, -7, 2, 14, accent);
      } else if (theme === 'hospital') {
        // Blood smear on gown/scrubs
        drawPx(ctx, -2, -5, 4, 5, '#991b1b');
      } else if (theme === 'bosque' && type === 'brute') {
        // Flannel plaid lines
        drawPx(ctx, -6, -3, 10, 2, accent);
        drawPx(ctx, -6, 3, 10, 2, accent);
      } else {
        drawPx(ctx, -7, -8, 3, 16, 'rgba(0,0,0,0.22)');
      }

      // Spitter pressurized acid sack on back
      if (type === 'spitter') {
        drawPx(ctx, -11, -5, 6, 10, outline);
        drawPx(ctx, -10, -4, 4, 8, '#65a30d');
        drawPx(ctx, -9, -3, 2, 6, '#bef264');
      }
      // Brute armored shoulders
      if (type === 'brute') {
        drawPx(ctx, -6, -10, 8, 3, accent);
        drawPx(ctx, -6, 7, 8, 3, accent);
      }
    }

    // Head with outline
    drawPx(ctx, -5, -6, 12, 12, outline);
    drawPx(ctx, -4, -5, 10, 10, skin);
    drawPx(ctx, -4, -5, 3, 10, skinDark);

    // Theme-specific headgear
    if (!flash && st.headgear) {
      const hc = st.headCol || '#334155';
      if (st.headgear === 'cap') {
        drawPx(ctx, -6, -6, 9, 12, hc);
        drawPx(ctx, 2, -4, 3, 8, '#0f172a'); // visor brim
      } else if (st.headgear === 'hardhat') {
        drawPx(ctx, -5, -6, 10, 12, hc);
        drawPx(ctx, -3, -2, 6, 4, 'rgba(255,255,255,0.35)');
      } else if (st.headgear === 'surgical') {
        drawPx(ctx, -5, -6, 8, 12, hc);
        drawPx(ctx, 3, -4, 2, 8, '#e2e8f0'); // mask
      } else if (st.headgear === 'hazmat') {
        drawPx(ctx, -6, -6, 11, 12, hc);
        drawPx(ctx, 1, -4, 4, 8, '#0f172a'); // visor
        drawPx(ctx, 2, -3, 2, 6, '#a3e635');
      } else if (st.headgear === 'mask') {
        drawPx(ctx, -5, -6, 10, 12, '#1e293b');
        drawPx(ctx, 2, -4, 3, 8, hc);
      } else if (st.headgear === 'hat') {
        drawPx(ctx, -6, -7, 11, 14, hc);
        drawPx(ctx, -3, -4, 5, 8, '#44403c');
      } else if (st.headgear === 'antlers') {
        drawPx(ctx, -3, -9, 2, 4, hc);
        drawPx(ctx, -3, 5, 2, 4, hc);
        drawPx(ctx, -1, -10, 3, 2, hc);
        drawPx(ctx, -1, 8, 3, 2, hc);
      } else if (st.headgear === 'diver') {
        drawPx(ctx, -6, -6, 12, 12, hc);
        drawPx(ctx, 1, -3, 4, 6, '#0c4a6e');
        drawPx(ctx, 2, -2, 2, 4, '#38bdf8');
      } else if (st.headgear === 'sailor') {
        drawPx(ctx, -5, -5, 8, 10, hc);
        drawPx(ctx, -3, -3, 4, 6, '#1e3a8a');
      }
    }

    // Glowing zombie eyes (muted violet glint when cloaked)
    drawPx(ctx, 3, -3, 2, 2, isCloaked ? '#f0abfc' : eye);
    drawPx(ctx, 3, 1, 2, 2, isCloaked ? '#f0abfc' : eye);

    // Elite mutation body overlays (rotated with zombie)
    if (mutDef && !flash) {
      if (mutation === 'explosive') {
        const hot = Math.sin(timeSec * 16 + id) > 0;
        drawPx(ctx, -10, -5, 5, 10, '#451a03');
        drawPx(ctx, -9, -4, 4, 8, hot ? '#fef08a' : '#f97316');
        drawPx(ctx, -2, -2, 4, 4, hot ? '#ffffff' : '#fb923c');
      } else if (mutation === 'vampiric') {
        drawPx(ctx, 6, -3, 3, 2, '#f8fafc');
        drawPx(ctx, 6, 1, 3, 2, '#f8fafc');
        drawPx(ctx, -6, -7, 4, 14, 'rgba(239, 68, 68, 0.5)');
      } else if (mutation === 'toxic') {
        drawPx(ctx, -10, -6, 4, 4, '#84cc16');
        drawPx(ctx, -10, 2, 4, 4, '#84cc16');
        drawPx(ctx, -9, -5, 2, 2, '#ecfccb');
        drawPx(ctx, -9, 3, 2, 2, '#ecfccb');
      }
    }

    ctx.restore();
  }

  // World-space elite visual flourishes (shield plates, lightning arcs, shimmer)
  if (mutDef) {
    if (mutation === 'reflective') {
      const rr = type === 'brute' ? 21 : 15;
      for (let k = 0; k < 4; k++) {
        const a = timeSec * 2.4 + (k * Math.PI) / 2 + id;
        const ox = Math.round(rx + Math.cos(a) * rr);
        const oy = Math.round(ry + Math.sin(a) * rr);
        drawPx(ctx, ox - 3, oy - 3, 6, 6, '#0284c7');
        drawPx(ctx, ox - 2, oy - 2, 4, 4, '#38bdf8');
        drawPx(ctx, ox - 1, oy - 1, 2, 2, '#e0f2fe');
      }
    } else if (mutation === 'electric') {
      const sr = type === 'brute' ? 18 : 12;
      for (let k = 0; k < 3; k++) {
        const a = Math.sin(timeSec * 18 + id + k * 2.1) * Math.PI;
        const sx = Math.round(rx + Math.cos(a) * sr);
        const sy = Math.round(ry + Math.sin(a) * sr);
        drawPx(ctx, sx - 1, sy - 1, 3, 3, k === 0 ? '#ffffff' : '#facc15');
      }
    } else if (mutation === 'explosive' && !isCloaked) {
      const blink = Math.sin(timeSec * 15 + id) > 0.2;
      if (blink) {
        ctx.save();
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(rx, ry, type === 'brute' ? 26 : 19, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (mutation === 'toxic' && !isCloaked) {
      const bx = Math.round(rx + Math.sin(timeSec * 5 + id) * 9);
      const by = Math.round(ry - 6 + ((timeSec * 14 + id * 7) % 10));
      drawPx(ctx, bx, by, 3, 3, '#a3e635');
    } else if (mutation === 'invisible' && isCloaked) {
      // Faint predator distortion glint so attentive players can spot it
      const ox = Math.round(rx + Math.sin(timeSec * 11 + id) * 4);
      const oy = Math.round(ry + Math.cos(timeSec * 8 + id) * 3);
      drawPx(ctx, ox, oy, 2, 2, 'rgba(240, 171, 252, 0.45)');
    }
  }

  if (burning && !isCloaked) {
    drawPx(ctx, rx - 4, ry - 12 + Math.sin(timeSec * 20) * 3, 8, 6, '#f97316');
    drawPx(ctx, rx - 2, ry - 10 + Math.sin(timeSec * 20) * 3, 4, 4, '#fef08a');
  }

  if (!bossType && !isCloaked && (hp < maxHp || mutDef)) {
    const bw = type === 'brute' ? 32 : 20;
    const bx = rx - Math.round(bw / 2);
    const by = ry - (type === 'brute' ? 25 : 18);
    if (hp < maxHp || mutDef) {
      drawPx(ctx, bx, by, bw, 3, '#0f172a');
      drawPx(
        ctx,
        bx,
        by,
        Math.max(2, (bw * hp) / maxHp),
        3,
        mutDef ? mutDef.color : type === 'brute' ? '#f59e0b' : '#ef4444'
      );
    }
    if (mutDef) {
      ctx.save();
      ctx.font = 'bold 7px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#05070c';
      ctx.fillText(mutDef.shortLabel, rx + 1, by - 2);
      ctx.fillStyle = mutDef.accent;
      ctx.fillText(mutDef.shortLabel, rx, by - 3);
      ctx.restore();
    }
  }
}

export function drawPickup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: PickupType,
  ttl: number,
  timeSec: number
): void {
  if (ttl < 4 && Math.floor(timeSec * 8) % 2 === 0) return;
  const bob = Math.sin(timeSec * 5 + x * 0.1) * 2.5;
  const py = Math.round(y + bob);
  const px = Math.round(x);

  const glowColor =
    type === 'medkit'
      ? 'rgba(74, 222, 128, 0.25)'
      : type === 'ammo'
      ? 'rgba(251, 191, 36, 0.25)'
      : 'rgba(56, 189, 248, 0.32)';
  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.arc(px, y, 14, 0, Math.PI * 2);
  ctx.fill();

  if (type === 'medkit') {
    drawPx(ctx, px - 9, py - 8, 18, 16, '#0f172a');
    drawPx(ctx, px - 8, py - 7, 16, 14, '#f8fafc');
    drawPx(ctx, px - 2, py - 4, 4, 8, '#ef4444');
    drawPx(ctx, px - 4, py - 2, 8, 4, '#ef4444');
  } else if (type === 'ammo') {
    drawPx(ctx, px - 10, py - 7, 20, 14, '#0f172a');
    drawPx(ctx, px - 9, py - 6, 18, 12, '#3f6212');
    drawPx(ctx, px - 9, py - 6, 18, 3, '#65a30d');
    drawPx(ctx, px - 6, py - 2, 3, 6, '#fbbf24');
    drawPx(ctx, px - 1, py - 2, 3, 6, '#fbbf24');
    drawPx(ctx, px + 4, py - 2, 3, 6, '#fbbf24');
  } else {
    drawPx(ctx, px - 9, py - 9, 18, 18, '#0f172a');
    drawPx(ctx, px - 8, py - 8, 16, 16, '#0284c7');
    drawPx(ctx, px - 6, py - 6, 12, 12, '#38bdf8');
    drawPx(ctx, px - 3, py - 3, 6, 6, '#e0f2fe');
  }
}
