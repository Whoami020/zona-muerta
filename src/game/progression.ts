import {
  ALL_ACHIEVEMENTS,
  ACHIEVEMENTS_BY_ID,
  createEmptyStats,
  getDailyChallenges,
  getLevelFromXp,
  getTodayKey,
  getWeekKey,
  getWeeklyChallenge,
  type AchievementRarity,
  type ChallengeDef,
  type ChallengeMetric,
  type PlayerProgressStats,
} from '../../shared/achievements.ts';
import { WEAPONS } from '../../shared/catalog.ts';
import type { GamePhase, GameSnapshot } from '../../shared/types.ts';

const STORAGE_KEY = 'zm_progression_v1';

interface StoredProgression {
  version: 1;
  stats: PlayerProgressStats;
  xp: number;
  pendingBonusPoints: number;
  unlockedIds: string[];
  claimedAchievementIds: string[];
  claimedChallengeIds: string[];
  dailyKey: string;
  dailyCounters: Partial<Record<ChallengeMetric, number>>;
  weeklyKey: string;
  weeklyCounters: Partial<Record<ChallengeMetric, number>>;
}

export interface UnlockToastItem {
  id: string;
  kind: 'achievement' | 'challenge';
  title: string;
  rarity: AchievementRarity;
  rewardPoints: number;
  rewardXp: number;
}

export interface LevelUpEvent {
  prevLevel: number;
  newLevel: number;
  rank: string;
  isMilestone: boolean;
  xpGained: number;
}

export interface ChallengeView {
  def: ChallengeDef;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface ProgressionView {
  stats: PlayerProgressStats;
  xp: number;
  levelInfo: ReturnType<typeof getLevelFromXp>;
  pendingBonusPoints: number;
  unlockedSet: Set<string>;
  claimedAchievementSet: Set<string>;
  dailyChallenges: ChallengeView[];
  weeklyChallenge: ChallengeView;
  unclaimedAchievementsCount: number;
  unclaimedChallengesCount: number;
  unclaimedTotalCount: number;
}

interface MatchTracker {
  key: string;
  phase: GamePhase;
  kills: number;
  bossKills: number;
  revives: number;
  wave: number;
  points: number;
  elapsedSeconds: number;
  upgradesSum: number;
  downedThisMatch: boolean;
  matchCounted: boolean;
  coopCounted: boolean;
  extractionActivated: boolean;
  extractionCompleted: boolean;
  historyRecorded: boolean;
  matchShotsFired: number;
  matchShotsHit: number;
  seenMaps: Set<string>;
  lastServerTime: number;
}

function createInitialData(): StoredProgression {
  return {
    version: 1,
    stats: createEmptyStats(),
    xp: 0,
    pendingBonusPoints: 0,
    unlockedIds: [],
    claimedAchievementIds: [],
    claimedChallengeIds: [],
    dailyKey: getTodayKey(),
    dailyCounters: {},
    weeklyKey: getWeekKey(),
    weeklyCounters: {},
  };
}

function mergeStats(raw: Partial<PlayerProgressStats> | undefined): PlayerProgressStats {
  const base = createEmptyStats();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    bossKillsByType: { ...base.bossKillsByType, ...(raw.bossKillsByType || {}) },
    zombieKillsByType: { ...base.zombieKillsByType, ...(raw.zombieKillsByType || {}) },
    weaponKills: { ...(raw.weaponKills || {}) },
    defensesPlacedByType: { ...(raw.defensesPlacedByType || {}) },
    defensesUnlocked: Array.isArray(raw.defensesUnlocked)
      ? Array.from(new Set([...base.defensesUnlocked, ...raw.defensesUnlocked]))
      : base.defensesUnlocked,
    weaponsOwnedEver: Array.isArray(raw.weaponsOwnedEver)
      ? Array.from(new Set([...base.weaponsOwnedEver, ...raw.weaponsOwnedEver]))
      : base.weaponsOwnedEver,
    upgradeMaxLevelByType: { ...(raw.upgradeMaxLevelByType || {}) },
    mapPlays: { ...(raw.mapPlays || {}) },
    mapMaxWave: { ...(raw.mapMaxWave || {}) },
    mapBossKills: { ...(raw.mapBossKills || {}) },
    mapExtractions: { ...(raw.mapExtractions || {}) },
    totalPlaySeconds:
      typeof raw.totalPlaySeconds === 'number' && Number.isFinite(raw.totalPlaySeconds)
        ? Math.max(0, raw.totalPlaySeconds)
        : Math.round((Number(raw.totalMinutesSurvived) || 0) * 60),
    shotsFired: Math.max(0, Math.floor(Number(raw.shotsFired) || 0)),
    shotsHit: Math.max(0, Math.floor(Number(raw.shotsHit) || 0)),
    shotsFiredByCategory: { ...(raw.shotsFiredByCategory || {}) },
    shotsHitByCategory: { ...(raw.shotsHitByCategory || {}) },
    matchHistory: Array.isArray(raw.matchHistory) ? raw.matchHistory.slice(0, 120) : [],
    nightmareKills: Math.max(0, Math.floor(Number(raw.nightmareKills) || 0)),
    nightmareBossKills: Math.max(0, Math.floor(Number(raw.nightmareBossKills) || 0)),
    nightmareMaxWave: Math.max(0, Math.floor(Number(raw.nightmareMaxWave) || 0)),
    nightmareExtractions: Math.max(0, Math.floor(Number(raw.nightmareExtractions) || 0)),
    hordeEventsCleared: Math.max(0, Math.floor(Number(raw.hordeEventsCleared) || 0)),
  };
}

