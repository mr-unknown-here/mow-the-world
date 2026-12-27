'use strict';
// Mow The World – zero-dependency multiplayer server (HTTP + WebSocket)
// Full 5-Act Co-op Expansion: 5 Biomes, 4 Multi-Phase Bosses, Final Siege, Prestige,
// Combo Fever, Buried Loot & Meteor Gems, Auto Day/Night 2x Cycle, World Events,
// 8 Weapons, Active Car Skills, Companion Drones, Deployable Field Gadgets & Quests.

const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const PORT = +process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const SAVE = process.env.SAVE_PATH || path.join(__dirname, 'save.json');

// ---------------- game config (sent to clients) ----------------
const CFG = {
  W: 128, H: 96, CELL: 20, silo: 0.12, fertBoost: 0.4,
  rings: [0.32, 0.50, 0.68, 0.84],
  zones: [
    { name: 'Backyard',       value: 1,  regrow: 15 },
    { name: 'Golden Fields',  value: 4,  regrow: 24 },
    { name: 'Crystal Meadow', value: 15, regrow: 32 },
    { name: 'Ember Crater',   value: 35, regrow: 40 },
    { name: 'Rainbow Wilds',  value: 80, regrow: 50 }
  ],
  projects: [
    { id: 'z1',  icon: '🌾', name: 'Act 1: Open Golden Fields',  desc: 'Fund the gate & defeat Bandit King Rusted-Rig! Golden grass pays 4×.', cost: 1500,   boss: 'boss_bandit',    bossName: 'Bandit King Rusted-Rig' },
    { id: 'f1',  icon: '🧪', name: 'Super-Soil I',               desc: 'Bio-sprinklers make all valley grass regrow 40% faster.', cost: 5000 },
    { id: 'z2',  icon: '💠', name: 'Act 2: Open Crystal Meadow', desc: 'Fund & defeat Rogue Harvester Goliath! Shatter cryo-crystals & earn 15×.', cost: 14000,  boss: 'boss_goliath',   bossName: 'Rogue Harvester Goliath' },
    { id: 'f2',  icon: '🧪', name: 'Super-Soil II',              desc: 'Overclocked growth domes add another +40% regrowth speed.', cost: 32000 },
    { id: 'z3',  icon: '🌋', name: 'Act 3: Open Ember Crater',   desc: 'Fund & defeat Dreadnought UFO (destroy its Shield Pylons!). Volcanic turf pays 35×.', cost: 70000,  boss: 'boss_dread',     bossName: "Commander Zorg's Dreadnought" },
    { id: 'f3',  icon: '🧪', name: 'Super-Soil III',             desc: 'Geothermal nutrient veins boost grass regrowth another +40%.', cost: 140000 },
    { id: 'z4',  icon: '🌈', name: 'Act 4: Open Rainbow Wilds',  desc: 'Fund & defeat Cosmic Vine Leviathan! Prismatic turf pays a massive 80×.', cost: 280000, boss: 'boss_leviathan', bossName: 'Cosmic Vine Leviathan' },
    { id: 'win', icon: '🌍', name: 'Finale: The World Mower',    desc: 'Trigger the 90s Final Mothership Siege & construct the legendary World Mower!', cost: 650000, siege: true }
  ],
  upgrades: {
    blade:  { name: 'Harvester Blade',      icon: '🔪', desc: 'Cut a wider swath',                           base: 15,  mult: 1.72, max: 14 },
    engine: { name: 'V8 Engine & Nitro',    icon: '⚡', desc: 'Higher top speed & stronger [Shift] nitro',   base: 20,  mult: 1.68, max: 12 },
    bag:    { name: 'Cargo Hopper',         icon: '🧺', desc: 'Carry more clippings per run',                base: 25,  mult: 1.64, max: 16 },
    value:  { name: 'Precision Mulcher',    icon: '💎', desc: 'Clippings sell for more coins',               base: 80,  mult: 1.95, max: 14 },
    armor:  { name: 'Chassis & Spiked Ram', icon: '🛡️', desc: 'Evolves your 3D car, max Shield & ram damage', base: 60,  mult: 1.82, max: 10 },
    turret: { name: 'Roof Auto-Turret',     icon: '🤖', desc: 'Auto-aiming rooftop gun on your car',         base: 180, mult: 1.9,  max: 10 }
  },
  weapons: {
    pistol:  { name: 'Ranch Blaster',         icon: '🔫', desc: 'Reliable rapid sidearm (Free starter!)',        unlockCost: 0,     gemCost: 0,  base: 40,   mult: 1.72, max: 10, dmg: 18,  cd: 260, spd: 38, pellets: 1, spread: 0.02, splash: 0,   life: 1.3, mag: 12, reload: 1150 },
    shotgun: { name: 'Turf Scattergun',       icon: '💥', desc: '5-pellet close-range bandit shredder',          unlockCost: 120,   gemCost: 0,  base: 90,   mult: 1.78, max: 10, dmg: 13,  cd: 620, spd: 32, pellets: 5, spread: 0.16, splash: 0,   life: 0.9, mag: 6,  reload: 1650 },
    rifle:   { name: 'Pulse Rifle',           icon: '⚡', desc: 'High-velocity full-auto laser carbine',         unlockCost: 420,   gemCost: 0,  base: 220,  mult: 1.82, max: 10, dmg: 22,  cd: 125, spd: 48, pellets: 1, spread: 0.03, splash: 0,   life: 1.2, mag: 30, reload: 1550 },
    plasma:  { name: 'Alien Plasma Cannon',   icon: '☄️', desc: 'Explosive splash orbs that melt UFOs',          unlockCost: 1500,  gemCost: 0,  base: 600,  mult: 1.9,  max: 10, dmg: 78,  cd: 780, spd: 28, pellets: 1, spread: 0.01, splash: 2.8, life: 1.5, mag: 8,  reload: 1850 },
    flamer:  { name: 'Blaze Flamethrower',    icon: '🔥', desc: 'Rapid fiery torrent that scorches swarms',      unlockCost: 900,   gemCost: 0,  base: 380,  mult: 1.82, max: 10, dmg: 15,  cd: 85,  spd: 24, pellets: 2, spread: 0.18, splash: 1.4, life: 0.44, mag: 45, reload: 1700 },
    cryo:    { name: 'Cryo Freeze Ray',       icon: '❄️', desc: 'Chilling frost beam that slows & freezes foes', unlockCost: 3200,  gemCost: 4,  base: 900,  mult: 1.88, max: 10, dmg: 32,  cd: 210, spd: 42, pellets: 1, spread: 0.02, splash: 1.2, life: 1.2, freeze: 2.6, mag: 20, reload: 1500 },
    railgun: { name: 'Hyper Railgun',         icon: '🌩️', desc: 'Piercing supersonic bolt — melts boss armor',   unlockCost: 8500,  gemCost: 10, base: 1800, mult: 1.92, max: 10, dmg: 155, cd: 740, spd: 82, pellets: 1, spread: 0.004, splash: 0, life: 1.1, pierce: true, mag: 5, reload: 1950 },
    rocket:  { name: 'Swarm Rocket Launcher', icon: '🚀', desc: 'Homing high-explosive missiles with huge blast', unlockCost: 22000, gemCost: 20, base: 3400, mult: 1.95, max: 10, dmg: 210, cd: 860, spd: 30, pellets: 1, spread: 0.03, splash: 3.8, life: 1.8, homing: true, mag: 4, reload: 2100 }
  },
  skills: {
    magnet:  { name: 'Turbo Vacuum Vortex', icon: '🧲', desc: 'Pulls all nearby loot & instantly mows a huge vortex!', gemBase: 3, coinBase: 250, max: 5, cd: 14000 },
    emp:     { name: 'EMP Shockwave Nova',  icon: '⚡', desc: 'Blasts & stuns all nearby enemies & mines for 3.5s!',   gemBase: 5, coinBase: 600, max: 5, cd: 16000 },
    orbital: { name: 'Orbital Turf Laser',  icon: '🛰️', desc: 'Sky-to-ground beam vaporizes foes & mows a crater!',    gemBase: 8, coinBase: 1800, max: 5, cd: 22000 }
  },
  drones: {
    harvest: { name: 'Harvester Hover-Drone', icon: '🛸', desc: 'Orbits your car & automatically mows nearby grass!',  gemBase: 4, coinBase: 400, max: 5 },
    laser:   { name: 'Laser Escort Drone',    icon: '🤖', desc: 'Orbits your car & zaps Thieves, Aliens & Bosses!',    gemBase: 5, coinBase: 750, max: 5 }
  },
  gadgets: {
    turret: { name: 'Field Sentry Turret', icon: '🏰', desc: 'Deployable 3D field gun (2 min, max 3)',  gemCost: 3, max: 3, dur: 120000 },
    beacon: { name: 'Co-op Repair Beacon', icon: '💚', desc: 'Heals all nearby crew shields (2 min)',   gemCost: 2, max: 2, dur: 120000 }
  },
  hats: {
    cap:    { name: 'Rookie Cap',    icon: '🧢', gemCost: 0 },
    cowboy: { name: 'Ranch Stetson', icon: '🤠', gemCost: 4 },
    crown:  { name: 'Golden Crown',  icon: '👑', gemCost: 12 },
    astro:  { name: 'Astro Helmet',  icon: '👨‍🚀', gemCost: 18 },
    wizard: { name: 'Turf Wizard',   icon: '🧙', gemCost: 25 }
  },
  trails: {
    none:    { name: 'Stock Exhaust',  icon: '💨', gemCost: 0 },
    flame:   { name: 'Blaze Sparks',   icon: '🔥', gemCost: 5 },
    neon:    { name: 'Cyber Cyan',     icon: '⚡', gemCost: 10 },
    rainbow: { name: 'Prism Rainbow',  icon: '🌈', gemCost: 18 },
    cosmic:  { name: 'Cosmic Plasma',  icon: '☄️', gemCost: 28 }
  }
};

const { W, H, CELL } = CFG;
const UPK = Object.keys(CFG.upgrades);
const WPK = Object.keys(CFG.weapons);
const SKILLK = Object.keys(CFG.skills);
const DRONEK = Object.keys(CFG.drones);
const HATK = Object.keys(CFG.hats);
const TRAILK = Object.keys(CFG.trails);
const ENEMY_TYPES = [
  'thief', 'alien', 'ufo', 'nightstalker', 'convoy', 'pylon', 'mine',
  'boss_bandit', 'boss_goliath', 'boss_dread', 'boss_leviathan'
];
const PICKUP_TYPES = ['chest', 'clover', 'shard', 'cryo', 'airdrop', 'meteorCore'];
const BUFF_KINDS = ['magnet', 'rapid', 'shield'];

const effect = {
  blade:  l => 1.2 + 0.38 * l,
  engine: l => 150 + 21 * l,
  bag:    l => Math.floor(30 * Math.pow(1.44, l)),
  value:  l => 1 + 0.25 * l,
  armor:  l => 100 + 38 * l,
  turret: l => l
};
const fmtEff = {
  blade:  v => v.toFixed(1) + ' tiles',
  engine: v => v + ' speed',
  bag:    v => v + ' clips',
  value:  v => '×' + v.toFixed(2),
  armor:  v => v + ' HP',
  turret: v => v === 0 ? 'None' : `Lv ${v} Auto-Gun`
};
const upCost = (k, l) => Math.round(CFG.upgrades[k].base * Math.pow(CFG.upgrades[k].mult, l));
const gunUpCost = (k, lvl) => lvl === 0 ? CFG.weapons[k].unlockCost : Math.round(CFG.weapons[k].base * Math.pow(CFG.weapons[k].mult, lvl - 1));
const gunGemCost = (k, lvl) => lvl === 0 ? (CFG.weapons[k].gemCost || 0) : 0;
const gunDmg = (k, lvl, prestige = 0) => Math.round(CFG.weapons[k].dmg * (1 + 0.28 * Math.max(0, lvl - 1)) * (1 + 0.2 * prestige));
const labCoinCost = (spec, lvl) => Math.round(spec.coinBase * Math.pow(2.1, lvl));
const labGemCost = (spec, lvl) => Math.round(spec.gemBase * (lvl + 1));
const maxHp = p => effect.armor(p.up.armor || 0);
const prestigeMult = p => 1 + 0.5 * (p.prestige || 0);

function carTier(p) {
  const u = p.up;
  const tot = (u.blade || 0) + (u.engine || 0) + (u.bag || 0) + (u.value || 0) + (u.armor || 0) + (u.turret || 0);
  if ((u.armor || 0) >= 5 || tot >= 16) return 3;
  if ((u.armor || 0) >= 3 || tot >= 9) return 2;
  if ((u.armor || 0) >= 1 || tot >= 3) return 1;
  return 0;
}

function ringOf(m) {
  if (m < CFG.silo) return -1;
  for (let i = 0; i < CFG.rings.length; i++) if (m < CFG.rings[i]) return i;
  return CFG.rings.length;
}
const zoneIdx = new Int8Array(W * H);
for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
  const m = Math.max(Math.abs(cx + 0.5 - W / 2) / (W / 2), Math.abs(cy + 0.5 - H / 2) / (H / 2));
  zoneIdx[cy * W + cx] = ringOf(m);
}
const pointM = (x, y) => Math.max(Math.abs(x - W * CELL / 2) / (W * CELL / 2), Math.abs(y - H * CELL / 2) / (H * CELL / 2));
const pointZone = (x, y) => Math.max(0, ringOf(pointM(x, y)));
const inSafePlaza = (x, y) => pointM(x, y) <= CFG.silo + 0.045;

