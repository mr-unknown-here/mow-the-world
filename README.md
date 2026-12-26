---
title: Mow The World
emoji: 🌱
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
---

# 🌱 Mow The World — 3D Co-op Mowing & Defense Simulator

A browser-based 3D co-op online simulator inspired by mana.gs games. Mow cosmic turf, defend Homestead Valley from **Bandit Thieves** & **Meteor Aliens**, hop off on foot to visit interactive 3D shops, evolve your personal 3D rig across 4 tiers, ride shotgun in a friend's Gunner Seat, and unlock new biomes until your crew builds **The World Mower**.

## Run Locally
Requires [Node.js](https://nodejs.org) 18+ (zero external npm packages to install — everything is self-contained):

```bash
node server.js
```

Open **http://localhost:3000**, pick your name & color, and click **Start Adventure**. Open a second browser tab with the same World Code (`VALLEY`) to test co-op right away!

---

## 🌍 Put It Online Free in 2 Minutes (Play with Friends Anywhere)

Because **Mow The World** is a zero-dependency Node.js HTTP + WebSocket server, it deploys straight to **Render.com** (free permanent HTTPS/WSS URL) or **Railway** with zero setup headaches.

### Option A: Render.com (Free Permanent Link — Recommended)
1. **Push this folder to a GitHub repository:**
   ```bash
   git init
   git add .
   git commit -m "Mow The World 3D Co-op"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/mow-the-world.git
   git push -u origin main
   ```
2. Go to **[dashboard.render.com](https://dashboard.render.com)** → click **New +** → **Blueprint** (or **Web Service**).
3. Connect your `mow-the-world` GitHub repo and click **Apply** (`render.yaml` automatically configures Node, `node server.js`, `/health`, and the Free tier).
4. Once Render shows **Live**, send your `https://mow-the-world-xxxx.onrender.com/?room=VALLEY` link to friends anywhere in the world! WebSockets (`wss://`) work automatically.

> **Tip:** Render's free tier spins down after ~15 minutes of inactivity and wakes up automatically in ~20 seconds when the first friend opens your link.

### Option B: Railway
1. Push this folder to GitHub (same Step 1 above).
2. Go to **[railway.com](https://railway.com)** → **New Project** → **Deploy from GitHub Repo** → select `mow-the-world` (`railway.json` configures the start command & healthcheck automatically).
3. Open **Settings → Networking → Generate Domain** to get your public `https://...up.railway.app` link!

### Option C: Same Wi-Fi / Instant Local Tunnel
- **Same Wi-Fi:** Click **🔗 Invite** inside the game for your LAN URL (e.g. `http://192.168.x.x:3000/?room=VALLEY`).
- **Quick Tunnel (no signup):** Run `npx localtunnel --port 3000` or `cloudflared tunnel --url http://localhost:3000` and share the link.

---

## ✨ Visual, Audio & 5-Act Gameplay Highlights (1–2+ Hour Campaign + Endless Prestige)
- **5 Biomes & 4 Multi-Phase Co-op Bosses:** Progress through **🌱 Backyard (`1×`) → 🌾 Golden Fields (`4×`) → 💠 Crystal Meadow (`15×`) → 🌋 Ember Crater (`35×`, timed Lava Geysers!) → 🌈 Rainbow Wilds (`80×`)**. Funding each Act summons a unique Co-op Boss (*Bandit King Rusted-Rig*, *Rogue Harvester Goliath*, *Commander Zorg's Dreadnought UFO* with **3 invulnerability Shield Pylons**, and the *Cosmic Vine Leviathan*), culminating in a **90-second Final Mothership Siege** and **Endless Prestige** (`+50%` loot, `+20%` weapon dmg & `+15` Meteor Gems per Prestige!).
- **Combo Streaks, 🔥 Fever Overdrive & Buried Loot:** Chain continuous mowing to build up to a `3×` Combo multiplier and ignite 15s **🔥 Fever Overdrive** (`2×` coins, `+32%` speed, `+30%` blade radius). Uncover buried **Treasure Chests**, **Power-Up Clovers** (Magnet / Rapid Fire / Shield), **Cryo Crystals**, and **☄️ Meteor Gems**!
- **4 Dynamic World Events & Live 3-Slot Quests:** React together to **☄️ Meteor Showers**, **🚚 Armored Gold Convoys**, **📦 Team Supply Airdrops**, and **🛸 Dual UFO Surges**, while completing rotating Quests for Coins & Gems.
- **🧪 Dr. Sprout's Tech Lab & 8-Weapon Armory:** Unlock `[R]` Active Car Skills (**Mega-Magnet Pulse**, **EMP Shockwave**, **Orbital Solar Beam**), orbiting **Companion Hover-Drones** (Harvest & Laser), `[T]` deployable **Field Sentry Turrets & Repair Beacons**, **Cosmetic Hats & Car Trails**, and 8 guns (**Blaster, Shotgun, Pulse Rifle, Plasma Cannon, Flamethrower, Cryo Freeze-Ray, Piercing Railgun, Homing Rocket Launcher**).
- **Auto Day/Night Cycle (`L` / `☀️` button) & Gorgeous HDR 3D Engine (Three.js r186):** Automatic Day (`1×`) → Golden Sunset (`1.25×`) → Starlit Night (**`2×` Moonlit Rewards** + faster **Night-Stalker Aliens** + glowing streetlamps, headlights & selective HDR **UnrealBloomPass**), with manual sky override anytime.
- **Adaptive Procedural BGM & Layered SFX (`🎵` / `🔊`):** Cozy valley soundtrack that shifts dynamically into Combat, Boss Battle, Fever Overdrive, and Shop layers with full weapon, skill, drone, and engine audio.
- **Per-Player Progress & 4 Evolving 3D Car Tiers:** Every player (even across multiple browser tabs) owns their own car (`T0 Tractor` → `T1 Buggy` → `T2 Cyber-Rig` → `T3 Apex`), wallet, upgrades, quests, and cosmetics—plus **Co-op Gunner Seats (`G`)**!

## Controls (Full First-Person PC FPS + Evolving Cockpit!)
- **Move / Drive:** `WASD` or Arrow keys (strafe on foot · throttle/steer in First-Person Cockpit)
- **Look / Aim:** Click world for **Pointer-Lock 360° Mouse Look**
- **Shoot & Aim Down Sights (ADS):** **Left-Click** Shoot · **Right-Click** Aim Down Sights (`2×` **Headshot Crits** on enemy heads & Boss weakspots!)
- **Reload & Weapons:** **`R`** Reload Magazine · **`1`–`8`** or **Mouse Scroll** Swap Guns
- **Jump & Sprint / Nitro:** **`Space`** Jump (on foot) / Handbrake Drift (in car) · **`Shift`** Sprint / Nitro Boost
- **Active Car Skill & Field Sentry:** **`Q`** Active Skill · **`T`** Deploy Sentry Turret (`3 ☄️ Gems`)
- **Hop Off / On Your Car:** **`F`** (seamlessly swaps between **3D Hands Viewmodel** & **3D Driver Cockpit**!)
- **Co-op Gunner Seat:** **`G`** near a friend's car (First-Person 360° gunner deck + `35%` assist bonus!)
- **Interact / Shops / Bench:** **`E`** while looking at or near any NPC/building/prop
- **Horn / Whistle Car:** **`H`**
- **Camera & Pause Menu:** **`V`** Toggle **👁️ First-Person** ↔ **🎥 Chase** ↔ **🗺️ Isometric** · **`Esc`** Pause & FPS Settings (Sensitivity, FOV, Invert Y)
- **Atmosphere & Audio:** **`L`** Auto/Day/Sunset/Night · **`M`** Mute/Unmute Music · **`✨`** Toggle Bloom
- **Chat:** `Enter`
