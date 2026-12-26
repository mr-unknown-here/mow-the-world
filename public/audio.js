// ================= Mow The World – Adaptive Procedural BGM & Layered SFX =================
// Zero external audio files — 100% Web Audio API synthesis with dynamic combat crossfading,
// warm shop filtering, continuous engine/nitro/mow loops, and studio-compressed SFX.

let ctx = null;
let master = null, comp = null;
let musicBus = null, shopFilter = null, peacefulBus = null, combatBus = null;
let sfxBus = null, noiseBuf = null;

// Continuous vehicle / nitro nodes
let engOsc1 = null, engOsc2 = null, engFilter = null, engGain = null;
let nitroSrc = null, nitroFilter = null, nitroGain = null;
let mowLastAt = 0;

// Settings persisted safely in localStorage (iframe-safe!)
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
let musicOn = lsGet('mtw_music') !== '0';
let sfxOn = lsGet('mtw_sfx') !== '0';
let combatLevel = 0; // 0..1 smooth crossfade
let bossMode = false;
let feverMode = false;
let inShop = false;
let inCutscene = false;

// BGM lookahead scheduler (116 BPM, 16th-note resolution)
const BPM = 116;
const STEP_DUR = 60 / BPM / 4; // ~0.1293s per 16th note
let bgmTimer = null, nextStepTime = 0, stepIdx = 0;

// MIDI note helper
const m2f = m => 440 * Math.pow(2, (m - 69) / 12);

// 4-bar sunlit G Major progression: G -> D -> Em -> C (repeated twice for 8-bar melody)
const CHORDS = [
  { root: 43, triad: [55, 59, 62, 67], arp: [67, 71, 74, 79] }, // G
  { root: 38, triad: [50, 54, 57, 62], arp: [62, 66, 69, 74] }, // D
  { root: 40, triad: [52, 55, 59, 64], arp: [64, 67, 71, 76] }, // Em
  { root: 48, triad: [48, 52, 55, 60], arp: [60, 64, 67, 72] }  // C
];

// Catchy 8-bar (128-step, mapped on 8th notes = 64 entries) cheerful marimba/acoustic melody
// 0 = rest; MIDI numbers in G major pentatonic/diatonic
const MELODY_8TH = [
  // Bar 1 (G)     Bar 2 (D)       Bar 3 (Em)      Bar 4 (C)
  74, 0, 76, 79,   78, 0, 74, 0,   71, 0, 74, 76,  72, 0, 67, 0,
  74, 76, 79, 0,   81, 0, 78, 74,  76, 0, 74, 71,  72, 74, 76, 0,
  // Bar 5 (G)     Bar 6 (D)       Bar 7 (Em)      Bar 8 (C -> turnaround)
  79, 0, 76, 74,   78, 0, 81, 78,  79, 0, 76, 71,  72, 0, 74, 76,
  79, 76, 74, 71,  74, 0, 78, 0,   76, 74, 71, 67, 72, 0, 74, 0
];

function createNoiseBuffer(ac) {
  const len = ac.sampleRate * 2;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    // Slight warm pink tilt
    last = 0.85 * last + 0.15 * w;
    data[i] = w * 0.65 + last * 0.35;
  }
  return buf;
}

