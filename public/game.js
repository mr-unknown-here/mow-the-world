import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { initAudio, sfx, setMusicEnabled, setSfxEnabled, isMusicEnabled, isSfxEnabled, setAudioMood, updateEngineAudio } from './audio.js';
import { PBR } from './pbr.js';
import { createSunGodRays } from './volumetrics.js';
import { TEX, makeLabelSprite, createValleyEnvMap, createSkyAtmosphere, createAtmosphereMotes, buildBiomeFlora, createCharacter3D, setCharGun, setCharHat, createVehicle3D, createEnemy3D, createPickup3D, createGadget3D, createHazard3D, buildSceneryModels, buildHomesteadModels, createFirstPersonHands3D, setFPGun, createCockpit3D, setCockpitGun } from './models.js';

// ================= Mow The World – 3D Co-op Mowing & Defense =================
const $ = id => document.getElementById(id);
const cv = $('game'), fxCv = $('fx'), fctx = fxCv.getContext('2d');
const COLORS = ['#ff4d4d', '#ff9f1c', '#ffd60a', '#4cd964', '#2ec4b6', '#3a86ff', '#8338ec', '#ff006e', '#ffffff', '#8d6e63'];
const WPK = ['pistol', 'shotgun', 'rifle', 'plasma', 'flamer', 'cryo', 'railgun', 'rocket'];
const HATK = ['cap', 'cowboy', 'crown', 'astro', 'wizard'];
const TRAILK = ['none', 'flame', 'neon', 'rainbow', 'cosmic'];
const ENEMY_TYPES = ['thief', 'alien', 'ufo', 'nightstalker', 'convoy', 'pylon', 'mine', 'boss_bandit', 'boss_goliath', 'boss_dread', 'boss_leviathan'];
const PICKUP_TYPES = ['chest', 'clover', 'shard', 'cryo', 'airdrop', 'meteorCore'];
const TIER_NAMES = ['T0 Tractor', 'T1 Buggy', 'T2 Cyber-Rig', 'T3 Apex'];

const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const ssGet = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
const ssSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch {} };

let room = (new URLSearchParams(location.search).get('room') || 'VALLEY').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'VALLEY';
let myName = lsGet('mtw_name') || '';
let myColor = lsGet('mtw_color') || COLORS[Math.floor(Math.random() * COLORS.length)];

const DEFAULT_CFG = {
  W: 128, H: 96, CELL: 20, silo: 0.12, fertBoost: 0.4, rings: [0.32, 0.50, 0.68, 0.84],
  zones: [
    { name: 'Backyard', value: 1, regrow: 15 },
    { name: 'Golden Fields', value: 4, regrow: 24 },
    { name: 'Crystal Meadow', value: 15, regrow: 32 },
    { name: 'Ember Crater', value: 35, regrow: 40 },
    { name: 'Rainbow Wilds', value: 80, regrow: 50 }
  ],
  projects: [],
  upgrades: {},
  weapons: {
    pistol:  { name: 'Ranch Blaster',       icon: '🔫', desc: 'Reliable rapid sidearm', unlockCost: 0, dmg: 18, cd: 300 },
    shotgun: { name: 'Turf Scattergun',     icon: '💥', desc: '5-pellet bandit shredder', unlockCost: 120, dmg: 13, cd: 640 },
    rifle:   { name: 'Pulse Rifle',         icon: '⚡', desc: 'Full-auto laser carbine', unlockCost: 420, dmg: 22, cd: 130 },
    plasma:  { name: 'Alien Plasma Cannon', icon: '☄️', desc: 'Explosive splash orbs', unlockCost: 1500, dmg: 78, cd: 800 },
    flamer:  { name: 'Blaze Flamethrower',  icon: '🔥', desc: 'Rapid fiery torrent', unlockCost: 900, dmg: 15, cd: 85 },
    cryo:    { name: 'Cryo Freeze Ray',     icon: '❄️', desc: 'Freezes & slows foes', unlockCost: 3200, gemCost: 4, dmg: 32, cd: 210 },
    railgun: { name: 'Hyper Railgun',       icon: '🌩️', desc: 'Piercing armor bolt', unlockCost: 8500, gemCost: 10, dmg: 155, cd: 760 },
    rocket:  { name: 'Swarm Rocket Launcher', icon: '🚀', desc: 'Homing explosive missiles', unlockCost: 22000, gemCost: 20, dmg: 210, cd: 860 }
  },
  skills: {}, drones: {}, gadgets: {}, hats: {}, trails: {}
};

// Solid building collision boxes [minX, maxX, minZ, maxZ] in tile coords (128x96)
const COLLIDERS = [
  [61.1, 67.6, 42.5, 45.8], // Red Sell Barn + Silver Silo (North)
  [66.8, 68.3, 41.3, 42.9], // Farm Windmill Tower (behind Silo)
  [68.1, 71.5, 42.8, 46.2], // Dr. Sprout's Tech Lab (North-East)
  [56.5, 60.1, 46.5, 50.7], // Old Gus's Upgrade Garage (West)
  [68.6, 71.3, 46.8, 50.4], // Mayor Flora's Co-op HQ pedestal & back (East)
  [56.6, 60.0, 42.7, 45.7]  // Sgt. Rex's Armory Bunker (North-West)
];

const STORY_CHAPTERS = [
  { id: 'intro', title: 'Prologue: The Great Overgrowth', text: 'Meteor-Gro sparked an alien invasion AND drew Bandit Kings! Build Combos for 🔥 Fever, hunt buried chests for ☄️ Meteor Gems, and visit Dr. Sprout\'s Tech Lab!' },
  { id: 'z1', title: 'Act 1: Golden Fields', text: 'Bandit King Rusted-Rig fell! Golden grass sells for 4×—watch for Armored Loot Convoys!' },
  { id: 'f1', title: 'Super-Soil I', text: 'Mayor Flora\'s bio-sprinklers kicked in. All grass now regrows 40% faster!' },
  { id: 'z2', title: 'Act 2: Crystal Meadow', text: 'Rogue Harvester Goliath shattered! Mow Cryo-Crystals to freeze raiders and earn 15×!' },
  { id: 'f2', title: 'Super-Soil II', text: 'Overclocked growth domes online! Another 40% regrowth boost across the valley.' },
  { id: 'z3', title: 'Act 3: Ember Crater', text: 'Commander Zorg\'s Dreadnought crashed! Dodge volcanic Lava Geysers in Ember Crater for 35× turf!' },
  { id: 'f3', title: 'Super-Soil III', text: 'Geothermal nutrient veins boost grass regrowth another 40%!' },
  { id: 'z4', title: 'Act 4: Rainbow Wilds', text: 'Cosmic Vine Leviathan defeated! Prismatic Rainbow Wilds pay an astonishing 80×!' },
  { id: 'win', title: 'Finale: The World Mower', text: 'You survived the Final Mothership Siege and built The World Mower! Ascend to Endless Prestige!' }
];

const GUS_BUY_LINES = {
  blade:  ['"Wider deck bolted on! Careful—don\'t shave Barnaby\'s boots off!"', '"Fresh carbon-steel blades, balanced to a hair!"'],
  engine: ['"Turbocharger bolted in! Hold [Shift] for roaring Nitro Boost!"', '"More horses under that hood than Barnaby\'s got hay bales!"'],
  bag:    ['"Double-woven canvas hopper! Haul twice the clippings per run!"', '"Bigger bag, fewer trips back to the Silo!"'],
  value:  ['"Precision mulcher installed—fine-cut turf fetches top coin!"', '"Gold-grade trimmings! Barnaby\'s gonna need a bigger vault!"'],
  armor:  ['"Steel plates & spiked ram welded tight! Check out your evolved 3D rig!"', '"Stronger shield, brutal ramming damage—plow right through bandits!"'],
  turret: ['"Roof Auto-Turret online! It locks onto thieves & aliens automatically!"', '"Auto-gun calibrated. Drive fast and let the roof do the talking!"']
};
const REX_BUY_LINES = [
  '"Now THAT is proper ranch-defense hardware. Aim for the saucers!"',
  '"Locked, loaded, and gleaming. Give those lawn-rustlers hell!"',
  '"Every coin well spent, trooper. Show those aliens who owns this valley!"'
];

let ws = null, cfg = DEFAULT_CFG, W = 128, H = 96, C = 20;
let cutAt = null, zoneIdx = null, offset = 0, myId = -1;
let me = null, you = null, team = null, meta = new Map(), others = new Map(), enemies = new Map(), pickups = new Map(), gadgets = new Map(), hazards = new Map(), lan = [];
let localBag = 0, pending = [], floats = [], confetti = [], orbitalBeams = [];
let keys = {}, mouseFire = false, mouseClient = { x: innerWidth / 2, y: innerHeight / 2 }, pointerOverCanvas = false, lockedEnemy = null, lockedHead = false, orbitDrag = null, walkTarget = null;
let T = 0, lastPosSend = 0, lastCutSend = 0, lastSell = 0, lastShotClient = 0, sentPos = '';
let joined = false, won = false, dpr = 1;
// Camera modes: 0 = First-Person & Cockpit (Default!), 1 = 3rd-Person Chase, 2 = Classic Isometric
let camMode = 0, camYaw = Math.PI / 2, chaseYaw = Math.PI / 2, camDist = 22;
let fpYaw = -Math.PI / 2, fpPitch = -0.05;
let fpSens = Math.max(0.2, Math.min(2.5, +(lsGet('mtw_sens') || 1.0)));
let fpFov = Math.max(65, Math.min(100, +(lsGet('mtw_fov') || 76)));
let fpInvertY = lsGet('mtw_invy') === '1';
let pointerLocked = false, unlockIntent = false, pauseOpen = false;
let ads = false, adsBlend = 0, fpRecoil = 0, fpRecoilPitch = 0, fpSwayX = 0, fpSwayY = 0, fpBobPhase = 0, fpSwapT = 0, landDip = 0, stepDist = 0;
let magAmmo = {}, reloadState = null, autoReloadTimer = 0, lastEquippedGun = 'pistol', lastHolsterWarn = 0;
let hitmarker = { t: 0, crit: false, shielded: false };
let fpHands = null, cockpit = null;
let lastRainbowT = 0, lastU = -1, lastF = -1;
let reconnecting = false;
let activeStation = null; // null | 'garage' | 'armory' | 'lab' | 'hq' | 'barnaby' | 'lore'
let activePrompt = null;
let bellSwing = 0, bellVel = 0;
let camShake = 0, skyPref = lsGet('mtw_sky_pref') || 'auto', skyMode = 'day', serverSky = [0, 120];
let bossHud = null, evHud = null;
let bloomOn = lsGet('mtw_bloom') !== '0';
let gfxQual = ['low', 'med', 'high', 'ultra'].includes(lsGet('mtw_qual')) ? lsGet('mtw_qual') : 'high';
let dprCap = 1.5, damageFlash = 0, rpmVis = 0.14, lastFwdIn = 0;
const QUAL_LABELS = { low: 'Low', med: 'Medium', high: 'High', ultra: 'Ultra' };
const SKY_PREFS = ['auto', 'day', 'sunset', 'night'];
const SKY_ORDER = ['day', 'sunset', 'night'];
const SKY_LABELS = { day: '☀️ Day', sunset: '🌅 Sunset', night: '🌙 Night' };
let sunOff = [20, 34, 16];

// Cutscene state
let cine = null, cineKeyT = 0;