function loadFromStorage(): StoredProgression {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialData();
    const parsed = JSON.parse(raw) as Partial<StoredProgression>;
    if (!parsed || typeof parsed !== 'object') return createInitialData();
    const data: StoredProgression = {
      version: 1,
      stats: mergeStats(parsed.stats),
      xp: Math.max(0, Math.floor(Number(parsed.xp) || 0)),
      pendingBonusPoints: Math.max(0, Math.floor(Number(parsed.pendingBonusPoints) || 0)),
      unlockedIds: Array.isArray(parsed.unlockedIds) ? Array.from(new Set(parsed.unlockedIds)) : [],
      claimedAchievementIds: Array.isArray(parsed.claimedAchievementIds)
        ? Array.from(new Set(parsed.claimedAchievementIds))
        : [],
      claimedChallengeIds: Array.isArray(parsed.claimedChallengeIds)
        ? Array.from(new Set(parsed.claimedChallengeIds))
        : [],
      dailyKey: typeof parsed.dailyKey === 'string' ? parsed.dailyKey : getTodayKey(),
      dailyCounters:
        parsed.dailyCounters && typeof parsed.dailyCounters === 'object' ? parsed.dailyCounters : {},
      weeklyKey: typeof parsed.weeklyKey === 'string' ? parsed.weeklyKey : getWeekKey(),
      weeklyCounters:
        parsed.weeklyCounters && typeof parsed.weeklyCounters === 'object' ? parsed.weeklyCounters : {},
    };
    return data;
  } catch {
    return createInitialData();
  }
}

export class ProgressionEngine {
  private data: StoredProgression;
  private unlockedSet: Set<string>;
  private claimedAchievementSet: Set<string>;
  private claimedChallengeSet: Set<string>;
  private tracker: MatchTracker | null = null;
  private dirty = false;
  private lastSaveAt = 0;
  private lastEvalAt = 0;
  private notifiedChallengeIds = new Set<string>();
  private onUnlock: ((items: UnlockToastItem[]) => void) | null = null;
  private onChange: (() => void) | null = null;
  private onLevelUp: ((event: LevelUpEvent) => void) | null = null;