// ---------------- Auto Day/Night Cycle (240s: 120s Day -> 30s Sunset -> 90s Night 2x!) ----------------
function skyInfo(r, now) {
  const sec = ((now - r.clockStart) / 1000) % 240;
  if (sec < 120) return { idx: 0, name: 'day',    left: Math.ceil(120 - sec), mult: 1.0 };
  if (sec < 150) return { idx: 1, name: 'sunset', left: Math.ceil(150 - sec), mult: 1.25 };
  return { idx: 2, name: 'night', left: Math.ceil(240 - sec), mult: 2.0 };
}

// ---------------- Quests / Bounty Generator ----------------
let nextQuestSeq = 1;
function makeQuest(tier, avoidKinds = []) {
  const pool = [
    { kind: 'mow',    title: g => `Mow ${g} grass tiles`,           goal: Math.round((45 + tier * 35) / 5) * 5, coinR: 60 + tier * 95,  gemR: 1 + Math.floor(tier / 2) },
    { kind: 'loot',   title: g => `Uncover ${g} buried finds`,      goal: 1 + Math.min(4, Math.floor(tier / 2)), coinR: 90 + tier * 110, gemR: 2 + Math.floor(tier / 2) },
    { kind: 'kill',   title: g => `Defeat ${g} raiders or aliens`,  goal: 2 + Math.min(8, tier),                coinR: 110 + tier * 130, gemR: 2 + Math.floor(tier / 2) },
    { kind: 'fever',  title: () => `Ignite 🔥 Fever Overdrive`,     goal: 1,                                    coinR: 120 + tier * 140, gemR: 2 + Math.floor(tier / 2) },
    { kind: 'sell',   title: g => `Sell ${g} full hauls at Barn`,   goal: 1 + Math.min(3, Math.floor(tier / 2)), coinR: 80 + tier * 100,  gemR: 1 + Math.floor(tier / 3) },
    { kind: 'donate', title: g => `Donate 💰${g} to Co-op HQ`,      goal: Math.round((80 + tier * 120) / 10) * 10, coinR: 90 + tier * 110, gemR: 2 + Math.floor(tier / 2) },
    { kind: 'night',  title: g => `Mow ${g} tiles during 🌙 Night`, goal: Math.round((30 + tier * 20) / 5) * 5, coinR: 150 + tier * 160, gemR: 3 + Math.floor(tier / 2) }
  ];
  const filtered = pool.filter(q => !avoidKinds.includes(q.kind));
  const pick = filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
  return { id: nextQuestSeq++, kind: pick.kind, title: pick.title(pick.goal), prog: 0, goal: pick.goal, coinR: pick.coinR, gemR: pick.gemR };
}

function advanceQuest(r, p, kind, delta = 1) {
  if (!p.quests || !p.quests.length) return;
  let dirtyQ = false;
  for (let i = 0; i < p.quests.length; i++) {
    const q = p.quests[i];
    if (q.kind !== kind) continue;
    q.prog = Math.min(q.goal, q.prog + delta);
    dirtyQ = true;
    if (q.prog >= q.goal) {
      const cAmt = Math.round(q.coinR * prestigeMult(p));
      const gAmt = Math.max(1, Math.round(q.gemR * prestigeMult(p)));
      p.coins += cAmt; p.earned += cAmt; p.gems = (p.gems || 0) + gAmt;
      p.qDone = (p.qDone || 0) + 1;
      if (p.conn) p.conn.send({ t: 'fx', k: 'quest', title: q.title, coins: cAmt, gems: gAmt });
      const avoid = p.quests.filter((_, idx) => idx !== i).map(x => x.kind);
      p.quests[i] = makeQuest(Math.min(12, Math.floor((p.qDone || 0) / 2) + unlocked(r)), avoid);
      dirty = true;
    }
  }
  if (dirtyQ && p.conn) p.conn.send(youMsg(p));
}

// ---------------- rooms & players ----------------
const rooms = new Map();
let nextId = 1;
const PALETTE = ['#ff4d4d', '#ff9f1c', '#ffd60a', '#4cd964', '#2ec4b6', '#3a86ff', '#8338ec', '#ff006e', '#ffffff', '#8d6e63'];

function newRoom(code) {
  const now = Date.now();
  return {
    code, cutAt: new Float64Array(W * H), players: new Map(), conns: new Set(),
    pendingCuts: [], pendingRegrow: [],
    enemies: new Map(), bullets: [], newShots: [], nextEnemyId: 1,
    pickups: new Map(), nextPickupId: 1,
    gadgets: new Map(), nextGadgetId: 1,
    hazards: [], nextHazardId: 1, nextHazardAt: now + 6000,
    clockStart: now,
    event: null, nextEventAt: now + 135000,
    siege: null,
    firstJoinAt: 0, nextSpawnAt: 0, nextWaveAt: 0, waveCount: 0,
    team: { donated: {}, done: [], totalCut: 0, won: false, activeBossProj: null }
  };
}
function getRoom(code) { let r = rooms.get(code); if (!r) { r = newRoom(code); rooms.set(code, r); } return r; }
const unlocked = r => r.team.done.filter(d => d[0] === 'z').length;
const fert = r => r.team.done.filter(d => d[0] === 'f').length;
const regrowMs = (r, z) => CFG.zones[z].regrow * 1000 / (1 + CFG.fertBoost * fert(r));

function stats(p, now = Date.now()) {
  const u = p.up;
  const fever = p.feverUntil && now < p.feverUntil;
  const sup = p.buff && p.buff.kind === 'super' && now < p.buff.until;
  return {
    radius: effect.blade(u.blade || 0) * (fever ? 1.3 : 1.0) * (sup ? 1.35 : 1.0),
    speed:  effect.engine(u.engine || 0) * (fever ? 1.32 : 1.0) * (sup ? 1.25 : 1.0),
    cap:    effect.bag(u.bag || 0),
    mult:   effect.value(u.value || 0) * prestigeMult(p),
    maxHp:  effect.armor(u.armor || 0),
    turret: u.turret || 0
  };
}

function ensurePlayerDefaults(p) {
  p.up = Object.assign({ blade: 0, engine: 0, bag: 0, value: 0, armor: 0, turret: 0 }, p.up);
  p.guns = Object.assign({ pistol: 1, shotgun: 0, rifle: 0, plasma: 0, flamer: 0, cryo: 0, railgun: 0, rocket: 0 }, p.guns);
  if (p.gun !== 'none' && (!CFG.weapons[p.gun] || !(p.guns[p.gun] > 0))) p.gun = 'pistol';
  p.skills = Object.assign({ magnet: 0, emp: 0, orbital: 0 }, p.skills);
  if (p.activeSkill && !(p.skills[p.activeSkill] > 0)) p.activeSkill = null;
  if (!p.activeSkill) p.activeSkill = SKILLK.find(k => p.skills[k] > 0) || null;
  p.drones = Object.assign({ harvest: 0, laser: 0 }, p.drones);
  p.hats = Array.isArray(p.hats) && p.hats.length ? p.hats : ['cap'];
  if (!p.hat || !p.hats.includes(p.hat)) p.hat = 'cap';
  p.trails = Array.isArray(p.trails) && p.trails.length ? p.trails : ['none'];
  if (!p.trail || !p.trails.includes(p.trail)) p.trail = 'none';
  p.gems = p.gems || 0;
  p.prestige = p.prestige || 0;
  p.qDone = p.qDone || 0;
  if (!Array.isArray(p.quests) || p.quests.length < 3) {
    p.quests = [];
    for (let i = 0; i < 3; i++) p.quests.push(makeQuest(Math.floor(p.qDone / 2), p.quests.map(x => x.kind)));
  }
  if (p.mounted === undefined) p.mounted = true;
  if (!isFinite(p.mx) || !isFinite(p.my)) { p.mx = p.x; p.my = p.y; p.ma = p.a || 0; }
  if (!isFinite(p.hp) || p.hp <= 0) p.hp = maxHp(p);
  p.riding = 0; p.boost = false;
  p.kills = p.kills || 0;
  p.combo = p.combo || 0;
  p.feverCharge = p.feverCharge || 0;
  p.feverUntil = p.feverUntil || 0;
  p.lastCutAt = p.lastCutAt || 0;
  p.cutSinceLoot = p.cutSinceLoot || 0;
  p.buff = p.buff || null;
  p.skillCdUntil = p.skillCdUntil || 0;
}

function weaponInfoFor(p) {
  const out = {};
  for (const k of WPK) {
    const w = CFG.weapons[k], lvl = p.guns[k] || 0;
    out[k] = {
      lvl, max: w.max,
      cost: lvl >= w.max ? 0 : gunUpCost(k, lvl),
      gemCost: lvl >= w.max ? 0 : gunGemCost(k, lvl),
      dmg: lvl > 0 ? gunDmg(k, lvl, p.prestige) : gunDmg(k, 1, p.prestige),
      nxtDmg: lvl > 0 && lvl < w.max ? gunDmg(k, lvl + 1, p.prestige) : null
    };
  }
  return out;
}

function labInfoFor(p) {
  const skills = {}, drones = {};
  for (const k of SKILLK) {
    const spec = CFG.skills[k], lvl = p.skills[k] || 0;
    skills[k] = { lvl, max: spec.max, coinCost: lvl >= spec.max ? 0 : labCoinCost(spec, lvl), gemCost: lvl >= spec.max ? 0 : labGemCost(spec, lvl) };
  }
  for (const k of DRONEK) {
    const spec = CFG.drones[k], lvl = p.drones[k] || 0;
    drones[k] = { lvl, max: spec.max, coinCost: lvl >= spec.max ? 0 : labCoinCost(spec, lvl), gemCost: lvl >= spec.max ? 0 : labGemCost(spec, lvl) };
  }
  return { skills, drones };
}

function youMsg(p) {
  const now = Date.now();
  const ups = {};
  for (const k of UPK) {
    const l = p.up[k] || 0, max = CFG.upgrades[k].max;
    ups[k] = { lvl: l, max, cost: upCost(k, l), cur: fmtEff[k](effect[k](l)), nxt: l < max ? fmtEff[k](effect[k](l + 1)) : null };
  }
  const feverLeft = Math.max(0, Math.ceil((p.feverUntil - now) / 1000));
  const buffLeft = p.buff && p.buff.until > now ? Math.ceil((p.buff.until - now) / 1000) : 0;
  const skillLeft = Math.max(0, +(Math.max(0, p.skillCdUntil - now) / 1000).toFixed(1));
  return {
    t: 'you',
    you: {
      coins: Math.floor(p.coins), gems: Math.floor(p.gems || 0), prestige: p.prestige || 0,
      bag: p.bag, bagValue: Math.round(p.bagValue),
      x: p.x, y: p.y, mounted: p.mounted !== false,
      mx: Math.round(p.mx), my: Math.round(p.my), ma: +(p.ma || 0).toFixed(2),
      hp: Math.ceil(p.hp), maxHp: maxHp(p), carTier: carTier(p),
      gun: p.gun, guns: weaponInfoFor(p), riding: p.riding || 0, kills: p.kills || 0,
      combo: p.combo || 0, feverCharge: Math.round(p.feverCharge || 0), feverLeft,
      buff: buffLeft > 0 ? { kind: p.buff.kind, left: buffLeft } : null,
      activeSkill: p.activeSkill, skillLeft,
      lab: labInfoFor(p),
      hat: p.hat, hats: p.hats, trail: p.trail, trails: p.trails,
      quests: p.quests,
      stats: stats(p, now), ups
    }
  };
}

const playerList = r => [...r.players.values()].map(p => ({
  id: p.id, name: p.name, color: p.color, online: !!p.conn,
  earned: Math.floor(p.earned), donated: Math.floor(p.donated), kills: p.kills || 0,
  carTier: carTier(p), prestige: p.prestige || 0
}));
function broadcast(r, obj) { const s = JSON.stringify(obj); for (const c of r.conns) c.sendRaw(s); }
const sys = (r, m) => broadcast(r, { t: 'sys', m });

function lanUrls() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || [])
    if (a.family === 'IPv4' && !a.internal) out.push(`http://${a.address}:${PORT}`);
  return out;
}

// ---------------- pickups & buried discoveries ----------------
function spawnPickup(r, type, wx, wz, val = 0, ttl = 55000) {
  if (r.pickups.size >= 40) return null;
  const typeIdx = PICKUP_TYPES.indexOf(type);
  const pk = { id: r.nextPickupId++, type, typeIdx, x: wx, z: wz, val, expiresAt: Date.now() + ttl };
  r.pickups.set(pk.id, pk);
  return pk;
}