const serverNow = () => Date.now() + offset;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const fmt = n => { n = Math.floor(n); if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + 'M'; if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K'; return n.toLocaleString(); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const hash = i => { let x = (i * 2654435761) >>> 0; x ^= x >>> 15; return x; };
const wrapAngle = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

const unlocked = () => team ? team.done.filter(d => d[0] === 'z').length : 0;
const fert = () => team ? team.done.filter(d => d[0] === 'f').length : 0;
const regrowMs = (z, F) => cfg.zones[z].regrow * 1000 / (1 + cfg.fertBoost * F);
function ringOf(m) {
  if (m < cfg.silo) return -1;
  for (let i = 0; i < cfg.rings.length; i++) if (m < cfg.rings[i]) return i;
  return cfg.rings.length;
}
const pointM = (x, y) => Math.max(Math.abs(x - W * C / 2) / (W * C / 2), Math.abs(y - H * C / 2) / (H * C / 2));
const pointZone = (x, y) => Math.max(0, ringOf(pointM(x, y)));
const activeProject = () => cfg.projects.find(p => !team.done.includes(p.id));

function canMove(sx, sy, pad = 0.5) {
  if (sx < 12 || sy < 12 || sx > W * C - 12 || sy > H * C - 12) return false;
  if (pointZone(sx, sy) > unlocked()) return false;
  const wx = sx / C, wz = sy / C;
  for (const [x0, x1, z0, z1] of COLLIDERS) {
    if (wx > x0 - pad && wx < x1 + pad && wz > z0 - pad && wz < z1 + pad) return false;
  }
  return true;
}

// ================= join screen =================
$('nameIn').value = myName;
function drawSwatches() {
  $('colors').innerHTML = COLORS.map(c => `<div class="sw ${c === myColor ? 'on' : ''}" data-c="${c}" style="background:${c}"></div>`).join('');
}
drawSwatches();
$('colors').addEventListener('click', e => { const c = e.target.dataset.c; if (c) { myColor = c; drawSwatches(); } });
$('roomIn').value = room;
$('randRoomBtn').addEventListener('click', () => {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  $('roomIn').value = Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join('');
});
if (location.protocol === 'file:') {
  $('joinErr').innerHTML = 'This game needs its server. Run <b>node server.js</b> and open <b>http://localhost:3000</b>';
  $('playBtn').disabled = true;
}
$('nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('playBtn').click(); });
$('roomIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('playBtn').click(); });
$('playBtn').addEventListener('click', () => {
  initAudio();
  myName = $('nameIn').value.trim().slice(0, 16) || 'Mower' + Math.floor(Math.random() * 900 + 100);
  lsSet('mtw_name', myName);
  lsSet('mtw_color', myColor);
  room = $('roomIn').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'VALLEY';
  $('roomIn').value = room;
  try { history.replaceState(null, '', '?room=' + room); } catch {}
  $('playBtn').disabled = true; $('playBtn').textContent = 'Connecting…';
  connect();
});

// ================= HUD buttons, Pointer Lock & Pause Menu =================
function updateCamBtn() {
  const b = $('camBtn');
  if (b) b.textContent = camMode === 0 ? '👁️ FPS' : camMode === 1 ? '🎥 Chase' : '🗺️ Iso';
  updateLockHint();
}
function requestLock() {
  if (!joined || cine || activeStation || pauseOpen || camMode !== 0) return;
  try {
    if (cv.requestPointerLock) {
      const p = cv.requestPointerLock();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  } catch {}
}
function releasePointerLock() {
  if (document.pointerLockElement) {
    unlockIntent = true;
    try { document.exitPointerLock(); } catch {}
  }
}
function updateLockHint() {
  const lh = $('lockHint');
  if (!lh) return;
  const show = joined && !cine && !activeStation && !pauseOpen && camMode === 0 && !pointerLocked;
  lh.classList.toggle('hidden', !show);
}
function toggleCamMode() {
  camMode = (camMode + 1) % 3;
  if (camMode !== 0) { ads = false; releasePointerLock(); }
  else if (me) { fpYaw = me.mounted ? me.ma : me.a; fpPitch = -0.05; }
  if (camMode === 1 && me) chaseYaw = (me.mounted ? me.ma : me.a) + Math.PI;
  updateCamBtn(); sfx('blip');
}
function openPause() {
  if (!joined || cine) return;
  pauseOpen = true; mouseFire = false; ads = false; keys = {};
  releasePointerLock();
  if ($('sensIn')) { $('sensIn').value = fpSens; $('sensVal').textContent = fpSens.toFixed(2) + '×'; }
  if ($('fovIn')) { $('fovIn').value = fpFov; $('fovVal').textContent = fpFov + '°'; }
  if ($('qualIn')) { $('qualIn').value = gfxQual; $('qualVal').textContent = QUAL_LABELS[gfxQual] || 'High'; }
  if ($('invYIn')) $('invYIn').checked = fpInvertY;
  $('pauseModal').classList.remove('hidden');
  updateLockHint();
}
function closePause(lockAfter = false) {
  pauseOpen = false;
  $('pauseModal').classList.add('hidden');
  if (lockAfter && camMode === 0) requestLock();
  updateLockHint();
}
document.addEventListener('pointerlockchange', () => {
  const wasLocked = pointerLocked;
  pointerLocked = (document.pointerLockElement === cv);
  if (pointerLocked) {
    unlockIntent = false;
    if (pauseOpen) closePause(false);
  } else if (wasLocked) {
    mouseFire = false; ads = false;
    if (!unlockIntent && joined && !cine && !activeStation && !pauseOpen && camMode === 0) {
      openPause();
    }
    unlockIntent = false;
  }
  updateLockHint();
});

// Magazine, Ammo & Reload Helpers
function getWeaponMag(k) { return (cfg.weapons && cfg.weapons[k] && cfg.weapons[k].mag) || 12; }
function getAmmo(k) {
  if (!k) return 0;
  if (magAmmo[k] === undefined) magAmmo[k] = getWeaponMag(k);
  return magAmmo[k];
}
function startReload() {
  if (!joined || !you || cine || activeStation || pauseOpen || reloadState) return;
  const k = you.gun;
  if (!k || k === 'none') return;
  const maxM = getWeaponMag(k);
  if (getAmmo(k) >= maxM) return;
  const dur = (cfg.weapons && cfg.weapons[k] && cfg.weapons[k].reload) || 1400;
  reloadState = { gun: k, start: performance.now(), dur };
  autoReloadTimer = 0; ads = false;
  sfx('reloadStart');
  renderAmmo();
}
function unequipWeaponLocal() {
  if (!you || you.gun === 'none') return;
  if (you.gun && WPK.includes(you.gun)) lastEquippedGun = you.gun;
  reloadState = null; autoReloadTimer = 0; ads = false;
  fpSwapT = 1.0;
  send({ t: 'equip', k: 'none' });
  sfx('blip');
}
function toggleHolster() {
  if (!you || !you.guns) return;
  if (you.gun === 'none') {
    const draw = (lastEquippedGun && you.guns[lastEquippedGun] && you.guns[lastEquippedGun].lvl > 0)
      ? lastEquippedGun
      : (WPK.find(k => you.guns[k] && you.guns[k].lvl > 0) || 'pistol');
    equipWeaponLocal(draw);
  } else {
    unequipWeaponLocal();
  }
}
function equipWeaponLocal(k) {
  if (!you || !you.guns) return;
  if (k === 'none') { unequipWeaponLocal(); return; }
  if (!you.guns[k] || you.guns[k].lvl <= 0) return;
  if (you.gun === k) { unequipWeaponLocal(); return; }
  lastEquippedGun = k;
  reloadState = null; autoReloadTimer = 0;
  fpSwapT = 1.0;
  send({ t: 'equip', k });
  sfx('blip');
}
function cycleWeapon(dir) {
  if (!you || !you.guns) return;
  const slots = ['none', ...WPK.filter(k => you.guns[k] && you.guns[k].lvl > 0)];
  if (slots.length <= 1) return;
  const cur = you.gun || 'none';
  const idx = Math.max(0, slots.indexOf(cur));
  const next = slots[(idx + dir + slots.length) % slots.length];
  if (next === 'none') unequipWeaponLocal();
  else equipWeaponLocal(next);
}
function renderAmmo() {
  const box = $('ammoBox');
  if (!box || !you || !cfg.weapons) return;
  const k = you.gun || 'none';
  if (k === 'none') {
    $('ammoGun').textContent = '✋ Hands Free';
    $('ammoState').textContent = 'Holstered';
    $('ammoCur').textContent = '—';
    $('ammoMax').textContent = '—';
    $('reloadBar').style.width = '0%';
    box.classList.remove('reloading', 'low');
    return;
  }
  const w = cfg.weapons[k] || { icon: '🔫', name: 'Blaster' };
  const maxM = getWeaponMag(k), cur = getAmmo(k);
  $('ammoGun').textContent = `${w.icon} ${w.name}`;
  if (reloadState && reloadState.gun === k) {
    $('ammoState').textContent = 'RELOADING';
    $('ammoCur').textContent = '↻';
    $('ammoMax').textContent = maxM;
    box.classList.add('reloading'); box.classList.remove('low');
  } else {
    $('ammoState').textContent = ads ? '🎯 ADS' : (camMode === 0 ? 'RMB' : 'Ready');
    $('ammoCur').textContent = cur;
    $('ammoMax').textContent = maxM;
    $('reloadBar').style.width = (cur / Math.max(1, maxM) * 100) + '%';
    box.classList.remove('reloading');
    box.classList.toggle('low', cur <= Math.max(1, Math.ceil(maxM * 0.25)));
  }
}
function updateMountBtn() {
  const b = $('mountBtn'); if (!b || !me) return;
  if (me.riding) { b.textContent = '🚶 Exit [F]'; b.classList.add('onfoot'); }
  else if (me.mounted) { b.textContent = '🚶 Hop Off [F]'; b.classList.remove('onfoot'); }
  else { b.textContent = '🚜 Hop On [F]'; b.classList.add('onfoot'); }
}
function fmtClock(sec) { const s = Math.max(0, sec | 0), m = (s / 60) | 0, r = s % 60; return `${m}:${r < 10 ? '0' : ''}${r}`; }
function updateAudioBtns() {
  const mb = $('bgmBtn'), sb = $('sfxBtn'), bb = $('bloomBtn'), sk = $('skyBtn');
  if (mb) { mb.textContent = isMusicEnabled() ? '🎵' : '🔇'; mb.classList.toggle('muted', !isMusicEnabled()); }
  if (sb) { sb.textContent = isSfxEnabled() ? '🔊' : '🔈'; sb.classList.toggle('muted', !isSfxEnabled()); }
  if (bb) { bb.classList.toggle('muted', !bloomOn); }
  if (sk) {
    const sIdx = serverSky[0] || 0, sLeft = serverSky[1] || 0;
    const isNight = sIdx === 2;
    if (skyPref === 'auto') {
      sk.textContent = isNight ? `🌙 2× ${fmtClock(sLeft)}` : sIdx === 1 ? `🌅 1.25× ${fmtClock(sLeft)}` : `☀️ ${fmtClock(sLeft)}`;
    } else {
      sk.textContent = (SKY_LABELS[skyMode] || '☀️ Day') + (isNight ? ' · 2×' : '');
    }
    sk.classList.toggle('night-bonus', isNight);
  }
}
function cycleSkyPref() {
  initAudio();
  skyPref = SKY_PREFS[(SKY_PREFS.indexOf(skyPref) + 1) % SKY_PREFS.length];
  lsSet('mtw_sky_pref', skyPref);
  setSkyMode(skyPref === 'auto' ? (SKY_ORDER[serverSky[0]] || 'day') : skyPref);
  sfx('blip');
}
function triggerActiveSkill() {
  if (!joined || !you || !me || cine || activeStation) return;
  if (!you.activeSkill) { showBanner('🧪 Unlock a Car Skill at Dr. Sprout\'s Tech Lab (NE Plaza)!', 2600); return; }
  if ((you.skillLeft || 0) > 0) { showBanner(`⏳ Skill recharging (${you.skillLeft}s)`, 1400); return; }
  let tx = me.x / C, tz = me.y / C;
  if (you.activeSkill === 'orbital') {
    ndc.x = (mouseClient.x / innerWidth) * 2 - 1; ndc.y = -(mouseClient.y / innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.ray.intersectPlane(groundPlane, hitPt)) { tx = hitPt.x; tz = hitPt.z; }
  }
  send({ t: 'skill', tx, tz });
}
function quickDeployTurret() {
  if (!joined || !you || !me || cine || activeStation) return;
  if ((you.gems || 0) < 3) { showBanner('☄️ Need 3 Meteor Gems! Uncover buried chests/shards or finish Quests!', 2600); return; }
  send({ t: 'deploy', kind: 'turret' });
}
$('camBtn').addEventListener('click', toggleCamMode);
$('skyBtn').addEventListener('click', cycleSkyPref);
$('bloomBtn').addEventListener('click', () => {
  initAudio();
  bloomOn = !bloomOn; lsSet('mtw_bloom', bloomOn ? '1' : '0');
  applyGraphicsQuality(gfxQual);
  updateAudioBtns(); sfx('blip');
});
$('bgmBtn').addEventListener('click', () => { initAudio(); setMusicEnabled(!isMusicEnabled()); updateAudioBtns(); sfx('blip'); });
$('sfxBtn').addEventListener('click', () => { initAudio(); setSfxEnabled(!isSfxEnabled()); updateAudioBtns(); if (isSfxEnabled()) sfx('blip'); });
$('mountBtn').addEventListener('click', () => toggleMount());
$('hornBtn').addEventListener('click', () => honkOrWhistle());
$('skillBtn').addEventListener('click', triggerActiveSkill);
$('deployBtn').addEventListener('click', quickDeployTurret);
$('qToggle').addEventListener('click', () => { const qb = $('questBox'); qb.classList.toggle('collapsed'); $('qToggle').textContent = qb.classList.contains('collapsed') ? '▸' : '▾'; });
$('storyBtn').addEventListener('click', () => startIntroCutscene());
$('crewBtn').addEventListener('click', () => { releasePointerLock(); $('crewDrawer').classList.toggle('hidden'); });
$('crewClose').addEventListener('click', () => $('crewDrawer').classList.add('hidden'));
$('pauseBtn').addEventListener('click', () => { if (pauseOpen) closePause(false); else openPause(); });
$('resumeBtn').addEventListener('click', () => closePause(true));
$('pauseCloseBtn').addEventListener('click', () => closePause(false));
$('pauseCamBtn').addEventListener('click', () => { toggleCamMode(); closePause(false); });
$('sensIn').addEventListener('input', e => { fpSens = +e.target.value; $('sensVal').textContent = fpSens.toFixed(2) + '×'; lsSet('mtw_sens', String(fpSens)); });
$('fovIn').addEventListener('input', e => { fpFov = +e.target.value; $('fovVal').textContent = fpFov + '°'; lsSet('mtw_fov', String(fpFov)); });
$('qualIn').addEventListener('change', e => { applyGraphicsQuality(e.target.value); sfx('blip'); });
$('invYIn').addEventListener('change', e => { fpInvertY = e.target.checked; lsSet('mtw_invy', fpInvertY ? '1' : '0'); });
$('stClose').addEventListener('click', closeStation);
$('promptBtn').addEventListener('click', () => { if (activePrompt) activePrompt.run(true); });
$('cineSkip').addEventListener('click', endCutscene);
$('cineNext').addEventListener('click', advanceCutscene);

// ================= networking (multi-tab isolated via sessionStorage!) =================
function connect() {
  if (reconnecting) return;
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => {
    $('conn').classList.add('hidden');
    const sTok = ssGet('mtw_stab_' + room);
    const lTok = lsGet('mtw_tok_' + room);
    send({
      t: 'join', room, name: myName, color: myColor,
      token: sTok || lTok || '',
      sameTab: !!sTok
    });
  };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } handle(m); };
  ws.onclose = () => {
    if (joined) $('conn').classList.remove('hidden');
    else $('joinErr').textContent = 'Could not reach the server. Retrying…';
    reconnecting = true;
    setTimeout(() => { reconnecting = false; connect(); }, 2000);
  };
}

function handle(m) {
  switch (m.t) {
    case 'welcome': {
      const sizeChanged = m.cfg.W !== W || m.cfg.H !== H || m.cfg.CELL !== C || m.cfg.silo !== cfg.silo;
      cfg = m.cfg; W = cfg.W; H = cfg.H; C = cfg.CELL;
      offset = m.now - Date.now(); myId = m.id; lan = m.lan || [];
      ssSet('mtw_stab_' + room, m.token);
      lsSet('mtw_tok_' + room, m.token);
      if (sizeChanged || !cutAt) { initZoneGrid(); buildHomestead(); }
      for (let i = 0; i < W * H; i++) cutAt[i] = m.now - m.cut[i];
      you = m.you; localBag = you.bag; team = m.team; won = team.won;
      const isFirstJoin = !joined;
      if (!me) {
        me = {
          x: you.x, y: you.y, a: -Math.PI / 2, vx: 0, vy: 0,
          mounted: you.mounted !== false,
          mx: you.mx != null ? you.mx : you.x, my: you.my != null ? you.my : you.y, ma: you.ma != null ? you.ma : -Math.PI / 2,
          riding: you.riding || 0, boost: false, jy: 0, jvy: 0, grounded: true,
          sitting: false, steer: 0, steerVis: 0, walkPhase: 0, wheelSpin: 0, bladeSpin: 0
        };
        fpYaw = me.ma; fpPitch = -0.05;
      } else {
        me.mounted = you.mounted !== false; me.riding = you.riding || 0;
        if (you.mx != null) { me.mx = you.mx; me.my = you.my; me.ma = you.ma || 0; }
      }
      meta = new Map(m.players.map(p => [p.id, p]));
      clearOtherPlayers(); clearEnemies(); clearWorldObjs();
      others.clear(); enemies.clear(); pickups.clear(); gadgets.clear(); hazards.clear(); pending = [];
      ensureMyActors();
      rebuildWorldIfNeeded(true);
      updateMonumentVisibility();
      refreshAllGrass();
      if (isFirstJoin) addChat(null, null, `Welcome, ${myName}! Build mowing combos for 🔥 Fever, hunt buried chests for ☄️ Gems, & visit 🧪 Dr. Sprout's Tech Lab!`);
      joined = true;
      $('join').classList.add('hidden'); $('hud').classList.remove('hidden');
      $('roomCode').textContent = room;
      updateCamBtn();
      buildShop(); buildArmory(); renderGunBar(); renderAmmo(); renderTeam(); renderPeople(); renderStats(); renderQuests(); updateMountBtn(); updateAudioBtns(); updateLockHint();
      if (isFirstJoin && !lsGet('mtw_intro_' + room)) {
        lsSet('mtw_intro_' + room, '1');
        startIntroCutscene();
      }
      break;
    }
    case 'state': {
      if (m.c && m.c.length) for (const i of m.c) { cutAt[i] = m.at; markGrassDirty(i); regrowing.add(i); }
      if (m.rg && m.rg.length) for (const i of m.rg) { cutAt[i] = 0; markGrassDirty(i); }
      if (team && m.tc != null && m.tc !== team.totalCut) { team.totalCut = m.tc; renderStats(); }
      const seen = new Set();
      for (const row of m.p) {
        const [id, x, y, a, bag, rad, mnt = 1, mx = x, my = y, ma = a, cTier = 0, tur = 0, gIdx = 0, riding = 0, hpFrac = 1, boost = 0, fever = 0, hDr = 0, lDr = 0, hatIdx = 0, trIdx = 0, jy = 0] = row;
        if (id === myId) continue;
        seen.add(id);
        let o = others.get(id);
        if (!o) {
          const info = meta.get(id);
          const col = info ? info.color : '#999999', nm = info ? info.name : '?';
          const gKind = gIdx < 0 ? 'none' : (WPK[gIdx] || 'pistol');
          const mower = createVehicle3D(col, nm, false);
          const char = createCharacter3D(col, nm, { hasTag: true, hat: HATK[hatIdx] || 'cap', backpack: true, gun: gKind });
          setCharHat(mower.driverGroup, HATK[hatIdx] || 'cap');
          char.group.visible = false;
          scene.add(mower.group); scene.add(char.group);
          o = { x, y, a, tx: x, ty: y, ta: a, bag, rad, mounted: !!mnt, mx, my, ma, tmx: mx, tmy: my, tma: ma, carTier: cTier, turret: tur, gunIdx: gIdx, riding, hpFrac, boost: !!boost, fever: !!fever, hDr, lDr, hatIdx, trIdx, jy, tjy: jy, steer: 0, mower, char, name: nm, color: col, wheelSpin: 0, bladeSpin: Math.random() * 10, walkPhase: 0 };
          others.set(id, o);
        }
        o.tx = x; o.ty = y; o.ta = a; o.bag = bag; o.rad = rad;
        o.mounted = !!mnt; o.tmx = mx; o.tmy = my; o.tma = ma;
        o.carTier = cTier; o.turret = tur; o.riding = riding; o.hpFrac = hpFrac; o.boost = !!boost;
        o.fever = !!fever; o.hDr = hDr; o.lDr = lDr; o.trIdx = trIdx; o.tjy = jy;
        if (o.gunIdx !== gIdx) { o.gunIdx = gIdx; setCharGun(o.char, gIdx < 0 ? 'none' : (WPK[gIdx] || 'pistol')); }
        if (o.hatIdx !== hatIdx) { o.hatIdx = hatIdx; const ht = HATK[hatIdx] || 'cap'; setCharHat(o.char, ht); setCharHat(o.mower.driverGroup, ht); }
      }
      for (const id of [...others.keys()]) {
        if (!seen.has(id)) {
          const o = others.get(id);
          if (o) { disposeObj3D(o.mower.group); disposeObj3D(o.char.group); }
          others.delete(id);
        }
      }
      // Sync enemies & bosses
      if (m.e) {
        const seenE = new Set();
        for (const row of m.e) {
          const [eid, typeIdx, ex, ez, ea, ehp, emax, carry, shielded = 0, isBoss = 0, frozen = 0] = row;
          seenE.add(eid);
          let en = enemies.get(eid);
          if (!en) {
            const type = ENEMY_TYPES[typeIdx] || 'thief';
            const mesh = createEnemy3D(type);
            scene.add(mesh.group);
            en = { id: eid, type, isBoss: !!isBoss, shielded: !!shielded, frozen: !!frozen, x: ex, z: ez, tx: ex, tz: ez, a: ea, ta: ea, hp: ehp, maxHp: emax, carry, mesh, phase: Math.random() * 6 };
            enemies.set(eid, en);
          }
          if (ehp < en.hp && en.mesh) {
            en.mesh.hitFlash = 0.12;
            const dmg = Math.ceil(en.hp - ehp);
            if (dmg > 0) {
              floats.push({ wx: en.x + (Math.random() - 0.5) * 0.5, wy: (en.type === 'ufo' || en.type === 'boss_dread') ? 4.8 : en.isBoss ? 3.5 : 2.1, wz: en.z, txt: `-${dmg}`, col: '#ff7b72', life: 0.75 });
              sfx('hitConfirm');
            }
          }
          en.tx = ex; en.tz = ez; en.ta = ea; en.hp = ehp; en.maxHp = emax; en.carry = carry;
          en.shielded = !!shielded; en.frozen = !!frozen; en.isBoss = !!isBoss;
        }
        for (const eid of [...enemies.keys()]) {
          if (!seenE.has(eid)) {
            const en = enemies.get(eid);
            if (en) disposeObj3D(en.mesh.group);
            enemies.delete(eid);
          }
        }
      }
      // Sync buried pickups, field gadgets & lava hazards
      if (m.pk) {
        const seenP = new Set();
        for (const [pid, ptIdx, px, pz] of m.pk) {
          seenP.add(pid);
          let pk = pickups.get(pid);
          if (!pk) {
            const type = PICKUP_TYPES[ptIdx] || 'chest';
            const mesh = createPickup3D(type);
            mesh.group.position.set(px, 0, pz);
            scene.add(mesh.group);
            pk = { id: pid, type, x: px, z: pz, tx: px, tz: pz, mesh };
            pickups.set(pid, pk);
          }
          pk.tx = px; pk.tz = pz;
        }
        for (const pid of [...pickups.keys()]) if (!seenP.has(pid)) { disposeObj3D(pickups.get(pid).mesh.group); pickups.delete(pid); }
      }
      if (m.gd) {
        const seenG = new Set();
        for (const [gid, gKindIdx, gx, gz, ga] of m.gd) {
          seenG.add(gid);
          let gd = gadgets.get(gid);
          if (!gd) {
            const kind = gKindIdx === 1 ? 'beacon' : 'turret';
            const mesh = createGadget3D(kind);
            mesh.group.position.set(gx, 0, gz);
            scene.add(mesh.group);
            gd = { id: gid, kind, x: gx, z: gz, a: ga, mesh };
            gadgets.set(gid, gd);
          }
          gd.a = ga;
        }
        for (const gid of [...gadgets.keys()]) if (!seenG.has(gid)) { disposeObj3D(gadgets.get(gid).mesh.group); gadgets.delete(gid); }
      }
      if (m.hz) {
        const seenH = new Set();
        for (const [hid, hx, hz, hrad, erupt] of m.hz) {
          seenH.add(hid);
          let h = hazards.get(hid);
          if (!h) {
            const mesh = createHazard3D(hrad);
            mesh.group.position.set(hx, 0, hz);
            scene.add(mesh.group);
            h = { id: hid, x: hx, z: hz, rad: hrad, erupt: !!erupt, mesh };
            hazards.set(hid, h);
          }
          h.erupt = !!erupt;
        }
        for (const hid of [...hazards.keys()]) if (!seenH.has(hid)) { disposeObj3D(hazards.get(hid).mesh.group); hazards.delete(hid); }
      }
      // Auto Day/Night Cycle & Boss/Event HUD sync
      if (m.sky) {
        const prevIdx = serverSky[0];
        serverSky = m.sky;
        if (skyPref === 'auto' && SKY_ORDER[m.sky[0]] !== skyMode) setSkyMode(SKY_ORDER[m.sky[0]]);
        else updateAudioBtns();
        if (prevIdx !== 2 && m.sky[0] === 2 && joined) showBanner('🌙 STARLIT NIGHT — 2× LOOT & Night-Stalker Aliens!', 3400);
      }
      bossHud = m.boss || null;
      evHud = m.ev || null;
      renderBossAndEventHud();
      // Visual projectile shots
      if (m.b && m.b.length) {
        for (const [ownerId, gunIdx, ox, oy, oz, vx, vy, vz] of m.b) {
          spawnBulletFX(gunIdx, ox, oy, oz, vx, vy, vz);
          if (ownerId !== myId) sfx(WPK[gunIdx] || (gunIdx >= 9 ? 'alien' : 'laser'));
        }
      }
      break;
    }
    case 'fix':
      for (const [i, t] of m.c) { cutAt[i] = t; markGrassDirty(i); regrowing.add(i); }
      break;
    case 'you': {
      const prevGun = you ? you.gun : null;
      const prevHat = you ? you.hat : null;
      const prevTier = you ? you.carTier : 0;
      const prevHp = you ? you.hp : null;
      you = m.you; localBag = you.bag + pending.length;
      if (prevHp != null && you.hp < prevHp - 0.5 && joined) {
        damageFlash = Math.min(1.0, damageFlash + 0.85);
        camShake = Math.max(camShake, 0.22);
      }
      if (me) {
        me.riding = you.riding || 0;
        if (me.riding) me.mounted = false;
      }
      if (you.gun && you.gun !== 'none') lastEquippedGun = you.gun;
      if (you.gun === 'none') ads = false;
      if (myChar && prevGun !== you.gun) {
        setCharGun(myChar, you.gun);
        if (fpHands) setFPGun(fpHands, you.gun);
        if (cockpit) setCockpitGun(cockpit, you.gun);
        fpSwapT = 1.0; reloadState = null;
      }
      if (myChar && you.hat && prevHat !== you.hat) { setCharHat(myChar, you.hat); if (myMower) setCharHat(myMower.driverGroup, you.hat); }
      if (you.carTier > prevTier && joined) {
        showBanner(`🚗 VEHICLE EVOLVED: ${TIER_NAMES[you.carTier]}!`, 3200);
        sfx('evolve'); camShake = Math.max(camShake, 0.35);
        if (me) { spawnSparkBurst(me.mx / C, 1.2, me.my / C, 28); spawnShockwave(me.mx / C, 0.25, me.my / C, 0xffd60a, 4.5); }
      }
      renderStats(); renderQuests(); updateShop(); updateArmory(); renderGunBar(); renderAmmo(); updateTeamButtons(); updateMountBtn();
      if (activeStation === 'lab') renderLab();
      break;
    }
    case 'team': {
      const before = team.done.length;
      team = m.team;
      let newPr = null;
      if (team.done.length > before) {
        newPr = cfg.projects.find(p => p.id === team.done[team.done.length - 1]);
        showBanner(`🎉 ${newPr.name} complete!`); sfx('fanfare');
      }
      const U = unlocked(), F = fert();
      if (U !== lastU || F !== lastF) { rebuildWorldIfNeeded(false); refreshAllGrass(); }
      if (team.won && !won) { won = true; updateMonumentVisibility(); winCelebration(); playVictoryCutscene(); }
      else if (newPr && newPr.id !== 'win' && !cine) playUnlockCutscene(newPr.id);
      renderTeam(); renderStats();
      break;
    }
    case 'players':
      meta = new Map(m.l.map(p => [p.id, p]));
      for (const [id, o] of others) {
        const info = meta.get(id);
        if (info && (info.name !== o.name || info.color !== o.color)) {
          o.name = info.name; o.color = info.color;
          updateVehicleIdentity(o.mower, info.color, info.name);
          updateCharIdentity(o.char, info.color, info.name);
        }
      }
      renderPeople();
      break;
    case 'chat': addChat(m.n, m.c, m.m); sfx('blip'); break;
    case 'sys': addChat(null, null, m.m); break;
    case 'fx':
      if (m.k === 'sell') {
        const p = m.id === myId ? me : others.get(m.id);
        if (p) { floats.push({ wx: p.x / C, wy: 3.1, wz: p.y / C, txt: '+💰' + fmt(m.amt), col: '#ffd60a', life: 1.8 }); spawnCoinBurst(p.x / C, p.y / C, Math.min(24, Math.max(8, Math.floor(Math.log2(m.amt + 2) * 3)))); }
        if (m.id === myId) sfx('coin');
      } else if (m.k === 'kill') {
        const ey = m.et === 'ufo' ? 3.5 : 1.0, hex = m.et === 'thief' ? 0xffd60a : 0x52ff7a;
        spawnExplosion(m.wx, ey, m.wz, m.et === 'ufo' ? 36 : 18, hex);
        spawnShockwave(m.wx, m.et === 'ufo' ? 3.4 : 0.35, m.wz, hex, m.et === 'ufo' ? 6.2 : 3.2);
        camShake = Math.max(camShake, m.et === 'ufo' ? 0.55 : 0.22);
        floats.push({ wx: m.wx, wy: m.et === 'ufo' ? 4.8 : 2.5, wz: m.wz, txt: `+💰${fmt(m.amt)} ${m.et.toUpperCase()}!`, col: '#7bd35b', life: 1.8 });
        if (m.id === myId) { sfx(m.et === 'ufo' ? 'explosion' : 'kill'); if (m.et === 'ufo') sfx('fanfare'); }
        else if (m.et === 'ufo') sfx('explosion');
      } else if (m.k === 'assist') {
        floats.push({ wx: me.x / C, wy: 3.5, wz: me.y / C, txt: `🤝 +💰${fmt(m.amt)} Assist`, col: '#38bdf8', life: 1.5 });
      } else if (m.k === 'steal') {
        floats.push({ wx: m.wx, wy: 2.6, wz: m.wz, txt: `-💰${fmt(m.amt)} STOLEN!`, col: '#ff5252', life: 1.8 });
        if (m.id === myId) { sfx('hit'); camShake = Math.max(camShake, 0.32); showBanner('🚨 A Thief stole your coins! Shoot him to get it back!', 2600, true); }
      } else if (m.k === 'raid') {
        sfx('raid');
        const msg = m.kind === 'alien' ? '🛸 METEOR ALIEN & UFO spotted in the outer fields!'
          : m.kind === 'bounty' ? '🎯 Bounty Wave summoned out in the fields!'
          : '🚨 BANDIT LAWN-RUSTLERS spotted out in the fields!';
        showBanner(msg, 4200, true);
      } else if (m.k === 'ko') {
        if (m.id === myId) { sfx('hit'); camShake = Math.max(camShake, 0.5); showBanner('💥 Shield broken! Respawned at Plaza Gate.', 2800, true); }
      } else if (m.k === 'horn') {
        const p = m.id === myId ? me : others.get(m.id);
        if (p) floats.push({ wx: p.x / C, wy: 3.2, wz: p.y / C, txt: p.mounted ? '📯 Honk!' : '😙 Come here!', col: '#b9f27c', life: 1.2 });
        if (m.id !== myId) sfx('horn');
      } else if (m.k === 'bell') {
        bellVel = 8.5; sfx('bell');
        floats.push({ wx: 66.6, wy: 3.2, wz: 51.8, txt: '🔔 DONG!', col: '#ffd60a', life: 1.7 });
        addChat(null, null, `🔔 ${m.n || 'Someone'} rang the Town Bell!`);
      } else if (m.k === 'ride') {
        addChat(null, null, `🎯 ${m.n} hopped into a Gunner Seat!`);
      } else if (m.k === 'fever') {
        if (m.id === myId) { sfx('fever'); showBanner('🔥 FEVER OVERDRIVE! 2× Coins + Turbo Blades (15s)!', 3200); camShake = Math.max(camShake, 0.28); }
        const p = m.id === myId ? me : others.get(m.id);
        if (p) { spawnShockwave(p.x / C, 0.3, p.y / C, 0xffb703, 5.0); spawnSparkBurst(p.x / C, 1.0, p.y / C, 24); }
      } else if (m.k === 'pickup') {
        const isBig = m.pt === 'chest' || m.pt === 'airdrop' || m.pt === 'meteorCore';
        if (m.id === myId) sfx(isBig ? 'chest' : 'clover');
        spawnSparkBurst(m.wx, 0.9, m.wz, isBig ? 24 : 14);
        const txt = m.pt === 'clover' ? `🍀 ${String(m.buff || 'POWER').toUpperCase()}!`
          : m.pt === 'cryo' ? `❄️ FREEZE! +☄️${m.gems}`
          : m.pt === 'airdrop' ? `📦 TEAM SUPER OVERDRIVE! +☄️${m.gems}`
          : `${m.coins ? '+💰' + fmt(m.coins) + ' ' : ''}${m.gems ? '+☄️' + m.gems : ''}`;
        floats.push({ wx: m.wx, wy: 2.6, wz: m.wz, txt, col: m.pt === 'clover' ? '#4ade80' : '#f0abfc', life: 1.9 });
      } else if (m.k === 'bossSpawn') {
        sfx('bossRoar'); camShake = Math.max(camShake, 0.65);
        showBanner(`👑 BOSS APPEARED: ${m.name}!`, 4500, true);
        if (m.wx != null) spawnShockwave(m.wx, 0.5, m.wz, 0xef4444, 7.5);
      } else if (m.k === 'event') {
        sfx('raid'); showBanner(m.title, 4200, false);
      } else if (m.k === 'quest') {
        sfx('quest');
        showBanner(`✅ QUEST: ${m.title} (+💰${fmt(m.coins)} +☄️${m.gems})`, 3400);
        if (me) floats.push({ wx: me.x / C, wy: 3.6, wz: me.y / C, txt: `✅ +💰${fmt(m.coins)} +☄️${m.gems}`, col: '#ffd60a', life: 2.0 });
      } else if (m.k === 'skill') {
        sfx(m.sk || 'emp');
        const col = m.sk === 'magnet' ? 0x4ade80 : m.sk === 'orbital' ? 0x38bdf8 : 0xc084fc;
        spawnShockwave(m.wx, 0.35, m.wz, col, (m.rad || 5) * 1.15);
        spawnExplosion(m.wx, 1.2, m.wz, 28, col);
        if (m.sk === 'orbital') { spawnOrbitalBeam(m.wx, m.wz, m.rad || 5); camShake = Math.max(camShake, 0.65); }
        else if (m.sk === 'emp') camShake = Math.max(camShake, 0.4);
      } else if (m.k === 'deploy') {
        sfx('deploy'); spawnSparkBurst(m.wx, 0.8, m.wz, 16);
        floats.push({ wx: m.wx, wy: 2.5, wz: m.wz, txt: m.kind === 'beacon' ? '💚 Repair Beacon!' : '🏰 Sentry Deployed!', col: '#67e8f9', life: 1.6 });
      } else if (m.k === 'hit') {
        hitmarker = { t: m.crit ? 0.30 : 0.16, crit: !!m.crit, shielded: !!m.shielded };
        sfx(m.shielded ? 'empty' : m.crit ? 'headshot' : 'hitmarker');
        if (m.crit) floats.push({ wx: m.wx, wy: (m.wy || 2.0) + 0.55, wz: m.wz, txt: `💥 2× CRIT -${m.dmg}!`, col: '#ffd60a', life: 1.05 });
        else if (m.shielded) floats.push({ wx: m.wx, wy: (m.wy || 2.2) + 0.4, wz: m.wz, txt: '🛡️ SHIELDED', col: '#67e8f9', life: 0.7 });
      }
      break;
    case 'win': if (!won) { won = true; updateMonumentVisibility(); winCelebration(); playVictoryCutscene(); } break;
  }
}

// ================= UI panels & stations =================
function renderBossAndEventHud() {
  const bb = $('bossBar');
  if (bossHud && joined && !cine) {
    bb.classList.remove('hidden');
    $('bossName').textContent = `👑 ${bossHud.name}`;
    $('bossHpTxt').textContent = `${fmt(bossHud.hp)} / ${fmt(bossHud.maxHp)} HP`;
    $('bossFill').style.width = Math.max(0, Math.min(100, (bossHud.hp / Math.max(1, bossHud.maxHp)) * 100)) + '%';
    const sub = $('bossSub');
    if (bossHud.shielded) { sub.textContent = `🛡️ INVULNERABLE — Destroy ${bossHud.pylons} glowing Shield Pylon(s)!`; sub.classList.remove('hidden'); }
    else sub.classList.add('hidden');
  } else bb.classList.add('hidden');

  const eb = $('eventBar');
  if (evHud && joined && !cine) {
    eb.classList.remove('hidden');
    $('eventTxt').textContent = evHud.title;
    $('eventLeft').textContent = fmtClock(evHud.left);
  } else eb.classList.add('hidden');
}

function renderQuests() {
  const ql = $('questList');
  if (!ql || !you || !you.quests) return;
  ql.innerHTML = you.quests.map(q => {
    const pct = Math.min(100, (q.prog / Math.max(1, q.goal)) * 100);
    return `<div class="q-item">
      <div class="q-top"><span>${esc(q.title)}</span><span class="q-rew">+💰${fmt(q.coinR)} +☄️${q.gemR}</span></div>
      <div class="q-bar"><div style="width:${pct}%"></div></div>
    </div>`;
  }).join('');
}

function renderStats() {
  if (!you) return;
  const cap = you.stats.cap;
  $('coins').textContent = fmt(you.coins);
  if ($('gems')) $('gems').textContent = fmt(you.gems || 0);
  if ($('stCoins')) $('stCoins').textContent = fmt(you.coins);
  if ($('stGems')) $('stGems').textContent = fmt(you.gems || 0);
  const tb = $('tierBadge');
  if (tb) tb.textContent = TIER_NAMES[you.carTier || 0] + (you.prestige ? ` 🌟P${you.prestige}` : '');
  const hp = you.hp || 100, mhp = you.maxHp || 100;
  const safe = me && pointM(me.x, me.y) <= cfg.silo + 0.045;
  $('hpTxt').textContent = safe ? `${Math.ceil(hp)}/${mhp} · Safe` : `${Math.ceil(hp)}/${mhp}`;
  $('hpBar').style.width = Math.min(100, (hp / mhp) * 100) + '%';
  $('stats').classList.toggle('lowhp', !safe && hp / mhp < 0.35);

  $('bagTxt').textContent = `${Math.min(localBag, cap)}/${cap}`;
  $('bagBar').style.width = Math.min(100, localBag / cap * 100) + '%';
  $('bagVal').textContent = you.bagValue ? `Worth 💰${fmt(you.bagValue)} · Bring to Barn!` : (me && me.riding ? 'Gunner Seat! Shoot everything!' : (me && !me.mounted ? 'On foot — [E] shops · [F] car' : 'Mow grass · [Shift] Nitro · [Q] Skill'));
  $('stats').classList.toggle('full', localBag >= cap);

  // Combo Streak & Fever Overdrive meter
  const inFever = (you.feverLeft || 0) > 0;
  const cMult = (1 + Math.min(2.0, (you.combo || 0) * 0.015)).toFixed(1);
  $('comboLbl').textContent = inFever ? '🔥 FEVER 2×!' : (you.combo >= 5 ? `⚡ Combo ×${cMult}` : '🔥 Fever');
  $('feverTxt').textContent = inFever ? `${you.feverLeft}s` : `${you.feverCharge || 0}%`;
  $('feverBar').style.width = (inFever ? (you.feverLeft / 15) * 100 : (you.feverCharge || 0)) + '%';
  $('stats').classList.toggle('fever-on', inFever);

  // Active Power-Up Clover / Airdrop pill
  const bp = $('buffPill');
  if (you.buff && you.buff.left > 0) {
    const names = { magnet: '🧲 Mega-Magnet', rapid: '⚡ Rapid Fire 2×', shield: '🛡️ Invulnerable Shield', super: '📦 SUPER OVERDRIVE' };
    bp.textContent = `${names[you.buff.kind] || you.buff.kind} (${you.buff.left}s)`;
    bp.classList.remove('hidden');
  } else bp.classList.add('hidden');

  // Skill [Q] & Deploy Turret [T] buttons
  const sb = $('skillBtn');
  if (sb) {
    const sk = you.activeSkill && cfg.skills && cfg.skills[you.activeSkill];
    if (!sk) { sb.textContent = '🧪 Skill [Q]'; sb.classList.remove('ready'); }
    else if ((you.skillLeft || 0) > 0) { sb.textContent = `${sk.icon} ${you.skillLeft}s`; sb.classList.remove('ready'); }
    else { sb.textContent = `${sk.icon} Ready [Q]`; sb.classList.add('ready'); }
  }
  const db = $('deployBtn');
  if (db) db.textContent = you.gems >= 3 ? '🏰 Turret [T]' : '🏰 Turret (3☄️)';

  const pr = activeProject();
  if (pr) {
    const d = team.donated[pr.id] || 0;
    const bossPending = team.activeBossProj === pr.id;
    $('worldTxt').innerHTML = bossPending
      ? `👑 <b>DEFEAT ${esc(pr.bossName)}</b> to unlock ${pr.icon} ${esc(pr.name)}!`
      : `🌍 ${fmt(team.totalCut)} tiles · Goal: <b>${pr.icon} ${esc(pr.name)}</b> ${fmt(d)}/${fmt(pr.cost)}`;
    $('goalBar').style.width = (d / pr.cost * 100) + '%';
  } else {
    $('worldTxt').innerHTML = `🏆 WORLD MOWED! ${fmt(team.totalCut)} tiles · Endless Prestige`;
    $('goalBar').style.width = '100%';
  }
}

function renderGunBar() {
  if (!you || !you.guns || !cfg.weapons) return;
  const holstered = you.gun === 'none';
  const holsterSlot = `<div class="gslot holster ${holstered ? 'on' : ''}" data-gun="none" title="Holster / Hands Free [X or 0]">
    <span class="gi">✋</span>
    <span>Hands</span>
    <span class="gk">[X]</span>
  </div>`;
  $('gunBar').innerHTML = holsterSlot + WPK.map((k, i) => {
    const w = cfg.weapons[k], g = you.guns[k];
    const owned = g && g.lvl > 0;
    const active = you.gun === k;
    return `<div class="gslot ${active ? 'on' : ''} ${owned ? '' : 'locked'}" data-gun="${k}" title="${esc(w.name)}${active ? ' (Click again to Unequip)' : ''}">
      <span class="gi">${w.icon}</span>
      <span>${owned ? 'Lv' + g.lvl : '🔒'}</span>
      <span class="gk">[${i + 1}]</span>
    </div>`;
  }).join('');
  $('gunBar').querySelectorAll('.gslot').forEach(el => el.addEventListener('click', () => {
    const k = el.dataset.gun;
    if (k === 'none') toggleHolster();
    else if (you.guns[k] && you.guns[k].lvl > 0) equipWeaponLocal(k);
    else showBanner('Visit 🔫 Sgt. Rex\'s Armory (NW Plaza) to unlock!', 2400);
  }));
}

let shopEls = {}, tierHintEl = null;
function buildShop() {
  const el = $('tab-up'); el.innerHTML = ''; shopEls = {};
  tierHintEl = document.createElement('div');
  tierHintEl.className = 'item active';
  tierHintEl.id = 'tierHint';
  el.appendChild(tierHintEl);
  for (const [k, u] of Object.entries(cfg.upgrades)) {
    const d = document.createElement('div'); d.className = 'item';
    d.innerHTML = `<div class="row"><span class="nm">${u.icon} ${u.name}</span><span class="lv"></span></div><div class="lvl-pips"></div><div class="ds"></div><button></button>`;
    d.querySelector('button').addEventListener('click', () => {
      send({ t: 'buy', k }); sfx('ratchet');
      const lines = GUS_BUY_LINES[k] || ['"Good choice!"'];
      $('npcLine').textContent = lines[Math.floor(Math.random() * lines.length)];
      if (me) spawnSparkBurst(me.mx / C, 0.9, me.my / C, 20);
    });
    el.appendChild(d);
    shopEls[k] = { lv: d.querySelector('.lv'), pips: d.querySelector('.lvl-pips'), ds: d.querySelector('.ds'), btn: d.querySelector('button'), desc: u.desc };
  }
  updateShop();
}
function updateShop() {
  if (!you) return;
  if (tierHintEl) {
    const ct = you.carTier || 0;
    const tot = Object.values(you.ups || {}).reduce((s, u) => s + (u.lvl || 0), 0);
    const arm = (you.ups && you.ups.armor && you.ups.armor.lvl) || 0;
    const nextReq = ct === 0 ? `Next: <b>T1 Buggy</b> (Chassis Lv 1 or ${Math.max(0, 3 - tot)} more upgrades)`
      : ct === 1 ? `Next: <b>T2 Cyber-Rig</b> (Chassis Lv 3 or ${Math.max(0, 9 - tot)} more upgrades)`
      : ct === 2 ? `Next: <b>T3 Apex</b> (Chassis Lv 5 or ${Math.max(0, 16 - tot)} more upgrades)`
      : '🏆 <b>Max 3D Chassis Evolution Unlocked!</b>';
    tierHintEl.innerHTML = `<div class="row"><span class="nm">🚗 Rig: ${TIER_NAMES[ct]}</span><span class="lv">Armor Lv ${arm} · ${tot} ups</span></div><div class="ds" style="margin-bottom:0">${nextReq}</div>`;
  }
  for (const [k, e] of Object.entries(shopEls)) {
    const u = you.ups[k]; if (!u) continue;
    e.lv.textContent = `Lv ${u.lvl}/${u.max}`;
    e.pips.innerHTML = Array.from({ length: u.max }, (_, idx) => `<span class="${idx < u.lvl ? 'on' : ''}"></span>`).join('');
    if (u.nxt) { e.ds.textContent = `${e.desc}: ${u.cur} → ${u.nxt}`; e.btn.textContent = `Upgrade · 💰${fmt(u.cost)}`; e.btn.disabled = you.coins < u.cost; e.btn.classList.remove('maxed'); }
    else { e.ds.textContent = `${e.desc}: ${u.cur}`; e.btn.textContent = 'MAXED'; e.btn.disabled = true; e.btn.classList.add('maxed'); }
  }
}

let armEls = {};
function buildArmory() {
  const el = $('tab-guns'); el.innerHTML = ''; armEls = {};
  for (const k of WPK) {
    const w = cfg.weapons[k]; if (!w) continue;
    const d = document.createElement('div'); d.className = 'item';
    d.innerHTML = `<div class="row"><span class="nm">${w.icon} ${w.name}</span><span class="lv"></span></div><div class="lvl-pips"></div><div class="ds"></div><button class="buy-btn"></button><button class="equip-btn hidden"></button>`;
    d.querySelector('.buy-btn').addEventListener('click', () => {
      send({ t: 'buyGun', k }); sfx('ratchet');
      $('npcLine').textContent = REX_BUY_LINES[Math.floor(Math.random() * REX_BUY_LINES.length)];
      if (me) spawnSparkBurst(me.x / C, 1.0, me.y / C, 16);
    });
    d.querySelector('.equip-btn').addEventListener('click', () => {
      if (you && you.gun === k) unequipWeaponLocal();
      else equipWeaponLocal(k);
    });
    el.appendChild(d);
    armEls[k] = { lv: d.querySelector('.lv'), pips: d.querySelector('.lvl-pips'), ds: d.querySelector('.ds'), buy: d.querySelector('.buy-btn'), eq: d.querySelector('.equip-btn'), w };
  }
  const waveCard = document.createElement('div'); waveCard.className = 'item';
  waveCard.innerHTML = `<div class="row"><span class="nm">🎯 Bounty Hunt</span><span class="lv">On Demand</span></div><div class="ds">Want extra combat &amp; bonus coins right now?</div><button id="callWaveBtn" class="action-green">🚨 Summon Bounty Raiders</button>`;
  waveCard.querySelector('#callWaveBtn').addEventListener('click', () => {
    send({ t: 'callWave' });
    $('npcLine').textContent = '"Bounty flare away! Raiders spotted out past the plaza walls—happy hunting!"';
  });
  el.appendChild(waveCard);
  updateArmory();
}
function updateArmory() {
  if (!you || !you.guns) return;
  for (const [k, e] of Object.entries(armEls)) {
    const g = you.guns[k]; if (!g) continue;
    e.lv.textContent = g.lvl === 0 ? 'LOCKED' : `Lv ${g.lvl}/${g.max}`;
    e.pips.innerHTML = Array.from({ length: g.max }, (_, idx) => `<span class="${idx < g.lvl ? 'on' : ''}"></span>`).join('');
    if (g.lvl === 0) {
      e.ds.textContent = `${e.w.desc} (${g.dmg} dmg)`;
      const gemTxt = g.gemCost ? ` + ☄️${g.gemCost}` : '';
      e.buy.textContent = `Unlock · 💰${fmt(g.cost)}${gemTxt}`;
      e.buy.disabled = you.coins < g.cost || (you.gems || 0) < (g.gemCost || 0);
      e.buy.classList.remove('maxed');
      e.eq.classList.add('hidden');
    } else {
      e.ds.textContent = g.nxtDmg ? `${e.w.desc}: ${g.dmg} → ${g.nxtDmg} dmg` : `${e.w.desc}: ${g.dmg} dmg`;
      if (g.lvl < g.max) { e.buy.textContent = `Upgrade · 💰${fmt(g.cost)}`; e.buy.disabled = you.coins < g.cost; e.buy.classList.remove('maxed'); }
      else { e.buy.textContent = 'MAXED'; e.buy.disabled = true; e.buy.classList.add('maxed'); }
      e.eq.classList.remove('hidden');
      e.eq.textContent = you.gun === k ? '✋ Unequip (Holster)' : 'Equip';
    }
  }
}

function renderLab() {
  if (!you || !you.lab || !cfg.skills) return;
  const el = $('tab-lab');
  let html = `<div class="lab-sec">⚡ Active Car Skills (Press [Q])</div>`;
  for (const [k, sp] of Object.entries(cfg.skills)) {
    const info = you.lab.skills[k] || { lvl: 0, max: sp.max, coinCost: sp.coinBase, gemCost: sp.gemBase };
    const maxed = info.lvl >= info.max;
    const canBuy = !maxed && you.coins >= info.coinCost && (you.gems || 0) >= info.gemCost;
    const eq = you.activeSkill === k;
    html += `<div class="item ${eq ? 'active' : ''}">
      <div class="row"><span class="nm">${sp.icon} ${esc(sp.name)}</span><span class="lv">${info.lvl ? 'Lv ' + info.lvl + '/' + info.max : 'LOCKED'}</span></div>
      <div class="ds">${esc(sp.desc)}</div>
      <button class="lab-sk-buy" data-k="${k}" ${canBuy ? '' : 'disabled'}>${maxed ? 'MAXED' : `${info.lvl ? 'Upgrade' : 'Unlock'} · 💰${fmt(info.coinCost)} + ☄️${info.gemCost}`}</button>
      ${info.lvl > 0 && !eq ? `<button class="equip-btn lab-sk-eq" data-k="${k}">Equip [Q]</button>` : ''}
    </div>`;
  }
  html += `<div class="lab-sec">🤖 Companion Hover-Drones</div>`;
  for (const [k, sp] of Object.entries(cfg.drones || {})) {
    const info = you.lab.drones[k] || { lvl: 0, max: sp.max, coinCost: sp.coinBase, gemCost: sp.gemBase };
    const maxed = info.lvl >= info.max;
    const canBuy = !maxed && you.coins >= info.coinCost && (you.gems || 0) >= info.gemCost;
    html += `<div class="item">
      <div class="row"><span class="nm">${sp.icon} ${esc(sp.name)}</span><span class="lv">Lv ${info.lvl}/${info.max}</span></div>
      <div class="ds">${esc(sp.desc)}</div>
      <button class="lab-dr-buy" data-k="${k}" ${canBuy ? '' : 'disabled'}>${maxed ? 'MAXED' : `${info.lvl ? 'Upgrade' : 'Build'} · 💰${fmt(info.coinCost)} + ☄️${info.gemCost}`}</button>
    </div>`;
  }
  html += `<div class="lab-sec">🏰 Deployable Co-op Field Gadgets</div>
    <div class="cos-grid">
      <button class="lab-dep" data-kind="turret" ${(you.gems || 0) < 3 ? 'disabled' : ''}>🏰 Sentry Turret · ☄️3</button>
      <button class="lab-dep" data-kind="beacon" ${(you.gems || 0) < 2 ? 'disabled' : ''}>💚 Repair Beacon · ☄️2</button>
    </div>`;
  html += `<div class="lab-sec">🎩 Stylish Character Hats</div><div class="cos-grid">`;
  for (const [k, h] of Object.entries(cfg.hats || {})) {
    const own = (you.hats || []).includes(k), on = you.hat === k;
    html += `<button class="lab-cos ${on ? 'on' : ''}" data-kind="hat" data-k="${k}" ${!own && (you.gems || 0) < h.gemCost ? 'disabled' : ''}>${h.icon} ${esc(h.name)}${on ? ' ✓' : own ? '' : ' · ☄️' + h.gemCost}</button>`;
  }
  html += `</div><div class="lab-sec">✨ Car Exhaust Trails</div><div class="cos-grid">`;
  for (const [k, tr] of Object.entries(cfg.trails || {})) {
    const own = (you.trails || []).includes(k), on = you.trail === k;
    html += `<button class="lab-cos ${on ? 'on' : ''}" data-kind="trail" data-k="${k}" ${!own && (you.gems || 0) < tr.gemCost ? 'disabled' : ''}>${tr.icon} ${esc(tr.name)}${on ? ' ✓' : own ? '' : ' · ☄️' + tr.gemCost}</button>`;
  }
  html += `</div>`;
  // Boss Rematch Arena (farm Meteor Gems anytime!)
  const bosses = (cfg.projects || []).filter(p => p.boss && (team.done.includes(p.id) || team.activeBossProj === p.id));
  if (bosses.length) {
    html += `<div class="lab-sec">👑 Boss Rematch Simulator (Farm ☄️ Gems!)</div>`;
    for (const bp of bosses) {
      html += `<div class="item"><button class="action-green lab-boss" data-id="${bp.id}" ${bossHud ? 'disabled' : ''}>👑 Summon ${esc(bp.bossName)}</button></div>`;
    }
  }
  el.innerHTML = html;
  el.querySelectorAll('.lab-sk-buy').forEach(b => b.addEventListener('click', () => { send({ t: 'buySkill', k: b.dataset.k }); sfx('ratchet'); $('npcLine').textContent = '"Quantum core calibrated! Press [R] out in the fields to unleash it!"'; }));
  el.querySelectorAll('.lab-sk-eq').forEach(b => b.addEventListener('click', () => { send({ t: 'equipSkill', k: b.dataset.k }); sfx('blip'); }));
  el.querySelectorAll('.lab-dr-buy').forEach(b => b.addEventListener('click', () => { send({ t: 'buyDrone', k: b.dataset.k }); sfx('ratchet'); $('npcLine').textContent = '"Hover-drone online! Watch it orbit your rig!"'; }));
  el.querySelectorAll('.lab-dep').forEach(b => b.addEventListener('click', () => { send({ t: 'deploy', kind: b.dataset.kind }); closeStation(); }));
  el.querySelectorAll('.lab-cos').forEach(b => b.addEventListener('click', () => { send({ t: 'buyCosmetic', kind: b.dataset.kind, k: b.dataset.k }); sfx('buy'); }));
  el.querySelectorAll('.lab-boss').forEach(b => b.addEventListener('click', () => { send({ t: 'summonBoss', id: b.dataset.id }); closeStation(); }));
}

function renderTeam() {
  if (!team) return;
  const act = activeProject();
  let html = `<div class="small" style="margin:0 2px 8px">Pool coins to summon Act Bosses &amp; unlock new biomes! Your personal car, gems &amp; guns stay yours.</div>`;
  if (team.won) {
    html += `<div class="item active">
      <div class="row"><span class="nm">🌟 Endless Prestige Overdrive</span><span class="lv">Prestige ${you ? (you.prestige || 0) : 0}</span></div>
      <div class="ds">Reset personal coins &amp; car upgrades to gain permanent <b>+50% Coins/Gems</b>, <b>+20% Gun Damage</b> &amp; <b>+15 ☄️ Gems</b> (keeps all guns, drones, skills &amp; cosmetics)!</div>
      <button id="prestigeBtn" class="action-green">🌟 Ascend to Prestige ${(you ? (you.prestige || 0) : 0) + 1}</button>
    </div>`;
  }
  for (const p of cfg.projects) {
    const done = team.done.includes(p.id), isAct = act && act.id === p.id, d = team.donated[p.id] || 0;
    const bossPending = team.activeBossProj === p.id;
    html += `<div class="item ${done ? 'done' : isAct ? 'active' : 'locked'}">
      <div class="row"><span class="nm">${p.icon} ${esc(p.name)}</span><span class="lv">${done ? '✅ Done' : bossPending ? '👑 BOSS!' : '💰' + fmt(p.cost)}</span></div>
      <div class="ds">${esc(p.desc)}</div>
      ${isAct && bossPending ? `<button class="action-green" id="resummonBossBtn" ${bossHud ? 'disabled' : ''}>${bossHud ? `👑 Defeat ${esc(p.bossName)} outside!` : `👑 Re-Summon ${esc(p.bossName)}`}</button>` : ''}
      ${isAct && !bossPending ? `<div class="bar"><div style="width:${d / p.cost * 100}%"></div></div>
      <div class="small" style="margin-bottom:6px">${fmt(d)} / ${fmt(p.cost)} donated</div>
      <div class="don"><button data-f="0.25">Give 25%</button><button data-f="0.5">Give 50%</button><button data-f="1">Give all</button></div>` : ''}
    </div>`;
  }
  html += `<div class="chapter-list"><h3>📖 Story Chapters</h3>`;
  for (const ch of STORY_CHAPTERS) {
    const u = ch.id === 'intro' || team.done.includes(ch.id);
    html += `<div class="item ${u ? '' : 'locked'}"><div class="row"><span class="nm" style="font-size:12px">${u ? '✅' : '🔒'} ${esc(ch.title)}</span></div>${u ? `<div class="ds" style="margin-bottom:2px">${esc(ch.text)}</div>` : ''}</div>`;
  }
  html += `<button class="action-green" id="hqReplayBtn">🎬 Replay Story Intro</button></div>`;
  $('tab-team').innerHTML = html;
  $('tab-team').querySelectorAll('.don button').forEach(b => b.addEventListener('click', () => {
    send({ t: 'donate', p: act.id, f: +b.dataset.f }); sfx('buy');
    $('npcLine').textContent = '"Every coin pushes back the overgrowth and summons the biome guardians!"';
  }));
  const rsb = $('resummonBossBtn');
  if (rsb && act) rsb.addEventListener('click', () => { send({ t: 'summonBoss', id: act.id }); closeStation(); });
  const pb = $('prestigeBtn');
  if (pb) pb.addEventListener('click', () => { send({ t: 'prestige' }); sfx('evolve'); closeStation(); });
  const rb = $('hqReplayBtn'); if (rb) rb.addEventListener('click', () => { closeStation(); startIntroCutscene(); });
  updateTeamButtons();
}
function updateTeamButtons() { if (you) $('tab-team').querySelectorAll('.don button').forEach(b => b.disabled = you.coins < 1); }

function renderPeople() {
  const list = [...meta.values()].sort((a, b) => (b.online - a.online) || (b.kills - a.kills) || (b.donated - a.donated));
  $('pplCount').textContent = list.filter(p => p.online).length;
  $('tab-ppl').innerHTML = `<div class="small" style="margin:0 2px 8px">Each player keeps their own car &amp; coins!</div>` + list.map(p => `
    <div class="ppl ${p.online ? '' : 'off'}"><span class="dot" style="background:${p.color}"></span>
    <span class="nm">${esc(p.name)}${p.id === myId ? ' (you)' : ''} <span style="opacity:.7">T${p.carTier || 0}</span></span>
    <span class="num">💀 ${p.kills || 0} · ❤️ ${fmt(p.donated)}<br>💰 ${fmt(p.earned)}</span></div>`).join('');
}

function openStation(kind) {
  if (cine) return;
  activeStation = kind; walkTarget = null; mouseFire = false; ads = false; keys = {};
  if (pauseOpen) closePause(false);
  releasePointerLock();
  $('prompt').classList.add('hidden');
  if ($('questBox')) $('questBox').classList.add('hidden');
  updateLockHint();
  for (const t of ['tab-up', 'tab-guns', 'tab-lab', 'tab-team', 'tab-info']) $(t).classList.add('hidden');
  if ($('stCoins') && you) $('stCoins').textContent = fmt(you.coins);
  if ($('stGems') && you) $('stGems').textContent = fmt(you.gems || 0);

  if (kind === 'garage') {
    $('stTitle').textContent = "🔧 Gus's Upgrade Garage";
    $('npcAvatar').textContent = '🔧'; $('npcName').textContent = 'Old Gus';
    $('npcLine').textContent = '"Every upgrade stays bolted to YOUR personal rig! Grab Chassis & Spiked Ram to evolve your 3D car tier!"';
    $('tab-up').classList.remove('hidden'); updateShop();
  } else if (kind === 'armory') {
    $('stTitle').textContent = "🔫 Sgt. Rex's Armory";
    $('npcAvatar').textContent = '🎖️'; $('npcName').textContent = 'Sgt. Rex';
    $('npcLine').textContent = '"8 heavy weapons in stock! Spend Coins & ☄️ Meteor Gems on Cryo Rays, Hyper Railguns & Homing Rockets!"';
    $('tab-guns').classList.remove('hidden'); updateArmory();
  } else if (kind === 'lab') {
    $('stTitle').textContent = "🧪 Dr. Sprout's Tech Lab";
    $('npcAvatar').textContent = '🧪'; $('npcName').textContent = 'Dr. Sprout';
    $('npcLine').textContent = '"Bring me ☄️ Meteor Gems from buried chests, quests & bosses! Unlock [Q] Car Skills, Hover-Drones, Field Turrets & Cosmetics!"';
    $('tab-lab').classList.remove('hidden'); renderLab();
  } else if (kind === 'hq') {
    $('stTitle').textContent = "🤝 Mayor Flora's Co-op HQ";
    $('npcAvatar').textContent = '🌻'; $('npcName').textContent = 'Mayor Flora';
    $('npcLine').textContent = '"Pool coins to summon each Act Boss, unlock all 5 Biomes, and survive the Final World Mower Siege!"';
    $('tab-team').classList.remove('hidden'); renderTeam();
  } else if (kind === 'barnaby') {
    $('stTitle').textContent = '💰 Sell Silo & Grain Barn';
    $('npcAvatar').textContent = '🧑‍🌾'; $('npcName').textContent = 'Barnaby';
    const hasBag = localBag > 0;
    $('npcLine').textContent = hasBag ? `"Nice haul! Dump ${localBag} clippings for 💰${fmt(you.bagValue)}!"` : '"Drive across the glowing grate to auto-sell! Mow at 🌙 Night for 2× Moonlit Value & chain Combos for 🔥 Fever!"';
    $('tab-info').innerHTML = `
      <p class="lore-para"><b>Market Rates:</b><br>🌱 Backyard <b>1×</b> · 🌾 Golden <b>4×</b> · 💠 Crystal <b>15×</b> · 🌋 Ember <b>35×</b> · 🌈 Rainbow <b>80×</b><br><i>Stacks with 🔥 Fever (2×), 🌙 Night (2×), Combo Streak &amp; Prestige!</i></p>
      <div class="item"><button id="barnSellBtn" class="action-green" ${hasBag ? '' : 'disabled'}>${hasBag ? `💰 Sell Bag (${localBag} clips · 💰${fmt(you.bagValue)})` : 'Bag Empty — Go Mow!'}</button></div>`;
    $('tab-info').classList.remove('hidden');
    const sb = $('barnSellBtn');
    if (sb) sb.addEventListener('click', () => { if (localBag > 0 && !pending.length) send({ t: 'sell' }); sb.disabled = true; sb.textContent = 'Sold! ✅'; });
  } else if (kind === 'lore') {
    $('stTitle').textContent = '📜 Meteor Memorial Plaque';
    $('npcAvatar').textContent = '☄️'; $('npcName').textContent = 'Valley Chronicle';
    $('npcLine').textContent = '"When the Meteor-Gro silo burst, cosmic turf & 4 legendary Bosses seized the valley..."';
    $('tab-info').innerHTML = `
      <p class="lore-para">Mow continuously to trigger <b>🔥 Fever Overdrive</b>, uncover buried <b>Treasure Chests &amp; ☄️ Meteor Gems</b>, unlock <b>[Q] Skills &amp; Hover-Drones</b> at Dr. Sprout's Tech Lab, and defeat all 4 Act Bosses together!</p>
      <div class="item"><button id="loreReplayBtn" class="action-green">🎬 Replay Intro Cutscene</button></div>`;
    $('tab-info').classList.remove('hidden');
    $('loreReplayBtn').addEventListener('click', () => { closeStation(); startIntroCutscene(); });
  }
  $('stationModal').classList.remove('hidden');
  sfx('blip');
}
function closeStation() { if (!activeStation) return; activeStation = null; $('stationModal').classList.add('hidden'); if ($('questBox')) $('questBox').classList.remove('hidden'); updateLockHint(); }

function addChat(name, color, msg) {
  const log = $('chatLog'), d = document.createElement('div');
  if (name) d.innerHTML = `<b style="color:${color}">${esc(name)}:</b> ${esc(msg)}`;
  else { d.className = 'sys'; d.textContent = msg; }
  log.appendChild(d); while (log.children.length > 60) log.firstChild.remove(); log.scrollTop = log.scrollHeight;
}
let bannerT = null;
function showBanner(txt, ms = 3200, isRaid = false) {
  const b = $('banner'); b.textContent = txt; b.classList.toggle('raid', !!isRaid); b.classList.remove('hidden');
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
}
function winCelebration() {
  showBanner('🌍 YOU MOWED THE WORLD! 🏆', 8000); sfx('fanfare');
  const vw = innerWidth;
  for (let i = 0; i < 260; i++) confetti.push({ x: Math.random() * vw, y: -Math.random() * 400, vx: (Math.random() - .5) * 90, vy: 80 + Math.random() * 130, r: Math.random() * 6, c: COLORS[i % COLORS.length], life: 8 });
}

// share
$('shareBtn').addEventListener('click', () => {
  releasePointerLock();
  const local = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
  const base = local && lan.length ? lan[0] + '/' : location.origin + location.pathname;
  $('shareLink').value = base + '?room=' + room;
  $('shareNote').innerHTML = local
    ? (lan.length ? 'Same Wi-Fi link! Every friend (or even another browser tab!) gets their own car, money &amp; upgrades.' : 'Open another tab on this PC or deploy to play with friends!')
    : 'Anyone with this link joins with their own car &amp; wallet!';
  $('shareModal').classList.remove('hidden'); $('shareLink').select();
});
$('copyBtn').addEventListener('click', async () => {
  const v = $('shareLink').value;
  try { await navigator.clipboard.writeText(v); } catch { $('shareLink').select(); document.execCommand('copy'); }
  $('copyBtn').textContent = 'Copied! ✅'; setTimeout(() => $('copyBtn').textContent = 'Copy link', 1500);
});
$('closeShare').addEventListener('click', () => $('shareModal').classList.add('hidden'));

// ================= mount / dismount / gunner / horn / whistle =================
function sendPosNow() {
  if (!me) return;
  send({ t: 'pos', x: me.x, y: me.y, a: me.a, mounted: me.mounted, mx: me.mx, my: me.my, ma: me.ma, boost: me.boost, jy: me.jy || 0 });
  sentPos = `${me.x | 0},${me.y | 0},${me.a.toFixed(2)},${me.mounted ? 1 : 0},${me.mx | 0},${me.my | 0},${me.boost ? 1 : 0},${(me.jy || 0).toFixed(2)}`;
  lastPosSend = performance.now();
}
function toggleMount(openAfter = null) {
  if (!me || cine) return;
  if (me.riding) { send({ t: 'ride', id: 0 }); sfx('step'); return; }
  if (me.mounted) {
    me.mx = me.x; me.my = me.y; me.ma = me.a;
    const perp = me.ma + Math.PI / 2;
    let px = me.x, py = me.y;
    for (const d of [32, -32, 42, -42]) {
      const tx = me.mx + Math.cos(perp) * d, ty = me.my + Math.sin(perp) * d;
      if (canMove(tx, ty, 0.42)) { px = tx; py = ty; break; }
    }
    me.x = px; me.y = py; me.vx = 0; me.vy = 0; me.mounted = false; me.sitting = false; me.boost = false; me.jy = 0; me.jvy = 0; me.grounded = true;
    fpYaw = me.ma; fpPitch = -0.04;
    walkTarget = null; sfx('step'); updateMountBtn(); renderStats(); sendPosNow();
    if (openAfter) openStation(openAfter);
  } else {
    const distTiles = Math.hypot(me.x - me.mx, me.y - me.my) / C;
    if (distTiles <= 3.8) {
      closeStation(); me.sitting = false; me.mounted = true; me.jy = 0; me.jvy = 0; me.grounded = true;
      me.x = me.mx; me.y = me.my; me.a = me.ma; me.vx = 0; me.vy = 0;
      fpYaw = me.ma; fpPitch = -0.05;
      walkTarget = null; sfx('rev'); updateMountBtn(); renderStats(); sendPosNow();
    } else showBanner('Walk to your car 🚜 or press [H] to whistle it over!', 2500);
  }
}
function tryGunnerSeat() {
  if (!me || cine || activeStation) return;
  if (me.riding) { send({ t: 'ride', id: 0 }); sfx('step'); return; }
  let best = null, bestD = 4.2;
  for (const [id, o] of others) {
    const d = Math.hypot(me.x / C - o.mx / C, me.y / C - o.my / C);
    if (d < bestD) { bestD = d; best = { id, o }; }
  }
  if (best) {
    me.mounted = false; me.sitting = false;
    send({ t: 'ride', id: best.id }); sfx('rev');
    showBanner(`🎯 Riding Gunner Seat with ${best.o.name}!`, 2200);
  }
}
function honkOrWhistle() {
  if (!me || cine) return;
  send({ t: 'horn' });
  if (me.mounted) sfx('horn');
  else if (!me.riding) {
    sfx('whistle');
    let tx = me.x, ty = me.y;
    for (const ang of [me.a + Math.PI / 2, me.a - Math.PI / 2, me.a + Math.PI, me.a]) {
      const cx = me.x + Math.cos(ang) * C * 1.9, cy = me.y + Math.sin(ang) * C * 1.9;
      if (canMove(cx, cy, 0.55)) { tx = cx; ty = cy; break; }
    }
    me.mx = tx; me.my = ty; me.ma = me.a;
    spawnSparkBurst(tx / C, 0.5, ty / C, 12); sendPosNow();
    showBanner('🚗 Your car rolled right over!', 1800);
  }
}
function toggleBenchSit() {
  if (!me || me.mounted || me.riding) return;
  me.sitting = !me.sitting;
  if (me.sitting) {
    me.x = 69.1 * C; me.y = 51.92 * C; me.a = Math.PI / 2; me.vx = 0; me.vy = 0; walkTarget = null;
    sfx('step'); sendPosNow();
  }
}

// Audio is handled by ./audio.js (adaptive BGM + layered SFX + engine loop)

// ================= input (Full PC FPS Pointer-Lock + Chase/Iso Fallback) =================
const chatFocused = () => document.activeElement === $('chatIn');
addEventListener('keydown', e => {
  initAudio();
  if (!joined) return;
  if (cine) {
    if (e.code === 'Escape') { e.preventDefault(); endCutscene(); }
    else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); advanceCutscene(); }
    return;
  }
  if (e.key === 'Enter') {
    if (chatFocused()) { const v = $('chatIn').value.trim(); if (v) send({ t: 'chat', m: v }); $('chatIn').value = ''; $('chatIn').blur(); }
    else if (!activeStation && !pauseOpen && document.activeElement.tagName !== 'INPUT') { releasePointerLock(); $('chatIn').focus(); e.preventDefault(); }
    return;
  }
  if (e.key === 'Escape') {
    if (chatFocused()) { $('chatIn').blur(); return; }
    if (!$('shareModal').classList.contains('hidden')) { $('shareModal').classList.add('hidden'); return; }
    if (!$('crewDrawer').classList.contains('hidden')) { $('crewDrawer').classList.add('hidden'); return; }
    if (activeStation) { closeStation(); return; }
    if (pauseOpen) { closePause(false); return; }
    openPause();
    return;
  }
  if (pauseOpen || chatFocused() || document.activeElement.tagName === 'INPUT') return;
  if (e.code === 'KeyV' && !e.repeat) { toggleCamMode(); return; }
  if (e.code === 'KeyL' && !e.repeat) { cycleSkyPref(); return; }
  if (e.code === 'KeyM' && !e.repeat) { setMusicEnabled(!isMusicEnabled()); updateAudioBtns(); return; }
  if (e.code === 'KeyR' && !e.repeat) { startReload(); return; }
  if ((e.code === 'KeyX' || e.code === 'Digit0') && !e.repeat) { toggleHolster(); return; }
  if (e.code === 'KeyQ' && !e.repeat) { if (camMode === 0) { triggerActiveSkill(); return; } }
  if (e.code === 'KeyT' && !e.repeat) { quickDeployTurret(); return; }
  if (e.code === 'KeyF' && !e.repeat) { if (!activeStation) toggleMount(); return; }
  if (e.code === 'KeyG' && !e.repeat) { tryGunnerSeat(); return; }
  if (e.code === 'KeyH' && !e.repeat) { honkOrWhistle(); return; }
  if (e.code === 'KeyE' && !e.repeat) {
    if (activeStation) { closeStation(); return; }
    if (activePrompt) { activePrompt.run(true); return; }
  }
  if (/^Digit[1-8]$/.test(e.code) && you) {
    const k = WPK[+e.code[5] - 1];
    if (k && you.guns[k] && you.guns[k].lvl > 0) equipWeaponLocal(k);
    return;
  }
  if (activeStation) return;
  if (e.code === 'Space' && !e.repeat && me && !me.mounted && !me.riding && !me.sitting && me.grounded) {
    me.jvy = 8.4; me.grounded = false; sfx('jump'); e.preventDefault();
  }
  keys[e.code] = true;
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { keys = {}; mouseFire = false; ads = false; orbitDrag = null; });

cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  initAudio();
  mouseClient = { x: e.clientX, y: e.clientY };
  if (!joined || cine || activeStation || pauseOpen) return;
  if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();

  if (camMode === 0) {
    if (e.button === 2) {
      if (you && you.gun && you.gun !== 'none') { ads = true; renderAmmo(); }
      if (!pointerLocked) { orbitDrag = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch {} }
      return;
    }
    if (!pointerLocked) requestLock();
    mouseFire = true;
    tryFireWeapon();
    return;
  }

  if (e.button === 2) { orbitDrag = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch {} return; }
  ndc.x = (e.clientX / innerWidth) * 2 - 1; ndc.y = -(e.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const clicked = pickClickableLandmark(raycaster);
  if (clicked) {
    const px = me.x / C, pz = me.y / C;
    if (Math.hypot(px - clicked.ix, pz - clicked.iz) <= clicked.range + 0.5) clicked.run(true);
    else { walkTarget = clicked; me.sitting = false; floats.push({ wx: clicked.ix, wy: 2.8, wz: clicked.iz, txt: '➜', col: '#ffd60a', life: 0.7 }); }
    return;
  }
  mouseFire = true;
  tryFireWeapon();
});
cv.addEventListener('pointerenter', () => { pointerOverCanvas = true; });
cv.addEventListener('pointerleave', () => { pointerOverCanvas = false; });
addEventListener('mousemove', e => {
  if (!joined || cine || activeStation || pauseOpen) return;
  if (pointerLocked && camMode === 0) {
    const mx = clamp(e.movementX || 0, -140, 140), my = clamp(e.movementY || 0, -140, 140);
    const sens = 0.0022 * fpSens * (ads ? 0.58 : 1.0);
    fpYaw += mx * sens;
    fpPitch = clamp(fpPitch - my * sens * (fpInvertY ? -1 : 1), -1.32, 1.32);
    fpSwayX = clamp(fpSwayX - mx * 0.00055, -0.06, 0.06);
    fpSwayY = clamp(fpSwayY + my * 0.00055, -0.045, 0.045);
  }
});
cv.addEventListener('pointermove', e => {
  pointerOverCanvas = true;
  mouseClient = { x: e.clientX, y: e.clientY };
  if (orbitDrag && orbitDrag.id === e.pointerId) {
    const dx = e.clientX - orbitDrag.x, dy = e.clientY - (orbitDrag.y || e.clientY);
    orbitDrag.x = e.clientX; orbitDrag.y = e.clientY;
    if (camMode === 0) {
      fpYaw += dx * 0.005 * fpSens;
      fpPitch = clamp(fpPitch - dy * 0.004 * fpSens * (fpInvertY ? -1 : 1), -1.32, 1.32);
    } else if (camMode === 2) camYaw += dx * 0.008;
    else chaseYaw += dx * 0.008;
  }
});
const endPtr = e => {
  if (e.button === 0 || e.type === 'pointercancel') mouseFire = false;
  if (e.button === 2 || e.type === 'pointercancel') { ads = false; renderAmmo(); }
  if (orbitDrag && orbitDrag.id === e.pointerId) orbitDrag = null;
};
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => {
  if (!joined || cine || activeStation || pauseOpen) return;
  e.preventDefault();
  if (camMode === 0) cycleWeapon(e.deltaY > 0 ? 1 : -1);
  else camDist = clamp(camDist + e.deltaY * 0.02, 10, 42);
}, { passive: false });