export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch { return; }

    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;

    master = ctx.createGain();
    master.gain.value = 0.88;
    master.connect(comp).connect(ctx.destination);

    // Music buses
    musicBus = ctx.createGain();
    musicBus.gain.value = musicOn ? 0.34 : 0.0001;
    shopFilter = ctx.createBiquadFilter();
    shopFilter.type = 'lowpass';
    shopFilter.frequency.value = 16000;
    shopFilter.Q.value = 0.7;
    musicBus.connect(shopFilter).connect(master);

    peacefulBus = ctx.createGain();
    peacefulBus.gain.value = 1.0;
    peacefulBus.connect(musicBus);

    combatBus = ctx.createGain();
    combatBus.gain.value = 0.0001;
    combatBus.connect(musicBus);

    // SFX bus
    sfxBus = ctx.createGain();
    sfxBus.gain.value = sfxOn ? 0.92 : 0.0001;
    sfxBus.connect(master);

    noiseBuf = createNoiseBuffer(ctx);
    setupContinuousLoops();
    startBGM();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function setupContinuousLoops() {
  // Subtle warm tractor/V8 engine purr (only audible when mounted)
  engOsc1 = ctx.createOscillator();
  engOsc2 = ctx.createOscillator();
  engOsc1.type = 'sawtooth';
  engOsc2.type = 'triangle';
  engOsc1.frequency.value = 44;
  engOsc2.frequency.value = 88;

  engFilter = ctx.createBiquadFilter();
  engFilter.type = 'lowpass';
  engFilter.frequency.value = 220;
  engFilter.Q.value = 2.4;

  engGain = ctx.createGain();
  engGain.gain.value = 0.0001;

  engOsc1.connect(engFilter);
  engOsc2.connect(engFilter);
  engFilter.connect(engGain).connect(sfxBus);
  engOsc1.start();
  engOsc2.start();

  // Nitro turbo jet whoosh (bandpass filtered noise)
  nitroSrc = ctx.createBufferSource();
  nitroSrc.buffer = noiseBuf;
  nitroSrc.loop = true;

  nitroFilter = ctx.createBiquadFilter();
  nitroFilter.type = 'bandpass';
  nitroFilter.frequency.value = 650;
  nitroFilter.Q.value = 1.2;

  nitroGain = ctx.createGain();
  nitroGain.gain.value = 0.0001;

  nitroSrc.connect(nitroFilter).connect(nitroGain).connect(sfxBus);
  nitroSrc.start();
}

export function isMusicEnabled() { return musicOn; }
export function isSfxEnabled() { return sfxOn; }

export function setMusicEnabled(v) {
  musicOn = !!v;
  lsSet('mtw_music', musicOn ? '1' : '0');
  if (ctx && musicBus) {
    musicBus.gain.setTargetAtTime(musicOn ? 0.34 : 0.0001, ctx.currentTime, 0.08);
  }
}

export function setSfxEnabled(v) {
  sfxOn = !!v;
  lsSet('mtw_sfx', sfxOn ? '1' : '0');
  if (ctx && sfxBus) {
    sfxBus.gain.setTargetAtTime(sfxOn ? 0.92 : 0.0001, ctx.currentTime, 0.06);
  }
}

export function setAudioMood({ combat = 0, boss = false, fever = false, shop = false, cutscene = false } = {}) {
  combatLevel = Math.max(0, Math.min(1, boss ? 1.0 : combat));
  bossMode = !!boss;
  feverMode = !!fever;
  inShop = !!shop;
  inCutscene = !!cutscene;
  if (!ctx || !peacefulBus || !combatBus || !shopFilter) return;
  const t = ctx.currentTime;
  const pTarget = inCutscene ? 0.72 : (bossMode ? 0.35 : (1.0 - combatLevel * 0.42));
  const cTarget = inCutscene ? 0.0001 : Math.max(0.0001, (bossMode ? 1.15 : feverMode ? Math.max(0.55, combatLevel) : combatLevel) * 0.92);
  peacefulBus.gain.setTargetAtTime(pTarget, t, 0.32);
  combatBus.gain.setTargetAtTime(cTarget, t, 0.32);
  shopFilter.frequency.setTargetAtTime(inShop ? 920 : (inCutscene ? 3200 : 16000), t, 0.18);
}

export function updateEngineAudio(speedNorm, mounted, boost, tier = 0) {
  if (!ctx || !engGain || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  if (!mounted || !sfxOn || inCutscene) {
    engGain.gain.setTargetAtTime(0.0001, t, 0.1);
    nitroGain.gain.setTargetAtTime(0.0001, t, 0.08);
    return;
  }
  const spd = Math.max(0, Math.min(1.6, speedNorm));
  // Higher car tiers sound deeper & sportier!
  const baseHz = tier >= 3 ? 58 : tier >= 2 ? 48 : tier >= 1 ? 44 : 38;
  const targetHz = baseHz + spd * 46 + (boost ? 24 : 0);
  engOsc1.frequency.setTargetAtTime(targetHz, t, 0.08);
  engOsc2.frequency.setTargetAtTime(targetHz * (tier >= 2 ? 1.5 : 2.0), t, 0.08);
  engFilter.frequency.setTargetAtTime(190 + spd * 340 + (boost ? 480 : 0), t, 0.09);
  engGain.gain.setTargetAtTime(0.022 + spd * 0.032 + (boost ? 0.02 : 0), t, 0.1);

  nitroFilter.frequency.setTargetAtTime(boost ? 950 + spd * 320 : 500, t, 0.08);
  nitroGain.gain.setTargetAtTime(boost ? 0.085 : 0.0001, t, 0.06);
}

// ================= BGM Synth Voices & Scheduler =================
function playPluck(bus, freq, t, dur, vol, type = 'triangle', cutoff = 2400) {
  const o = ctx.createOscillator();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  f.type = 'lowpass';
  f.frequency.setValueAtTime(cutoff, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(240, cutoff * 0.25), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.03);
}

function playMarimba(bus, freq, t, vol) {
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
  const g = ctx.createGain();
  o1.type = 'sine'; o1.frequency.setValueAtTime(freq, t);
  o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 4, t);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(vol * 0.14, t);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.007);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  o1.connect(g);
  o2.connect(g2).connect(g);
  g.connect(bus);
  o1.start(t); o2.start(t);
  o1.stop(t + 0.31); o2.stop(t + 0.08);
}