  constructor() {
    this.data = loadFromStorage();
    this.ensurePeriodRollover();
    this.unlockedSet = new Set(this.data.unlockedIds);
    this.claimedAchievementSet = new Set(this.data.claimedAchievementIds);
    this.claimedChallengeSet = new Set(this.data.claimedChallengeIds);
    this.seedNotifiedChallenges();
  }

  setListeners(
    onUnlock: (items: UnlockToastItem[]) => void,
    onChange: () => void,
    onLevelUp?: (event: LevelUpEvent) => void
  ): void {
    this.onUnlock = onUnlock;
    this.onChange = onChange;
    if (onLevelUp) this.onLevelUp = onLevelUp;
  }

  private addXpWithLevelCheck(xpGain: number): LevelUpEvent | undefined {
    if (xpGain <= 0) return undefined;
    const before = getLevelFromXp(this.data.xp);
    this.data.xp += xpGain;
    const after = getLevelFromXp(this.data.xp);
    if (after.level > before.level) {
      let isMilestone = false;
      for (let lv = before.level + 1; lv <= after.level; lv++) {
        if (lv % 5 === 0) {
          isMilestone = true;
          break;
        }
      }
      const ev: LevelUpEvent = {
        prevLevel: before.level,
        newLevel: after.level,
        rank: after.rank,
        isMilestone,
        xpGained: xpGain,
      };
      this.onLevelUp?.(ev);
      return ev;
    }
    return undefined;
  }

  private ensurePeriodRollover(): boolean {
    let changed = false;
    const today = getTodayKey();
    const week = getWeekKey();
    if (this.data.dailyKey !== today) {
      this.data.dailyKey = today;
      this.data.dailyCounters = {};
      changed = true;
    }
    if (this.data.weeklyKey !== week) {
      this.data.weeklyKey = week;
      this.data.weeklyCounters = {};
      changed = true;
    }
    return changed;
  }

  private seedNotifiedChallenges(): void {
    const daily = getDailyChallenges(this.data.dailyKey);
    const weekly = getWeeklyChallenge(this.data.weeklyKey);
    for (const c of [...daily, weekly]) {
      if (this.getChallengeProgress(c) >= c.target) {
        this.notifiedChallengeIds.add(c.id);
      }
    }
  }

  private getChallengeProgress(c: ChallengeDef): number {
    const source = c.slot === 'daily' ? this.data.dailyCounters : this.data.weeklyCounters;
    return Math.min(c.target, Math.max(0, Math.floor(source[c.metric] || 0)));
  }

  private addChallengeMetric(metric: ChallengeMetric, delta: number): void {
    if (delta <= 0) return;
    this.ensurePeriodRollover();
    this.data.dailyCounters[metric] = (this.data.dailyCounters[metric] || 0) + delta;
    this.data.weeklyCounters[metric] = (this.data.weeklyCounters[metric] || 0) + delta;
    this.dirty = true;
  }

  private persist(force = false): void {
    if (!this.dirty && !force) return;
    const now = Date.now();
    if (!force && now - this.lastSaveAt < 1200) return;
    try {
      this.data.unlockedIds = Array.from(this.unlockedSet);
      this.data.claimedAchievementIds = Array.from(this.claimedAchievementSet);
      this.data.claimedChallengeIds = Array.from(this.claimedChallengeSet);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      this.lastSaveAt = now;
      this.dirty = false;
    } catch {
      // ignore storage quota errors
    }
  }

  flush(): void {
    this.persist(true);
  }