function enemyHeadSphere(en) {
  if (en.type === 'thief') return { y: 1.50, r: 0.48 };
  if (en.type === 'alien' || en.type === 'nightstalker') return { y: 1.62, r: 0.56 };
  if (en.type === 'ufo') return { y: 4.15, r: 1.15 };
  if (en.type === 'boss_bandit') return { y: 2.95, r: 1.35 };
  if (en.type === 'boss_goliath') return { y: 3.15, r: 1.15 };
  if (en.type === 'boss_dread') return { y: 5.05, r: 1.95 };
  if (en.type === 'boss_leviathan') return { y: 4.55, r: 1.55 };
  if (en.type === 'pylon') return { y: 3.1, r: 0.85 };
  if (en.type === 'convoy') return { y: 2.1, r: 1.15 };
  return null;
}

function castAimRay() {
  if (camMode === 0) { ndc.x = 0; ndc.y = 0; }
  else { ndc.x = (mouseClient.x / innerWidth) * 2 - 1; ndc.y = -(mouseClient.y / innerHeight) * 2 + 1; }
  raycaster.setFromCamera(ndc, camera);
  let target = null, bestD = Infinity, hitHead = false, bestEn = null;
  const hit = new THREE.Vector3();
  for (const en of enemies.values()) {
    const hs = enemyHeadSphere(en);
    if (hs && raycaster.ray.intersectSphere(new THREE.Sphere(tmpVec.set(en.x, hs.y, en.z), hs.r), hit)) {
      const d = raycaster.ray.origin.distanceToSquared(hit);
      if (d < bestD) { bestD = d; target = { tx: en.x, ty: hs.y, tz: en.z }; hitHead = true; bestEn = en; }
    }
    const ey = (en.type === 'ufo' || en.type === 'boss_dread') ? 3.8 : en.isBoss ? 1.8 : 1.0;
    const rad = en.isBoss ? 2.8 : (en.type === 'ufo' || en.type === 'convoy') ? 2.1 : 1.15;
    if (raycaster.ray.intersectSphere(new THREE.Sphere(tmpVec.set(en.x, ey, en.z), rad), hit)) {
      const d = raycaster.ray.origin.distanceToSquared(hit);
      if (d < bestD) { bestD = d; target = { tx: en.x, ty: hit.y, tz: en.z }; hitHead = false; bestEn = en; }
    }
  }
  return { target, hitHead, bestEn };
}