function playDrum(bus, kind, t, vol) {
  if (kind === 'kick') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(135, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(bus);
    o.start(t); o.stop(t + 0.2);
  } else if (kind === 'snare') {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    s.connect(f).connect(g).connect(bus);
    s.start(t, Math.random() * 0.8, 0.15);
  } else if (kind === 'hat') {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
    s.connect(f).connect(g).connect(bus);
    s.start(t, Math.random() * 0.8, 0.06);
  }
}

function scheduleStep(step, t) {
  if (!musicOn) return;
  const bar = Math.floor(step / 16) % 4;
  const beatStep = step % 16;
  const ch = CHORDS[bar];

  // ---- PEACEFUL HOMESTEAD LAYER ----
  // 1. Warm bouncy upright bass (beats 1, 2.5, 3, 4.5)
  if (beatStep === 0 || beatStep === 8) {
    playPluck(peacefulBus, m2f(ch.root), t, 0.34, 0.24, 'triangle', 520);
  } else if (beatStep === 6 || beatStep === 14) {
    playPluck(peacefulBus, m2f(ch.root + 7), t, 0.22, 0.14, 'triangle', 460);
  }

  // 2. Acoustic guitar/banjo chord strums on off-beats
  if (beatStep === 4 || beatStep === 12) {
    ch.triad.forEach((n, i) => {
      playPluck(peacefulBus, m2f(n), t + i * 0.012, 0.26, 0.065, 'triangle', 2200);
    });
  } else if (beatStep === 10 && !inCutscene) {
    ch.triad.slice(1).forEach((n, i) => {
      playPluck(peacefulBus, m2f(n), t + i * 0.01, 0.16, 0.04, 'triangle', 1900);
    });
  }

  // 3. Soft sunlit marimba melody (on 8th notes)
  if (step % 2 === 0) {
    const melNote = MELODY_8TH[(step >> 1) % MELODY_8TH.length];
    if (melNote > 0) {
      playMarimba(peacefulBus, m2f(melNote), t, inCutscene ? 0.12 : 0.155);
    }
  }

  // 4. Gentle brush shaker groove
  if (!inCutscene) {
    if (beatStep % 4 === 2) playDrum(peacefulBus, 'hat', t, 0.032);
    if (beatStep === 0 || beatStep === 8) playDrum(peacefulBus, 'kick', t, 0.12);
  }

  // ---- COMBAT / BOSS / FEVER LAYER ----
  if ((combatLevel > 0.02 || feverMode || bossMode) && !inCutscene) {
    // Driving octave synth bass (heavier & deeper during Boss Battles!)
    const oct = (beatStep % 2 === 0) ? (bossMode ? ch.root - 12 : ch.root) : ch.root + 12;
    playPluck(combatBus, m2f(oct), t, 0.12, bossMode ? 0.22 : 0.16, 'sawtooth', bossMode ? 1300 : 980);

    // Punchy four-on-the-floor kick + crisp backbeat snare
    if (beatStep % 4 === 0 || (bossMode && beatStep === 14)) playDrum(combatBus, 'kick', t, bossMode ? 0.42 : 0.34);
    if (beatStep === 4 || beatStep === 12) playDrum(combatBus, 'snare', t, feverMode ? 0.22 : 0.18);
    if (beatStep % 2 === 1 || feverMode) playDrum(combatBus, 'hat', t, feverMode ? 0.065 : 0.055);

    // Sci-fi urgent arpeggio (bright octave-up sparkle in Fever Overdrive!)
    const arpNote = ch.arp[beatStep % ch.arp.length] + (beatStep >= 8 || feverMode ? 12 : 0);
    playPluck(combatBus, m2f(arpNote), t, 0.11, bossMode ? 0.1 : 0.075, feverMode ? 'triangle' : 'square', 3200);
  }
}

