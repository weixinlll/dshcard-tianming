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
    droneGain: 0.032,
    windFreq: 320,
    windQ: 2.0,
    windGain: 0.026,
    windSweepHz: 0.07,
    windSweepDepth: 75,
    phraseMinMs: 4600,
    phraseMaxMs: 6800,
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
      [0, 3, 5, 4],
      [5, 6, 8, 5],
      [2, 3, 5, 4],
      [3, 5, 4, 0],
    ],
    harmonicChance: 0.36,
    xiaoChance: 0.34,
    bellChance: 0.14,
    drumCadence: false,
    guqinTone: 'open',
  }),
  court: Object.freeze({
    // 御案 / 奉天殿 / 金銮廷议：庄肃礼乐编钟 + 低沉古琴
    droneHz: IMPERIAL_AUDIO_NOTES.F2,
    droneGain: 0.036,
    windFreq: 210,
    windQ: 2.8,
    windGain: 0.011,
    windSweepHz: 0.05,
    windSweepDepth: 30,
    phraseMinMs: 4800,
    phraseMaxMs: 6800,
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
      [0, 3, 5, 3],
      [5, 3, 2, 0],
      [3, 4, 5, 6],
      [8, 6, 5, 3],
    ],
    harmonicChance: 0.18,
    xiaoChance: 0.22,
    bellChance: 0.42,
    drumCadence: false,
    guqinTone: 'solemn',
  }),
  shadow: Object.freeze({
    // 厂卫京师暗网：阴沉低音悬疑拨弦 + 夜风 + 幽微暗息
    droneHz: IMPERIAL_AUDIO_NOTES.D2,
    droneGain: 0.038,
    windFreq: 440,
    windQ: 3.0,
    windGain: 0.03,
    windSweepHz: 0.1,
    windSweepDepth: 120,
    phraseMinMs: 4400,
    phraseMaxMs: 6500,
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
      [0, 3, 5, 6],
      [5, 4, 3, 0],
      [3, 5, 7, 5],
      [0, 1, 3, 2],
    ],
    harmonicChance: 0.15,
    xiaoChance: 0.3,
    bellChance: 0.08,
    drumCadence: false,
    guqinTone: 'dark',
  }),
  palace: Object.freeze({
    // 坤宁宫雪夜 / 暖阁：清冽冬夜高音《梅花三弄》古琴泛音 + 空灵洞箫
    droneHz: IMPERIAL_AUDIO_NOTES.C3,
    droneGain: 0.02,
    windFreq: 560,
    windQ: 2.6,
    windGain: 0.017,
    windSweepHz: 0.06,
    windSweepDepth: 85,
    phraseMinMs: 4400,
    phraseMaxMs: 6400,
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
      [3, 5, 6, 3],
      [5, 6, 7, 4],
      [0, 3, 4, 5],
      [6, 5, 3, 1],
    ],
    harmonicChance: 0.72,
    xiaoChance: 0.38,
    bellChance: 0.1,
    drumCadence: false,
    guqinTone: 'crystal',
  }),
  war: Object.freeze({
    // 九边烽火：沉浑边塞战鼓节奏 + 低啸朔风 + 苍凉拨弦
    droneHz: IMPERIAL_AUDIO_NOTES.D2,
    droneGain: 0.038,
    windFreq: 390,
    windQ: 1.8,
    windGain: 0.042,
    windSweepHz: 0.14,
    windSweepDepth: 165,
    phraseMinMs: 4200,
    phraseMaxMs: 5800,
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
      [3, 6, 5, 3],
      [0, 1, 3, 6],
      [6, 4, 3, 1],
      [3, 4, 6, 3],
    ],
    harmonicChance: 0.12,
    xiaoChance: 0.2,
    bellChance: 0.1,
    drumCadence: true,
    guqinTone: 'martial',
  }),
  garden: Object.freeze({
    // 退朝御花园 / 晨曦午膳：午后太液池古琴水韵清雅五声（明朗 G 宫 / D 徵）
    droneHz: IMPERIAL_AUDIO_NOTES.G2,
    droneGain: 0.02,
    windFreq: 480,
    windQ: 2.4,
    windGain: 0.015,
    windSweepHz: 0.055,
    windSweepDepth: 65,
    phraseMinMs: 4500,
    phraseMaxMs: 6600,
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
      [0, 2, 3, 5],
      [3, 5, 6, 8],
      [5, 4, 3, 0],
      [2, 3, 4, 6],
    ],
    harmonicChance: 0.48,
    xiaoChance: 0.3,
    bellChance: 0.06,
    waterRippleChance: 0.42,
    drumCadence: false,
    guqinTone: 'open',
  }),
  night_street: Object.freeze({
    // 微服夜行 / 乾清夜宴：夜箫琵琶与远方轻打更声（沉郁流丽 A 羽 / E 羽）
    droneHz: IMPERIAL_AUDIO_NOTES.A2,
    droneGain: 0.025,
    windFreq: 360,
    windQ: 2.5,
    windGain: 0.019,
    windSweepHz: 0.07,
    windSweepDepth: 85,
    phraseMinMs: 4300,
    phraseMaxMs: 6300,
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
      [5, 7, 8, 6],
      [3, 5, 6, 8],
      [8, 7, 5, 3],
      [5, 6, 3, 0],
    ],
    harmonicChance: 0.22,
    xiaoChance: 0.46,
    bellChance: 0.04,
    pipaChance: 0.68,
    nightWatchChance: 0.28,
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

  const settingsKey = 'tianming.audio.v1';
  let saved = {};
  try {
    saved = JSON.parse(window.localStorage.getItem(settingsKey)) || {};
  } catch {
    // The host can disable storage for embedded views.
  }

  function rememberMix() {
    try {
      const { muted, bgmVolume, sfxVolume } = state;
      window.localStorage.setItem(settingsKey, JSON.stringify({ muted, bgmVolume, sfxVolume }));
    } catch {
      // In-memory controls remain available.
    }
  }

  // Engine state
  const state = {
    supported: hasBrowserAudio(),
    unlocked: false,
    running: false,
    muted: Boolean(options.muted ?? saved.muted ?? false),
    volume: clamp01(options.volume ?? 0.78),
    bgmVolume: clamp01(options.bgmVolume ?? saved.bgmVolume ?? 0.22),
    sfxVolume: clamp01(options.sfxVolume ?? saved.sfxVolume ?? 0.78),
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
  let active = !options.deferStart;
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

  function createNoiseBuffer(audioCtx, durationSec = 4.0) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const fadeSamples = Math.min(Math.floor(sampleRate * 0.4), Math.floor(length * 0.25));
    const warmup = 256;
    const totalLen = length + fadeSamples;
    const temp = new Float32Array(totalLen);

    // Gently lowpass-filtered pink-ish noise (silky warmth, zero harsh upper-treble hiss)
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let lp = 0;
    for (let i = 0; i < warmup + totalLen; i++) {
      const white = nextRand() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      const pink = (b0 + b1 + b2 + white * 0.14) * 0.78;
      lp = lp * 0.55 + pink * 0.45;
      if (i >= warmup) {
        temp[i - warmup] = Math.max(-0.95, Math.min(0.95, lp));
      }
    }

    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    data.set(temp.subarray(0, length));

    // Smooth 0.4s Hann crossfade across loop seam so windSource loops with zero audible click
    for (let i = 0; i < fadeSamples; i++) {
      const phase = i / Math.max(1, fadeSamples);
      const fadeIn = 0.5 * (1 - Math.cos(Math.PI * phase));
      const fadeOut = 0.5 * (1 + Math.cos(Math.PI * phase));
      data[i] = temp[length + i] * fadeOut + temp[i] * fadeIn;
    }
    return buffer;
  }

  function wireWarmStereoDelay(audioCtx, sendNode, destNode) {
    // Ultra-lightweight warm stereo dual-tap feedback delay (zero FFT ConvolverNode CPU spikes)
    const delayL = audioCtx.createDelay(1.0);
    delayL.delayTime.value = 0.28;
    const delayR = audioCtx.createDelay(1.0);
    delayR.delayTime.value = 0.37;

    const dampL = audioCtx.createBiquadFilter();
    dampL.type = 'lowpass';
    dampL.frequency.value = 1600;
    dampL.Q.value = 0.7;

    const dampR = audioCtx.createBiquadFilter();
    dampR.type = 'lowpass';
    dampR.frequency.value = 1600;
    dampR.Q.value = 0.7;

    const fbL = audioCtx.createGain();
    fbL.gain.value = 0.24;
    const fbR = audioCtx.createGain();
    fbR.gain.value = 0.24;

    sendNode.connect(delayL);
    sendNode.connect(delayR);

    delayL.connect(dampL);
    dampL.connect(fbL);
    fbL.connect(delayL);

    delayR.connect(dampR);
    dampR.connect(fbR);
    fbR.connect(delayR);

    if (typeof audioCtx.createChannelMerger === 'function') {
      const merger = audioCtx.createChannelMerger(2);
      dampL.connect(merger, 0, 0);
      dampR.connect(merger, 0, 1);
      merger.connect(destNode);
    } else {
      dampL.connect(destNode);
      dampR.connect(destNode);
    }
  }

  function applyVolumes(rampSec = 0.12) {
    if (!ctx || !masterGain || !bgmBus || !sfxBus) return;
    const now = ctx.currentTime;
    const targetMaster = !active || state.muted || tabHidden ? 0 : state.volume;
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

    noiseBuffer = createNoiseBuffer(ctx, 4.0);

    // Master chain: dry + lightweight warm stereo delay -> soft limiter -> masterGain -> destination
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -15;
    compressor.knee.value = 24;
    compressor.ratio.value = 2.5;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.28;

    masterGain = ctx.createGain();
    masterGain.gain.value = state.muted ? 0 : state.volume;

    bgmBus = ctx.createGain();
    bgmBus.gain.value = state.bgmVolume;

    sfxBus = ctx.createGain();
    sfxBus.gain.value = state.sfxVolume;

    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.26;
    wireWarmStereoDelay(ctx, reverbSend, compressor);

    bgmBus.connect(compressor);
    bgmBus.connect(reverbSend);
    sfxBus.connect(compressor);

    const sfxReverbTap = ctx.createGain();
    sfxReverbTap.gain.value = 0.2;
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
    velocity = 0.3,
    duration = 2.8,
    harmonic = false,
    slide = 'none', // 'none' | 'up' | 'down' | 'vibrato'
    tone = 'open',  // 'open' | 'solemn' | 'dark' | 'crystal' | 'martial'
  } = {}) {
    if (!ctx || !bgmBus) return;
    const t0 = Math.max(ctx.currentTime + 0.02, startTime);
    const attack = harmonic ? 0.024 : 0.02;
    const dur = Math.max(0.45, duration);
    const stopAt = t0 + dur + 0.06;

    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t0);
    out.gain.linearRampToValueAtTime(velocity, t0 + attack);
    out.gain.exponentialRampToValueAtTime(Math.max(0.0005, velocity * 0.4), t0 + Math.max(attack + 0.05, dur * 0.3));
    out.gain.exponentialRampToValueAtTime(0.0002, t0 + dur);
    out.gain.linearRampToValueAtTime(0, stopAt - 0.02);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const brightMult = harmonic ? 4.8 : tone === 'martial' ? 4.2 : tone === 'dark' ? 2.6 : 3.6;
    filter.frequency.setValueAtTime(Math.min(4400, freq * brightMult), t0);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(180, freq * (harmonic ? 2.2 : 1.35)),
      t0 + Math.min(0.65, dur * 0.42)
    );
    filter.Q.value = harmonic ? 1.5 : 0.95;

    // Fundamental + warm 2nd & 3rd silk-string partials
    const osc1 = ctx.createOscillator();
    osc1.type = harmonic ? 'sine' : 'triangle';
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';

    const g1 = ctx.createGain();
    g1.gain.value = harmonic ? 0.86 : 0.74;
    const g2 = ctx.createGain();
    g2.gain.value = harmonic ? 0.22 : tone === 'dark' ? 0.2 : 0.3;
    const g3 = ctx.createGain();
    g3.gain.value = harmonic ? 0.06 : 0.1;

    // Silk pitch glide (绰 / 注) or delicate vibrato (吟)
    const startMult = slide === 'up' ? 0.945 : slide === 'down' ? 1.055 : 1.0;
    osc1.frequency.setValueAtTime(freq * startMult, t0);
    osc2.frequency.setValueAtTime(freq * 2 * startMult, t0);
    osc3.frequency.setValueAtTime(freq * 3 * startMult, t0);

    if (slide === 'up' || slide === 'down') {
      const glideDur = 0.12 + nextRand() * 0.07;
      osc1.frequency.exponentialRampToValueAtTime(freq, t0 + glideDur);
      osc2.frequency.exponentialRampToValueAtTime(freq * 2, t0 + glideDur);
      osc3.frequency.exponentialRampToValueAtTime(freq * 3, t0 + glideDur);
    } else if (slide === 'vibrato' && !harmonic) {
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      vib.frequency.value = 3.8 + nextRand() * 0.6;
      vibGain.gain.setValueAtTime(0, t0);
      vibGain.gain.linearRampToValueAtTime(freq * 0.004, t0 + 0.35);
      vibGain.gain.exponentialRampToValueAtTime(0.0002, t0 + dur * 0.85);
      vibGain.gain.linearRampToValueAtTime(0, stopAt - 0.02);
      vib.connect(vibGain);
      vibGain.connect(osc1.frequency);
      vib.start(t0);
      vib.stop(stopAt);
    }

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(filter);
    g2.connect(filter);
    g3.connect(filter);
    filter.connect(out);
    out.connect(bgmBus);

    // Subtle ultra-soft silk fingertip touch (zero harsh noise pop)
    if (noiseBuffer) {
      const pluck = ctx.createBufferSource();
      pluck.buffer = noiseBuffer;
      const pluckBp = ctx.createBiquadFilter();
      pluckBp.type = 'bandpass';
      pluckBp.frequency.value = harmonic ? Math.min(3400, freq * 2.6) : 1450 + nextRand() * 380;
      pluckBp.Q.value = 2.0;
      const pluckGain = ctx.createGain();
      const bite = velocity * (harmonic ? 0.04 : 0.06);
      pluckGain.gain.setValueAtTime(0, t0);
      pluckGain.gain.linearRampToValueAtTime(bite, t0 + 0.008);
      pluckGain.gain.linearRampToValueAtTime(0, t0 + 0.026);
      pluck.connect(pluckBp);
      pluckBp.connect(pluckGain);
      pluckGain.connect(bgmBus);
      pluck.start(t0, nextRand() * 1.8, 0.04);
    }

    osc1.start(t0);
    osc2.start(t0);
    osc3.start(t0);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  /**
   * Dongxiao Vertical Bamboo Flute (洞箫空灵气声长音)
   */
  function playDongxiaoNote(freq, startTime, { velocity = 0.14, duration = 3.2 } = {}) {
    if (!ctx || !bgmBus) return;
    const t0 = Math.max(ctx.currentTime + 0.02, startTime);
    const dur = Math.max(1.0, duration);
    const attack = Math.min(0.6, Math.max(0.28, dur * 0.24));
    const release = Math.min(1.1, dur * 0.36);
    const sustainEnd = Math.max(attack + 0.08, dur - release);
    const stopAt = t0 + dur + 0.06;

    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t0);
    out.gain.linearRampToValueAtTime(velocity, t0 + attack);
    out.gain.linearRampToValueAtTime(velocity * 0.86, t0 + sustainEnd);
    out.gain.exponentialRampToValueAtTime(0.0002, t0 + dur);
    out.gain.linearRampToValueAtTime(0, stopAt - 0.02);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';

    // Gentle bamboo breath pitch scoop on onset
    osc1.frequency.setValueAtTime(freq * 0.982, t0);
    osc1.frequency.exponentialRampToValueAtTime(freq, t0 + 0.24);
    osc2.frequency.setValueAtTime(freq * 2 * 0.982, t0);
    osc2.frequency.exponentialRampToValueAtTime(freq * 2, t0 + 0.24);

    // Subtle organic breath vibrato
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.value = 4.2 + nextRand() * 0.5;
    vibGain.gain.setValueAtTime(0, t0);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0045, t0 + attack + 0.3);
    vibGain.gain.linearRampToValueAtTime(0, stopAt - 0.02);
    vib.connect(vibGain);
    vibGain.connect(osc1.frequency);

    const g1 = ctx.createGain();
    g1.gain.value = 0.86;
    const g2 = ctx.createGain();
    g2.gain.value = 0.11;

    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = Math.min(2800, freq * 3.4);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(toneFilter);
    g2.connect(toneFilter);
    toneFilter.connect(out);

    // Soft resonant air-jet breath noise centered on flute pitch
    if (noiseBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = noiseBuffer;
      air.loop = true;
      const airBp = ctx.createBiquadFilter();
      airBp.type = 'bandpass';
      airBp.frequency.value = Math.min(2800, freq * 1.98);
      airBp.Q.value = 7.0;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.16;
      air.connect(airBp);
      airBp.connect(airGain);
      airGain.connect(out);
      air.start(t0, nextRand() * 1.8);
      air.stop(stopAt);
    }

    out.connect(bgmBus);
    osc1.start(t0);
    osc2.start(t0);
    vib.start(t0);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    vib.stop(stopAt);
  }

  /**
   * Ancient Bronze Bianzhong Chime Bell (远景青铜编钟余韵)
   */
  function playBianzhongBell(freq, startTime, { velocity = 0.2, duration = 3.8, targetBus = null } = {}) {
    if (!ctx) return;
    const bus = targetBus || bgmBus;
    if (!bus) return;
    const t0 = Math.max(ctx.currentTime + 0.015, startTime);
    const isSfx = bus === sfxBus;
    const attack = isSfx ? 0.012 : 0.022;

    // Characteristic bronze bell inharmonic partial ratios
    const partials = [
      { ratio: 1.0, amp: 0.72, decay: duration },
      { ratio: 2.0, amp: 0.32, decay: duration * 0.7 },
      { ratio: 2.756, amp: 0.18, decay: duration * 0.4 },
      { ratio: 4.07, amp: 0.1, decay: duration * 0.22 },
    ];

    const bellBus = ctx.createGain();
    bellBus.gain.value = velocity;
    bellBus.connect(bus);

    for (let i = 0; i < partials.length; i++) {
      const p = partials[i];
      const pDur = Math.max(0.22, p.decay);
      const pStop = t0 + pDur + 0.06;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.ratio, t0);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0, t0);
      pg.gain.linearRampToValueAtTime(p.amp, t0 + attack);
      pg.gain.exponentialRampToValueAtTime(0.0002, t0 + pDur);
      pg.gain.linearRampToValueAtTime(0, pStop - 0.02);
      osc.connect(pg);
      pg.connect(bellBus);
      osc.start(t0);
      osc.stop(pStop);
    }

    // Soft padded wooden mallet thump
    if (noiseBuffer) {
      const mallet = ctx.createBufferSource();
      mallet.buffer = noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(0, t0);
      mg.gain.linearRampToValueAtTime(velocity * (isSfx ? 0.28 : 0.14), t0 + 0.012);
      mg.gain.linearRampToValueAtTime(0, t0 + 0.044);
      mallet.connect(lp);
      lp.connect(mg);
      mg.connect(bus);
      mallet.start(t0, nextRand() * 1.5, 0.06);
    }
  }

  /**
   * Frontier Oxhide War Drum (边塞牛皮战鼓)
   */
  function playWarDrumHit(startTime, { velocity = 0.4, accent = true, targetBus = null } = {}) {
    if (!ctx) return;
    const bus = targetBus || bgmBus;
    if (!bus) return;
    const t0 = Math.max(ctx.currentTime + 0.012, startTime);
    const isSfx = bus === sfxBus;
    const dur = accent ? 0.52 : 0.34;
    const stopAt = t0 + dur + 0.06;

    // Main taut membrane pitch sweep
    const body = ctx.createOscillator();
    body.type = 'sine';
    const startHz = accent ? 124 : 106;
    const endHz = accent ? 45 : 49;
    body.frequency.setValueAtTime(startHz, t0);
    body.frequency.exponentialRampToValueAtTime(endHz, t0 + 0.14);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0, t0);
    bodyGain.gain.linearRampToValueAtTime(velocity, t0 + (isSfx ? 0.008 : 0.018));
    bodyGain.gain.exponentialRampToValueAtTime(0.0002, t0 + dur);
    bodyGain.gain.linearRampToValueAtTime(0, stopAt - 0.02);

    body.connect(bodyGain);
    bodyGain.connect(bus);
    body.start(t0);
    body.stop(stopAt);

    // Warm oxhide drumhead brush
    if (noiseBuffer) {
      const slap = ctx.createBufferSource();
      slap.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(accent ? 420 : 520, t0);
      bp.Q.value = 1.4;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0, t0);
      sg.gain.linearRampToValueAtTime(velocity * (isSfx ? 0.36 : 0.18), t0 + 0.01);
      sg.gain.linearRampToValueAtTime(0, t0 + 0.052);
      slap.connect(bp);
      bp.connect(sg);
      sg.connect(bus);
      slap.start(t0, nextRand() * 1.5, 0.07);
    }
  }

  /**
   * Ming Pear-Wood Pipa Pluck & Gentle Tremolo (明代琵琶温润弹挑)
   */
  function playPipaNote(freq, startTime, { velocity = 0.22, tremolo = false } = {}) {
    if (!ctx || !bgmBus) return;
    const t0 = Math.max(ctx.currentTime + 0.02, startTime);
    const hits = tremolo ? [0, 0.115] : [0];

    for (let hIdx = 0; hIdx < hits.length; hIdx++) {
      const at = t0 + hits[hIdx];
      const v = velocity * (hIdx === 0 ? 1 : 0.68);
      const dur = tremolo ? 0.78 : 1.35;
      const stopAt = at + dur + 0.06;

      // Warm triangle fundamental + pure sine harmonic (zero harsh sawtooth edge)
      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, at);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, at);

      const osc3 = ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 3, at);

      // Warm pear-wood soundboard lowpass shaping
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(3600, freq * 4.6), at);
      lp.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.55), at + 0.32);
      lp.Q.value = 1.1;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(v, at + 0.018);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0005, v * 0.28), at + 0.24);
      env.gain.exponentialRampToValueAtTime(0.0002, at + dur);
      env.gain.linearRampToValueAtTime(0, stopAt - 0.02);

      const g1 = ctx.createGain();
      g1.gain.value = 0.76;
      const g2 = ctx.createGain();
      g2.gain.value = 0.28;
      const g3 = ctx.createGain();
      g3.gain.value = 0.08;

      osc1.connect(g1);
      osc2.connect(g2);
      osc3.connect(g3);
      g1.connect(lp);
      g2.connect(lp);
      g3.connect(lp);
      lp.connect(env);
      env.connect(bgmBus);

      // Subtle ultra-soft 0.06 silk string touch with 15ms smooth attack/decay
      if (noiseBuffer) {
        const snap = ctx.createBufferSource();
        snap.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1950 + nextRand() * 350;
        bp.Q.value = 2.0;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0, at);
        ng.gain.linearRampToValueAtTime(v * 0.06, at + 0.008);
        ng.gain.linearRampToValueAtTime(0, at + 0.023);
        snap.connect(bp);
        bp.connect(ng);
        ng.connect(bgmBus);
        snap.start(at, nextRand() * 1.8, 0.035);
      }

      osc1.start(at);
      osc2.start(at);
      osc3.start(at);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      osc3.stop(stopAt);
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
      const at = t0 + i * (0.18 + nextRand() * 0.08);
      const hz = notes[i] * (notes[i] < 440 ? 2 : 1);
      const stopAt = at + 1.52;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz * 0.992, at);
      osc.frequency.exponentialRampToValueAtTime(hz, at + 0.05);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.08 - i * 0.012, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0002, at + 1.45);
      g.gain.linearRampToValueAtTime(0, stopAt - 0.02);
      osc.connect(g);
      g.connect(bgmBus);
      osc.start(at);
      osc.stop(stopAt);
    }
  }

  /**
   * Distant Ming Beijing Night-Watchman Clapper & Muted Gong (远方轻打更声：梆—梆—铛)
   */
  function playNightWatchClapper(startTime) {
    if (!ctx || !bgmBus) return;
    const t0 = Math.max(ctx.currentTime + 0.02, startTime);

    function fireWoodBang(at, amp) {
      const stopAt = at + 0.14;
      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(920, at);
      o1.frequency.exponentialRampToValueAtTime(750, at + 0.05);

      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(1520, at);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1700; // Soft distant air attenuation

      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(amp, at + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0002, at + 0.095);
      g.gain.linearRampToValueAtTime(0, stopAt - 0.02);

      o1.connect(lp);
      o2.connect(lp);
      lp.connect(g);
      g.connect(bgmBus);
      o1.start(at);
      o2.start(at);
      o1.stop(stopAt);
      o2.stop(stopAt);
    }

    // Two gentle distant wooden clapper beats ("梆—梆")
    fireWoodBang(t0, 0.09);
    fireWoodBang(t0 + 0.36, 0.075);

    // Distant muted brass hand-gong ("铛…")
    playBianzhongBell(IMPERIAL_AUDIO_NOTES.E3, t0 + 0.72, {
      velocity: 0.065,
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
    const minMs = Math.max(4200, cfg.phraseMinMs || 4200);
    const maxMs = Math.max(minMs + 400, Math.min(6800, cfg.phraseMaxMs || 6800));

    if (ctx && ctx.state === 'running' && !state.muted && !tabHidden) {
      phraseCounter += 1;
      const now = ctx.currentTime + 0.28;
      const motif = pick(cfg.motifs);
      const scale = cfg.scale;

      // Grounding bass open-string pluck
      if (phraseCounter % 2 === 1 || nextRand() < 0.55) {
        const bassHz = pick(cfg.bass);
        playGuqinNote(bassHz, now, {
          velocity: state.mood === 'palace' ? 0.17 : 0.24,
          duration: 3.4,
          harmonic: false,
          slide: 'none',
          tone: cfg.guqinTone,
        });
      }

      // Expressive serene pentatonic guqin / pipa melody phrase (max 3-4 notes)
      let cursor = now + 0.18;
      const stepCount = Math.min(4, Math.min(motif.length, 3 + Math.floor(nextRand() * 2)));
      const usePipaLead = Boolean(cfg.pipaChance && nextRand() < cfg.pipaChance);
      for (let i = 0; i < stepCount; i++) {
        const idx = motif[i] % scale.length;
        const hz = scale[idx];
        if (usePipaLead) {
          playPipaNote(hz, cursor, {
            velocity: 0.19 * (0.85 + nextRand() * 0.22),
            tremolo: i === stepCount - 1 && nextRand() < 0.32,
          });
          cursor += 0.44 + nextRand() * 0.34;
        } else {
          const useHarmonic = nextRand() < cfg.harmonicChance;
          const slideRoll = nextRand();
          const slide = useHarmonic
            ? 'none'
            : slideRoll < 0.22
              ? 'up'
              : slideRoll < 0.34
                ? 'down'
                : slideRoll < 0.5
                  ? 'vibrato'
                  : 'none';

          playGuqinNote(hz, cursor, {
            velocity: (useHarmonic ? 0.21 : 0.25) * (0.86 + nextRand() * 0.22),
            duration: useHarmonic ? 2.9 : 2.4 + nextRand() * 1.1,
            harmonic: useHarmonic,
            slide,
            tone: cfg.guqinTone,
          });
          cursor += (state.mood === 'war' ? 0.46 : 0.58) + nextRand() * 0.38;
        }
      }

      // Choose at most one subtle atmospheric ornament per phrase so voices stay clean & serene
      if (cfg.waterRippleChance && nextRand() < cfg.waterRippleChance) {
        playWaterRippleCascade(now + 1.45 + nextRand() * 0.5, scale);
      } else if (nextRand() < cfg.xiaoChance) {
        const xiaoIdx = Math.min(scale.length - 1, Math.max(2, pick(motif)));
        const xiaoHz = scale[xiaoIdx] * (scale[xiaoIdx] < 180 ? 2 : 1);
        playDongxiaoNote(xiaoHz, now + 0.85 + nextRand() * 0.45, {
          velocity: state.mood === 'shadow' ? 0.1 : 0.13,
          duration: 3.1 + nextRand() * 1.2,
        });
      } else if (nextRand() < cfg.bellChance) {
        const bellHz = pick([IMPERIAL_AUDIO_NOTES.F3, IMPERIAL_AUDIO_NOTES.C4, IMPERIAL_AUDIO_NOTES.G3, IMPERIAL_AUDIO_NOTES.D3]);
        playBianzhongBell(bellHz, now + 0.35 + nextRand() * 0.7, {
          velocity: state.mood === 'court' ? 0.16 : 0.1,
          duration: 3.9,
        });
      } else if (cfg.nightWatchChance && phraseCounter % 3 === 0 && nextRand() < cfg.nightWatchChance + 0.25) {
        playNightWatchClapper(now + 1.55 + nextRand() * 0.45);
      }
    }

    const delayMs = minMs + Math.floor(nextRand() * (maxMs - minMs));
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
      const now = ctx.currentTime + 0.24;
      // 4-step ominous frontier cadence: DONG ... dong-da ... DONG ...
      const step = drumBeatStep % 4;
      drumBeatStep += 1;
      if (step === 0) {
        playWarDrumHit(now, { velocity: 0.3, accent: true });
      } else if (step === 2) {
        playWarDrumHit(now, { velocity: 0.21, accent: false });
        playWarDrumHit(now + 0.3, { velocity: 0.26, accent: true });
      } else if (step === 3 && nextRand() < 0.4) {
        playWarDrumHit(now + 0.16, { velocity: 0.16, accent: false });
      }
      drumTimer = setTimeout(scheduleWarDrums, 960);
      return;
    }

    // Entering a war scene restarts this timer.
  }

  function startScheduler() {
    if (!active || state.disposed || state.running || state.muted || tabHidden || !state.bgmVolume) return;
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
    if (tabHidden) stopScheduler();
    else if (active && state.unlocked) unlock();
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
    if (!active || state.disposed || !state.supported || state.muted || tabHidden) return false;
    if (ctx?.state === 'running' && state.unlocked && state.running) return true;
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
      if (state.running) {
        drumBeatStep = 0;
        scheduleWarDrums();
      }
      // Gentle atmospheric transition cue when shifting across distinct halls
      if (ctx.state === 'running' && !state.muted && !tabHidden && prevMood !== nextMood) {
        const cfg = IMPERIAL_AUDIO_MOOD_CONFIGS[nextMood];
        const t0 = ctx.currentTime + 0.14;
        if (nextMood === 'court') {
          playBianzhongBell(IMPERIAL_AUDIO_NOTES.F3, t0, { velocity: 0.13, duration: 3.2 });
        } else if (nextMood === 'palace') {
          playGuqinNote(IMPERIAL_AUDIO_NOTES.G4, t0, { velocity: 0.19, duration: 2.8, harmonic: true });
          playGuqinNote(IMPERIAL_AUDIO_NOTES.C5, t0 + 0.4, { velocity: 0.17, duration: 2.8, harmonic: true });
        } else if (nextMood === 'garden') {
          playWaterRippleCascade(t0, cfg.scale);
        } else if (nextMood === 'night_street') {
          playPipaNote(IMPERIAL_AUDIO_NOTES.A3, t0, { velocity: 0.17, tremolo: false });
          playPipaNote(IMPERIAL_AUDIO_NOTES.E4, t0 + 0.28, { velocity: 0.15, tremolo: false });
        } else if (nextMood !== 'war' && cfg && cfg.scale.length > 0) {
          playGuqinNote(cfg.scale[0], t0, { velocity: 0.19, duration: 2.6, tone: cfg.guqinTone });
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
    rememberMix();
    if (state.muted) stopScheduler();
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
    rememberMix();
    if (!state.bgmVolume) stopScheduler();
    else if (!state.running) unlock();
    applyVolumes(0.18);
    notifyListeners();
    return state.bgmVolume;
  }

  function setSfxVolume(vol) {
    state.sfxVolume = clamp01(vol);
    rememberMix();
    applyVolumes(0.08);
    notifyListeners();
    return state.sfxVolume;
  }

  function start() {
    if (state.disposed) return false;
    active = true;
    tabHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
    attachBrowserListeners();
    if (ctx) unlock();
    applyVolumes(0.2);
    return true;
  }

  function stop() {
    active = false;
    detachUnlockListeners();
    stopScheduler();
    applyVolumes(0.2);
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

  if (active) start();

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