  private evaluateUnlocks(force = false): UnlockToastItem[] {
    const now = Date.now();
    if (!force && now - this.lastEvalAt < 350) return [];
    this.lastEvalAt = now;
    const rollover = this.ensurePeriodRollover();
    if (rollover) this.dirty = true;

    const toasts: UnlockToastItem[] = [];
    const s = this.data.stats;

    for (const ach of ALL_ACHIEVEMENTS) {
      if (this.unlockedSet.has(ach.id)) continue;
      if (ach.getProgress(s) >= ach.target) {
        this.unlockedSet.add(ach.id);
        this.dirty = true;
        toasts.push({
          id: ach.id,
          kind: 'achievement',
          title: ach.title,
          rarity: ach.rarity,
          rewardPoints: ach.rewardPoints,
          rewardXp: ach.rewardXp,
        });
      }
    }

    const activeChallenges = [
      ...getDailyChallenges(this.data.dailyKey),
      getWeeklyChallenge(this.data.weeklyKey),
    ];
    for (const c of activeChallenges) {
      if (this.notifiedChallengeIds.has(c.id)) continue;
      if (this.getChallengeProgress(c) >= c.target) {
        this.notifiedChallengeIds.add(c.id);
        toasts.push({
          id: c.id,
          kind: 'challenge',
          title: `Desafío: ${c.title}`,
          rarity: c.slot === 'weekly' ? 'platino' : 'oro',
          rewardPoints: c.rewardPoints,
          rewardXp: c.rewardXp,
        });
      }
    }

    if (toasts.length > 0) {
      this.persist(true);
      this.onUnlock?.(toasts);
      this.onChange?.();
    } else if (rollover) {
      this.persist(true);
      this.onChange?.();
    }
    return toasts;
  }

  recordChatSent(): void {
    this.data.stats.chatMessagesSent++;
    this.dirty = true;
    this.evaluateUnlocks(true);
    this.persist(true);
    this.onChange?.();
  }

