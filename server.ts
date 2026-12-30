import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { GameServerManager, type GameRoom } from './server/gameEngine.ts';
import { LeaderboardStore } from './server/leaderboard.ts';
import type { LeaderboardSort } from './shared/features.ts';
import type { ClientMessage, GameSnapshot, ServerMessage } from './shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', true);
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  const pathname = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`).pathname;
  if (pathname === '/ws') {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  }
});

const sockets = new Map<string, WebSocket>();

function send(ws: WebSocket | undefined, msg: ServerMessage): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(msg));
}

function broadcastSnapshot(room: GameRoom, snapshot: GameSnapshot): void {
  const payload = JSON.stringify({ type: 'snapshot', snapshot } satisfies ServerMessage);
  for (const pid of room.getPlayerIds()) {
    const ws = sockets.get(pid);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function broadcastRoomsList(): void {
  const rooms = manager.listPublicRooms();
  const payload = JSON.stringify({ type: 'rooms_list', rooms } satisfies ServerMessage);
  for (const [pid, ws] of sockets.entries()) {
    if (!manager.getRoomForPlayer(pid) && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

const manager = new GameServerManager(broadcastSnapshot, broadcastRoomsList);
const leaderboard = new LeaderboardStore();
manager.start();

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: manager.listPublicRooms().length });
});

app.get('/api/rooms', (_req, res) => {
  res.json({ rooms: manager.listPublicRooms() });
});

app.get('/api/leaderboard', (req, res) => {
  const sortRaw = String(req.query.sort || 'maxWave');
  const validSorts: LeaderboardSort[] = [
    'maxWave',
    'nightmareKills',
    'cleanExtractions',
    'hordeMaxWave',
    'hordeHighScore',
    'hordeKills',
  ];
  const sort: LeaderboardSort = validSorts.includes(sortRaw as LeaderboardSort)
    ? (sortRaw as LeaderboardSort)
    : 'maxWave';
  res.json({ entries: leaderboard.list(sort, 50) });
});

app.post('/api/leaderboard', (req, res) => {
  const body = req.body as Record<string, unknown> | undefined;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Datos inválidos' });
    return;
  }
  const saved = leaderboard.submit({
    id: typeof body.id === 'string' ? body.id : undefined,
    name: typeof body.name === 'string' ? body.name : '',
    maxWave: Number(body.maxWave) || 0,
    nightmareKills: Number(body.nightmareKills) || 0,
    cleanExtractions: Number(body.cleanExtractions) || 0,
    totalKills: Number(body.totalKills) || 0,
    highScore: Number(body.highScore) || 0,
    hordeMaxWave: Number(body.hordeMaxWave) || 0,
    hordeHighScore: Number(body.hordeHighScore) || 0,
    hordeKills: Number(body.hordeKills) || 0,
    playerClass: body.playerClass as never,
    appearance: body.appearance as never,
  });
  if (!saved) {
    res.status(400).json({ error: 'Nombre requerido' });
    return;
  }
  res.json({ ok: true, entry: saved, entries: leaderboard.list('maxWave', 50) });
});

wss.on('connection', (ws) => {
  const playerId = crypto.randomBytes(8).toString('hex');
  sockets.set(playerId, ws);

  send(ws, {
    type: 'welcome',
    playerId,
    rooms: manager.listPublicRooms(),
  });

  ws.on('message', (raw) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString()) as ClientMessage;
    } catch {
      return;
    }

    switch (msg.type) {
      case 'list_rooms': {
        send(ws, { type: 'rooms_list', rooms: manager.listPublicRooms() });
        break;
      }
      case 'create_room': {
        const { room, snapshot } = manager.createRoom(
          playerId,
          msg.name,
          msg.mapId,
          msg.mode || 'survival',
          msg.isPublic,
          msg.bonusPoints,
          msg.nightmare,
          msg.appearance,
          msg.challengeMod,
          msg.friendlyFire,
          msg.playerClass,
          msg.chapterId
        );
        if (msg.autoStart) {
          room.startGame(playerId);
        }
        send(ws, {
          type: 'joined_room',
          code: room.code,
          playerId,
          snapshot: msg.autoStart ? room.buildSnapshot() : snapshot,
        });
        break;
      }
      case 'join_room': {
        const res = manager.joinRoom(
          playerId,
          msg.code,
          msg.name,
          msg.bonusPoints,
          msg.appearance,
          msg.playerClass
        );
        if (!res.ok) {
          send(ws, { type: 'error', message: res.error });
          return;
        }
        send(ws, {
          type: 'joined_room',
          code: res.room.code,
          playerId,
          snapshot: res.snapshot,
        });
        broadcastSnapshot(res.room, res.snapshot);
        break;
      }
      case 'leave_room': {
        manager.leaveRoom(playerId);
        send(ws, { type: 'left_room' });
        send(ws, { type: 'rooms_list', rooms: manager.listPublicRooms() });
        break;
      }
      case 'set_map': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setMap(playerId, msg.mapId);
          broadcastSnapshot(room, room.buildSnapshot());
          broadcastRoomsList();
        }
        break;
      }
      case 'set_mode': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setMode(playerId, msg.mode);
          broadcastSnapshot(room, room.buildSnapshot());
          broadcastRoomsList();
        }
        break;
      }
      case 'set_chapter': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setChapter(playerId, msg.chapterId);
          broadcastSnapshot(room, room.buildSnapshot());
          broadcastRoomsList();
        }
        break;
      }
      case 'set_paused': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setPaused(playerId, msg.paused);
          broadcastSnapshot(room, room.buildSnapshot());
        }
        break;
      }
      case 'set_nightmare': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setNightmare(playerId, msg.nightmare);
          broadcastSnapshot(room, room.buildSnapshot());
          broadcastRoomsList();
        }
        break;
      }
      case 'set_challenge_mod': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setChallengeMod(playerId, msg.challengeMod);
          broadcastSnapshot(room, room.buildSnapshot());
          broadcastRoomsList();
        }
        break;
      }
      case 'set_friendly_fire': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setFriendlyFire(playerId, msg.friendlyFire);
          broadcastSnapshot(room, room.buildSnapshot());
          broadcastRoomsList();
        }
        break;
      }
      case 'set_class': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setClass(playerId, msg.playerClass);
          broadcastSnapshot(room, room.buildSnapshot());
        }
        break;
      }
      case 'set_public': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setPublic(playerId, msg.isPublic);
          broadcastSnapshot(room, room.buildSnapshot());
          broadcastRoomsList();
        }
        break;
      }
      case 'set_appearance': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.setAppearance(playerId, msg.appearance);
          broadcastSnapshot(room, room.buildSnapshot());
        }
        break;
      }
      case 'start_game':
      case 'restart_game': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.startGame(playerId);
          broadcastSnapshot(room, room.buildSnapshot());
          broadcastRoomsList();
        }
        break;
      }
      case 'input': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.updateInput(playerId, msg.input);
        break;
      }
      case 'switch_weapon': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.switchWeapon(playerId, msg.weapon);
        break;
      }
      case 'switch_slot': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.switchSlot(playerId, msg.slot);
        break;
      }
      case 'reload': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.triggerReload(playerId);
        break;
      }
      case 'dash': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.triggerDash(playerId);
        break;
      }
      case 'use_ability': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.useAbility(playerId);
        break;
      }
      case 'buy_perk': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.buyPerk(playerId, msg.perkId);
        break;
      }
      case 'use_mystery_box': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.useMysteryBox(playerId);
        break;
      }
      case 'buy_weapon': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.buyWeapon(playerId, msg.weaponId, msg.slot);
        break;
      }
      case 'equip_weapon': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.equipWeapon(playerId, msg.weaponId, msg.slot);
        break;
      }
      case 'buy_upgrade': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.buyUpgrade(playerId, msg.upgradeId);
        break;
      }
      case 'buy_consumable': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.buyConsumable(playerId, msg.item);
        break;
      }
      case 'unlock_defense': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.unlockDefense(playerId, msg.defenseId);
        break;
      }
      case 'select_defense': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.selectDefense(playerId, msg.defenseId);
        break;
      }
      case 'place_defense': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.placeDefense(playerId, msg.defenseId, msg.x, msg.y);
        break;
      }
      case 'claim_reward_points': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) room.claimRewardPoints(playerId, msg.amount, msg.label);
        break;
      }
      case 'chat': {
        const room = manager.getRoomForPlayer(playerId);
        if (room) {
          room.addChat(playerId, msg.text);
          broadcastSnapshot(room, room.buildSnapshot());
        }
        break;
      }
    }
  });

  ws.on('close', () => {
    sockets.delete(playerId);
    manager.leaveRoom(playerId);
  });

  ws.on('error', () => {
    sockets.delete(playerId);
    manager.leaveRoom(playerId);
  });
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server, path: '/__vite_hmr' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ZONA MUERTA server listening on http://localhost:${PORT}`);
  });
}

startServer();
