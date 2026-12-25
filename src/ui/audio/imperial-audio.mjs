/**
 * Layer 4a Song-Ming Yayue (宋明雅乐) Procedural Audio & Physical Foley Engine
 * Zero external dependencies — pure Web Audio API synthesis with silent headless Node fallback.
 *
 * Bundle safety (DSH build.mjs):
 * - Zero cross-layer imports.
 * - All top-level symbols use the `IMPERIAL_AUDIO_` prefix or live inside `createImperialAudioEngine`.
 * - Inline `export const` / `export function` only.
 */

export const IMPERIAL_AUDIO_MOODS = Object.freeze({
  MAP: 'map',
  COURT: 'court',
  SHADOW: 'shadow',
  PALACE: 'palace',
  WAR: 'war',
  GARDEN: 'garden',
  NIGHT_STREET: 'night_street',
});

export const IMPERIAL_AUDIO_SFX = Object.freeze([
  'seal',
  'scroll',
  'brush',
  'abacus',
  'bell',
  'drum',
  'whisper',
  'click',
  'goblet',
  'lantern',
  'bloom',
]);

const IMPERIAL_AUDIO_SCREEN_TO_MOOD = Object.freeze({
  map: 'map',
  ink_map: 'map',
  chronicle_codex: 'map',
  setup: 'map',
  court: 'court',
  morning_court: 'court',
  imperial_desk: 'court',
  cabinet_court: 'court',
  court_debate: 'court',
  fiscal_reforms: 'court',
  shadow: 'shadow',
  espionage_web: 'shadow',
  alchemy_stargaze: 'shadow',
  palace: 'palace',
  harem_clan: 'palace',
  harem_night: 'palace',
  stage_audience: 'palace',
  war: 'war',
  military_frontier: 'war',
  leopard_house: 'war',
  garden: 'garden',
  after_court: 'garden',
  dawn_wake: 'garden',
  midday_rest: 'garden',
  imperial_garden: 'garden',
  study_arts: 'garden',
  night_street: 'night_street',
  ai_theater: 'night_street',
  palace_night: 'night_street',
  incognito_beijing: 'night_street',
  private_banquet: 'night_street',
});

const IMPERIAL_AUDIO_SFX_ALIASES = Object.freeze({
  seal: 'seal',
  stamp: 'seal',
  jade_seal: 'seal',
  scroll: 'scroll',
  page: 'scroll',
  paper: 'scroll',
  brush: 'brush',
  ink: 'brush',
  abacus: 'abacus',
  bead: 'abacus',
  bell: 'bell',
  chime: 'bell',
  gong: 'bell',
  drum: 'drum',
  war_drum: 'drum',
  whisper: 'whisper',
  secret: 'whisper',
  bamboo: 'whisper',
  click: 'click',
  jade: 'click',
  tap: 'click',
  goblet: 'goblet',
  cup: 'goblet',
  teacup: 'goblet',
  wine: 'goblet',
  toast: 'goblet',
  lantern: 'lantern',
  lamp: 'lantern',
  tassel: 'lantern',
  candle: 'lantern',
  bloom: 'bloom',
  petal: 'bloom',
  blossom: 'bloom',
  flower: 'bloom',
});

// Traditional Ming Guqin Zhengdiao & Modal Extensions (C/F/G/A/D Pentatonic)
const IMPERIAL_AUDIO_NOTES = Object.freeze({
  C2: 65.41,
  D2: 73.42,
  Eb2: 77.78,
  E2: 82.41,
  F2: 87.31,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
});