  processSnapshot(snapshot: GameSnapshot, myId: string): void {
    if (!myId) return;
    const me = snapshot.players.find((p) => p.id === myId);
    if (!me) return;

    const matchKey = `${snapshot.code}_${snapshot.mode}`;
    const isRestart =
      this.tracker &&
      (this.tracker.key !== matchKey ||
        (snapshot.elapsedSeconds < this.tracker.elapsedSeconds - 2 && snapshot.phase === 'playing') ||
        (this.tracker.phase === 'game_over' && snapshot.phase === 'playing') ||
        (this.tracker.phase === 'victory' && snapshot.phase === 'playing'));

    if (!this.tracker || isRestart) {
      this.tracker = {
        key: matchKey,
        phase: snapshot.phase,
        kills: me.kills,
        bossKills: me.bossKills,
        revives: me.revives,
        wave: snapshot.wave,
        points: me.points,
        elapsedSeconds: snapshot.elapsedSeconds,
        upgradesSum: Object.values(me.upgrades).reduce((a, b) => a + (b || 0), 0),
        downedThisMatch: me.downed,
        matchCounted: false,
        coopCounted: false,
        extractionActivated: false,
        extractionCompleted: false,
        historyRecorded: false,
        matchShotsFired: 0,
        matchShotsHit: 0,
        seenMaps: new Set<string>(),
        lastServerTime: 0,
      };
    }

    const t = this.tracker;
    if (snapshot.serverTime && snapshot.serverTime === t.lastServerTime) {
      return;
    }
    t.lastServerTime = snapshot.serverTime;

    const s = this.data.stats;
    const inActiveOrEnd =
      snapshot.phase === 'playing' ||
      snapshot.phase === 'wave_intermission' ||
      snapshot.phase === 'extraction' ||
      snapshot.phase === 'victory' ||
      snapshot.phase === 'game_over';

    if (inActiveOrEnd && !t.matchCounted) {
      t.matchCounted = true;
      s.matchesPlayed++;
      this.dirty = true;
    }

    if (inActiveOrEnd && !t.seenMaps.has(snapshot.mapId)) {
      t.seenMaps.add(snapshot.mapId);
      s.mapPlays[snapshot.mapId] = (s.mapPlays[snapshot.mapId] || 0) + 1;
      this.dirty = true;
    }

    if (inActiveOrEnd && snapshot.players.length >= 2 && !t.coopCounted) {
      t.coopCounted = true;
      s.coopMatchesPlayed++;
      this.dirty = true;
    }

    if (me.downed) t.downedThisMatch = true;

    // 1. Player snapshot deltas (reliable even if an event was missed)
    const killDelta = me.kills - t.kills;
    if (killDelta > 0) {
      s.totalKills += killDelta;
      if (snapshot.nightmare) s.nightmareKills += killDelta;
      this.addChallengeMetric('kills', killDelta);
      this.dirty = true;
    }
    t.kills = me.kills;

    if (me.kills > s.maxKillsInMatch) {
      s.maxKillsInMatch = me.kills;
      this.dirty = true;
    }

    if (me.combo > s.maxCombo) {
      s.maxCombo = me.combo;
      this.dirty = true;
    }

    const bossDelta = me.bossKills - t.bossKills;
    if (bossDelta > 0) {
      s.bossKillsTotal += bossDelta;
      if (snapshot.nightmare) s.nightmareBossKills += bossDelta;
      s.mapBossKills[snapshot.mapId] = (s.mapBossKills[snapshot.mapId] || 0) + bossDelta;
      this.addChallengeMetric('boss_kills', bossDelta);
      this.dirty = true;
    }
    t.bossKills = me.bossKills;

    const reviveDelta = me.revives - t.revives;
    if (reviveDelta > 0) {
      s.revivesTotal += reviveDelta;
      this.addChallengeMetric('revives', reviveDelta);
      this.dirty = true;
    }
    t.revives = me.revives;

    const waveDelta = snapshot.wave - t.wave;
    if (waveDelta > 0 && inActiveOrEnd) {
      this.addChallengeMetric('waves', waveDelta);
    }
    if (inActiveOrEnd && snapshot.wave > s.maxWaveReached) {
      s.maxWaveReached = snapshot.wave;
      this.dirty = true;
    }
    if (inActiveOrEnd && snapshot.nightmare && snapshot.wave > s.nightmareMaxWave) {
      s.nightmareMaxWave = snapshot.wave;
      this.dirty = true;
    }
    if (inActiveOrEnd && snapshot.wave > (s.mapMaxWave[snapshot.mapId] || 0)) {
      s.mapMaxWave[snapshot.mapId] = snapshot.wave;
      this.dirty = true;
    }
    t.wave = snapshot.wave;

    const elapsedDelta = snapshot.elapsedSeconds - t.elapsedSeconds;
    if (elapsedDelta > 0 && elapsedDelta < 10) {
      s.totalPlaySeconds += elapsedDelta;
      s.totalMinutesSurvived += elapsedDelta / 60;
      this.dirty = true;
    }
    t.elapsedSeconds = snapshot.elapsedSeconds;

    const ptsDelta = me.points - t.points;
    if (ptsDelta > 0 && ptsDelta < 15000) {
      s.pointsEarnedTotal += ptsDelta;
      this.dirty = true;
    } else if (ptsDelta < 0 && ptsDelta > -15000) {
      s.pointsSpentTotal += Math.abs(ptsDelta);
      this.dirty = true;
    }
    t.points = me.points;

    // Weapons & defenses owned
    for (const wid of me.unlockedWeapons) {
      if (!s.weaponsOwnedEver.includes(wid)) {
        s.weaponsOwnedEver.push(wid);
        this.dirty = true;
      }
    }
    for (const did of me.unlockedDefenses) {
      if (!s.defensesUnlocked.includes(did)) {
        s.defensesUnlocked.push(did);
        this.dirty = true;
      }
    }

    // Upgrades delta & max levels
    let upgSum = 0;
    for (const [uid, lvl] of Object.entries(me.upgrades)) {
      const lv = Number(lvl) || 0;
      upgSum += lv;
      if (lv > (s.upgradeMaxLevelByType[uid] || 0)) {
        s.upgradeMaxLevelByType[uid] = lv;
        this.dirty = true;
      }
    }
    const upgDelta = upgSum - t.upgradesSum;
    if (upgDelta > 0) {
      s.upgradesBoughtTotal += upgDelta;
      this.addChallengeMetric('upgrades_bought', upgDelta);
      this.dirty = true;
    }
    t.upgradesSum = upgSum;

    // Phase transitions (extraction)
    if (snapshot.phase === 'extraction' && !t.extractionActivated) {
      t.extractionActivated = true;
      s.extractionsActivated++;
      this.dirty = true;
    }
    if (snapshot.phase === 'victory' && !t.extractionCompleted) {
      t.extractionCompleted = true;
      s.extractionsCompleted++;
      if (snapshot.nightmare) s.nightmareExtractions++;
      s.mapExtractions[snapshot.mapId] = (s.mapExtractions[snapshot.mapId] || 0) + 1;
      if (snapshot.players.length >= 2) s.coopExtractionsCompleted++;
      if (!t.downedThisMatch) s.noDownExtractions++;
      this.addChallengeMetric('extractions', 1);
      this.dirty = true;
    }
    t.phase = snapshot.phase;

    // 2. Discrete events for weapon/type/defense/box/dash/emp attribution
    for (const ev of snapshot.events) {
      if (ev.type === 'zombie_die' && ev.playerId === myId) {
        if (ev.zombieType) {
          s.zombieKillsByType[ev.zombieType] = (s.zombieKillsByType[ev.zombieType] || 0) + 1;
          if (ev.zombieType === 'runner') this.addChallengeMetric('runner_kills', 1);
          else if (ev.zombieType === 'brute') this.addChallengeMetric('brute_kills', 1);
          else if (ev.zombieType === 'spitter') this.addChallengeMetric('spitter_kills', 1);
        }
        if (ev.fromDefense) {
          s.defenseKills++;
        } else if (ev.weapon) {
          s.weaponKills[ev.weapon] = (s.weaponKills[ev.weapon] || 0) + 1;
        }
        this.dirty = true;
      } else if (ev.type === 'boss_die' && ev.playerId === myId) {
        if (ev.bossType) {
          s.bossKillsByType[ev.bossType] = (s.bossKillsByType[ev.bossType] || 0) + 1;
        }
        if (ev.fromDefense) {
          s.defenseKills++;
        } else if (ev.weapon) {
          s.weaponKills[ev.weapon] = (s.weaponKills[ev.weapon] || 0) + 1;
        }
        this.dirty = true;
      } else if (ev.type === 'defense_place' && ev.playerId === myId) {
        s.defensesPlacedTotal++;
        if (ev.defenseId) {
          s.defensesPlacedByType[ev.defenseId] = (s.defensesPlacedByType[ev.defenseId] || 0) + 1;
        }
        this.addChallengeMetric('defenses_placed', 1);
        this.dirty = true;
      } else if (ev.type === 'box_spin' && ev.playerId === myId) {
        s.mysteryBoxSpins++;
        this.addChallengeMetric('box_spins', 1);
        this.dirty = true;
      } else if (ev.type === 'box_win' && ev.playerId === myId) {
        if (ev.weapon && WEAPONS[ev.weapon]?.rarity === 'legendario') {
          s.legendaryBoxWins++;
        }
        this.dirty = true;
      } else if (ev.type === 'dash' && ev.playerId === myId) {
        s.dashesUsed++;
        this.addChallengeMetric('dashes', 1);
        this.dirty = true;
      } else if (ev.type === 'emp' && ev.playerId === myId) {
        s.empsUsed++;
        this.dirty = true;
      } else if (ev.type === 'reload' && ev.playerId === myId) {
        s.reloadsDone++;
        this.dirty = true;
      } else if (ev.type === 'shot' && ev.playerId === myId) {
        const wDef = ev.weapon ? WEAPONS[ev.weapon] : undefined;
        const pellets = wDef?.pellets || 1;
        s.shotsFired += pellets;
        t.matchShotsFired += pellets;
        if (wDef?.category) {
          s.shotsFiredByCategory[wDef.category] = (s.shotsFiredByCategory[wDef.category] || 0) + pellets;
        }
        this.dirty = true;
      } else if (ev.type === 'hit' && ev.playerId === myId && !ev.fromDefense && ev.firstHit) {
        s.shotsHit++;
        t.matchShotsHit++;
        const wDef = ev.weapon ? WEAPONS[ev.weapon] : undefined;
        if (wDef?.category) {
          s.shotsHitByCategory[wDef.category] = (s.shotsHitByCategory[wDef.category] || 0) + 1;
        }
        this.dirty = true;
      } else if (ev.type === 'pickup' && ev.playerId === myId) {
        if (ev.weapon) {
          s.weaponsBoughtTotal++;
          this.dirty = true;
        } else if (ev.label === '+45 SALUD' || ev.label === 'CURACIÓN TOTAL') {
          s.medkitsUsed++;
          this.dirty = true;
        } else if (ev.label === '+MUNICIÓN' || ev.label === 'MUNICIÓN LLENA') {
          s.ammoUsed++;
          this.dirty = true;
        }
      } else if ((ev.type === 'wave_clear' || ev.type === 'extraction_open') && snapshot.hordeEvent) {
        s.hordeEventsCleared++;
        this.dirty = true;
      }
    }

    const importantPhase = snapshot.phase === 'victory' || snapshot.phase === 'game_over';
    if (importantPhase && !t.historyRecorded) {
      t.historyRecorded = true;
      const matchAcc =
        t.matchShotsFired > 0
          ? Math.min(100, Math.round((t.matchShotsHit / t.matchShotsFired) * 1000) / 10)
          : 0;
      const entry = {
        id: `${Date.now()}_${snapshot.code}_${Math.floor(Math.random() * 1000)}`,
        endedAt: Date.now(),
        result: snapshot.phase as 'victory' | 'game_over',
        mapId: snapshot.mapId,
        mode: snapshot.mode,
        nightmare: Boolean(snapshot.nightmare),
        wave: snapshot.wave,
        kills: me.kills,
        bossKills: me.bossKills,
        revives: me.revives,
        score: me.score,
        durationSeconds: Math.max(0, Math.round(snapshot.elapsedSeconds)),
        playersCount: snapshot.players.length,
        accuracyPct: matchAcc,
      };
      s.matchHistory = [entry, ...s.matchHistory].slice(0, 120);
      this.dirty = true;
    }
    this.evaluateUnlocks(importantPhase);
    this.persist(importantPhase);
  }