function collectPickup(r, p, pk, now) {
  r.pickups.delete(pk.id);
  const sky = skyInfo(r, now);
  const U = unlocked(r);
  const mult = prestigeMult(p) * (sky.idx === 2 ? 1.5 : 1);
  if (pk.type === 'chest') {
    const coins = Math.round((30 + U * 110 + (pk.val || 0)) * mult);
    const gems = 1 + (Math.random() < 0.45 ? 1 : 0) + (sky.idx === 2 ? 1 : 0);
    p.coins += coins; p.earned += coins; p.gems += gems;
    broadcast(r, { t: 'fx', k: 'pickup', pt: 'chest', wx: +pk.x.toFixed(1), wz: +pk.z.toFixed(1), id: p.id, coins, gems });
    advanceQuest(r, p, 'loot', 1);
  } else if (pk.type === 'shard' || pk.type === 'meteorCore') {
    const gems = pk.type === 'meteorCore' ? (3 + U + (sky.idx === 2 ? 2 : 0)) : (2 + Math.floor(U / 2) + (sky.idx === 2 ? 1 : 0));
    const coins = pk.type === 'meteorCore' ? Math.round((120 + U * 260) * mult) : 0;
    p.gems += gems; if (coins) { p.coins += coins; p.earned += coins; }
    broadcast(r, { t: 'fx', k: 'pickup', pt: pk.type, wx: +pk.x.toFixed(1), wz: +pk.z.toFixed(1), id: p.id, coins, gems });
    advanceQuest(r, p, 'loot', 1);
  } else if (pk.type === 'clover') {
    const kind = BUFF_KINDS[Math.floor(Math.random() * BUFF_KINDS.length)];
    p.buff = { kind, until: now + 20000 };
    if (kind === 'shield') p.hp = maxHp(p);
    broadcast(r, { t: 'fx', k: 'pickup', pt: 'clover', buff: kind, wx: +pk.x.toFixed(1), wz: +pk.z.toFixed(1), id: p.id });
    advanceQuest(r, p, 'loot', 1);
  } else if (pk.type === 'cryo') {
    const gems = 2; p.gems += gems;
    for (const e of r.enemies.values()) {
      if (Math.hypot(e.x - pk.x, e.z - pk.z) <= 10) e.frozenUntil = now + 4500;
    }
    broadcast(r, { t: 'fx', k: 'pickup', pt: 'cryo', wx: +pk.x.toFixed(1), wz: +pk.z.toFixed(1), id: p.id, gems });
    advanceQuest(r, p, 'loot', 1);
  } else if (pk.type === 'airdrop') {
    for (const ap of r.players.values()) if (ap.conn) {
      ap.buff = { kind: 'super', until: now + 25000 };
      ap.hp = maxHp(ap);
      ap.gems += 2;
      ap.conn.send(youMsg(ap));
    }
    sys(r, `📦 ${p.name} opened the Supply Airdrop! Whole crew gets 25s SUPER OVERDRIVE + 2 ☄️ Gems!`);
    broadcast(r, { t: 'fx', k: 'pickup', pt: 'airdrop', wx: +pk.x.toFixed(1), wz: +pk.z.toFixed(1), id: p.id, gems: 2 });
    advanceQuest(r, p, 'loot', 1);
  }
  if (p.conn) p.conn.send(youMsg(p));
  dirty = true;
}

// ---------------- enemy & boss helpers ----------------
function isBossType(t) { return t && t.startsWith('boss_'); }
function activeBoss(r) { for (const e of r.enemies.values()) if (e.isBoss) return e; return null; }

function spawnEnemy(r, type, x, z, extra = {}) {
  const U = unlocked(r);
  const pCount = Math.max(1, r.conns.size);
  const typeIdx = ENEMY_TYPES.indexOf(type);
  const patrolAng = Math.random() * Math.PI * 2;
  if (x === undefined || z === undefined) {
    const ringF = Math.max(CFG.silo + 0.14, Math.min(0.92, (CFG.rings[U] || 0.92) * 0.84));
    x = W / 2 + Math.cos(patrolAng) * (W / 2) * ringF;
    z = H / 2 + Math.sin(patrolAng) * (H / 2) * ringF;
    x = Math.max(3, Math.min(W - 3, x));
    z = Math.max(3, Math.min(H - 3, z));
  }
  const isBoss = isBossType(type);
  const pScale = 1 + (pCount - 1) * 0.45;
  let hp = 50;
  if (type === 'thief') hp = 45 + U * 35;
  else if (type === 'alien') hp = 68 + U * 48;
  else if (type === 'ufo') hp = 180 + U * 120;
  else if (type === 'nightstalker') hp = 115 + U * 65;
  else if (type === 'convoy') hp = Math.round((420 + U * 320) * pScale);
  else if (type === 'pylon') hp = Math.round(280 * pScale);
  else if (type === 'mine') hp = 35;
  else if (type === 'boss_bandit') hp = Math.round(1300 * pScale);
  else if (type === 'boss_goliath') hp = Math.round(3200 * pScale);
  else if (type === 'boss_dread') hp = Math.round(5800 * pScale);
  else if (type === 'boss_leviathan') hp = Math.round(10500 * pScale);

  const e = {
    id: r.nextEnemyId++, type, typeIdx, isBoss,
    bossName: extra.bossName || null, projId: extra.projId || null,
    x, z, y: (type === 'ufo' || type === 'boss_dread') ? 3.8 : 1.0,
    a: 0, hp, maxHp: hp, carry: 0,
    stealCd: 0, shootCd: 1.6 + Math.random() * 1.2, beamCd: 2.0, specialCd: 4.5,
    ramHit: new Map(), strafeDir: Math.random() < 0.5 ? 1 : -1,
    patrolAng, patrolDir: Math.random() < 0.5 ? 1 : -1, aggroUntil: 0,
    frozenUntil: 0, stunUntil: 0, phase2: false,
    ownerBossId: extra.ownerBossId || 0,
    expiresAt: extra.ttl ? Date.now() + extra.ttl : 0
  };
  r.enemies.set(e.id, e);
  if (type === 'boss_dread') spawnDreadPylons(r, e);
  return e;
}

function spawnDreadPylons(r, boss) {
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + Math.random() * 0.4;
    const px = Math.max(4, Math.min(W - 4, boss.x + Math.cos(ang) * 9.5));
    const pz = Math.max(4, Math.min(H - 4, boss.z + Math.sin(ang) * 9.5));
    spawnEnemy(r, 'pylon', px, pz, { ownerBossId: boss.id });
  }
  sys(r, '🛡️ Dreadnought Shield Pylons deployed! Split up & destroy all 3 glowing Pylons to break its shield!');
}

function bossShielded(r, e) {
  if (e.type !== 'boss_dread') return false;
  for (const oe of r.enemies.values()) if (oe.type === 'pylon' && oe.ownerBossId === e.id) return true;
  return false;
}

function summonActBoss(r, pr, isRematch = false) {
  const U = unlocked(r);
  const ringF = Math.max(CFG.silo + 0.16, Math.min(0.86, (CFG.rings[Math.min(U, CFG.rings.length - 1)] || 0.85) * 0.84));
  const ang = Math.PI * 0.5; // South of plaza so everyone sees it immediately!
  const bx = W / 2 + Math.cos(ang) * (W / 2) * ringF;
  const bz = H / 2 + Math.sin(ang) * (H / 2) * ringF;
  const b = spawnEnemy(r, pr.boss, bx, bz, { bossName: pr.bossName, projId: isRematch ? null : pr.id });
  sys(r, `👑 BOSS ALERT! ${pr.bossName} has entered the valley! Defeat it together!`);
  broadcast(r, { t: 'fx', k: 'bossSpawn', boss: pr.boss, name: pr.bossName, wx: +bx.toFixed(1), wz: +bz.toFixed(1) });
  return b;
}

function isHeadshot(e, by) {
  if (e.type === 'thief') return by >= 1.2 && by <= 2.05;
  if (e.type === 'alien' || e.type === 'nightstalker') return by >= 1.26 && by <= 2.35;
  if (e.type === 'ufo') return by >= 3.75 && by <= 5.1;
  if (e.type === 'boss_bandit') return by >= 2.15 && by <= 4.1;
  if (e.type === 'boss_goliath') return by >= 2.45 && by <= 4.3;
  if (e.type === 'boss_dread') return by >= 4.45 && by <= 6.3;
  if (e.type === 'boss_leviathan') return by >= 3.55 && by <= 6.2;
  if (e.type === 'pylon') return by >= 2.4 && by <= 4.1;
  if (e.type === 'convoy') return by >= 1.65 && by <= 3.3;
  return false;
}

function fireBullet(r, fromPlayer, ownerId, gunIdx, ox, oy, oz, dx, dy, dz, spd, dmg, splash, life, extra = {}) {
  const l = Math.hypot(dx, dy, dz) || 1;
  const vx = (dx / l) * spd, vy = (dy / l) * spd, vz = (dz / l) * spd;
  r.bullets.push({
    fromPlayer, ownerId, gunIdx, x: ox, y: oy, z: oz, vx, vy, vz, dmg, splash, life,
    freeze: extra.freeze || 0, pierce: !!extra.pierce, homing: !!extra.homing, hitIds: extra.pierce ? new Set() : null
  });
  r.newShots.push([ownerId, gunIdx, +ox.toFixed(2), +oy.toFixed(2), +oz.toFixed(2), +vx.toFixed(2), +vy.toFixed(2), +vz.toFixed(2)]);
}

function damageEnemy(r, e, dmg, ownerId, now, extra = {}) {
  if (!r.enemies.has(e.id)) return;
  if (bossShielded(r, e)) return; // Invulnerable while Shield Pylons stand!
  e.hp -= dmg;
  e.aggroUntil = now + 9000;
  if (extra.freeze) e.frozenUntil = Math.max(e.frozenUntil || 0, now + extra.freeze * 1000);
  if (extra.stun) e.stunUntil = Math.max(e.stunUntil || 0, now + extra.stun * 1000);
  // Boss 3 phase-2 shield pylons at 50% HP
  if (e.type === 'boss_dread' && !e.phase2 && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
    e.phase2 = true;
    spawnDreadPylons(r, e);
  }
  if (e.hp <= 0) awardKill(r, e, ownerId);
}

function awardKill(r, e, ownerId) {
  if (!r.enemies.has(e.id)) return;
  r.enemies.delete(e.id);
  const now = Date.now(), U = unlocked(r), sky = skyInfo(r, now);
  const nightM = sky.idx === 2 ? 2.0 : 1.0;

  let baseAmt = 25 * (1 + U);
  let gemDrop = 0;
  if (e.type === 'thief') baseAmt = 25 * (1 + U) + Math.round((e.carry || 0) * 1.25);
  else if (e.type === 'alien') baseAmt = 45 * (1 + U);
  else if (e.type === 'ufo') { baseAmt = 135 * (1 + U); gemDrop = 1; }
  else if (e.type === 'nightstalker') { baseAmt = 95 * (1 + U); gemDrop = 1; }
  else if (e.type === 'convoy') { baseAmt = 320 * (1 + U); gemDrop = 4; }
  else if (e.type === 'pylon') { baseAmt = 80 * (1 + U); gemDrop = 1; }
  else if (e.type === 'mine') { baseAmt = 10; }
  else if (e.type === 'boss_bandit') { baseAmt = 650; gemDrop = 8; }
  else if (e.type === 'boss_goliath') { baseAmt = 2400; gemDrop = 14; }
  else if (e.type === 'boss_dread') { baseAmt = 7500; gemDrop = 22; }
  else if (e.type === 'boss_leviathan') { baseAmt = 20000; gemDrop = 35; }

  const killer = r.players.get(ownerId);
  const amt = Math.round(baseAmt * nightM * (killer ? prestigeMult(killer) : 1));

  if (e.isBoss || e.type === 'convoy') {
    // Everyone online shares Boss / Convoy victory spoils + physical loot shower!
    for (const ap of r.players.values()) if (ap.conn) {
      const share = ap.id === ownerId ? amt : Math.round(amt * 0.75);
      ap.coins += share; ap.earned += share;
      ap.gems = (ap.gems || 0) + Math.round(gemDrop * prestigeMult(ap));
      if (ap.id === ownerId) ap.kills = (ap.kills || 0) + 1;
      ap.conn.send(youMsg(ap));
      advanceQuest(r, ap, 'kill', 1);
    }
    for (let k = 0; k < (e.isBoss ? 4 : 3); k++) {
      const ang = (k / 4) * Math.PI * 2;
      spawnPickup(r, k % 2 ? 'shard' : 'chest', Math.max(3, Math.min(W - 3, e.x + Math.cos(ang) * 2.8)), Math.max(3, Math.min(H - 3, e.z + Math.sin(ang) * 2.8)), Math.round(baseAmt * 0.15));
    }
    if (e.isBoss && e.projId && !r.team.done.includes(e.projId)) {
      r.team.done.push(e.projId);
      r.team.activeBossProj = null;
      const pr = CFG.projects.find(x => x.id === e.projId);
      sys(r, `🏆 ${e.bossName} DEFEATED! ${pr ? pr.name : 'New Biome'} UNLOCKED! Everyone earned +${gemDrop} ☄️ Meteor Gems!`);
      broadcast(r, { t: 'team', team: r.team });
      broadcast(r, { t: 'players', l: playerList(r) });
    } else if (e.isBoss) {
      sys(r, `🏆 ${e.bossName} defeated! Crew earned +${gemDrop} ☄️ Meteor Gems!`);
    } else {
      sys(r, `🚚 Armored Loot Convoy destroyed! Massive coin & gem piñata!`);
      if (r.event && r.event.kind === 'convoy') r.event = null;
    }
  } else if (killer) {
    killer.coins += amt; killer.earned += amt; killer.kills = (killer.kills || 0) + 1;
    if (gemDrop > 0) killer.gems = (killer.gems || 0) + gemDrop;
    if (killer.conn) killer.conn.send(youMsg(killer));
    if (e.type !== 'mine') advanceQuest(r, killer, 'kill', 1);
    // Co-op assist bonus for driver/gunner partner!
    const assist = Math.round(amt * 0.35);
    if (killer.riding) {
      const driver = r.players.get(killer.riding);
      if (driver && driver.conn) {
        driver.coins += assist; driver.earned += assist;
        driver.conn.send(youMsg(driver));
        driver.conn.send({ t: 'fx', k: 'assist', id: driver.id, amt: assist });
      }
    } else {
      for (const other of r.players.values()) {
        if (other.riding === killer.id && other.conn) {
          other.coins += assist; other.earned += assist;
          other.conn.send(youMsg(other));
          other.conn.send({ t: 'fx', k: 'assist', id: other.id, amt: assist });
        }
      }
    }
  }
  broadcast(r, { t: 'fx', k: 'kill', et: e.type, wx: +e.x.toFixed(2), wz: +e.z.toFixed(2), id: ownerId, amt, gems: gemDrop });
  dirty = true;
}

