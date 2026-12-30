import { GameServerManager, type GameRoom } from '../../server/gameEngine.ts';
import { sanitizeAppearance } from '../../shared/cosmetics.ts';
import {
  CLASSES,
  type LeaderboardEntry,
  type LeaderboardSort,
  type PlayerClassId,
} from '../../shared/features.ts';
import type { ClientMessage, GameSnapshot, ServerMessage } from '../../shared/types.ts';

export const IS_STANDALONE = true;

const LOCAL_LB_KEY = 'zm_local_leaderboard_v1';
const MAX_LOCAL_ENTRIES = 50;

export class LocalGameTransport {
  private playerId: string;
  private onMessage: (msg: ServerMessage) => void;
  private manager: GameServerManager;

  constructor(onMessage: (msg: ServerMessage) => void) {
    this.onMessage = onMessage;
    this.playerId = `local_${Math.random().toString(36).slice(2, 10)}`;

    const handleBroadcast = (_room: GameRoom, snapshot: GameSnapshot) => {
      this.onMessage({ type: 'snapshot', snapshot });
    };
    const handleRoomsChanged = () => {
      this.onMessage({ type: 'rooms_list', rooms: this.manager.listPublicRooms() });
    };

    this.manager = new GameServerManager(handleBroadcast, handleRoomsChanged);
    this.manager.start();

    // Emit welcome asynchronously so callers finish wiring state/refs first
    window.setTimeout(() => {
      this.onMessage({
        type: 'welcome',
        playerId: this.playerId,
        rooms: this.manager.listPublicRooms(),
      });
    }, 0);
  }

  send(msg: ClientMessage): void {
    const playerId = this.playerId;
    switch (msg.type) {
      case 'list_rooms': {
        this.onMessage({ type: 'rooms_list', rooms: this.manager.listPublicRooms() });
        break;
      }
      case 'create_room': {
        const { room, snapshot } = this.manager.createRoom(
          playerId,
          msg.name,
          msg.mapId,
          msg.mode || 'survival',
          false,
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
        this.onMessage({
          type: 'joined_room',
          code: room.code,
          playerId,
          snapshot: msg.autoStart ? room.buildSnapshot() : snapshot,
        });
        break;
      }
      case 'join_room': {
        const res = this.manager.joinRoom(
          playerId,
          msg.code,
          msg.name,
          msg.bonusPoints,
          msg.appearance,
          msg.playerClass
        );
        if (!res.ok) {
          this.onMessage({
            type: 'error',
            message: 'En la versión offline de itch.io solo está disponible el modo en solitario y Campaña.',
          });
          return;
        }
        this.onMessage({
          type: 'joined_room',
          code: res.room.code,
          playerId,
          snapshot: res.snapshot,
        });
        break;
      }
      case 'leave_room': {
        this.manager.leaveRoom(playerId);
        this.onMessage({ type: 'left_room' });
        this.onMessage({ type: 'rooms_list', rooms: [] });
        break;
      }
      case 'set_map': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setMap(playerId, msg.mapId);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'set_mode': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setMode(playerId, msg.mode);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'set_chapter': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setChapter(playerId, msg.chapterId);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'set_paused': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setPaused(playerId, msg.paused);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'set_nightmare': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setNightmare(playerId, msg.nightmare);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'set_challenge_mod': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setChallengeMod(playerId, msg.challengeMod);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'set_friendly_fire': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setFriendlyFire(playerId, msg.friendlyFire);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'set_class': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setClass(playerId, msg.playerClass);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'set_public': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setPublic(playerId, false);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'set_appearance': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.setAppearance(playerId, msg.appearance);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'start_game':
      case 'restart_game': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.startGame(playerId);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
      case 'input': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.updateInput(playerId, msg.input);
        break;
      }
      case 'switch_weapon': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.switchWeapon(playerId, msg.weapon);
        break;
      }
      case 'switch_slot': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.switchSlot(playerId, msg.slot);
        break;
      }
      case 'reload': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.triggerReload(playerId);
        break;
      }
      case 'dash': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.triggerDash(playerId);
        break;
      }
      case 'use_ability': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.useAbility(playerId);
        break;
      }
      case 'buy_perk': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.buyPerk(playerId, msg.perkId);
        break;
      }
      case 'use_mystery_box': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.useMysteryBox(playerId);
        break;
      }
      case 'buy_weapon': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.buyWeapon(playerId, msg.weaponId, msg.slot);
        break;
      }
      case 'equip_weapon': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.equipWeapon(playerId, msg.weaponId, msg.slot);
        break;
      }
      case 'buy_upgrade': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.buyUpgrade(playerId, msg.upgradeId);
        break;
      }
      case 'buy_consumable': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.buyConsumable(playerId, msg.item);
        break;
      }
      case 'unlock_defense': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.unlockDefense(playerId, msg.defenseId);
        break;
      }
      case 'select_defense': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.selectDefense(playerId, msg.defenseId);
        break;
      }
      case 'place_defense': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.placeDefense(playerId, msg.defenseId, msg.x, msg.y);
        break;
      }
      case 'claim_reward_points': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) room.claimRewardPoints(playerId, msg.amount, msg.label);
        break;
      }
      case 'chat': {
        const room = this.manager.getRoomForPlayer(playerId);
        if (room) {
          room.addChat(playerId, msg.text);
          this.onMessage({ type: 'snapshot', snapshot: room.buildSnapshot() });
        }
        break;
      }
    }
  }

  destroy(): void {
    this.manager.leaveRoom(this.playerId);
    this.manager.stop();
  }
}