  claimAchievement(
    id: string,
    inMatch: boolean
  ): { ok: boolean; rewardPoints: number; rewardXp: number; label: string; leveledUp?: LevelUpEvent } | null {
    const ach = ACHIEVEMENTS_BY_ID[id];
    if (!ach) return null;
    if (!this.unlockedSet.has(id) || this.claimedAchievementSet.has(id)) return null;
    this.claimedAchievementSet.add(id);
    const leveledUp = this.addXpWithLevelCheck(ach.rewardXp);
    if (!inMatch) {
      this.data.pendingBonusPoints += ach.rewardPoints;
    }
    this.dirty = true;
    this.persist(true);
    this.onChange?.();
    return {
      ok: true,
      rewardPoints: ach.rewardPoints,
      rewardXp: ach.rewardXp,
      label: `+${ach.rewardPoints} PTS`,
      leveledUp,
    };
  }

  claimAllAchievements(
    inMatch: boolean
  ): { count: number; totalPoints: number; totalXp: number; leveledUp?: LevelUpEvent } {
    let count = 0;
    let totalPoints = 0;
    let totalXp = 0;
    for (const id of this.unlockedSet) {
      if (this.claimedAchievementSet.has(id)) continue;
      const ach = ACHIEVEMENTS_BY_ID[id];
      if (!ach) continue;
      this.claimedAchievementSet.add(id);
      totalPoints += ach.rewardPoints;
      totalXp += ach.rewardXp;
      count++;
    }
    let leveledUp: LevelUpEvent | undefined;
    if (count > 0) {
      leveledUp = this.addXpWithLevelCheck(totalXp);
      if (!inMatch) {
        this.data.pendingBonusPoints += totalPoints;
      }
      this.dirty = true;
      this.persist(true);
      this.onChange?.();
    }
    return { count, totalPoints, totalXp, leveledUp };
  }