// ---------------- Dynamic World Events ----------------
function triggerWorldEvent(r, now) {
  if (r.event || r.siege || activeBoss(r)) return;
  const U = unlocked(r);
  const kinds = ['meteor', 'convoy', 'airdrop', 'ufo_surge'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const ringF = Math.max(CFG.silo + 0.14, Math.min(0.88, (CFG.rings[U] || 0.88) * 0.82));

  if (kind === 'meteor') {
    r.event = { kind, title: '☄️ METEOR SHOWER — Race for Meteor Gems!', endsAt: now + 45000 };
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2, rf = CFG.silo + 0.08 + Math.random() * (ringF - CFG.silo);
      const wx = Math.max(3, Math.min(W - 3, W / 2 + Math.cos(a) * (W / 2) * rf));
      const wz = Math.max(3, Math.min(H - 3, H / 2 + Math.sin(a) * (H / 2) * rf));
      spawnPickup(r, 'meteorCore', wx, wz, 0, 48000);
    }
    sys(r, '☄️ METEOR SHOWER! 6 glowing Meteor Cores crashed into the fields — grab them for Meteor Gems!');
  } else if (kind === 'convoy') {
    r.event = { kind, title: '🚚 ARMORED LOOT CONVOY — Ambush for Piñata!', endsAt: now + 42000 };
    const a = Math.random() * Math.PI * 2;
    const wx = W / 2 + Math.cos(a) * (W / 2) * ringF, wz = H / 2 + Math.sin(a) * (H / 2) * ringF;
    spawnEnemy(r, 'convoy', wx, wz, { ttl: 43000 });
    sys(r, '🚚 ARMORED BANDIT CONVOY spotted! Ambush it together before it escapes!');
  } else if (kind === 'airdrop') {
    const a = Math.random() * Math.PI * 2, rf = CFG.silo + 0.12 + Math.random() * (ringF - CFG.silo);
    const wx = Math.max(4, Math.min(W - 4, W / 2 + Math.cos(a) * (W / 2) * rf));
    const wz = Math.max(4, Math.min(H - 4, H / 2 + Math.sin(a) * (H / 2) * rf));
    r.event = { kind, title: '📦 SUPPLY AIRDROP — Grab for Team Super Overdrive!', endsAt: now + 40000, wx: +wx.toFixed(1), wz: +wz.toFixed(1) };
    spawnPickup(r, 'airdrop', wx, wz, 0, 42000);
    sys(r, '📦 SUPPLY AIRDROP landed in the fields! First player there powers up the whole crew!');
  } else {
    r.event = { kind, title: '🛸 ALIEN REGROWTH SURGE — Shoot Down the Saucers!', endsAt: now + 45000 };
    spawnEnemy(r, 'ufo'); spawnEnemy(r, 'ufo'); spawnEnemy(r, 'nightstalker');
    sys(r, '🛸 ALIEN REGROWTH SURGE! Two UFOs & a Night-Stalker descended on the fields!');
  }
  broadcast(r, { t: 'fx', k: 'event', kind, title: r.event.title });
}

