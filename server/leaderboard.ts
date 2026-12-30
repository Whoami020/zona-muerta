import fs from 'fs';
import path from 'path';
import type { LeaderboardEntry, LeaderboardSort, PlayerClassId } from '../shared/features.ts';
import { CLASSES } from '../shared/features.ts';
import { sanitizeAppearance } from '../shared/cosmetics.ts';

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE_PATH = path.join(DATA_DIR, 'leaderboard.json');
const MAX_ENTRIES = 100;

export class LeaderboardStore {
  private entries = new Map<string, LeaderboardEntry>();

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      if (!fs.existsSync(FILE_PATH)) return;
      const raw = fs.readFileSync(FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return;
      for (const item of parsed) {
        if (!item || typeof item !== 'object') continue;
        const e = item as Partial<LeaderboardEntry>;
        const name = typeof e.name === 'string' ? e.name.trim().slice(0, 18) : '';
        if (!name) continue;
        const id = (typeof e.id === 'string' && e.id.trim() ? e.id.trim() : name.toLowerCase()).slice(0, 48);
        const cls: PlayerClassId =
          typeof e.playerClass === 'string' && e.playerClass in CLASSES
            ? (e.playerClass as PlayerClassId)
            : 'asalto';
        const app = sanitizeAppearance(e.appearance);
        this.entries.set(id, {
          id,
          name,
          maxWave: Math.max(0, Math.floor(Number(e.maxWave) || 0)),
          nightmareKills: Math.max(0, Math.floor(Number(e.nightmareKills) || 0)),
          cleanExtractions: Math.max(0, Math.floor(Number(e.cleanExtractions) || 0)),
          totalKills: Math.max(0, Math.floor(Number(e.totalKills) || 0)),
          highScore: Math.max(0, Math.floor(Number(e.highScore) || 0)),
          hordeMaxWave: Math.max(0, Math.floor(Number(e.hordeMaxWave) || 0)),
          hordeHighScore: Math.max(0, Math.floor(Number(e.hordeHighScore) || 0)),
          hordeKills: Math.max(0, Math.floor(Number(e.hordeKills) || 0)),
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
          updatedAt: Number(e.updatedAt) || Date.now(),
        });
      }
    } catch {
      // ignore corrupted file
    }
  }

  private save(): void {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const arr = Array.from(this.entries.values())
        .sort((a, b) => b.maxWave - a.maxWave || b.highScore - a.highScore)
        .slice(0, MAX_ENTRIES);
      fs.writeFileSync(FILE_PATH, JSON.stringify(arr, null, 2), 'utf8');
    } catch {
      // ignore disk errors
    }
  }

  submit(raw: Partial<LeaderboardEntry>): LeaderboardEntry | null {
    const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 18) : '';
    if (!name) return null;
    const id = (
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : name.toLowerCase().replace(/[^a-z0-9_-]/g, '_')
    ).slice(0, 48);

    const prev = this.entries.get(id);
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
      totalKills: Math.max(
        prev?.totalKills || 0,
        Math.max(0, Math.floor(Number(raw.totalKills) || 0))
      ),
      highScore: Math.max(
        prev?.highScore || 0,
        Math.max(0, Math.floor(Number(raw.highScore) || 0))
      ),
      hordeMaxWave: Math.max(
        prev?.hordeMaxWave || 0,
        Math.max(0, Math.floor(Number(raw.hordeMaxWave) || 0))
      ),
      hordeHighScore: Math.max(
        prev?.hordeHighScore || 0,
        Math.max(0, Math.floor(Number(raw.hordeHighScore) || 0))
      ),
      hordeKills: Math.max(
        prev?.hordeKills || 0,
        Math.max(0, Math.floor(Number(raw.hordeKills) || 0))
      ),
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

    this.entries.set(id, next);
    if (this.entries.size > MAX_ENTRIES) {
      const sorted = Array.from(this.entries.values()).sort(
        (a, b) => b.maxWave - a.maxWave || b.nightmareKills - a.nightmareKills || b.highScore - a.highScore
      );
      this.entries.clear();
      for (const e of sorted.slice(0, MAX_ENTRIES)) this.entries.set(e.id, e);
    }
    this.save();
    return next;
  }

  list(sort: LeaderboardSort = 'maxWave', limit = 50): LeaderboardEntry[] {
    const arr = Array.from(this.entries.values());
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
    return arr.slice(0, Math.max(1, Math.min(MAX_ENTRIES, limit)));
  }
}