  claimChallenge(
    id: string,
    inMatch: boolean
  ): { ok: boolean; rewardPoints: number; rewardXp: number; label: string; leveledUp?: LevelUpEvent } | null {
    this.ensurePeriodRollover();
    const list = [
      ...getDailyChallenges(this.data.dailyKey),
      getWeeklyChallenge(this.data.weeklyKey),
    ];
    const ch = list.find((c) => c.id === id);
    if (!ch) return null;
    if (this.claimedChallengeSet.has(id)) return null;
    if (this.getChallengeProgress(ch) < ch.target) return null;
    this.claimedChallengeSet.add(id);
    const leveledUp = this.addXpWithLevelCheck(ch.rewardXp);
    if (!inMatch) {
      this.data.pendingBonusPoints += ch.rewardPoints;
    }
    this.dirty = true;
    this.persist(true);
    this.onChange?.();
    return {
      ok: true,
      rewardPoints: ch.rewardPoints,
      rewardXp: ch.rewardXp,
      label: `DESAFÍO +${ch.rewardPoints}`,
      leveledUp,
    };
  }

  getPendingBonusPoints(): number {
    return this.data.pendingBonusPoints;
  }

  consumePendingBonusPoints(): number {
    const val = this.data.pendingBonusPoints;
    if (val <= 0) return 0;
    this.data.pendingBonusPoints = 0;
    this.dirty = true;
    this.persist(true);
    this.onChange?.();
    return val;
  }

