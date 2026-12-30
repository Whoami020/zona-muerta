import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  Copy,
  Check,
  Volume2,
  VolumeX,
  Users,
  Crosshair,
  Tv,
  LogOut,
  Send,
  Play,
  RotateCcw,
  Plus,
  RefreshCw,
  ShoppingCart,
  Shield,
  Flame,
  Wrench,
  X,
  Skull,
  Plane,
  Package,
  Trophy,
  User,
  Shirt,
  Crown,
  Zap,
  FlaskConical,
  AlertTriangle,
  BookOpen,
  Film,
  HelpCircle,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  AMMO_SHOP_COST,
  DEFENSE_LIST,
  DEFENSES,
  EMP_SHOP_COST,
  MEDKIT_SHOP_COST,
  MYSTERY_BOX_COST,
  UPGRADE_LIST,
  WAVES_PER_MAP,
  WEAPON_CATEGORY_LABELS,
  WEAPON_LIST,
  WEAPONS,
  getUpgradeCost,
  type DefenseKind,
  type WeaponCategory,
} from '../shared/catalog.ts';
import {
  ELITE_MUTATIONS,
  HORDE_MUTATION_INTERVAL,
  MAPS,
  MAP_ORDER,
  type ClientMessage,
  type GameMode,
  type GameSnapshot,
  type MapId,
  type RoomSummary,
  type ServerMessage,
  type WeaponId,
} from '../shared/types.ts';
import { RetroGameClient } from './game/clientGame.ts';
import {
  IS_STANDALONE,
  LocalGameTransport,
  localLeaderboardSubmit,
} from './game/localTransport.ts';
import { retroAudio } from './game/audio.ts';
import backdropImg from './assets/images/zona_muerta_backdrop_1798493445717.jpg';
import { progressionEngine, type UnlockToastItem } from './game/progression.ts';
import { AchievementsModal, type AchievementsModalTab } from './components/AchievementsModal.tsx';
import { AdvancedStatsModal } from './components/AdvancedStatsModal.tsx';
import { CustomizeModal } from './components/CustomizeModal.tsx';
import { LeaderboardModal } from './components/LeaderboardModal.tsx';
import { CampaignModal } from './components/CampaignModal.tsx';
import { CinematicPlayer } from './components/CinematicPlayer.tsx';
import { AchievementToast } from './components/AchievementToast.tsx';
import { CelebrationEffects, type CelebrationEffectsHandle } from './components/CelebrationEffects.tsx';
import {
  ActionHintToast,
  TUTORIAL_STEPS,
  TutorialOverlay,
  type ContextualHint,
} from './components/GameTutorial.tsx';
import { MobileControls } from './components/MobileControls.tsx';
import {
  CAMPAIGN_CHAPTERS,
  CAMPAIGN_CHAPTERS_BY_ID,
  CINEMATICS_BY_ID,
  completeCampaignChapter,
  loadCampaignProgress,
  saveCampaignProgress,
  unlockCinematic,
  type CampaignProgress,
  type CinematicDef,
} from '../shared/campaign.ts';
import {
  DEFAULT_APPEARANCE,
  sanitizeAppearance,
  type PlayerAppearance,
} from '../shared/cosmetics.ts';
import {
  CHALLENGE_MODS,
  CHALLENGE_MOD_LIST,
  CLASSES,
  CLASS_LIST,
  PERKS,
  PERK_LIST,
  STREAK_MODS,
  STREAK_MOD_THRESHOLD,
  type ChallengeModId,
  type PerkId,
  type PlayerClassId,
} from '../shared/features.ts';

type ScreenMode = 'TITLE' | 'LOBBY' | 'GAME';
type ShopTab = 'weapons' | 'upgrades' | 'perks' | 'defenses' | 'supplies';

const TUTORIAL_STORAGE_KEY = 'zm_tutorial_done_v1';

const BACKDROP_URL = backdropImg;

const RARITY_COLOR: Record<string, string> = {
  comun: 'text-slate-300',
  raro: 'text-sky-300',
  epico: 'text-purple-300',
  legendario: 'text-amber-300',
};

const SPECIAL_LABEL: Record<string, string> = {
  explosive: 'Explosiva',
  frost: 'Congela',
  burn: 'Incendiaria',
  chain: 'Arco eléctr.',
  acid: 'Tóxica',
};