// ---------------- messages ----------------
function onMessage(conn, raw) {
  let m; try { m = JSON.parse(raw); } catch { return; }
  if (!m || typeof m.t !== 'string') return;
  if (m.t === 'join') return join(conn, m);
  const p = conn.player, r = conn.room;
  if (!p || !r) return;
  const now = Date.now();
  switch (m.t) {
    case 'pos': {
      const x = +m.x, y = +m.y, a = +m.a;
      if (!isFinite(x) || !isFinite(y)) return;
      if (x < 0 || y < 0 || x > W * CELL || y > H * CELL) return;
      if (pointZone(x, y) > unlocked(r)) return;
      p.a = isFinite(a) ? a : 0;
      p.boost = !!m.boost;
      p.jy = isFinite(+m.jy) ? Math.max(0, Math.min(4, +m.jy)) : 0;
      if (m.mounted !== undefined) p.mounted = !!m.mounted;
      if (p.mounted !== false) {
        p.riding = 0; p.x = x; p.y = y; p.mx = x; p.my = y; p.ma = p.a;
      } else if (p.riding) {
        const drv = r.players.get(p.riding);
        if (!drv || !drv.conn) { p.riding = 0; p.x = x; p.y = y; }
        else { p.x = drv.mx; p.y = drv.my; }
      } else {
        p.x = x; p.y = y;
        const mx = +m.mx, my = +m.my, ma = +m.ma;
        if (isFinite(mx) && isFinite(my) && mx >= 0 && my >= 0 && mx <= W * CELL && my <= H * CELL && pointZone(mx, my) <= unlocked(r)) {
          p.mx = mx; p.my = my; p.ma = isFinite(ma) ? ma : p.ma;
        }
      }
      break;
    }
    case 'cut': {
      if (!Array.isArray(m.c)) return;
      const st = stats(p, now), U = unlocked(r), sky = skyInfo(r, now);
      const maxD = (st.radius + 3.2) * CELL, fix = [];
      let cutCount = 0;
      const isFever = p.feverUntil > now;
      const comboMult = 1 + Math.min(2.0, (p.combo || 0) * 0.015);
      const valMult = st.mult * (isFever ? 2.0 : 1.0) * sky.mult * comboMult;
      for (const idx of m.c.slice(0, 600)) {
        if (!Number.isInteger(idx) || idx < 0 || idx >= W * H) continue;
        const z = zoneIdx[idx], cx = idx % W, cy = (idx / W) | 0;
        const dx = (cx + 0.5) * CELL - p.x, dy = (cy + 0.5) * CELL - p.y;
        const ok = p.mounted !== false && !p.riding && z >= 0 && z <= U && dx * dx + dy * dy <= maxD * maxD &&
          now - r.cutAt[idx] >= regrowMs(r, z) * 0.85 && p.bag < st.cap;
        if (!ok) { fix.push([idx, r.cutAt[idx]]); continue; }
        r.cutAt[idx] = now; r.pendingCuts.push(idx);
        p.bag++;
        // Keep exact 1-coin base on first Backyard cuts with 0 combo for predictable starter & mp_test
        const baseVal = CFG.zones[z].value * (p.combo < 5 && sky.idx === 0 && !isFever && p.prestige === 0 ? st.mult : valMult);
        p.bagValue += baseVal;
        r.team.totalCut++; cutCount++; p.cutSinceLoot = (p.cutSinceLoot || 0) + 1;
        // Buried Loot discovery inside tall grass!
        if (p.cutSinceLoot >= 45 || (p.cutSinceLoot >= 14 && Math.random() < 0.022)) {
          p.cutSinceLoot = 0;
          const rv = Math.random();
          const pt = (z === 2 && rv < 0.35) ? 'cryo' : rv < 0.45 ? 'chest' : rv < 0.78 ? 'clover' : 'shard';
          spawnPickup(r, pt, cx + 0.5, cy + 0.5, z * 45);
        }
      }
      if (cutCount > 0) {
        p.combo = (now - (p.lastCutAt || 0) < 3200) ? Math.min(150, (p.combo || 0) + cutCount) : cutCount;
        p.lastCutAt = now;
        if (!isFever) {
          p.feverCharge = Math.min(100, (p.feverCharge || 0) + cutCount * 1.35);
          if (p.feverCharge >= 100) {
            p.feverCharge = 0; p.feverUntil = now + 15000;
            broadcast(r, { t: 'fx', k: 'fever', id: p.id, n: p.name });
            advanceQuest(r, p, 'fever', 1);
          }
        }
        advanceQuest(r, p, 'mow', cutCount);
        if (sky.idx === 2) advanceQuest(r, p, 'night', cutCount);
      }
      if (fix.length) conn.send({ t: 'fix', c: fix });
      if (cutCount > 0 || fix.length) conn.send(youMsg(p));
      break;
    }
    case 'sell': {
      if (p.bag <= 0 || (pointM(p.x, p.y) > CFG.silo + 0.04 && pointM(p.mx, p.my) > CFG.silo + 0.04)) return;
      const wasFull = p.bag >= stats(p, now).cap * 0.85;
      const amt = Math.round(p.bagValue);
      p.coins += amt; p.earned += amt; p.bag = 0; p.bagValue = 0;
      conn.send(youMsg(p));
      broadcast(r, { t: 'fx', k: 'sell', id: p.id, amt });
      if (wasFull) advanceQuest(r, p, 'sell', 1);
      dirty = true;
      break;
    }
    case 'horn': {
      if (now - (p.lastHorn || 0) < 600) return;
      p.lastHorn = now;
      broadcast(r, { t: 'fx', k: 'horn', id: p.id });
      break;
    }
    case 'bell': {
      if (now - (p.lastBell || 0) < 1500) return;
      p.lastBell = now;
      broadcast(r, { t: 'fx', k: 'bell', id: p.id, n: p.name });
      break;
    }
    case 'callWave': {
      if (now - (r.lastCallWave || 0) < 15000) return;
      r.lastCallWave = now;
      const U = unlocked(r);
      spawnEnemy(r, 'thief');
      spawnEnemy(r, 'alien');
      if (U >= 1) spawnEnemy(r, 'ufo');
      sys(r, '🎯 ' + p.name + ' summoned a Bounty Wave! Hunt them down for bonus coins!');
      broadcast(r, { t: 'fx', k: 'raid', kind: 'bounty' });
      break;
    }
    case 'summonBoss': {
      if (activeBoss(r)) return;
      if (now - (r.lastBossCall || 0) < 30000) return;
      const pr = CFG.projects.find(x => x.id === m.id && x.boss);
      if (!pr) return;
      // Allow re-fighting defeated bosses OR re-summoning active unpaid-boss project
      const canFight = r.team.done.includes(pr.id) || r.team.activeBossProj === pr.id;
      if (!canFight) return;
      r.lastBossCall = now;
      summonActBoss(r, pr, r.team.done.includes(pr.id));
      break;
    }
    case 'buy': {
      const k = m.k; if (!UPK.includes(k)) return;
      const l = p.up[k] || 0, cost = upCost(k, l);
      if (l >= CFG.upgrades[k].max || p.coins < cost) return;
      p.coins -= cost; p.up[k] = l + 1;
      if (k === 'armor') p.hp = maxHp(p);
      conn.send(youMsg(p)); dirty = true;
      break;
    }
    case 'buyGun': {
      const k = m.k; if (!WPK.includes(k)) return;
      const w = CFG.weapons[k], lvl = p.guns[k] || 0;
      if (lvl >= w.max) return;
      const cost = gunUpCost(k, lvl), gCost = gunGemCost(k, lvl);
      if (p.coins < cost || (p.gems || 0) < gCost) return;
      p.coins -= cost; p.gems = (p.gems || 0) - gCost;
      p.guns[k] = lvl + 1;
      if (lvl === 0) p.gun = k;
      conn.send(youMsg(p)); dirty = true;
      break;
    }
    case 'equip': {
      const k = m.k;
      if (k === 'none') { p.gun = 'none'; conn.send(youMsg(p)); dirty = true; break; }
      if (!WPK.includes(k) || !(p.guns[k] > 0)) return;
      p.gun = k; conn.send(youMsg(p)); dirty = true;
      break;
    }
    case 'buySkill': {
      const k = m.k; if (!SKILLK.includes(k)) return;
      const spec = CFG.skills[k], lvl = p.skills[k] || 0;
      if (lvl >= spec.max) return;
      const cc = labCoinCost(spec, lvl), gc = labGemCost(spec, lvl);
      if (p.coins < cc || (p.gems || 0) < gc) return;
      p.coins -= cc; p.gems -= gc; p.skills[k] = lvl + 1;
      if (lvl === 0) p.activeSkill = k;
      conn.send(youMsg(p)); dirty = true;
      break;
    }
    case 'equipSkill': {
      const k = m.k; if (!SKILLK.includes(k) || !(p.skills[k] > 0)) return;
      p.activeSkill = k; conn.send(youMsg(p));
      break;
    }
    case 'buyDrone': {
      const k = m.k; if (!DRONEK.includes(k)) return;
      const spec = CFG.drones[k], lvl = p.drones[k] || 0;
      if (lvl >= spec.max) return;
      const cc = labCoinCost(spec, lvl), gc = labGemCost(spec, lvl);
      if (p.coins < cc || (p.gems || 0) < gc) return;
      p.coins -= cc; p.gems -= gc; p.drones[k] = lvl + 1;
      conn.send(youMsg(p)); dirty = true;
      break;
    }
    case 'buyCosmetic': {
      const kind = m.kind, k = m.k;
      if (kind === 'hat' && HATK.includes(k)) {
        if (p.hats.includes(k)) { p.hat = k; conn.send(youMsg(p)); return; }
        const gc = CFG.hats[k].gemCost;
        if ((p.gems || 0) < gc) return;
        p.gems -= gc; p.hats.push(k); p.hat = k;
        conn.send(youMsg(p)); dirty = true;
      } else if (kind === 'trail' && TRAILK.includes(k)) {
        if (p.trails.includes(k)) { p.trail = k; conn.send(youMsg(p)); return; }
        const gc = CFG.trails[k].gemCost;
        if ((p.gems || 0) < gc) return;
        p.gems -= gc; p.trails.push(k); p.trail = k;
        conn.send(youMsg(p)); dirty = true;
      }
      break;
    }
    case 'skill': {
      const k = p.activeSkill;
      if (!k || !(p.skills[k] > 0) || now < (p.skillCdUntil || 0)) return;
      const spec = CFG.skills[k], lvl = p.skills[k];
      p.skillCdUntil = now + Math.max(6000, spec.cd - (lvl - 1) * 1400);
      const px = p.x / CELL, pz = p.y / CELL;
      const tx = isFinite(+m.tx) ? +m.tx : px, tz = isFinite(+m.tz) ? +m.tz : pz;
      const U = unlocked(r), st = stats(p, now), sky = skyInfo(r, now);

      if (k === 'magnet') {
        const pullR = 14 + lvl * 3;
        for (const pk of [...r.pickups.values()]) {
          if (Math.hypot(pk.x - px, pk.z - pz) <= pullR) collectPickup(r, p, pk, now);
        }
        const mowR = 3.5 + lvl * 0.65;
        for (let cy = Math.max(0, Math.floor(pz - mowR)); cy <= Math.min(H - 1, Math.floor(pz + mowR)); cy++) {
          for (let cx = Math.max(0, Math.floor(px - mowR)); cx <= Math.min(W - 1, Math.floor(px + mowR)); cx++) {
            const idx = cy * W + cx, z = zoneIdx[idx];
            if (z < 0 || z > U || p.bag >= st.cap) continue;
            if (Math.hypot(cx + 0.5 - px, cy + 0.5 - pz) > mowR) continue;
            if (now - r.cutAt[idx] < regrowMs(r, z) * 0.85) continue;
            r.cutAt[idx] = now; r.pendingCuts.push(idx);
            p.bag++; p.bagValue += CFG.zones[z].value * st.mult * sky.mult; r.team.totalCut++;
          }
        }
        broadcast(r, { t: 'fx', k: 'skill', sk: 'magnet', wx: +px.toFixed(1), wz: +pz.toFixed(1), rad: mowR });
      } else if (k === 'emp') {
        const rad = 10 + lvl * 2.2, dmg = Math.round((115 + lvl * 70) * prestigeMult(p));
        for (const e of [...r.enemies.values()]) {
          if (Math.hypot(e.x - px, e.z - pz) <= rad) damageEnemy(r, e, dmg, p.id, now, { stun: 3.5 });
        }
        broadcast(r, { t: 'fx', k: 'skill', sk: 'emp', wx: +px.toFixed(1), wz: +pz.toFixed(1), rad });
      } else if (k === 'orbital') {
        const rad = 4.6 + lvl * 0.75, dmg = Math.round((250 + lvl * 130) * prestigeMult(p));
        for (const e of [...r.enemies.values()]) {
          if (Math.hypot(e.x - tx, e.z - tz) <= rad + 1.5) damageEnemy(r, e, dmg, p.id, now);
        }
        for (let cy = Math.max(0, Math.floor(tz - rad)); cy <= Math.min(H - 1, Math.floor(tz + rad)); cy++) {
          for (let cx = Math.max(0, Math.floor(tx - rad)); cx <= Math.min(W - 1, Math.floor(tx + rad)); cx++) {
            const idx = cy * W + cx, z = zoneIdx[idx];
            if (z < 0 || z > U || p.bag >= st.cap) continue;
            if (Math.hypot(cx + 0.5 - tx, cy + 0.5 - tz) > rad) continue;
            if (now - r.cutAt[idx] < regrowMs(r, z) * 0.85) continue;
            r.cutAt[idx] = now; r.pendingCuts.push(idx);
            p.bag++; p.bagValue += CFG.zones[z].value * st.mult * sky.mult; r.team.totalCut++;
          }
        }
        broadcast(r, { t: 'fx', k: 'skill', sk: 'orbital', wx: +tx.toFixed(1), wz: +tz.toFixed(1), rad });
      }
      conn.send(youMsg(p));
      break;
    }
    case 'deploy': {
      const kind = m.kind === 'beacon' ? 'beacon' : 'turret';
      const spec = CFG.gadgets[kind];
      if ((p.gems || 0) < spec.gemCost) return;
      const owned = [...r.gadgets.values()].filter(g => g.ownerId === p.id && g.kind === kind);
      if (owned.length >= spec.max) r.gadgets.delete(owned[0].id);
      p.gems -= spec.gemCost;
      const gx = p.x / CELL, gz = p.y / CELL;
      r.gadgets.set(r.nextGadgetId, {
        id: r.nextGadgetId++, kind, ownerId: p.id, x: gx, z: gz, a: 0,
        lastAct: 0, expiresAt: now + spec.dur
      });
      conn.send(youMsg(p));
      broadcast(r, { t: 'fx', k: 'deploy', kind, wx: +gx.toFixed(1), wz: +gz.toFixed(1), n: p.name });
      dirty = true;
      break;
    }
    case 'prestige': {
      if (!r.team.won) return;
      p.prestige = (p.prestige || 0) + 1;
      p.coins = 0; p.bag = 0; p.bagValue = 0;
      p.up = { blade: 0, engine: 0, bag: 0, value: 0, armor: 0, turret: 0 };
      p.hp = maxHp(p);
      p.gems = (p.gems || 0) + 15;
      conn.send(youMsg(p));
      sys(r, `🌟 ${p.name} ascended to PRESTIGE ${p.prestige}! (+${p.prestige * 50}% permanent Loot & +${p.prestige * 20}% Weapon Power!)`);
      broadcast(r, { t: 'players', l: playerList(r) });
      dirty = true;
      break;
    }
    case 'ride': {
      const targetId = +m.id || 0;
      if (!targetId) {
        if (p.riding) {
          const drv = r.players.get(p.riding);
          if (drv) { p.x = drv.mx + 30; p.y = drv.my; }
          p.riding = 0; p.mounted = false; conn.send(youMsg(p));
        }
        return;
      }
      if (targetId === p.id) return;
      const drv = r.players.get(targetId);
      if (!drv || !drv.conn) return;
      if (Math.hypot(p.x - drv.mx, p.y - drv.my) / CELL > 4.5) return;
      p.mounted = false; p.riding = targetId; p.x = drv.mx; p.y = drv.my;
      conn.send(youMsg(p));
      broadcast(r, { t: 'fx', k: 'ride', id: p.id, drv: targetId, n: p.name });
      break;
    }
    case 'shoot': {
      const w = CFG.weapons[p.gun];
      if (!w) return;
      const rapid = p.buff && (p.buff.kind === 'rapid' || p.buff.kind === 'super') && p.buff.until > now;
      if (now - (p.lastShoot || 0) < w.cd * (rapid ? 0.45 : 0.85)) return;
      const tx = +m.tx, ty = +m.ty, tz = +m.tz;
      if (!isFinite(tx) || !isFinite(ty) || !isFinite(tz)) return;
      p.lastShoot = now;
      const ox = p.x / CELL, oz = p.y / CELL;
      const defaultOy = p.riding ? 1.75 : (p.mounted ? 1.42 : 1.48 + (p.jy || 0));
      const oy = isFinite(+m.oy) ? Math.max(0.4, Math.min(5.2, +m.oy)) : defaultOy;
      const dx = tx - ox, dy = ty - oy, dz = tz - oz;
      const baseAng = Math.atan2(dz, dx);
      const horiz = Math.hypot(dx, dz) || 1;
      const aimLen = Math.hypot(dx, dy, dz) || 1;
      const mOff = Math.min(p.mounted ? 1.05 : 0.68, aimLen * 0.4);
      const sx = ox + (dx / aimLen) * mOff, sy = oy + (dy / aimLen) * mOff, sz = oz + (dz / aimLen) * mOff;
      const gunIdx = WPK.indexOf(p.gun);
      const dmg = gunDmg(p.gun, p.guns[p.gun] || 1, p.prestige);
      const spMul = m.ads ? 0.35 : 1.0;
      for (let i = 0; i < w.pellets; i++) {
        const off = w.pellets === 1 ? (Math.random() - 0.5) * w.spread * spMul : ((i / (w.pellets - 1)) - 0.5) * w.spread * 2 * spMul + (Math.random() - 0.5) * 0.04 * spMul;
        const a = baseAng + off;
        const pitchOff = w.pellets > 1 ? (Math.random() - 0.5) * w.spread * horiz * 0.65 * spMul : 0;
        fireBullet(r, true, p.id, gunIdx, sx, sy, sz, Math.cos(a) * horiz, dy + pitchOff, Math.sin(a) * horiz, w.spd, dmg, w.splash, w.life || 1.3, { freeze: w.freeze, pierce: w.pierce, homing: w.homing });
      }
      break;
    }
    case 'donate': {
      const pr = CFG.projects.find(x => !r.team.done.includes(x.id));
      if (!pr || pr.id !== m.p) return;
      if (r.team.activeBossProj === pr.id || r.siege) return; // Boss/Siege already summoned!
      const f = Math.min(1, Math.max(0, +m.f || 0));
      const have = r.team.donated[pr.id] || 0;
      const amt = Math.min(Math.floor(p.coins * f), pr.cost - have);
      if (amt <= 0) return;
      p.coins -= amt; p.donated += amt;
      r.team.donated[pr.id] = have + amt;
      advanceQuest(r, p, 'donate', amt);
      if (r.team.donated[pr.id] >= pr.cost) {
        if (pr.boss) {
          r.team.activeBossProj = pr.id;
          summonActBoss(r, pr, false);
        } else if (pr.siege) {
          r.siege = { endsAt: now + 90000, nextWave: now + 2000, wave: 0 };
          sys(r, '🌍 FINAL MOTHERSHIP SIEGE! Hold out for 90 seconds to finish The World Mower!');
          broadcast(r, { t: 'fx', k: 'raid', kind: 'siege' });
        } else {
          r.team.done.push(pr.id);
          sys(r, `🎉 Team completed "${pr.name}"!`);
        }
      }
      conn.send(youMsg(p));
      broadcast(r, { t: 'team', team: r.team });
      broadcast(r, { t: 'players', l: playerList(r) });
      dirty = true;
      break;
    }
    case 'chat': {
      const text = String(m.m || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 140);
      if (!text || now - (p.lastChat || 0) < 400) return;
      p.lastChat = now;
      broadcast(r, { t: 'chat', n: p.name, c: p.color, m: text });
      break;
    }
  }
}