function startBGM() {
  if (bgmTimer) return;
  nextStepTime = ctx.currentTime + 0.08;
  bgmTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (nextStepTime < ctx.currentTime - 0.3) nextStepTime = ctx.currentTime + 0.05;
    while (nextStepTime < ctx.currentTime + 0.16) {
      scheduleStep(stepIdx++, nextStepTime);
      nextStepTime += STEP_DUR;
    }
  }, 45);
}

// ================= Layered Event SFX =================
function tone(f, d, type = 'sine', v = 0.1, delay = 0, f2 = null, cutoff = null) {
  if (!ctx || !sfxOn || ctx.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + Math.min(0.008, d * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  if (cutoff) {
    const fl = ctx.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.setValueAtTime(cutoff, t);
    o.connect(fl).connect(g).connect(sfxBus);
  } else {
    o.connect(g).connect(sfxBus);
  }
  o.start(t); o.stop(t + d + 0.03);
}

function noiseBurst(d, v, filterType = 'bandpass', freq = 1200, Q = 1.0, delay = 0, freqEnd = null) {
  if (!ctx || !sfxOn || !noiseBuf || ctx.state !== 'running') return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = filterType;
  const t = ctx.currentTime + delay;
  f.frequency.setValueAtTime(freq, t);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), t + d);
  f.Q.value = Q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f).connect(g).connect(sfxBus);
  s.start(t, Math.random() * 1.1, d + 0.03);
}