function loadLocalString(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function loadHighScore(): number {
  try {
    return Number(localStorage.getItem('zm_high_score') || '0') || 0;
  } catch {
    return 0;
  }
}

interface HordeStats {
  maxWave: number;
  highScore: number;
  totalKills: number;
}

function loadHordeStats(): HordeStats {
  try {
    const raw = localStorage.getItem('zm_horde_stats_v1');
    if (!raw) return { maxWave: 0, highScore: 0, totalKills: 0 };
    const parsed = JSON.parse(raw) as Partial<HordeStats>;
    return {
      maxWave: Math.max(0, Number(parsed.maxWave) || 0),
      highScore: Math.max(0, Number(parsed.highScore) || 0),
      totalKills: Math.max(0, Number(parsed.totalKills) || 0),
    };
  } catch {
    return { maxWave: 0, highScore: 0, totalKills: 0 };
  }
}

function loadAppearance(): PlayerAppearance {
  try {
    const raw = localStorage.getItem('zm_appearance_v1');
    if (!raw) return { ...DEFAULT_APPEARANCE };
    return sanitizeAppearance(JSON.parse(raw) as Partial<PlayerAppearance>);
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

function loadPlayerClass(): PlayerClassId {
  try {
    const raw = localStorage.getItem('zm_class_v1') || 'asalto';
    return raw in CLASSES ? (raw as PlayerClassId) : 'asalto';
  } catch {
    return 'asalto';
  }
}

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [playerName, setPlayerName] = useState(() => loadLocalString('zm_callsign', 'Cazador'));
  const [selectedMap, setSelectedMap] = useState<MapId>('plaza');
  const [selectedMode, setSelectedMode] = useState<GameMode>('survival');
  const [selectedNightmare, setSelectedNightmare] = useState(false);
  const [selectedClass, setSelectedClass] = useState<PlayerClassId>(loadPlayerClass);
  const [selectedChallengeMod, setSelectedChallengeMod] = useState<ChallengeModId>('none');
  const [selectedFriendlyFire, setSelectedFriendlyFire] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [connected, setConnected] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [muted, setMuted] = useState(() => retroAudio.isMuted());
  const [crtOn, setCrtOn] = useState(() => loadLocalString('zm_crt', '1') === '1');
  const [highScore, setHighScore] = useState(loadHighScore);
  const [hordeStats, setHordeStats] = useState<HordeStats>(loadHordeStats);

  const [playerId, setPlayerId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [chatText, setChatText] = useState('');
  const [chatOpen, setChatOpen] = useState(false);

  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopTab>('weapons');
  const [weaponCat, setWeaponCat] = useState<WeaponCategory | 'all'>('all');
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [achievementsTab, setAchievementsTab] = useState<AchievementsModalTab>('challenges');
  const [advancedStatsOpen, setAdvancedStatsOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardSection, setLeaderboardSection] = useState<'global' | 'horde'>('global');
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [campaignProg, setCampaignProg] = useState<CampaignProgress>(loadCampaignProgress);
  const [activeCinematic, setActiveCinematic] = useState<CinematicDef | null>(null);
  const [appearance, setAppearance] = useState<PlayerAppearance>(loadAppearance);
  const [progView, setProgView] = useState(() => progressionEngine.getView());
  const [toastQueue, setToastQueue] = useState<UnlockToastItem[]>([]);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [activeHint, setActiveHint] = useState<ContextualHint | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const localTransportRef = useRef<LocalGameTransport | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameClientRef = useRef<RetroGameClient | null>(null);
  const fxRef = useRef<CelebrationEffectsHandle | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const fpsRef = useRef<HTMLSpanElement | null>(null);
  const pendingAutoJoinRef = useRef<string | null>(null);
  const pendingSentBonusRef = useRef<number>(0);
  const playerNameRef = useRef(playerName);
  const appearanceRef = useRef(appearance);
  const playerClassRef = useRef(selectedClass);
  const snapshotRef = useRef<GameSnapshot | null>(null);
  const playerIdRef = useRef<string | null>(null);
  const lastSubmittedPhaseRef = useRef<string>('');
  const activeCinematicRef = useRef<CinematicDef | null>(null);
  const cinematicAfterActionRef = useRef<(() => void) | null>(null);
  const cinematicUnpauseRef = useRef(false);
  const bossCinShownRef = useRef(false);
  const outroCinShownRef = useRef(false);
  const localDownedRef = useRef(0);
  const tutorialOpenRef = useRef(false);
  const tutorialStepRef = useRef(0);
  const activeHintRef = useRef<ContextualHint | null>(null);
  const lastActionAtRef = useRef<Record<string, number>>({});
  const hintCooldownRef = useRef<Record<string, number>>({});
  const hintHideTimerRef = useRef<number | null>(null);
  playerNameRef.current = playerName;
  appearanceRef.current = appearance;
  playerClassRef.current = selectedClass;
  snapshotRef.current = snapshot;
  playerIdRef.current = playerId;
  activeCinematicRef.current = activeCinematic;
  tutorialOpenRef.current = tutorialOpen;
  tutorialStepRef.current = tutorialStep;
  activeHintRef.current = activeHint;

  const sendMsg = useCallback((msg: ClientMessage) => {
    if (IS_STANDALONE) {
      localTransportRef.current?.send(msg);
      return;
    }
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) {
      const cleaned = code.trim().toUpperCase().slice(0, 4);
      setJoinCode(cleaned);
      pendingAutoJoinRef.current = cleaned;
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('zm_callsign', playerName);
    } catch {
      // ignore
    }
  }, [playerName]);

  useEffect(() => {
    try {
      localStorage.setItem('zm_crt', crtOn ? '1' : '0');
    } catch {
      // ignore
    }
  }, [crtOn]);

  // Subscribe to local progression updates & unlock toasts
  useEffect(() => {
    const timers: number[] = [];
    progressionEngine.setListeners(
      (items) => {
        const rarityRank: Record<string, number> = { bronce: 0, plata: 1, oro: 2, platino: 3 };
        const topRarity = items.reduce(
          (best, it) => (rarityRank[it.rarity] > rarityRank[best] ? it.rarity : best),
          items[0]?.rarity || 'oro'
        );
        retroAudio.playAchievementUnlock(topRarity);
        items.forEach((item, idx) => {
          fxRef.current?.achievementUnlock(item.rarity, idx);
        });
        setToastQueue((prev) => [...prev, ...items]);
        for (const item of items) {
          const tid = window.setTimeout(() => {
            setToastQueue((prev) => prev.filter((x) => !(x.kind === item.kind && x.id === item.id)));
          }, 3800);
          timers.push(tid);
        }
      },
      () => {
        setProgView(progressionEngine.getView());
      },
      (lvEv) => {
        const tid = window.setTimeout(() => {
          retroAudio.playLevelUp(lvEv.newLevel);
          fxRef.current?.levelUp(lvEv);
        }, 120);
        timers.push(tid);
      }
    );
    const onUnload = () => progressionEngine.flush();
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('zm_class_v1', selectedClass);
    } catch {
      // ignore
    }
  }, [selectedClass]);

  // Sync UI blocking to canvas client
  useEffect(() => {
    gameClientRef.current?.setInputBlocked(
      shopOpen ||
        chatOpen ||
        achievementsOpen ||
        advancedStatsOpen ||
        customizeOpen ||
        leaderboardOpen ||
        campaignOpen ||
        Boolean(activeCinematic)
    );
  }, [
    shopOpen,
    chatOpen,
    achievementsOpen,
    advancedStatsOpen,
    customizeOpen,
    leaderboardOpen,
    campaignOpen,
    activeCinematic,
  ]);

  // Helper to open & manage pixel-art cinematics
  const playCinematic = useCallback(
    (id: string, onDone?: () => void, pauseGame = false) => {
      const cin = CINEMATICS_BY_ID[id];
      if (!cin) {
        onDone?.();
        return;
      }
      setCampaignProg((prev) => {
        let next = unlockCinematic(prev, id);
        if (id === 'prologue' && !next.prologueSeen) {
          next = { ...next, prologueSeen: true };
          saveCampaignProgress(next);
        }
        return next;
      });
      cinematicAfterActionRef.current = onDone || null;
      if (pauseGame && snapshotRef.current?.mode === 'campaign' && snapshotRef.current.players.length <= 1) {
        cinematicUnpauseRef.current = true;
        sendMsg({ type: 'set_paused', paused: true });
      } else {
        cinematicUnpauseRef.current = false;
      }
      retroAudio.startMusic(cin.kind === 'boss' ? 'boss' : 'explore');
      setActiveCinematic(cin);
    },
    [sendMsg]
  );

  const finishActiveCinematic = useCallback(() => {
    const after = cinematicAfterActionRef.current;
    cinematicAfterActionRef.current = null;
    const shouldUnpause = cinematicUnpauseRef.current;
    cinematicUnpauseRef.current = false;
    setActiveCinematic(null);
    if (shouldUnpause) {
      sendMsg({ type: 'set_paused', paused: false });
    }
    if (after) {
      after();
    } else if (!snapshotRef.current || snapshotRef.current.phase === 'lobby' || snapshotRef.current.phase === 'victory' || snapshotRef.current.phase === 'game_over') {
      retroAudio.stopMusic();
    }
  }, [sendMsg]);

  const playCinematicRef = useRef(playCinematic);
  playCinematicRef.current = playCinematic;

  // Transport connect: in-browser engine for standalone/itch.io, or WebSocket for online co-op
  useEffect(() => {
    let disposed = false;
    let reconnectTimer: number | null = null;

    const handleServerMessage = (msg: ServerMessage) => {
      if (disposed) return;

        if (msg.type === 'welcome') {
          setPlayerId(msg.playerId);
          setRooms(msg.rooms);
          gameClientRef.current?.setLocalPlayerId(msg.playerId);
        } else if (msg.type === 'rooms_list') {
          setRooms(msg.rooms);
        } else if (msg.type === 'joined_room') {
          setErrorMsg(null);
          setPlayerId(msg.playerId);
          playerIdRef.current = msg.playerId;
          setSnapshot(msg.snapshot);
          setShopOpen(false);
          bossCinShownRef.current = false;
          outroCinShownRef.current = false;
          localDownedRef.current = 0;
          if (pendingSentBonusRef.current > 0) {
            pendingSentBonusRef.current = 0;
            progressionEngine.consumePendingBonusPoints();
          }
          progressionEngine.processSnapshot(msg.snapshot, msg.playerId);
          gameClientRef.current?.setLocalPlayerId(msg.playerId);
          gameClientRef.current?.applySnapshot(msg.snapshot);
          setScreen(msg.snapshot.phase === 'lobby' ? 'LOBBY' : 'GAME');
          window.history.replaceState({}, '', `${window.location.pathname}?room=${msg.code}`);
        } else if (msg.type === 'left_room') {
          setSnapshot(null);
          setShopOpen(false);
          bossCinShownRef.current = false;
          outroCinShownRef.current = false;
          localDownedRef.current = 0;
          setScreen('TITLE');
          retroAudio.stopMusic();
          window.history.replaceState({}, '', window.location.pathname);
        } else if (msg.type === 'snapshot') {
          setSnapshot(msg.snapshot);
          if (playerIdRef.current) {
            progressionEngine.processSnapshot(msg.snapshot, playerIdRef.current);
          }
          gameClientRef.current?.applySnapshot(msg.snapshot);
          if (msg.snapshot.phase === 'lobby') {
            setScreen('LOBBY');
            setShopOpen(false);
            bossCinShownRef.current = false;
            outroCinShownRef.current = false;
            localDownedRef.current = 0;
            if (!activeCinematicRef.current) retroAudio.stopMusic();
          } else {
            setScreen('GAME');
            if (msg.snapshot.phase === 'playing' || msg.snapshot.phase === 'extraction') {
              lastSubmittedPhaseRef.current = '';
              if (outroCinShownRef.current && msg.snapshot.wave === 1) {
                outroCinShownRef.current = false;
                bossCinShownRef.current = false;
                localDownedRef.current = 0;
              }
              const lpSnap = msg.snapshot.players.find((p) => p.id === playerIdRef.current);
              if (lpSnap?.downed) localDownedRef.current = 1;
              if (!activeCinematicRef.current) {
                retroAudio.startMusic();
              }
              if (
                msg.snapshot.mode === 'campaign' &&
                msg.snapshot.chapterId &&
                msg.snapshot.phase === 'playing'
              ) {
                const ch = CAMPAIGN_CHAPTERS_BY_ID[msg.snapshot.chapterId];
                if (
                  ch &&
                  msg.snapshot.wave >= ch.bossWave &&
                  !bossCinShownRef.current &&
                  !activeCinematicRef.current &&
                  msg.snapshot.events.some((ev) => ev.type === 'boss_spawn')
                ) {
                  bossCinShownRef.current = true;
                  playCinematicRef.current(
                    ch.bossCinematicId,
                    undefined,
                    msg.snapshot.players.length <= 1
                  );
                }
              }
            } else if (msg.snapshot.phase === 'game_over' || msg.snapshot.phase === 'victory') {
              setShopOpen(false);
              if (
                msg.snapshot.phase === 'victory' &&
                msg.snapshot.mode === 'campaign' &&
                msg.snapshot.chapterId &&
                !outroCinShownRef.current
              ) {
                const ch = CAMPAIGN_CHAPTERS_BY_ID[msg.snapshot.chapterId];
                if (ch) {
                  outroCinShownRef.current = true;
                  setCampaignProg((prev) =>
                    completeCampaignChapter(
                      prev,
                      ch.id,
                      msg.snapshot.teamScore,
                      msg.snapshot.nightmare,
                      localDownedRef.current
                    )
                  );
                  const chainFinale =
                    ch.id === CAMPAIGN_CHAPTERS.length
                      ? () => playCinematicRef.current('finale')
                      : undefined;
                  playCinematicRef.current(ch.outroCinematicId, chainFinale, false);
                }
              } else if (!activeCinematicRef.current) {
                retroAudio.stopMusic();
              }
              const nextHigh = Math.max(loadHighScore(), msg.snapshot.teamScore);
              setHighScore((prev) => {
                if (msg.snapshot.teamScore > prev) {
                  try {
                    localStorage.setItem('zm_high_score', String(msg.snapshot.teamScore));
                  } catch {
                    // ignore
                  }
                  return msg.snapshot.teamScore;
                }
                return prev;
              });
              const endKey = `${msg.snapshot.code}:${msg.snapshot.phase}:${msg.snapshot.wave}:${msg.snapshot.totalKills}`;
              if (lastSubmittedPhaseRef.current !== endKey) {
                lastSubmittedPhaseRef.current = endKey;
                let latestHorde = loadHordeStats();
                if (msg.snapshot.mode === 'horde') {
                  const me = msg.snapshot.players.find((p) => p.id === playerIdRef.current);
                  const runKills = me ? me.kills : msg.snapshot.totalKills;
                  latestHorde = {
                    maxWave: Math.max(latestHorde.maxWave, msg.snapshot.wave),
                    highScore: Math.max(latestHorde.highScore, msg.snapshot.teamScore),
                    totalKills: latestHorde.totalKills + Math.max(0, runKills),
                  };
                  try {
                    localStorage.setItem('zm_horde_stats_v1', JSON.stringify(latestHorde));
                  } catch {
                    // ignore
                  }
                  setHordeStats(latestHorde);
                }
                const pv = progressionEngine.getView();
                const app = sanitizeAppearance(appearanceRef.current);
                const cleanName = (playerNameRef.current || 'Cazador').trim() || 'Cazador';
                const lbPayload = {
                  id: cleanName.toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
                  name: cleanName,
                  playerClass: playerClassRef.current,
                  maxWave: Math.max(pv.stats.maxWaveReached, msg.snapshot.wave),
                  nightmareKills: pv.stats.nightmareKills,
                  cleanExtractions: pv.stats.noDownExtractions,
                  totalKills: pv.stats.totalKills,
                  highScore: nextHigh,
                  hordeMaxWave: latestHorde.maxWave,
                  hordeHighScore: latestHorde.highScore,
                  hordeKills: latestHorde.totalKills,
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
                };
                if (IS_STANDALONE) {
                  localLeaderboardSubmit(lbPayload);
                } else {
                  fetch('/api/leaderboard', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(lbPayload),
                  }).catch(() => {});
                }
              }
            }
          }
        } else if (msg.type === 'error') {
          setErrorMsg(msg.message);
        }
      };

    if (IS_STANDALONE) {
      const local = new LocalGameTransport(handleServerMessage);
      localTransportRef.current = local;
      setConnected(true);
      setErrorMsg(null);
      return () => {
        disposed = true;
        local.destroy();
        localTransportRef.current = null;
        retroAudio.stopMusic();
      };
    }

    const connect = () => {
      if (disposed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) return;
        setConnected(true);
        setErrorMsg(null);
        if (pendingAutoJoinRef.current) {
          const code = pendingAutoJoinRef.current;
          pendingAutoJoinRef.current = null;
          ws.send(
            JSON.stringify({
              type: 'join_room',
              code,
              name: playerNameRef.current || 'Cazador',
              appearance: appearanceRef.current,
              playerClass: playerClassRef.current,
            } satisfies ClientMessage)
          );
        }
      };

      ws.onmessage = (event) => {
        let msg: ServerMessage;
        try {
          msg = JSON.parse(event.data) as ServerMessage;
        } catch {
          return;
        }
        handleServerMessage(msg);
      };

      ws.onclose = () => {
        if (disposed) return;
        setConnected(false);
        reconnectTimer = window.setTimeout(connect, 1800);
      };
      ws.onerror = () => ws.close();
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer !== null) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      retroAudio.stopMusic();
    };
  }, []);

  const clearHintTimer = useCallback(() => {
    if (hintHideTimerRef.current !== null) {
      window.clearTimeout(hintHideTimerRef.current);
      hintHideTimerRef.current = null;
    }
  }, []);

  const dismissHint = useCallback(() => {
    clearHintTimer();
    setActiveHint(null);
  }, [clearHintTimer]);

  const completeTutorial = useCallback(() => {
    setTutorialOpen(false);
    setTutorialStep(0);
    try {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    const now = Date.now();
    lastActionAtRef.current = {
      turret: now,
      mine: now,
      fence: now,
      ability: now,
      dash: now,
      shop: now,
    };
  }, []);

  const openTutorial = useCallback(() => {
    dismissHint();
    setTutorialStep(0);
    setTutorialOpen(true);
  }, [dismissHint]);

  const advanceTutorial = useCallback(() => {
    setTutorialStep((prev) => {
      if (prev >= TUTORIAL_STEPS.length - 1) {
        completeTutorial();
        return 0;
      }
      retroAudio.playPickup();
      return prev + 1;
    });
  }, [completeTutorial]);

  const markPlayerAction = useCallback(
    (action: string) => {
      const now = Date.now();
      lastActionAtRef.current[action] = now;
      if (activeHintRef.current?.id === action) {
        dismissHint();
      }
      if (tutorialOpenRef.current) {
        const curStep = TUTORIAL_STEPS[tutorialStepRef.current];
        if (curStep && curStep.triggers.includes(action)) {
          if (tutorialStepRef.current >= TUTORIAL_STEPS.length - 1) {
            retroAudio.playPickup();
            completeTutorial();
          } else {
            retroAudio.playPickup();
            setTutorialStep((s) => Math.min(TUTORIAL_STEPS.length - 1, s + 1));
          }
        }
      }
    },
    [completeTutorial, dismissHint]
  );

  const handleHintTrigger = useCallback(
    (id: ContextualHint['id']) => {
      const snap = snapshotRef.current;
      const lp = snap?.players.find((p) => p.id === playerIdRef.current);
      if (id === 'shop') {
        setAchievementsOpen(false);
        setCustomizeOpen(false);
        setLeaderboardOpen(false);
        setCampaignOpen(false);
        setShopOpen(true);
        markPlayerAction('shop');
        return;
      }
      if (!lp) {
        dismissHint();
        return;
      }
      if (id === 'ability') {
        sendMsg({ type: 'use_ability' });
        markPlayerAction('ability');
      } else if (id === 'dash') {
        sendMsg({ type: 'dash' });
        markPlayerAction('dash');
      } else if (id === 'turret') {
        sendMsg({ type: 'place_defense', defenseId: lp.selectedTurret });
        markPlayerAction('turret');
      } else if (id === 'mine') {
        sendMsg({ type: 'place_defense', defenseId: lp.selectedMine });
        markPlayerAction('mine');
      } else if (id === 'fence') {
        sendMsg({ type: 'place_defense', defenseId: lp.selectedFence });
        markPlayerAction('fence');
      }
    },
    [dismissHint, markPlayerAction, sendMsg]
  );

  // Contextual inactivity hints when player forgets turrets, mines, fences, ability, dash or shop
  useEffect(() => {
    if (screen !== 'GAME') {
      dismissHint();
      return;
    }
    const nowInit = Date.now();
    lastActionAtRef.current = {
      turret: nowInit,
      mine: nowInit,
      fence: nowInit,
      ability: nowInit,
      dash: nowInit,
      shop: nowInit,
    };
    const timer = window.setInterval(() => {
      const snap = snapshotRef.current;
      if (!snap) return;
      if (
        snap.phase !== 'playing' &&
        snap.phase !== 'wave_intermission' &&
        snap.phase !== 'extraction'
      ) {
        return;
      }
      if (
        tutorialOpenRef.current ||
        activeHintRef.current ||
        shopOpen ||
        chatOpen ||
        achievementsOpen ||
        advancedStatsOpen ||
        customizeOpen ||
        leaderboardOpen ||
        campaignOpen ||
        Boolean(activeCinematicRef.current)
      ) {
        return;
      }
      const lp = snap.players.find((p) => p.id === playerIdRef.current);
      if (!lp || !lp.alive || lp.downed) return;

      const now = Date.now();
      const last = lastActionAtRef.current;
      const cool = hintCooldownRef.current;
      const canShow = (id: ContextualHint['id']) => now - (cool[id] || 0) >= 45000;

      let candidate: ContextualHint | null = null;
      const turretCost = DEFENSES[lp.selectedTurret]?.cost ?? 9999;
      const mineCost = DEFENSES[lp.selectedMine]?.cost ?? 9999;
      const fenceCost = DEFENSES[lp.selectedFence]?.cost ?? 9999;

      if (
        lp.points >= turretCost &&
        now - (last.turret || 0) >= 25000 &&
        canShow('turret')
      ) {
        candidate = {
          id: 'turret',
          actionLabel: 'TORRETA',
          text: '¿Tienes puntos? Toca',
          color: '#38bdf8',
        };
      } else if (
        lp.points >= mineCost &&
        now - (last.mine || 0) >= 35000 &&
        canShow('mine')
      ) {
        candidate = {
          id: 'mine',
          actionLabel: 'MINA',
          text: 'Pon una explosión, toca',
          color: '#f97316',
        };
      } else if (
        lp.abilityCooldown <= 0.05 &&
        snap.phase === 'playing' &&
        now - (last.ability || 0) >= 22000 &&
        canShow('ability')
      ) {
        candidate = {
          id: 'ability',
          actionLabel: 'PODER',
          text: '¡Especial listo! Toca',
          color: CLASSES[lp.playerClass]?.color || '#a3e635',
        };
      } else if (
        snap.phase === 'playing' &&
        now - (last.dash || 0) >= 30000 &&
        canShow('dash')
      ) {
        candidate = {
          id: 'dash',
          actionLabel: 'DASH',
          text: 'Esquiva rápido tocando',
          color: '#38bdf8',
        };
      } else if (
        lp.points >= fenceCost &&
        now - (last.fence || 0) >= 50000 &&
        canShow('fence')
      ) {
        candidate = {
          id: 'fence',
          actionLabel: 'VALLA',
          text: 'Protégete tocando',
          color: '#fbbf24',
        };
      } else if (
        lp.points >= 300 &&
        ((snap.phase === 'wave_intermission' && now - (last.shop || 0) >= 8000) ||
          now - (last.shop || 0) >= 45000) &&
        canShow('shop')
      ) {
        candidate = {
          id: 'shop',
          actionLabel: 'TIENDA',
          text: 'Mejora tus armas en',
          color: '#38bdf8',
        };
      }

      if (candidate) {
        hintCooldownRef.current[candidate.id] = now;
        setActiveHint(candidate);
        clearHintTimer();
        hintHideTimerRef.current = window.setTimeout(() => {
          setActiveHint(null);
          hintHideTimerRef.current = null;
        }, 6500);
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
      clearHintTimer();
    };
  }, [
    screen,
    shopOpen,
    chatOpen,
    achievementsOpen,
    advancedStatsOpen,
    customizeOpen,
    leaderboardOpen,
    campaignOpen,
    clearHintTimer,
    dismissHint,
  ]);

  // Mount canvas client
  useEffect(() => {
    if (screen !== 'GAME' || !canvasRef.current) return;

    const client = new RetroGameClient(canvasRef.current, {
      onInput: (input) => sendMsg({ type: 'input', input }),
      onReload: () => sendMsg({ type: 'reload' }),
      onDash: () => sendMsg({ type: 'dash' }),
      onSwitchSlot: (slot) => sendMsg({ type: 'switch_slot', slot }),
      onUseMysteryBox: () => sendMsg({ type: 'use_mystery_box' }),
      onUseAbility: () => sendMsg({ type: 'use_ability' }),
      onPlaceDefenseKind: (kind: DefenseKind) => {
        const snap = snapshotRef.current;
        const lp = snap?.players.find((p) => p.id === playerIdRef.current);
        if (!lp) return;
        const defId =
          kind === 'fence' ? lp.selectedFence : kind === 'mine' ? lp.selectedMine : lp.selectedTurret;
        sendMsg({ type: 'place_defense', defenseId: defId });
      },
      onFpsUpdate: (fps) => {
        const el = fpsRef.current;
        if (!el) return;
        el.textContent = `${fps} FPS`;
        el.style.color = fps >= 50 ? '#a3e635' : fps >= 30 ? '#fcd34d' : '#fb7185';
      },
      onPlayerAction: markPlayerAction,
    });
    gameClientRef.current = client;
    client.setLocalPlayerId(playerId);
    client.setTouchMode(true);
    if (snapshotRef.current) client.applySnapshot(snapshotRef.current);
    client.start();

    return () => {
      client.destroy();
      gameClientRef.current = null;
    };
  }, [screen, sendMsg, playerId, markPlayerAction]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // ignore if unsupported
    }
  }, []);

  // Global hotkeys (B for Shop, J for Achievements, Enter for Chat, Esc close, M mute)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeCinematicRef.current) {
        return;
      }
      if (e.target instanceof HTMLInputElement) {
        if (e.code === 'Escape' && chatOpen) {
          setChatOpen(false);
        }
        return;
      }
      if (e.code === 'Escape' && campaignOpen) {
        setCampaignOpen(false);
        return;
      }
      if (e.code === 'KeyJ') {
        e.preventDefault();
        setAchievementsOpen((v) => {
          const next = !v;
          if (next) {
            setShopOpen(false);
            setCustomizeOpen(false);
            setLeaderboardOpen(false);
            setCampaignOpen(false);
          } else {
            setAdvancedStatsOpen(false);
          }
          return next;
        });
        return;
      }
      if (e.code === 'KeyC') {
        e.preventDefault();
        setCustomizeOpen((v) => {
          const next = !v;
          if (next) {
            setShopOpen(false);
            setAchievementsOpen(false);
            setAdvancedStatsOpen(false);
            setLeaderboardOpen(false);
            setCampaignOpen(false);
          }
          return next;
        });
        return;
      }
      if (e.code === 'Escape' && leaderboardOpen) {
        setLeaderboardOpen(false);
        return;
      }
      if (e.code === 'Escape' && customizeOpen) {
        setCustomizeOpen(false);
        return;
      }
      if (e.code === 'Escape' && advancedStatsOpen) {
        setAdvancedStatsOpen(false);
        return;
      }
      if (e.code === 'Escape' && achievementsOpen) {
        setAchievementsOpen(false);
        return;
      }
      if ((screen === 'GAME' || screen === 'LOBBY') && e.code === 'KeyB') {
        e.preventDefault();
        setShopOpen((v) => {
          const next = !v;
          if (next) {
            markPlayerAction('shop');
            setAchievementsOpen(false);
            setAdvancedStatsOpen(false);
            setCustomizeOpen(false);
            setLeaderboardOpen(false);
            setCampaignOpen(false);
          }
          return next;
        });
        return;
      }
      if ((screen === 'GAME' || screen === 'LOBBY') && e.code === 'Escape' && shopOpen) {
        setShopOpen(false);
        return;
      }
      if (
        screen === 'GAME' &&
        e.code === 'Enter' &&
        !chatOpen &&
        !shopOpen &&
        !achievementsOpen &&
        !advancedStatsOpen &&
        !customizeOpen &&
        !leaderboardOpen &&
        !campaignOpen
      ) {
        e.preventDefault();
        setChatOpen(true);
        setTimeout(() => chatInputRef.current?.focus(), 20);
        return;
      }
      if (e.code === 'KeyM') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, chatOpen, shopOpen, achievementsOpen, advancedStatsOpen, customizeOpen, leaderboardOpen, campaignOpen]);

  const toggleMute = () => {
    retroAudio.unlock();
    const next = !retroAudio.isMuted();
    retroAudio.setMuted(next);
    setMuted(next);
    if (
      !next &&
      (snapshotRef.current?.phase === 'playing' ||
        snapshotRef.current?.phase === 'wave_intermission' ||
        snapshotRef.current?.phase === 'extraction')
    ) {
      retroAudio.startMusic();
    }
  };

  const handleAppearanceChange = useCallback(
    (next: PlayerAppearance) => {
      const safe = sanitizeAppearance(next);
      setAppearance(safe);
      try {
        localStorage.setItem('zm_appearance_v1', JSON.stringify(safe));
      } catch {
        // ignore
      }
      if (snapshotRef.current) {
        sendMsg({ type: 'set_appearance', appearance: safe });
      }
    },
    [sendMsg]
  );

  const handleSelectClass = useCallback(
    (cls: PlayerClassId) => {
      setSelectedClass(cls);
      if (snapshotRef.current) {
        sendMsg({ type: 'set_class', playerClass: cls });
      }
    },
    [sendMsg]
  );

  const launchChapterRoom = (chapterId: number) => {
    const ch = CAMPAIGN_CHAPTERS_BY_ID[chapterId];
    if (!ch) return;
    bossCinShownRef.current = false;
    outroCinShownRef.current = false;
    localDownedRef.current = 0;
    gameClientRef.current?.clearDecals();
    const bonus = progressionEngine.getPendingBonusPoints();
    pendingSentBonusRef.current = bonus;
    sendMsg({
      type: 'create_room',
      name: playerNameRef.current.trim() || 'Cazador',
      mapId: ch.mapId,
      mode: 'campaign',
      chapterId: ch.id,
      isPublic: false,
      nightmare: selectedNightmare,
      challengeMod: selectedChallengeMod,
      friendlyFire: selectedFriendlyFire,
      playerClass: playerClassRef.current,
      autoStart: true,
      bonusPoints: bonus,
      appearance: appearanceRef.current,
    });
  };

  const handleStartChapter = (chapterId: number) => {
    const ch = CAMPAIGN_CHAPTERS_BY_ID[chapterId];
    if (!ch) return;
    retroAudio.unlock();
    setErrorMsg(null);
    setSelectedMode('campaign');
    setSelectedMap(ch.mapId);
    setCampaignOpen(false);
    if (chapterId === 1 && !campaignProg.prologueSeen) {
      playCinematic('prologue', () => {
        playCinematic(ch.introCinematicId, () => launchChapterRoom(chapterId));
      });
    } else {
      playCinematic(ch.introCinematicId, () => launchChapterRoom(chapterId));
    }
  };

  const handleWatchCinematic = (cinematicId: string) => {
    retroAudio.unlock();
    setCampaignOpen(false);
    playCinematic(cinematicId, () => setCampaignOpen(true));
  };

  const handleSoloPlay = () => {
    if (selectedMode === 'campaign') {
      setCampaignOpen(true);
      return;
    }
    retroAudio.unlock();
    setErrorMsg(null);
    let done = false;
    try {
      done = localStorage.getItem(TUTORIAL_STORAGE_KEY) === '1';
    } catch {
      done = false;
    }
    if (!done) {
      setTutorialStep(0);
      setTutorialOpen(true);
    }
    const now = Date.now();
    lastActionAtRef.current = {
      turret: now,
      mine: now,
      fence: now,
      ability: now,
      dash: now,
      shop: now,
    };
    const bonus = progressionEngine.getPendingBonusPoints();
    pendingSentBonusRef.current = bonus;
    sendMsg({
      type: 'create_room',
      name: playerName.trim() || 'Cazador',
      mapId: selectedMap,
      mode: selectedMode,
      isPublic: false,
      nightmare: selectedNightmare,
      challengeMod: selectedChallengeMod,
      friendlyFire: selectedFriendlyFire,
      playerClass: selectedClass,
      autoStart: true,
      bonusPoints: bonus,
      appearance: appearanceRef.current,
    });
  };

  const handleCreateCoop = () => {
    retroAudio.unlock();
    setErrorMsg(null);
    const bonus = progressionEngine.getPendingBonusPoints();
    pendingSentBonusRef.current = bonus;
    sendMsg({
      type: 'create_room',
      name: playerName.trim() || 'Cazador',
      mapId: selectedMap,
      mode: selectedMode,
      isPublic: true,
      nightmare: selectedNightmare,
      challengeMod: selectedChallengeMod,
      friendlyFire: selectedFriendlyFire,
      playerClass: selectedClass,
      bonusPoints: bonus,
      appearance: appearanceRef.current,
    });
  };

  const handleJoinRoom = (codeToJoin: string) => {
    retroAudio.unlock();
    setErrorMsg(null);
    const clean = codeToJoin.trim().toUpperCase();
    if (clean.length < 3) {
      setErrorMsg('Introduce el código de 4 caracteres de la sala.');
      return;
    }
    const bonus = progressionEngine.getPendingBonusPoints();
    pendingSentBonusRef.current = bonus;
    sendMsg({
      type: 'join_room',
      code: clean,
      name: playerName.trim() || 'Cazador',
      bonusPoints: bonus,
      appearance: appearanceRef.current,
      playerClass: selectedClass,
    });
  };

  const handleCopyInvite = () => {
    if (!snapshot) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${snapshot.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatText.trim();
    if (clean) {
      sendMsg({ type: 'chat', text: clean });
      progressionEngine.recordChatSent();
      setChatText('');
    }
    if (screen === 'GAME') setChatOpen(false);
  };

  const inMatchRewardMode =
    (screen === 'GAME' || screen === 'LOBBY') &&
    Boolean(snapshot) &&
    snapshot?.phase !== 'game_over' &&
    snapshot?.phase !== 'victory';

  const sendChunkedReward = (totalPoints: number, label: string) => {
    let remaining = Math.max(0, Math.round(totalPoints));
    while (remaining > 0) {
      const chunk = Math.min(5000, remaining);
      sendMsg({ type: 'claim_reward_points', amount: chunk, label });
      remaining -= chunk;
    }
  };

  const handleClaimAchievement = (id: string, origin?: { x: number; y: number }) => {
    retroAudio.unlock();
    const res = progressionEngine.claimAchievement(id, inMatchRewardMode);
    if (res?.ok) {
      if (!res.leveledUp) retroAudio.playRewardClaim(false);
      fxRef.current?.burstAt(
        origin?.x ?? window.innerWidth * 0.5,
        origin?.y ?? window.innerHeight * 0.5,
        'reward',
        {
          intensity: 1.05,
          labels: [
            { text: `+${res.rewardPoints.toLocaleString('es-ES')} PTS`, color: '#fde047' },
            { text: `+${res.rewardXp} XP`, color: '#7dd3fc' },
          ],
        }
      );
      if (inMatchRewardMode) sendChunkedReward(res.rewardPoints, res.label);
    }
  };

  const handleClaimAllAchievements = (origin?: { x: number; y: number }) => {
    retroAudio.unlock();
    const res = progressionEngine.claimAllAchievements(inMatchRewardMode);
    if (res.count > 0) {
      if (!res.leveledUp) retroAudio.playRewardClaim(true);
      fxRef.current?.burstAt(
        origin?.x ?? window.innerWidth * 0.5,
        origin?.y ?? window.innerHeight * 0.35,
        'reward',
        {
          intensity: Math.min(1.85, 1.35 + res.count * 0.04),
          labels: [
            { text: `+${res.totalPoints.toLocaleString('es-ES')} PTS`, color: '#fde047' },
            { text: `+${res.totalXp.toLocaleString('es-ES')} XP`, color: '#7dd3fc' },
          ],
        }
      );
      if (inMatchRewardMode) sendChunkedReward(res.totalPoints, `+${res.totalPoints} PTS`);
    }
  };

  const handleClaimChallenge = (id: string, origin?: { x: number; y: number }) => {
    retroAudio.unlock();
    const res = progressionEngine.claimChallenge(id, inMatchRewardMode);
    if (res?.ok) {
      if (!res.leveledUp) retroAudio.playRewardClaim(false);
      fxRef.current?.burstAt(
        origin?.x ?? window.innerWidth * 0.5,
        origin?.y ?? window.innerHeight * 0.5,
        'oro',
        {
          intensity: 1.2,
          labels: [
            { text: `+${res.rewardPoints.toLocaleString('es-ES')} PTS`, color: '#fde047' },
            { text: `+${res.rewardXp} XP`, color: '#7dd3fc' },
          ],
        }
      );
      if (inMatchRewardMode) sendChunkedReward(res.rewardPoints, res.label);
    }
  };

  const localPlayer = snapshot?.players.find((p) => p.id === playerId) || null;
  const isHost = snapshot ? snapshot.hostId === playerId : false;

  const filteredWeapons = useMemo(() => {
    if (weaponCat === 'all') return WEAPON_LIST;
    return WEAPON_LIST.filter((w) => w.category === weaponCat);
  }, [weaponCat]);

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#0c1017] text-slate-100 select-none font-mono">
      {crtOn && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 opacity-[0.14]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.65) 0px, rgba(0,0,0,0.65) 1px, transparent 1px, transparent 3px)',
          }}
        />
      )}

      {/* ---------------- TITLE SCREEN ---------------- */}
      {screen === 'TITLE' && (
        <div className="relative flex h-full w-full flex-col">
          <img
            src={BACKDROP_URL}
            alt="Plaza nocturna abandonada con zombies y luces ámbar"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover [image-rendering:pixelated]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090d14] via-[#090d14]/75 to-[#090d14]/55" />

          <header className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs text-slate-300">
              <span>Récord:</span>
              <span className="font-bold text-amber-400 tabular-nums">
                {highScore.toLocaleString('es-ES')}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-sky-300 tabular-nums">
                Nv. {progView.levelInfo.level} {progView.levelInfo.rank}
              </span>
              {progView.pendingBonusPoints > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-amber-300 tabular-nums">
                    Bono +{progView.pendingBonusPoints.toLocaleString('es-ES')}
                  </span>
                </>
              )}
              <span aria-hidden="true" className="hidden sm:inline text-slate-600">·</span>
              <span className={`hidden sm:inline ${connected ? 'text-lime-400' : 'text-amber-400'}`}>
                {IS_STANDALONE ? 'Modo local' : connected ? 'Servidor en línea' : 'Conectando...'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => setCampaignOpen(true)}
                className="flex items-center gap-1.5 border border-orange-400/70 bg-orange-950/60 px-3 py-1.5 text-xs font-bold text-orange-200 hover:bg-orange-900/70 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-orange-300" />
                Campaña
                <span className="bg-orange-400/20 px-1 text-[10px] text-orange-200 tabular-nums">
                  {campaignProg.completedChapters.length}/{CAMPAIGN_CHAPTERS.length}
                </span>
              </button>
              <button
                onClick={() => {
                  setLeaderboardSection(selectedMode === 'horde' ? 'horde' : 'global');
                  setLeaderboardOpen(true);
                }}
                className="flex items-center gap-1.5 border border-yellow-400/70 bg-yellow-950/60 px-3 py-1.5 text-xs font-bold text-yellow-200 hover:bg-yellow-900/70 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Crown className="h-3.5 w-3.5 text-yellow-300" />
                Ranking
              </button>
              <button
                onClick={() => setCustomizeOpen(true)}
                className="flex items-center gap-1.5 border border-emerald-400/70 bg-emerald-950/60 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-900/70 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shirt className="h-3.5 w-3.5 text-emerald-300" />
                Personalizar
              </button>
              <button
                onClick={() => {
                  setAchievementsTab('profile');
                  setAchievementsOpen(true);
                }}
                className="flex items-center gap-1.5 border border-sky-400/70 bg-sky-950/60 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-900/70 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-sky-300" />
                Perfil
              </button>
              <button
                onClick={() => {
                  setAchievementsTab('challenges');
                  setAchievementsOpen(true);
                }}
                className="flex items-center gap-1.5 border border-amber-400/70 bg-amber-950/60 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-900/70 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                Logros
                {progView.unclaimedTotalCount > 0 && (
                  <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none">
                    {progView.unclaimedTotalCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setCrtOn((v) => !v)}
                className="flex items-center gap-1.5 border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Tv className="h-3.5 w-3.5" />
                CRT {crtOn ? 'Sí' : 'No'}
              </button>
              <button
                onClick={toggleMute}
                className="flex items-center gap-1.5 border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {muted ? 'Silencio' : 'Audio'}
              </button>
            </div>
          </header>

          <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-start lg:items-center justify-center overflow-y-auto px-3 pt-2 pb-8 sm:px-6 sm:pb-6">
            <div className="grid w-full grid-cols-1 gap-6 lg:gap-8 lg:grid-cols-12 lg:items-stretch">
              <div className="flex flex-col justify-center lg:col-span-7">
                <p className="mb-2 text-xs font-semibold tracking-widest text-amber-400">
                  ¡Sobrevive a los zombies solo o con amigos!
                </p>
                <h1
                  className="mb-3 text-5xl font-bold leading-none tracking-tight text-amber-300 sm:text-6xl lg:text-7xl drop-shadow-[0_4px_0_rgba(120,53,15,0.95)]"
                  style={{ fontFamily: "'Pixelify Sans', monospace" }}
                >
                  ZONA MUERTA
                </h1>

                <div className="mb-4 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-xs text-slate-300">
                    Tu nombre
                    <input
                      type="text"
                      value={playerName}
                      maxLength={16}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="border border-slate-600 bg-slate-950/90 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                  <div className="flex flex-col gap-1 text-xs text-slate-300">
                    ¿Cómo quieres jugar?
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => setSelectedMode('survival')}
                        className={`border px-1.5 py-2 text-[11px] font-bold cursor-pointer ${
                          selectedMode === 'survival'
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-700 bg-slate-950/75 text-slate-400'
                        }`}
                      >
                        Supervivencia
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMode('extraction')}
                        className={`border px-1.5 py-2 text-[11px] font-bold cursor-pointer ${
                          selectedMode === 'extraction'
                            ? 'border-lime-400 bg-lime-500/20 text-lime-200'
                            : 'border-slate-700 bg-slate-950/75 text-slate-400'
                        }`}
                      >
                        Extracción
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMode('horde')}
                        className={`border px-1.5 py-2 text-[11px] font-bold cursor-pointer ${
                          selectedMode === 'horde'
                            ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                            : 'border-slate-700 bg-slate-950/75 text-slate-400'
                        }`}
                      >
                        Horda
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMode('campaign');
                          setCampaignOpen(true);
                        }}
                        className={`border px-1.5 py-2 text-[11px] font-bold cursor-pointer ${
                          selectedMode === 'campaign'
                            ? 'border-orange-400 bg-orange-500/20 text-orange-200'
                            : 'border-slate-700 bg-slate-950/75 text-slate-400'
                        }`}
                      >
                        Campaña
                      </button>
                    </div>
                  </div>
                </div>

                {/* Class selector on Title */}
                <div className="mb-3 max-w-xl">
                  <div className="mb-1 text-xs text-slate-300">Elige tu personaje (botón Poder)</div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {CLASS_LIST.map((cls) => {
                      const active = selectedClass === cls.id;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => handleSelectClass(cls.id)}
                          className={`border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-400 bg-slate-900 text-slate-100'
                              : 'border-slate-700 bg-slate-950/75 text-slate-400 hover:border-slate-500'
                          }`}
                          style={active ? { borderColor: cls.color } : undefined}
                        >
                          <div className="text-[11px] font-bold" style={{ color: active ? cls.accent : undefined }}>
                            {cls.name}
                          </div>
                          <div className="truncate text-[9px] text-slate-400">{cls.abilityName}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Nightmare, Challenge & Friendly Fire modifiers on Title */}
                <div className="mb-3 max-w-xl space-y-1.5">
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSelectedNightmare((v) => !v)}
                      className={`flex items-center justify-between border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                        selectedNightmare
                          ? 'border-red-500 bg-red-950/60 text-red-200'
                          : 'border-slate-700 bg-slate-950/75 text-slate-400 hover:border-red-500/50 hover:text-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-bold">
                        <Skull className={`h-3.5 w-3.5 ${selectedNightmare ? 'text-red-400' : 'text-slate-500'}`} />
                        Pesadilla ×2
                      </span>
                      <span className="text-[10px]">{selectedNightmare ? 'ACTIVO' : 'No'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFriendlyFire((v) => !v)}
                      className={`flex items-center justify-between border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                        selectedFriendlyFire
                          ? 'border-orange-500 bg-orange-950/60 text-orange-200'
                          : 'border-slate-700 bg-slate-950/75 text-slate-400 hover:border-orange-500/50 hover:text-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-bold">
                        <AlertTriangle className={`h-3.5 w-3.5 ${selectedFriendlyFire ? 'text-orange-400' : 'text-slate-500'}`} />
                        Fuego Amigo +30%
                      </span>
                      <span className="text-[10px]">{selectedFriendlyFire ? 'ACTIVO' : 'No'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1 sm:grid-cols-5">
                    {CHALLENGE_MOD_LIST.map((mod) => {
                      const active = selectedChallengeMod === mod.id;
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => setSelectedChallengeMod(mod.id)}
                          className={`border px-1.5 py-1 text-[10px] font-bold transition-colors cursor-pointer truncate ${
                            active
                              ? 'bg-slate-900 text-white'
                              : 'border-slate-700 bg-slate-950/75 text-slate-400 hover:text-slate-200'
                          }`}
                          style={active ? { borderColor: mod.color, color: mod.color } : undefined}
                          title={mod.description}
                        >
                          {mod.name} {mod.pointBonusLabel !== '×1' ? mod.pointBonusLabel : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Maps selector */}
                <div className="mb-5 max-w-xl">
                  <div className="mb-1.5 text-xs text-slate-300">Escenario (6 disponibles)</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {MAP_ORDER.map((mid) => (
                      <button
                        key={mid}
                        type="button"
                        onClick={() => setSelectedMap(mid)}
                        className={`border px-2 py-2 text-[11px] font-bold transition-colors truncate cursor-pointer ${
                          selectedMap === mid
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-700 bg-slate-950/75 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {MAPS[mid].name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={!connected}
                    onClick={handleSoloPlay}
                    className="flex items-center gap-2 border-2 border-amber-300 bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-[0_4px_0_#92400e] hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Jugar Solo
                  </button>
                  {!IS_STANDALONE && (
                    <button
                      type="button"
                      disabled={!connected}
                      onClick={handleCreateCoop}
                      className="flex items-center gap-2 border-2 border-sky-400 bg-sky-950/90 px-5 py-3 text-sm font-bold text-sky-200 shadow-[0_4px_0_#0c4a6e] hover:bg-sky-900 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Crear Sala Co-op
                    </button>
                  )}
                </div>

                {errorMsg && (
                  <p className="mt-3 max-w-lg border border-red-500/50 bg-red-950/80 px-3 py-2 text-xs text-red-200">
                    {errorMsg}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                  <span><strong className="text-amber-300">Joystick Izq</strong> Mover</span>
                  <span><strong className="text-orange-300">Joystick Der</strong> Disparar</span>
                  <span><strong className="text-lime-300">PODER</strong> Especial</span>
                  <span><strong className="text-sky-300">DASH / REC</strong> Esquivar y recargar</span>
                </div>
              </div>

              <div className="flex flex-col justify-between border border-slate-700/80 bg-[#0d121a]/90 p-5 lg:col-span-5">
                <div className="flex h-full flex-col justify-between gap-4">
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="border border-lime-400/70 bg-lime-950/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime-300">
                        Edición Móvil · Android / itch.io
                      </span>
                    </div>
                    <h2 className="mb-2 text-base font-bold text-slate-100">
                      ¡100% táctil y sin servidor!
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-300">
                      Diseñado exclusivamente para jugar en teléfono: Supervivencia, Extracción, Horda Sin Fin, Campaña con cinemáticas, personalización, logros y récords guardados en tu móvil.
                    </p>
                    <div className="mt-4 space-y-2 border border-slate-700/80 bg-slate-950/75 p-3 text-xs text-slate-200">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Mover</span>
                        <span className="border border-amber-400/70 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">JOYSTICK IZQ</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Apuntar y disparar</span>
                        <span className="border border-orange-400/70 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-orange-300">JOYSTICK DER</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Esquivar / Recargar</span>
                        <span className="border border-sky-400/70 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">DASH / REC</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Defensas</span>
                        <span className="border border-lime-400/70 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-lime-300">VALLA / MINA / TORRETA</span>
                      </div>
                    </div>
                  </div>
                  <div className="border-t border-slate-800 pt-3 text-[11px] text-slate-400">
                    Para mejor experiencia, juega con el teléfono en horizontal.
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      )}

      {/* ---------------- CO-OP LOBBY ---------------- */}
      {screen === 'LOBBY' && snapshot && (
        <div className="relative flex h-full w-full flex-col bg-[#0c1118]">
          <img
            src={BACKDROP_URL}
            alt="Fondo de sala"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-20 [image-rendering:pixelated]"
          />
          <header className="relative z-10 flex items-center justify-between border-b border-slate-800 bg-slate-950/85 px-6 py-3.5">
            <div className="flex items-center gap-4">
              <span
                className="text-2xl font-bold text-amber-300"
                style={{ fontFamily: "'Pixelify Sans', monospace" }}
              >
                ZONA MUERTA
              </span>
              <span className="text-xs text-slate-300">
                Sala <strong className="tracking-widest text-amber-300">{snapshot.code}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShopOpen(false);
                  setAchievementsOpen(false);
                  setCustomizeOpen(false);
                  setLeaderboardSection('global');
                  setLeaderboardOpen(true);
                }}
                className="flex items-center gap-1.5 border border-yellow-400/70 bg-yellow-950/70 px-3 py-1.5 text-xs font-bold text-yellow-200 hover:bg-yellow-900/80 cursor-pointer whitespace-nowrap"
              >
                <Crown className="h-3.5 w-3.5 text-yellow-300" />
                Ranking
              </button>
              <button
                type="button"
                onClick={() => {
                  setShopOpen(false);
                  setAchievementsOpen(false);
                  setCustomizeOpen(true);
                }}
                className="flex items-center gap-1.5 border border-emerald-400/70 bg-emerald-950/70 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-900/80 cursor-pointer whitespace-nowrap"
              >
                <Shirt className="h-3.5 w-3.5 text-emerald-300" />
                Personalizar (C)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAchievementsOpen(false);
                  setCustomizeOpen(false);
                  setShopOpen(true);
                }}
                className="flex items-center gap-1.5 border border-sky-400/80 bg-sky-950/80 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-900/80 cursor-pointer whitespace-nowrap"
              >
                <ShoppingCart className="h-3.5 w-3.5 text-sky-300" />
                Tienda (B)
                {localPlayer && (
                  <span className="text-lime-300 tabular-nums">
                    {localPlayer.points.toLocaleString('es-ES')}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShopOpen(false);
                  setAchievementsOpen(true);
                }}
                className="flex items-center gap-1.5 border border-amber-400/70 bg-amber-950/60 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-900/70 cursor-pointer whitespace-nowrap"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                Logros (J)
                {progView.unclaimedTotalCount > 0 && (
                  <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none">
                    {progView.unclaimedTotalCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="flex items-center gap-1.5 border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 hover:border-amber-400 cursor-pointer"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-lime-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCode ? 'Copiado' : 'Copiar enlace'}
              </button>
              <button
                type="button"
                onClick={() => sendMsg({ type: 'leave_room' })}
                className="flex items-center gap-1.5 border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-red-500 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Salir
              </button>
            </div>
          </header>

          <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-5 overflow-y-auto p-6 lg:grid-cols-12">
            <section className="border border-slate-700 bg-slate-950/90 p-5 lg:col-span-8">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-100">
                  Escuadrón ({snapshot.players.length}/4)
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => sendMsg({ type: 'set_mode', mode: 'survival' })}
                    className={`border px-2.5 py-1 text-xs cursor-pointer disabled:cursor-default ${
                      snapshot.mode === 'survival'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    Supervivencia
                  </button>
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => sendMsg({ type: 'set_mode', mode: 'extraction' })}
                    className={`border px-2.5 py-1 text-xs cursor-pointer disabled:cursor-default ${
                      snapshot.mode === 'extraction'
                        ? 'border-lime-400 bg-lime-500/20 text-lime-200'
                        : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    Extracción (Oleada 3)
                  </button>
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => sendMsg({ type: 'set_mode', mode: 'horde' })}
                    className={`border px-2.5 py-1 text-xs cursor-pointer disabled:cursor-default ${
                      snapshot.mode === 'horde'
                        ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                        : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    Horda Sin Fin
                  </button>
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => sendMsg({ type: 'set_mode', mode: 'campaign' })}
                    className={`border px-2.5 py-1 text-xs cursor-pointer disabled:cursor-default ${
                      snapshot.mode === 'campaign'
                        ? 'border-orange-400 bg-orange-500/20 text-orange-200'
                        : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    Campaña
                  </button>
                </div>
              </div>
              {snapshot.mode === 'campaign' && (
                <div className="mb-3 flex flex-wrap items-center gap-1.5 border border-orange-500/40 bg-orange-950/30 px-3 py-2 text-[11px]">
                  <span className="font-bold text-orange-300 mr-1">Capítulo:</span>
                  {CAMPAIGN_CHAPTERS.map((ch) => {
                    const active = (snapshot.chapterId || 1) === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() => sendMsg({ type: 'set_chapter', chapterId: ch.id })}
                        className={`border px-2 py-0.5 text-[10px] font-bold cursor-pointer disabled:cursor-default ${
                          active
                            ? 'border-orange-400 bg-orange-500/25 text-white'
                            : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {ch.roman} · {ch.title}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Clase del jugador + Modificadores de partida */}
              <div className="mb-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {CLASS_LIST.map((cls) => {
                  const active = (localPlayer?.playerClass ?? selectedClass) === cls.id;
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => handleSelectClass(cls.id)}
                      className={`border px-2.5 py-1.5 text-left cursor-pointer ${
                        active ? 'bg-slate-900 text-white' : 'border-slate-700 bg-slate-900/50 text-slate-400'
                      }`}
                      style={active ? { borderColor: cls.color } : undefined}
                      title={cls.description}
                    >
                      <div className="text-[11px] font-bold" style={{ color: active ? cls.accent : undefined }}>
                        {cls.name}
                      </div>
                      <div className="truncate text-[9px] text-slate-400">Q: {cls.abilityName}</div>
                    </button>
                  );
                })}
              </div>

              <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => sendMsg({ type: 'set_nightmare', nightmare: !snapshot.nightmare })}
                  className={`flex items-center justify-between gap-2 border px-3 py-2 text-left transition-colors cursor-pointer disabled:cursor-default ${
                    snapshot.nightmare
                      ? 'border-red-500 bg-red-950/65 text-red-100'
                      : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-red-500/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Skull className={`h-4 w-4 shrink-0 ${snapshot.nightmare ? 'text-red-400' : 'text-slate-500'}`} />
                    <span className="text-xs font-bold">Modo Pesadilla ×2</span>
                  </div>
                  <span className={`border px-2 py-0.5 text-[10px] font-bold ${
                    snapshot.nightmare ? 'border-red-400 bg-red-500 text-slate-950' : 'border-slate-600 bg-slate-800 text-slate-300'
                  }`}>
                    {snapshot.nightmare ? 'ON' : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => sendMsg({ type: 'set_friendly_fire', friendlyFire: !snapshot.friendlyFire })}
                  className={`flex items-center justify-between gap-2 border px-3 py-2 text-left transition-colors cursor-pointer disabled:cursor-default ${
                    snapshot.friendlyFire
                      ? 'border-orange-500 bg-orange-950/65 text-orange-100'
                      : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-orange-500/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle className={`h-4 w-4 shrink-0 ${snapshot.friendlyFire ? 'text-orange-400' : 'text-slate-500'}`} />
                    <span className="text-xs font-bold">Fuego Amigo (+30% pts)</span>
                  </div>
                  <span className={`border px-2 py-0.5 text-[10px] font-bold ${
                    snapshot.friendlyFire ? 'border-orange-400 bg-orange-500 text-slate-950' : 'border-slate-600 bg-slate-800 text-slate-300'
                  }`}>
                    {snapshot.friendlyFire ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              <div className="mb-4 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                {CHALLENGE_MOD_LIST.map((mod) => {
                  const active = (snapshot.challengeMod || 'none') === mod.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      disabled={!isHost}
                      onClick={() => sendMsg({ type: 'set_challenge_mod', challengeMod: mod.id })}
                      className={`border px-2 py-1 text-[10px] font-bold cursor-pointer disabled:cursor-default truncate ${
                        active ? 'bg-slate-900 text-white' : 'border-slate-700 bg-slate-900/50 text-slate-400'
                      }`}
                      style={active ? { borderColor: mod.color, color: mod.color } : undefined}
                      title={mod.description}
                    >
                      {mod.name} {mod.pointBonusLabel !== '×1' ? mod.pointBonusLabel : ''}
                    </button>
                  );
                })}
              </div>

              <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const p = snapshot.players.find((pl) => pl.slot === slotIdx);
                  return (
                    <div
                      key={slotIdx}
                      className={`border px-3 py-2.5 ${
                        p ? 'border-slate-600 bg-slate-900' : 'border-dashed border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="h-3.5 w-3.5 shrink-0" style={{ backgroundColor: p ? p.color : '#1e293b' }} />
                        <span className="truncate text-xs font-bold">{p ? p.name : 'Libre'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mb-2 text-xs text-slate-400">Escenario inicial (rotación automática cada {WAVES_PER_MAP} oleadas en Supervivencia)</div>
              <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MAP_ORDER.map((mid) => {
                  const m = MAPS[mid];
                  const active = snapshot.mapId === mid;
                  return (
                    <button
                      key={mid}
                      type="button"
                      disabled={!isHost}
                      onClick={() => sendMsg({ type: 'set_map', mapId: mid })}
                      className={`border p-2.5 text-left cursor-pointer disabled:cursor-default ${
                        active ? 'border-amber-400 bg-amber-500/15' : 'border-slate-700 bg-slate-900/60'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-100">{m.name}</div>
                      <div className="mt-0.5 text-[10px] text-slate-400 line-clamp-2">{m.subtitle}</div>
                      <div className="mt-1 text-[10px] text-amber-300/80">
                        {mid === 'plaza'
                          ? 'Horda: Policías, obreros y civiles'
                          : mid === 'metro'
                          ? 'Horda: Operarios y pasajeros veloces'
                          : mid === 'hospital'
                          ? 'Horda: Médicos, pacientes y ácidos'
                          : mid === 'bosque'
                          ? 'Horda: Guardabosques y leñadores'
                          : mid === 'laboratorio'
                          ? 'Horda: Científicos, Hazmat y mutantes'
                          : 'Horda: Marineros, estibadores y buzos'}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {isHost ? (
                    <button
                      type="button"
                      onClick={() => sendMsg({ type: 'set_public', isPublic: !snapshot.isPublic })}
                      className="border border-slate-600 bg-slate-900 px-3 py-2 text-xs text-slate-300 cursor-pointer"
                    >
                      {snapshot.isPublic ? 'Sala Pública' : 'Sala Privada'}
                    </button>
                  ) : (
                    <p className="text-xs text-amber-300">Esperando al anfitrión...</p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAchievementsOpen(false);
                      setShopOpen(true);
                    }}
                    className="flex items-center gap-1.5 border border-sky-400 bg-sky-950/90 px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-sky-900 cursor-pointer"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    Armería y Mejoras (B)
                  </button>
                </div>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.unlock();
                      setShopOpen(false);
                      sendMsg({ type: 'start_game' });
                    }}
                    className={`flex items-center gap-2 border-2 px-6 py-2.5 text-sm font-bold text-slate-950 cursor-pointer ${
                      snapshot.nightmare
                        ? 'border-red-300 bg-red-500 shadow-[0_3px_0_#7f1d1d] hover:bg-red-400'
                        : 'border-amber-300 bg-amber-500 shadow-[0_3px_0_#92400e] hover:bg-amber-400'
                    }`}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {snapshot.nightmare ? 'Iniciar Pesadilla' : 'Iniciar Partida'}
                  </button>
                )}
              </div>
            </section>

            <section className="flex h-[390px] flex-col border border-slate-700 bg-slate-950/90 p-4 lg:col-span-4">
              <h2 className="mb-3 text-sm font-bold text-slate-100">Chat del equipo</h2>
              <div className="mb-3 flex-1 space-y-2 overflow-y-auto text-xs">
                {snapshot.chat.map((c) => (
                  <div key={c.id}>
                    <span className="font-bold" style={{ color: c.color }}>{c.sender}:</span>{' '}
                    <span className="text-slate-300">{c.text}</span>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendChat} className="flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  maxLength={120}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Mensaje..."
                  className="flex-1 border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
                <button type="submit" className="border border-slate-600 bg-slate-800 px-3 py-1.5 cursor-pointer">
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </section>
          </main>
        </div>
      )}

      {/* ---------------- ACTIVE GAME VIEW ---------------- */}
      {screen === 'GAME' && (
        <div className="relative h-full w-full overflow-hidden bg-[#090c11]">
          <canvas
            ref={canvasRef}
            className="block h-full w-full zm-touch-none [image-rendering:pixelated]"
          />

          {/* Compact FPS counter in top-right corner */}
          <div className="pointer-events-none fixed right-2.5 top-1.5 z-40 border border-slate-700/80 bg-[#0c1017]/85 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums">
            <span ref={fpsRef} style={{ color: '#a3e635' }}>
              -- FPS
            </span>
          </div>

          <TutorialOverlay
            open={tutorialOpen}
            stepIndex={tutorialStep}
            onNext={advanceTutorial}
            onSkip={completeTutorial}
          />

          <MobileControls
            visible={
              Boolean(snapshot) &&
              Boolean(localPlayer) &&
              !shopOpen &&
              !chatOpen &&
              !achievementsOpen &&
              !advancedStatsOpen &&
              !customizeOpen &&
              !leaderboardOpen &&
              !campaignOpen &&
              !activeCinematic &&
              (snapshot?.phase === 'playing' ||
                snapshot?.phase === 'wave_intermission' ||
                snapshot?.phase === 'extraction')
            }
            localPlayer={localPlayer}
            onMove={(dx, dy) => {
              gameClientRef.current?.setVirtualMove(dx, dy);
              if (Math.hypot(dx, dy) > 0.3) markPlayerAction('move');
            }}
            onAimFire={(dx, dy, firing) => {
              gameClientRef.current?.setVirtualAim(dx, dy, firing);
              if (firing) {
                retroAudio.unlock();
                markPlayerAction('shoot');
              }
            }}
            onInteractChange={(active) => {
              gameClientRef.current?.setVirtualInteract(active);
              if (active) {
                sendMsg({ type: 'use_mystery_box' });
                markPlayerAction('interact');
              }
            }}
            onReload={() => {
              sendMsg({ type: 'reload' });
              markPlayerAction('reload');
            }}
            onDash={() => {
              sendMsg({ type: 'dash' });
              markPlayerAction('dash');
            }}
            onAbility={() => {
              sendMsg({ type: 'use_ability' });
              markPlayerAction('ability');
            }}
            onPlaceDefense={(kind) => {
              const lp = snapshotRef.current?.players.find((p) => p.id === playerIdRef.current);
              if (!lp) return;
              const defId =
                kind === 'fence' ? lp.selectedFence : kind === 'mine' ? lp.selectedMine : lp.selectedTurret;
              sendMsg({ type: 'place_defense', defenseId: defId });
              markPlayerAction(kind);
            }}
          />

          {/* Top HUD */}
          {snapshot && (
            <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center gap-1.5 sm:gap-2 px-2 sm:px-4 pb-2 pt-6 sm:pt-7">
              <div className="flex w-full flex-wrap items-start justify-between gap-1.5">
                {/* Squad vitals */}
                <div className="flex flex-col gap-1.5">
                  {snapshot.players.map((p) => (
                    <div
                      key={p.id}
                      className={`flex items-center gap-2 border bg-slate-950/82 px-2.5 py-1 ${
                        p.id === playerId ? 'border-amber-400/80' : 'border-slate-700/80'
                      }`}
                    >
                      <div className="h-2.5 w-2.5 shrink-0" style={{ backgroundColor: p.color }} />
                      <div className="w-28">
                        <div className="flex justify-between text-[10px]">
                          <span className="truncate font-bold">{p.name}</span>
                          <span className="tabular-nums text-slate-300">
                            {!p.alive ? 'MUERTO' : p.downed ? 'CAÍDO' : `${p.hp}/${p.maxHp}`}
                          </span>
                        </div>
                        <div className="mt-0.5 h-1.5 w-full bg-slate-800">
                          <div
                            className="h-full transition-all duration-150"
                            style={{
                              width: `${p.alive ? Math.max(0, (p.hp / p.maxHp) * 100) : 0}%`,
                              backgroundColor: p.downed ? '#ef4444' : p.hp < 35 ? '#f97316' : p.color,
                            }}
                          />
                        </div>
                        {p.streakMod && p.alive && !p.downed && (
                          <div
                            className="mt-0.5 truncate text-[9px] font-bold tabular-nums"
                            style={{ color: STREAK_MODS[p.streakMod]?.color || '#f97316' }}
                          >
                            x{p.combo} · {STREAK_MODS[p.streakMod]?.shortName} {Math.ceil(p.streakModTimer)}s
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Center Wave / Points HUD */}
                <div className="flex items-center gap-3 border border-slate-700/80 bg-slate-950/88 px-4 py-1.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span>
                      <span className="text-slate-400">Oleada </span>
                      <strong className="text-amber-300 tabular-nums">{snapshot.wave}</strong>
                    </span>
                    {snapshot.mode === 'survival' && (
                      <span className="text-[10px] text-sky-300 tabular-nums">
                        ({((snapshot.wave - 1) % WAVES_PER_MAP) + 1}/{WAVES_PER_MAP})
                      </span>
                    )}
                    {snapshot.mode === 'campaign' && snapshot.chapterId && CAMPAIGN_CHAPTERS_BY_ID[snapshot.chapterId] && (
                      <span className="border border-orange-400/60 bg-orange-950/60 px-1.5 py-0.5 text-[10px] font-bold text-orange-200">
                        CAP. {CAMPAIGN_CHAPTERS_BY_ID[snapshot.chapterId].roman} · {snapshot.wave}/{CAMPAIGN_CHAPTERS_BY_ID[snapshot.chapterId].waves}
                      </span>
                    )}
                    {snapshot.mode === 'horde' && (() => {
                      const muts = snapshot.hordeMutations || [];
                      const tier = snapshot.hordeMutationTier || 0;
                      const nextMutWave =
                        (Math.floor(snapshot.wave / HORDE_MUTATION_INTERVAL) + 1) * HORDE_MUTATION_INTERVAL;
                      return (
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="border border-rose-400/70 bg-rose-950/70 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                            {tier > 0 ? `HORDA · NV.${tier}` : `HORDA · Mut. O${nextMutWave}`}
                          </span>
                          {muts.map((m) => {
                            const def = ELITE_MUTATIONS[m];
                            return (
                              <span
                                key={m}
                                className="border px-1 py-0.5 text-[9px] font-bold leading-none"
                                style={{
                                  borderColor: def.color,
                                  color: def.accent,
                                  backgroundColor: `${def.color}28`,
                                }}
                                title={def.name}
                              >
                                {def.shortLabel}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                  <span aria-hidden="true" className="text-slate-700">·</span>
                  <div>
                    {snapshot.phase === 'wave_intermission' ? (
                      snapshot.mode !== 'campaign' &&
                      snapshot.mode !== 'horde' &&
                      snapshot.wave % WAVES_PER_MAP === 0 ? (
                        <span className="text-sky-300 font-bold tabular-nums">
                          Nuevo mapa {Math.ceil(snapshot.intermissionTimer)}s
                        </span>
                      ) : snapshot.mode === 'horde' &&
                        (snapshot.wave + 1) % HORDE_MUTATION_INTERVAL === 0 ? (
                        <span className="text-rose-300 font-bold tabular-nums">
                          Mutación O{snapshot.wave + 1} {Math.ceil(snapshot.intermissionTimer)}s
                        </span>
                      ) : (
                        <span className="text-lime-300 tabular-nums">Sig. {Math.ceil(snapshot.intermissionTimer)}s</span>
                      )
                    ) : snapshot.phase === 'extraction' ? (
                      <span className="text-lime-300 font-bold">EXTRACCIÓN</span>
                    ) : (
                      <>
                        <span className="text-slate-400">Zombies: </span>
                        <strong className="text-lime-400 tabular-nums">{snapshot.zombiesRemaining}</strong>
                      </>
                    )}
                  </div>
                  <span aria-hidden="true" className="text-slate-700">·</span>
                  <div>
                    <span className="text-slate-400">Puntos: </span>
                    <strong className="text-amber-300 tabular-nums">
                      {localPlayer?.points.toLocaleString('es-ES') ?? 0}
                    </strong>
                  </div>
                  <span aria-hidden="true" className="text-slate-700">·</span>
                  <div>
                    <span className="text-slate-400">Total: </span>
                    <strong className="text-white tabular-nums">{snapshot.teamScore.toLocaleString('es-ES')}</strong>
                  </div>
                  {snapshot.nightmare && (
                    <>
                      <span aria-hidden="true" className="text-slate-700">·</span>
                      <span className="flex items-center gap-1 border border-red-500/80 bg-red-950/70 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                        <Skull className="h-3 w-3" />
                        PESADILLA ×2
                      </span>
                    </>
                  )}
                  {snapshot.challengeMod && snapshot.challengeMod !== 'none' && (
                    <>
                      <span aria-hidden="true" className="text-slate-700">·</span>
                      <span
                        className="border px-1.5 py-0.5 text-[10px] font-bold"
                        style={{
                          borderColor: CHALLENGE_MODS[snapshot.challengeMod].color,
                          color: CHALLENGE_MODS[snapshot.challengeMod].color,
                        }}
                      >
                        {CHALLENGE_MODS[snapshot.challengeMod].name.toUpperCase()} {CHALLENGE_MODS[snapshot.challengeMod].pointBonusLabel}
                      </span>
                    </>
                  )}
                  {snapshot.friendlyFire && (
                    <>
                      <span aria-hidden="true" className="text-slate-700">·</span>
                      <span className="border border-orange-500/80 bg-orange-950/70 px-1.5 py-0.5 text-[10px] font-bold text-orange-300">
                        FF +30%
                      </span>
                    </>
                  )}
                </div>

                {/* Right controls */}
                <div className="pointer-events-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShopOpen(false);
                      setAchievementsOpen(false);
                      setCustomizeOpen(false);
                      setLeaderboardOpen((v) => !v);
                    }}
                    className="flex items-center gap-1 border border-yellow-400/80 bg-yellow-950/85 px-2 py-1.5 text-xs font-bold text-yellow-200 hover:bg-yellow-900 cursor-pointer whitespace-nowrap"
                    title="Clasificación global"
                  >
                    <Crown className="h-3.5 w-3.5 text-yellow-300" />
                    <span className="hidden xl:inline">Ranking</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShopOpen(false);
                      setAchievementsOpen(false);
                      setLeaderboardOpen(false);
                      setCustomizeOpen((v) => !v);
                    }}
                    className="flex items-center gap-1 border border-emerald-400/80 bg-emerald-950/85 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-xs font-bold text-emerald-200 hover:bg-emerald-900 cursor-pointer whitespace-nowrap"
                  >
                    <Shirt className="h-3.5 w-3.5 text-emerald-300" />
                    <span className="hidden sm:inline">Aspecto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShopOpen(false);
                      setCustomizeOpen(false);
                      setAchievementsOpen((v) => !v);
                    }}
                    className="flex items-center gap-1 border border-amber-400/80 bg-amber-950/85 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-xs font-bold text-amber-200 hover:bg-amber-900 cursor-pointer whitespace-nowrap"
                  >
                    <Trophy className="h-3.5 w-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Logros</span>
                    {progView.unclaimedTotalCount > 0 && (
                      <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none">
                        {progView.unclaimedTotalCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAchievementsOpen(false);
                      setShopOpen((v) => {
                        const next = !v;
                        if (next) markPlayerAction('shop');
                        return next;
                      });
                    }}
                    className="flex items-center gap-1 border border-sky-400 bg-sky-950/90 px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-bold text-sky-200 hover:bg-sky-900 cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    <span>Tienda</span>
                  </button>
                  <button
                    type="button"
                    onClick={openTutorial}
                    className="flex items-center gap-1 border border-lime-400/80 bg-lime-950/85 px-2 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold text-lime-200 hover:bg-lime-900 cursor-pointer whitespace-nowrap"
                    title="Ver guía táctil"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-lime-300" />
                    <span className="hidden lg:inline">Guía</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="border border-slate-700 bg-slate-950/85 p-1.5 text-slate-300 cursor-pointer"
                    title="Pantalla completa"
                  >
                    {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCrtOn((v) => !v)}
                    className="border border-slate-700 bg-slate-950/85 p-1.5 text-slate-300 cursor-pointer"
                    title="Filtro retro CRT"
                  >
                    <Tv className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="border border-slate-700 bg-slate-950/85 p-1.5 text-slate-300 cursor-pointer"
                    title="Audio"
                  >
                    {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => sendMsg({ type: 'leave_room' })}
                    className="border border-slate-700 bg-slate-950/85 p-1.5 text-slate-300 hover:text-red-400 cursor-pointer"
                    title="Salir al menú"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* SPECIAL HORDE EVENT STRIP */}
              {snapshot.hordeEvent && snapshot.phase === 'playing' && (
                <div
                  className="flex items-center gap-2.5 border bg-slate-950/92 px-3.5 py-1 text-[11px] font-bold"
                  style={{ borderColor: snapshot.hordeEvent.color }}
                >
                  <Flame className="h-3.5 w-3.5 shrink-0" style={{ color: snapshot.hordeEvent.color }} />
                  <span style={{ color: snapshot.hordeEvent.color }}>
                    {snapshot.hordeEvent.name.toUpperCase()}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-slate-200 font-normal">
                    {snapshot.hordeEvent.description}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-amber-300 tabular-nums">
                    +{(snapshot.hordeEvent.clearBonus * (snapshot.nightmare ? 2 : 1)).toLocaleString('es-ES')} pts al superar
                  </span>
                </div>
              )}

              {/* MINI-MISSION BANNER */}
              {snapshot.miniMission && snapshot.phase === 'playing' && (
                <div className="w-full max-w-md border border-cyan-400/80 bg-slate-950/90 px-3 py-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span className="text-cyan-300">
                      MISIÓN: {snapshot.miniMission.title}
                    </span>
                    <span className="tabular-nums text-amber-300">
                      {Math.ceil(snapshot.miniMission.timeLeft)}s · +{snapshot.miniMission.rewardPoints} pts
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-300">
                    <span>{snapshot.miniMission.objective}</span>
                    <span className="tabular-nums font-bold text-cyan-200">
                      {snapshot.miniMission.progress}/{snapshot.miniMission.target}
                    </span>
                  </div>
                  {snapshot.miniMission.type === 'protect_gen' && typeof snapshot.miniMission.genHp === 'number' && (
                    <div className="mt-1 h-1.5 w-full bg-slate-800">
                      <div
                        className="h-full bg-cyan-400 transition-all duration-100"
                        style={{
                          width: `${Math.max(0, (snapshot.miniMission.genHp / Math.max(1, snapshot.miniMission.genMaxHp || 1)) * 100)}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* BOSS HEALTH BAR */}
              {snapshot.bossActive && (
                <div className="w-full max-w-md border-2 border-red-500/80 bg-slate-950/90 px-3 py-1.5">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                    <span className="flex items-center gap-1.5 text-red-400">
                      <Skull className="h-3.5 w-3.5" />
                      {snapshot.bossName}
                    </span>
                    <span className="text-slate-200 tabular-nums">
                      {Math.max(0, snapshot.bossHp)} / {snapshot.bossMaxHp}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-red-600 to-amber-500 transition-all duration-100"
                      style={{ width: `${Math.max(0, (snapshot.bossHp / Math.max(1, snapshot.bossMaxHp)) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* EXTRACTION COUNTDOWN BAR */}
              {snapshot.phase === 'extraction' && (
                <div className="w-full max-w-md border-2 border-lime-400 bg-slate-950/92 px-3 py-1.5">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                    <span className="flex items-center gap-1.5 text-lime-300">
                      <Plane className="h-3.5 w-3.5" />
                      Helicóptero en zona H ({snapshot.extractionPlayersInside} dentro)
                    </span>
                    <span className="text-amber-300 tabular-nums">
                      {snapshot.extractionSecondsLeft}s
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-800">
                    <div
                      className="h-full bg-lime-400 transition-all duration-100"
                      style={{ width: `${Math.min(100, snapshot.extractionProgress * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mobile Weapon Strip & Smart Touch Hints */}
          {snapshot && localPlayer && (
            <div className="pointer-events-none fixed inset-x-0 bottom-[188px] landscape:bottom-[64px] z-20 flex flex-col items-center gap-1 px-2">
              <ActionHintToast
                hint={activeHint}
                onTrigger={handleHintTrigger}
                onDismiss={dismissHint}
              />
              {localPlayer.streakMod && (() => {
                const sm = STREAK_MODS[localPlayer.streakMod];
                return (
                  <div
                    className="flex items-center gap-1.5 border bg-slate-950/90 px-2 py-0.5 text-[9px] font-bold"
                    style={{ borderColor: sm.color, color: sm.accent }}
                  >
                    <Flame className="h-2.5 w-2.5 shrink-0" style={{ color: sm.color }} />
                    <span>{sm.name.toUpperCase()}</span>
                    <span className="tabular-nums text-white">{localPlayer.streakModTimer.toFixed(1)}s</span>
                  </div>
                );
              })()}
              {(localPlayer.perks.length > 0 || localPlayer.selfReviveCharges > 0) && (
                <div className="flex flex-wrap items-center justify-center gap-1 text-[8px] font-bold">
                  {localPlayer.perks.map((pid) => {
                    const pk = PERKS[pid];
                    if (!pk) return null;
                    return (
                      <span
                        key={pid}
                        className="border bg-slate-950/90 px-1 py-0.5"
                        style={{ borderColor: pk.color, color: pk.accent }}
                      >
                        {pk.shortName}
                      </span>
                    );
                  })}
                  {localPlayer.selfReviveCharges > 0 && (
                    <span className="border border-yellow-400 bg-yellow-950/80 px-1 py-0.5 text-yellow-200 tabular-nums">
                      REVIVE ×{localPlayer.selfReviveCharges}
                    </span>
                  )}
                </div>
              )}
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1">
                {localPlayer.loadout.map((wid, idx) => {
                  const def = WEAPONS[wid];
                  if (!def) return null;
                  const unlocked = localPlayer.unlockedWeapons.includes(wid);
                  const active = localPlayer.weapon === wid;
                  return (
                    <button
                      key={`${wid}-${idx}`}
                      type="button"
                      disabled={!unlocked}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        if (unlocked) sendMsg({ type: 'switch_slot', slot: idx + 1 });
                      }}
                      className={`border px-2 py-1 text-[9px] font-bold leading-tight active:scale-95 disabled:opacity-40 ${
                        active
                          ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                          : 'border-slate-700 bg-slate-950/85 text-slate-300'
                      }`}
                    >
                      {unlocked ? def.shortName : '—'}{' '}
                      {unlocked && (
                        <span className="tabular-nums text-amber-300">
                          {localPlayer.streakMod === 'hyper_fire'
                            ? '∞'
                            : localPlayer.reloading && active
                            ? '...'
                            : `${localPlayer.mag[wid] ?? 0}/${def.maxReserve < 0 ? '∞' : localPlayer.reserve[wid] ?? 0}`}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Shop modal moved to root level so it works in both Lobby and Game */}

          {/* ---------------- VICTORY / EXTRACTION SCREEN ---------------- */}
          {snapshot?.phase === 'victory' && (() => {
            const victoryChapter =
              snapshot.mode === 'campaign' && snapshot.chapterId
                ? CAMPAIGN_CHAPTERS_BY_ID[snapshot.chapterId]
                : undefined;
            const nextChapter =
              victoryChapter && victoryChapter.id < CAMPAIGN_CHAPTERS.length
                ? CAMPAIGN_CHAPTERS_BY_ID[victoryChapter.id + 1]
                : undefined;
            return (
              <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070f0b]/82 p-6">
                <div className="w-full max-w-md border-2 border-lime-400 bg-[#0d1812] p-6 text-center shadow-[0_0_50px_rgba(74,222,128,0.22)]">
                  <h2
                    className="mb-1 text-3xl sm:text-4xl font-bold text-lime-300"
                    style={{ fontFamily: "'Pixelify Sans', monospace" }}
                  >
                    {victoryChapter
                      ? `¡CAPÍTULO ${victoryChapter.roman} COMPLETADO!`
                      : '¡EXTRACCIÓN EXITOSA!'}
                  </h2>
                  <p className="mb-5 text-xs text-slate-300">
                    {victoryChapter
                      ? `${victoryChapter.title} · ${MAPS[victoryChapter.mapId].name}`
                      : 'El escuadrón sobrevivió y escapó en el helicóptero'}
                    {snapshot.nightmare ? ' en Modo Pesadilla (×2)' : ''}
                  </p>
                  <div className="mb-5 grid grid-cols-3 gap-2 border-y border-slate-800 py-3 text-xs">
                    <div>
                      <div className="text-slate-400">Oleada</div>
                      <div className="mt-0.5 text-lg font-bold text-amber-300 tabular-nums">{snapshot.wave}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Bajas</div>
                      <div className="mt-0.5 text-lg font-bold text-lime-400 tabular-nums">{snapshot.totalKills}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Puntos</div>
                      <div className="mt-0.5 text-lg font-bold text-white tabular-nums">{snapshot.teamScore.toLocaleString('es-ES')}</div>
                    </div>
                  </div>
                  <div className="mb-6 space-y-1.5 text-left text-xs">
                    {snapshot.players.map((p) => (
                      <div key={p.id} className="flex items-center justify-between border border-slate-800 bg-slate-950/70 px-3 py-2">
                        <span className="font-bold text-slate-100">{p.name}</span>
                        <span className="text-slate-300 tabular-nums">
                          {p.kills} bajas · {p.bossKills} jefes · {p.score} pts
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    {isHost && nextChapter && (
                      <button
                        type="button"
                        onClick={() => handleStartChapter(nextChapter.id)}
                        className="flex items-center gap-2 border-2 border-amber-300 bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        <Play className="h-4 w-4" />
                        Siguiente Cap. ({nextChapter.roman})
                      </button>
                    )}
                    {victoryChapter && (
                      <button
                        type="button"
                        onClick={() =>
                          playCinematic(
                            victoryChapter.id === CAMPAIGN_CHAPTERS.length
                              ? 'finale'
                              : victoryChapter.outroCinematicId
                          )
                        }
                        className="flex items-center gap-1.5 border border-sky-400/70 bg-sky-950/70 px-4 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-900 cursor-pointer"
                      >
                        <Film className="h-4 w-4" />
                        {victoryChapter.id === CAMPAIGN_CHAPTERS.length ? 'Ver Final' : 'Ver Cierre'}
                      </button>
                    )}
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => {
                          bossCinShownRef.current = false;
                          outroCinShownRef.current = false;
                          localDownedRef.current = 0;
                          gameClientRef.current?.clearDecals();
                          sendMsg({ type: 'restart_game' });
                        }}
                        className="flex items-center gap-2 border-2 border-lime-300 bg-lime-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-lime-400 cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Rejugar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => sendMsg({ type: 'leave_room' })}
                      className="border border-slate-600 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Menú
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ---------------- GAME OVER ---------------- */}
          {snapshot?.phase === 'game_over' && (
            <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070a0f]/82 p-6">
              <div className="w-full max-w-md border-2 border-red-500/80 bg-[#0f141c] p-6 text-center">
                <h2
                  className="mb-1 text-4xl font-bold text-red-400"
                  style={{ fontFamily: "'Pixelify Sans', monospace" }}
                >
                  FIN DE LA PARTIDA
                </h2>
                <p className="mb-4 text-xs text-slate-400">
                  {snapshot.mode === 'horde'
                    ? `Horda Sin Fin · Caísteis en la oleada ${snapshot.wave}`
                    : `El escuadrón cayó en la oleada ${snapshot.wave}`}
                  {snapshot.nightmare ? ' · Modo Pesadilla (×2)' : ''}
                </p>
                {snapshot.mode === 'horde' && (snapshot.hordeMutationTier || 0) > 0 && (
                  <div className="mb-4 border border-rose-500/40 bg-rose-950/25 px-3 py-2">
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-300">
                      Mutaciones activas · Nivel {snapshot.hordeMutationTier}
                    </div>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {(snapshot.hordeMutations || []).map((m) => {
                        const def = ELITE_MUTATIONS[m];
                        return (
                          <span
                            key={m}
                            className="border px-1.5 py-0.5 text-[10px] font-bold"
                            style={{
                              borderColor: def.color,
                              color: def.accent,
                              backgroundColor: `${def.color}28`,
                            }}
                          >
                            {def.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="mb-5 grid grid-cols-3 gap-2 border-y border-slate-800 py-3 text-xs">
                  <div>
                    <div className="text-slate-400">Oleada</div>
                    <div className="mt-0.5 text-lg font-bold text-amber-300 tabular-nums">{snapshot.wave}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Bajas</div>
                    <div className="mt-0.5 text-lg font-bold text-lime-400 tabular-nums">{snapshot.totalKills}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Puntos</div>
                    <div className="mt-0.5 text-lg font-bold text-white tabular-nums">{snapshot.teamScore.toLocaleString('es-ES')}</div>
                  </div>
                </div>
                <div className="mb-6 space-y-1.5 text-left text-xs">
                  {snapshot.players.map((p) => (
                    <div key={p.id} className="flex items-center justify-between border border-slate-800 bg-slate-950/70 px-3 py-2">
                      <span className="font-bold text-slate-100">{p.name}</span>
                      <span className="text-slate-300 tabular-nums">
                        {p.kills} bajas · {p.bossKills} jefes · {p.score} pts
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap justify-center gap-2.5">
                  {snapshot.mode === 'horde' && (
                    <button
                      type="button"
                      onClick={() => {
                        setLeaderboardSection('horde');
                        setLeaderboardOpen(true);
                      }}
                      className="flex items-center gap-1.5 border border-rose-400 bg-rose-950/70 px-4 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-900/80 cursor-pointer"
                    >
                      <Crown className="h-4 w-4 text-rose-300" />
                      Ranking Horda
                    </button>
                  )}
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => {
                        gameClientRef.current?.clearDecals();
                        sendMsg({ type: 'restart_game' });
                      }}
                      className="flex items-center gap-2 border-2 border-amber-300 bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Jugar de nuevo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => sendMsg({ type: 'leave_room' })}
                    className="border border-slate-600 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-200 cursor-pointer"
                  >
                    Menú
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- SHOP & ARMORY MODAL (LOBBY + GAME) ---------------- */}
      {shopOpen && localPlayer && (screen === 'LOBBY' || screen === 'GAME') && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/82 p-4">
          <div className="flex h-[86vh] w-full max-w-5xl flex-col border-2 border-amber-400/80 bg-[#0d131c]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2
                  className="text-2xl font-bold text-amber-300"
                  style={{ fontFamily: "'Pixelify Sans', monospace" }}
                >
                  ARMERÍA Y MEJORAS
                </h2>
                <span className="text-sm font-bold text-lime-300 tabular-nums">
                  {localPlayer.points.toLocaleString('es-ES')} pts disponibles
                </span>
                {screen === 'LOBBY' && (
                  <span className="border border-sky-500/60 bg-sky-950/70 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                    Las compras se conservan al iniciar
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShopOpen(false)}
                className="flex items-center gap-1 border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs hover:border-amber-400 cursor-pointer whitespace-nowrap"
              >
                <X className="h-4 w-4" />
                Cerrar (B)
              </button>
            </div>

            {/* Shop Tabs */}
            <div className="flex flex-wrap items-center gap-1 border-b border-slate-800 bg-slate-950/60 px-5 py-2">
              {(
                [
                  ['weapons', 'Armas (40)'],
                  ['upgrades', 'Mejoras'],
                  ['perks', 'Sueros (Perks)'],
                  ['defenses', 'Defensas (Cercas/Minas/Torretas)'],
                  ['supplies', 'Suministros y Caja'],
                ] as [ShopTab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setShopTab(id)}
                  className={`border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    shopTab === id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5">
              {shopTab === 'weapons' && (
                <div>
                  <div className="mb-4 flex flex-wrap gap-1.5">
                    {(Object.keys(WEAPON_CATEGORY_LABELS) as (WeaponCategory | 'all')[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setWeaponCat(cat)}
                        className={`border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                          weaponCat === cat
                            ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {WEAPON_CATEGORY_LABELS[cat]}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredWeapons.map((w) => {
                      const owned = localPlayer.unlockedWeapons.includes(w.id);
                      const equippedIdx = localPlayer.loadout.indexOf(w.id);
                      const canAfford = localPlayer.points >= w.cost;
                      return (
                        <div
                          key={w.id}
                          className={`flex flex-col justify-between border p-3 ${
                            equippedIdx >= 0
                              ? 'border-amber-400 bg-amber-500/10'
                              : owned
                              ? 'border-slate-600 bg-slate-900/90'
                              : 'border-slate-800 bg-slate-950/70'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <span className={`text-xs font-bold ${RARITY_COLOR[w.rarity]}`}>
                                {w.name}
                              </span>
                              <span className="text-[10px] uppercase text-slate-500">
                                {w.rarity}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-x-2.5 text-[10px] text-slate-400 tabular-nums">
                              <span>Daño {w.damage}{w.pellets > 1 ? `×${w.pellets}` : ''}</span>
                              <span>Cad. {Math.round(1000 / w.fireRateMs)}/s</span>
                              <span>Carg. {w.magSize}</span>
                              {w.piercing > 0 && <span className="text-sky-300">Perf+{w.piercing}</span>}
                              {w.special !== 'none' && (
                                <span className="text-amber-300">{SPECIAL_LABEL[w.special]}</span>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-1.5">
                            {owned ? (
                              <div className="flex items-center gap-1">
                                {[0, 1, 2, 3].map((s) => (
                                  <button
                                    key={s}
                                    type="button"
                                    onClick={() => sendMsg({ type: 'equip_weapon', weaponId: w.id as WeaponId, slot: s })}
                                    className={`border px-2 py-1 text-[10px] font-bold cursor-pointer ${
                                      equippedIdx === s
                                        ? 'border-amber-400 bg-amber-500 text-slate-950'
                                        : 'border-slate-600 bg-slate-800 text-slate-200 hover:border-amber-400'
                                    }`}
                                  >
                                    {s + 1}
                                  </button>
                                ))}
                                <span className="ml-1 text-[10px] text-slate-400">Ranura</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => sendMsg({ type: 'buy_weapon', weaponId: w.id as WeaponId })}
                                className="w-full border border-amber-400 bg-amber-500/20 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/35 disabled:opacity-40 cursor-pointer tabular-nums"
                              >
                                Comprar · {w.cost.toLocaleString('es-ES')} pts
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {shopTab === 'upgrades' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {UPGRADE_LIST.map((u) => {
                    const lvl = localPlayer.upgrades[u.id] || 0;
                    const maxed = lvl >= u.maxLevel;
                    const cost = getUpgradeCost(u.id, lvl);
                    return (
                      <div key={u.id} className="flex flex-col justify-between border border-slate-700 bg-slate-900/90 p-4">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-100">{u.name}</span>
                            <span className="text-xs text-lime-400 tabular-nums">
                              Nv. {lvl}/{u.maxLevel}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-400">{u.description}</p>
                        </div>
                        <button
                          type="button"
                          disabled={maxed || localPlayer.points < cost}
                          onClick={() => sendMsg({ type: 'buy_upgrade', upgradeId: u.id })}
                          className="mt-4 w-full border border-lime-400 bg-lime-500/20 py-2 text-xs font-bold text-lime-200 hover:bg-lime-500/35 disabled:opacity-40 cursor-pointer tabular-nums"
                        >
                          {maxed ? 'Nivel máximo' : `Mejorar · ${cost.toLocaleString('es-ES')} pts`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {shopTab === 'perks' && (
                <div>
                  {snapshot?.challengeMod === 'no_shop' && screen === 'GAME' && (
                    <div className="mb-3 border border-yellow-500/60 bg-yellow-950/40 px-3 py-2 text-xs text-yellow-200">
                      Desafío «Sin Tienda» activo: no puedes comprar sueros durante la partida.
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {PERK_LIST.map((pk) => {
                      const owned = !pk.consumable && localPlayer.perks.includes(pk.id);
                      const disabledShop = snapshot?.challengeMod === 'no_shop' && screen === 'GAME';
                      const canBuy = !owned && !disabledShop && localPlayer.points >= pk.cost;
                      return (
                        <div
                          key={pk.id}
                          className="flex flex-col justify-between border bg-slate-900/90 p-4"
                          style={{ borderColor: owned ? pk.color : '#334155' }}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="flex items-center gap-1.5 text-sm font-bold" style={{ color: pk.accent }}>
                                <FlaskConical className="h-4 w-4" style={{ color: pk.color }} />
                                {pk.name}
                              </span>
                              <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                                {pk.consumable
                                  ? `Cargas: ${localPlayer.selfReviveCharges}`
                                  : owned
                                  ? 'ACTIVO'
                                  : 'Permanente'}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-slate-400">{pk.description}</p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              También disponible en las máquinas del mapa pulsando E.
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => sendMsg({ type: 'buy_perk', perkId: pk.id as PerkId })}
                            className="mt-4 w-full border py-2 text-xs font-bold disabled:opacity-40 cursor-pointer tabular-nums"
                            style={{
                              borderColor: pk.color,
                              color: pk.accent,
                              backgroundColor: 'rgba(15,23,42,0.75)',
                            }}
                          >
                            {owned ? 'Adquirido' : `Comprar · ${pk.cost.toLocaleString('es-ES')} pts`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {shopTab === 'defenses' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {DEFENSE_LIST.map((d) => {
                    const unlocked = localPlayer.unlockedDefenses.includes(d.id);
                    const selected =
                      localPlayer.selectedFence === d.id ||
                      localPlayer.selectedMine === d.id ||
                      localPlayer.selectedTurret === d.id;
                    const hotkey = d.kind === 'fence' ? 'F' : d.kind === 'mine' ? 'G' : 'T';
                    return (
                      <div
                        key={d.id}
                        className={`flex flex-col justify-between border p-4 ${
                          selected ? 'border-sky-400 bg-sky-500/10' : 'border-slate-700 bg-slate-900/90'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-100">{d.name}</span>
                            <span className="text-[10px] font-bold text-amber-300">[{hotkey}]</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{d.description}</p>
                          <div className="mt-2 text-[10px] text-slate-300 tabular-nums">
                            Costo al colocar: {d.cost} pts · Vida {d.hp}
                            {d.damage > 0 ? ` · Daño ${d.damage}` : ''}
                          </div>
                        </div>
                        <div className="mt-3 flex gap-2">
                          {!unlocked ? (
                            <button
                              type="button"
                              disabled={localPlayer.points < d.unlockCost}
                              onClick={() => sendMsg({ type: 'unlock_defense', defenseId: d.id })}
                              className="w-full border border-amber-400 bg-amber-500/20 py-1.5 text-xs font-bold text-amber-200 disabled:opacity-40 cursor-pointer"
                            >
                              Desbloquear · {d.unlockCost} pts
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => sendMsg({ type: 'select_defense', defenseId: d.id })}
                                className={`flex-1 border py-1.5 text-xs font-bold cursor-pointer ${
                                  selected
                                    ? 'border-sky-400 bg-sky-500 text-slate-950'
                                    : 'border-slate-600 bg-slate-800 text-slate-200'
                                }`}
                              >
                                {selected ? 'Equipada' : 'Equipar'}
                              </button>
                              <button
                                type="button"
                                disabled={screen === 'LOBBY' || localPlayer.points < d.cost}
                                onClick={() => {
                                  sendMsg({ type: 'place_defense', defenseId: d.id });
                                  setShopOpen(false);
                                }}
                                className="flex-1 border border-lime-400 bg-lime-500/20 py-1.5 text-xs font-bold text-lime-200 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                              >
                                {screen === 'LOBBY' ? 'En partida' : `Colocar (${d.cost})`}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {shopTab === 'supplies' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="border border-slate-700 bg-slate-900/90 p-4">
                    <h3 className="text-sm font-bold text-lime-300">Botiquín Total</h3>
                    <p className="mt-1 text-xs text-slate-400">Restaura el 100% de tu salud al instante.</p>
                    <button
                      type="button"
                      disabled={screen === 'LOBBY' || localPlayer.points < MEDKIT_SHOP_COST}
                      onClick={() => sendMsg({ type: 'buy_consumable', item: 'medkit' })}
                      className="mt-4 w-full border border-lime-400 bg-lime-500/20 py-2 text-xs font-bold text-lime-200 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                    >
                      {screen === 'LOBBY' ? 'Disponible en partida' : `Comprar · ${MEDKIT_SHOP_COST} pts`}
                    </button>
                  </div>
                  <div className="border border-slate-700 bg-slate-900/90 p-4">
                    <h3 className="text-sm font-bold text-amber-300">Munición Completa</h3>
                    <p className="mt-1 text-xs text-slate-400">Llena el cargador y reserva de todas tus armas.</p>
                    <button
                      type="button"
                      disabled={screen === 'LOBBY' || localPlayer.points < AMMO_SHOP_COST}
                      onClick={() => sendMsg({ type: 'buy_consumable', item: 'ammo' })}
                      className="mt-4 w-full border border-amber-400 bg-amber-500/20 py-2 text-xs font-bold text-amber-200 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                    >
                      {screen === 'LOBBY' ? 'Disponible en partida' : `Comprar · ${AMMO_SHOP_COST} pts`}
                    </button>
                  </div>
                  <div className="border border-slate-700 bg-slate-900/90 p-4">
                    <h3 className="text-sm font-bold text-sky-300">Pulso EMP</h3>
                    <p className="mt-1 text-xs text-slate-400">Descarga eléctrica que elimina y frena zombies cercanos.</p>
                    <button
                      type="button"
                      disabled={screen === 'LOBBY' || localPlayer.points < EMP_SHOP_COST}
                      onClick={() => {
                        sendMsg({ type: 'buy_consumable', item: 'emp' });
                        setShopOpen(false);
                      }}
                      className="mt-4 w-full border border-sky-400 bg-sky-500/20 py-2 text-xs font-bold text-sky-200 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                    >
                      {screen === 'LOBBY' ? 'Disponible en partida' : `Activar · ${EMP_SHOP_COST} pts`}
                    </button>
                  </div>
                  <div className="border border-purple-500/60 bg-purple-950/35 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-purple-300">
                      <Package className="h-4 w-4" />
                      Caja Misteriosa ({MYSTERY_BOX_COST} pts)
                    </h3>
                    <p className="mt-1 text-xs text-slate-300">
                      Acércate a la caja dorada con signo <strong>?</strong> en el mapa y pulsa <strong>E</strong> para girar y ganar un arma aleatoria rara, épica o legendaria.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <AchievementToast items={toastQueue} />
      <AchievementsModal
        open={achievementsOpen}
        inMatch={inMatchRewardMode}
        initialTab={achievementsTab}
        view={progView}
        onClose={() => setAchievementsOpen(false)}
        onClaimAchievement={handleClaimAchievement}
        onClaimAllAchievements={handleClaimAllAchievements}
        onClaimChallenge={handleClaimChallenge}
        onOpenAdvancedStats={() => setAdvancedStatsOpen(true)}
      />
      <AdvancedStatsModal
        open={advancedStatsOpen}
        view={progView}
        onClose={() => setAdvancedStatsOpen(false)}
      />
      <CustomizeModal
        open={customizeOpen}
        appearance={appearance}
        progression={progView}
        previewWeapon={localPlayer?.weapon || 'pistol'}
        onChange={handleAppearanceChange}
        onClose={() => setCustomizeOpen(false)}
      />
      <LeaderboardModal
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        playerName={playerName}
        playerClass={localPlayer?.playerClass ?? selectedClass}
        appearance={appearance}
        maxWave={progView.stats.maxWaveReached}
        nightmareKills={progView.stats.nightmareKills}
        cleanExtractions={progView.stats.noDownExtractions}
        totalKills={progView.stats.totalKills}
        highScore={highScore}
        hordeMaxWave={hordeStats.maxWave}
        hordeHighScore={hordeStats.highScore}
        hordeKills={hordeStats.totalKills}
        initialSection={leaderboardSection}
      />
      <CampaignModal
        open={campaignOpen}
        progress={campaignProg}
        appearance={appearance}
        onClose={() => setCampaignOpen(false)}
        onStartChapter={handleStartChapter}
        onWatchCinematic={handleWatchCinematic}
      />
      {activeCinematic && (
        <CinematicPlayer
          cinematic={activeCinematic}
          appearance={appearance}
          onComplete={finishActiveCinematic}
          onSkip={finishActiveCinematic}
        />
      )}
      <CelebrationEffects ref={fxRef} />
    </div>
  );
}