function join(conn, m) {
  if (conn.player) return;
  const code = String(m.room || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'VALLEY';
  const r = getRoom(code);
  const name = String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Mower';
  const color = PALETTE.includes(m.color) ? m.color : PALETTE[Math.floor(Math.random() * PALETTE.length)];
  let p = [...r.players.values()].find(x => x.token && x.token === m.token);
  if (p && p.conn && p.conn !== conn && !m.sameTab) p = null;
  const slot = r.players.size % 4;
  const sx = W * CELL / 2 + (slot - 1.5) * 45;
  const sy = H * CELL / 2 + Math.round(CFG.silo * H * CELL / 2) + 55;
  if (p) {
    if (p.conn && p.conn !== conn) { const old = p.conn; p.conn = null; old.player = null; old.close(); }
    p.name = name; p.color = color;
    ensurePlayerDefaults(p);
  } else {
    p = {
      id: nextId++, token: crypto.randomBytes(12).toString('hex'), name, color,
      x: sx, y: sy, a: -Math.PI / 2, mounted: true, mx: sx, my: sy, ma: -Math.PI / 2,
      coins: 0, gems: 0, prestige: 0, bag: 0, bagValue: 0, earned: 0, donated: 0, kills: 0,
      up: { blade: 0, engine: 0, bag: 0, value: 0, armor: 0, turret: 0 },
      guns: { pistol: 1, shotgun: 0, rifle: 0, plasma: 0, flamer: 0, cryo: 0, railgun: 0, rocket: 0 }, gun: 'pistol',
      skills: { magnet: 0, emp: 0, orbital: 0 }, activeSkill: null,
      drones: { harvest: 0, laser: 0 },
      hats: ['cap'], hat: 'cap', trails: ['none'], trail: 'none',
      quests: [], qDone: 0,
      hp: 100, riding: 0, boost: false
    };
    ensurePlayerDefaults(p);
    r.players.set(p.id, p);
  }
  if (pointZone(p.x, p.y) > unlocked(r)) {
    p.x = sx; p.y = sy; p.a = -Math.PI / 2; p.mounted = true; p.mx = p.x; p.my = p.y; p.ma = p.a;
  }
  const now = Date.now();
  if (!r.conns.size) {
    r.enemies.clear(); r.bullets.length = 0; r.pickups.clear(); r.gadgets.clear(); r.hazards.length = 0;
    r.event = null; r.siege = null;
    r.firstJoinAt = now;
    r.nextSpawnAt = now + 35000;
    r.nextWaveAt = now + 95000;
    r.nextEventAt = now + 130000;
    // Re-spawn boss if a gate was funded earlier and server emptied before defeat
    if (r.team.activeBossProj) {
      const pr = CFG.projects.find(x => x.id === r.team.activeBossProj);
      if (pr && pr.boss) summonActBoss(r, pr, false);
    }
  }
  p.conn = conn; conn.player = p; conn.room = r; r.conns.add(conn);
  const cut = new Array(W * H);
  for (let i = 0; i < W * H; i++) cut[i] = Math.min(600000, Math.round(now - r.cutAt[i]));
  conn.send({ t: 'welcome', id: p.id, token: p.token, cfg: CFG, now, cut, team: r.team, players: playerList(r), lan: lanUrls(), you: youMsg(p).you });
  broadcast(r, { t: 'players', l: playerList(r) });
  sys(r, `👋 ${p.name} joined the world`);
  dirty = true;
}

function onClose(conn) {
  const p = conn.player, r = conn.room;
  if (r) r.conns.delete(conn);
  if (p && p.conn === conn) {
    p.conn = null; p.riding = 0; p.boost = false;
    if (r) {
      for (const other of r.players.values()) {
        if (other.riding === p.id) {
          other.riding = 0; other.mounted = false;
          if (other.conn) other.conn.send(youMsg(other));
        }
      }
      broadcast(r, { t: 'players', l: playerList(r) });
      sys(r, `💤 ${p.name} left`);
    }
  }
}

// ---------------- 20 Hz simulation loop ----------------
setInterval(() => {
  const dt = 0.05;
  const now = Date.now();
  for (const r of rooms.values()) {
    if (!r.conns.size) continue;
    const activePlayers = [...r.players.values()].filter(p => p.conn);
    const U = unlocked(r);
    const sky = skyInfo(r, now);

    // Passive shield regen, combo decay, pickup collection & drones
    for (const p of activePlayers) {
      const mhp = maxHp(p);
      if (inSafePlaza(p.x, p.y)) {
        if (p.hp < mhp) p.hp = Math.min(mhp, p.hp + 25 * dt);
      } else if (p.hp < mhp && now - (p.lastHit || 0) > 3000) {
        p.hp = Math.min(mhp, p.hp + 8 * dt);
      }
      if (p.combo > 0 && now - (p.lastCutAt || 0) > 3500) { p.combo = 0; }
      if (p.buff && now >= p.buff.until) p.buff = null;

      // Pickup magnet & collection
      const px = p.x / CELL, pz = p.y / CELL;
      const pullR = (p.buff && (p.buff.kind === 'magnet' || p.buff.kind === 'super')) ? 8.5 : 2.3;
      for (const pk of [...r.pickups.values()]) {
        if (now >= pk.expiresAt) { r.pickups.delete(pk.id); continue; }
        const d = Math.hypot(pk.x - px, pk.z - pz);
        if (d <= 2.15) collectPickup(r, p, pk, now);
        else if (d <= pullR) {
          pk.x += ((px - pk.x) / d) * 11 * dt;
          pk.z += ((pz - pk.z) / d) * 11 * dt;
        }
      }

      // Companion Harvester Drone (auto-mows nearby grass!)
      const hLv = p.drones.harvest || 0;
      if (hLv > 0 && now - (p.lastHDrone || 0) >= Math.max(260, 820 - hLv * 110)) {
        const st = stats(p, now);
        if (p.bag < st.cap) {
          const ang = (now * 0.0022) + p.id;
          const dx = Math.floor(px + Math.cos(ang) * 2.2), dz = Math.floor(pz + Math.sin(ang) * 2.2);
          if (dx >= 0 && dx < W && dz >= 0 && dz < H) {
            const idx = dz * W + dx, z = zoneIdx[idx];
            if (z >= 0 && z <= U && now - r.cutAt[idx] >= regrowMs(r, z)) {
              p.lastHDrone = now;
              r.cutAt[idx] = now; r.pendingCuts.push(idx);
              p.bag++; p.bagValue += CFG.zones[z].value * st.mult * sky.mult; r.team.totalCut++;
              if (p.conn) p.conn.send(youMsg(p));
            }
          }
        }
      }
      // Companion Laser Drone (auto-zaps enemies!)
      const lLv = p.drones.laser || 0;
      if (lLv > 0 && now - (p.lastLDrone || 0) >= Math.max(300, 920 - lLv * 120)) {
        let nearE = null, bd = 14 + lLv * 1.5;
        for (const e of r.enemies.values()) { const d = Math.hypot(e.x - px, e.z - pz); if (d < bd) { bd = d; nearE = e; } }
        if (nearE) {
          p.lastLDrone = now;
          const ang = -(now * 0.0028) + p.id;
          const dox = px + Math.cos(ang) * 1.8, doz = pz + Math.sin(ang) * 1.8;
          fireBullet(r, true, p.id, 8, dox, 2.2, doz, nearE.x - dox, (nearE.y || 1) - 2.2, nearE.z - doz, 40, Math.round((16 + lLv * 12) * prestigeMult(p)), 0, 1.0);
        }
      }
    }

    // Deployable Field Gadgets (Sentry Turrets & Repair Beacons)
    for (const [gid, g] of [...r.gadgets.entries()]) {
      if (now >= g.expiresAt) { r.gadgets.delete(gid); continue; }
      if (g.kind === 'turret' && now - g.lastAct >= 420) {
        let nearE = null, bd = 16;
        for (const e of r.enemies.values()) { const d = Math.hypot(e.x - g.x, e.z - g.z); if (d < bd) { bd = d; nearE = e; } }
        if (nearE) {
          g.lastAct = now; g.a = Math.atan2(nearE.z - g.z, nearE.x - g.x);
          const owner = r.players.get(g.ownerId);
          fireBullet(r, true, g.ownerId, 8, g.x, 1.8, g.z, nearE.x - g.x, (nearE.y || 1) - 1.8, nearE.z - g.z, 40, Math.round(28 * (owner ? prestigeMult(owner) : 1)), 0, 1.1);
        }
      } else if (g.kind === 'beacon') {
        for (const p of activePlayers) {
          if (Math.hypot(p.x / CELL - g.x, p.y / CELL - g.z) <= 7.5) {
            const mhp = maxHp(p);
            if (p.hp < mhp) p.hp = Math.min(mhp, p.hp + 22 * dt);
          }
        }
      }
    }

    // Ember Crater Lava Geyser Hazards (Zone 3 unlocked!)
    if (U >= 3 && now >= r.nextHazardAt && r.hazards.length < 4) {
      r.nextHazardAt = now + 5500;
      const a = Math.random() * Math.PI * 2, rf = 0.71 + Math.random() * 0.11;
      const hx = Math.max(4, Math.min(W - 4, W / 2 + Math.cos(a) * (W / 2) * rf));
      const hz = Math.max(4, Math.min(H - 4, H / 2 + Math.sin(a) * (H / 2) * rf));
      r.hazards.push({ id: r.nextHazardId++, x: +hx.toFixed(1), z: +hz.toFixed(1), rad: 2.6, eruptAt: now + 2200, endAt: now + 3500, hitAt: 0 });
    }
    for (let i = r.hazards.length - 1; i >= 0; i--) {
      const hz = r.hazards[i];
      if (now >= hz.endAt) { r.hazards.splice(i, 1); continue; }
      if (now >= hz.eruptAt && now - hz.hitAt >= 450) {
        hz.hitAt = now;
        for (const e of [...r.enemies.values()]) {
          if (Math.hypot(e.x - hz.x, e.z - hz.z) <= hz.rad + 0.5) damageEnemy(r, e, 35, 0, now);
        }
        for (const p of activePlayers) {
          const invuln = p.buff && (p.buff.kind === 'shield' || p.buff.kind === 'super');
          if (!invuln && !inSafePlaza(p.x, p.y) && Math.hypot(p.x / CELL - hz.x, p.y / CELL - hz.z) <= hz.rad) {
            p.hp -= 14; p.lastHit = now;
            if (p.hp <= 0) handlePlayerKO(r, p);
            else if (p.conn) p.conn.send(youMsg(p));
          }
        }
      }
    }

    // Final Mothership Siege progression!
    if (r.siege) {
      if (now >= r.siege.endsAt) {
        r.siege = null;
        if (!r.team.done.includes('win')) r.team.done.push('win');
        r.team.won = true;
        for (const ap of activePlayers) { ap.gems += 25; ap.conn.send(youMsg(ap)); }
        broadcast(r, { t: 'team', team: r.team });
        broadcast(r, { t: 'win' });
        sys(r, '🏆 FINAL SIEGE SURVIVED! THE WORLD MOWER IS COMPLETE! Endless Prestige unlocked!');
      } else if (now >= r.siege.nextWave) {
        r.siege.wave++;
        r.siege.nextWave = now + 15000;
        spawnEnemy(r, 'nightstalker'); spawnEnemy(r, 'ufo');
        if (r.siege.wave % 2 === 0) spawnEnemy(r, 'thief');
        if (r.siege.wave === 3 && !activeBoss(r)) spawnEnemy(r, 'boss_dread', undefined, undefined, { bossName: 'Siege Dreadnought' });
      }
    }

    // Dynamic World Events (every ~2.3 min)
    if (r.event && now >= r.event.endsAt) r.event = null;
    if (r.firstJoinAt && now >= r.nextEventAt && r.team.totalCut >= 60) {
      triggerWorldEvent(r, now);
      r.nextEventAt = now + 140000;
    }

    // Relaxed biome-gated spawning (35s + 35 tiles mowed grace period; Night spawns Night-Stalkers!)
    if (r.firstJoinAt && now >= r.nextSpawnAt && r.team.totalCut >= 35) {
      const cap = Math.min(8, 1 + activePlayers.length + U * 2 + (sky.idx === 2 ? 2 : 0));
      if (r.enemies.size < cap) {
        const rv = Math.random();
        let type;
        if (sky.idx === 2 && rv < 0.45) type = 'nightstalker';
        else if (U === 0) type = rv < 0.85 ? 'thief' : 'alien';
        else if (U === 1) type = rv < 0.48 ? 'thief' : rv < 0.88 ? 'alien' : 'ufo';
        else type = rv < 0.3 ? 'thief' : rv < 0.65 ? 'alien' : rv < 0.85 ? 'ufo' : 'nightstalker';
        spawnEnemy(r, type);
      }
      r.nextSpawnAt = now + (sky.idx === 2 ? 13000 : 18000);
    }

    // Optional Raid Waves (95s interval, only after 90 tiles mowed)
    if (r.firstJoinAt && now >= r.nextWaveAt && r.team.totalCut >= 90 && !activeBoss(r) && !r.siege) {
      r.waveCount++;
      const isAliens = (U >= 1 || r.team.totalCut >= 250 || sky.idx === 2) && r.waveCount % 2 === 0;
      const cnt = 1 + activePlayers.length;
      if (isAliens) {
        for (let i = 0; i < cnt; i++) spawnEnemy(r, sky.idx === 2 ? 'nightstalker' : 'alien');
        spawnEnemy(r, 'ufo');
        sys(r, '🛸 METEOR ALIEN INVASION! Shoot down the UFO out in the fields!');
        broadcast(r, { t: 'fx', k: 'raid', kind: 'alien' });
      } else {
        for (let i = 0; i < cnt; i++) spawnEnemy(r, 'thief');
        sys(r, '🚨 BANDIT LAWN-RUSTLERS spotted! Check the outer fields!');
        broadcast(r, { t: 'fx', k: 'raid', kind: 'thief' });
      }
      r.nextWaveAt = now + 95000;
    }

    // Enemy & Boss AI
    for (const e of [...r.enemies.values()]) {
      if (e.expiresAt && now >= e.expiresAt) { r.enemies.delete(e.id); continue; }
      e.stealCd = Math.max(0, e.stealCd - dt);
      e.shootCd -= dt; e.beamCd -= dt; e.specialCd -= dt;

      if (e.type === 'pylon') { e.a += dt * 1.5; continue; }
      if (e.type === 'mine') {
        e.a += dt * 3;
        for (const p of activePlayers) {
          if (inSafePlaza(p.x, p.y)) continue;
          if (Math.hypot(p.x / CELL - e.x, p.y / CELL - e.z) <= 1.6) {
            r.enemies.delete(e.id);
            const invuln = p.buff && (p.buff.kind === 'shield' || p.buff.kind === 'super');
            if (!invuln) { p.hp -= 24; p.lastHit = now; if (p.hp <= 0) handlePlayerKO(r, p); else if (p.conn) p.conn.send(youMsg(p)); }
            broadcast(r, { t: 'fx', k: 'kill', et: 'mine', wx: +e.x.toFixed(1), wz: +e.z.toFixed(1), id: 0, amt: 0 });
            break;
          }
        }
        continue;
      }

      if (now < (e.stunUntil || 0)) continue;
      const spdMul = now < (e.frozenUntil || 0) ? 0.35 : 1.0;

      let near = null, nearD = Infinity;
      for (const p of activePlayers) {
        if (inSafePlaza(p.x, p.y)) continue;
        const d = Math.hypot(p.x / CELL - e.x, p.y / CELL - e.z);
        if (d < nearD) { nearD = d; near = p; }
      }

      if (e.type === 'thief') {
        if (e.carry > 0) {
          const dx = e.x - W / 2, dz = e.z - H / 2, d = Math.hypot(dx, dz) || 1;
          e.x += (dx / d) * 5.6 * spdMul * dt; e.z += (dz / d) * 5.6 * spdMul * dt; e.a = Math.atan2(dz, dx);
          if (pointM(e.x * CELL, e.z * CELL) >= (CFG.rings[U] || 0.92) * 0.96) r.enemies.delete(e.id);
        } else if (near && (near.coins >= 5 || near.bag >= 6) && nearD < 13) {
          const dx = near.x / CELL - e.x, dz = near.y / CELL - e.z, d = Math.hypot(dx, dz) || 1;
          e.x += (dx / d) * 4.9 * spdMul * dt; e.z += (dz / d) * 4.9 * spdMul * dt; e.a = Math.atan2(dz, dx);
          if (nearD < 1.55 && e.stealCd <= 0) {
            let amt = 0;
            if (near.coins >= 1) { amt = Math.min(Math.floor(near.coins), 5 + U * 6); near.coins -= amt; }
            else if (near.bag > 0) { const drop = Math.min(near.bag, 5); amt = Math.round((near.bagValue / near.bag) * drop); near.bagValue = Math.max(0, near.bagValue - amt); near.bag -= drop; }
            e.carry = Math.max(5, amt); e.stealCd = 3.5;
            if (near.conn) near.conn.send(youMsg(near));
            broadcast(r, { t: 'fx', k: 'steal', id: near.id, amt, wx: +e.x.toFixed(1), wz: +e.z.toFixed(1) });
          }
        } else {
          e.patrolAng += 0.22 * e.patrolDir * spdMul * dt;
          const ringR = Math.max(CFG.silo + 0.14, (CFG.rings[U] || 0.85) * 0.78);
          const tx = W / 2 + Math.cos(e.patrolAng) * (W / 2) * ringR, tz = H / 2 + Math.sin(e.patrolAng) * (H / 2) * ringR;
          const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz) || 1;
          e.x += (dx / d) * 3.0 * spdMul * dt; e.z += (dz / d) * 3.0 * spdMul * dt; e.a = Math.atan2(dz, dx);
        }
      } else if (e.type === 'alien' || e.type === 'nightstalker') {
        const fast = e.type === 'nightstalker';
        if (near && (nearD < (fast ? 15 : 10.5) || now < e.aggroUntil)) {
          const dx = near.x / CELL - e.x, dz = near.y / CELL - e.z, d = Math.hypot(dx, dz) || 1;
          let mx = d > 8 ? dx / d : d < 5 ? -dx / d : 0;
          let mz = d > 8 ? dz / d : d < 5 ? -dz / d : 0;
          mx += (-dz / d) * 0.55 * e.strafeDir; mz += (dx / d) * 0.55 * e.strafeDir;
          const ml = Math.hypot(mx, mz) || 1;
          const sp = (fast ? 5.1 : 3.6) * spdMul;
          e.x += (mx / ml) * sp * dt; e.z += (mz / ml) * sp * dt; e.a = Math.atan2(dz, dx);
          if (e.shootCd <= 0 && d < 17) {
            e.shootCd = fast ? 2.2 : 3.3;
            fireBullet(r, false, 0, 9, e.x, 1.15, e.z, dx, -0.1, dz, fast ? 13 : 10.5, fast ? 13 : 8, 0, 2.0);
          }
        } else {
          e.patrolAng += (fast ? 0.24 : 0.16) * e.patrolDir * spdMul * dt;
          const ringR = Math.max(CFG.silo + 0.16, (CFG.rings[U] || 0.85) * 0.76);
          const tx = W / 2 + Math.cos(e.patrolAng) * (W / 2) * ringR, tz = H / 2 + Math.sin(e.patrolAng) * (H / 2) * ringR;
          const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz) || 1;
          e.x += (dx / d) * (fast ? 3.8 : 2.6) * spdMul * dt; e.z += (dz / d) * (fast ? 3.8 : 2.6) * spdMul * dt; e.a = Math.atan2(dz, dx);
        }
        if (e.beamCd <= 0) {
          e.beamCd = 4.5;
          const cx = Math.floor(e.x), cy = Math.floor(e.z);
          if (cx >= 0 && cx < W && cy >= 0 && cy < H) {
            const idx = cy * W + cx;
            if (zoneIdx[idx] >= 0 && zoneIdx[idx] <= U && now - r.cutAt[idx] < regrowMs(r, zoneIdx[idx])) { r.cutAt[idx] = 0; r.pendingRegrow.push(idx); }
          }
        }
      } else if (e.type === 'ufo' || e.type === 'convoy') {
        const isConvoy = e.type === 'convoy';
        e.patrolAng += (isConvoy ? 0.34 : 0.14) * e.patrolDir * spdMul * dt;
        const ringR = Math.max(CFG.silo + 0.16, (CFG.rings[U] || 0.86) * (isConvoy ? 0.82 : 0.72));
        const tx = W / 2 + Math.cos(e.patrolAng) * (W / 2) * ringR, tz = H / 2 + Math.sin(e.patrolAng) * (H / 2) * ringR;
        const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz) || 1;
        e.x += (dx / d) * (isConvoy ? 7.2 : 3.4) * spdMul * dt; e.z += (dz / d) * (isConvoy ? 7.2 : 3.4) * spdMul * dt;
        e.a = isConvoy ? Math.atan2(dz, dx) : e.a + dt * 1.8;
        if (!isConvoy && near && nearD < 11 && e.shootCd <= 0) {
          e.shootCd = 3.2;
          fireBullet(r, false, 0, 10, e.x, 3.2, e.z, near.x / CELL - e.x, -2.2, near.y / CELL - e.z, 10.5, 10, 0, 2.0);
        }
        if (!isConvoy && e.beamCd <= 0) {
          e.beamCd = 0.85;
          const cx = Math.floor(e.x), cy = Math.floor(e.z);
          if (cx >= 0 && cx < W && cy >= 0 && cy < H) {
            const idx = cy * W + cx;
            if (zoneIdx[idx] >= 0 && zoneIdx[idx] <= U && now - r.cutAt[idx] < regrowMs(r, zoneIdx[idx])) { r.cutAt[idx] = 0; r.pendingRegrow.push(idx); }
          }
        }
      } else if (e.isBoss) {
        // Multi-Phase Co-op Boss AI
        const targetX = near ? near.x / CELL : (W / 2 + Math.cos(e.patrolAng) * (W / 2) * 0.28);
        const targetZ = near ? near.y / CELL : (H / 2 + Math.sin(e.patrolAng) * (H / 2) * 0.28);
        e.patrolAng += 0.18 * dt;
        const dx = targetX - e.x, dz = targetZ - e.z, d = Math.hypot(dx, dz) || 1;
        const prefD = e.type === 'boss_dread' ? 9 : e.type === 'boss_leviathan' ? 8 : 5.5;
        let mx = d > prefD ? dx / d : d < prefD - 2 ? -dx / d : (-dz / d) * e.strafeDir;
        let mz = d > prefD ? dz / d : d < prefD - 2 ? -dz / d : (dx / d) * e.strafeDir;
        const sp = (e.type === 'boss_bandit' ? 5.2 : e.type === 'boss_goliath' ? 4.4 : 3.6) * spdMul;
        e.x += mx * sp * dt; e.z += mz * sp * dt;
        e.a = e.type === 'boss_dread' ? e.a + dt * 1.4 : Math.atan2(dz, dx);

        if (near && e.shootCd <= 0 && nearD < 24) {
          const base = Math.atan2(dz, dx);
          if (e.type === 'boss_bandit') {
            e.shootCd = 2.2;
            for (const off of [-0.22, 0, 0.22]) fireBullet(r, false, 0, 11, e.x, 1.4, e.z, Math.cos(base + off), -0.05, Math.sin(base + off), 13, 14, 0, 2.0);
          } else if (e.type === 'boss_goliath') {
            e.shootCd = 2.4;
            for (let k = 0; k < 6; k++) { const ang = base + (k / 6) * Math.PI * 2; fireBullet(r, false, 0, 11, e.x, 1.5, e.z, Math.cos(ang), -0.04, Math.sin(ang), 12, 16, 0, 2.2); }
          } else if (e.type === 'boss_dread') {
            e.shootCd = 2.0;
            for (const off of [-0.26, 0, 0.26]) fireBullet(r, false, 0, 10, e.x, 3.6, e.z, Math.cos(base + off) * d, -2.5, Math.sin(base + off) * d, 13.5, 18, 0, 2.2);
          } else {
            e.shootCd = 2.1;
            for (let k = 0; k < 8; k++) { const ang = e.a + (k / 8) * Math.PI * 2; fireBullet(r, false, 0, 11, e.x, 2.2, e.z, Math.cos(ang), -0.1, Math.sin(ang), 12.5, 20, 0, 2.3); }
          }
        }
        if (e.specialCd <= 0) {
          if (e.type === 'boss_bandit') {
            e.specialCd = 5.5;
            if ([...r.enemies.values()].filter(x => x.type === 'mine').length < 5) spawnEnemy(r, 'mine', e.x, e.z, { ttl: 20000 });
          } else if (e.type === 'boss_goliath') {
            e.specialCd = 6.0; e.strafeDir *= -1;
            if (near && nearD < 4.5) {
              const invuln = near.buff && (near.buff.kind === 'shield' || near.buff.kind === 'super');
              if (!invuln) { near.hp -= 22; near.lastHit = now; if (near.hp <= 0) handlePlayerKO(r, near); else if (near.conn) near.conn.send(youMsg(near)); }
            }
          } else if (e.type === 'boss_leviathan') {
            e.specialCd = 9.0;
            if (r.enemies.size < 10) spawnEnemy(r, 'nightstalker', e.x + 2, e.z + 2);
          } else e.specialCd = 6.0;
        }
      }

      // Safe Plaza Repulsion Barrier
      if (pointM(e.x * CELL, e.z * CELL) < CFG.silo + 0.065) {
        const rx = e.x - W / 2, rz = e.z - H / 2, rd = Math.hypot(rx, rz) || 1;
        e.x += (rx / rd) * 8 * dt; e.z += (rz / rd) * 8 * dt;
      }
      e.x = Math.max(2, Math.min(W - 2, e.x));
      e.z = Math.max(2, Math.min(H - 2, e.z));
    }

    // Roof Auto-Turrets & Car Ramming
    for (const p of activePlayers) {
      const px = p.mx / CELL, pz = p.my / CELL;
      const tLvl = p.up.turret || 0;
      if (tLvl > 0 && now - (p.lastTurret || 0) >= Math.max(240, 720 - tLvl * 50)) {
        let best = null, bestD = 13 + tLvl;
        for (const e of r.enemies.values()) {
          if (e.type === 'mine' || bossShielded(r, e)) continue;
          const d = Math.hypot(e.x - px, e.z - pz);
          if (d < bestD) { bestD = d; best = e; }
        }
        if (best) {
          p.lastTurret = now;
          fireBullet(r, true, p.id, 8, px, 2.2, pz, best.x - px, (best.y || 1) - 2.2, best.z - pz, 38, Math.round((12 + tLvl * 8) * prestigeMult(p)), 0, 1.0);
        }
      }
      if (p.mounted !== false) {
        const hitR = 1.25 + stats(p, now).radius * 0.35;
        for (const e of [...r.enemies.values()]) {
          if (e.type === 'ufo' || e.type === 'boss_dread' || e.type === 'mine') continue;
          const rad = e.isBoss ? hitR + 1.1 : hitR;
          const d = Math.hypot(e.x - px, e.z - pz);
          if (d <= rad && now - (e.ramHit.get(p.id) || 0) >= 450) {
            e.ramHit.set(p.id, now);
            const fever = p.feverUntil > now ? 1.5 : 1.0;
            const ramDmg = Math.round((16 + (p.up.armor || 0) * 20 + (p.boost ? 24 : 0)) * fever * prestigeMult(p));
            damageEnemy(r, e, ramDmg, p.id, now);
            if (!e.isBoss) {
              const nx = (e.x - px) / (d || 1), nz = (e.z - pz) / (d || 1);
              e.x += nx * 1.8; e.z += nz * 1.8;
            }
          }
        }
      }
    }

    // Bullet physics & collisions (with Homing Rockets, Piercing Railgun, Freeze Ray, Splash)
    for (let i = r.bullets.length - 1; i >= 0; i--) {
      const b = r.bullets[i];
      if (b.homing && b.fromPlayer) {
        let tgt = null, bd = 22;
        for (const e of r.enemies.values()) {
          if (bossShielded(r, e)) continue;
          const d = Math.hypot(e.x - b.x, e.z - b.z);
          if (d < bd) { bd = d; tgt = e; }
        }
        if (tgt) {
          const spd = Math.hypot(b.vx, b.vy, b.vz) || 28;
          const dx = tgt.x - b.x, dy = (tgt.y || 1) - b.y, dz = tgt.z - b.z, l = Math.hypot(dx, dy, dz) || 1;
          b.vx += ((dx / l) * spd - b.vx) * 0.16;
          b.vy += ((dy / l) * spd - b.vy) * 0.16;
          b.vz += ((dz / l) * spd - b.vz) * 0.16;
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
      let hit = b.life <= 0 || b.y < -0.5;
      if (!hit && b.fromPlayer) {
        for (const e of [...r.enemies.values()]) {
          if (b.hitIds && b.hitIds.has(e.id)) continue;
          const rad = e.isBoss ? 2.6 : (e.type === 'ufo' || e.type === 'convoy') ? 1.95 : 1.1;
          const ey = e.type === 'boss_dread' ? 4.3 : e.type === 'ufo' ? 3.7 : e.type === 'boss_leviathan' ? 3.0 : e.isBoss ? 1.9 : 1.15;
          const dx = b.x - e.x, dy = b.y - ey, dz = b.z - e.z;
          const yScale = e.isBoss ? 0.25 : 0.35;
          if (dx * dx + dy * dy * yScale + dz * dz <= rad * rad) {
            const crit = b.gunIdx <= 7 && !bossShielded(r, e) && isHeadshot(e, b.y);
            const finalDmg = crit ? Math.round(b.dmg * 2.0) : b.dmg;
            const shooter = r.players.get(b.ownerId);
            if (b.splash > 0) {
              hit = true;
              for (const oe of [...r.enemies.values()]) {
                if (Math.hypot(oe.x - b.x, oe.z - b.z) <= b.splash) {
                  damageEnemy(r, oe, oe.id === e.id ? finalDmg : b.dmg, b.ownerId, now, { freeze: b.freeze });
                }
              }
              if (shooter && shooter.conn) shooter.conn.send({ t: 'fx', k: 'hit', wx: +e.x.toFixed(1), wy: +b.y.toFixed(1), wz: +e.z.toFixed(1), dmg: finalDmg, crit, shielded: bossShielded(r, e) });
              break;
            } else {
              const sh = bossShielded(r, e);
              damageEnemy(r, e, finalDmg, b.ownerId, now, { freeze: b.freeze });
              if (shooter && shooter.conn) shooter.conn.send({ t: 'fx', k: 'hit', wx: +e.x.toFixed(1), wy: +b.y.toFixed(1), wz: +e.z.toFixed(1), dmg: sh ? 0 : finalDmg, crit, shielded: sh });
              if (b.pierce) { b.hitIds.add(e.id); }
              else { hit = true; break; }
            }
          }
        }
      } else if (!hit && !b.fromPlayer) {
        for (const p of activePlayers) {
          if (inSafePlaza(p.x, p.y)) continue;
          if (Math.hypot(b.x - p.x / CELL, b.z - p.y / CELL) <= 0.95 && Math.abs(b.y - 1.1) < 2.2) {
            hit = true;
            const invuln = p.buff && (p.buff.kind === 'shield' || p.buff.kind === 'super');
            if (!invuln) {
              p.hp -= b.dmg; p.lastHit = now;
              if (p.hp <= 0) handlePlayerKO(r, p);
              else if (p.conn) p.conn.send(youMsg(p));
            }
            break;
          }
        }
      }
      if (hit) r.bullets.splice(i, 1);
    }
  }
}, 50);

