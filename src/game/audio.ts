import { WEAPONS, type WeaponId } from '../../shared/catalog.ts';
import type { EliteMutation, MapId, ZombieType } from '../../shared/types.ts';
import { SynthwaveMusicEngine, type MusicMode } from './music.ts';

export type ZombieRoarKind = ZombieType | 'boss';
export type { MusicMode };

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private music = new SynthwaveMusicEngine();
  private stepToggle = false;
  private lastShotSoundAt = 0;
  private lastRoarAt = 0;
  private lastDieAt = 0;
  private lastCritAt = 0;
  private lastBlipAt = 0;
  private lastRicochetAt = 0;
  private lastZapAt = 0;
  private lastMutationDieAt = 0;
  private lastCritAlertAt = 0;
  private lastHeartbeatAt = 0;
  private lastHurtAt = 0;
  private lastLowAmmoAt = 0;
  private wantsMusic = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('zm_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem('zm_muted', muted ? '1' : '0');
    } catch {
      // ignore
    }
    if (muted) {
      this.music.stop();
    } else if (this.wantsMusic) {
      this.startMusic();
    }
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.setupMasterBus();
      this.createNoiseBuffer();
      if (this.noiseBuffer && this.getOutput()) {
        this.music.attach(this.ctx, this.getOutput()!, this.noiseBuffer);
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.wantsMusic && !this.muted && this.noiseBuffer && this.getOutput()) {
      this.music.attach(this.ctx, this.getOutput()!, this.noiseBuffer);
      this.music.start();
    }
  }

  private setupMasterBus(): void {
    if (!this.ctx) return;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
    comp.knee.setValueAtTime(18, this.ctx.currentTime);
    comp.ratio.setValueAtTime(6, this.ctx.currentTime);
    comp.attack.setValueAtTime(0.004, this.ctx.currentTime);
    comp.release.setValueAtTime(0.14, this.ctx.currentTime);

    const master = this.ctx.createGain();
    master.gain.setValueAtTime(0.92, this.ctx.currentTime);

    comp.connect(master);
    master.connect(this.ctx.destination);
    this.compressor = comp;
    this.masterGain = master;
  }

  private getOutput(): AudioNode | null {
    if (!this.ctx) return null;
    return this.compressor || this.masterGain || this.ctx.destination;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 1.2);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  // ---------------- SHOTS (40 weapons by category & elemental special) ----------------

  playShot(weapon: WeaponId, volume = 1): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;

    // Prevent audio pile-up when many co-op weapons fire simultaneously
    const nowMs = performance.now();
    if (volume < 0.7 && nowMs - this.lastShotSoundAt < 28) return;
    if (volume >= 0.7) this.lastShotSoundAt = nowMs;

    const def = WEAPONS[weapon];
    const t = ctx.currentTime;
    const v = Math.max(0.08, Math.min(1, volume));
    const jitter = 0.94 + Math.random() * 0.12;
    const cat = def?.category || 'pistol';

    if (def?.special === 'chain') {
      // Electric arc zap + crackle
      this.tone(t, 'sawtooth', 920 * jitter, 210, 0.12, 0.11 * v);
      this.tone(t, 'square', 1480 * jitter, 540, 0.08, 0.06 * v);
      this.sweepNoise(t, 0.09, 3200, 900, 0.09 * v, 'bandpass', 2.4);
    } else if (def?.special === 'frost') {
      // Crystalline ice burst
      this.tone(t, 'triangle', 1420 * jitter, 620, 0.11, 0.1 * v);
      this.sweepNoise(t, 0.14, 4200, 1400, 0.11 * v, 'highpass', 1.6);
    } else if (def?.special === 'burn') {
      // Flamethrower / incendiary whoosh
      this.sweepNoise(t, 0.16, 1300 * jitter, 380, 0.15 * v, 'bandpass', 0.9);
      this.tone(t, 'sawtooth', 160 * jitter, 68, 0.1, 0.08 * v, 420);
    } else if (def?.special === 'acid') {
      // Bubbling toxic spray
      this.sweepNoise(t, 0.13, 1800 * jitter, 640, 0.12 * v, 'bandpass', 2.8);
      this.tone(t, 'triangle', 320 * jitter, 140, 0.09, 0.07 * v);
    } else if (def?.special === 'explosive') {
      // Heavy launcher thump + hiss
      this.tone(t, 'sine', 165 * jitter, 42, 0.22, 0.26 * v);
      this.tone(t, 'sawtooth', 210 * jitter, 58, 0.18, 0.12 * v, 520);
      this.sweepNoise(t, 0.22, 950, 260, 0.18 * v, 'lowpass', 0.8);
    } else if (cat === 'shotgun') {
      // Punchy boom + metallic spread + faint rack tail
      this.tone(t, 'triangle', 155 * jitter, 34, 0.21, 0.24 * v);
      this.sweepNoise(t, 0.26, 1450 * jitter, 280, 0.28 * v, 'lowpass', 0.7);
      this.sweepNoise(t + 0.01, 0.06, 2600, 1200, 0.12 * v, 'highpass', 1.2);
      // subtle mechanical pump snap
      this.tone(t + 0.14, 'square', 520, 310, 0.035, 0.035 * v);
    } else if (cat === 'smg') {
      // Fast crisp staccato pop
      this.sweepNoise(t, 0.055, 2500 * jitter, 850, 0.14 * v, 'bandpass', 1.3);
      this.tone(t, 'square', 280 * jitter, 98, 0.05, 0.08 * v, 1100);
    } else if (cat === 'heavy') {
      // Deep punchy rifle / minigun bark
      this.tone(t, 'sawtooth', 190 * jitter, 52, 0.09, 0.14 * v, 780);
      this.sweepNoise(t, 0.095, 1900 * jitter, 460, 0.19 * v, 'lowpass', 0.8);
    } else if (cat === 'sniper') {
      // Supersonic crack + resonant tail
      this.sweepNoise(t, 0.24, 3400 * jitter, 420, 0.24 * v, 'bandpass', 0.9);
      this.tone(t, 'sawtooth', 620 * jitter, 68, 0.19, 0.16 * v, 1800);
      this.tone(t, 'sine', 140, 36, 0.22, 0.2 * v);
    } else if (cat === 'assault') {
      // Tight assault crack
      this.sweepNoise(t, 0.085, 2100 * jitter, 520, 0.17 * v, 'bandpass', 1.1);
      this.tone(t, 'sawtooth', 260 * jitter, 76, 0.075, 0.11 * v, 1200);
    } else {
      // Pistol crisp snap
      this.sweepNoise(t, 0.075, 1950 * jitter, 620, 0.16 * v, 'bandpass', 1.2);
      this.tone(t, 'square', 235 * jitter, 74, 0.065, 0.095 * v, 1000);
    }
  }

  // ---------------- FOOTSTEPS (surface-aware synthesized steps) ----------------

  playFootstep(mapId: MapId, speedRatio = 1): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;

    this.stepToggle = !this.stepToggle;
    const t = ctx.currentTime;
    const alt = this.stepToggle ? 1.0 : 1.09;
    const jitter = 0.95 + Math.random() * 0.1;
    const v = Math.max(0.4, Math.min(1, speedRatio));

    if (mapId === 'bosque') {
      // Soft dirt / dry leaves crunch
      this.sweepNoise(t, 0.065, 980 * alt * jitter, 420, 0.055 * v, 'bandpass', 1.5);
      this.tone(t, 'sine', 78 * alt, 42, 0.05, 0.04 * v);
    } else if (mapId === 'hospital' || mapId === 'laboratorio') {
      // Crisp hard tile heel tap
      this.tone(t, 'triangle', 220 * alt * jitter, 88, 0.032, 0.038 * v);
      this.sweepNoise(t, 0.038, 2200 * alt, 1100, 0.034 * v, 'bandpass', 2.2);
    } else if (mapId === 'puerto') {
      // Hollow wooden dock / steel grate knock
      this.tone(t, 'triangle', 155 * alt * jitter, 64, 0.055, 0.058 * v);
      this.sweepNoise(t, 0.045, 720 * alt, 310, 0.042 * v, 'bandpass', 1.8);
    } else {
      // Plaza / Metro concrete asphalt boot step
      this.tone(t, 'sine', 95 * alt * jitter, 46, 0.045, 0.05 * v);
      this.sweepNoise(t, 0.05, 1150 * alt * jitter, 460, 0.044 * v, 'bandpass', 1.1);
    }
  }

  // ---------------- EXPLOSIONS (multi-layered sub-bass, blast & debris) ----------------

  playExplosion(volume = 1, intensity = 1): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;

    const t = ctx.currentTime;
    const v = Math.max(0.15, Math.min(1, volume));
    const scale = Math.max(0.75, Math.min(1.5, intensity));

    // 1. Sub-bass chest thump
    this.tone(t, 'sine', 120 * scale, 22, 0.48 * scale, 0.36 * v);
    // 2. Low-mid pressure punch
    this.tone(t, 'sawtooth', 145, 28, 0.38 * scale, 0.18 * v, 360);
    // 3. Sweeping broadband blast roar
    this.sweepNoise(t, 0.56 * scale, 1850, 120, 0.36 * v, 'lowpass', 0.65);
    // 4. Initial transient crack
    this.sweepNoise(t, 0.08, 3400, 900, 0.24 * v, 'bandpass', 1.0);
    // 5. Secondary debris crackle tail
    for (let i = 0; i < 3; i++) {
      const delay = 0.09 + i * 0.075 + Math.random() * 0.04;
      this.burstNoise(t + delay, 0.06, 1400 + Math.random() * 1400, 0.08 * v, 'highpass');
    }
  }

  // ---------------- ZOMBIE ROARS (formant-modulated guttural growls) ----------------

  playZombieRoar(kind: ZombieRoarKind = 'walker', volume = 0.7): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;

    const nowMs = performance.now();
    const minCooldown = kind === 'boss' ? 120 : 1200;
    if (nowMs - this.lastRoarAt < minCooldown) return;
    this.lastRoarAt = nowMs;

    const out = this.getOutput();
    if (!out) return;

    const t = ctx.currentTime;
    const v = Math.max(0.08, Math.min(1, volume));
    const jitter = 0.92 + Math.random() * 0.16;

    let baseFreq = 92 * jitter;
    let endFreq = 58 * jitter;
    let dur = 0.58;
    let lfoFreq = 22;
    let formantStart = 640;
    let formantEnd = 340;
    let breathGain = 0.07 * v;

    if (kind === 'runner') {
      baseFreq = 195 * jitter;
      endFreq = 112 * jitter;
      dur = 0.42;
      lfoFreq = 32;
      formantStart = 1280;
      formantEnd = 680;
      breathGain = 0.09 * v;
    } else if (kind === 'brute') {
      baseFreq = 64 * jitter;
      endFreq = 36 * jitter;
      dur = 0.85;
      lfoFreq = 15;
      formantStart = 420;
      formantEnd = 190;
      breathGain = 0.1 * v;
    } else if (kind === 'spitter') {
      baseFreq = 138 * jitter;
      endFreq = 82 * jitter;
      dur = 0.54;
      lfoFreq = 28;
      formantStart = 1040;
      formantEnd = 520;
      breathGain = 0.11 * v;
    } else if (kind === 'boss') {
      baseFreq = 58 * jitter;
      endFreq = 28 * jitter;
      dur = 1.15;
      lfoFreq = 13;
      formantStart = 540;
      formantEnd = 160;
      breathGain = 0.16 * v;
    }

    // Two slightly detuned sawtooth vocal cords through a resonant sweeping formant filter
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = kind === 'boss' ? 'sawtooth' : 'triangle';
    oscA.frequency.setValueAtTime(baseFreq, t);
    oscA.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    oscB.frequency.setValueAtTime(baseFreq * 1.045, t);
    oscB.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq * 0.96), t + dur);

    // Guttural LFO vibrating the pitch (rasp)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sawtooth';
    lfo.frequency.setValueAtTime(lfoFreq, t);
    lfoGain.gain.setValueAtTime(baseFreq * 0.22, t);
    lfo.connect(lfoGain);
    lfoGain.connect(oscA.frequency);
    lfoGain.connect(oscB.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.setValueAtTime(kind === 'boss' ? 3.2 : 2.6, t);
    formant.frequency.setValueAtTime(formantStart, t);
    formant.frequency.exponentialRampToValueAtTime(Math.max(120, formantEnd), t + dur);

    const env = ctx.createGain();
    const peak = (kind === 'boss' ? 0.28 : 0.16) * v;
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.055);
    env.gain.exponentialRampToValueAtTime(peak * 0.65, t + dur * 0.45);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    oscA.connect(formant);
    oscB.connect(formant);
    formant.connect(env);
    env.connect(out);

    oscA.start(t);
    oscB.start(t);
    lfo.start(t);
    oscA.stop(t + dur + 0.03);
    oscB.stop(t + dur + 0.03);
    lfo.stop(t + dur + 0.03);

    // Raspy breath / hiss layer
    this.sweepNoise(t, dur * 0.92, formantStart * 1.4, Math.max(220, formantEnd), breathGain, 'bandpass', 1.4);

    if (kind === 'boss') {
      // Sub-harmonic rumble under boss roar
      this.tone(t, 'sine', 72, 26, dur, 0.22 * v);
    }
  }

  playThunder(proximity = 0.7): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const prox = Math.max(0.15, Math.min(1, proximity));
    const now = ctx.currentTime;
    // Close strikes crack immediately; distant strikes roll in after a short atmospheric delay
    const delay = (1 - prox) * 0.85;
    const t = now + delay;
    const vol = 0.1 + prox * 0.22;

    if (prox > 0.55) {
      // Sharp overhead electric whip / crack
      this.sweepNoise(now + 0.02, 0.16, 4200, 680, 0.11 * prox, 'bandpass', 1.1);
      this.burstNoise(now + 0.03, 0.08, 2200, 0.09 * prox, 'highpass');
    }

    // Main thunder boom + cascading low roll
    this.sweepNoise(t, 1.15 + (1 - prox) * 0.85, 340 + prox * 280, 48, vol, 'lowpass', 0.85);
    this.tone(t, 'sine', 68 + prox * 16, 22, 1.05 + (1 - prox) * 0.5, vol * 0.78);
    // Secondary echo rumble tail
    this.sweepNoise(t + 0.34, 1.1, 210, 42, vol * 0.45, 'lowpass', 0.7);
  }

  playBossSpawn(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.playZombieRoar('boss', 1);
    const t = ctx.currentTime;
    this.tone(t, 'sawtooth', 98, 49, 0.72, 0.16, 420);
    this.tone(t + 0.18, 'square', 130, 58, 0.58, 0.09, 580);
  }

  playZombieDie(kind: ZombieType = 'walker', volume = 0.85): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;

    const nowMs = performance.now();
    if (nowMs - this.lastDieAt < 65) return;
    this.lastDieAt = nowMs;

    const t = ctx.currentTime;
    const v = Math.max(0.1, Math.min(1, volume));
    const base = kind === 'brute' ? 105 : kind === 'runner' ? 215 : kind === 'spitter' ? 175 : 145;
    this.tone(t, 'sawtooth', base + Math.random() * 28, 38, 0.18, 0.1 * v, 620);
    this.sweepNoise(t, 0.11, 780, 240, 0.09 * v, 'lowpass', 1.0);
  }

  // ---------------- OTHER GAME SFX ----------------

  playBoxSpin(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [330, 392, 494, 587, 659, 784].forEach((f, i) => {
      this.tone(t + i * 0.11, 'square', f, f * 1.05, 0.09, 0.07);
    });
  }

  playBoxWin(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(t + i * 0.08, 'square', f, f, 0.15, 0.12);
    });
  }

  playDefensePlace(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 'triangle', 180, 340, 0.07, 0.12);
    this.tone(t + 0.06, 'square', 460, 460, 0.05, 0.08);
  }

  playPlayerHurt(damage = 12, hpRatio = 1): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHurtAt < 70) return;
    this.lastHurtAt = nowMs;

    const t = ctx.currentTime;
    const heavy = damage >= 20 || hpRatio <= 0.35;
    const severity = Math.max(0.75, Math.min(1.45, damage / 14));

    // Body thump & low-mid impact crunch
    this.tone(t, 'sawtooth', 190 * (heavy ? 0.88 : 1), heavy ? 42 : 62, heavy ? 0.24 : 0.16, 0.18 * severity, heavy ? 900 : 1200);
    this.burstNoise(t, heavy ? 0.16 : 0.11, heavy ? 420 : 320, 0.16 * severity, 'lowpass');

    if (heavy) {
      // Deep sub-bass slam + metallic shock ring when absorbing heavy / critical damage
      this.tone(t, 'sine', 120, 32, 0.32, 0.24 * Math.min(1.25, severity));
      this.sweepNoise(t + 0.01, 0.12, 2400, 680, 0.1, 'bandpass', 1.8);
      if (hpRatio <= 0.28) {
        // Subtle high stress ring when close to going down
        this.tone(t + 0.04, 'sine', 2180, 1980, 0.34, 0.024);
      }
    }
  }

  playCriticalDamageAlert(severity = 1): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastCritAlertAt < 650) return;
    this.lastCritAlertAt = nowMs;

    const t = ctx.currentTime;
    const s = Math.max(0.85, Math.min(1.35, severity));
    // Tactical double-pulse radar/ECG warning klaxon
    [0, 0.11].forEach((offset, i) => {
      const f = i === 0 ? 880 * s : 1174.66 * s;
      this.tone(t + offset, 'square', f, f * 0.94, 0.075, 0.075, 2400);
      this.tone(t + offset, 'triangle', f * 0.5, f * 0.5, 0.08, 0.05);
    });
    // Urgent downward tactical filter ping
    this.sweepNoise(t, 0.18, 3200, 920, 0.055, 'bandpass', 2.4);
  }

  playHeartbeat(urgency = 0.5): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHeartbeatAt < 260) return;
    this.lastHeartbeatAt = nowMs;

    const t = ctx.currentTime;
    const u = Math.max(0.25, Math.min(1, urgency));
    const gain = 0.12 + u * 0.14;
    // Lub (stronger, lower)
    this.tone(t, 'sine', 64 + u * 10, 34, 0.12, gain, 180);
    this.tone(t, 'triangle', 76, 40, 0.09, gain * 0.45, 220);
    // Dub (slightly higher, softer)
    this.tone(t + 0.16, 'sine', 78 + u * 12, 42, 0.1, gain * 0.72, 200);
  }

  playPlayerDown(isLocal = true): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const v = isLocal ? 1 : 0.65;
    // Heavy collapse impact + descending SOS beacon
    this.tone(t, 'sawtooth', 165, 42, 0.34, 0.2 * v, 680);
    this.tone(t, 'sine', 110, 28, 0.42, 0.22 * v);
    [659.25, 493.88, 392].forEach((f, idx) => {
      this.tone(t + 0.14 + idx * 0.11, 'square', f, f * 0.96, 0.09, 0.075 * v, 2100);
    });
  }

  playLowAmmoClick(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLowAmmoAt < 90) return;
    this.lastLowAmmoAt = nowMs;
    const t = ctx.currentTime;
    this.tone(t, 'triangle', 1240, 620, 0.032, 0.055);
    this.burstNoise(t, 0.025, 3600, 0.045, 'highpass');
  }

  playReload(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 'square', 420, 340, 0.05, 0.08);
    this.tone(t + 0.08, 'square', 680, 760, 0.05, 0.08);
  }

  playDash(): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    this.sweepNoise(ctx.currentTime, 0.15, 1600, 480, 0.12, 'bandpass', 1.2);
  }

  playPickup(): void {
    this.playPickupKind();
  }

  playPickupKind(kind?: 'medkit' | 'ammo' | 'emp'): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    if (kind === 'medkit') {
      // Warm soothing healing triad
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this.tone(t + i * 0.055, 'triangle', f, f * 1.01, 0.14, 0.1);
      });
    } else if (kind === 'ammo') {
      // Crisp metallic rack & lock-in chime
      this.tone(t, 'square', 320, 260, 0.045, 0.08, 1600);
      this.tone(t + 0.055, 'square', 640, 780, 0.06, 0.085, 2200);
      this.burstNoise(t + 0.02, 0.035, 3200, 0.05, 'highpass');
    } else if (kind === 'emp') {
      // High-tech electric charge chime
      this.tone(t, 'sawtooth', 520, 1040, 0.14, 0.08, 2800);
      this.tone(t + 0.06, 'triangle', 1046.5, 1567.98, 0.16, 0.09);
    } else {
      this.tone(t, 'square', 523.25, 523.25, 0.06, 0.09);
      this.tone(t + 0.06, 'square', 659.25, 659.25, 0.06, 0.09);
      this.tone(t + 0.12, 'square', 783.99, 783.99, 0.09, 0.1);
    }
  }

  playBossKillFanfare(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Heavy synthwave brass power chord + triumphant ascending stab
    this.tone(t, 'sine', 98, 49, 0.55, 0.24);
    [196, 246.94, 293.66].forEach((f) => {
      this.tone(t + 0.06, 'sawtooth', f, f * 1.005, 0.45, 0.07, 1400);
    });
    [392, 493.88, 587.33, 783.99].forEach((f, i) => {
      this.tone(t + 0.16 + i * 0.07, 'square', f, f * 1.005, 0.18, 0.085, 2600);
    });
  }

  playCountdownTick(isFinal = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const f = isFinal ? 1046.5 : 659.25;
    this.tone(t, 'triangle', f, f * (isFinal ? 1.04 : 0.98), isFinal ? 0.16 : 0.08, isFinal ? 0.11 : 0.07);
    if (isFinal) {
      this.tone(t, 'square', 523.25, 523.25, 0.12, 0.05, 1800);
    }
  }

  playMutationAlarm(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Dramatic sci-fi siren sweep for global mutations / special horde events
    [0, 0.26].forEach((offset) => {
      this.tone(t + offset, 'sawtooth', 320, 760, 0.22, 0.1, 1800);
      this.tone(t + offset + 0.04, 'square', 240, 560, 0.18, 0.065, 2000);
    });
    this.sweepNoise(t, 0.42, 2600, 620, 0.08, 'bandpass', 2.6);
  }

  playRevive(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
      this.tone(t + i * 0.07, 'triangle', freq, freq, 0.11, 0.12);
    });
  }

  playEmp(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 'sawtooth', 880, 55, 0.42, 0.2);
    this.sweepNoise(t, 0.35, 2200, 380, 0.2, 'bandpass', 1.4);
  }

  playWaveStart(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 'sawtooth', 110, 146.83, 0.3, 0.12);
    this.tone(t + 0.25, 'square', 220, 220, 0.25, 0.1);
  }

  playWaveClear(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [330, 392, 494, 659].forEach((f, idx) => {
      this.tone(t + idx * 0.09, 'square', f, f, 0.14, 0.08);
    });
  }

  playExtractionAlert(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [520, 780, 520, 780].forEach((f, i) => {
      this.tone(t + i * 0.16, 'square', f, f, 0.13, 0.11);
    });
  }

  playVictory(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(t + i * 0.12, 'square', f, f, 0.22, 0.12);
    });
  }

  playAchievementUnlock(rarity: 'bronce' | 'plata' | 'oro' | 'platino' = 'oro'): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (rarity === 'bronce') {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this.tone(t + i * 0.06, 'square', f, f * 1.005, 0.12, 0.085, 2200);
      });
      this.tone(t + 0.18, 'triangle', 880, 880, 0.22, 0.08);
    } else if (rarity === 'plata') {
      [523.25, 659.25, 783.99, 1046.5, 1174.66].forEach((f, i) => {
        this.tone(t + i * 0.058, i % 2 === 0 ? 'square' : 'triangle', f, f * 1.008, 0.15, 0.095);
      });
      this.tone(t + 0.24, 'triangle', 1567.98, 1567.98, 0.24, 0.055);
    } else if (rarity === 'platino') {
      // Epic crystalline platinum fanfare with sub punch and octave shimmer
      this.tone(t, 'sine', 130.81, 65.41, 0.26, 0.16);
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
      notes.forEach((f, i) => {
        this.tone(t + i * 0.055, i % 2 === 0 ? 'square' : 'triangle', f, f * 1.008, 0.2, 0.09);
        if (i >= 3) {
          this.tone(t + i * 0.055 + 0.02, 'triangle', f * 1.5, f * 1.5, 0.16, 0.035);
        }
      });
      // Final shimmering chord
      const cStart = t + 0.38;
      [1046.5, 1318.5, 1567.98, 2093].forEach((f) => {
        this.tone(cStart, 'triangle', f, f * 1.004, 0.55, 0.06);
      });
      this.sweepNoise(cStart, 0.28, 5200, 1800, 0.035, 'highpass', 1.4);
    } else {
      // Gold triumphant retro fanfare
      this.tone(t, 'sine', 146.83, 73.42, 0.18, 0.11);
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        this.tone(t + i * 0.06, i % 2 === 0 ? 'square' : 'triangle', f, f * 1.01, 0.16, 0.1);
      });
      this.tone(t + 0.32, 'triangle', 1046.5, 1046.5, 0.32, 0.06);
      this.tone(t + 0.32, 'triangle', 1567.98, 1567.98, 0.32, 0.05);
    }
  }

  playRewardClaim(big = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Crisp retro coin / cash ping
    this.tone(t, 'square', 987.77, 987.77, 0.055, 0.085);
    this.tone(t + 0.055, 'square', 1318.51, 1318.51, 0.14, 0.095);

    if (big) {
      // Claim-all celebratory cascade
      this.tone(t, 'sine', 130.81, 65.41, 0.22, 0.13);
      [783.99, 987.77, 1174.66, 1567.98, 1975.53].forEach((f, i) => {
        this.tone(t + 0.07 + i * 0.048, 'triangle', f, f * 1.005, 0.22, 0.08);
      });
      this.sweepNoise(t + 0.12, 0.22, 4800, 1900, 0.035, 'highpass', 1.6);
    } else {
      // Gentle sparkle tail
      this.tone(t + 0.1, 'triangle', 1567.98, 1567.98, 0.14, 0.045);
      this.tone(t + 0.15, 'triangle', 2093, 2093, 0.16, 0.035);
    }
  }

  playLevelUp(level = 2): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const isMilestone = level > 0 && level % 5 === 0;

    // 1. Warm sub-bass impact punch
    this.tone(t, 'sine', isMilestone ? 164.81 : 146.83, 55, 0.34, isMilestone ? 0.22 : 0.17);

    // 2. Classic ascending heroic 16-bit fanfare (D major arpeggio)
    const seq = isMilestone
      ? [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66, 1479.98]
      : [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66];

    seq.forEach((f, i) => {
      const delay = i * 0.068;
      this.tone(t + delay, 'square', f, f * 1.006, 0.16, 0.09, 2800);
      this.tone(t + delay, 'triangle', f * 0.5, f * 0.5, 0.14, 0.055);
    });

    // 3. Triumphant sustained final chord + sparkle shimmer
    const chordAt = t + seq.length * 0.068;
    const chord = isMilestone
      ? [587.33, 739.99, 880, 1174.66, 1479.98, 1760]
      : [587.33, 739.99, 880, 1174.66];
    chord.forEach((f, idx) => {
      this.tone(chordAt, idx % 2 === 0 ? 'triangle' : 'square', f, f * 1.004, isMilestone ? 0.78 : 0.58, 0.065, 3200);
    });

    // 4. Twinkling star chime cascade
    [1760, 2349.32, 2959.96].forEach((f, i) => {
      this.tone(chordAt + 0.08 + i * 0.075, 'triangle', f, f, 0.24, isMilestone ? 0.045 : 0.032);
    });
    this.sweepNoise(chordAt, 0.35, 6200, 1800, isMilestone ? 0.045 : 0.03, 'highpass', 1.5);
  }

  playStreakModActivate(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Punchy electric overdrive chord + rising sweep
    this.tone(t, 'sawtooth', 110, 440, 0.24, 0.14, 1800);
    this.tone(t + 0.04, 'square', 220, 880, 0.22, 0.09, 2600);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(t + 0.12 + i * 0.04, 'triangle', f, f * 1.02, 0.22, 0.085);
    });
    this.sweepNoise(t + 0.08, 0.26, 3600, 1100, 0.06, 'bandpass', 1.8);
  }

  playGameOver(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [220, 196, 174.6, 130.8].forEach((f, idx) => {
      this.tone(t + idx * 0.18, 'sawtooth', f, f * 0.92, 0.24, 0.11);
    });
  }

  playCritHit(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastCritAt < 55) return;
    this.lastCritAt = nowMs;
    const t = ctx.currentTime;
    // Crisp high-energy metallic critical ping
    this.tone(t, 'square', 1396.91, 1864.66, 0.055, 0.065);
    this.tone(t + 0.028, 'triangle', 2093, 2793.83, 0.11, 0.07);
    this.burstNoise(t, 0.04, 4200, 0.045, 'highpass');
  }

  playDialogueBlip(pitch = 1): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBlipAt < 48) return;
    this.lastBlipAt = nowMs;
    const t = ctx.currentTime;
    const base = Math.max(120, Math.min(720, 320 * pitch * (0.94 + Math.random() * 0.12)));
    this.tone(t, 'square', base, base * 1.04, 0.032, 0.032, 1800);
  }

  playRicochet(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastRicochetAt < 65) return;
    this.lastRicochetAt = nowMs;
    const t = ctx.currentTime;
    const f = 1480 + Math.random() * 320;
    this.tone(t, 'triangle', f, f * 0.55, 0.11, 0.08);
    this.tone(t + 0.015, 'square', f * 1.45, f * 0.9, 0.06, 0.045, 3600);
  }

  playElectricPulse(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastZapAt < 90) return;
    this.lastZapAt = nowMs;
    const t = ctx.currentTime;
    this.tone(t, 'sawtooth', 920, 220, 0.14, 0.085, 2800);
    this.tone(t + 0.03, 'square', 640, 180, 0.11, 0.06, 2400);
    this.sweepNoise(t, 0.16, 4200, 900, 0.065, 'bandpass', 2.2);
  }

  playMutationDie(mutation: EliteMutation): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastMutationDieAt < 90) return;
    this.lastMutationDieAt = nowMs;
    const t = ctx.currentTime;
    switch (mutation) {
      case 'reflective':
        // Crisp shattering glass/mirror chord
        this.tone(t, 'triangle', 1760, 1180, 0.14, 0.08);
        this.tone(t + 0.025, 'square', 2349, 1568, 0.11, 0.045, 4800);
        this.tone(t + 0.055, 'triangle', 1320, 740, 0.16, 0.065);
        this.sweepNoise(t, 0.14, 6000, 2200, 0.06, 'highpass', 1.4);
        break;
      case 'invisible':
        // Spectral fading shimmer
        this.tone(t, 'sine', 660, 190, 0.28, 0.09);
        this.tone(t + 0.04, 'triangle', 990, 260, 0.22, 0.055);
        this.sweepNoise(t, 0.22, 2400, 520, 0.05, 'bandpass', 2.4);
        break;
      case 'toxic':
        // Acid pop + hiss
        this.tone(t, 'sawtooth', 320, 95, 0.18, 0.07, 1100);
        this.sweepNoise(t + 0.02, 0.26, 2600, 680, 0.085, 'bandpass', 1.9);
        this.tone(t + 0.09, 'sine', 420, 180, 0.1, 0.045);
        break;
      case 'vampiric':
        // Dark crimson resonant dissipate
        this.tone(t, 'sawtooth', 440, 145, 0.26, 0.08, 1300);
        this.tone(t + 0.04, 'triangle', 554, 185, 0.24, 0.065);
        this.tone(t + 0.08, 'sine', 220, 92, 0.28, 0.085);
        break;
      case 'electric':
        // High-voltage discharge snap
        this.tone(t, 'sawtooth', 1240, 180, 0.18, 0.095, 3600);
        this.tone(t + 0.035, 'square', 880, 240, 0.14, 0.07, 3200);
        this.sweepNoise(t, 0.2, 5200, 1100, 0.08, 'bandpass', 2.5);
        break;
      case 'explosive':
        // Sharp ignition burst accent
        this.tone(t, 'square', 520, 110, 0.12, 0.07, 2200);
        this.sweepNoise(t, 0.18, 3000, 400, 0.09, 'lowpass', 1.2);
        break;
    }
  }

  setMusicMode(mode: MusicMode): void {
    this.music.setMode(mode);
  }

  getMusicMode(): MusicMode {
    return this.music.getMode();
  }

  startMusic(mode?: MusicMode): void {
    this.wantsMusic = true;
    if (mode) this.music.setMode(mode);
    if (this.muted) return;
    if (this.ctx && this.noiseBuffer && this.getOutput()) {
      this.music.attach(this.ctx, this.getOutput()!, this.noiseBuffer);
      this.music.start();
    }
  }

  stopMusic(): void {
    this.wantsMusic = false;
    this.music.stop();
  }

  // ---------------- LOW-LEVEL SYNTHESIS HELPERS ----------------

  private tone(
    startTime: number,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainVal: number,
    lowpassFreq?: number
  ): void {
    const out = this.getOutput();
    if (!this.ctx || !out) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (startFreq !== endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    if (lowpassFreq) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpassFreq;
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(out);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private burstNoise(
    startTime: number,
    duration: number,
    freq: number,
    gainVal: number,
    filterType: BiquadFilterType
  ): void {
    const out = this.getOutput();
    if (!this.ctx || !this.noiseBuffer || !out) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, startTime);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  private sweepNoise(
    startTime: number,
    duration: number,
    startFreq: number,
    endFreq: number,
    gainVal: number,
    filterType: BiquadFilterType,
    q = 1.0
  ): void {
    const out = this.getOutput();
    if (!this.ctx || !this.noiseBuffer || !out) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(startFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }
}

export const retroAudio = new RetroAudioEngine();