function readLocalEntries(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_LB_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalEntries(entries: LeaderboardEntry[]): void {
  try {
    localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(entries.slice(0, MAX_LOCAL_ENTRIES)));
  } catch {
    // ignore storage quota errors
  }
}

export function localLeaderboardList(sort: LeaderboardSort = 'maxWave'): LeaderboardEntry[] {
  const arr = readLocalEntries().slice();
  arr.sort((a, b) => {
    if (sort === 'nightmareKills') {
      return b.nightmareKills - a.nightmareKills || b.maxWave - a.maxWave || b.highScore - a.highScore;
    }
    if (sort === 'cleanExtractions') {
      return b.cleanExtractions - a.cleanExtractions || b.maxWave - a.maxWave || b.highScore - a.highScore;
    }
    if (sort === 'hordeMaxWave') {
      return b.hordeMaxWave - a.hordeMaxWave || b.hordeHighScore - a.hordeHighScore || b.hordeKills - a.hordeKills;
    }
    if (sort === 'hordeHighScore') {
      return b.hordeHighScore - a.hordeHighScore || b.hordeMaxWave - a.hordeMaxWave || b.hordeKills - a.hordeKills;
    }
    if (sort === 'hordeKills') {
      return b.hordeKills - a.hordeKills || b.hordeMaxWave - a.hordeMaxWave || b.hordeHighScore - a.hordeHighScore;
    }
    return b.maxWave - a.maxWave || b.highScore - a.highScore || b.totalKills - a.totalKills;
  });
  return arr;
}

export function localLeaderboardSubmit(raw: Partial<LeaderboardEntry>): LeaderboardEntry | null {
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 18) : '';
  if (!name) return null;
  const id = (
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : name.toLowerCase().replace(/[^a-z0-9_-]/g, '_')
  ).slice(0, 48);

  const list = readLocalEntries();
  const prev = list.find((e) => e.id === id);
  const app = sanitizeAppearance(raw.appearance ?? prev?.appearance);
  const cls: PlayerClassId =
    typeof raw.playerClass === 'string' && raw.playerClass in CLASSES
      ? (raw.playerClass as PlayerClassId)
      : prev?.playerClass || 'asalto';

  const next: LeaderboardEntry = {
    id,
    name,
    maxWave: Math.max(prev?.maxWave || 0, Math.max(0, Math.floor(Number(raw.maxWave) || 0))),
    nightmareKills: Math.max(
      prev?.nightmareKills || 0,
      Math.max(0, Math.floor(Number(raw.nightmareKills) || 0))
    ),
    cleanExtractions: Math.max(
      prev?.cleanExtractions || 0,
      Math.max(0, Math.floor(Number(raw.cleanExtractions) || 0))
    ),
    totalKills: Math.max(prev?.totalKills || 0, Math.max(0, Math.floor(Number(raw.totalKills) || 0))),
    highScore: Math.max(prev?.highScore || 0, Math.max(0, Math.floor(Number(raw.highScore) || 0))),
    hordeMaxWave: Math.max(
      prev?.hordeMaxWave || 0,
      Math.max(0, Math.floor(Number(raw.hordeMaxWave) || 0))
    ),
    hordeHighScore: Math.max(
      prev?.hordeHighScore || 0,
      Math.max(0, Math.floor(Number(raw.hordeHighScore) || 0))
    ),
    hordeKills: Math.max(prev?.hordeKills || 0, Math.max(0, Math.floor(Number(raw.hordeKills) || 0))),
    playerClass: cls,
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
    updatedAt: Date.now(),
  };

  const merged = list.filter((e) => e.id !== id);
  merged.push(next);
  merged.sort((a, b) => b.maxWave - a.maxWave || b.highScore - a.highScore);
  writeLocalEntries(merged);
  return next;
}