function tryFireWeapon() {
  if (!joined || !you || !me || cine || activeStation || pauseOpen) return;
  if (!you.gun || you.gun === 'none') {
    const now = performance.now();
    if (now - lastHolsterWarn > 1800) { lastHolsterWarn = now; showBanner('✋ Gun holstered — press [X] or [1-8] to draw!', 1500); }
    return;
  }
  const w = cfg.weapons[you.gun]; if (!w) return;
  if (reloadState) return;
  if (getAmmo(you.gun) <= 0) { sfx('empty'); startReload(); return; }
  const now = performance.now();
  const cd = (you.buff && (you.buff.kind === 'rapid' || you.buff.kind === 'super')) ? w.cd * 0.5 : w.cd;
  if (now - lastShotClient < cd) return;
  lastShotClient = now;

  magAmmo[you.gun] = Math.max(0, getAmmo(you.gun) - 1);
  if (magAmmo[you.gun] === 0) autoReloadTimer = 0.22;
  renderAmmo();

  let { target } = castAimRay();
  if (!target) {
    if (camMode === 0) {
      const groundHit = raycaster.ray.intersectPlane(groundPlane, hitPt);
      const farPt = raycaster.ray.at(60, new THREE.Vector3());
      if (groundHit && raycaster.ray.origin.distanceTo(groundHit) < 60) {
        target = { tx: groundHit.x, ty: Math.max(0.4, groundHit.y), tz: groundHit.z };
      } else {
        target = { tx: farPt.x, ty: Math.max(0.2, farPt.y), tz: farPt.z };
      }
    } else {
      const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
      if (raycaster.ray.intersectPlane(aimPlane, hitPt)) target = { tx: hitPt.x, ty: 1.0, tz: hitPt.z };
      else target = { tx: me.x / C + Math.cos(me.a) * 12, ty: 1.0, tz: me.y / C + Math.sin(me.a) * 12 };
    }
  }

  const ox = me.x / C, oz = me.y / C;
  const oy = me.riding ? 1.82 : (me.mounted ? 1.46 : 1.46 + (me.jy || 0));
  const aimAng = Math.atan2(target.tz - oz, target.tx - ox);
  if (camMode !== 0 && !me.mounted && (me.riding || Math.hypot(me.vx, me.vy) < 18)) me.a = aimAng;

  // Muzzle flash (crisp compact spark — no blinding screen blow-out!)
  const cols = { pistol: 0xf5c84c, shotgun: 0xf97316, rifle: 0x38bdf8, plasma: 0x4ade80, flamer: 0xff6b24, cryo: 0x67e8f9, railgun: 0xc084fc, rocket: 0xef4444 };
  const fHex = cols[you.gun] || 0xf5c84c;
  if (camMode === 0 && !me.mounted && fpHands) {
    fpHands.fpFlashMat.color.setHex(fHex).multiplyScalar(1.15);
    fpHands.fpFlash.visible = true;
    fpHands.fpFlash.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    fpHands.flashT = 0.04;
    muzzleLight.color.setHex(fHex); muzzleLight.position.set(ox + Math.cos(aimAng) * 0.9, oy, oz + Math.sin(aimAng) * 0.9);
    muzzleLight.intensity = 8; muzzleFlashMesh.visible = false; muzzleFlashT = 0.045;
  } else if (camMode === 0 && me.mounted && cockpit) {
    cockpit.cockFlashMat.color.setHex(fHex).multiplyScalar(1.15);
    cockpit.cockFlash.visible = true;
    cockpit.cockFlash.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    cockpit.flashT = 0.042; cockpit.recoil = 1.0;
    muzzleLight.color.setHex(fHex); muzzleLight.position.set(ox + Math.cos(aimAng) * 1.4, oy, oz + Math.sin(aimAng) * 1.4);
    muzzleLight.intensity = 9; muzzleFlashMesh.visible = false; muzzleFlashT = 0.045;
  } else {
    triggerMuzzleFlash(ox + Math.cos(aimAng) * 1.1, oy, oz + Math.sin(aimAng) * 1.1, you.gun);
  }

  const kick = you.gun === 'rocket' ? 0.28 : (you.gun === 'plasma' || you.gun === 'railgun') ? 0.22 : (you.gun === 'shotgun' || you.gun === 'flamer') ? 0.14 : 0.05;
  camShake = Math.max(camShake, kick * (camMode === 0 ? 0.65 : 1.0));
  fpRecoil = Math.min(1.0, fpRecoil + (you.gun === 'shotgun' || you.gun === 'rocket' || you.gun === 'railgun' ? 0.85 : you.gun === 'rifle' || you.gun === 'flamer' ? 0.34 : 0.55));
  fpRecoilPitch = Math.min(0.14, fpRecoilPitch + kick * (ads ? 0.16 : 0.28));

  send({ t: 'shoot', tx: target.tx, ty: target.ty, tz: target.tz, oy, ads: adsBlend > 0.5 });
  sfx(you.gun || 'pistol');
}

// ================= Three.js 3D scene setup =================
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x84d2ff);
scene.fog = new THREE.Fog(0xa6e3ff, 64, 185);
const camera = new THREE.PerspectiveCamera(fpFov, innerWidth / innerHeight, 0.04, 520);
camera.position.set(W / 2, 18, H / 2 + 22);
scene.add(camera);
const hemi = new THREE.HemisphereLight(0xe8f7ff, 0x4b7032, 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4d4, 2.45);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -36; sun.shadow.camera.right = 36; sun.shadow.camera.top = 36; sun.shadow.camera.bottom = -36;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 115;
sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2.5;
scene.add(sun); scene.add(sun.target);

// Real Directional Vehicle Headlight SpotLight (sweeps across normal-mapped terrain & grass at Sunset/Night!)
const carHeadlight = new THREE.SpotLight(0xfff4c2, 0, 42, Math.PI / 4.3, 0.54, 1.25);
carHeadlight.castShadow = true;
carHeadlight.shadow.mapSize.set(1024, 1024);
carHeadlight.shadow.camera.near = 0.8;
carHeadlight.shadow.camera.far = 42;
carHeadlight.shadow.bias = -0.0004;
scene.add(carHeadlight, carHeadlight.target);