function handlePlayerKO(r, p) {
  p.hp = maxHp(p);
  p.combo = 0; p.feverUntil = 0;
  if (p.bag > 0) {
    const loss = Math.ceil(p.bag * 0.25);
    p.bagValue = Math.max(0, Math.round(p.bagValue * (1 - loss / p.bag)));
    p.bag -= loss;
  }
  p.riding = 0; p.mounted = true;
  p.x = W * CELL / 2; p.y = H * CELL / 2 + Math.round(CFG.silo * H * CELL / 2) + 45;
  p.mx = p.x; p.my = p.y;
  broadcast(r, { t: 'fx', k: 'ko', id: p.id, n: p.name });
  if (p.conn) p.conn.send(youMsg(p));
}

// ---------------- 10 Hz state broadcast ----------------
let tick = 0;
setInterval(() => {
  tick++;
  const now = Date.now();
  for (const r of rooms.values()) {
    if (!r.conns.size) { r.pendingCuts.length = 0; r.newShots.length = 0; r.pendingRegrow.length = 0; continue; }
    const ps = [];
    for (const p of r.players.values()) if (p.conn) {
      ps.push([
        p.id, Math.round(p.x), Math.round(p.y), +p.a.toFixed(2),
        +(p.bag / stats(p, now).cap).toFixed(2), stats(p, now).radius,
        p.mounted !== false ? 1 : 0, Math.round(p.mx), Math.round(p.my), +(p.ma || 0).toFixed(2),
        carTier(p), p.up.turret || 0, p.gun === 'none' ? -1 : Math.max(0, WPK.indexOf(p.gun)),
        p.riding || 0, +(p.hp / maxHp(p)).toFixed(2), p.boost ? 1 : 0,
        // Extended fields (index 16+): fever, harvestDrone, laserDrone, hatIdx, trailIdx, jumpY
        p.feverUntil > now ? 1 : 0, p.drones.harvest || 0, p.drones.laser || 0,
        Math.max(0, HATK.indexOf(p.hat)), Math.max(0, TRAILK.indexOf(p.trail)), +(p.jy || 0).toFixed(2)
      ]);
    }
    const es = [...r.enemies.values()].map(e => [
      e.id, e.typeIdx, +e.x.toFixed(2), +e.z.toFixed(2), +e.a.toFixed(2), Math.ceil(e.hp), e.maxHp, e.carry || 0,
      bossShielded(r, e) ? 1 : 0, e.isBoss ? 1 : 0, now < (e.frozenUntil || 0) ? 1 : 0
    ]);
    const pks = [...r.pickups.values()].map(pk => [pk.id, pk.typeIdx, +pk.x.toFixed(1), +pk.z.toFixed(1)]);
    const gds = [...r.gadgets.values()].map(g => [g.id, g.kind === 'beacon' ? 1 : 0, +g.x.toFixed(1), +g.z.toFixed(1), +g.a.toFixed(2)]);
    const hzs = r.hazards.map(h => [h.id, h.x, h.z, h.rad, now >= h.eruptAt ? 1 : 0]);
    const sky = skyInfo(r, now);
    const boss = activeBoss(r);
    const bossHud = boss ? {
      name: boss.bossName || boss.type, hp: Math.ceil(boss.hp), maxHp: boss.maxHp,
      shielded: bossShielded(r, boss),
      pylons: [...r.enemies.values()].filter(x => x.type === 'pylon' && x.ownerBossId === boss.id).length
    } : null;
    const evHud = r.siege
      ? { kind: 'siege', title: '🌍 FINAL MOTHERSHIP SIEGE — Defend Homestead!', left: Math.max(0, Math.ceil((r.siege.endsAt - now) / 1000)) }
      : (r.event ? { kind: r.event.kind, title: r.event.title, left: Math.max(0, Math.ceil((r.event.endsAt - now) / 1000)) } : null);

    broadcast(r, {
      t: 'state', p: ps, c: r.pendingCuts, at: now, tc: r.team.totalCut,
      e: es, b: r.newShots, rg: r.pendingRegrow,
      pk: pks, gd: gds, hz: hzs,
      sky: [sky.idx, sky.left], boss: bossHud, ev: evHud
    });
    r.pendingCuts = []; r.newShots = []; r.pendingRegrow = [];
    if (tick % 30 === 0) broadcast(r, { t: 'players', l: playerList(r) });
  }
}, 100);

