export type MusicMode = 'explore' | 'horde' | 'boss' | 'extraction';

// MIDI note number -> frequency in Hz
function m2f(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface TrackPattern {
  bpm: number;
  bassRoot: number[]; // 4 bars (16th-step chord roots in MIDI)
  bassPattern: (number | null)[]; // 16 steps: semitone offset from root
  leadNotes: (number | null)[]; // 64 steps (4 bars): MIDI note or null
  arpNotes: number[][]; // 4 bars: triad/7th semitone offsets from root
  padChords: number[][]; // 4 bars: chord MIDI notes
  kickSteps: number[]; // 16 steps
  snareSteps: number[]; // 16 steps
  hatSteps: number[]; // 16 steps
  intensity: number;
}

const TRACKS: Record<MusicMode, TrackPattern> = {
  // 1. Exploración / Intermisión — Atmospheric moody nocturnal synthwave (D minor, 96 BPM)
  explore: {
    bpm: 96,
    bassRoot: [38, 34, 36, 33], // D2, Bb1, C2, A1
    bassPattern: [0, null, 0, null, 12, null, 0, null, 0, null, 7, null, 12, null, 7, null],
    padChords: [
      [50, 53, 57, 64], // Dm9
      [46, 50, 53, 57], // Bbmaj7
      [48, 52, 55, 60], // C
      [45, 48, 52, 55], // Am7
    ],
    arpNotes: [
      [0, 7, 12, 15],
      [0, 7, 11, 14],
      [0, 4, 7, 12],
      [0, 3, 7, 10],
    ],
    leadNotes: [
      // Bar 1
      69, null, null, null, 65, null, null, null, 64, null, 62, null, null, null, 60, null,
      // Bar 2
      62, null, null, null, 65, null, null, null, 69, null, null, null, 67, null, null, null,
      // Bar 3
      67, null, null, null, 64, null, null, null, 60, null, 62, null, 64, null, null, null,
      // Bar 4
      62, null, null, null, 60, null, null, null, 57, null, null, null, null, null, null, null,
    ],
    kickSteps: [0, 8],
    snareSteps: [12],
    hatSteps: [2, 6, 10, 14],
    intensity: 0.65,
  },

  // 2. Combate contra hordas — Driving 80s darksynth chiptune (D minor, 126 BPM)
  horde: {
    bpm: 126,
    bassRoot: [38, 34, 31, 33], // D2, Bb1, G1, A1
    bassPattern: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 7, 10, 12],
    padChords: [
      [50, 53, 57],
      [46, 50, 53],
      [43, 46, 50],
      [45, 49, 52],
    ],
    arpNotes: [
      [0, 3, 7, 12, 7, 3],
      [0, 4, 7, 12, 7, 4],
      [0, 3, 7, 12, 7, 3],
      [0, 4, 7, 12, 7, 4],
    ],
    leadNotes: [
      // Bar 1 (Dm)
      74, null, 74, 77, 76, null, 74, null, 69, null, 72, 74, 76, null, 74, null,
      // Bar 2 (Bb)
      70, null, 70, 74, 72, null, 70, null, 65, null, 69, 70, 72, null, 70, null,
      // Bar 3 (Gm)
      67, null, 67, 70, 69, null, 67, null, 62, null, 65, 67, 70, null, 69, null,
      // Bar 4 (A)
      69, null, 73, null, 76, null, 73, 69, 74, null, 76, null, 73, null, 69, null,
    ],
    kickSteps: [0, 4, 8, 12],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14, 15],
    intensity: 0.9,
  },

  // 3. Pelea contra Jefes — Aggressive industrial boss chiptune (E Phrygian, 142 BPM)
  boss: {
    bpm: 142,
    bassRoot: [40, 41, 38, 35], // E2, F2, D2, B1
    bassPattern: [0, 12, 0, 0, 12, 0, 0, 12, 0, 12, 0, 0, 7, 0, 12, 1],
    padChords: [
      [52, 55, 59],
      [53, 56, 60],
      [50, 53, 57],
      [47, 51, 54],
    ],
    arpNotes: [
      [0, 1, 7, 12, 13, 7],
      [0, 4, 7, 12, 16, 7],
      [0, 3, 7, 10, 12, 7],
      [0, 4, 7, 11, 12, 7],
    ],
    leadNotes: [
      // Bar 1 (E Phrygian tension)
      76, 76, null, 77, 76, null, 72, 71, 76, null, 79, 77, 76, 72, 71, null,
      // Bar 2 (F)
      77, 77, null, 79, 77, null, 76, 72, 77, null, 80, 79, 77, 74, 72, null,
      // Bar 3 (D)
      74, 74, null, 76, 74, null, 71, 69, 74, null, 77, 76, 74, 72, 71, null,
      // Bar 4 (B climb)
      71, 75, 79, 75, 71, 75, 79, 83, 82, 79, 76, 75, 71, 75, 76, 79,
    ],
    kickSteps: [0, 2, 4, 6, 8, 10, 12, 14],
    snareSteps: [4, 12, 15],
    hatSteps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    intensity: 1.0,
  },

  // 4. Extracción — Heroic high-adrenaline escape synthwave (D minor -> F, 134 BPM)
  extraction: {
    bpm: 134,
    bassRoot: [38, 41, 36, 43], // D2, F2, C2, G2
    bassPattern: [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 0, 12, 10, 7],
    padChords: [
      [50, 53, 57, 62],
      [53, 57, 60, 65],
      [48, 52, 55, 60],
      [55, 59, 62, 67],
    ],
    arpNotes: [
      [0, 3, 7, 12, 15, 12],
      [0, 4, 7, 12, 16, 12],
      [0, 4, 7, 12, 16, 12],
      [0, 4, 7, 12, 14, 12],
    ],
    leadNotes: [
      // Bar 1
      74, null, 77, null, 81, null, 77, 74, 76, null, 74, null, 72, null, 74, null,
      // Bar 2
      77, null, 81, null, 84, null, 81, 77, 79, null, 77, null, 76, null, 72, null,
      // Bar 3
      76, null, 79, null, 84, null, 79, 76, 77, null, 76, null, 72, null, 69, null,
      // Bar 4
      79, null, 83, null, 86, null, 83, 79, 81, null, 79, null, 77, null, 76, null,
    ],
    kickSteps: [0, 4, 8, 12, 14],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15],
    intensity: 0.96,
  },
};