const IMPERIAL_AUDIO_MOOD_CONFIGS = Object.freeze({
  map: Object.freeze({
    // 千里山河舆图 / 实录：辽阔苍茫古琴 + 幽微山风 + 远景洞箫
    droneHz: IMPERIAL_AUDIO_NOTES.C2,
    droneGain: 0.045,
    windFreq: 340,
    windQ: 2.2,
    windGain: 0.042,
    windSweepHz: 0.09,
    windSweepDepth: 95,
    phraseMinMs: 2600,
    phraseMaxMs: 4400,
    scale: [
      IMPERIAL_AUDIO_NOTES.C3,
      IMPERIAL_AUDIO_NOTES.D3,
      IMPERIAL_AUDIO_NOTES.F3,
      IMPERIAL_AUDIO_NOTES.G3,
      IMPERIAL_AUDIO_NOTES.A3,
      IMPERIAL_AUDIO_NOTES.C4,
      IMPERIAL_AUDIO_NOTES.D4,
      IMPERIAL_AUDIO_NOTES.F4,
      IMPERIAL_AUDIO_NOTES.G4,
    ],
    bass: [IMPERIAL_AUDIO_NOTES.C2, IMPERIAL_AUDIO_NOTES.G2, IMPERIAL_AUDIO_NOTES.F2, IMPERIAL_AUDIO_NOTES.D2],
    motifs: [
      [0, 3, 5, 4, 3],
      [5, 6, 8, 6, 5, 3],
      [2, 3, 5, 6, 4],
      [3, 5, 4, 2, 0],
    ],
    harmonicChance: 0.36,
    xiaoChance: 0.38,
    bellChance: 0.14,
    drumCadence: false,
    guqinTone: 'open',
  }),
  court: Object.freeze({
    // 御案 / 奉天殿 / 金銮廷议：庄肃礼乐编钟 + 低沉古琴
    droneHz: IMPERIAL_AUDIO_NOTES.F2,
    droneGain: 0.052,
    windFreq: 210,
    windQ: 3.1,
    windGain: 0.014,
    windSweepHz: 0.05,
    windSweepDepth: 35,
    phraseMinMs: 3100,
    phraseMaxMs: 4900,
    scale: [
      IMPERIAL_AUDIO_NOTES.F2,
      IMPERIAL_AUDIO_NOTES.G2,
      IMPERIAL_AUDIO_NOTES.A2,
      IMPERIAL_AUDIO_NOTES.C3,
      IMPERIAL_AUDIO_NOTES.D3,
      IMPERIAL_AUDIO_NOTES.F3,
      IMPERIAL_AUDIO_NOTES.G3,
      IMPERIAL_AUDIO_NOTES.A3,
      IMPERIAL_AUDIO_NOTES.C4,
    ],
    bass: [IMPERIAL_AUDIO_NOTES.F2, IMPERIAL_AUDIO_NOTES.C3, IMPERIAL_AUDIO_NOTES.G2],
    motifs: [
      [0, 3, 5, 4, 3],
      [5, 3, 2, 0],
      [3, 4, 5, 6, 5],
      [8, 6, 5, 3, 0],
    ],
    harmonicChance: 0.18,
    xiaoChance: 0.24,
    bellChance: 0.48,
    drumCadence: false,
    guqinTone: 'solemn',
  }),
  shadow: Object.freeze({
    // 厂卫京师暗网：阴沉低音悬疑拨弦 + 夜风 + 幽微暗息
    droneHz: IMPERIAL_AUDIO_NOTES.D2,
    droneGain: 0.058,
    windFreq: 480,
    windQ: 3.4,
    windGain: 0.048,
    windSweepHz: 0.13,
    windSweepDepth: 165,
    phraseMinMs: 2400,
    phraseMaxMs: 4100,
    scale: [
      IMPERIAL_AUDIO_NOTES.D2,
      IMPERIAL_AUDIO_NOTES.F2,
      IMPERIAL_AUDIO_NOTES.G2,
      IMPERIAL_AUDIO_NOTES.A2,
      IMPERIAL_AUDIO_NOTES.C3,
      IMPERIAL_AUDIO_NOTES.D3,
      IMPERIAL_AUDIO_NOTES.Eb3,
      IMPERIAL_AUDIO_NOTES.F3,
      IMPERIAL_AUDIO_NOTES.A3,
    ],
    bass: [IMPERIAL_AUDIO_NOTES.D2, IMPERIAL_AUDIO_NOTES.A2, IMPERIAL_AUDIO_NOTES.Eb2],
    motifs: [
      [0, 3, 5, 6, 5],
      [5, 4, 3, 1, 0],
      [3, 5, 7, 6, 5],
      [0, 1, 3, 2],
    ],
    harmonicChance: 0.15,
    xiaoChance: 0.34,
    bellChance: 0.08,
    drumCadence: false,
    guqinTone: 'dark',
  }),
  palace: Object.freeze({
    // 坤宁宫雪夜 / 暖阁：清冽冬夜高音《梅花三弄》古琴泛音 + 空灵洞箫
    droneHz: IMPERIAL_AUDIO_NOTES.C3,
    droneGain: 0.028,
    windFreq: 620,
    windQ: 2.8,
    windGain: 0.026,
    windSweepHz: 0.07,
    windSweepDepth: 110,
    phraseMinMs: 2300,
    phraseMaxMs: 3900,
    scale: [
      IMPERIAL_AUDIO_NOTES.C4,
      IMPERIAL_AUDIO_NOTES.D4,
      IMPERIAL_AUDIO_NOTES.F4,
      IMPERIAL_AUDIO_NOTES.G4,
      IMPERIAL_AUDIO_NOTES.A4,
      IMPERIAL_AUDIO_NOTES.C5,
      IMPERIAL_AUDIO_NOTES.D5,
      IMPERIAL_AUDIO_NOTES.F5,
    ],
    bass: [IMPERIAL_AUDIO_NOTES.C3, IMPERIAL_AUDIO_NOTES.G3, IMPERIAL_AUDIO_NOTES.F3],
    motifs: [
      // Classic Plum Blossom harmonic contours
      [3, 5, 6, 5, 3, 1],
      [5, 6, 7, 5, 4, 3],
      [0, 3, 4, 5, 3],
      [6, 5, 3, 2, 1, 0],
    ],
    harmonicChance: 0.72,
    xiaoChance: 0.44,
    bellChance: 0.1,
    drumCadence: false,
    guqinTone: 'crystal',
  }),
  war: Object.freeze({
    // 九边烽火：沉浑边塞战鼓节奏 + 低啸朔风 + 苍凉急促拨弦
    droneHz: IMPERIAL_AUDIO_NOTES.D2,
    droneGain: 0.055,
    windFreq: 410,
    windQ: 1.9,
    windGain: 0.068,
    windSweepHz: 0.18,
    windSweepDepth: 230,
    phraseMinMs: 2000,
    phraseMaxMs: 3200,
    scale: [
      IMPERIAL_AUDIO_NOTES.D2,
      IMPERIAL_AUDIO_NOTES.A2,
      IMPERIAL_AUDIO_NOTES.C3,
      IMPERIAL_AUDIO_NOTES.D3,
      IMPERIAL_AUDIO_NOTES.F3,
      IMPERIAL_AUDIO_NOTES.G3,
      IMPERIAL_AUDIO_NOTES.A3,
      IMPERIAL_AUDIO_NOTES.D4,
    ],
    bass: [IMPERIAL_AUDIO_NOTES.D2, IMPERIAL_AUDIO_NOTES.A2, IMPERIAL_AUDIO_NOTES.C3],
    motifs: [
      [3, 6, 5, 4, 3],
      [0, 1, 3, 6, 7],
      [6, 4, 3, 2, 1],
      [3, 4, 6, 3, 1],
    ],
    harmonicChance: 0.12,
    xiaoChance: 0.22,
    bellChance: 0.12,
    drumCadence: true,
    guqinTone: 'martial',
  }),
  garden: Object.freeze({
    // 退朝御花园 / 晨曦午膳：午后太液池古琴水韵清雅五声（明朗 G 宫 / D 徵）
    droneHz: IMPERIAL_AUDIO_NOTES.G2,
    droneGain: 0.026,
    windFreq: 520,
    windQ: 2.5,
    windGain: 0.022,
    windSweepHz: 0.06,
    windSweepDepth: 85,
    phraseMinMs: 2500,
    phraseMaxMs: 4100,
    scale: [
      IMPERIAL_AUDIO_NOTES.G3,
      IMPERIAL_AUDIO_NOTES.A3,
      IMPERIAL_AUDIO_NOTES.B3,
      IMPERIAL_AUDIO_NOTES.D4,
      IMPERIAL_AUDIO_NOTES.E4,
      IMPERIAL_AUDIO_NOTES.G4,
      IMPERIAL_AUDIO_NOTES.A4,
      IMPERIAL_AUDIO_NOTES.B4,
      IMPERIAL_AUDIO_NOTES.D5,
    ],
    bass: [IMPERIAL_AUDIO_NOTES.G2, IMPERIAL_AUDIO_NOTES.D3, IMPERIAL_AUDIO_NOTES.E2, IMPERIAL_AUDIO_NOTES.A2],
    motifs: [
      [0, 2, 3, 5, 4, 3],
      [3, 5, 6, 8, 6, 5],
      [5, 4, 3, 2, 0],
      [2, 3, 4, 6, 5, 3],
    ],
    harmonicChance: 0.48,
    xiaoChance: 0.34,
    bellChance: 0.06,
    waterRippleChance: 0.52,
    drumCadence: false,
    guqinTone: 'open',
  }),
  night_street: Object.freeze({
    // 微服夜行 / 乾清夜宴：夜箫琵琶轮指与远方轻打更声（沉郁流丽 A 羽 / E 羽）
    droneHz: IMPERIAL_AUDIO_NOTES.A2,
    droneGain: 0.036,
    windFreq: 380,
    windQ: 2.7,
    windGain: 0.028,
    windSweepHz: 0.08,
    windSweepDepth: 110,
    phraseMinMs: 2200,
    phraseMaxMs: 3600,
    scale: [
      IMPERIAL_AUDIO_NOTES.A2,
      IMPERIAL_AUDIO_NOTES.C3,
      IMPERIAL_AUDIO_NOTES.D3,
      IMPERIAL_AUDIO_NOTES.E3,
      IMPERIAL_AUDIO_NOTES.G3,
      IMPERIAL_AUDIO_NOTES.A3,
      IMPERIAL_AUDIO_NOTES.C4,
      IMPERIAL_AUDIO_NOTES.D4,
      IMPERIAL_AUDIO_NOTES.E4,
      IMPERIAL_AUDIO_NOTES.G4,
    ],
    bass: [IMPERIAL_AUDIO_NOTES.A2, IMPERIAL_AUDIO_NOTES.E2, IMPERIAL_AUDIO_NOTES.D2],
    motifs: [
      [5, 7, 8, 7, 6, 5],
      [3, 5, 6, 8, 9, 8],
      [8, 7, 5, 4, 3],
      [5, 6, 5, 3, 2, 0],
    ],
    harmonicChance: 0.22,
    xiaoChance: 0.54,
    bellChance: 0.04,
    pipaChance: 0.78,
    nightWatchChance: 0.3,
    drumCadence: false,
    guqinTone: 'dark',
  }),
});