// Cinematic Post-Processing Grade Shader (linear HDR warmth, stylized vibrance, smooth vignette, Nitro/Damage/Fever rim!)
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVig: { value: 0.22 },
    uChroma: { value: 0.0 },
    uWarmth: { value: 0.0 },
    uTint: { value: new THREE.Vector3(0, 0, 0) },
    uTintAmt: { value: 0.0 }
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uVig, uChroma, uWarmth, uTintAmt;
    uniform vec3 uTint;
    varying vec2 vUv;
    void main() {
      vec2 d = vUv - 0.5;
      float r2 = dot(d, d);
      vec3 col;
      if (uChroma > 0.0001) {
        vec2 off = d * uChroma * (0.6 + r2 * 2.4);
        col.r = texture2D(tDiffuse, vUv + off).r;
        col.g = texture2D(tDiffuse, vUv).g;
        col.b = texture2D(tDiffuse, vUv - off).b;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }
      col.r *= 1.0 + uWarmth * 0.075;
      col.b *= 1.0 - uWarmth * 0.075;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, 1.08);
      float vig = 1.0 - smoothstep(0.18, 0.78, r2) * uVig;
      col *= vig;
      if (uTintAmt > 0.001) {
        float edge = smoothstep(0.10, 0.54, r2) * uTintAmt;
        col = mix(col, max(col, uTint * 1.15), clamp(edge, 0.0, 0.55));
      }
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `
};

// HDR Post-Processing (EffectComposer + Selective HDR UnrealBloomPass + Cinematic GradePass + OutputPass)
let composer = null, bloomPass = null, gradePass = null;
try {
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.34, 0.34, 1.02);
  composer.addPass(bloomPass);
  gradePass = new ShaderPass(GradeShader);
  composer.addPass(gradePass);
  composer.addPass(new OutputPass());
} catch {
  composer = null; bloomPass = null; gradePass = null; bloomOn = false;
}

function applyGraphicsQuality(q) {
  if (!['low', 'med', 'high', 'ultra'].includes(q)) q = 'high';
  gfxQual = q; lsSet('mtw_qual', q);
  if ($('qualIn')) $('qualIn').value = q;
  if ($('qualVal')) $('qualVal').textContent = QUAL_LABELS[q] || 'High';
  dprCap = q === 'low' ? 1.0 : q === 'med' ? 1.25 : q === 'high' ? 1.5 : 2.0;
  sun.castShadow = q !== 'low';
  carHeadlight.castShadow = (q === 'high' || q === 'ultra');
  if (bloomPass) bloomPass.enabled = bloomOn && (q === 'high' || q === 'ultra');
  if (gradePass) gradePass.enabled = q !== 'low';
  if (typeof applySkyLights === 'function') applySkyLights();
  if (typeof resize === 'function') resize();
}

const envMaps = {};
const skyAtmo = createSkyAtmosphere(W, H);
scene.add(skyAtmo.group);
const sunRays = createSunGodRays(W, H);
scene.add(sunRays.group);
const motes = createAtmosphereMotes(W, H);
scene.add(motes.mesh);

const muzzleLight = new THREE.PointLight(0xffe066, 0, 12, 2);
const muzzleMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.95, toneMapped: false });
const muzzleFlashMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), muzzleMat);
muzzleFlashMesh.visible = false;
scene.add(muzzleLight, muzzleFlashMesh);
let muzzleFlashT = 0;

function triggerMuzzleFlash(wx, wy, wz, gun) {
  const cols = { pistol: 0xffe066, shotgun: 0xff9f1c, rifle: 0x38bdf8, plasma: 0x52ff7a, flamer: 0xff5500, cryo: 0x67e8f9, railgun: 0xc084fc, rocket: 0xff3b30 };
  const hex = cols[gun] || 0xf5c84c;
  muzzleLight.color.setHex(hex); muzzleMat.color.setHex(hex).multiplyScalar(1.18);
  muzzleLight.position.set(wx, wy, wz); muzzleFlashMesh.position.set(wx, wy, wz);
  muzzleFlashMesh.rotation.set(Math.random() * 6, Math.random() * 6, 0);
  muzzleFlashMesh.scale.setScalar((gun === 'plasma' || gun === 'rocket' || gun === 'railgun') ? 1.15 : (gun === 'shotgun' || gun === 'flamer') ? 0.95 : 0.72);
  muzzleFlashMesh.visible = true; muzzleLight.intensity = 10; muzzleFlashT = 0.055;
}

const tmpDummy = new THREE.Object3D(), tmpColor = new THREE.Color(), tmpVec = new THREE.Vector3(), tmpFwd = new THREE.Vector3(), tmpRight = new THREE.Vector3();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitPt = new THREE.Vector3(), camTarget = new THREE.Vector3(W / 2, 0.8, H / 2);

const MINI = ['#5db544', '#e0b23a', '#38b7d6', '#d94826', '#b56bff'];
const ZONE_GRASS = [
  { tall: new THREE.Color(0x3a9c28), fresh: new THREE.Color(0x88cf5c), lock: new THREE.Color(0x285620) },
  { tall: new THREE.Color(0xdba221), fresh: new THREE.Color(0xf4db82), lock: new THREE.Color(0x7c6020) },
  { tall: new THREE.Color(0x1da8c7), fresh: new THREE.Color(0x9ce3ee), lock: new THREE.Color(0x1d5f70) },
  { tall: new THREE.Color(0xc83e1d), fresh: new THREE.Color(0xff8c42), lock: new THREE.Color(0x4a1c14) },
  { tall: new THREE.Color(0xa655f7), fresh: new THREE.Color(0xe6beff), lock: new THREE.Color(0x4b2f6c) }
];
const PART_COLORS = [new THREE.Color(0x69c944), new THREE.Color(0xf0c13e), new THREE.Color(0x52d6eb), new THREE.Color(0xff6b2b), new THREE.Color(0xd966ff)];
const GOLD_COL = new THREE.Color(0xffd60a);
const BULLET_COLS = [0xe8b948, 0xea7b24, 0x38bdf8, 0x4ade80, 0xf97316, 0x67e8f9, 0xc084fc, 0xef4444, 0x22d3ee, 0x4ade80, 0xe879f9, 0xf59e0b];

let groundMesh = null, groundTex = null, grassMesh = null, grassMat = null, uTimeUniform = { value: 0 }, uPlayerPos = { value: new THREE.Vector3(64, 0, 48) };
const baseFogCol = new THREE.Color(0xa8e4ff), fogTargetCol = new THREE.Color(0xa8e4ff);
let baseFogNear = 64, baseFogFar = 188, baseWarmth = 0;
const BIOME_FOG = [
  { col: new THREE.Color(0xa8e4ff), mix: 0.0,  nearMul: 1.0,  farMul: 1.0,  warmth: 0.0 },  // Backyard
  { col: new THREE.Color(0xf6c978), mix: 0.28, nearMul: 0.96, farMul: 0.98, warmth: 0.25 }, // Golden Fields
  { col: new THREE.Color(0x7be0f4), mix: 0.34, nearMul: 0.88, farMul: 0.92, warmth: -0.35 },// Crystal Meadow
  { col: new THREE.Color(0xb84327), mix: 0.48, nearMul: 0.72, farMul: 0.80, warmth: 0.65 }, // Ember Crater
  { col: new THREE.Color(0xc58af9), mix: 0.36, nearMul: 0.90, farMul: 0.96, warmth: -0.15 } // Rainbow Wilds
];
let shownG = null, dirtyQueue = [], dirtyFlags = null;
const regrowing = new Set();
let fenceGroup = new THREE.Group(); scene.add(fenceGroup);
let sceneryGroup = new THREE.Group(); scene.add(sceneryGroup);
let floraGroup = new THREE.Group(); scene.add(floraGroup);
let townGroup = new THREE.Group(); scene.add(townGroup);
let siloBorderMat = null, siloCoinMesh = null, siloSign = null, wrenchMesh = null, radarMesh = null, hqGlobeMesh = null, labHelixMesh = null, bellPivot = null, monumentGroup = null, meteorMesh = null;
let meteorLight = null, lanternLights = [], lanternCones = [], lampGlowMat = null, windmillBlades = null, floraRefs = { crystalMat: null, emberMat: null, prismMat: null };
let ringGarage = null, ringArmory = null, ringHQ = null, ringLab = null;
let npcGus = null, npcRex = null, npcFlora = null, npcBarnaby = null, npcSprout = null;
let myMower = null, myChar = null, bagArrow = null, parkedTag = null;
let clickTargets = [];

function roundRect2D(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function disposeObj3D(obj) {
  if (!obj) return; scene.remove(obj);
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mat of mats) {
        if (mat.map && !mat.map.userData?.shared) mat.map.dispose();
        mat.dispose();
      }
    }
  });
}

function animateChar(ch, mode, phase, dt = 0.016, lookTarget = null) {
  if (!ch) return;
  if (mode === 'walk') {
    const s = Math.sin(phase) * 0.72;
    ch.legL.rotation.z = s; ch.legR.rotation.z = -s;
    ch.armL.rotation.z = -s * 0.85;
    ch.armR.rotation.z = ch.hasGun ? 1.05 : s * 0.85; // natural two-arm swing when gun is holstered!
    ch.rig.position.y = Math.abs(Math.sin(phase)) * 0.07;
  } else if (mode === 'sit') {
    ch.legL.rotation.z = 1.45; ch.legR.rotation.z = 1.45; ch.armL.rotation.z = 0.25; ch.armR.rotation.z = 0.25; ch.rig.position.y = -0.22;
  } else if (mode === 'wave') {
    ch.legL.rotation.z = 0; ch.legR.rotation.z = 0; ch.armL.rotation.z = 0.08; ch.armR.rotation.z = 2.4 + Math.sin(T * 7) * 0.35; ch.rig.position.y = Math.sin(T * 2.5) * 0.02;
  } else {
    ch.legL.rotation.z = 0; ch.legR.rotation.z = 0; ch.armL.rotation.z = Math.sin(T * 2) * 0.05;
    ch.armR.rotation.z = ch.hasGun ? 1.25 : -Math.sin(T * 2) * 0.05;
    ch.rig.position.y = Math.sin(T * 2.4) * 0.02;
  }
  // Natural stylized blinking eyelids + friendly NPC head turn!
  if (ch.blinkLids && ch.blinkLids.length) {
    ch.blinkTimer = (ch.blinkTimer || 2.5) - dt;
    if (ch.blinkTimer < -0.14) ch.blinkTimer = 2.2 + Math.random() * 3.4;
    const blinkAmt = ch.blinkTimer < 0 ? Math.sin((-ch.blinkTimer / 0.14) * Math.PI) : 0;
    const lidScale = 0.12 + blinkAmt * 0.98;
    for (const lid of ch.blinkLids) lid.scale.y = lidScale;
  }
  if (ch.headPivot) {
    let tgtY = Math.sin(T * 1.1 + (ch.group.id % 7)) * 0.08;
    if (lookTarget) {
      const angTo = Math.atan2(lookTarget.z - ch.group.position.z, lookTarget.x - ch.group.position.x);
      tgtY = clamp(wrapAngle(-angTo - ch.group.rotation.y), -0.68, 0.68);
    }
    ch.headPivot.rotation.y = lerp(ch.headPivot.rotation.y, tgtY, Math.min(1, dt * 6));
  }
}
function updateCharIdentity(ch, color, name) {
  ch.accentMat.color.set(color);
  if (ch.label) {
    ch.group.remove(ch.label); if (ch.label.material.map) ch.label.material.map.dispose(); ch.label.material.dispose();
    ch.label = makeLabelSprite(name, ch.tagBg, ch.tagFg || color, 26, 16, 0.56); ch.label.position.set(0, 2.46, 0); ch.group.add(ch.label);
  }
}

function updateVehicleIdentity(m, color, name) {
  m.bodyMat.color.set(color); m.ringMat.color.set(color); m.driverGroup.accentMat.color.set(color);
  m.group.remove(m.label); if (m.label.material.map) m.label.material.map.dispose(); m.label.material.dispose();
  m.label = makeLabelSprite(name, 'rgba(12,18,10,0.78)', color, 28, 16, 0.55); m.label.position.set(0, 2.9, 0); m.group.add(m.label);
}

function applyVehicleVisuals(m, wx, wz, a, bagRatio, radius, wheelSpin, bladeSpin, mounted, cTier, turretLvl, boost, steer = 0, speedNorm = 0, fever = false, hDr = 0, lDr = 0, trailIdx = 0) {
  m.group.position.set(wx, 0, wz); m.group.rotation.y = -a;
  m.deck.scale.set(radius, 1, radius); m.ring.scale.set(radius, radius, 1); m.ring.visible = mounted;
  m.driverGroup.group.visible = mounted; m.label.visible = mounted;
  m.bladeGroup.scale.set(radius * 0.92, 1, radius * 0.92); m.bladeGroup.rotation.y = bladeSpin;
  const br = clamp(bagRatio, 0, 1);
  m.bag.scale.set(0.72 + br * 0.58, 0.75 + br * 0.45, 0.8 + br * 0.35);
  m.bagMat.color.setHex(br >= 0.99 ? 0xff5a52 : br > 0.65 ? 0x9bbd3c : 0x5c7c48);
  for (const w of m.wheels) w.g.rotation.z = -wheelSpin / w.rad;
  if (m.frontSteer) {
    const stAng = mounted ? clamp(-steer * 1.45, -0.5, 0.5) : 0;
    for (const fs of m.frontSteer) fs.rotation.y = stAng;
  }
  if (m.bodyRoot) {
    const targetPitch = mounted ? (boost ? 0.088 : speedNorm * 0.028) : 0;
    const targetRoll = mounted ? clamp(-steer * 0.24, -0.14, 0.14) : 0;
    m.bodyRoot.rotation.z = lerp(m.bodyRoot.rotation.z, targetPitch, 0.22);
    m.bodyRoot.rotation.x = lerp(m.bodyRoot.rotation.x, targetRoll, 0.22);
    m.bodyRoot.position.y = mounted ? Math.sin(T * 42) * 0.012 : 0;
  }
  if (m.neonRims) for (const nr of m.neonRims) nr.visible = cTier >= 2;
  m.tier1Grp.visible = cTier >= 1;
  m.tier2Grp.visible = cTier >= 2;
  m.tier3Grp.visible = cTier >= 3;
  m.turretGroup.visible = turretLvl > 0;
  m.flameGroup.visible = (boost || fever) && mounted;
  if (m.headlightBeams) {
    m.headlightBeams.visible = mounted && skyMode !== 'day' && gfxQual !== 'low';
    if (m.headlightBeams.visible && m.headlightBeams.userData.volMat) {
      m.headlightBeams.userData.volMat.uniforms.uTime.value = T;
      m.headlightBeams.userData.volMat.uniforms.uOpacity.value = skyMode === 'night' ? 0.30 : 0.16;
    }
  }
  if (m.flameGroup.visible) m.flameGroup.scale.set(0.8 + Math.random() * 0.6, 1, 1);
  if (m.feverAura) {
    m.feverAura.visible = fever && mounted;
    if (m.feverAura.visible) { m.feverAura.rotation.z = T * 4.5; m.feverAura.scale.setScalar(1 + Math.sin(T * 10) * 0.09); }
  }
  if (m.harvestDrone) {
    m.harvestDrone.visible = hDr > 0;
    if (hDr > 0) {
      const ang = T * 2.4;
      m.harvestDrone.position.set(Math.cos(ang) * 2.15, 1.75 + Math.sin(T * 4.5) * 0.14, Math.sin(ang) * 2.15);
      m.harvestDrone.rotation.y = T * 5;
    }
  }
  if (m.laserDrone) {
    m.laserDrone.visible = lDr > 0;
    if (lDr > 0) {
      const ang = -T * 2.8 + 1.8;
      m.laserDrone.position.set(Math.cos(ang) * 2.05, 2.15 + Math.cos(T * 4.5) * 0.14, Math.sin(ang) * 2.05);
      m.laserDrone.rotation.y = -T * 3.5;
    }
  }
  if (mounted && speedNorm > 0.25 && trailIdx > 0 && Math.random() < 0.45) {
    const tr = TRAILK[trailIdx];
    const hex = tr === 'flame' ? 0xff6b00 : tr === 'neon' ? 0x22d3ee : tr === 'cosmic' ? 0xd946ef : null;
    const p = parts[partCursor]; partCursor = (partCursor + 1) % MAX_PARTS;
    p.active = true; p.hex = hex; p.col = tr === 'rainbow' ? 4 : 0;
    p.x = wx - Math.cos(a) * 1.45 + (Math.random() - 0.5) * 0.45; p.y = 0.32; p.z = wz - Math.sin(a) * 1.45 + (Math.random() - 0.5) * 0.45;
    p.vx = (Math.random() - 0.5) * 1.4; p.vy = 1.0 + Math.random() * 1.2; p.vz = (Math.random() - 0.5) * 1.4;
    p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.maxLife = 0.36; p.life = 0.36; p.s = 1.25;
  }
  if (m.turretGroup.visible && enemies.size) {
    let near = null, bd = 16;
    for (const en of enemies.values()) { const d = Math.hypot(en.x - wx, en.z - wz); if (d < bd) { bd = d; near = en; } }
    if (near) m.tHead.rotation.y = -Math.atan2(near.z - wz, near.x - wx) + a;
  }
}

function clearEnemies() {
  for (const en of enemies.values()) if (en.mesh) disposeObj3D(en.mesh.group);
}
function clearWorldObjs() {
  for (const pk of pickups.values()) if (pk.mesh) disposeObj3D(pk.mesh.group);
  for (const gd of gadgets.values()) if (gd.mesh) disposeObj3D(gd.mesh.group);
  for (const h of hazards.values()) if (h.mesh) disposeObj3D(h.mesh.group);
  for (const ob of orbitalBeams) disposeObj3D(ob.g);
  orbitalBeams.length = 0;
}
function spawnOrbitalBeam(wx, wz, rad = 5) {
  const g = new THREE.Group(); g.position.set(wx, 0, wz);
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(rad * 0.42, rad * 0.65, 38, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0x38bdf8).multiplyScalar(1.8), transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
  );
  outer.position.y = 19;
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(rad * 0.16, rad * 0.26, 38, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.9), transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
  );
  inner.position.y = 19;
  g.add(outer, inner); scene.add(g);
  orbitalBeams.push({ g, outer, inner, life: 0.78, maxLife: 0.78 });
}

// ---- outer meadow, hills, trees, biome flora & Homestead Town Plaza (via models.js) ----
function buildScenery() {
  buildSceneryModels(sceneryGroup, W, H, hash);
  floraRefs = buildBiomeFlora(floraGroup, W, H, cfg, ringOf, hash);
  applySkyLights();
}

function applySkyLights() {
  const isNight = skyMode === 'night', isSunset = skyMode === 'sunset';
  for (const l of lanternLights) l.intensity = isNight ? 36 : isSunset ? 18 : 0;
  for (const c of lanternCones) {
    const op = gfxQual === 'low' ? 0 : isNight ? 0.32 : isSunset ? 0.18 : 0;
    c.mat.uniforms.uOpacity.value = op;
    c.mesh.visible = op > 0.005;
  }
  if (lampGlowMat) lampGlowMat.emissiveIntensity = isNight ? 2.6 : isSunset ? 1.85 : 0.45;
  if (meteorLight) meteorLight.intensity = isNight ? 15 : isSunset ? 8 : 2;
  if (floraRefs.crystalMat) floraRefs.crystalMat.emissiveIntensity = isNight ? 2.1 : isSunset ? 1.55 : 1.05;
  if (floraRefs.emberMat) floraRefs.emberMat.emissiveIntensity = isNight ? 2.4 : isSunset ? 1.8 : 1.35;
  if (floraRefs.prismMat) floraRefs.prismMat.emissiveIntensity = isNight ? 1.65 : isSunset ? 1.2 : 0.75;
}

function setSkyMode(mode) {
  if (!SKY_ORDER.includes(mode)) mode = 'day';
  skyMode = mode;
  lsSet('mtw_sky', mode);
  if (!envMaps[mode]) envMaps[mode] = createValleyEnvMap(renderer, mode);
  scene.environment = envMaps[mode].texture;

  if (mode === 'sunset') {
    skyAtmo.domeMat.map = TEX.skySunset;
    scene.background.setHex(0xde7256);
    baseFogCol.setHex(0xf09d62); baseFogNear = 56; baseFogFar = 172; baseWarmth = 0.55;
    scene.fog.color.copy(baseFogCol); scene.fog.near = baseFogNear; scene.fog.far = baseFogFar;
    hemi.color.setHex(0xffb480); hemi.groundColor.setHex(0x4c342e); hemi.intensity = 1.05;
    sun.color.setHex(0xff9b42); sun.intensity = 2.75; sunOff = [36, 17, -18];
    scene.environmentIntensity = 0.88;
    renderer.toneMappingExposure = 1.08;
    skyAtmo.sunDisc.position.set(W / 2 + 135, 36, H / 2 - 125);
    skyAtmo.sunHalo.position.copy(skyAtmo.sunDisc.position);
    skyAtmo.sunMat.color.setHex(0xffa94d).multiplyScalar(1.7);
    skyAtmo.haloMat.color.setHex(0xff7b38); skyAtmo.haloMat.opacity = 0.36;
    skyAtmo.starsMat.opacity = 0.38;
    skyAtmo.cloudMat.color.setHex(0xffd0b5); skyAtmo.cloudMat.emissive.setHex(0xe8704a); skyAtmo.cloudMat.emissiveIntensity = 0.32;
    motes.mat.color.setHex(0xffd166).multiplyScalar(1.45); motes.mat.toneMapped = false; motes.mat.opacity = 0.9;
    if (bloomPass) { bloomPass.strength = 0.46; bloomPass.threshold = 1.02; }
  } else if (mode === 'night') {
    skyAtmo.domeMat.map = TEX.skyNight;
    scene.background.setHex(0x0b1530);
    baseFogCol.setHex(0x122244); baseFogNear = 46; baseFogFar = 152; baseWarmth = -0.35;
    scene.fog.color.copy(baseFogCol); scene.fog.near = baseFogNear; scene.fog.far = baseFogFar;
    hemi.color.setHex(0x5b86d6); hemi.groundColor.setHex(0x142622); hemi.intensity = 0.92;
    sun.color.setHex(0xa8ceff); sun.intensity = 1.45; sunOff = [-22, 32, -18];
    scene.environmentIntensity = 0.72;
    renderer.toneMappingExposure = 1.12;
    skyAtmo.sunDisc.position.set(W / 2 - 90, 102, H / 2 - 115);
    skyAtmo.sunHalo.position.copy(skyAtmo.sunDisc.position);
    skyAtmo.sunMat.color.setHex(0xdceeff).multiplyScalar(1.55);
    skyAtmo.haloMat.color.setHex(0x7cb8ff); skyAtmo.haloMat.opacity = 0.28;
    skyAtmo.starsMat.opacity = 0.95;
    skyAtmo.cloudMat.color.setHex(0x3a527a); skyAtmo.cloudMat.emissive.setHex(0x1b2e54); skyAtmo.cloudMat.emissiveIntensity = 0.25;
    motes.mat.color.setHex(0xa3f730).multiplyScalar(1.65); motes.mat.toneMapped = false; motes.mat.opacity = 0.95;
    if (bloomPass) { bloomPass.strength = 0.58; bloomPass.threshold = 1.02; }
  } else {
    skyAtmo.domeMat.map = TEX.skyDay;
    scene.background.setHex(0x84d2ff);
    baseFogCol.setHex(0xa8e4ff); baseFogNear = 64; baseFogFar = 188; baseWarmth = 0.05;
    scene.fog.color.copy(baseFogCol); scene.fog.near = baseFogNear; scene.fog.far = baseFogFar;
    hemi.color.setHex(0xe8f7ff); hemi.groundColor.setHex(0x4b7032); hemi.intensity = 1.15;
    sun.color.setHex(0xfff4d4); sun.intensity = 2.45; sunOff = [20, 34, 16];
    scene.environmentIntensity = 0.78;
    renderer.toneMappingExposure = 1.06;
    skyAtmo.sunDisc.position.set(W / 2 + 95, 115, H / 2 - 110);
    skyAtmo.sunHalo.position.copy(skyAtmo.sunDisc.position);
    skyAtmo.sunMat.color.setHex(0xfff8cc).multiplyScalar(1.5);
    skyAtmo.haloMat.color.setHex(0xffe588); skyAtmo.haloMat.opacity = 0.26;
    skyAtmo.starsMat.opacity = 0;
    skyAtmo.cloudMat.color.setHex(0xffffff); skyAtmo.cloudMat.emissive.setHex(0xdff2ff); skyAtmo.cloudMat.emissiveIntensity = 0.22;
    motes.mat.color.setHex(0xfff8c2); motes.mat.toneMapped = true; motes.mat.opacity = 0.55;
    if (bloomPass) { bloomPass.strength = 0.34; bloomPass.threshold = 1.02; }
  }
  skyAtmo.domeMat.needsUpdate = true;
  applySkyLights();
  updateAudioBtns();
}

function buildHomestead() {
  const refs = buildHomesteadModels(townGroup, cfg, W, H, won);
  siloBorderMat = refs.siloBorderMat; siloCoinMesh = refs.siloCoinMesh; siloSign = refs.siloSign;
  wrenchMesh = refs.wrenchMesh; radarMesh = refs.radarMesh; hqGlobeMesh = refs.hqGlobeMesh; labHelixMesh = refs.labHelixMesh;
  bellPivot = refs.bellPivot; monumentGroup = refs.monumentGroup;
  ringGarage = refs.ringGarage; ringArmory = refs.ringArmory; ringHQ = refs.ringHQ; ringLab = refs.ringLab;
  npcGus = refs.npcGus; npcRex = refs.npcRex; npcFlora = refs.npcFlora; npcBarnaby = refs.npcBarnaby; npcSprout = refs.npcSprout;
  meteorMesh = refs.meteor; meteorLight = refs.meteorLight;
  lanternLights = refs.lanternLights || []; lanternCones = refs.lanternCones || []; lampGlowMat = refs.lampGlow; windmillBlades = refs.windmillBlades;
  applySkyLights();
  clickTargets = [
    { id: 'garage',  pos: new THREE.Vector3(59.4, 1.8, 48.6), rad: 3.1, ix: 61.1, iz: 48.6, range: 3.1, run: () => { if (me.mounted) toggleMount('garage'); else openStation('garage'); } },
    { id: 'armory',  pos: new THREE.Vector3(58.8, 1.8, 44.3), rad: 2.9, ix: 60.8, iz: 44.5, range: 3.1, run: () => { if (me.mounted) toggleMount('armory'); else openStation('armory'); } },
    { id: 'hq',      pos: new THREE.Vector3(68.8, 1.8, 48.6), rad: 2.9, ix: 66.8, iz: 48.6, range: 3.1, run: () => { if (me.mounted) toggleMount('hq'); else openStation('hq'); } },
    { id: 'lab',     pos: new THREE.Vector3(69.6, 1.8, 44.5), rad: 2.9, ix: 67.2, iz: 44.6, range: 3.1, run: () => { if (me.mounted) toggleMount('lab'); else openStation('lab'); } },
    { id: 'barnaby', pos: new THREE.Vector3(61.8, 1.2, 46.5), rad: 1.5, ix: 62.2, iz: 46.8, range: 2.8, run: () => { if (me.mounted && localBag > 0) send({ t: 'sell' }); else openStation('barnaby'); } },
    { id: 'bench',   pos: new THREE.Vector3(69.1, 0.6, 51.8), rad: 1.2, ix: 69.1, iz: 51.8, range: 2.2, run: () => { if (me.mounted) toggleMount(); toggleBenchSit(); } },
    { id: 'bell',    pos: new THREE.Vector3(66.6, 1.5, 51.8), rad: 1.2, ix: 66.6, iz: 51.8, range: 2.3, run: () => send({ t: 'bell' }) },
    { id: 'plaque',  pos: new THREE.Vector3(64.75, 0.9, 52.3), rad: 1.1, ix: 64.75, iz: 52.3, range: 2.3, run: () => openStation('lore') }
  ];
}
function updateMonumentVisibility() { if (monumentGroup) monumentGroup.visible = !!won; }

function pickClickableLandmark(rc) {
  let best = null, bestD = Infinity;
  const check = t => {
    const pt = new THREE.Vector3();
    if (rc.ray.intersectSphere(new THREE.Sphere(t.pos, t.rad), pt)) {
      const d = rc.ray.origin.distanceToSquared(pt);
      if (d < bestD) { bestD = d; best = t; }
    }
  };
  for (const t of clickTargets) check(t);
  if (me && !me.mounted && !me.riding) check({ id: 'mower', pos: new THREE.Vector3(me.mx / C, 0.8, me.my / C), rad: 1.6, ix: me.mx / C, iz: me.my / C, range: 3.1, run: () => toggleMount() });
  return best;
}

// ---- grass field & zone grid ----
function initZoneGrid() {
  cutAt = new Float64Array(W * H); zoneIdx = new Int8Array(W * H); shownG = new Float32Array(W * H).fill(-1);
  dirtyFlags = new Uint8Array(W * H); dirtyQueue = []; regrowing.clear();
  for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
    zoneIdx[cy * W + cx] = ringOf(Math.max(Math.abs(cx + 0.5 - W / 2) / (W / 2), Math.abs(cy + 0.5 - H / 2) / (H / 2)));
  }
  buildGround(); buildGrassField();
}
function buildGround() {
  if (groundMesh) { scene.remove(groundMesh); groundMesh.geometry.dispose(); groundMesh.material.dispose(); }
  if (groundTex) groundTex.dispose();
  const tw = W * 4, th = H * 4, rgba = new Uint8Array(tw * th * 4);
  const baseA = [[118, 184, 82], [234, 210, 122], [142, 218, 232], [116, 52, 42], [176, 130, 235]];
  const baseB = [[102, 166, 68], [218, 192, 104], [126, 202, 216], [96, 40, 32], [158, 112, 218]];
  for (let py = 0; py < th; py++) for (let px = 0; px < tw; px++) {
    const cx = px >> 2, cy = py >> 2, z = zoneIdx[cy * W + cx];
    const grain = ((hash(py * 997 + px * 31) & 15) - 7) * 1.1;
    let rgb = z < 0 ? [156, 162, 170] : ((cx >> 1) & 1 ? baseB[z] : baseA[z]);
    if (z === 4) { tmpColor.setHSL(((cx * 4 + cy * 4) % 360) / 360, 0.54, (cx >> 1) & 1 ? 0.63 : 0.71); rgb = [tmpColor.r * 255 | 0, tmpColor.g * 255 | 0, tmpColor.b * 255 | 0]; }
    const o = (py * tw + px) * 4;
    rgba[o] = clamp(rgb[0] + grain, 0, 255);
    rgba[o + 1] = clamp(rgb[1] + grain, 0, 255);
    rgba[o + 2] = clamp(rgb[2] + grain, 0, 255);
    rgba[o + 3] = 255;
  }
  groundTex = new THREE.DataTexture(rgba, tw, th, THREE.RGBAFormat);
  groundTex.flipY = true; groundTex.colorSpace = THREE.SRGBColorSpace; groundTex.magFilter = THREE.LinearFilter; groundTex.minFilter = THREE.LinearMipmapLinearFilter; groundTex.generateMipmaps = true; groundTex.needsUpdate = true;
  groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({
      map: groundTex,
      normalMap: PBR.terrain.normal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: PBR.terrain.rough,
      roughness: 0.94,
      metalness: 0.02
    })
  );
  groundMesh.rotation.x = -Math.PI / 2; groundMesh.position.set(W / 2, 0, H / 2); groundMesh.receiveShadow = true; scene.add(groundMesh);
}
function createGrassTuftGeometry() {
  const pos = [], col = [];
  const addBlade = (ox, oz, yaw, h, w, lean) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const push = (lx, ly, lz, sh) => { pos.push(lx * c - lz * s + ox, ly, lx * s + lz * c + oz); col.push(sh, sh, sh); };
    const hw = w * 0.5, mw = w * 0.32, mh = h * 0.55;
    // Root-to-tip ambient occlusion + sunlit tip sheen
    push(-hw, 0, 0, 0.46); push(hw, 0, 0, 0.46); push(mw, mh, lean * 0.45, 0.86);
    push(-hw, 0, 0, 0.46); push(mw, mh, lean * 0.45, 0.86); push(-mw, mh, lean * 0.45, 0.86);
    push(-mw, mh, lean * 0.45, 0.86); push(mw, mh, lean * 0.45, 0.86); push(0, h, lean, 1.12);
  };
  addBlade(-0.22, -0.14, 0.25, 0.82, 0.22, 0.16); addBlade(0.22, -0.12, -1.1, 0.76, 0.22, 0.15);
  addBlade(-0.12, 0.22, 2.05, 0.78, 0.22, 0.17); addBlade(0.18, 0.18, -2.55, 0.70, 0.21, 0.14);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function buildGrassField() {
  if (grassMesh) { scene.remove(grassMesh); grassMesh.dispose(); grassMesh.geometry.dispose(); grassMesh.material.dispose(); }
  grassMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  grassMat.onBeforeCompile = shader => {
    shader.uniforms.uTime = uTimeUniform;
    shader.uniforms.uPlayerPos = uPlayerPos;
    shader.vertexShader = 'uniform float uTime;\nuniform vec3 uPlayerPos;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float wx = instanceMatrix[3][0]; float wz = instanceMatrix[3][2];
        float sLen = length(vec2(instanceMatrix[0][0], instanceMatrix[0][2]));
        if (sLen > 0.001) {
          float sway = sin(uTime * 2.4 + wx * 0.65 + wz * 0.5) * 0.11 * position.y;
          vec2 diff = vec2(wx, wz) - uPlayerPos.xz;
          float dist = length(diff);
          float push = smoothstep(2.4, 0.35, dist) * 0.54 * position.y;
          vec2 pushDir = dist > 0.001 ? (diff / dist) : vec2(1.0, 0.0);
          vec2 worldDisp = vec2(sway + pushDir.x * push, sway * 0.5 + pushDir.y * push);
          vec2 axX = vec2(instanceMatrix[0][0], instanceMatrix[0][2]) / sLen;
          vec2 axZ = vec2(instanceMatrix[2][0], instanceMatrix[2][2]) / sLen;
          transformed.x += dot(worldDisp, axX);
          transformed.z += dot(worldDisp, axZ);
          transformed.y -= push * 0.28;
        }
      #endif`);
  };
  grassMat.customProgramCacheKey = () => 'grass-wind-bend-v2';
  grassMesh = new THREE.InstancedMesh(createGrassTuftGeometry(), grassMat, W * H);
  grassMesh.frustumCulled = false; grassMesh.receiveShadow = true; scene.add(grassMesh); refreshAllGrass();
}
function markGrassDirty(i) { if (!dirtyFlags[i]) { dirtyFlags[i] = 1; dirtyQueue.push(i); } }
function updateGrassTile(i, g, U, colOnly = false) {
  const z = zoneIdx[i];
  if (z < 0) { if (!colOnly) { tmpDummy.position.set(0, -5, 0); tmpDummy.scale.set(0, 0, 0); tmpDummy.updateMatrix(); grassMesh.setMatrixAt(i, tmpDummy.matrix); } return; }
  const cx = i % W, cy = (i / W) | 0;
  if (!colOnly) {
    const hs = hash(i), jx = (((hs & 15) / 15) - 0.5) * 0.24, jz = ((((hs >> 4) & 15) / 15) - 0.5) * 0.24, yaw = ((hs >> 8) & 255) / 255 * Math.PI * 2, jh = ((hs >> 16) & 15) / 15 * 0.26, eg = z > U ? 1 : g;
    tmpDummy.position.set(cx + 0.5 + jx, 0, cy + 0.5 + jz); tmpDummy.rotation.set(0, yaw, 0); tmpDummy.scale.set(0.72 + 0.42 * eg, 0.08 + eg * (0.86 + jh), 0.72 + 0.42 * eg); tmpDummy.updateMatrix(); grassMesh.setMatrixAt(i, tmpDummy.matrix);
  }
  if (z > U) tmpColor.copy(ZONE_GRASS[z].lock);
  else if (z === 4) tmpColor.setHSL(((cx * 4 + cy * 4 + T * 30) % 360) / 360, g >= 0.99 ? 0.72 : 0.55, g >= 0.99 ? 0.50 : 0.72 - g * 0.16);
  else tmpColor.copy(ZONE_GRASS[z].fresh).lerp(ZONE_GRASS[z].tall, g);
  grassMesh.setColorAt(i, tmpColor);
}
function refreshAllGrass() {
  if (!grassMesh || !cutAt) return;
  const now = serverNow(), U = unlocked(), F = fert(); regrowing.clear();
  for (let i = 0; i < W * H; i++) {
    const z = zoneIdx[i], g = z < 0 ? 0 : (z > U ? 1 : Math.min(1, (now - cutAt[i]) / regrowMs(z, F)));
    shownG[i] = g; dirtyFlags[i] = 0; updateGrassTile(i, g, U, false);
    if (z >= 0 && z <= U && g < 1) regrowing.add(i);
  }
  dirtyQueue.length = 0; grassMesh.instanceMatrix.needsUpdate = true; if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
}
function tickGrass() {
  if (!grassMesh || !cutAt) return;
  const now = serverNow(), U = unlocked(), F = fert(); let md = false, cd = false;
  if (dirtyQueue.length) {
    for (let k = 0; k < dirtyQueue.length; k++) {
      const i = dirtyQueue[k]; dirtyFlags[i] = 0;
      const z = zoneIdx[i], g = z < 0 ? 0 : (z > U ? 1 : Math.min(1, (now - cutAt[i]) / regrowMs(z, F)));
      shownG[i] = g; updateGrassTile(i, g, U, false); md = true; cd = true;
      if (z >= 0 && z <= U && g < 1) regrowing.add(i);
    }
    dirtyQueue.length = 0;
  }
  if (regrowing.size) {
    for (const i of regrowing) {
      const z = zoneIdx[i]; if (z < 0 || z > U) { regrowing.delete(i); continue; }
      const g = Math.min(1, (now - cutAt[i]) / regrowMs(z, F));
      if (Math.abs(g - shownG[i]) > 0.015 || g >= 1) { shownG[i] = g; updateGrassTile(i, g, U, false); md = true; cd = true; if (g >= 1) regrowing.delete(i); }
    }
  }
  if (U >= 4 && T - lastRainbowT > 0.14) { lastRainbowT = T; for (let i = 0; i < W * H; i++) if (zoneIdx[i] === 4) { updateGrassTile(i, shownG[i], U, true); cd = true; } }
  if (md) grassMesh.instanceMatrix.needsUpdate = true;
  if (cd && grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
}
function rebuildFence(U) {
  while (fenceGroup.children.length) { const ch = fenceGroup.children[0]; fenceGroup.remove(ch); if (ch.geometry) ch.geometry.dispose(); if (ch.material) { if (ch.material.map) ch.material.map.dispose(); ch.material.dispose(); } }
  const cx = W / 2, cz = H / 2;
  if (U < cfg.rings.length) {
    const hw = cfg.rings[U] * W / 2, hh = cfg.rings[U] * H / 2;
    const dimMat = new THREE.MeshBasicMaterial({ color: 0x060b14, transparent: true, opacity: 0.42, depthWrite: false });
    const addStrip = (x, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dimMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); fenceGroup.add(m); };
    addStrip(cx, (cz - hh) / 2, W, cz - hh); addStrip(cx, cz + hh + (H - (cz + hh)) / 2, W, H - (cz + hh));
    addStrip((cx - hw) / 2, cz, cx - hw, hh * 2); addStrip(cx + hw + (W - (cx + hw)) / 2, cz, W - (cx + hw), hh * 2);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x6e4726, roughness: 0.85 }), railMat = new THREE.MeshStandardMaterial({ color: 0x9c6a3b, roughness: 0.8 });
    const posts = [], step = 2.6;
    for (let x = cx - hw; x <= cx + hw + 0.01; x += step) posts.push([Math.min(x, cx + hw), cz - hh], [Math.min(x, cx + hw), cz + hh]);
    for (let z = cz - hh + step; z < cz + hh - 0.1; z += step) posts.push([cx - hw, z], [cx + hw, z]);
    const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 1.35, 0.28), postMat, posts.length); postInst.castShadow = true;
    posts.forEach(([px, pz], i) => { tmpDummy.position.set(px, 0.67, pz); tmpDummy.rotation.set(0, 0, 0); tmpDummy.scale.set(1, 1, 1); tmpDummy.updateMatrix(); postInst.setMatrixAt(i, tmpDummy.matrix); });
    postInst.instanceMatrix.needsUpdate = true; fenceGroup.add(postInst);
    const addRail = (x, y, z, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), railMat); m.position.set(x, y, z); m.castShadow = true; fenceGroup.add(m); };
    for (const ry of [0.55, 1.05]) { addRail(cx, ry, cz - hh, hw * 2, 0.14); addRail(cx, ry, cz + hh, hw * 2, 0.14); addRail(cx - hw, ry, cz, 0.14, hh * 2); addRail(cx + hw, ry, cz, 0.14, hh * 2); }
    const nextName = cfg.zones[U + 1] ? cfg.zones[U + 1].name : 'Next Zone';
    for (const [sx, sz] of [[cx, cz - hh - 0.8], [cx, cz + hh + 0.8], [cx - hw - 0.8, cz], [cx + hw + 0.8, cz]]) {
      const sp = makeLabelSprite(`🔒 ${nextName} — Co-op HQ`, 'rgba(18,22,12,0.88)', '#ffd60a', 24, 16, 0.82); sp.position.set(sx, 2.35, sz); fenceGroup.add(sp);
    }
  }
}
function rebuildWorldIfNeeded(force) { const U = unlocked(), F = fert(); if (force || U !== lastU) rebuildFence(U); lastU = U; lastF = F; }

// ---- player actors ----
function clearOtherPlayers() { for (const o of others.values()) { if (o.mower) disposeObj3D(o.mower.group); if (o.char) disposeObj3D(o.char.group); } }
function ensureMyActors() {
  const ht = (you && you.hat) || 'cap';
  const gun = (you && you.gun) || 'pistol';
  if (myMower && myChar) {
    updateVehicleIdentity(myMower, myColor, myName); updateCharIdentity(myChar, myColor, myName);
    setCharGun(myChar, gun); setCharHat(myChar, ht); setCharHat(myMower.driverGroup, ht);
    if (fpHands) { fpHands.sleeveMat.color.set(myColor); setFPGun(fpHands, gun); }
    if (cockpit) { cockpit.bodyMat.color.set(myColor); setCockpitGun(cockpit, gun); }
    return;
  }
  myMower = createVehicle3D(myColor, myName, true); setCharHat(myMower.driverGroup, ht); scene.add(myMower.group);
  parkedTag = makeLabelSprite('🚗 Your Car', 'rgba(20,30,14,0.85)', '#ffd60a', 22, 14, 0.48);
  parkedTag.position.set(0, 2.55, 0); parkedTag.visible = false; myMower.group.add(parkedTag);
  myChar = createCharacter3D(myColor, myName, { hasTag: true, hat: ht, backpack: true, gun, tagFg: '#ffffff' });
  myChar.group.visible = false; scene.add(myChar.group);
  fpHands = createFirstPersonHands3D(myColor); setFPGun(fpHands, gun); fpHands.root.visible = false; camera.add(fpHands.root);
  cockpit = createCockpit3D(myColor); setCockpitGun(cockpit, gun); cockpit.group.visible = false; scene.add(cockpit.group);
  const aGeo = new THREE.ConeGeometry(0.42, 0.95, 8); aGeo.rotateZ(-Math.PI / 2);
  bagArrow = new THREE.Mesh(aGeo, new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xff9f1c, emissiveIntensity: 0.55 })); bagArrow.visible = false; scene.add(bagArrow);
}

// ---- 3D bullets (sleek velocity-aligned tracer bolts — clean tone-mapped colors, zero blinding bloom!) ----
const MAX_BULLETS = 220;
const bulletGeo = new THREE.CapsuleGeometry(0.036, 0.36, 4, 8);
bulletGeo.rotateX(Math.PI / 2); // align capsule length along local +Z for lookAt()!
const bulletMesh = new THREE.InstancedMesh(bulletGeo, new THREE.MeshBasicMaterial(), MAX_BULLETS);
bulletMesh.frustumCulled = false; scene.add(bulletMesh);
const bullets = Array.from({ length: MAX_BULLETS }, () => ({ active: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, gunIdx: 0 }));
let bCursor = 0;

// Per-weapon projectile silhouette: [widthScale, lengthScale, brightness] (keeps physical rounds crisp & non-blooming!)
const BULLET_SHAPE = [
  [0.85, 1.05, 0.88], // 0: Pistol (sleek warm brass tracer dart)
  [0.72, 0.56, 0.90], // 1: Shotgun (compact copper buckshot pellets)
  [0.82, 1.65, 1.02], // 2: Pulse Rifle (razor-slim cyan laser bolt)
  [2.50, 0.82, 1.08], // 3: Plasma Cannon (vibrant green plasma slug)
  [1.65, 0.72, 1.00], // 4: Flamethrower (fiery amber flame dart)
  [0.98, 1.42, 1.02], // 5: Cryo Freeze Ray (crisp ice shard)
  [0.88, 2.55, 1.10], // 6: Hyper Railgun (long supersonic violet spike)
  [1.70, 1.45, 0.92], // 7: Swarm Rocket (solid crimson missile)
];