// ---------------- persistence ----------------
let dirty = false;
function save() {
  const data = { nextId, rooms: [...rooms.values()].filter(r => r.players.size).map(r => ({
    code: r.code, team: r.team,
    players: [...r.players.values()].map(({ conn, lastChat, lastShoot, lastTurret, lastHorn, lastBell, lastHit, lastCutAt, lastHDrone, lastLDrone, riding, boost, combo, feverCharge, feverUntil, buff, skillCdUntil, ...rest }) => rest)
  })) };
  try { fs.writeFileSync(SAVE, JSON.stringify(data)); } catch (e) { console.error('save failed', e.message); }
  dirty = false;
}
try {
  const d = JSON.parse(fs.readFileSync(SAVE, 'utf8'));
  nextId = d.nextId || 1;
  for (const rd of d.rooms || []) {
    const r = newRoom(rd.code); r.team = Object.assign({ donated: {}, done: [], totalCut: 0, won: false, activeBossProj: null }, rd.team);
    for (const p of rd.players) {
      p.conn = null;
      ensurePlayerDefaults(p);
      r.players.set(p.id, p);
    }
    rooms.set(r.code, r);
  }
  console.log(`Loaded ${rooms.size} saved world(s).`);
} catch { /* no save yet */ }
setInterval(() => { if (dirty) save(); }, 15000);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { save(); process.exit(0); });

// ---------------- HTTP ----------------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (p === '/health') {
    let online = 0; for (const r of rooms.values()) online += r.conns.size;
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, rooms: rooms.size, online, uptime: Math.floor(process.uptime()) }));
  }
  if (p === '/') p = '/index.html';
  const f = path.normalize(path.join(PUB, p));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('Not found'); }
    const cc = p.startsWith('/vendor/') ? 'public, max-age=86400' : 'no-cache';
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': cc });
    res.end(d);
  });
});

// ---------------- minimal WebSocket (RFC 6455) ----------------
class Conn {
  constructor(sock) {
    this.sock = sock; this.buf = Buffer.alloc(0); this.frag = null; this.open = true;
    sock.on('data', d => this.onData(d));
    sock.on('close', () => this.close());
    sock.on('error', () => this.close());
  }
  onData(d) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    while (this.open) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0], b1 = this.buf[1], fin = b0 & 0x80, op = b0 & 0x0f, masked = b1 & 0x80;
      let len = b1 & 0x7f, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      if (len > 1 << 20) return this.close();
      const mOff = off; if (masked) off += 4;
      if (this.buf.length < off + len) return;
      let payload = Buffer.from(this.buf.subarray(off, off + len));
      if (masked) { const mk = this.buf.subarray(mOff, mOff + 4); for (let i = 0; i < payload.length; i++) payload[i] ^= mk[i & 3]; }
      this.buf = this.buf.subarray(off + len);
      if (op === 0x8) return this.close();
      if (op === 0x9) { this.frame(0xA, payload); continue; }
      if (op === 0xA) continue;
      if (op === 0x1 || op === 0x2) { if (fin) this.emit(payload); else this.frag = [payload]; }
      else if (op === 0x0 && this.frag) { this.frag.push(payload); if (fin) { const all = Buffer.concat(this.frag); this.frag = null; this.emit(all); } }
    }
  }
  emit(p) { try { onMessage(this, p.toString('utf8')); } catch (e) { console.error(e); } }
  frame(op, data) {
    if (!this.open) return;
    const len = data.length; let h;
    if (len < 126) h = Buffer.from([0x80 | op, len]);
    else if (len < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(len, 2); }
    else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(len), 2); }
    this.sock.write(Buffer.concat([h, data]));
  }
  sendRaw(s) { this.frame(0x1, Buffer.from(s, 'utf8')); }
  send(obj) { this.sendRaw(JSON.stringify(obj)); }
  close() {
    if (!this.open) return;
    this.open = false;
    try { this.sock.end(Buffer.from([0x88, 0])); } catch { }
    setTimeout(() => this.sock.destroy(), 200);
    onClose(this);
  }
}
server.on('upgrade', (req, sock) => {
  const key = req.headers['sec-websocket-key'];
  if (!req.url.startsWith('/ws') || !key) return sock.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sock.setNoDelay(true);
  new Conn(sock);
});
setInterval(() => { for (const r of rooms.values()) for (const c of r.conns) c.frame(0x9, Buffer.alloc(0)); }, 25000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🌱 Mow The World (5-Act Expansion) is running!`);
  console.log(`   On this computer:  http://localhost:${PORT}`);
  for (const u of lanUrls()) console.log(`   Same Wi-Fi friends: ${u}`);
  console.log('');
});