export function createImperialAudioEngine(options = {}) {
  const clamp01 = v => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(1, n));
  };

  const normalizeMood = mood => {
    const key = String(mood || 'map').trim().toLowerCase();
    return IMPERIAL_AUDIO_SCREEN_TO_MOOD[key] || 'map';
  };

  const normalizeSfx = kind => {
    const key = String(kind || 'click').trim().toLowerCase();
    return IMPERIAL_AUDIO_SFX_ALIASES[key] || 'click';
  };

  const hasBrowserAudio = () => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.AudioContext || window.webkitAudioContext);
  };

  let ctx = null;
  let masterGain = null;
  let bgmBus = null;
  let sfxBus = null;
  let reverbSend = null;
  let reverbNode = null;
  let noiseBuffer = null;

  // Persistent ambient bed nodes
  let windSource = null;
  let windFilter = null;
  let windGain = null;
  let windLfo = null;
  let windLfoGain = null;
  let droneOsc = null;
  let droneOscSub = null;
  let droneFilter = null;
  let droneGain = null;

  // Engine state
  const state = {
    supported: hasBrowserAudio(),
    unlocked: false,
    running: false,
    muted: Boolean(options.muted ?? false),
    volume: clamp01(options.volume ?? 0.78),
    bgmVolume: clamp01(options.bgmVolume ?? 0.36),
    sfxVolume: clamp01(options.sfxVolume ?? 0.78),
    mood: normalizeMood(options.initialMood || 'map'),
    disposed: false,
  };

  // Deterministic-feeling musical PRNG so motifs flow organically without Math.random quirks if seeded
  let rngSeed = (Number(options.seed) || 16270822) >>> 0;
  function nextRand() {
    rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0;
    return rngSeed / 4294967296;
  }
  function pick(arr) {
    return arr[Math.floor(nextRand() * arr.length) % arr.length];
  }

  let phraseTimer = null;
  let drumTimer = null;
  let drumBeatStep = 0;
  let phraseCounter = 0;
  let lastSfxTimeMs = Object.create(null);
  let unlockListenersAttached = false;
  let visibilityListenerAttached = false;
  let tabHidden = false;
  const listeners = new Set();

  function notifyListeners() {
    const snap = getState();
    listeners.forEach(fn => {
      try {
        fn(snap);
      } catch {
        // Isolate subscriber errors
      }
    });
  }

  function createNoiseBuffer(audioCtx, durationSec = 3.0) {
    const length = Math.max(1, Math.floor(audioCtx.sampleRate * durationSec));
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-tinted noise (less harsh hiss than pure white)
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = nextRand() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.16) * 0.85));
    }
    return buffer;
  }

  function createPalaceHallImpulse(audioCtx, durationSec = 2.25) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = audioCtx.createBuffer(2, length, sampleRate);
    const earlyTaps = [0.017, 0.029, 0.043, 0.067, 0.094];

    for (let ch = 0; ch < 2; ch++) {
      const channelData = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const decay = Math.pow(1 - i / length, 2.75) * Math.exp(-t * 1.45);
        const raw = (nextRand() * 2 - 1) * decay;
        // Cedar timber hall warm lowpass damping
        lp = lp * 0.72 + raw * 0.28;
        channelData[i] = lp * 0.65;
      }
      // Subtle early wooden reflections
      for (let k = 0; k < earlyTaps.length; k++) {
        const tapIdx = Math.floor((earlyTaps[k] + ch * 0.004) * sampleRate);
        if (tapIdx < length) {
          channelData[tapIdx] += (0.28 / (k + 1)) * (ch === 0 ? 1 : -0.92);
        }
      }
    }
    return impulse;
  }

  function applyVolumes(rampSec = 0.12) {
    if (!ctx || !masterGain || !bgmBus || !sfxBus) return;
    const now = ctx.currentTime;
    const targetMaster = state.muted || tabHidden ? 0 : state.volume;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(targetMaster, now, Math.max(0.015, rampSec * 0.35));
      bgmBus.gain.cancelScheduledValues(now);
      bgmBus.gain.setTargetAtTime(state.bgmVolume, now, Math.max(0.02, rampSec * 0.4));
      sfxBus.gain.cancelScheduledValues(now);
      sfxBus.gain.setTargetAtTime(state.sfxVolume, now, 0.02);
    } catch {
      // Ignore scheduling errors on closing contexts
    }
  }

  function applyMoodBed(mood, rampSec = 1.15) {
    if (!ctx || !windFilter || !windGain || !droneOsc || !droneOscSub || !droneGain) return;
    const cfg = IMPERIAL_AUDIO_MOOD_CONFIGS[mood] || IMPERIAL_AUDIO_MOOD_CONFIGS.map;
    const now = ctx.currentTime;
    const tau = Math.max(0.08, rampSec * 0.38);

    try {
      windFilter.frequency.cancelScheduledValues(now);
      windFilter.frequency.setTargetAtTime(cfg.windFreq, now, tau);
      windFilter.Q.setTargetAtTime(cfg.windQ, now, tau);

      windGain.gain.cancelScheduledValues(now);
      windGain.gain.setTargetAtTime(cfg.windGain, now, tau);

      if (windLfo && windLfoGain) {
        windLfo.frequency.setTargetAtTime(cfg.windSweepHz, now, tau);
        windLfoGain.gain.setTargetAtTime(cfg.windSweepDepth, now, tau);
      }

      droneOsc.frequency.setTargetAtTime(cfg.droneHz, now, tau);
      droneOscSub.frequency.setTargetAtTime(cfg.droneHz * 1.5, now, tau);
      droneGain.gain.cancelScheduledValues(now);
      droneGain.gain.setTargetAtTime(cfg.droneGain, now, tau);
    } catch {
      // Safe fallback
    }
  }

  function initGraph() {
    if (ctx || state.disposed || !hasBrowserAudio()) return Boolean(ctx);
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
    } catch {
      state.supported = false;
      return false;
    }

    noiseBuffer = createNoiseBuffer(ctx, 3.5);

    // Master chain: dry + reverb -> soft limiter -> masterGain -> destination
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -13;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.22;

    masterGain = ctx.createGain();
    masterGain.gain.value = state.muted ? 0 : state.volume;

    bgmBus = ctx.createGain();
    bgmBus.gain.value = state.bgmVolume;

    sfxBus = ctx.createGain();
    sfxBus.gain.value = state.sfxVolume;

    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.42;

    try {
      reverbNode = ctx.createConvolver();
      reverbNode.buffer = createPalaceHallImpulse(ctx, 2.25);
      const reverbTone = ctx.createBiquadFilter();
      reverbTone.type = 'lowpass';
      reverbTone.frequency.value = 2600;
      reverbSend.connect(reverbNode);
      reverbNode.connect(reverbTone);
      reverbTone.connect(compressor);
    } catch {
      // Fallback soft hall delay if ConvolverNode is unavailable
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.24;
      const fb = ctx.createGain();
      fb.gain.value = 0.34;
      const damp = ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 1800;
      reverbSend.connect(delay);
      delay.connect(damp);
      damp.connect(fb);
      fb.connect(delay);
      damp.connect(compressor);
    }

    bgmBus.connect(compressor);
    bgmBus.connect(reverbSend);
    sfxBus.connect(compressor);

    const sfxReverbTap = ctx.createGain();
    sfxReverbTap.gain.value = 0.24;
    sfxBus.connect(sfxReverbTap);
    sfxReverbTap.connect(reverbSend);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Continuous ambient wind bed (山风 / 夜风 / 朔风)
    windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 2.2;

    windGain = ctx.createGain();
    windGain.gain.value = 0.0001;

    windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.09;
    windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 95;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(bgmBus);

    // Warm low palace drone resonance (古殿深沉宫音底鸣)
    droneOsc = ctx.createOscillator();
    droneOsc.type = 'sine';
    droneOsc.frequency.value = IMPERIAL_AUDIO_NOTES.C2;

    droneOscSub = ctx.createOscillator();
    droneOscSub.type = 'triangle';
    droneOscSub.frequency.value = IMPERIAL_AUDIO_NOTES.C2 * 1.5;

    const droneFifthGain = ctx.createGain();
    droneFifthGain.gain.value = 0.22;

    droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 190;

    droneGain = ctx.createGain();
    droneGain.gain.value = 0.0001;

    droneOsc.connect(droneFilter);
    droneOscSub.connect(droneFifthGain);
    droneFifthGain.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(bgmBus);

    windSource.start();
    windLfo.start();
    droneOsc.start();
    droneOscSub.start();

    applyMoodBed(state.mood, 1.4);
    applyVolumes(0.2);
    return true;
  }

  // --- Instrument Synthesizers (Song-Ming Yayue) ---

  /**
   * Plucked Silk-String Guqin (古琴拨弦：衰减泛音 + 绰注滑音 + 泛音模式)
   */
  function playGuqinNote(freq, startTime, {
    velocity = 0.36,
    duration = 2.8,
    harmonic = false,
    slide = 'none', // 'none' | 'up' | 'down' | 'vibrato'
    tone = 'open',  // 'open' | 'solemn' | 'dark' | 'crystal' | 'martial'
  } = {}) {
    if (!ctx || !bgmBus) return;
    const t0 = Math.max(ctx.currentTime + 0.005, startTime);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(velocity, t0 + (harmonic ? 0.006 : 0.011));
    out.gain.exponentialRampToValueAtTime(velocity * 0.42, t0 + duration * 0.28);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const brightMult = harmonic ? 5.5 : tone === 'martial' ? 5.2 : tone === 'dark' ? 2.8 : 4.1;
    filter.frequency.setValueAtTime(Math.min(5800, freq * brightMult), t0);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(180, freq * (harmonic ? 2.4 : 1.35)),
      t0 + Math.min(0.65, duration * 0.4)
    );
    filter.Q.value = harmonic ? 1.8 : 1.1;

    // Fundamental + warm 2nd & 3rd silk-string partials
    const osc1 = ctx.createOscillator();
    osc1.type = harmonic ? 'sine' : 'triangle';
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';

    const g1 = ctx.createGain();
    g1.gain.value = harmonic ? 0.85 : 0.72;
    const g2 = ctx.createGain();
    g2.gain.value = harmonic ? 0.24 : tone === 'dark' ? 0.22 : 0.34;
    const g3 = ctx.createGain();
    g3.gain.value = harmonic ? 0.08 : 0.13;

    // Silk pitch glide (绰 / 注) or delicate vibrato (吟)
    const startMult = slide === 'up' ? 0.935 : slide === 'down' ? 1.065 : 1.0;
    osc1.frequency.setValueAtTime(freq * startMult, t0);
    osc2.frequency.setValueAtTime(freq * 2 * startMult, t0);
    osc3.frequency.setValueAtTime(freq * 3 * startMult, t0);

    if (slide === 'up' || slide === 'down') {
      const glideDur = 0.11 + nextRand() * 0.07;
      osc1.frequency.exponentialRampToValueAtTime(freq, t0 + glideDur);
      osc2.frequency.exponentialRampToValueAtTime(freq * 2, t0 + glideDur);
      osc3.frequency.exponentialRampToValueAtTime(freq * 3, t0 + glideDur);
    } else if (slide === 'vibrato' && !harmonic) {
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      vib.frequency.value = 3.9 + nextRand() * 0.8;
      vibGain.gain.setValueAtTime(0.0001, t0);
      vibGain.gain.linearRampToValueAtTime(freq * 0.0045, t0 + 0.35);
      vibGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration * 0.85);
      vib.connect(vibGain);
      vibGain.connect(osc1.frequency);
      vib.start(t0);
      vib.stop(t0 + duration + 0.05);
    }

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(filter);
    g2.connect(filter);
    g3.connect(filter);
    filter.connect(out);
    out.connect(bgmBus);

    // Fingernail / silk pluck transient
    if (noiseBuffer) {
      const pluck = ctx.createBufferSource();
      pluck.buffer = noiseBuffer;
      const pluckBp = ctx.createBiquadFilter();
      pluckBp.type = 'bandpass';
      pluckBp.frequency.value = harmonic ? Math.min(4200, freq * 3) : 1650 + nextRand() * 550;
      pluckBp.Q.value = 2.4;
      const pluckGain = ctx.createGain();
      const bite = velocity * (harmonic ? 0.14 : tone === 'martial' ? 0.36 : 0.24);
      pluckGain.gain.setValueAtTime(bite, t0);
      pluckGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.022);
      pluck.connect(pluckBp);
      pluckBp.connect(pluckGain);
      pluckGain.connect(bgmBus);
      pluck.start(t0, nextRand() * 1.5, 0.04);
    }

    osc1.start(t0);
    osc2.start(t0);
    osc3.start(t0);
    osc1.stop(t0 + duration + 0.05);
    osc2.stop(t0 + duration + 0.05);
    osc3.stop(t0 + duration + 0.05);
  }

  /**
   * Dongxiao Vertical Bamboo Flute (洞箫空灵气声长音)
   */
  function playDongxiaoNote(freq, startTime, { velocity = 0.16, duration = 3.2 } = {}) {
    if (!ctx || !bgmBus) return;
    const t0 = Math.max(ctx.currentTime + 0.01, startTime);
    const attack = Math.min(0.55, duration * 0.22);
    const release = Math.min(1.0, duration * 0.35);

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(velocity, t0 + attack);
    out.gain.setValueAtTime(velocity * 0.9, t0 + Math.max(attack + 0.05, duration - release));
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';

    // Gentle bamboo breath pitch scoop on onset
    osc1.frequency.setValueAtTime(freq * 0.978, t0);
    osc1.frequency.exponentialRampToValueAtTime(freq, t0 + 0.22);
    osc2.frequency.setValueAtTime(freq * 2 * 0.978, t0);
    osc2.frequency.exponentialRampToValueAtTime(freq * 2, t0 + 0.22);

    // Subtle organic breath vibrato
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.value = 4.4 + nextRand() * 0.6;
    vibGain.gain.setValueAtTime(0.0001, t0);
    vibGain.gain.linearRampToValueAtTime(freq * 0.005, t0 + attack + 0.3);
    vib.connect(vibGain);
    vibGain.connect(osc1.frequency);

    const g1 = ctx.createGain();
    g1.gain.value = 0.85;
    const g2 = ctx.createGain();
    g2.gain.value = 0.13;

    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = Math.min(3400, freq * 3.8);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(toneFilter);
    g2.connect(toneFilter);
    toneFilter.connect(out);

    // Resonant air-jet breath noise centered on flute pitch
    if (noiseBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = noiseBuffer;
      air.loop = true;
      const airBp = ctx.createBiquadFilter();
      airBp.type = 'bandpass';
      airBp.frequency.value = Math.min(3200, freq * 1.98);
      airBp.Q.value = 7.5;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.28;
      air.connect(airBp);
      airBp.connect(airGain);
      airGain.connect(out);
      air.start(t0, nextRand() * 1.5);
      air.stop(t0 + duration + 0.05);
    }

    out.connect(bgmBus);
    osc1.start(t0);
    osc2.start(t0);
    vib.start(t0);
    osc1.stop(t0 + duration + 0.05);
    osc2.stop(t0 + duration + 0.05);
    vib.stop(t0 + duration + 0.05);
  }

  /**
   * Ancient Bronze Bianzhong Chime Bell (远景青铜编钟余韵)
   */
  function playBianzhongBell(freq, startTime, { velocity = 0.22, duration = 3.8, targetBus = null } = {}) {
    if (!ctx) return;
    const bus = targetBus || bgmBus;
    if (!bus) return;
    const t0 = Math.max(ctx.currentTime + 0.005, startTime);

    // Characteristic bronze bell inharmonic partial ratios
    const partials = [
      { ratio: 1.0, amp: 0.72, decay: duration },
      { ratio: 2.0, amp: 0.34, decay: duration * 0.72 },
      { ratio: 2.756, amp: 0.21, decay: duration * 0.42 },
      { ratio: 4.07, amp: 0.13, decay: duration * 0.24 },
      { ratio: 5.43, amp: 0.07, decay: duration * 0.14 },
    ];

    const bellBus = ctx.createGain();
    bellBus.gain.value = velocity;
    bellBus.connect(bus);

    for (let i = 0; i < partials.length; i++) {
      const p = partials[i];
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.ratio, t0);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.0001, t0);
      pg.gain.linearRampToValueAtTime(p.amp, t0 + 0.006);
      pg.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.15, p.decay));
      osc.connect(pg);
      pg.connect(bellBus);
      osc.start(t0);
      osc.stop(t0 + Math.max(0.2, p.decay) + 0.05);
    }

    // Soft wooden mallet thump
    if (noiseBuffer) {
      const mallet = ctx.createBufferSource();
      mallet.buffer = noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 460;
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(velocity * 0.45, t0);
      mg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.032);
      mallet.connect(lp);
      lp.connect(mg);
      mg.connect(bus);
      mallet.start(t0, nextRand(), 0.05);
    }
  }

  /**
   * Frontier Oxhide War Drum (边塞牛皮战鼓)
   */
  function playWarDrumHit(startTime, { velocity = 0.44, accent = true, targetBus = null } = {}) {
    if (!ctx) return;
    const bus = targetBus || bgmBus;
    if (!bus) return;
    const t0 = Math.max(ctx.currentTime + 0.004, startTime);

    // Main taut membrane pitch sweep
    const body = ctx.createOscillator();
    body.type = 'sine';
    const startHz = accent ? 128 : 108;
    const endHz = accent ? 45 : 49;
    body.frequency.setValueAtTime(startHz, t0);
    body.frequency.exponentialRampToValueAtTime(endHz, t0 + 0.14);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, t0);
    bodyGain.gain.linearRampToValueAtTime(velocity, t0 + 0.007);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + (accent ? 0.52 : 0.32));

    body.connect(bodyGain);
    bodyGain.connect(bus);
    body.start(t0);
    body.stop(t0 + 0.58);

    // Wooden shell & stretched oxhide slap transient
    if (noiseBuffer) {
      const slap = ctx.createBufferSource();
      slap.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(accent ? 440 : 540, t0);
      bp.Q.value = 1.5;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(velocity * 0.52, t0);
      sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.048);
      slap.connect(bp);
      bp.connect(sg);
      sg.connect(bus);
      slap.start(t0, nextRand() * 1.2, 0.07);
    }
  }

  /**
   * Ming Pear-Wood Pipa Pluck & Tremolo (明代琵琶弹挑 / 轻轮指)
   */
  function playPipaNote(freq, startTime, { velocity = 0.26, tremolo = false } = {}) {
    if (!ctx || !bgmBus) return;
    const t0 = Math.max(ctx.currentTime + 0.005, startTime);
    const hits = tremolo ? [0, 0.075, 0.148] : [0];

    for (let hIdx = 0; hIdx < hits.length; hIdx++) {
      const at = t0 + hits[hIdx];
      const v = velocity * (hIdx === 0 ? 1 : 0.72 - hIdx * 0.12);
      const dur = tremolo ? 0.65 : 1.35;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, at);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, at);

      // Pear-wood soundboard resonant formant filter
      const bodyFilter = ctx.createBiquadFilter();
      bodyFilter.type = 'bandpass';
      bodyFilter.frequency.setValueAtTime(Math.min(3600, Math.max(820, freq * 2.4)), at);
      bodyFilter.Q.value = 1.65;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(5400, freq * 6.5), at);
      lp.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.7), at + 0.24);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, at);
      env.gain.linearRampToValueAtTime(v, at + 0.003);
      env.gain.exponentialRampToValueAtTime(v * 0.24, at + 0.18);
      env.gain.exponentialRampToValueAtTime(0.0001, at + dur);

      const g2 = ctx.createGain();
      g2.gain.value = 0.35;

      osc1.connect(bodyFilter);
      osc2.connect(g2);
      g2.connect(bodyFilter);
      bodyFilter.connect(lp);
      lp.connect(env);
      env.connect(bgmBus);

      // Crisp fingernail/plectrum bite transient
      if (noiseBuffer) {
        const snap = ctx.createBufferSource();
        snap.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2650 + nextRand() * 600;
        bp.Q.value = 2.8;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(v * 0.38, at);
        ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.014);
        snap.connect(bp);
        bp.connect(ng);
        ng.connect(bgmBus);
        snap.start(at, nextRand() * 1.4, 0.025);
      }

      osc1.start(at);
      osc2.start(at);
      osc1.stop(at + dur + 0.04);
      osc2.stop(at + dur + 0.04);
    }
  }

  /**
   * Taiye Pond Water-Ripple Pentatonic Shimmer (御花园太液池水韵波纹泛音)
   */
  function playWaterRippleCascade(startTime, scale) {
    if (!ctx || !bgmBus || !scale || scale.length < 4) return;
    const t0 = Math.max(ctx.currentTime + 0.02, startTime);
    const notes = [scale[3], scale[5] || scale[2], scale[7] || scale[4]];
    for (let i = 0; i < notes.length; i++) {
      const at = t0 + i * (0.14 + nextRand() * 0.06);
      const hz = notes[i] * (notes[i] < 440 ? 2 : 1);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz * 0.992, at);
      osc.frequency.exponentialRampToValueAtTime(hz, at + 0.045);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(0.095 - i * 0.015, at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 1.45);
      osc.connect(g);
      g.connect(bgmBus);
      osc.start(at);
      osc.stop(at + 1.52);
    }
  }

  /**
   * Distant Ming Beijing Night-Watchman Clapper & Muted Gong (远方轻打更声：梆—梆—铛)
   */
  function playNightWatchClapper(startTime) {
    if (!ctx || !bgmBus) return;
    const t0 = Math.max(ctx.currentTime + 0.02, startTime);

    function fireWoodBang(at, amp) {
      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(940, at);
      o1.frequency.exponentialRampToValueAtTime(760, at + 0.045);

      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(1560, at);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1850; // Soft distant air attenuation

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(amp, at + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.085);

      o1.connect(lp);
      o2.connect(lp);
      lp.connect(g);
      g.connect(bgmBus);
      o1.start(at);
      o2.start(at);
      o1.stop(at + 0.11);
      o2.stop(at + 0.11);
    }

    // Two gentle distant wooden clapper beats ("梆—梆")
    fireWoodBang(t0, 0.11);
    fireWoodBang(t0 + 0.34, 0.09);

    // Distant muted brass hand-gong ("铛…")
    playBianzhongBell(IMPERIAL_AUDIO_NOTES.E3, t0 + 0.68, {
      velocity: 0.075,
      duration: 2.8,
      targetBus: bgmBus,
    });
  }

  // --- Generative BGM Phrase Scheduler ---

  function scheduleNextPhrase() {
    if (state.disposed || !state.running) return;
    if (phraseTimer) {
      clearTimeout(phraseTimer);
      phraseTimer = null;
    }

    const cfg = IMPERIAL_AUDIO_MOOD_CONFIGS[state.mood] || IMPERIAL_AUDIO_MOOD_CONFIGS.map;

    if (ctx && ctx.state === 'running' && !state.muted && !tabHidden) {
      phraseCounter += 1;
      const now = ctx.currentTime + 0.05;
      const motif = pick(cfg.motifs);
      const scale = cfg.scale;

      // Grounding bass open-string pluck
      if (phraseCounter % 2 === 1 || nextRand() < 0.65) {
        const bassHz = pick(cfg.bass);
        playGuqinNote(bassHz, now, {
          velocity: state.mood === 'palace' ? 0.2 : 0.31,
          duration: 3.4,
          harmonic: false,
          slide: 'none',
          tone: cfg.guqinTone,
        });
      }

      // Expressive pentatonic guqin / pipa melody phrase
      let cursor = now + 0.12;
      const stepCount = Math.min(motif.length, 3 + Math.floor(nextRand() * 3));
      const usePipaLead = Boolean(cfg.pipaChance && nextRand() < cfg.pipaChance);
      for (let i = 0; i < stepCount; i++) {
        const idx = motif[i] % scale.length;
        const hz = scale[idx];
        if (usePipaLead) {
          playPipaNote(hz, cursor, {
            velocity: 0.22 * (0.85 + nextRand() * 0.25),
            tremolo: i === stepCount - 1 && nextRand() < 0.42,
          });
          cursor += 0.32 + nextRand() * 0.34;
        } else {
          const useHarmonic = nextRand() < cfg.harmonicChance;
          const slideRoll = nextRand();
          const slide = useHarmonic
            ? 'none'
            : slideRoll < 0.22
              ? 'up'
              : slideRoll < 0.34
                ? 'down'
                : slideRoll < 0.52
                  ? 'vibrato'
                  : 'none';

          playGuqinNote(hz, cursor, {
            velocity: (useHarmonic ? 0.24 : 0.3) * (0.85 + nextRand() * 0.28),
            duration: useHarmonic ? 2.9 : 2.3 + nextRand() * 1.2,
            harmonic: useHarmonic,
            slide,
            tone: cfg.guqinTone,
          });
          cursor += (state.mood === 'war' ? 0.36 : 0.48) + nextRand() * 0.42;
        }
      }

      // Afternoon imperial garden water-ripple harmonics (御花园水韵)
      if (cfg.waterRippleChance && nextRand() < cfg.waterRippleChance) {
        playWaterRippleCascade(now + 1.15 + nextRand() * 0.6, scale);
      }

      // Haunting Dongxiao phrase overlay
      if (nextRand() < cfg.xiaoChance) {
        const xiaoIdx = Math.min(scale.length - 1, Math.max(2, pick(motif)));
        const xiaoHz = scale[xiaoIdx] * (scale[xiaoIdx] < 180 ? 2 : 1);
        playDongxiaoNote(xiaoHz, now + 0.65 + nextRand() * 0.5, {
          velocity: state.mood === 'shadow' ? 0.12 : 0.15,
          duration: 3.1 + nextRand() * 1.4,
        });
      }

      // Distant bronze Bianzhong resonance
      if (nextRand() < cfg.bellChance) {
        const bellHz = pick([IMPERIAL_AUDIO_NOTES.F3, IMPERIAL_AUDIO_NOTES.C4, IMPERIAL_AUDIO_NOTES.G3, IMPERIAL_AUDIO_NOTES.D3]);
        playBianzhongBell(bellHz, now + 0.2 + nextRand() * 0.8, {
          velocity: state.mood === 'court' ? 0.19 : 0.11,
          duration: 4.1,
        });
      }

      // Distant Ming Beijing night-watchman clapper & gong (微服夜行/夜宴远方轻打更)
      if (cfg.nightWatchChance && phraseCounter % 3 === 0 && nextRand() < cfg.nightWatchChance + 0.25) {
        playNightWatchClapper(now + 1.4 + nextRand() * 0.5);
      }
    }

    const delayMs = cfg.phraseMinMs + Math.floor(nextRand() * (cfg.phraseMaxMs - cfg.phraseMinMs));
    phraseTimer = setTimeout(scheduleNextPhrase, delayMs);
  }

  function scheduleWarDrums() {
    if (state.disposed || !state.running) return;
    if (drumTimer) {
      clearTimeout(drumTimer);
      drumTimer = null;
    }

    const cfg = IMPERIAL_AUDIO_MOOD_CONFIGS[state.mood];
    if (cfg && cfg.drumCadence && ctx && ctx.state === 'running' && !state.muted && !tabHidden) {
      const now = ctx.currentTime + 0.03;
      // 4-step ominous frontier cadence: DONG ... dong-da ... DONG ...
      const step = drumBeatStep % 4;
      drumBeatStep += 1;
      if (step === 0) {
        playWarDrumHit(now, { velocity: 0.36, accent: true });
      } else if (step === 2) {
        playWarDrumHit(now, { velocity: 0.25, accent: false });
        playWarDrumHit(now + 0.26, { velocity: 0.31, accent: true });
      } else if (step === 3 && nextRand() < 0.45) {
        playWarDrumHit(now + 0.14, { velocity: 0.19, accent: false });
      }
      drumTimer = setTimeout(scheduleWarDrums, 780);
      return;
    }

    // Idle check when not in war mood
    drumTimer = setTimeout(scheduleWarDrums, 1200);
  }

  function startScheduler() {
    if (state.disposed || state.running) return;
    state.running = true;
    scheduleNextPhrase();
    scheduleWarDrums();
    notifyListeners();
  }

  function stopScheduler() {
    state.running = false;
    if (phraseTimer) {
      clearTimeout(phraseTimer);
      phraseTimer = null;
    }
    if (drumTimer) {
      clearTimeout(drumTimer);
      drumTimer = null;
    }
    notifyListeners();
  }

  // --- Physical Foley SFX Synthesizers ---

  function playSfxSeal(t0) {
    // 1. Heavy white jade dragon seal thud on lacquer desk
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(148, t0);
    thud.frequency.exponentialRampToValueAtTime(42, t0 + 0.105);
    const thudG = ctx.createGain();
    thudG.gain.setValueAtTime(0.0001, t0);
    thudG.gain.linearRampToValueAtTime(0.72, t0 + 0.005);
    thudG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
    thud.connect(thudG);
    thudG.connect(sfxBus);
    thud.start(t0);
    thud.stop(t0 + 0.29);

    // 2. Solid wood desk knock resonance
    const desk = ctx.createOscillator();
    desk.type = 'triangle';
    desk.frequency.setValueAtTime(215, t0);
    desk.frequency.exponentialRampToValueAtTime(76, t0 + 0.055);
    const deskG = ctx.createGain();
    deskG.gain.setValueAtTime(0.38, t0);
    deskG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.085);
    desk.connect(deskG);
    deskG.connect(sfxBus);
    desk.start(t0);
    desk.stop(t0 + 0.11);

    // 3. Jade stone contact click + cinnabar paper compression press
    if (noiseBuffer) {
      const click = ctx.createBufferSource();
      click.buffer = noiseBuffer;
      const clickBp = ctx.createBiquadFilter();
      clickBp.type = 'bandpass';
      clickBp.frequency.value = 1880;
      clickBp.Q.value = 3.2;
      const clickG = ctx.createGain();
      clickG.gain.setValueAtTime(0.42, t0);
      clickG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.022);
      click.connect(clickBp);
      clickBp.connect(clickG);
      clickG.connect(sfxBus);
      click.start(t0, nextRand(), 0.04);

      const press = ctx.createBufferSource();
      press.buffer = noiseBuffer;
      const pressBp = ctx.createBiquadFilter();
      pressBp.type = 'bandpass';
      pressBp.frequency.setValueAtTime(480, t0 + 0.015);
      pressBp.frequency.exponentialRampToValueAtTime(230, t0 + 0.16);
      pressBp.Q.value = 1.4;
      const pressG = ctx.createGain();
      pressG.gain.setValueAtTime(0.0001, t0 + 0.01);
      pressG.gain.linearRampToValueAtTime(0.28, t0 + 0.035);
      pressG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
      press.connect(pressBp);
      pressBp.connect(pressG);
      pressG.connect(sfxBus);
      press.start(t0 + 0.01, nextRand(), 0.22);
    }
  }

  function playSfxScroll(t0) {
    // Soft Xuan paper & silk unroll friction + wooden roller knock
    if (noiseBuffer) {
      const rustle = ctx.createBufferSource();
      rustle.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(760, t0);
      bp.frequency.exponentialRampToValueAtTime(2050, t0 + 0.11);
      bp.frequency.exponentialRampToValueAtTime(920, t0 + 0.25);
      bp.Q.value = 1.85;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.32, t0 + 0.045);
      g.gain.linearRampToValueAtTime(0.22, t0 + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.27);

      rustle.connect(bp);
      bp.connect(g);
      g.connect(sfxBus);
      rustle.start(t0, nextRand() * 1.4, 0.3);
    }

    // Subtle wooden scroll dowel tap
    const wood = ctx.createOscillator();
    wood.type = 'triangle';
    wood.frequency.setValueAtTime(340, t0 + 0.01);
    wood.frequency.exponentialRampToValueAtTime(195, t0 + 0.055);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.14, t0 + 0.01);
    wg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
    wood.connect(wg);
    wg.connect(sfxBus);
    wood.start(t0 + 0.01);
    wood.stop(t0 + 0.08);
  }

  function playSfxBrush(t0) {
    // Moist wolf-hair vermilion brush sweep across textured Xuan paper
    if (noiseBuffer) {
      const sweep = ctx.createBufferSource();
      sweep.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, t0);
      bp.frequency.exponentialRampToValueAtTime(2650, t0 + 0.065);
      bp.frequency.exponentialRampToValueAtTime(1450, t0 + 0.145);
      bp.Q.value = 2.6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.34, t0 + 0.022);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.155);

      sweep.connect(bp);
      bp.connect(g);
      g.connect(sfxBus);
      sweep.start(t0, nextRand() * 1.6, 0.18);
    }
  }

  function playSfxAbacus(t0) {
    // Crisp rosewood bead double-clack with organic pitch variance
    const pitchJitter = 0.94 + nextRand() * 0.12;

    function fireBeadClack(atTime, gainScale, pitchBoost) {
      const f1 = 1520 * pitchJitter * pitchBoost;
      const f2 = 2940 * pitchJitter * pitchBoost;

      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(f1, atTime);
      o1.frequency.exponentialRampToValueAtTime(f1 * 0.78, atTime + 0.022);

      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(f2, atTime);

      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, atTime);
      g1.gain.linearRampToValueAtTime(0.42 * gainScale, atTime + 0.0015);
      g1.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.024);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, atTime);
      g2.gain.linearRampToValueAtTime(0.24 * gainScale, atTime + 0.0015);
      g2.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.017);

      o1.connect(g1);
      o2.connect(g2);
      g1.connect(sfxBus);
      g2.connect(sfxBus);

      o1.start(atTime);
      o2.start(atTime);
      o1.stop(atTime + 0.03);
      o2.stop(atTime + 0.025);

      if (noiseBuffer) {
        const snap = ctx.createBufferSource();
        snap.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2350 * pitchJitter;
        bp.Q.value = 3.6;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.36 * gainScale, atTime);
        ng.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.013);
        snap.connect(bp);
        bp.connect(ng);
        ng.connect(sfxBus);
        snap.start(atTime, nextRand() * 1.5, 0.02);
      }
    }

    fireBeadClack(t0, 1.0, 1.0);
    fireBeadClack(t0 + 0.022, 0.42, 1.09);
  }

  function playSfxBell(t0) {
    // Grand imperial bronze bell for month settlement / golden hall announcement
    playBianzhongBell(IMPERIAL_AUDIO_NOTES.G3, t0, {
      velocity: 0.56,
      duration: 3.4,
      targetBus: sfxBus,
    });
    // Subtle upper ceremonial chime shimmer
    playBianzhongBell(IMPERIAL_AUDIO_NOTES.D4, t0 + 0.04, {
      velocity: 0.22,
      duration: 2.2,
      targetBus: sfxBus,
    });
  }

  function playSfxDrum(t0) {
    // Urgent frontier military command double-beat
    playWarDrumHit(t0, { velocity: 0.44, accent: false, targetBus: sfxBus });
    playWarDrumHit(t0 + 0.13, { velocity: 0.68, accent: true, targetBus: sfxBus });
  }

  function playSfxWhisper(t0) {
    // Hollow bamboo slip knock + nocturnal hush wind
    const b1 = ctx.createOscillator();
    b1.type = 'sine';
    b1.frequency.setValueAtTime(760, t0);
    b1.frequency.exponentialRampToValueAtTime(640, t0 + 0.048);
    const bg1 = ctx.createGain();
    bg1.gain.setValueAtTime(0.0001, t0);
    bg1.gain.linearRampToValueAtTime(0.24, t0 + 0.003);
    bg1.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
    b1.connect(bg1);
    bg1.connect(sfxBus);
    b1.start(t0);
    b1.stop(t0 + 0.07);

    const b2 = ctx.createOscillator();
    b2.type = 'sine';
    b2.frequency.setValueAtTime(1310, t0 + 0.055);
    const bg2 = ctx.createGain();
    bg2.gain.setValueAtTime(0.0001, t0 + 0.055);
    bg2.gain.linearRampToValueAtTime(0.15, t0 + 0.058);
    bg2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.105);
    b2.connect(bg2);
    bg2.connect(sfxBus);
    b2.start(t0 + 0.055);
    b2.stop(t0 + 0.12);

    if (noiseBuffer) {
      const hush = ctx.createBufferSource();
      hush.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650, t0);
      bp.frequency.exponentialRampToValueAtTime(860, t0 + 0.28);
      bp.Q.value = 3.2;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.0001, t0);
      hg.gain.linearRampToValueAtTime(0.2, t0 + 0.05);
      hg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      hush.connect(bp);
      bp.connect(hg);
      hg.connect(sfxBus);
      hush.start(t0, nextRand() * 1.5, 0.34);
    }
  }

  function playSfxClick(t0) {
    // Warm celadon jade pendant clink
    const pitch = 0.97 + nextRand() * 0.06;
    const j1 = ctx.createOscillator();
    j1.type = 'sine';
    j1.frequency.setValueAtTime(2180 * pitch, t0);
    const j2 = ctx.createOscillator();
    j2.type = 'sine';
    j2.frequency.setValueAtTime(3860 * pitch, t0);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, t0);
    g1.gain.linearRampToValueAtTime(0.18, t0 + 0.002);
    g1.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.072);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.linearRampToValueAtTime(0.09, t0 + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.044);

    j1.connect(g1);
    j2.connect(g2);
    g1.connect(sfxBus);
    g2.connect(sfxBus);
    j1.start(t0);
    j2.start(t0);
    j1.stop(t0 + 0.09);
    j2.stop(t0 + 0.06);
  }

  function playSfxGoblet(t0) {
    // Delicate celadon / white-jade wine goblet clink (玉杯轻碰)
    const pitch = 0.98 + nextRand() * 0.05;
    const partials = [
      { hz: 1860 * pitch, amp: 0.22, decay: 0.34 },
      { hz: 3140 * pitch, amp: 0.14, decay: 0.24 },
      { hz: 4780 * pitch, amp: 0.06, decay: 0.13 },
    ];
    for (let i = 0; i < partials.length; i++) {
      const p = partials[i];
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.hz, t0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(p.amp, t0 + 0.0025);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.decay);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t0);
      osc.stop(t0 + p.decay + 0.03);
    }

    // Subtle secondary touch chime (+34ms) for gentle cup-rim kiss
    const touch = ctx.createOscillator();
    touch.type = 'sine';
    touch.frequency.setValueAtTime(2220 * pitch, t0 + 0.034);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t0 + 0.034);
    tg.gain.linearRampToValueAtTime(0.085, t0 + 0.037);
    tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
    touch.connect(tg);
    tg.connect(sfxBus);
    touch.start(t0 + 0.034);
    touch.stop(t0 + 0.25);
  }

  function playSfxLantern(t0) {
    // Soft palace silk lantern sway + delicate jade tassel bead clink (宫灯曳响)
    if (noiseBuffer) {
      const sway = ctx.createBufferSource();
      sway.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(580, t0);
      bp.frequency.exponentialRampToValueAtTime(1180, t0 + 0.09);
      bp.frequency.exponentialRampToValueAtTime(660, t0 + 0.2);
      bp.Q.value = 2.4;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, t0);
      sg.gain.linearRampToValueAtTime(0.14, t0 + 0.04);
      sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      sway.connect(bp);
      bp.connect(sg);
      sg.connect(sfxBus);
      sway.start(t0, nextRand() * 1.4, 0.26);
    }

    // Paired delicate jade tassel clinks
    const beadTimes = [t0 + 0.02, t0 + 0.072];
    const beadFreqs = [2520, 2980];
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(beadFreqs[i] * (0.97 + nextRand() * 0.06), beadTimes[i]);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, beadTimes[i]);
      g.gain.linearRampToValueAtTime(0.095 - i * 0.025, beadTimes[i] + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, beadTimes[i] + 0.085);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(beadTimes[i]);
      osc.stop(beadTimes[i] + 0.11);
    }

    // Faint lacquered wood frame creak
    const wood = ctx.createOscillator();
    wood.type = 'triangle';
    wood.frequency.setValueAtTime(310, t0 + 0.01);
    wood.frequency.exponentialRampToValueAtTime(245, t0 + 0.08);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.055, t0 + 0.01);
    wg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    wood.connect(wg);
    wg.connect(sfxBus);
    wood.start(t0 + 0.01);
    wood.stop(t0 + 0.11);
  }

  function playSfxBloom(t0) {
    // Plum-blossom ice-jade wind-chime pentatonic ascending harmonic arpeggio (梅花绽放·冰玉风铃泛音)
    const freqs = [
      IMPERIAL_AUDIO_NOTES.G4,
      IMPERIAL_AUDIO_NOTES.A4,
      IMPERIAL_AUDIO_NOTES.C5,
      IMPERIAL_AUDIO_NOTES.D5,
      IMPERIAL_AUDIO_NOTES.F5,
      IMPERIAL_AUDIO_NOTES.A5,
    ];
    for (let i = 0; i < freqs.length; i++) {
      const at = t0 + i * 0.052;
      const hz = freqs[i] * (0.996 + nextRand() * 0.008);
      const decay = 0.9 + i * 0.14;
      const amp = 0.115 - i * 0.008;

      // Pure crystal fundamental
      const o1 = ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(hz, at);
      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.0001, at);
      g1.gain.linearRampToValueAtTime(amp, at + 0.005);
      g1.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      o1.connect(g1);
      g1.connect(sfxBus);
      o1.start(at);
      o1.stop(at + decay + 0.04);

      // Delicate upper jade overtone (2.004x slight shimmer beat)
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(hz * 2.004, at);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, at);
      g2.gain.linearRampToValueAtTime(amp * 0.28, at + 0.003);
      g2.gain.exponentialRampToValueAtTime(0.0001, at + decay * 0.45);
      o2.connect(g2);
      g2.connect(sfxBus);
      o2.start(at);
      o2.stop(at + decay * 0.5 + 0.03);
    }

    // Whisper-soft spring breeze carrying petals
    if (noiseBuffer) {
      const breeze = ctx.createBufferSource();
      breeze.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, t0);
      bp.frequency.exponentialRampToValueAtTime(3200, t0 + 0.28);
      bp.frequency.exponentialRampToValueAtTime(1800, t0 + 0.58);
      bp.Q.value = 3.2;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t0);
      bg.gain.linearRampToValueAtTime(0.08, t0 + 0.09);
      bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.62);
      breeze.connect(bp);
      bp.connect(bg);
      bg.connect(sfxBus);
      breeze.start(t0, nextRand() * 1.4, 0.66);
    }
  }

  // --- Unlock & Lifecycle Handlers ---

  function detachUnlockListeners() {
    if (!unlockListenersAttached || typeof window === 'undefined') return;
    unlockListenersAttached = false;
    const events = ['pointerdown', 'keydown', 'click', 'touchstart'];
    for (let i = 0; i < events.length; i++) {
      window.removeEventListener(events[i], handleFirstGesture, true);
    }
  }

  function handleFirstGesture() {
    unlock();
  }

  function handleVisibilityChange() {
    if (typeof document === 'undefined') return;
    tabHidden = document.visibilityState === 'hidden';
    applyVolumes(0.25);
  }

  function attachBrowserListeners() {
    if (typeof window === 'undefined' || state.disposed) return;
    if (!unlockListenersAttached && state.supported) {
      unlockListenersAttached = true;
      const events = ['pointerdown', 'keydown', 'click', 'touchstart'];
      for (let i = 0; i < events.length; i++) {
        window.addEventListener(events[i], handleFirstGesture, { capture: true, passive: true });
      }
    }
    if (!visibilityListenerAttached && typeof document !== 'undefined') {
      visibilityListenerAttached = true;
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }
  }

  function unlock() {
    if (state.disposed || !state.supported) return false;
    if (!initGraph() || !ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        const maybePromise = ctx.resume();
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise
            .then(() => {
              if (state.disposed) return;
              state.unlocked = true;
              detachUnlockListeners();
              applyVolumes(0.25);
              applyMoodBed(state.mood, 1.0);
              if (!state.running) startScheduler();
              notifyListeners();
            })
            .catch(() => {});
        }
      } catch {
        // Wait for next user interaction
      }
    } else if (ctx.state === 'running') {
      state.unlocked = true;
      detachUnlockListeners();
      applyVolumes(0.2);
      if (!state.running) startScheduler();
      notifyListeners();
    }

    return true;
  }

  // --- Public API ---

  function setSceneMood(mood) {
    const nextMood = normalizeMood(mood);
    if (nextMood === state.mood) return state.mood;
    const prevMood = state.mood;
    state.mood = nextMood;

    if (ctx && !state.disposed) {
      applyMoodBed(nextMood, 1.2);
      // Gentle atmospheric transition cue when shifting across distinct halls
      if (ctx.state === 'running' && !state.muted && !tabHidden && prevMood !== nextMood) {
        const cfg = IMPERIAL_AUDIO_MOOD_CONFIGS[nextMood];
        const t0 = ctx.currentTime + 0.06;
        if (nextMood === 'court') {
          playBianzhongBell(IMPERIAL_AUDIO_NOTES.F3, t0, { velocity: 0.14, duration: 3.2 });
        } else if (nextMood === 'palace') {
          playGuqinNote(IMPERIAL_AUDIO_NOTES.G4, t0, { velocity: 0.22, duration: 2.8, harmonic: true });
          playGuqinNote(IMPERIAL_AUDIO_NOTES.C5, t0 + 0.36, { velocity: 0.2, duration: 2.8, harmonic: true });
        } else if (nextMood === 'garden') {
          playWaterRippleCascade(t0, cfg.scale);
        } else if (nextMood === 'night_street') {
          playPipaNote(IMPERIAL_AUDIO_NOTES.A3, t0, { velocity: 0.2, tremolo: false });
          playPipaNote(IMPERIAL_AUDIO_NOTES.E4, t0 + 0.22, { velocity: 0.18, tremolo: true });
        } else if (nextMood === 'war') {
          playWarDrumHit(t0, { velocity: 0.28, accent: true });
        } else if (cfg && cfg.scale.length > 0) {
          playGuqinNote(cfg.scale[0], t0, { velocity: 0.22, duration: 2.6, tone: cfg.guqinTone });
        }
      }
    }

    notifyListeners();
    return state.mood;
  }

  function playSfx(kind) {
    if (state.disposed || state.muted || !state.supported) return false;
    const normalized = normalizeSfx(kind);

    // Rate-limit rapid repeated drags (e.g., abacus beads) cleanly
    const nowMs = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const minGap = normalized === 'abacus' ? 28 : normalized === 'click' ? 35 : 55;
    if (lastSfxTimeMs[normalized] && nowMs - lastSfxTimeMs[normalized] < minGap) {
      return false;
    }
    lastSfxTimeMs[normalized] = nowMs;

    unlock();
    if (!ctx || !sfxBus) return false;
    const t0 = ctx.currentTime + 0.005;

    switch (normalized) {
      case 'seal':
        playSfxSeal(t0);
        break;
      case 'scroll':
        playSfxScroll(t0);
        break;
      case 'brush':
        playSfxBrush(t0);
        break;
      case 'abacus':
        playSfxAbacus(t0);
        break;
      case 'bell':
        playSfxBell(t0);
        break;
      case 'drum':
        playSfxDrum(t0);
        break;
      case 'whisper':
        playSfxWhisper(t0);
        break;
      case 'goblet':
        playSfxGoblet(t0);
        break;
      case 'lantern':
        playSfxLantern(t0);
        break;
      case 'bloom':
        playSfxBloom(t0);
        break;
      case 'click':
      default:
        playSfxClick(t0);
        break;
    }

    return true;
  }

  function setMuted(nextMuted) {
    state.muted = Boolean(nextMuted);
    if (!state.muted) {
      unlock();
    }
    applyVolumes(0.14);
    notifyListeners();
    return state.muted;
  }

  function toggleMute() {
    return setMuted(!state.muted);
  }

  function isMuted() {
    return state.muted;
  }

  function setVolume(vol) {
    state.volume = clamp01(vol);
    applyVolumes(0.12);
    notifyListeners();
    return state.volume;
  }

  function getVolume() {
    return state.volume;
  }

  function setBgmVolume(vol) {
    state.bgmVolume = clamp01(vol);
    applyVolumes(0.18);
    notifyListeners();
    return state.bgmVolume;
  }

  function setSfxVolume(vol) {
    state.sfxVolume = clamp01(vol);
    applyVolumes(0.08);
    notifyListeners();
    return state.sfxVolume;
  }

  function start() {
    if (state.disposed) return false;
    unlock();
    startScheduler();
    return true;
  }

  function stop() {
    stopScheduler();
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function getState() {
    return Object.freeze({
      supported: state.supported,
      unlocked: state.unlocked,
      running: state.running,
      muted: state.muted,
      volume: state.volume,
      bgmVolume: state.bgmVolume,
      sfxVolume: state.sfxVolume,
      mood: state.mood,
      disposed: state.disposed,
    });
  }

  function dispose() {
    if (state.disposed) return;
    state.disposed = true;
    stopScheduler();
    detachUnlockListeners();
    if (visibilityListenerAttached && typeof document !== 'undefined') {
      visibilityListenerAttached = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    listeners.clear();
    if (ctx) {
      const closingCtx = ctx;
      ctx = null;
      try {
        windSource?.stop();
      } catch {}
      try {
        windLfo?.stop();
      } catch {}
      try {
        droneOsc?.stop();
      } catch {}
      try {
        droneOscSub?.stop();
      } catch {}
      try {
        closingCtx.close();
      } catch {}
    }
    masterGain = null;
    bgmBus = null;
    sfxBus = null;
    reverbSend = null;
    reverbNode = null;
    windSource = null;
    windFilter = null;
    windGain = null;
    windLfo = null;
    windLfoGain = null;
    droneOsc = null;
    droneOscSub = null;
    droneFilter = null;
    droneGain = null;
    noiseBuffer = null;
  }

  // Arm automatic browser user-gesture unlock immediately on creation
  attachBrowserListeners();

  return Object.freeze({
    setSceneMood,
    playSfx,
    toggleMute,
    setMuted,
    isMuted,
    setVolume,
    getVolume,
    setBgmVolume,
    setSfxVolume,
    unlock,
    start,
    stop,
    subscribe,
    getState,
    dispose,
  });
}