function spawnBulletFX(gunIdx, ox, oy, oz, vx, vy, vz) {
  const b = bullets[bCursor]; bCursor = (bCursor + 1) % MAX_BULLETS;
  b.active = true; b.gunIdx = gunIdx; b.x = ox; b.y = oy; b.z = oz; b.vx = vx; b.vy = vy; b.vz = vz; b.life = 1.4;
}
function tickBullets(dt) {
  let dirty = false;
  for (let i = 0; i < MAX_BULLETS; i++) {
    const b = bullets[i]; if (!b.active) continue;
    dirty = true; b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.life <= 0 || b.y < -0.5) { b.active = false; tmpDummy.position.set(0, -10, 0); tmpDummy.scale.set(0, 0, 0); tmpDummy.updateMatrix(); bulletMesh.setMatrixAt(i, tmpDummy.matrix); continue; }
    const [sw, sl, br] = BULLET_SHAPE[b.gunIdx] || [1.15, 1.20, 1.02];
    const nearEye = camMode === 0 && camera.position.distanceToSquared(tmpVec.set(b.x, b.y, b.z)) < 0.72;
    tmpDummy.position.set(b.x, b.y, b.z);
    tmpDummy.lookAt(b.x + b.vx, b.y + b.vy, b.z + b.vz);
    if (nearEye) tmpDummy.scale.set(0, 0, 0);
    else tmpDummy.scale.set(sw, sw, sl);
    tmpDummy.updateMatrix();
    bulletMesh.setMatrixAt(i, tmpDummy.matrix);
    bulletMesh.setColorAt(i, tmpColor.setHex(BULLET_COLS[b.gunIdx] || 0xe8b948).multiplyScalar(br));
  }
  if (dirty) { bulletMesh.instanceMatrix.needsUpdate = true; if (bulletMesh.instanceColor) bulletMesh.instanceColor.needsUpdate = true; }
}

const shockRingGeo = new THREE.RingGeometry(0.75, 1.0, 28);
const shockwaves = Array.from({ length: 12 }, () => {
  const m = new THREE.Mesh(shockRingGeo, new THREE.MeshBasicMaterial({ color: 0x52ff7a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
  return { m, life: 0, maxLife: 0.45, maxRad: 3.5 };
});
let swCursor = 0;
function spawnShockwave(wx, wy, wz, hex, maxRad = 3.5) {
  const sw = shockwaves[swCursor]; swCursor = (swCursor + 1) % shockwaves.length;
  sw.m.position.set(wx, wy, wz);
  sw.m.material.color.setHex(hex).multiplyScalar(1.65);
  sw.m.scale.setScalar(0.3); sw.m.visible = true;
  sw.maxLife = 0.46; sw.life = sw.maxLife; sw.maxRad = maxRad;
}
function tickShockwaves(dt) {
  for (const sw of shockwaves) {
    if (sw.life <= 0) continue;
    sw.life -= dt;
    if (sw.life <= 0) { sw.m.visible = false; continue; }
    const t = 1 - sw.life / sw.maxLife;
    sw.m.scale.setScalar(0.3 + sw.maxRad * Math.pow(t, 0.7));
    sw.m.material.opacity = (1 - t) * 0.85;
  }
  for (let i = orbitalBeams.length - 1; i >= 0; i--) {
    const ob = orbitalBeams[i];
    ob.life -= dt;
    if (ob.life <= 0) { disposeObj3D(ob.g); orbitalBeams.splice(i, 1); continue; }
    const f = ob.life / ob.maxLife;
    ob.g.scale.set(0.35 + f * 0.95, 1, 0.35 + f * 0.95);
    ob.outer.material.opacity = f * 0.72;
    ob.inner.material.opacity = f * 0.92;
  }
}

const MAX_PARTS = 420;
const partMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.06, 0.32), new THREE.MeshBasicMaterial(), MAX_PARTS);
partMesh.frustumCulled = false; scene.add(partMesh);
const parts = Array.from({ length: MAX_PARTS }, () => ({ active: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, life: 0, maxLife: 1, s: 1, col: 0, hex: null }));
let partCursor = 0;

function hideAllPools() {
  for (let i = 0; i < MAX_PARTS; i++) { tmpDummy.position.set(0, -10, 0); tmpDummy.scale.set(0, 0, 0); tmpDummy.updateMatrix(); partMesh.setMatrixAt(i, tmpDummy.matrix); partMesh.setColorAt(i, GOLD_COL); }
  for (let i = 0; i < MAX_BULLETS; i++) { bulletMesh.setMatrixAt(i, tmpDummy.matrix); bulletMesh.setColorAt(i, GOLD_COL); }
  partMesh.instanceMatrix.needsUpdate = true; bulletMesh.instanceMatrix.needsUpdate = true;
}
function spawnClipping(wx, wz, z) {
  const p = parts[partCursor]; partCursor = (partCursor + 1) % MAX_PARTS;
  p.active = true; p.hex = null; p.col = z; p.x = wx; p.y = 0.25; p.z = wz; p.vx = (Math.random() - 0.5) * 6; p.vy = 2.8 + Math.random() * 2.8; p.vz = (Math.random() - 0.5) * 6;
  p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.maxLife = 0.5 + Math.random() * 0.35; p.life = p.maxLife; p.s = 0.9 + Math.random() * 0.5;
}
function spawnSparkBurst(wx, wy, wz, count) { spawnExplosion(wx, wy, wz, count, 0xffd60a); }
function spawnExplosion(wx, wy, wz, count, hex) {
  for (let k = 0; k < count; k++) {
    const p = parts[partCursor]; partCursor = (partCursor + 1) % MAX_PARTS;
    p.active = true; p.hex = hex; p.x = wx; p.y = wy; p.z = wz;
    const ang = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 5.2;
    p.vx = Math.cos(ang) * sp; p.vy = 2.0 + Math.random() * 4.5; p.vz = Math.sin(ang) * sp;
    p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.maxLife = 0.45 + Math.random() * 0.35; p.life = p.maxLife; p.s = 1.35;
  }
}
function spawnCoinBurst(wx, wz, count) {
  for (let k = 0; k < count; k++) {
    const p = parts[partCursor]; partCursor = (partCursor + 1) % MAX_PARTS;
    p.active = true; p.hex = 0xffd60a; p.x = wx; p.y = 1.0; p.z = wz;
    p.vx = (63.4 - wx) * 1.4 + (Math.random() - 0.5) * 4; p.vy = 4.5 + Math.random() * 3.5; p.vz = (45.8 - wz) * 1.4 + (Math.random() - 0.5) * 4;
    p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.maxLife = 0.65 + Math.random() * 0.25; p.life = p.maxLife; p.s = 1.45;
  }
}
function tickParticles(dt) {
  let dirty = false;
  for (let i = 0; i < MAX_PARTS; i++) {
    const p = parts[i]; if (!p.active) continue;
    dirty = true; p.life -= dt;
    if (p.life <= 0) { p.active = false; tmpDummy.position.set(0, -10, 0); tmpDummy.scale.set(0, 0, 0); tmpDummy.updateMatrix(); partMesh.setMatrixAt(i, tmpDummy.matrix); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 10.5 * dt;
    if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
    p.rx += dt * 7; p.ry += dt * 9;
    const sc = p.s * Math.min(1, p.life / (p.maxLife * 0.35));
    tmpDummy.position.set(p.x, p.y, p.z); tmpDummy.rotation.set(p.rx, p.ry, 0); tmpDummy.scale.set(sc, sc, sc); tmpDummy.updateMatrix(); partMesh.setMatrixAt(i, tmpDummy.matrix);
    if (p.hex != null) partMesh.setColorAt(i, tmpColor.setHex(p.hex));
    else if (p.col === 4) { tmpColor.setHSL(((p.x * 12 + T * 120) % 360) / 360, 0.85, 0.6); partMesh.setColorAt(i, tmpColor); }
    else partMesh.setColorAt(i, PART_COLORS[p.col] || PART_COLORS[0]);
  }
  if (dirty) { partMesh.instanceMatrix.needsUpdate = true; if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true; }
}

// ================= Story Cutscene Director =================
function playCutscene(shots, onDone) {
  closeStation(); if (pauseOpen) closePause(false); releasePointerLock();
  $('prompt').classList.add('hidden'); $('hud').classList.add('hidden'); $('cinema').classList.remove('hidden');
  mouseFire = false; ads = false; walkTarget = null; keys = {}; cine = { shots, idx: 0, t: 0, shown: 0, onDone }; showShot(0);
}
function showShot(i) {
  if (!cine || i >= cine.shots.length) { endCutscene(); return; }
  const s = cine.shots[i]; cine.idx = i; cine.t = 0; cine.shown = 0;
  $('cineChapter').textContent = s.chapter || ''; $('cineSpeaker').textContent = s.speaker || ''; $('cineText').textContent = '';
  $('cineNext').textContent = i === cine.shots.length - 1 ? 'Play ▶ [Space]' : 'Next ▶ [Space]';
}
function advanceCutscene() { if (!cine) return; const s = cine.shots[cine.idx]; if (cine.shown < s.text.length) { cine.shown = s.text.length; $('cineText').textContent = s.text; return; } showShot(cine.idx + 1); }
function endCutscene() { if (!cine) return; const cb = cine.onDone; cine = null; $('cinema').classList.add('hidden'); if (joined) $('hud').classList.remove('hidden'); updateLockHint(); if (cb) cb(); }
function tickCutscene(dt) {
  if (!cine) return;
  const s = cine.shots[cine.idx]; cine.t += dt;
  const e = easeInOut(clamp(cine.t / s.dur, 0, 1));
  camera.position.set(lerp(s.from[0], s.to[0], e), lerp(s.from[1], s.to[1], e), lerp(s.from[2], s.to[2], e));
  camTarget.set(lerp(s.lookFrom[0], s.lookTo[0], e), lerp(s.lookFrom[1], s.lookTo[1], e), lerp(s.lookFrom[2], s.lookTo[2], e));
  camera.lookAt(camTarget); sun.position.set(camTarget.x + sunOff[0], sunOff[1], camTarget.z + sunOff[2]); sun.target.position.copy(camTarget); sun.target.updateMatrixWorld();
  if (cine.shown < s.text.length) { cineKeyT += dt; if (cineKeyT >= 0.028) { cineKeyT = 0; cine.shown = Math.min(s.text.length, cine.shown + 1); $('cineText').textContent = s.text.slice(0, cine.shown); if (cine.shown % 3 === 0) sfx('type'); } }
  if (cine.t >= s.dur + 0.9) showShot(cine.idx + 1);
}
function startIntroCutscene() {
  const mx = me ? me.x / C : 64, mz = me ? me.y / C : 56.5;
  playCutscene([
    { chapter: 'PROLOGUE · THE GREAT OVERGROWTH', speaker: 'NARRATOR', text: 'When Meteor-Gro erupted in the valley, cosmic turf swallowed the land—drawing Bandit Thieves AND Meteor Aliens!', from: [64, 34, 88], to: [64, 18, 66], lookFrom: [64, 1, 48], lookTo: [64, 1.5, 48], dur: 4.4 },
    { chapter: 'PROLOGUE · DEFEND THE HOMESTEAD', speaker: '🎖️ SGT. REX', text: 'Grab your free Ranch Blaster! Visit my Armory in the NW Plaza to unlock Shotguns, Pulse Rifles & Plasma Cannons!', from: [62, 4.5, 50], to: [64, 3.8, 49], lookFrom: [58.3, 1.6, 44.2], lookTo: [59.8, 1.6, 44.5], dur: 4.6 },
    { chapter: 'PROLOGUE · EVOLVE YOUR OWN RIG', speaker: '🔧 OLD GUS', text: 'Every player owns their own evolving 3D car & wallet! Bolt on Spiked Rams, Nitro & Roof Auto-Turrets at my Garage—or ride a friend\'s Gunner Seat [G]!', from: [58, 4.4, 54.5], to: [70, 4.4, 54.5], lookFrom: [60, 1.6, 47], lookTo: [68, 1.6, 47], dur: 4.8 },
    { chapter: 'CHAPTER 1 · ROLL OUT, CREW!', speaker: '🌻 MAYOR FLORA', text: 'Use Left-Click or Space to shoot raiders, [Shift] for Nitro, and [F] to hop off on foot. Save the valley!', from: [mx + 6.5, 3.8, mz + 7.5], to: [mx + 1.5, 4.5, mz + 6.5], lookFrom: [mx, 1.0, mz], lookTo: [mx, 0.9, mz], dur: 4.2 }
  ]);
}
function playUnlockCutscene(id) {
  const ch = STORY_CHAPTERS.find(c => c.id === id); if (!ch) return;
  const U = unlocked(), zEdge = U < cfg.rings.length ? 48 + cfg.rings[U] * 48 : 88;
  playCutscene([{ chapter: ch.title.toUpperCase(), speaker: id.startsWith('f') ? '🔧 OLD GUS' : '🌻 MAYOR FLORA', text: ch.text, from: [64, 14, zEdge + 12], to: [64, 10, zEdge - 6], lookFrom: [64, 0.5, 48], lookTo: [64, 0.5, 48], dur: 4.2 }]);
}
function playVictoryCutscene() {
  playCutscene([
    { chapter: 'FINALE · THE WORLD MOWER', speaker: 'NARRATOR', text: 'The crew defeated the invasion and tamed every blade of cosmic turf!', from: [56, 6.5, 56], to: [72, 6.5, 56], lookFrom: [64, 1.5, 48.6], lookTo: [64, 1.5, 48.6], dur: 4.5 },
    { chapter: 'FINALE · HALL OF HEROES', speaker: '🌻 MAYOR FLORA', text: 'The Golden World Mower Monument stands in Homestead Plaza forever!', from: [64, 16, 64], to: [64, 4.2, 54], lookFrom: [64, 1.4, 48.6], lookTo: [64, 1.6, 48.6], dur: 4.5 }
  ]);
}

initZoneGrid(); buildScenery(); buildHomestead(); rebuildFence(0); hideAllPools(); setSkyMode(skyPref === 'auto' ? 'day' : skyPref);

function resize() {
  dpr = Math.min(dprCap, devicePixelRatio || 1); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
  if (composer) { composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight); }
  fxCv.width = Math.round(innerWidth * dpr); fxCv.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize); applyGraphicsQuality(gfxQual);

// ================= proximity & FPS look-at interaction =================
function getNearestInteraction() {
  if (!me || cine || activeStation || pauseOpen) return null;
  if (me.riding) return { key: 'G', txt: 'Exit Co-op Gunner Seat', run: () => tryGunnerSeat() };
  const px = me.x / C, pz = me.y / C;
  const cands = [];
  const check = (key, txt, ix, iz, range, run, id = null) => { const d = Math.hypot(px - ix, pz - iz); if (d <= range) cands.push({ key, txt, d, run, id }); };
  check(me.mounted ? 'F' : 'E', me.mounted ? "Park & Hop Off · Gus's Car Shop" : "Old Gus — Car Upgrades", 61.1, 48.6, 3.4, () => { if (me.mounted) toggleMount('garage'); else openStation('garage'); }, 'garage');
  check(me.mounted ? 'F' : 'E', me.mounted ? "Park & Hop Off · Sgt. Rex's Armory" : "Sgt. Rex — Buy & Upgrade Guns", 60.8, 44.5, 3.4, () => { if (me.mounted) toggleMount('armory'); else openStation('armory'); }, 'armory');
  check(me.mounted ? 'F' : 'E', me.mounted ? "Hop Off · Co-op HQ" : "Mayor Flora — Co-op HQ", 66.8, 48.6, 3.4, () => { if (me.mounted) toggleMount('hq'); else openStation('hq'); }, 'hq');
  check(me.mounted ? 'F' : 'E', me.mounted ? "Hop Off · Dr. Sprout's Tech Lab" : "Dr. Sprout — Skills, Drones & Lab", 67.2, 44.6, 3.4, () => { if (me.mounted) toggleMount('lab'); else openStation('lab'); }, 'lab');
  if (!me.mounted) {
    check('E', localBag > 0 ? `Barnaby & Sell (${localBag} clips)` : 'Barnaby — Sell Silo', 62.2, 46.8, 3.1, () => openStation('barnaby'), 'barnaby');
    check('E', me.sitting ? 'Stand Up' : 'Sit & Rest on Bench', 69.1, 51.8, 2.5, () => toggleBenchSit(), 'bench');
    check('F', 'Climb Into Your Car', me.mx / C, me.my / C, 3.8, () => toggleMount(), 'mower');
    for (const [id, o] of others) check('G', `Ride Gunner Seat (${o.name})`, o.mx / C, o.my / C, 4.0, () => tryGunnerSeat());
  }
  check('E', 'Ring Town Bell', 66.6, 51.8, 2.5, () => send({ t: 'bell' }), 'bell');
  check('E', 'Read Story Plaque', 64.75, 52.3, 2.6, () => openStation('lore'), 'plaque');
  // In First-Person, prioritize whichever interactable the player is directly looking at!
  if (camMode === 0 && cands.length > 1) {
    ndc.x = 0; ndc.y = 0; raycaster.setFromCamera(ndc, camera);
    const lookHit = pickClickableLandmark(raycaster);
    if (lookHit) {
      const m = cands.find(c => c.id === lookHit.id);
      if (m) return m;
    }
  }
  cands.sort((a, b) => a.d - b.d); return cands[0] || null;
}

// ================= gameplay update =================
function update(dt) {
  const st = you.stats, U = unlocked(), F = fert(), now = serverNow(), ts = performance.now();

  if (hitmarker.t > 0) hitmarker.t = Math.max(0, hitmarker.t - dt);

  // Reload timer progression
  if (reloadState) {
    const pct = clamp((ts - reloadState.start) / reloadState.dur, 0, 1);
    if ($('reloadBar')) $('reloadBar').style.width = (pct * 100) + '%';
    if (pct >= 1) {
      magAmmo[reloadState.gun] = getWeaponMag(reloadState.gun);
      reloadState = null;
      sfx('reloadEnd');
      renderAmmo();
    }
  } else if (autoReloadTimer > 0) {
    autoReloadTimer -= dt;
    if (autoReloadTimer <= 0 && getAmmo(you.gun) <= 0) startReload();
  }

  if (activeStation) {
    let cx, cy, cz, lx, ly, lz;
    if (activeStation === 'garage') { cx = 64.9; cy = 3.0; cz = 52.8; lx = 61.3; ly = 1.45; lz = 48.2; }
    else if (activeStation === 'armory') { cx = 64.6; cy = 3.0; cz = 48.8; lx = 61.1; ly = 1.45; lz = 44.3; }
    else if (activeStation === 'hq') { cx = 63.0; cy = 3.0; cz = 52.8; lx = 67.2; ly = 1.45; lz = 48.2; }
    else if (activeStation === 'lab') { cx = 63.6; cy = 3.0; cz = 48.6; lx = 68.2; ly = 1.45; lz = 44.5; }
    else if (activeStation === 'barnaby') { cx = 65.2; cy = 2.8; cz = 50.4; lx = 62.6; ly = 1.3; lz = 46.2; }
    else { cx = 65.8; cy = 2.4; cz = 55.2; lx = 64.8; ly = 1.0; lz = 52.2; }
    const cf = Math.min(1, dt * 5.5);
    camera.position.lerp(tmpVec.set(cx, cy, cz), cf);
    camTarget.lerp(tmpFwd.set(lx, ly, lz), cf);
    camera.lookAt(camTarget);
    if (Math.abs(camera.fov - 48) > 0.1) { camera.fov = lerp(camera.fov, 48, cf); camera.updateProjectionMatrix(); }
    sun.position.set(lx + sunOff[0], sunOff[1], lz + sunOff[2]); sun.target.position.set(lx, 0, lz); sun.target.updateMatrixWorld();
    setAudioMood({ combat: 0, shop: true, cutscene: false });
    updateEngineAudio(0, false, false, 0);
    carHeadlight.intensity = 0;
    if (fpHands) fpHands.root.visible = false;
    if (cockpit) cockpit.group.visible = false;
    syncActorsAndEnemies(dt, st, 0);
    return;
  }

  // Auto-fire while holding left-click (or Space in Iso/Chase)
  if (!pauseOpen && (mouseFire || (camMode !== 0 && keys.Space))) tryFireWeapon();

  if (camMode !== 0) {
    if (keys.KeyQ) { if (camMode === 2) camYaw += dt * 1.9; else chaseYaw += dt * 1.9; }
    if (keys.KeyE) { if (camMode === 2) camYaw -= dt * 1.9; else chaseYaw -= dt * 1.9; }
  }

  let mySpd = 0, isSprinting = false;
  if (me.riding) {
    const drv = others.get(me.riding);
    if (drv) {
      me.x = drv.mx; me.y = drv.my; me.jy = 0; me.jvy = 0; me.grounded = true;
      if (camMode === 0) me.a = fpYaw;
      else if (pointerOverCanvas) {
        ndc.x = (mouseClient.x / innerWidth) * 2 - 1; ndc.y = -(mouseClient.y / innerHeight) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);
        if (raycaster.ray.intersectPlane(groundPlane, hitPt)) me.a = Math.atan2(hitPt.z - me.y / C, hitPt.x - me.x / C);
      } else me.a = drv.ma;
    } else { me.riding = 0; updateMountBtn(); }
  } else if (camMode === 0 && me.mounted) {
    // ---- FIRST-PERSON COCKPIT VEHICLE DRIVING (W/S throttle, A/D steer, Space drift, Shift Nitro!) ----
    const fwdIn = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    lastFwdIn = fwdIn;
    const strIn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const drifting = !!keys.Space;
    const turnRate = (drifting ? 3.45 : 2.55) * (Math.abs(fwdIn) > 0.1 ? 1.0 : 0.85);
    const turnSign = fwdIn < -0.1 ? -1 : 1;
    const dAng = strIn * turnSign * turnRate * dt;
    me.ma += dAng; me.a = me.ma;
    fpYaw += dAng; // head turns smoothly with vehicle while keeping free look!
    me.steer = lerp(me.steer || 0, strIn * 0.45, Math.min(1, dt * 12));
    me.steerVis = lerp(me.steerVis || 0, -strIn * 1.15, Math.min(1, dt * 14));
    me.boost = fwdIn > 0.1 && (keys.ShiftLeft || keys.ShiftRight);
    const targetSpd = fwdIn > 0 ? st.speed * (me.boost ? 1.48 : 1.0) : fwdIn < 0 ? -st.speed * 0.62 : 0;
    const tvx = Math.cos(me.ma) * targetSpd, tvy = Math.sin(me.ma) * targetSpd;
    const k = Math.min(1, dt * (drifting ? 5.5 : 9.5));
    me.vx += (tvx - me.vx) * k; me.vy += (tvy - me.vy) * k;
    const nx = me.x + me.vx * dt, ny = me.y + me.vy * dt;
    if (canMove(nx, me.y, 0.6)) me.x = nx; else me.vx = 0;
    if (canMove(me.x, ny, 0.6)) me.y = ny; else me.vy = 0;
    me.mx = me.x; me.my = me.y;
    mySpd = Math.hypot(me.vx, me.vy);
    me.wheelSpin += (mySpd / C) * dt * (fwdIn < 0 ? -1 : 1);
    me.bladeSpin += dt * 18;
  } else if (camMode === 0 && !me.mounted) {
    // ---- FIRST-PERSON ON-FOOT FPS MOVEMENT (WASD strafe, Shift Sprint, Space Jump!) ----
    const fx = Math.cos(fpYaw), fz = Math.sin(fpYaw);
    const rx = -fz, rz = fx;
    let ix = 0, iy = 0;
    if (keys.KeyW || keys.ArrowUp) { ix += fx; iy += fz; }
    if (keys.KeyS || keys.ArrowDown) { ix -= fx; iy -= fz; }
    if (keys.KeyD || keys.ArrowRight) { ix += rx; iy += rz; }
    if (keys.KeyA || keys.ArrowLeft) { ix -= rx; iy -= rz; }
    if (Math.abs(ix) + Math.abs(iy) > 0.01) { walkTarget = null; me.sitting = false; }
    if (me.sitting) { ix = 0; iy = 0; me.vx = 0; me.vy = 0; }
    const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    isSprinting = l > 0.1 && !ads && (keys.ShiftLeft || keys.ShiftRight);
    const moveSpd = isSprinting ? 196 : (ads ? 88 : 136);
    const k = Math.min(1, dt * (me.grounded ? 15 : 5.5));
    if (!me.sitting) { me.vx += (ix * moveSpd - me.vx) * k; me.vy += (iy * moveSpd - me.vy) * k; }
    const nx = me.x + me.vx * dt, ny = me.y + me.vy * dt;
    if (!me.sitting) {
      if (canMove(nx, me.y, 0.36)) me.x = nx; else me.vx = 0;
      if (canMove(me.x, ny, 0.36)) me.y = ny; else me.vy = 0;
    }
    // Vertical jump + gravity physics
    if (!me.grounded || me.jy > 0 || me.jvy > 0) {
      me.jvy -= 22 * dt;
      me.jy += me.jvy * dt;
      if (me.jy <= 0) {
        if (!me.grounded && me.jvy < -3.0) { landDip = -0.14; sfx('land'); }
        me.jy = 0; me.jvy = 0; me.grounded = true;
      }
    }
    me.a = fpYaw;
    mySpd = Math.hypot(me.vx, me.vy);
    me.walkPhase += (mySpd / C) * dt * 2.2;
    me.bladeSpin += dt * 1.5;
    if (me.grounded && mySpd > 30) {
      stepDist += (mySpd / C) * dt;
      if (stepDist >= (isSprinting ? 2.15 : 1.75)) { stepDist = 0; sfx('footstep'); }
    }
  } else {
    // ---- 3RD-PERSON CHASE & CLASSIC ISOMETRIC MOVEMENT ----
    camera.getWorldDirection(tmpFwd); tmpFwd.y = 0; if (tmpFwd.lengthSq() < 1e-5) tmpFwd.set(0, 0, -1); tmpFwd.normalize();
    tmpRight.set(-tmpFwd.z, 0, tmpFwd.x);
    let kx = 0, kz = 0;
    if (keys.KeyW || keys.ArrowUp) { kx += tmpFwd.x; kz += tmpFwd.z; }
    if (keys.KeyS || keys.ArrowDown) { kx -= tmpFwd.x; kz -= tmpFwd.z; }
    if (keys.KeyD || keys.ArrowRight) { kx += tmpRight.x; kz += tmpRight.z; }
    if (keys.KeyA || keys.ArrowLeft) { kx -= tmpRight.x; kz -= tmpRight.z; }
    if (Math.abs(kx) + Math.abs(kz) > 0.01) { walkTarget = null; me.sitting = false; }

    let ix = kx, iy = kz;
    if (walkTarget && Math.abs(kx) + Math.abs(kz) < 0.01) {
      const dx = walkTarget.ix * C - me.x, dy = walkTarget.iz * C - me.y, d = Math.hypot(dx, dy);
      if (d / C <= walkTarget.range * 0.85) { const t = walkTarget; walkTarget = null; t.run(true); }
      else { ix = dx / d; iy = dy / d; }
    }
    if (me.sitting) { ix = 0; iy = 0; me.vx = 0; me.vy = 0; }
    const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    me.boost = me.mounted && l > 0.1 && (keys.ShiftLeft || keys.ShiftRight);
    const moveSpd = me.mounted ? st.speed * (me.boost ? 1.48 : 1.0) : 132;
    const k = Math.min(1, dt * (me.mounted ? 10 : 14));
    if (!me.sitting) { me.vx += (ix * moveSpd - me.vx) * k; me.vy += (iy * moveSpd - me.vy) * k; }
    const pad = me.mounted ? 0.6 : 0.36, nx = me.x + me.vx * dt, ny = me.y + me.vy * dt;
    if (!me.sitting) {
      if (canMove(nx, me.y, pad)) me.x = nx; else me.vx = 0;
      if (canMove(me.x, ny, pad)) me.y = ny; else me.vy = 0;
    }

    mySpd = Math.hypot(me.vx, me.vy);
    const turnDelta = mySpd > 20 ? wrapAngle(Math.atan2(me.vy, me.vx) - me.a) : 0;
    me.steer = lerp(me.steer || 0, turnDelta, Math.min(1, dt * 12));
    if (me.mounted) { me.mx = me.x; me.my = me.y; me.ma = me.a; me.wheelSpin += (mySpd / C) * dt; me.bladeSpin += dt * 18; }
    else { me.walkPhase += (mySpd / C) * dt * 2.2; me.bladeSpin += dt * 1.5; }
    if (mySpd > 20) { me.a += turnDelta * Math.min(1, dt * 12); if (me.mounted) me.ma = me.a; }
  }

  // Target-lock & headshot weakspot detection for dynamic FPS crosshair
  lockedEnemy = null; lockedHead = false;
  if ((camMode === 0 || pointerOverCanvas) && enemies.size) {
    const res = castAimRay();
    lockedEnemy = res.bestEn;
    lockedHead = res.hitHead;
  }

  // Mowing (only while driving your own car)
  const cap = st.cap;
  if (me.mounted && !me.riding && localBag < cap) {
    const r = st.radius * C, r2 = r * r;
    const x0 = Math.max(0, Math.floor((me.x - r) / C)), x1 = Math.min(W - 1, Math.floor((me.x + r) / C));
    const y0 = Math.max(0, Math.floor((me.y - r) / C)), y1 = Math.min(H - 1, Math.floor((me.y + r) / C));
    outer: for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const i = cy * W + cx, z = zoneIdx[i]; if (z < 0 || z > U) continue;
      const ddx = (cx + .5) * C - me.x, ddy = (cy + .5) * C - me.y; if (ddx * ddx + ddy * ddy > r2) continue;
      if (now - cutAt[i] < regrowMs(z, F)) continue;
      cutAt[i] = now; pending.push(i); localBag++; markGrassDirty(i); regrowing.add(i);
      spawnClipping(cx + 0.5, cy + 0.5, z); spawnClipping(cx + 0.5, cy + 0.5, z);
      if (localBag >= cap) { sfx('full'); break outer; }
    }
  }
  if (pending.length && ts - lastCutSend > 100) { send({ t: 'cut', c: pending }); pending = []; lastCutSend = ts; sfx('mow'); renderStats(); }
  if (ts - lastPosSend > 66) {
    const s = `${me.x | 0},${me.y | 0},${me.a.toFixed(2)},${me.mounted ? 1 : 0},${me.mx | 0},${me.my | 0},${me.boost ? 1 : 0},${(me.jy || 0).toFixed(2)}`;
    if (s !== sentPos) sendPosNow();
  }
  if (me.mounted && pointM(me.x, me.y) < cfg.silo + 0.02 && localBag > 0 && !pending.length && ts - lastSell > 700) { send({ t: 'sell' }); lastSell = ts; }

  // ---- Smooth Camera Positioning (First-Person / Cockpit vs Chase vs Isometric) ----
  const mx = me.x / C, mz = me.y / C;
  adsBlend = lerp(adsBlend, (camMode === 0 && ads && !reloadState && !pauseOpen) ? 1 : 0, Math.min(1, dt * 14));
  fpRecoil = Math.max(0, fpRecoil - dt * 5.2);
  fpRecoilPitch = lerp(fpRecoilPitch, 0, Math.min(1, dt * 14));
  fpSwayX = lerp(fpSwayX, 0, Math.min(1, dt * 10));
  fpSwayY = lerp(fpSwayY, 0, Math.min(1, dt * 10));
  fpSwapT = Math.max(0, fpSwapT - dt * 4.2);
  landDip = lerp(landDip, 0, Math.min(1, dt * 12));

  if (camMode === 0) {
    let eyeX = mx, eyeY = 1.48, eyeZ = mz;
    if (me.riding) {
      const drv = others.get(me.riding);
      if (drv) { eyeX = drv.mx / C - Math.cos(drv.ma) * 0.95; eyeZ = drv.my / C - Math.sin(drv.ma) * 0.95; eyeY = 2.02; }
    } else if (me.mounted) {
      const rumble = Math.sin(T * 36) * 0.012 * clamp(mySpd / 120, 0.2, 1.4);
      eyeX = mx - Math.cos(me.ma) * 0.36;
      eyeZ = mz - Math.sin(me.ma) * 0.36;
      eyeY = 1.54 + rumble;
    } else {
      const moveNorm = clamp(mySpd / 140, 0, 1.4);
      if (me.grounded && moveNorm > 0.1) fpBobPhase += dt * (isSprinting ? 13.5 : 9.5);
      const bobY = me.grounded ? Math.sin(fpBobPhase * 2) * 0.042 * moveNorm * (1 - adsBlend * 0.7) : 0;
      eyeY = (me.sitting ? 1.15 : 1.48) + (me.jy || 0) + bobY + landDip;
    }
    camera.position.set(eyeX, eyeY, eyeZ);
    const effPitch = clamp(fpPitch + fpRecoilPitch, -1.38, 1.38);
    const cp = Math.cos(effPitch);
    camTarget.set(eyeX + Math.cos(fpYaw) * cp * 10, eyeY + Math.sin(effPitch) * 10, eyeZ + Math.sin(fpYaw) * cp * 10);
    const baseFov = fpFov + (me.mounted && me.boost ? 9 : isSprinting ? 6 : 0);
    const targetFov = lerp(baseFov, Math.max(46, fpFov - 24), adsBlend);
    if (Math.abs(camera.fov - targetFov) > 0.05) { camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 12)); camera.updateProjectionMatrix(); }
    if (camShake > 0.004) {
      camera.position.x += (Math.random() - 0.5) * camShake * 0.4;
      camera.position.y += (Math.random() - 0.5) * camShake * 0.35;
      camera.position.z += (Math.random() - 0.5) * camShake * 0.4;
      camShake *= Math.pow(0.015, dt);
    } else camShake = 0;
    camera.lookAt(camTarget);
  } else {
    let desiredX, desiredY, desiredZ, lookX, lookY, lookZ;
    if (camMode === 2) {
      desiredX = mx + Math.cos(camYaw) * camDist * 0.78; desiredY = camDist * 0.82; desiredZ = mz + Math.sin(camYaw) * camDist * 0.78;
      lookX = mx; lookY = 0.7; lookZ = mz;
    } else {
      chaseYaw += wrapAngle((me.a + Math.PI) - chaseYaw) * Math.min(1, dt * 3.8);
      const ds = me.mounted ? 1 : 0.75;
      desiredX = mx + Math.cos(chaseYaw) * camDist * 0.58 * ds; desiredY = camDist * 0.36 * ds; desiredZ = mz + Math.sin(chaseYaw) * camDist * 0.58 * ds;
      lookX = mx + Math.cos(me.a) * (me.mounted ? 3.5 : 2.2); lookY = me.mounted ? 0.9 : 1.25; lookZ = mz + Math.sin(me.a) * (me.mounted ? 3.5 : 2.2);
    }
    const cf = Math.min(1, dt * 7);
    camera.position.lerp(tmpVec.set(desiredX, desiredY, desiredZ), cf);
    camTarget.lerp(tmpFwd.set(lookX, lookY, lookZ), cf);
    const targetFov = (me.mounted && me.boost) ? 55 : 48;
    if (Math.abs(camera.fov - targetFov) > 0.05) { camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 7)); camera.updateProjectionMatrix(); }
    if (camShake > 0.004) {
      camera.position.x += (Math.random() - 0.5) * camShake;
      camera.position.y += (Math.random() - 0.5) * camShake * 0.6;
      camera.position.z += (Math.random() - 0.5) * camShake;
      camShake *= Math.pow(0.015, dt);
    } else camShake = 0;
    camera.lookAt(camTarget);
  }

  // ---- Animate 3D Articulated First-Person Hands & Mechanical Hero Weapons ----
  if (fpHands) {
    const showHands = camMode === 0 && !me.mounted && !cine && !activeStation;
    fpHands.root.visible = showHands;
    if (showHands) {
      const moveNorm = clamp(mySpd / 140, 0, 1.35);
      const breathY = Math.sin(T * 2.2) * 0.004;
      const bobX = me.grounded ? Math.cos(fpBobPhase) * 0.015 * moveNorm * (1 - adsBlend * 0.85) : 0;
      const bobY = me.grounded ? Math.abs(Math.sin(fpBobPhase)) * 0.017 * moveNorm * (1 - adsBlend * 0.85) : -0.025;
      const aspectFix = clamp(camera.aspect / 1.45, 0.52, 1.0);
      const isHolstered = fpHands.gunKind === 'none';
      const adsYMap = { pistol: -0.112, shotgun: -0.118, rifle: -0.125, plasma: -0.155, flamer: -0.118, cryo: -0.128, railgun: -0.132, rocket: -0.145 };
      const adsY = adsYMap[fpHands.gunKind] || -0.12;
      const baseX = isHolstered ? 0.0 : lerp(0.22 * aspectFix, 0.0, adsBlend);
      const baseY = isHolstered ? -0.13 : lerp(-0.145, adsY, adsBlend);
      const baseZ = isHolstered ? -0.44 : lerp(-0.52, -0.34, adsBlend);
      let relY = 0, relRotZ = 0, relRotX = 0;
      const anim = fpHands.anim;

      if (isHolstered) {
        // Natural alternating bare-hand walk & sprint swing when gun is holstered!
        const sw = me.grounded ? Math.sin(fpBobPhase) * 0.065 * moveNorm : 0;
        fpHands.armL.position.set(fpHands.armLRest.x, fpHands.armLRest.y + Math.abs(sw) * 0.4, fpHands.armLRest.z + sw);
        fpHands.armR.position.set(fpHands.armRRest.x, fpHands.armRRest.y + Math.abs(sw) * 0.4, fpHands.armRRest.z - sw);
      } else if (reloadState) {
        const p = clamp((ts - reloadState.start) / reloadState.dur, 0, 1);
        const env = Math.sin(p * Math.PI);
        // Tactile 3-stage reload lifted cleanly into view: tilt weapon -> pull mag down -> slap fresh mag home!
        const slapBump = p > 0.72 && p < 0.88 ? Math.sin(((p - 0.72) / 0.16) * Math.PI) * 0.026 : 0;
        relY = env * 0.035 + slapBump;
        relRotZ = env * 0.56;
        relRotX = env * 0.18 + slapBump * 1.6;
        const magDrop = p < 0.14 ? 0 : p < 0.48 ? ((p - 0.14) / 0.34) : p < 0.78 ? (1 - (p - 0.48) / 0.30) : 0;
        if (anim && anim.loadShell) {
          anim.loadShell.visible = p > 0.15 && p < 0.82;
          anim.mag.position.y = anim.magRestY - (1 - Math.abs(Math.sin(p * Math.PI * 3))) * 0.12;
        } else if (anim && anim.mag) {
          anim.mag.position.y = anim.magRestY - magDrop * 0.32;
          anim.mag.rotation.z = -magDrop * 0.35;
        }
        fpHands.armL.position.set(
          fpHands.armLRest.x + magDrop * 0.04,
          fpHands.armLRest.y - magDrop * 0.22,
          fpHands.armLRest.z + magDrop * 0.06
        );
        if (anim && anim.slide && p > 0.82) {
          const rack = Math.sin(((p - 0.82) / 0.18) * Math.PI);
          anim.slide.position.x = anim.slideRestX - rack * 0.09;
        }
      } else {
        if (anim && anim.loadShell) anim.loadShell.visible = false;
        if (anim && anim.mag) {
          anim.mag.position.y = lerp(anim.mag.position.y, anim.magRestY, Math.min(1, dt * 16));
          anim.mag.rotation.z = lerp(anim.mag.rotation.z, 0, Math.min(1, dt * 16));
        }
        // Reciprocating Slide / Bolt / Shotgun Pump-Action!
        let pumpPull = 0;
        if (anim && anim.slide) {
          if (anim.isPump) {
            const sinceShot = (ts - lastShotClient) / 1000;
            if (sinceShot > 0.10 && sinceShot < 0.38) pumpPull = Math.sin(((sinceShot - 0.10) / 0.28) * Math.PI) * 0.12;
            anim.slide.position.x = anim.slideRestX - pumpPull;
          } else {
            anim.slide.position.x = anim.slideRestX - fpRecoil * 0.085;
          }
        }
        fpHands.armL.position.set(
          lerp(fpHands.armL.position.x, fpHands.armLRest.x, Math.min(1, dt * 16)),
          lerp(fpHands.armL.position.y, fpHands.armLRest.y, Math.min(1, dt * 16)),
          lerp(fpHands.armL.position.z, fpHands.armLRest.z + pumpPull * 0.78, Math.min(1, dt * 20))
        );
        fpHands.armR.position.lerp(fpHands.armRRest, Math.min(1, dt * 16));
      }

      // Spinning energy rings (Plasma Cannon) & Cryo frost fins!
      if (anim && anim.spin) {
        anim.spin.rotation.x += dt * (1.8 + fpRecoil * 14);
      }

      // Left-wrist tactical Chrono Watch status glow (gold in Fever, red low HP, cyan normal!)
      if (fpHands.watchGlowMat) {
        const hpLow = (you.hp || 100) / Math.max(1, you.maxHp || 100) < 0.35;
        const wHex = you.feverLeft > 0 ? 0xfacc15 : hpLow ? 0xff3b30 : 0x22d3ee;
        fpHands.watchGlowMat.color.setHex(wHex).multiplyScalar(you.feverLeft > 0 ? 2.1 : 1.7);
      }

      const swapDip = Math.sin(fpSwapT * Math.PI * 0.5) * 0.32;
      fpHands.swayGrp.position.set(
        baseX + bobX + fpSwayX * (1 - adsBlend * 0.65),
        baseY - bobY + breathY + fpSwayY * (1 - adsBlend * 0.65) + landDip * 0.28 + relY - swapDip,
        baseZ + fpRecoil * 0.085
      );
      fpHands.swayGrp.rotation.set(
        fpRecoil * 0.16 + relRotX - swapDip * 1.1,
        fpSwayX * 1.4,
        -bobX * 1.8 + relRotZ + (isSprinting && !ads ? 0.22 : 0)
      );
      if (fpHands.holoDotMat) fpHands.holoDotMat.color.setHex(lockedHead ? 0xffd60a : lockedEnemy ? 0xff3b30 : 0x22d3ee).multiplyScalar(1.95);
      if (fpHands.flashT > 0) { fpHands.flashT -= dt; if (fpHands.flashT <= 0) fpHands.fpFlash.visible = false; }
    }
  }
  if (cockpit) {
    const showCp = camMode === 0 && me.mounted && !cine && !activeStation;
    cockpit.group.visible = showCp;
    if (showCp) {
      cockpit.group.position.set(mx, 0, mz);
      cockpit.group.rotation.y = -me.ma;
      cockpit.wheelSpin.rotation.y = me.steerVis || 0;
      const cTier = you.carTier || 0;
      cockpit.t1Grp.visible = cTier >= 1;
      cockpit.t2Grp.visible = cTier >= 2;
      cockpit.t3Grp.visible = cTier >= 3;
      const spdFrac = clamp(mySpd / Math.max(1, st.speed * 1.45), 0.02, 1);
      const bagFrac = clamp(localBag / Math.max(1, st.cap), 0.0, 1);
      const hpFrac = clamp((you.hp || 100) / Math.max(1, you.maxHp || 100), 0.04, 1);
      const fevFrac = clamp((you.feverLeft > 0 ? you.feverLeft / 15 : (you.feverCharge || 0) / 100), 0.04, 1);
      // Animate Wave 2 Glass-Covered Analog Dial Needles (2.262 rad = 0% bottom-left -> -2.262 rad = 100% redzone!)
      rpmVis = lerp(rpmVis, clamp(0.14 + spdFrac * 0.64 + (me.boost ? 0.25 : 0) + (you.feverLeft > 0 ? 0.14 : 0) + Math.abs(lastFwdIn) * 0.10, 0.12, 1.0), Math.min(1, dt * 8));
      cockpit.spdDial.needlePivot.rotation.z = 2.262 - spdFrac * 4.524;
      cockpit.spdDial.needleMat.color.setHex(me.boost ? 0x22d3ee : 0x38bdf8).multiplyScalar(me.boost ? 2.2 : 1.85);
      cockpit.rpmDial.needlePivot.rotation.z = 2.262 - rpmVis * 4.524;
      cockpit.rpmDial.needleMat.color.setHex(you.feverLeft > 0 ? 0xfacc15 : rpmVis > 0.78 ? 0xef4444 : 0xf59e0b).multiplyScalar(1.9);
      cockpit.bagDial.needlePivot.rotation.z = 2.262 - bagFrac * 4.524;
      cockpit.bagDial.needleMat.color.setHex(bagFrac >= 0.99 ? 0xff4d4f : bagFrac > 0.7 ? 0xffb703 : 0x4ade80).multiplyScalar(1.85);
      // Horizontal LED Shield & Fever Bars + Gear Shifter + Spinning V8 Blower Pulley & Nitro Flaps!
      cockpit.hpGauge.fill.scale.x = hpFrac;
      cockpit.hpGauge.fillMat.color.setHex(hpFrac < 0.35 ? 0xef4444 : 0x22d3ee).multiplyScalar(1.75);
      cockpit.feverGauge.fill.scale.x = fevFrac;
      cockpit.feverGauge.fillMat.color.setHex(you.feverLeft > 0 ? 0xfacc15 : 0xf97316).multiplyScalar(you.feverLeft > 0 ? 2.15 : 1.65);
      if (cockpit.shifterPivot) {
        const tgtShift = lastFwdIn > 0.1 ? -0.32 : lastFwdIn < -0.1 ? 0.32 : 0;
        cockpit.shifterPivot.rotation.z = lerp(cockpit.shifterPivot.rotation.z, tgtShift, Math.min(1, dt * 12));
      }
      if (cockpit.blowerPulley) cockpit.blowerPulley.rotation.x += dt * (4.5 + spdFrac * 24 + (me.boost ? 22 : 0));
      if (cockpit.blowerFlaps) cockpit.blowerFlaps.rotation.z = lerp(cockpit.blowerFlaps.rotation.z, me.boost ? 1.15 : 0.12 + spdFrac * 0.45, Math.min(1, dt * 10));
      if (cockpit.cockpitBeams) {
        cockpit.cockpitBeams.visible = skyMode !== 'day' && gfxQual !== 'low';
        if (cockpit.cockpitBeams.visible && cockpit.cockpitBeams.userData.volMat) {
          cockpit.cockpitBeams.userData.volMat.uniforms.uTime.value = T;
          cockpit.cockpitBeams.userData.volMat.uniforms.uOpacity.value = skyMode === 'night' ? 0.17 : 0.10;
        }
      }
      // Aim fender cannon toward center screen look angle!
      const relYaw = clamp(wrapAngle(fpYaw - me.ma), -1.2, 1.2);
      cockpit.recoil = Math.max(0, (cockpit.recoil || 0) - dt * 6);
      cockpit.gunPivot.rotation.set(0, -relYaw, clamp(fpPitch, -0.5, 0.7));
      cockpit.gunPivot.position.x = -cockpit.recoil * 0.14;
      if (cockpit.flashT > 0) { cockpit.flashT -= dt; if (cockpit.flashT <= 0) cockpit.cockFlash.visible = false; }
    }
  }

  syncActorsAndEnemies(dt, st, mySpd);

  activePrompt = getNearestInteraction();
  const prEl = $('prompt');
  if (activePrompt) { $('promptKey').textContent = activePrompt.key; $('promptTxt').textContent = activePrompt.txt; prEl.classList.remove('hidden'); }
  else prEl.classList.add('hidden');

  sun.position.set(mx + sunOff[0], sunOff[1], mz + sunOff[2]); sun.target.position.set(mx, 0, mz); sun.target.updateMatrixWorld();

  // Interactive bending grass position + real directional SpotLight headlights + Biome-Reactive Fog & Grading!
  uPlayerPos.value.set(mx, 0, mz);
  if (skyMode !== 'day' && me.mounted) {
    const fx = Math.cos(me.ma), fz = Math.sin(me.ma);
    carHeadlight.position.set(mx + fx * 1.82, 1.15, mz + fz * 1.82);
    carHeadlight.target.position.set(mx + fx * 14.5, 0.08, mz + fz * 14.5);
    carHeadlight.target.updateMatrixWorld();
    carHeadlight.intensity = skyMode === 'night' ? 76 : 32;
  } else carHeadlight.intensity = 0;

  // Smooth biome-reactive atmospheric fog & color grading
  const curBiome = BIOME_FOG[pointZone(me.x, me.y)] || BIOME_FOG[0];
  fogTargetCol.copy(baseFogCol).lerp(curBiome.col, skyMode === 'night' ? curBiome.mix * 0.45 : curBiome.mix);
  scene.fog.color.lerp(fogTargetCol, Math.min(1, dt * 2.4));
  scene.fog.near = lerp(scene.fog.near, baseFogNear * curBiome.nearMul, Math.min(1, dt * 2.4));
  scene.fog.far = lerp(scene.fog.far, baseFogFar * curBiome.farMul, Math.min(1, dt * 2.4));

  damageFlash = Math.max(0, damageFlash - dt * 2.4);
  if (gradePass && gradePass.enabled) {
    const u = gradePass.uniforms;
    const hpLow = !activeStation && (you.hp || 100) / Math.max(1, you.maxHp || 100) < 0.35;
    const inFever = (you.feverLeft || 0) > 0;
    u.uVig.value = lerp(u.uVig.value, 0.22 + adsBlend * 0.26 + (me.boost ? 0.08 : 0) + damageFlash * 0.22, Math.min(1, dt * 10));
    u.uChroma.value = lerp(u.uChroma.value, (me.boost ? 0.0038 : 0) + damageFlash * 0.0065 + camShake * 0.007, Math.min(1, dt * 12));
    u.uWarmth.value = lerp(u.uWarmth.value, baseWarmth + curBiome.warmth * 0.65, Math.min(1, dt * 2.5));
    if (damageFlash > 0.04 || hpLow) {
      u.uTint.value.set(0.95, 0.12, 0.08);
      u.uTintAmt.value = Math.max(damageFlash * 0.85, hpLow ? (0.28 + Math.sin(T * 6) * 0.12) : 0);
    } else if (inFever) {
      u.uTint.value.set(1.0, 0.72, 0.1);
      u.uTintAmt.value = 0.26 + Math.sin(T * 7) * 0.06;
    } else if (me.boost) {
      u.uTint.value.set(0.15, 0.82, 1.0);
      u.uTintAmt.value = 0.24;
    } else {
      u.uTintAmt.value = lerp(u.uTintAmt.value, 0, Math.min(1, dt * 6));
    }
  }

  // Adaptive BGM combat tension + continuous engine audio
  let nearEnemyD = 999;
  for (const en of enemies.values()) { const d = Math.hypot(en.x - mx, en.z - mz); if (d < nearEnemyD) nearEnemyD = d; }
  const inSafe = pointM(me.x, me.y) <= cfg.silo + 0.045;
  const combatIntensity = inSafe ? 0 : clamp((28 - nearEnemyD) / 20, 0, 1);
  setAudioMood({ combat: combatIntensity, boss: !!bossHud, fever: !!(you && you.feverLeft > 0), shop: false, cutscene: false });
  updateEngineAudio(me.mounted ? clamp(mySpd / Math.max(1, st.speed), 0, 1.5) : 0, me.mounted && !me.riding, me.boost, you.carTier || 0);

  for (const f of floats) { f.life -= dt; f.wy += 1.4 * dt; } floats = floats.filter(f => f.life > 0);
  for (const c of confetti) { c.life -= dt; c.x += c.vx * dt; c.y += c.vy * dt; } confetti = confetti.filter(c => c.life > 0 && c.y < innerHeight + 20);
}