  getView(): ProgressionView {
    this.ensurePeriodRollover();
    const dailyChallenges: ChallengeView[] = getDailyChallenges(this.data.dailyKey).map((def) => {
      const progress = this.getChallengeProgress(def);
      return {
        def,
        progress,
        completed: progress >= def.target,
        claimed: this.claimedChallengeSet.has(def.id),
      };
    });
    const wDef = getWeeklyChallenge(this.data.weeklyKey);
    const wProg = this.getChallengeProgress(wDef);
    const weeklyChallenge: ChallengeView = {
      def: wDef,
      progress: wProg,
      completed: wProg >= wDef.target,
      claimed: this.claimedChallengeSet.has(wDef.id),
    };

    let unclaimedAchievementsCount = 0;
    for (const id of this.unlockedSet) {
      if (!this.claimedAchievementSet.has(id)) unclaimedAchievementsCount++;
    }
    const unclaimedChallengesCount = [...dailyChallenges, weeklyChallenge].filter(
      (c) => c.completed && !c.claimed
    ).length;

    return {
      stats: this.data.stats,
      xp: this.data.xp,
      levelInfo: getLevelFromXp(this.data.xp),
      pendingBonusPoints: this.data.pendingBonusPoints,
      unlockedSet: this.unlockedSet,
      claimedAchievementSet: this.claimedAchievementSet,
      dailyChallenges,
      weeklyChallenge,
      unclaimedAchievementsCount,
      unclaimedChallengesCount,
      unclaimedTotalCount: unclaimedAchievementsCount + unclaimedChallengesCount,
    };
  }
}

export const progressionEngine = new ProgressionEngine();