export class SynthwaveMusicEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicBus: GainNode | null = null;
  private timer: number | null = null;
  private mode: MusicMode = 'explore';
  private pendingMode: MusicMode | null = null;
  private step = 0;
  private nextNoteTime = 0;
  private playing = false;
  private volume = 0.24;

  attach(ctx: AudioContext, output: AudioNode, noiseBuffer: AudioBuffer): void {
    if (this.ctx === ctx && this.musicBus) return;
    this.ctx = ctx;
    this.noiseBuffer = noiseBuffer;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(this.volume, ctx.currentTime);
    bus.connect(output);
    this.musicBus = bus;
  }

  getMode(): MusicMode {
    return this.mode;
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(0.6, vol));
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  setMode(next: MusicMode): void {
    if (next === this.mode) {
      this.pendingMode = null;
      return;
    }
    if (!this.playing) {
      this.mode = next;
      return;
    }
    // Boss & extraction jump immediately on the next bar-half for instant tension; explore waits for bar end
    if (next === 'boss' || next === 'extraction') {
      this.mode = next;
      this.pendingMode = null;
      this.step = 0;
    } else {
      this.pendingMode = next;
    }
  }

  start(): void {
    if (this.playing || !this.ctx || !this.musicBus) return;
    this.playing = true;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => this.scheduler(), 35);
  }

  stop(): void {
    this.playing = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private scheduler(): void {
    if (!this.playing || !this.ctx || !this.musicBus || this.ctx.state !== 'running') return;
    const lookAhead = 0.14;
    if (this.nextNoteTime < this.ctx.currentTime - 0.1) {
      this.nextNoteTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      // Smoothly transition pending mode on bar boundaries
      if (this.pendingMode && this.step % 16 === 0) {
        this.mode = this.pendingMode;
        this.pendingMode = null;
        this.step = 0;
      }

      const track = TRACKS[this.mode];
      const stepDur = 60 / track.bpm / 4; // 16th note
      this.scheduleStep(track, this.step, this.nextNoteTime, stepDur);

      this.nextNoteTime += stepDur;
      this.step = (this.step + 1) % 64;
    }
  }

  private scheduleStep(track: TrackPattern, step: number, t: number, stepDur: number): void {
    const stepInBar = step % 16;
    const bar = Math.floor(step / 16) % 4;
    const root = track.bassRoot[bar];
    const inten = track.intensity;

    // 1. Analog Pad Chord (triggered once per bar)
    if (stepInBar === 0) {
      const chord = track.padChords[bar];
      for (const note of chord) {
        this.schedulePad(m2f(note), t, stepDur * 16, 0.048 * inten);
      }
    }

    // 2. Pulsing Synthwave Sawtooth Bassline
    const bassOff = track.bassPattern[stepInBar];
    if (bassOff !== null) {
      const freq = m2f(root + bassOff);
      const cutBase = this.mode === 'boss' ? 980 : this.mode === 'explore' ? 420 : 680;
      this.scheduleBass(freq, t, stepDur * 0.92, (this.mode === 'explore' ? 0.13 : 0.17) * inten, cutBase);
    }

    // 3. Shimmering Chiptune Arpeggio
    const arpArr = track.arpNotes[bar];
    const arpPlay = this.mode === 'explore' ? stepInBar % 2 === 0 : true;
    if (arpPlay) {
      const arpNote = root + 24 + arpArr[step % arpArr.length];
      this.scheduleArp(m2f(arpNote), t, stepDur * (this.mode === 'explore' ? 1.5 : 0.72), (this.mode === 'explore' ? 0.048 : 0.042) * inten);
    }

    // 4. Melody Lead (chiptune pulse/square + subtle detuned saw layer in boss/horde)
    const leadNote = track.leadNotes[step];
    if (leadNote !== null) {
      const dur = this.mode === 'explore' ? stepDur * 3.2 : stepDur * 1.6;
      const gain = (this.mode === 'boss' ? 0.095 : this.mode === 'explore' ? 0.07 : 0.08) * inten;
      this.scheduleLead(m2f(leadNote), t, dur, gain, this.mode === 'boss');
    }

    // 5. Punchy Retro Drums (Kick, Gated 80s Snare, Hi-hat)
    if (track.kickSteps.includes(stepInBar)) {
      this.scheduleKick(t, this.mode === 'boss' ? 0.28 : this.mode === 'explore' ? 0.16 : 0.24);
    }
    if (track.snareSteps.includes(stepInBar)) {
      this.scheduleSnare(t, this.mode === 'boss' ? 0.22 : this.mode === 'explore' ? 0.11 : 0.19);
    } else if (this.mode === 'boss' && bar === 3 && stepInBar >= 13) {
      // Snare fill at end of 4th boss bar
      this.scheduleSnare(t, 0.13);
    }
    if (track.hatSteps.includes(stepInBar)) {
      const accent = stepInBar % 4 === 2 ? 1.35 : 0.8;
      this.scheduleHat(t, (this.mode === 'explore' ? 0.032 : 0.045) * accent * inten, stepInBar % 4 === 2 && this.mode !== 'explore');
    }
  }

  private scheduleBass(freq: number, t: number, dur: number, gainVal: number, cutoff: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.6, t);
    filter.frequency.setValueAtTime(cutoff * 2.1, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(110, cutoff * 0.45), t + dur);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private schedulePad(freq: number, t: number, dur: number, gainVal: number): void {
    if (!this.ctx || !this.musicBus) return;
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.mode === 'explore' ? 760 : 980, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + dur * 0.16);
    gain.gain.setValueAtTime(gainVal * 0.85, t + dur * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    for (const detune of [-7, 7]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.setValueAtTime(detune, t);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }

    filter.connect(gain);
    gain.connect(this.musicBus);
  }

  private scheduleArp(freq: number, t: number, dur: number, gainVal: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = this.mode === 'explore' ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, t);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private scheduleLead(freq: number, t: number, dur: number, gainVal: number, gritty: boolean): void {
    if (!this.ctx || !this.musicBus) return;
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(gritty ? 3200 : 2600, t);
    filter.frequency.exponentialRampToValueAtTime(1100, t + dur);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainVal, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    const oscA = this.ctx.createOscillator();
    oscA.type = gritty ? 'sawtooth' : 'square';
    oscA.frequency.setValueAtTime(freq, t);
    oscA.connect(filter);
    oscA.start(t);
    oscA.stop(t + dur + 0.03);

    const oscB = this.ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(freq * (gritty ? 1.006 : 2), t);
    oscB.detune.setValueAtTime(gritty ? 9 : 0, t);
    const gB = this.ctx.createGain();
    gB.gain.setValueAtTime(gritty ? 0.65 : 0.25, t);
    oscB.connect(gB);
    gB.connect(filter);
    oscB.start(t);
    oscB.stop(t + dur + 0.03);

    filter.connect(gain);
    gain.connect(this.musicBus);
  }

  private scheduleKick(t: number, gainVal: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.13);
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  private scheduleSnare(t: number, gainVal: number): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    // Gated 80s synthwave noise burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750, t);
    filter.Q.setValueAtTime(0.85, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.start(t);
    src.stop(t + 0.17);

    // Body thump
    const body = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, t);
    body.frequency.exponentialRampToValueAtTime(88, t + 0.08);
    bg.gain.setValueAtTime(gainVal * 0.55, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    body.connect(bg);
    bg.connect(this.musicBus);
    body.start(t);
    body.stop(t + 0.1);
  }

  private scheduleHat(t: number, gainVal: number, open: boolean): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, t);
    const gain = this.ctx.createGain();
    const dur = open ? 0.095 : 0.036;
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.start(t);
    src.stop(t + dur + 0.01);
  }
}