function syncActorsAndEnemies(dt, st, mySpd) {
  if (myMower && myChar) {
    const mySpdNorm = me.mounted ? clamp(mySpd / Math.max(1, st.speed), 0, 1.5) : 0;
    const hDr = you && you.lab && you.lab.drones && you.lab.drones.harvest ? you.lab.drones.harvest.lvl : 0;
    const lDr = you && you.lab && you.lab.drones && you.lab.drones.laser ? you.lab.drones.laser.lvl : 0;
    const trIdx = you ? Math.max(0, TRAILK.indexOf(you.trail || 'none')) : 0;
    applyVehicleVisuals(myMower, me.mx / C, me.my / C, me.ma, localBag / st.cap, st.radius, me.wheelSpin, me.bladeSpin, me.mounted, you.carTier || 0, you.stats.turret || 0, me.boost, me.steer || 0, mySpdNorm, !!(you && you.feverLeft > 0), hDr, lDr, trIdx);
    const fpHideBody = camMode === 0 && !cine && !activeStation;
    myMower.bodyRoot.visible = !(fpHideBody && me.mounted);
    myMower.label.visible = me.mounted && !(fpHideBody && me.mounted);
    parkedTag.visible = !me.mounted && !me.riding;
    myChar.group.visible = !me.mounted && !fpHideBody;
    if (me.riding) {
      const drv = others.get(me.riding);
      if (drv) {
        const bx = drv.mx / C - Math.cos(drv.ma) * 0.95, bz = drv.my / C - Math.sin(drv.ma) * 0.95;
        myChar.group.position.set(bx, 0.72, bz); myChar.group.rotation.y = -me.a; animateChar(myChar, 'idle', 0, dt);
      }
    } else if (!me.mounted) {
      myChar.group.position.set(me.x / C, (me.sitting ? 0.08 : 0.04) + (me.jy || 0), me.y / C); myChar.group.rotation.y = -me.a;
      animateChar(myChar, me.sitting ? 'sit' : (mySpd > 18 ? 'walk' : 'idle'), me.walkPhase, dt);
    }
  }
  const fullOutside = me.mounted && localBag >= st.cap && pointM(me.x, me.y) > cfg.silo + 0.02;
  if (bagArrow) {
    bagArrow.visible = fullOutside;
    if (fullOutside) { const ang = Math.atan2(H / 2 - me.y / C, W / 2 - me.x / C); bagArrow.position.set(me.x / C + Math.cos(ang) * 2.3, 0.75 + Math.sin(T * 6) * 0.18, me.y / C + Math.sin(ang) * 2.3); bagArrow.rotation.y = -ang; }
  }
  for (const o of others.values()) {
    const f = Math.min(1, dt * 10), ox = o.x, oy = o.y;
    const oTurn = wrapAngle(o.tma - o.ma);
    o.steer = lerp(o.steer || 0, oTurn, f);
    o.x += (o.tx - o.x) * f; o.y += (o.ty - o.y) * f; o.a += wrapAngle(o.ta - o.a) * f;
    o.mx += (o.tmx - o.mx) * f; o.my += (o.tmy - o.my) * f; o.ma += oTurn * f;
    o.jy = lerp(o.jy || 0, o.tjy || 0, f);
    const mSpd = Math.hypot(o.x - ox, o.y - oy) / C;
    if (o.mounted) { o.wheelSpin += mSpd; o.bladeSpin += dt * 18; } else o.walkPhase += mSpd * 2.2;
    const oSpdNorm = o.mounted ? clamp((mSpd / Math.max(dt, 0.016)) / 9, 0, 1.5) : 0;
    applyVehicleVisuals(o.mower, o.mx / C, o.my / C, o.ma, o.bag || 0, o.rad || 1.2, o.wheelSpin, o.bladeSpin, o.mounted, o.carTier || 0, o.turret || 0, o.boost, o.steer, oSpdNorm, !!o.fever, o.hDr || 0, o.lDr || 0, o.trIdx || 0);
    o.char.group.visible = !o.mounted;
    if (o.riding) {
      const drv = o.riding === myId ? me : others.get(o.riding);
      if (drv) { o.char.group.position.set(drv.mx / C - Math.cos(drv.ma) * 0.95, 0.72, drv.my / C - Math.sin(drv.ma) * 0.95); o.char.group.rotation.y = -o.a; animateChar(o.char, 'idle', 0, dt); }
    } else if (!o.mounted) {
      o.char.group.position.set(o.x / C, 0.04 + (o.jy || 0), o.y / C); o.char.group.rotation.y = -o.a; animateChar(o.char, mSpd > 0.01 ? 'walk' : 'idle', o.walkPhase, dt);
    }
  }
  for (const en of enemies.values()) {
    const f = Math.min(1, dt * 10);
    en.x += (en.tx - en.x) * f; en.z += (en.tz - en.z) * f; en.a += wrapAngle(en.ta - en.a) * f; en.phase += dt * (en.frozen ? 3.5 : 12);
    en.mesh.group.position.set(en.x, 0, en.z);
    if (en.mesh.hitFlash > 0) en.mesh.hitFlash = Math.max(0, en.mesh.hitFlash - dt);
    const flashing = en.mesh.hitFlash > 0;
    for (const fm of en.mesh.flashMats || []) {
      if (fm.m.emissive) {
        if (flashing) { fm.m.emissive.setHex(0xffffff); fm.m.emissiveIntensity = 0.9; }
        else if (en.frozen) { fm.m.emissive.setHex(0x38bdf8); fm.m.emissiveIntensity = 0.85; }
        else { fm.m.emissive.setHex(fm.orig); fm.m.emissiveIntensity = fm.origI; }
      }
    }
    if (en.mesh.shieldMesh) {
      en.mesh.shieldMesh.visible = !!en.shielded;
      if (en.shielded) en.mesh.shieldMesh.rotation.y = -T * 0.7;
    }
    if (en.type === 'ufo' || en.type === 'boss_dread') {
      en.mesh.saucer.rotation.y = T * (en.type === 'boss_dread' ? 1.4 : 2.3);
      en.mesh.saucer.position.y = (en.type === 'boss_dread' ? 4.4 : 3.6) + Math.sin(T * 3 + en.id) * 0.25;
      if (en.mesh.spinner) en.mesh.spinner.rotation.y = -T * 4.2;
      if (en.mesh.rimLights) {
        const beat = Math.floor(T * 8);
        for (let i = 0; i < en.mesh.rimLights.length; i++) {
          const lit = ((beat + i) % 2) === 0;
          en.mesh.rimLights[i].scale.setScalar(lit ? 1.28 : 0.72);
        }
      }
      if (en.mesh.beam && en.mesh.beam.userData && en.mesh.beam.userData.outerMat) {
        const bd = en.mesh.beam.userData;
        bd.outerMat.uniforms.uTime.value = T + en.id;
        bd.innerMat.uniforms.uTime.value = T + en.id;
        for (const r of bd.rings || []) {
          const prog = (T * 0.58 + r.userData.phase) % 1;
          r.position.y = 0.22 + prog * (r.userData.h - 0.55);
          const sc = 1.0 - prog * 0.56;
          r.scale.set(sc, sc, 1);
        }
      }
    } else {
      en.mesh.group.rotation.y = -en.a;
      const sw = Math.sin(en.phase) * 0.65;
      if (en.mesh.legL) en.mesh.legL.rotation.z = sw;
      if (en.mesh.legR) en.mesh.legR.rotation.z = -sw;
      if (en.mesh.armL) en.mesh.armL.rotation.z = -sw * 0.85;
      if (en.mesh.armR) en.mesh.armR.rotation.z = (en.type === 'alien' || en.type === 'nightstalker') ? (1.2 + Math.sin(en.phase) * 0.12) : sw * 0.85;
      if (en.mesh.lootBag) { const s = 0.55 + Math.min(1, en.carry / 20) * 0.9; en.mesh.lootBag.scale.set(s, s, s); }
      if (en.mesh.spinner) {
        if (en.type === 'boss_goliath') en.mesh.spinner.rotation.z = -T * 8.5;
        else if (en.type === 'pylon') { en.mesh.spinner.rotation.y = T * 2.4; en.mesh.spinner.rotation.x = T * 1.1; }
        else en.mesh.spinner.rotation.y = T * 1.5;
      }
    }
  }
  for (const pk of pickups.values()) {
    const f = Math.min(1, dt * 10);
    pk.x += (pk.tx - pk.x) * f; pk.z += (pk.tz - pk.z) * f;
    pk.mesh.group.position.set(pk.x, 0, pk.z);
    pk.mesh.body.rotation.y = T * 2.2 + pk.id;
    pk.mesh.body.position.y = Math.sin(T * 3.8 + pk.id) * 0.18;
  }
  for (const gd of gadgets.values()) {
    if (gd.kind === 'beacon' && gd.mesh.head) gd.mesh.head.rotation.y = T * 2.2;
    else if (gd.mesh.head) gd.mesh.head.rotation.y = -gd.a;
  }
  for (const h of hazards.values()) {
    h.mesh.pillar.visible = h.erupt;
    h.mesh.ring.material.opacity = h.erupt ? 0.92 : (0.38 + Math.sin(T * 8 + h.id) * 0.3);
    if (h.erupt) { h.mesh.pillar.rotation.y = T * 5; h.mesh.pillar.scale.set(1 + Math.sin(T * 18) * 0.1, 1, 1 + Math.cos(T * 18) * 0.1); }
  }
}