export function sfx(name) {
  if (!ctx || !sfxOn || ctx.state !== 'running') return;
  switch (name) {
    case 'mow': {
      const now = performance.now();
      if (now - mowLastAt < 75) return;
      mowLastAt = now;
      // Realistic crisp grass snip + mower deck whir
      noiseBurst(0.09, 0.065, 'bandpass', 1700 + Math.random() * 650, 1.4, 0, 900);
      tone(82 + Math.random() * 28, 0.08, 'sawtooth', 0.028, 0, 62, 420);
      break;
    }
    case 'laser':
    case 'pistol':
      tone(1050, 0.085, 'sawtooth', 0.06, 0, 290, 3200);
      tone(1600, 0.04, 'triangle', 0.04, 0, 680);
      noiseBurst(0.04, 0.05, 'highpass', 2800, 0.7);
      break;
    case 'rifle':
      tone(1320, 0.065, 'square', 0.05, 0, 420, 3400);
      noiseBurst(0.035, 0.055, 'bandpass', 2400, 1.1);
      break;
    case 'shotgun':
      // Heavy booming blast + punchy scatter + metallic pump click
      tone(155, 0.2, 'sine', 0.22, 0, 38);
      tone(220, 0.12, 'sawtooth', 0.1, 0, 65, 900);
      noiseBurst(0.22, 0.24, 'lowpass', 2600, 0.6, 0, 320);
      // Shell rack clack
      noiseBurst(0.045, 0.06, 'bandpass', 3200, 2.5, 0.18);
      tone(520, 0.03, 'square', 0.03, 0.21, 740);
      break;
    case 'plasma':
      // Deep alien plasma orb launch
      tone(280, 0.28, 'sawtooth', 0.11, 0, 95, 1600);
      tone(560, 0.24, 'sine', 0.1, 0, 180);
      tone(840, 0.14, 'triangle', 0.06, 0.03, 310);
      noiseBurst(0.18, 0.09, 'bandpass', 1100, 2.2, 0, 340);
      break;
    case 'flamer':
      noiseBurst(0.11, 0.09, 'bandpass', 850 + Math.random() * 450, 0.9, 0, 340);
      tone(140 + Math.random() * 40, 0.08, 'sawtooth', 0.03, 0, 75, 500);
      break;
    case 'cryo':
      tone(1750, 0.14, 'sine', 0.07, 0, 920);
      tone(2400, 0.12, 'triangle', 0.045, 0.02, 1300);
      noiseBurst(0.12, 0.06, 'highpass', 3800, 1.4);
      break;
    case 'railgun':
      tone(2200, 0.16, 'sawtooth', 0.14, 0, 180, 4800);
      tone(140, 0.24, 'sine', 0.22, 0, 40);
      noiseBurst(0.18, 0.18, 'bandpass', 2800, 1.5, 0, 420);
      break;
    case 'rocket':
      tone(190, 0.22, 'sawtooth', 0.11, 0, 70, 900);
      noiseBurst(0.32, 0.16, 'bandpass', 1100, 0.8, 0, 320);
      break;
    case 'chest':
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.055));
      break;
    case 'clover':
      [659.25, 880, 1174.66, 1568].forEach((f, i) => tone(f, 0.18, 'sine', 0.09, i * 0.05));
      break;
    case 'fever':
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.26, 'sawtooth', 0.08, i * 0.06, null, 2800);
        tone(f * 2, 0.18, 'triangle', 0.05, i * 0.06);
      });
      break;
    case 'emp':
      tone(980, 0.42, 'sawtooth', 0.16, 0, 62, 3200);
      tone(420, 0.38, 'sine', 0.2, 0, 38);
      noiseBurst(0.34, 0.18, 'bandpass', 2200, 1.4, 0, 260);
      break;
    case 'orbital':
      tone(1400, 0.45, 'sawtooth', 0.15, 0, 120, 3800);
      tone(95, 0.55, 'sine', 0.28, 0.06, 28);
      noiseBurst(0.55, 0.24, 'lowpass', 1900, 0.7, 0.04, 180);
      break;
    case 'magnet':
      tone(220, 0.35, 'triangle', 0.12, 0, 880);
      tone(440, 0.35, 'sine', 0.08, 0.05, 1320);
      break;
    case 'bossRoar':
      tone(110, 0.75, 'sawtooth', 0.22, 0, 48, 720);
      tone(165, 0.65, 'sawtooth', 0.15, 0.08, 62, 600);
      noiseBurst(0.65, 0.18, 'lowpass', 620, 1.2, 0.05, 120);
      break;
    case 'quest':
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.065));
      break;
    case 'deploy':
      tone(320, 0.08, 'square', 0.08, 0, 520, 1600);
      tone(640, 0.12, 'triangle', 0.09, 0.08, 960);
      break;
    case 'alien':
      tone(740, 0.14, 'sine', 0.055, 0, 260);
      tone(980, 0.11, 'triangle', 0.035, 0.02, 410);
      break;
    case 'hitConfirm':
      tone(1920, 0.04, 'triangle', 0.065, 0, 2400);
      break;
    case 'kill':
      tone(587, 0.09, 'triangle', 0.11, 0);
      tone(880, 0.15, 'triangle', 0.12, 0.055);
      noiseBurst(0.12, 0.09, 'lowpass', 1400, 0.7, 0, 240);
      break;
    case 'explosion':
      tone(110, 0.34, 'sine', 0.24, 0, 30);
      noiseBurst(0.36, 0.22, 'lowpass', 1200, 0.7, 0, 140);
      break;
    case 'coin':
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
        tone(f, 0.16, 'triangle', 0.085, i * 0.048);
        tone(f * 2, 0.09, 'sine', 0.03, i * 0.048);
      });
      break;
    case 'buy':
      tone(523.25, 0.09, 'triangle', 0.11, 0);
      tone(659.25, 0.09, 'triangle', 0.11, 0.05);
      tone(783.99, 0.15, 'triangle', 0.12, 0.1);
      break;
    case 'ratchet':
      // Pneumatic garage air-wrench bursts + shiny confirm chime
      for (let i = 0; i < 3; i++) {
        noiseBurst(0.035, 0.08, 'bandpass', 2600 + i * 300, 2.4, i * 0.05);
        tone(380 + i * 90, 0.035, 'sawtooth', 0.045, i * 0.05, null, 1800);
      }
      tone(880, 0.15, 'triangle', 0.09, 0.16);
      break;
    case 'evolve':
      [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => {
        tone(f, 0.28, 'triangle', 0.12, i * 0.085);
        tone(f * 0.5, 0.28, 'sawtooth', 0.05, i * 0.085, null, 1400);
      });
      noiseBurst(0.28, 0.09, 'bandpass', 2200, 1.2, 0.15, 4200);
      break;
    case 'fanfare':
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
        tone(f, i === 5 ? 0.45 : 0.2, 'triangle', 0.12, i * 0.105);
        tone(f * 0.5, i === 5 ? 0.45 : 0.18, 'sine', 0.06, i * 0.105);
      });
      break;
    case 'bell':
      // Authentic resonant bronze bell partials
      [440, 880, 1056, 1320, 1848].forEach((f, i) => {
        tone(f, 1.35 - i * 0.18, 'sine', 0.12 / (i + 1), 0);
      });
      break;
    case 'horn':
      // Cheerful dual-tone tractor brass horn
      [0, 0.16].forEach((d, idx) => {
        const dur = idx === 0 ? 0.12 : 0.22;
        tone(349.23, dur, 'sawtooth', 0.065, d, null, 1400);
        tone(440, dur, 'sawtooth', 0.055, d, null, 1400);
      });
      break;
    case 'whistle':
      tone(1180, 0.13, 'sine', 0.08, 0, 1780);
      tone(1780, 0.19, 'sine', 0.075, 0.14, 1320);
      break;
    case 'step':
      noiseBurst(0.05, 0.05, 'lowpass', 650, 0.8);
      tone(150, 0.05, 'triangle', 0.06, 0, 75);
      break;
    case 'rev':
      tone(72, 0.28, 'sawtooth', 0.075, 0, 210, 620);
      tone(144, 0.28, 'triangle', 0.05, 0, 420);
      noiseBurst(0.24, 0.05, 'bandpass', 520, 1.0, 0, 1100);
      break;
    case 'hit':
      tone(135, 0.22, 'sawtooth', 0.14, 0, 45, 700);
      noiseBurst(0.16, 0.15, 'lowpass', 900, 0.9, 0, 180);
      break;
    case 'raid':
      [0, 0.24, 0.48].forEach((d, i) => {
        tone(i % 2 === 0 ? 440 : 349, 0.2, 'sawtooth', 0.09, d, i % 2 === 0 ? 349 : 293, 1600);
      });
      break;
    case 'full':
      tone(320, 0.14, 'triangle', 0.08, 0, 220);
      tone(240, 0.14, 'triangle', 0.07, 0.1, 180);
      break;
    case 'blip':
      tone(1150, 0.045, 'sine', 0.045, 0, 1450);
      break;
    case 'type':
      tone(520 + Math.random() * 220, 0.025, 'triangle', 0.02);
      break;
    case 'hitmarker':
      // Crisp tight PC FPS body hit tick
      tone(1650, 0.032, 'triangle', 0.095, 0, 1180);
      noiseBurst(0.024, 0.075, 'highpass', 2400, 1.2);
      break;
    case 'headshot':
      // Unmistakable bright metallic double-ding for 2x Critical Headshot!
      tone(1980, 0.085, 'sine', 0.14, 0, 2640);
      tone(2960, 0.13, 'triangle', 0.13, 0.03, 3520);
      noiseBurst(0.035, 0.11, 'bandpass', 3800, 1.8);
      break;
    case 'reloadStart':
      // Magazine release click & slide out
      tone(420, 0.05, 'square', 0.07, 0, 240, 1600);
      noiseBurst(0.06, 0.06, 'bandpass', 1800, 1.5, 0.03, 900);
      break;
    case 'reloadEnd':
      // Fresh mag slap + punchy bolt rack!
      tone(310, 0.05, 'triangle', 0.1, 0, 520);
      noiseBurst(0.045, 0.09, 'bandpass', 2600, 1.4, 0.05);
      tone(780, 0.07, 'sawtooth', 0.08, 0.09, 1120, 2200);
      break;
    case 'empty':
      tone(920, 0.028, 'square', 0.06, 0, 620, 1800);
      break;
    case 'jump':
      tone(165, 0.11, 'sine', 0.075, 0, 340);
      noiseBurst(0.07, 0.04, 'bandpass', 900, 1.0, 0, 1500);
      break;
    case 'land':
      tone(105, 0.09, 'triangle', 0.11, 0, 48);
      noiseBurst(0.06, 0.08, 'lowpass', 480, 0.9);
      break;
    case 'footstep':
      noiseBurst(0.032, 0.038, 'bandpass', 540 + Math.random() * 240, 0.9);
      tone(95 + Math.random() * 25, 0.03, 'sine', 0.03, 0, 62);
      break;
  }
}