// ================= 2D FX Overlay (Popups, Enemy HP Bars, Minimap) =================
function renderFX() {
  const vw = innerWidth, vh = innerHeight; fctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.clearRect(0, 0, vw, vh);
  cv.style.cursor = (joined && !cine && !activeStation && !pauseOpen && (camMode !== 0 || pointerLocked)) ? 'none' : '';
  if (!joined || !me || !you || cine) return;

  // Top-Center FPS Compass Strip (with Barn, Active Boss & Teammate pips!)
  if (camMode === 0 && !activeStation) {
    const narrow = vw <= 780;
    const cw = narrow ? Math.min(200, vw - 390) : Math.min(340, vw - 560);
    const ch = 22, cx0 = narrow ? (234 + (vw - 384 - cw) / 2) : (vw / 2 - cw / 2), cy0 = narrow ? 12 : 88;
    if (cw > 110) {
      fctx.save();
      fctx.fillStyle = 'rgba(10, 16, 10, 0.72)';
      roundRect2D(fctx, cx0, cy0, cw, ch, 11); fctx.fill();
      fctx.strokeStyle = 'rgba(185, 242, 124, 0.25)'; fctx.lineWidth = 1; fctx.stroke();
      fctx.beginPath(); roundRect2D(fctx, cx0 + 4, cy0, cw - 8, ch, 9); fctx.clip();
      const pxPerRad = cw / (Math.PI * 1.15);
      const dirs = [[-Math.PI / 2, 'N'], [-Math.PI / 4, 'NE'], [0, 'E'], [Math.PI / 4, 'SE'], [Math.PI / 2, 'S'], [Math.PI * 0.75, 'SW'], [Math.PI, 'W'], [-Math.PI * 0.75, 'NW']];
      fctx.font = 'bold 10.5px Segoe UI'; fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
      for (const [ang, lbl] of dirs) {
        const diff = wrapAngle(ang - fpYaw);
        const sx = vw / 2 + diff * pxPerRad;
        if (sx < cx0 || sx > cx0 + cw) continue;
        fctx.fillStyle = lbl === 'N' ? '#ffd60a' : 'rgba(220,238,205,0.82)';
        fctx.fillText(lbl, sx, cy0 + ch / 2);
      }
      const plotPip = (wx, wz, col, sym) => {
        const ang = Math.atan2(wz - me.y / C, wx - me.x / C);
        const diff = wrapAngle(ang - fpYaw);
        const sx = clamp(vw / 2 + diff * pxPerRad, cx0 + 12, cx0 + cw - 12);
        fctx.fillStyle = col; fctx.font = 'bold 11px Segoe UI';
        fctx.fillText(sym, sx, cy0 + ch / 2);
      };
      plotPip(63.4, 45.5, localBag >= you.stats.cap ? '#ffd60a' : '#86efac', '🏠');
      for (const o of others.values()) plotPip(o.x / C, o.y / C, o.color || '#fff', '●');
      for (const en of enemies.values()) if (en.isBoss) plotPip(en.x, en.z, '#ff4d4f', '👑');
      fctx.fillStyle = '#fff'; fctx.fillRect(vw / 2 - 1, cy0, 2, 5);
      fctx.restore();
      fctx.textBaseline = 'alphabetic';
    }
  }

  // Enemy & Boss HP bars, tags + off-screen Boss alert arrow
  const EN_LABELS = { thief: 'THIEF', alien: 'ALIEN', ufo: '🛸 UFO', nightstalker: '🌙 STALKER', convoy: '🚚 GOLD CONVOY', pylon: '⚡ SHIELD PYLON', mine: '💣 MINE', boss_bandit: '👑 BANDIT KING', boss_goliath: '👑 GOLIATH', boss_dread: '👑 DREADNOUGHT', boss_leviathan: '👑 LEVIATHAN' };
  for (const en of enemies.values()) {
    const ey = en.type === 'boss_dread' ? 6.2 : en.type === 'ufo' ? 4.9 : en.isBoss ? 4.5 : en.type === 'pylon' ? 4.0 : 2.3;
    tmpVec.set(en.x, ey, en.z).project(camera);
    const behind = tmpVec.z > 1;
    if (en.isBoss && (behind || Math.abs(tmpVec.x) > 0.94 || Math.abs(tmpVec.y) > 0.9)) {
      const pad = 62;
      let nx = behind ? -tmpVec.x : tmpVec.x, ny = behind ? -tmpVec.y : tmpVec.y;
      let sx = (nx * 0.5 + 0.5) * vw, sy = (-ny * 0.5 + 0.5) * vh;
      const cx = vw / 2, cy = vh / 2, dx = sx - cx, dy = sy - cy;
      const sc = Math.max(Math.abs(dx) / (vw / 2 - pad), Math.abs(dy) / (vh / 2 - pad), 1);
      sx = cx + dx / sc; sy = cy + dy / sc;
      const dist = Math.round(Math.hypot(en.x - me.x / C, en.z - me.y / C));
      const txt = `${EN_LABELS[en.type] || '👑 BOSS'} · ${dist}m`;
      fctx.font = 'bold 12px Segoe UI';
      const tw = fctx.measureText(txt).width + 20;
      fctx.fillStyle = 'rgba(120,16,22,0.92)';
      roundRect2D(fctx, sx - tw / 2, sy - 14, tw, 28, 14); fctx.fill();
      fctx.strokeStyle = '#ffd60a'; fctx.lineWidth = 2; fctx.stroke();
      fctx.fillStyle = '#fff'; fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
      fctx.fillText(txt, sx, sy); fctx.textBaseline = 'alphabetic';
      continue;
    }
    if (behind) continue;
    const sx = (tmpVec.x * 0.5 + 0.5) * vw, sy = (-tmpVec.y * 0.5 + 0.5) * vh;
    const w = en.isBoss ? 86 : (en.type === 'ufo' || en.type === 'convoy') ? 58 : 42, frac = clamp(en.hp / en.maxHp, 0, 1);
    fctx.fillStyle = 'rgba(0,0,0,0.72)'; fctx.fillRect(sx - w / 2 - 1, sy - 4, w + 2, 8);
    fctx.fillStyle = en.shielded ? '#22d3ee' : en.isBoss ? '#ef4444' : en.type === 'thief' || en.type === 'convoy' ? '#fbbf24' : en.type === 'alien' ? '#4ade80' : en.type === 'nightstalker' ? '#c084fc' : en.type === 'pylon' ? '#38bdf8' : '#f43f5e';
    fctx.fillRect(sx - w / 2, sy - 3, w * frac, 6);
    fctx.font = 'bold 10.5px Segoe UI'; fctx.textAlign = 'center'; fctx.strokeStyle = 'rgba(0,0,0,0.85)'; fctx.lineWidth = 3;
    let lbl = en.type === 'thief' && en.carry > 0 ? `💰 THIEF ($${en.carry})` : (EN_LABELS[en.type] || en.type.toUpperCase());
    if (en.shielded) lbl = '🛡️ ' + lbl;
    else if (en.frozen) lbl = '❄️ ' + lbl;
    fctx.strokeText(lbl, sx, sy - 7); fctx.fillStyle = '#fff'; fctx.fillText(lbl, sx, sy - 7);
  }

  // Off-screen teammate direction & distance badges
  for (const [id, o] of others) {
    tmpVec.set(o.x / C, 1.8, o.y / C).project(camera);
    const behind = tmpVec.z > 1;
    let nx = behind ? -tmpVec.x : tmpVec.x;
    let ny = behind ? -tmpVec.y : tmpVec.y;
    if (!behind && Math.abs(nx) <= 0.92 && Math.abs(ny) <= 0.88) continue;
    const pad = 56;
    let sx = (nx * 0.5 + 0.5) * vw, sy = (-ny * 0.5 + 0.5) * vh;
    const cx = vw / 2, cy = vh / 2, dx = sx - cx, dy = sy - cy;
    const sc = Math.max(Math.abs(dx) / (vw / 2 - pad), Math.abs(dy) / (vh / 2 - pad), 1);
    sx = cx + dx / sc; sy = cy + dy / sc;
    const dist = Math.round(Math.hypot(o.x - me.x, o.y - me.y) / C);
    const txt = `👤 ${o.name} · ${dist}m`;
    fctx.font = 'bold 12px Segoe UI';
    const tw = fctx.measureText(txt).width + 18;
    fctx.fillStyle = 'rgba(12,18,10,0.9)';
    roundRect2D(fctx, sx - tw / 2, sy - 13, tw, 26, 13);
    fctx.fill();
    fctx.strokeStyle = o.color || '#fff'; fctx.lineWidth = 2; fctx.stroke();
    fctx.fillStyle = '#fff'; fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
    fctx.fillText(txt, sx, sy);
    fctx.textBaseline = 'alphabetic';
  }

  for (const f of floats) {
    tmpVec.set(f.wx, f.wy, f.wz).project(camera); if (tmpVec.z > 1) continue;
    const sx = (tmpVec.x * 0.5 + 0.5) * vw, sy = (-tmpVec.y * 0.5 + 0.5) * vh;
    fctx.globalAlpha = Math.min(1, f.life); fctx.font = 'bold 18px Segoe UI'; fctx.textAlign = 'center'; fctx.strokeStyle = 'rgba(0,0,0,.8)'; fctx.lineWidth = 4;
    fctx.strokeText(f.txt, sx, sy); fctx.fillStyle = f.col; fctx.fillText(f.txt, sx, sy);
  }
  fctx.globalAlpha = 1;

  // Dynamic FPS Center Crosshair + Hitmarker + Headshot Weakspot Lock (clean minimal center dot when holstered!)
  if (!activeStation && !pauseOpen && (camMode === 0 || pointerOverCanvas)) {
    const cx = camMode === 0 ? vw / 2 : mouseClient.x;
    const cy = camMode === 0 ? vh / 2 : mouseClient.y;
    const holstered = you.gun === 'none';
    const locked = !holstered && !!lockedEnemy;
    const headLock = locked && lockedHead;
    const col = headLock ? '#ffd60a' : locked ? '#ff4d4f' : 'rgba(240, 255, 224, 0.92)';
    const dynSpread = (camMode === 0 ? (ads ? 3 : 7 + fpRecoil * 14) : 6);
    const gap = locked ? dynSpread + Math.sin(T * 14) * 1.5 : dynSpread;
    const arm = ads ? 6 : (locked ? 9 : 7);
    fctx.save();
    if (!holstered) {
      fctx.strokeStyle = 'rgba(0,0,0,0.7)'; fctx.lineWidth = 4;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        fctx.beginPath(); fctx.moveTo(cx + dx * gap, cy + dy * gap); fctx.lineTo(cx + dx * (gap + arm), cy + dy * (gap + arm)); fctx.stroke();
      }
      fctx.strokeStyle = col; fctx.lineWidth = 2;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        fctx.beginPath(); fctx.moveTo(cx + dx * gap, cy + dy * gap); fctx.lineTo(cx + dx * (gap + arm), cy + dy * (gap + arm)); fctx.stroke();
      }
    }
    fctx.fillStyle = holstered ? 'rgba(220, 245, 255, 0.72)' : headLock ? '#ffd60a' : locked ? '#ff4d4f' : col;
    fctx.beginPath(); fctx.arc(cx, cy, holstered ? 2.4 : headLock ? 3 : 2, 0, Math.PI * 2); fctx.fill();
    if (locked) {
      const r = (headLock ? 15 : 18) + Math.sin(T * 14) * 2;
      fctx.strokeStyle = headLock ? '#ffd60a' : '#ff4d4f'; fctx.lineWidth = 2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        fctx.beginPath();
        fctx.moveTo(cx + sx * r, cy + sy * (r - 6));
        fctx.lineTo(cx + sx * r, cy + sy * r);
        fctx.lineTo(cx + sx * (r - 6), cy + sy * r);
        fctx.stroke();
      }
      if (headLock && camMode === 0) {
        fctx.font = 'bold 10px Segoe UI'; fctx.textAlign = 'center'; fctx.fillStyle = '#ffd60a';
        fctx.fillText('2× CRIT', cx, cy + r + 13);
      }
    }
    // Crisp Animated FPS Hitmarker (X)!
    if (hitmarker.t > 0) {
      const a = Math.min(1, hitmarker.t / 0.14);
      const hr0 = hitmarker.crit ? 6 : 5, hr1 = hitmarker.crit ? 15 : 11;
      fctx.globalAlpha = a;
      fctx.strokeStyle = hitmarker.shielded ? '#67e8f9' : hitmarker.crit ? '#ffd60a' : '#ffffff';
      fctx.lineWidth = hitmarker.crit ? 3.2 : 2.2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        fctx.beginPath(); fctx.moveTo(cx + sx * hr0, cy + sy * hr0); fctx.lineTo(cx + sx * hr1, cy + sy * hr1); fctx.stroke();
      }
      fctx.globalAlpha = 1;
    }
    fctx.restore();
  }

  // Crisp arcade Nitro speed lines when boosting!
  if (me.mounted && me.boost && !activeStation) {
    fctx.save();
    fctx.strokeStyle = 'rgba(125, 249, 255, 0.34)';
    fctx.lineWidth = 2;
    const cx = vw / 2, cy = vh / 2, radMax = Math.hypot(cx, cy);
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2 + Math.sin(T * 18 + i) * 0.04;
      const r0 = radMax * (0.58 + ((T * 3.5 + i * 0.37) % 0.28));
      const r1 = radMax * 1.05;
      fctx.beginPath();
      fctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      fctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      fctx.stroke();
    }
    fctx.restore();
  }

  if (!activeStation) drawMinimap(vw, vh, unlocked());
  for (const c of confetti) { fctx.fillStyle = c.c; fctx.fillRect(c.x, c.y, 4 + c.r, 6 + c.r); }
}

function drawMinimap(vw, vh, U) {
  const mw = vw < 760 ? 120 : 180, s = mw / W, mh = H * s, mx = vw - mw - 12, my = vw < 760 ? 12 : vh - mh - 12;
  fctx.fillStyle = 'rgba(0,0,0,.62)'; roundRect2D(fctx, mx - 4, my - 4, mw + 8, mh + 8, 8); fctx.fill();
  for (let z = cfg.rings.length; z >= 0; z--) {
    const f = z === cfg.rings.length ? 1 : cfg.rings[z], hw = f * mw / 2, hh = f * mh / 2;
    fctx.fillStyle = MINI[z]; fctx.fillRect(mx + mw / 2 - hw, my + mh / 2 - hh, hw * 2, hh * 2);
    if (z > U) { fctx.fillStyle = 'rgba(0,0,0,.55)'; fctx.fillRect(mx + mw / 2 - hw, my + mh / 2 - hh, hw * 2, hh * 2); }
  }
  fctx.fillStyle = '#a8b0b8'; fctx.fillRect(mx + (64 - cfg.silo * 64) * s, my + (48 - cfg.silo * 48) * s, cfg.silo * W * s, cfg.silo * H * s);
  fctx.fillStyle = '#c0392b'; fctx.fillRect(mx + 62 * s, my + 43 * s, 4 * s, 3 * s);
  fctx.fillStyle = '#4b593c'; fctx.fillRect(mx + 57 * s, my + 43 * s, 3 * s, 2.5 * s);
  fctx.fillStyle = '#2c6e78'; fctx.fillRect(mx + 57 * s, my + 47 * s, 3 * s, 3 * s);
  fctx.fillStyle = '#2e7d32'; fctx.fillRect(mx + 68.5 * s, my + 47 * s, 3 * s, 3 * s);
  fctx.fillStyle = '#06b6d4'; fctx.fillRect(mx + 68.5 * s, my + 43.2 * s, 3 * s, 2.6 * s);
  // Pickups & Field Gadgets
  for (const pk of pickups.values()) {
    fctx.fillStyle = pk.type === 'clover' || pk.type === 'airdrop' ? '#4ade80' : pk.type === 'chest' ? '#ffd60a' : '#f0abfc';
    fctx.beginPath(); fctx.arc(mx + pk.x * s, my + pk.z * s, (pk.type === 'airdrop' || pk.type === 'meteorCore') ? 3.5 : 2.2, 0, 7); fctx.fill();
  }
  for (const gd of gadgets.values()) {
    fctx.fillStyle = gd.kind === 'beacon' ? '#4ade80' : '#38bdf8';
    fctx.fillRect(mx + gd.x * s - 2, my + gd.z * s - 2, 4, 4);
  }
  // Enemy & Boss blips!
  for (const en of enemies.values()) {
    if (en.isBoss) {
      fctx.fillStyle = '#ef4444'; fctx.strokeStyle = '#ffd60a'; fctx.lineWidth = 1.8;
      fctx.beginPath(); fctx.arc(mx + en.x * s, my + en.z * s, 5.2 + Math.sin(T * 8) * 1.1, 0, 7); fctx.fill(); fctx.stroke();
    } else {
      fctx.fillStyle = en.type === 'thief' || en.type === 'convoy' ? '#fbbf24' : en.type === 'alien' ? '#4ade80' : en.type === 'nightstalker' ? '#c084fc' : en.type === 'pylon' ? '#38bdf8' : '#f43f5e';
      fctx.beginPath(); fctx.arc(mx + en.x * s, my + en.z * s, (en.type === 'ufo' || en.type === 'convoy') ? 4 : 2.5, 0, 7); fctx.fill();
    }
  }
  for (const [id, o] of others) {
    const m = meta.get(id);
    const ox = mx + (o.x / C) * s, oy = my + (o.y / C) * s;
    fctx.fillStyle = (m && m.color) || o.color || '#fff';
    fctx.strokeStyle = '#fff'; fctx.lineWidth = 1.5;
    fctx.beginPath(); fctx.arc(ox, oy, 4.5, 0, 7); fctx.fill(); fctx.stroke();
    fctx.font = 'bold 9.5px Segoe UI'; fctx.textAlign = 'center';
    fctx.strokeStyle = 'rgba(0,0,0,0.9)'; fctx.lineWidth = 2.5;
    fctx.strokeText(o.name, ox, oy - 7); fctx.fillStyle = '#fff'; fctx.fillText(o.name, ox, oy - 7);
  }
  camera.getWorldDirection(tmpFwd); const cAng = Math.atan2(tmpFwd.z, tmpFwd.x), px = mx + (me.x / C) * s, py = my + (me.y / C) * s;
  fctx.fillStyle = 'rgba(255,255,255,0.22)'; fctx.beginPath(); fctx.moveTo(px, py); fctx.arc(px, py, 16, cAng - 0.45, cAng + 0.45); fctx.closePath(); fctx.fill();
  fctx.fillStyle = myColor; fctx.strokeStyle = '#fff'; fctx.lineWidth = 1.5; fctx.beginPath(); fctx.arc(px, py, 4, 0, 7); fctx.fill(); fctx.stroke();
}

// ================= animation loop =================
const timer = new THREE.Timer(); timer.connect(document);
function animate() {
  timer.update(); const dt = Math.min(0.05, timer.getDelta()); T += dt; uTimeUniform.value = T;
  if (siloCoinMesh) { siloCoinMesh.rotation.y = T * 2.2; siloCoinMesh.position.y = 4.65 + Math.sin(T * 2.8) * 0.22; }
  if (siloSign) siloSign.position.y = 5.55 + Math.sin(T * 2.8) * 0.22;
  if (wrenchMesh) wrenchMesh.rotation.y = T * 1.4;
  if (radarMesh) radarMesh.rotation.y = T * 1.1;
  if (hqGlobeMesh) hqGlobeMesh.rotation.y = T * 0.65;
  if (labHelixMesh) { labHelixMesh.rotation.y = T * 1.65; labHelixMesh.rotation.x = Math.sin(T * 1.2) * 0.35; }
  if (meteorMesh) { meteorMesh.rotation.y += dt * 0.8; meteorMesh.position.y = 0.85 + Math.sin(T * 2.5) * 0.07; }
  if (windmillBlades) windmillBlades.rotation.z -= dt * 0.85;
  if (monumentGroup && monumentGroup.visible) monumentGroup.children[1].rotation.y = T * 0.5;
  if (siloBorderMat) siloBorderMat.emissiveIntensity = (joined && localBag > 0) ? (0.45 + Math.sin(T * 6) * 0.4) : 0.15;
  if (ringGarage) ringGarage.material.opacity = 0.35 + Math.sin(T * 4) * 0.22;
  if (ringArmory) ringArmory.material.opacity = 0.35 + Math.sin(T * 4 + 0.8) * 0.22;
  if (ringHQ) ringHQ.material.opacity = 0.35 + Math.sin(T * 4 + 1.6) * 0.22;
  if (ringLab) ringLab.material.opacity = 0.35 + Math.sin(T * 4 + 2.4) * 0.22;
  if (bellPivot) { bellVel += (-bellSwing * 28 - bellVel * 2.4) * dt; bellSwing += bellVel * dt; bellPivot.rotation.x = bellSwing; }
  if (skyAtmo) {
    for (const cl of skyAtmo.clouds) {
      cl.g.position.x += cl.spd * dt;
      if (cl.g.position.x > W + 45) cl.g.position.x = -35;
    }
    if (skyMode === 'night') skyAtmo.starsMat.opacity = 0.82 + Math.sin(T * 2.4) * 0.14;
  }
  if (motes) {
    const isNight = skyMode === 'night', isSunset = skyMode === 'sunset';
    for (let i = 0; i < motes.count; i++) {
      const m = motes.data[i];
      const wx = m.ox + Math.sin(T * m.spd + m.ph) * 2.4;
      const wz = m.oz + Math.cos(T * m.spd * 0.85 + m.ph) * 2.4;
      const wy = m.oy + Math.sin(T * 1.9 + m.ph * 1.7) * 0.45;
      const pulse = (isNight || isSunset) ? (0.65 + 0.65 * Math.sin(T * 4.2 + m.ph)) : 0.65;
      tmpDummy.position.set(wx, wy, wz); tmpDummy.rotation.set(T + m.ph, T * 0.7, 0); tmpDummy.scale.setScalar(pulse); tmpDummy.updateMatrix();
      motes.mesh.setMatrixAt(i, tmpDummy.matrix);
    }
    motes.mesh.instanceMatrix.needsUpdate = true;
  }
  if (muzzleFlashT > 0) {
    muzzleFlashT = Math.max(0, muzzleFlashT - dt);
    const f = muzzleFlashT / 0.055;
    muzzleLight.intensity = 9 * f;
    muzzleFlashMesh.scale.multiplyScalar(0.84);
    if (muzzleFlashT <= 0) { muzzleFlashMesh.visible = false; muzzleLight.intensity = 0; }
  }

  if (sunRays) sunRays.update(T, sunOff, skyMode, gfxQual !== 'low');
  const pLook = (joined && me) ? tmpVec.set(me.x / C, 0, me.y / C) : null;
  const nearGus = joined && me && Math.hypot(me.x / C - 60.5, me.y / C - 48.6) < 4.8;
  const nearRex = joined && me && Math.hypot(me.x / C - 60.3, me.y / C - 44.5) < 4.8;
  const nearFlora = joined && me && Math.hypot(me.x / C - 67.5, me.y / C - 48.6) < 4.8;
  const nearSprout = joined && me && Math.hypot(me.x / C - 67.5, me.y / C - 44.6) < 4.8;
  const nearBarnaby = joined && me && Math.hypot(me.x / C - 62.2, me.y / C - 46.8) < 5.5;
  animateChar(npcGus, (nearGus || activeStation === 'garage' || cine) ? 'wave' : 'idle', 0, dt, nearGus ? pLook : null);
  animateChar(npcRex, 'idle', 0, dt, nearRex ? pLook : null);
  animateChar(npcFlora, (nearFlora || activeStation === 'hq') ? 'wave' : 'idle', 0, dt, nearFlora ? pLook : null);
  animateChar(npcSprout, (nearSprout || activeStation === 'lab') ? 'wave' : 'idle', 0, dt, nearSprout ? pLook : null);
  animateChar(npcBarnaby, ((nearBarnaby && localBag > 0) || activeStation === 'barnaby') ? 'wave' : 'idle', 0, dt, nearBarnaby ? pLook : null);

  if (cine) {
    if (fpHands) fpHands.root.visible = false;
    if (cockpit) cockpit.group.visible = false;
    if (Math.abs(camera.fov - 50) > 0.2) { camera.fov = lerp(camera.fov, 50, Math.min(1, dt * 8)); camera.updateProjectionMatrix(); }
    setAudioMood({ combat: 0, shop: false, cutscene: true }); updateEngineAudio(0, false, false, 0); tickCutscene(dt); if (joined && you) syncActorsAndEnemies(dt, you.stats, 0);
  } else if (joined && cutAt && you) update(dt);
  else {
    if (fpHands) fpHands.root.visible = false;
    if (cockpit) cockpit.group.visible = false;
    if (Math.abs(camera.fov - 50) > 0.2) { camera.fov = 50; camera.updateProjectionMatrix(); }
    const a = T * 0.16; camera.position.set(W / 2 + Math.cos(a) * 19, 11.5, H / 2 + Math.sin(a) * 19);
    camera.lookAt(W / 2, 1.5, H / 2); sun.position.set(W / 2 + sunOff[0], sunOff[1], H / 2 + sunOff[2]); sun.target.position.set(W / 2, 0, H / 2); sun.target.updateMatrixWorld();
  }
  tickGrass(); tickBullets(dt); tickParticles(dt); tickShockwaves(dt);
  if (composer && ((bloomPass && bloomPass.enabled) || (gradePass && gradePass.enabled))) composer.render(); else renderer.render(scene, camera);
  renderFX();
}
renderer.setAnimationLoop(animate);
