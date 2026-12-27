import * as THREE from 'three';

// ================= Wave 1 Hero Weapon & Articulated Hands Foundry =================
// Stylized High-Detail PC Indie craft (Fortnite / Deep Rock Galactic / Slime Rancher vibe):
// Procedural PBR Color + Bump + Roughness maps, Extrude/Lathe/Tube sculpted geometry,
// 5-finger articulated gloved hands, and real animated bolts/pumps/magazines/coils.

function mkCanvasTex(w, h, draw, { srgb = true, repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.userData = { shared: true };
  return t;
}

// Shared procedural PBR texture suite (tagged shared=true so disposeObj3D never frees them)
export const WTEX = {
  // Brushed machined gunmetal (albedo + scalar bump + scalar roughness)
  metalColor: mkCanvasTex(256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#464e5c'); g.addColorStop(0.5, '#353c48'); g.addColorStop(1, '#2a303b');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      c.fillStyle = `rgba(255,255,255,${(Math.sin(y * 1.7) * 0.5 + 0.5) * 0.045})`;
      c.fillRect(0, y, w, 1);
    }
    // Stylized machined panel seam & rivets
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1; c.strokeRect(12, 12, w - 24, h - 24);
    for (const [rx, ry] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) {
      c.fillStyle = '#1d222b'; c.beginPath(); c.arc(rx, ry, 5, 0, 7); c.fill();
      c.fillStyle = '#7c8799'; c.beginPath(); c.arc(rx - 1, ry - 1, 2.5, 0, 7); c.fill();
    }
  }, { srgb: true }),

  metalBump: mkCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = (i * 19) % h;
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)';
      c.fillRect(0, y, w, 1);
    }
    c.strokeStyle = '#303030'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20);
    for (const [rx, ry] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) {
      c.fillStyle = '#d8d8d8'; c.beginPath(); c.arc(rx, ry, 5, 0, 7); c.fill();
    }
  }, { srgb: false }),

  metalRough: mkCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#686868'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      c.fillRect((i * 53) % w, (i * 29) % h, 28, 3);
    }
  }, { srgb: false }),

  // Diamond-knurled rubber tactical grip (scalar bump map)
  knurlBump: mkCanvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#404040'; c.fillRect(0, 0, w, h);
    const step = 16;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        c.fillStyle = '#e0e0e0';
        c.beginPath();
        c.moveTo(x + step / 2, y + 2);
        c.lineTo(x + step - 2, y + step / 2);
        c.lineTo(x + step / 2, y + step - 2);
        c.lineTo(x + 2, y + step / 2);
        c.closePath(); c.fill();
      }
    }
  }, { srgb: false, repeat: [2, 2] }),

  // Stylized warm walnut wood grain (albedo + bump)
  walnutColor: mkCanvasTex(256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#6e3d1c'); g.addColorStop(0.5, '#854c24'); g.addColorStop(1, '#5e3215');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      const y = (i / 65) * h;
      c.strokeStyle = i % 3 === 0 ? 'rgba(38,16,4,0.34)' : 'rgba(195,125,65,0.16)';
      c.lineWidth = 2 + (i % 3);
      c.beginPath(); c.moveTo(0, y);
      c.bezierCurveTo(w * 0.33, y + Math.sin(i) * 9, w * 0.66, y - Math.cos(i) * 9, w, y + Math.sin(i * 0.7) * 5);
      c.stroke();
    }
  }, { srgb: true }),

  walnutBump: mkCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) {
      const y = (i / 80) * h;
      c.strokeStyle = i % 2 ? '#a8a8a8' : '#585858'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, y);
      c.bezierCurveTo(w * 0.35, y + Math.sin(i) * 7, w * 0.65, y - Math.cos(i) * 7, w, y);
      c.stroke();
    }
  }, { srgb: false }),

  // Ripstop tactical sleeve/glove fabric weave (scalar bump)
  fabricBump: mkCanvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#787878'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#a4a4a4'; c.lineWidth = 2;
    for (let i = -h; i < w + h; i += 8) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke();
      c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke();
    }
  }, { srgb: false, repeat: [3, 3] }),

  // Industrial hazard stripes for heavy weapons
  hazard: mkCanvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#f59e0b'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#18181b';
    for (let i = -h; i < w + h; i += 32) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 15, 0); c.lineTo(i + 15 - h, h); c.lineTo(i - h, h); c.closePath(); c.fill();
    }
  }, { srgb: true, repeat: [2, 1] })
};

// Shared weapon material factory (creates fresh lightweight materials reusing shared WTEX maps)
function makeMats() {
  return {
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x262c36, map: WTEX.metalColor, bumpMap: WTEX.metalBump, bumpScale: 0.008,
      roughnessMap: WTEX.metalRough, metalness: 0.72, roughness: 0.42, side: THREE.DoubleSide
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1, map: WTEX.metalColor, bumpMap: WTEX.metalBump, bumpScale: 0.007,
      roughnessMap: WTEX.metalRough, metalness: 0.88, roughness: 0.24
    }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xeff6ff, metalness: 0.94, roughness: 0.14 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xe6b647, metalness: 0.88, roughness: 0.22 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xd97736, metalness: 0.84, roughness: 0.28 }),
    polymer: new THREE.MeshStandardMaterial({
      color: 0x1c2129, bumpMap: WTEX.knurlBump, bumpScale: 0.012, metalness: 0.08, roughness: 0.86
    }),
    walnut: new THREE.MeshPhysicalMaterial({
      color: 0xc27b43, map: WTEX.walnutColor, bumpMap: WTEX.walnutBump, bumpScale: 0.01,
      roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.32
    }),
    paintYellow: new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b, bumpMap: WTEX.metalBump, bumpScale: 0.006,
      metalness: 0.25, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18
    }),
    paintOrange: new THREE.MeshPhysicalMaterial({
      color: 0xea580c, bumpMap: WTEX.metalBump, bumpScale: 0.006,
      metalness: 0.28, roughness: 0.3, clearcoat: 0.72, clearcoatRoughness: 0.2
    }),
    paintWhite: new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9, bumpMap: WTEX.metalBump, bumpScale: 0.005,
      metalness: 0.18, roughness: 0.22, clearcoat: 0.88, clearcoatRoughness: 0.12
    }),
    paintOlive: new THREE.MeshStandardMaterial({
      color: 0x4b5c3b, map: WTEX.metalColor, bumpMap: WTEX.metalBump, bumpScale: 0.009,
      metalness: 0.22, roughness: 0.62
    }),
    hazard: new THREE.MeshStandardMaterial({ map: WTEX.hazard, roughness: 0.45, metalness: 0.15 }),
    opticGlass: new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc, transparent: true, opacity: 0.26, roughness: 0.05, metalness: 0.1,
      clearcoat: 1.0, side: THREE.DoubleSide, depthWrite: false
    }),
    redShell: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.1 })
  };
}

// Helper: beveled extruded silhouette centered in Z
function extrudePart(pts, depth, bevel = 0.012, mat) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2
  });
  g.translate(0, 0, -depth / 2);
  return new THREE.Mesh(g, mat);
}

// Helper: Lathe barrel rotated to point along +X!
function latheBarrel(pts, segs, mat) {
  const v = pts.map(([r, x]) => new THREE.Vector2(r, x));
  const g = new THREE.LatheGeometry(v, segs);
  g.rotateZ(-Math.PI / 2); // Y -> +X
  return new THREE.Mesh(g, mat);
}

// Helper: Picatinny notched top rail along +X
function addPicatinnyRail(parent, x0, x1, y, w, mat) {
  const len = x1 - x0;
  const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.014, w), mat);
  base.position.set((x0 + x1) / 2, y, 0);
  parent.add(base);
  const count = Math.max(2, Math.floor(len / 0.036));
  for (let i = 0; i < count; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.01, w * 1.15), mat);
    t.position.set(x0 + 0.018 + i * (len / count), y + 0.01, 0);
    parent.add(t);
  }
}

// Helper: Styled Holographic Reflex Optic with glass lens & HDR dot
function buildReflexOptic(M, dotHex = 0x22d3ee) {
  const g = new THREE.Group();
  const base = extrudePart([[-0.055, 0], [0.065, 0], [0.055, 0.022], [-0.045, 0.022]], 0.046, 0.004, M.darkMetal);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 8, 18, Math.PI), M.darkMetal);
  arch.rotation.y = Math.PI / 2; arch.position.set(0.012, 0.044, 0);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.042, 0.008), M.darkMetal); sideL.position.set(0.008, 0.036, -0.034);
  const sideR = sideL.clone(); sideR.position.z = 0.034;
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.033, 16), M.opticGlass);
  lens.rotation.y = Math.PI / 2; lens.position.set(0.017, 0.044, 0);
  const dotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(dotHex).multiplyScalar(2.0), toneMapped: false });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 8, 6), dotMat); dot.position.set(0.011, 0.044, 0);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.014, 10), M.brass);
  knob.rotation.x = Math.PI / 2; knob.position.set(-0.01, 0.022, 0.032);
  g.add(base, arch, sideL, sideR, lens, dot, knob);
  return { group: g, dotMat };
}

// ================= All 8 Sculpted Hero 3D Weapons =================
export function createHeroWeapon3D(kind = 'pistol') {
  const M = makeMats();
  const root = new THREE.Group();
  const anim = { slide: null, slideRestX: 0, mag: null, magRestY: 0, spin: null, holoDotMat: null, muzzleX: 0.55, muzzleY: 0.045, isPistol: false, isPump: false };

  if (kind === 'pistol') {
    // 1. RANCH BLASTER — Sci-Fi Frontier Precision Sidearm
    anim.isPistol = true; anim.muzzleX = 0.45; anim.muzzleY = 0.052;

    // Ergonomic sculpted polymer grip with walnut cheek inlays (cleanly proud of grip bevel — zero z-fighting!)
    const grip = extrudePart([[-0.065, -0.175], [0.022, -0.175], [0.055, -0.015], [-0.032, -0.015]], 0.054, 0.009, M.polymer);
    const inlayL = extrudePart([[-0.046, -0.152], [0.012, -0.152], [0.036, -0.036], [-0.018, -0.036]], 0.008, 0.003, M.walnut);
    inlayL.position.z = -0.037;
    const inlayR = inlayL.clone(); inlayR.position.z = 0.037;
    // Lower dust-cover frame + beveled trigger guard + curved trigger
    const lower = extrudePart([[-0.055, -0.025], [0.355, -0.025], [0.38, 0.018], [-0.045, 0.024]], 0.058, 0.007, M.darkMetal);
    const tGuard = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0075, 6, 14, Math.PI * 1.15), M.darkMetal);
    tGuard.position.set(0.078, -0.042, 0); tGuard.rotation.z = Math.PI * 0.96;
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.01), M.brass);
    trigger.position.set(0.072, -0.042, 0); trigger.rotation.z = -0.32;

    // Removable Power-Cell Magazine (animated during [R] reload!)
    const mag = new THREE.Group();
    const magBody = extrudePart([[-0.048, -0.195], [0.018, -0.195], [0.042, -0.045], [-0.024, -0.045]], 0.042, 0.005, M.steel);
    const magBase = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.062), M.brass); magBase.position.set(-0.016, -0.195, 0);
    const magGlow = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.048), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x38bdf8).multiplyScalar(1.8), toneMapped: false }));
    magGlow.position.set(-0.005, -0.12, 0);
    mag.add(magBody, magBase, magGlow);
    anim.mag = mag; anim.magRestY = 0;

    // Reciprocating Two-Tone Machined Top Slide (kicks back on every shot!)
    const slide = new THREE.Group();
    const slideMesh = extrudePart([[-0.068, 0.018], [0.37, 0.018], [0.39, 0.068], [0.34, 0.095], [-0.052, 0.095]], 0.068, 0.009, M.steel);
    const ventMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x38bdf8).multiplyScalar(1.8), toneMapped: false });
    for (let i = 0; i < 4; i++) {
      // Rear gripping serrations (cleanly proud of slide bevel)
      const ser = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.046, 0.090), M.darkMetal);
      ser.position.set(-0.022 + i * 0.022, 0.056, 0); slide.add(ser);
    }
    for (const vz of [-0.045, 0.045]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.008), ventMat); strip.position.set(0.21, 0.06, vz); slide.add(strip);
    }
    const ejPort = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.032, 0.014), M.brass); ejPort.position.set(0.11, 0.072, 0.041);
    const fSight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.012), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4ade80).multiplyScalar(1.9), toneMapped: false }));
    fSight.position.set(0.355, 0.108, 0);
    slide.add(slideMesh, ejPort, fSight);
    anim.slide = slide; anim.slideRestX = 0;

    // Fluted Lathe Barrel + Compensator + Under-Barrel Laser Module + Reflex Sight
    const brl = latheBarrel([[0.026, 0.12], [0.026, 0.38], [0.034, 0.39], [0.034, 0.435], [0.02, 0.44]], 14, M.darkMetal);
    brl.position.y = 0.054;
    const laserPod = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.042), M.darkMetal); laserPod.position.set(0.27, -0.044, 0);
    const laserEye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3b30).multiplyScalar(1.9), toneMapped: false }));
    laserEye.position.set(0.33, -0.044, 0);
    const optic = buildReflexOptic(M, 0x22d3ee);
    optic.group.position.set(0.05, 0.102, 0);
    anim.holoDotMat = optic.dotMat;

    root.add(grip, inlayL, inlayR, lower, tGuard, trigger, mag, slide, brl, laserPod, laserEye, optic.group);

  } else if (kind === 'shotgun') {
    // 2. TURF SCATTERGUN — Heavy Walnut & Steel Trench Pump-Action
    anim.isPump = true; anim.muzzleX = 0.88; anim.muzzleY = 0.068;

    // Contoured walnut buttstock + rubber recoil pad
    const stock = extrudePart([[-0.34, -0.14], [-0.04, -0.045], [0.02, 0.035], [-0.14, 0.022], [-0.34, -0.02]], 0.064, 0.014, M.walnut);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.135, 0.08), M.polymer); pad.position.set(-0.35, -0.08, 0);
    // Heavy beveled steel receiver + side ejection port + brass shell lifter
    const rec = extrudePart([[-0.01, -0.035], [0.29, -0.035], [0.31, 0.088], [0.01, 0.088]], 0.078, 0.012, M.darkMetal);
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.038, 0.014), M.chrome); bolt.position.set(0.15, 0.048, 0.046);
    const tGuard = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 6, 14, Math.PI * 1.1), M.steel);
    tGuard.position.set(0.06, -0.05, 0); tGuard.rotation.z = Math.PI;
    // Side-saddle rack holding 4 crisp red brass-capped shotgun shells!
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.052, 0.014), M.polymer); saddle.position.set(0.12, 0.022, -0.052);
    for (let i = 0; i < 4; i++) {
      const sx = 0.06 + i * 0.04;
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.058, 10), M.redShell); sh.position.set(sx, 0.03, -0.064);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 10), M.brass); cap.position.set(sx, -0.004, -0.064);
      root.add(sh, cap);
    }
    // Twin heavy barrels (upper barrel + heatshield shroud + lower tube magazine)
    const brlTop = latheBarrel([[0.029, 0.28], [0.029, 0.78], [0.036, 0.80], [0.036, 0.87], [0.022, 0.88]], 14, M.steel);
    brlTop.position.set(0, 0.066, 0);
    const tubeMag = latheBarrel([[0.024, 0.28], [0.024, 0.74], [0.03, 0.76], [0.024, 0.78]], 12, M.darkMetal);
    tubeMag.position.set(0, 0.006, 0);
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.095, 0.058), M.brass); clamp.position.set(0.71, 0.038, 0);
    // Perforated barrel heatshield
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.42, 12, 1, true, -Math.PI * 0.4, Math.PI * 0.8), M.darkMetal);
    shield.rotation.z = -Math.PI / 2; shield.rotation.x = Math.PI / 2; shield.position.set(0.51, 0.068, 0);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), M.brass); bead.position.set(0.84, 0.108, 0);

    // Animated ribbed walnut Pump Forend (slides back & forth when firing!)
    const pump = new THREE.Group();
    const pumpCore = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.24, 14), M.walnut);
    pumpCore.rotation.z = Math.PI / 2; pumpCore.position.set(0.49, 0.005, 0);
    pump.add(pumpCore);
    for (let i = -3; i <= 3; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.006, 6, 14), M.walnut);
      rib.rotation.y = Math.PI / 2; rib.position.set(0.49 + i * 0.03, 0.005, 0); pump.add(rib);
    }
    anim.slide = pump; anim.slideRestX = 0;

    // Reloadable shell tube group (visibly feeds red brass shell during [R] reload!)
    const mag = new THREE.Group();
    const loadShell = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.068, 10), M.redShell);
    loadShell.rotation.z = Math.PI / 2; loadShell.position.set(0.18, -0.028, 0); loadShell.visible = false;
    mag.add(loadShell); anim.mag = mag; anim.magRestY = 0; anim.loadShell = loadShell;

    addPicatinnyRail(root, 0.04, 0.27, 0.10, 0.046, M.darkMetal);
    const optic = buildReflexOptic(M, 0xff9f1c); optic.group.position.set(0.11, 0.108, 0);
    anim.holoDotMat = optic.dotMat;
    root.add(stock, pad, rec, bolt, tGuard, saddle, brlTop, tubeMag, clamp, shield, bead, pump, mag, optic.group);

  } else if (kind === 'rifle') {
    // 3. PULSE RIFLE — Tactical Sci-Fi Full-Auto Carbine
    anim.muzzleX = 0.94; anim.muzzleY = 0.056;

    const stock = extrudePart([[-0.32, -0.08], [-0.04, -0.025], [-0.04, 0.055], [-0.14, 0.072], [-0.32, 0.045]], 0.058, 0.01, M.polymer);
    const grip = extrudePart([[-0.03, -0.17], [0.035, -0.17], [0.07, -0.02], [0.005, -0.02]], 0.048, 0.008, M.polymer);
    const rec = extrudePart([[-0.04, -0.03], [0.46, -0.03], [0.48, 0.092], [-0.02, 0.092]], 0.074, 0.011, M.darkMetal);
    const shroud = extrudePart([[0.44, -0.015], [0.74, 0.005], [0.75, 0.084], [0.44, 0.088]], 0.068, 0.009, M.steel);
    const tGuard = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 6, 12, Math.PI * 1.1), M.darkMetal);
    tGuard.position.set(0.105, -0.048, 0); tGuard.rotation.z = Math.PI;

    // Glowing plasma side rails + curved blue energy conduit tube (cleanly outside receiver bevel!)
    const cyanGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x38bdf8).multiplyScalar(1.85), toneMapped: false });
    for (const sz of [-0.051, 0.051]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.009), cyanGlow); strip.position.set(0.28, 0.046, sz); root.add(strip);
      const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.45, 0.045, sz * 1.02), new THREE.Vector3(0.56, 0.072, sz * 1.18), new THREE.Vector3(0.68, 0.048, sz * 1.02)
      ]), 16, 0.009, 6, false), cyanGlow);
      root.add(hose);
    }

    // Reciprocating side charging bolt
    const slide = new THREE.Group();
    const boltBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.016), M.chrome); boltBody.position.set(0.26, 0.068, 0.045);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.042, 8), M.brass); handle.rotation.x = Math.PI / 2; handle.position.set(0.31, 0.068, 0.064);
    slide.add(boltBody, handle); anim.slide = slide; anim.slideRestX = 0;

    // Curved Removable Energy Magazine (drops out during [R] reload!)
    const mag = new THREE.Group();
    const magMesh = extrudePart([[0.19, -0.03], [0.28, -0.03], [0.33, -0.22], [0.24, -0.24]], 0.048, 0.007, M.darkMetal);
    const magWin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.13, 0.056), cyanGlow); magWin.position.set(0.265, -0.135, 0); magWin.rotation.z = 0.25;
    mag.add(magMesh, magWin); anim.mag = mag; anim.magRestY = 0;

    // Fluted heavy barrel + 3-prong flash suppressor + angled foregrip
    const brl = latheBarrel([[0.022, 0.72], [0.022, 0.87], [0.032, 0.89], [0.032, 0.94], [0.018, 0.95]], 14, M.darkMetal);
    brl.position.y = 0.052;
    const muzzleGlow = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 6, 14), cyanGlow); muzzleGlow.rotation.y = Math.PI / 2; muzzleGlow.position.set(0.92, 0.052, 0);
    const foreGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.11, 10), M.polymer); foreGrip.position.set(0.56, -0.058, 0); foreGrip.rotation.z = 0.22;

    addPicatinnyRail(root, 0.02, 0.70, 0.104, 0.046, M.darkMetal);
    const optic = buildReflexOptic(M, 0x38bdf8); optic.group.position.set(0.18, 0.112, 0); optic.group.scale.setScalar(1.18);
    anim.holoDotMat = optic.dotMat;
    root.add(stock, grip, rec, shroud, tGuard, slide, mag, brl, muzzleGlow, foreGrip, optic.group);

  } else if (kind === 'plasma') {
    // 4. ALIEN PLASMA CANNON — Heavy Prototype Containment Launcher
    anim.muzzleX = 0.86; anim.muzzleY = 0.05;

    const body = extrudePart([[-0.18, -0.06], [0.36, -0.06], [0.40, 0.14], [-0.12, 0.14]], 0.14, 0.018, M.darkMetal);
    const armorL = extrudePart([[-0.10, -0.02], [0.28, -0.02], [0.25, 0.11], [-0.08, 0.11]], 0.024, 0.008, M.paintYellow); armorL.position.z = -0.086;
    const armorR = armorL.clone(); armorR.position.z = 0.086;
    const grip = extrudePart([[-0.06, -0.19], [0.02, -0.19], [0.05, -0.04], [-0.03, -0.04]], 0.054, 0.009, M.polymer);

    // Top & bottom brass guide rails + magnetic flared containment bell
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.032, 0.048), M.brass); rTop.position.set(0.56, 0.145, 0);
    const rBot = rTop.clone(); rBot.position.y = -0.045;
    const bell = latheBarrel([[0.075, 0.66], [0.115, 0.72], [0.145, 0.82], [0.135, 0.84], [0.095, 0.78]], 18, M.darkMetal);
    bell.position.y = 0.05;
    const bellLip = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 20), M.brass); bellLip.rotation.y = Math.PI / 2; bellLip.position.set(0.83, 0.05, 0);

    // Spinning Electromagnetic Containment Rings + Glowing Unstable Plasma Core!
    const spin = new THREE.Group(); spin.position.set(0.52, 0.05, 0);
    const plasmaMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x52ff7a).multiplyScalar(1.9), toneMapped: false });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.088, 1), plasmaMat);
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.3, wireframe: true }));
    spin.add(core, aura);
    for (let i = -1; i <= 1; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.016, 8, 18), M.brass);
      coil.rotation.y = Math.PI / 2; coil.position.x = i * 0.09; spin.add(coil);
    }
    anim.spin = spin;

    // Braided side energy hoses
    for (const sz of [-0.095, 0.095]) {
      const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.12, -0.02, sz), new THREE.Vector3(0.28, -0.09, sz * 1.25), new THREE.Vector3(0.46, -0.02, sz * 0.9)
      ]), 18, 0.014, 7, false), M.polymer);
      root.add(hose);
    }

    // Removable pressurized green plasma canister under belly (windowed steel caps so glowing core shines!)
    const mag = new THREE.Group();
    const canTop = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.036, 14), M.steel); canTop.position.set(0.20, -0.078, 0);
    const canBot = canTop.clone(); canBot.position.y = -0.202;
    const canCore = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.108, 12), plasmaMat); canCore.position.set(0.20, -0.14, 0);
    mag.add(canTop, canBot, canCore); anim.mag = mag; anim.magRestY = 0;

    const optic = buildReflexOptic(M, 0x52ff7a); optic.group.position.set(0.12, 0.15, 0); optic.group.scale.setScalar(1.25);
    anim.holoDotMat = optic.dotMat;
    root.add(body, armorL, armorR, grip, rTop, rBot, bell, bellLip, spin, mag, optic.group);

  } else if (kind === 'flamer') {
    // 5. BLAZE FLAMETHROWER — Industrial Pyromancer Twin-Tank Rig
    anim.muzzleX = 0.92; anim.muzzleY = 0.055;

    const frame = extrudePart([[-0.16, -0.04], [0.46, -0.04], [0.48, 0.10], [-0.14, 0.10]], 0.095, 0.012, M.darkMetal);
    const grip = extrudePart([[-0.04, -0.18], [0.03, -0.18], [0.06, -0.03], [-0.01, -0.03]], 0.05, 0.008, M.polymer);
    const hazBand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.126), M.hazard); hazBand.position.set(0.18, 0.075, 0);

    // Removable Twin Pressurized Fuel Canisters (drop out on reload!)
    const mag = new THREE.Group();
    for (const tz of [-0.088, 0.088]) {
      const tank = latheBarrel([[0.048, -0.14], [0.062, -0.10], [0.062, 0.14], [0.044, 0.18], [0.02, 0.19]], 14, M.paintOrange);
      tank.position.set(0.14, -0.065, tz);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.008, 6, 14), M.darkMetal);
      strap.rotation.y = Math.PI / 2; strap.position.set(0.14, -0.065, tz);
      const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.32, -0.065, tz), new THREE.Vector3(0.42, -0.04, tz * 0.9), new THREE.Vector3(0.46, 0.03, tz * 0.45)
      ]), 14, 0.012, 6, false), M.copper);
      mag.add(tank, strap, hose);
    }
    anim.mag = mag; anim.magRestY = 0;

    // Perforated steel flame shroud + brass injector + live flickering pilot flame!
    const barrel = latheBarrel([[0.038, 0.44], [0.038, 0.78], [0.056, 0.82], [0.052, 0.88], [0.032, 0.89]], 14, M.brass);
    barrel.position.y = 0.052;
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.34, 14, 1, true), M.darkMetal);
    shroud.rotation.z = Math.PI / 2; shroud.position.set(0.62, 0.052, 0);
    const igniter = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.76, -0.01, 0), new THREE.Vector3(0.86, -0.02, 0), new THREE.Vector3(0.90, 0.02, 0)
    ]), 10, 0.007, 6, false), M.copper);
    const pilot = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.075, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6b00).multiplyScalar(2.0), toneMapped: false }));
    pilot.position.set(0.90, 0.055, 0); pilot.rotation.z = -0.35;

    const optic = buildReflexOptic(M, 0xff6b00); optic.group.position.set(0.14, 0.112, 0);
    anim.holoDotMat = optic.dotMat;
    root.add(frame, grip, hazBand, mag, barrel, shroud, igniter, pilot, optic.group);

  } else if (kind === 'cryo') {
    // 6. CRYO FREEZE RAY — Glossy Arctic-White Liquid-Nitrogen Emitter
    anim.muzzleX = 0.86; anim.muzzleY = 0.052;

    const chassis = extrudePart([[-0.22, -0.045], [0.48, -0.045], [0.54, 0.06], [0.46, 0.11], [-0.16, 0.11]], 0.105, 0.016, M.paintWhite);
    const trim = extrudePart([[-0.12, -0.052], [0.42, -0.052], [0.44, 0.015], [-0.10, 0.015]], 0.128, 0.008, M.darkMetal);
    const grip = extrudePart([[-0.04, -0.18], [0.03, -0.18], [0.06, -0.03], [-0.01, -0.03]], 0.05, 0.008, M.polymer);

    const iceGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x67e8f9).multiplyScalar(1.9), toneMapped: false });
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.42, roughness: 0.08, clearcoat: 1.0 });

    // Removable Frosted Liquid-Nitrogen Cryo Cell
    const mag = new THREE.Group();
    const tankGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.24, 14), glassM);
    tankGlass.rotation.z = Math.PI / 2; tankGlass.position.set(0.24, 0.075, 0);
    const tankCore = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.21, 10), iceGlow);
    tankCore.rotation.z = Math.PI / 2; tankCore.position.set(0.24, 0.075, 0);
    mag.add(tankGlass, tankCore); anim.mag = mag; anim.magRestY = 0;

    // Coiled chrome condenser tubes
    for (const sz of [-0.068, 0.068]) {
      const pipe = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.05, 0.05, sz), new THREE.Vector3(0.25, -0.03, sz * 1.25), new THREE.Vector3(0.50, 0.04, sz)
      ]), 18, 0.011, 6, false), M.chrome);
      root.add(pipe);
    }

    // Spinning Frost-Crystal Focusing Fins + Emitter Core
    const spin = new THREE.Group(); spin.position.set(0.66, 0.052, 0);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), iceGlow); crystal.scale.set(1.5, 0.9, 0.9); crystal.position.x = 0.08;
    spin.add(crystal);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.052), M.paintWhite);
      fin.position.set(0.02, Math.cos(ang) * 0.072, Math.sin(ang) * 0.072);
      fin.rotation.x = -ang; spin.add(fin);
    }
    anim.spin = spin;

    const optic = buildReflexOptic(M, 0x67e8f9); optic.group.position.set(0.06, 0.125, 0);
    anim.holoDotMat = optic.dotMat;
    root.add(chassis, trim, grip, mag, spin, optic.group);

  } else if (kind === 'railgun') {
    // 7. HYPER RAILGUN — Electromagnetic Accelerator Sniper
    anim.muzzleX = 1.12; anim.muzzleY = 0.056;

    const stock = extrudePart([[-0.36, -0.10], [-0.04, -0.04], [-0.04, 0.06], [-0.18, 0.085], [-0.36, 0.05]], 0.062, 0.01, M.polymer);
    const body = extrudePart([[-0.06, -0.05], [0.42, -0.05], [0.45, 0.11], [-0.04, 0.11]], 0.092, 0.012, M.darkMetal);
    const grip = extrudePart([[-0.02, -0.18], [0.04, -0.18], [0.07, -0.03], [0.01, -0.03]], 0.05, 0.008, M.polymer);

    // Recoiling Twin Electromagnetic Accelerator Rails + Glowing Violet Arc Channel!
    const slide = new THREE.Group();
    const railTop = extrudePart([[0.40, 0.072], [1.06, 0.072], [1.10, 0.095], [1.06, 0.118], [0.40, 0.118]], 0.056, 0.007, M.steel);
    const railBot = extrudePart([[0.40, -0.026], [1.04, -0.026], [1.08, 0.0], [1.04, 0.022], [0.40, 0.022]], 0.056, 0.007, M.steel);
    const vioGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc084fc).multiplyScalar(2.0), toneMapped: false });
    const arc = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.026, 0.022), vioGlow); arc.position.set(0.74, 0.047, 0);
    slide.add(railTop, railBot, arc);
    for (let i = 0; i < 6; i++) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.115, 0.092), i % 2 ? M.darkMetal : M.steel);
      cap.position.set(0.47 + i * 0.095, 0.047, 0);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.042, 0.104), vioGlow); led.position.set(0.47 + i * 0.095, 0.047, 0);
      slide.add(cap, led);
    }
    anim.slide = slide; anim.slideRestX = 0;

    // Removable High-Voltage Capacitor Pack
    const mag = new THREE.Group();
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.076), M.darkMetal); pack.position.set(0.24, -0.115, 0);
    const packGlow = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.045, 0.084), vioGlow); packGlow.position.set(0.24, -0.115, 0);
    mag.add(pack, packGlow); anim.mag = mag; anim.magRestY = 0;

    // Sculpted Tactical Sniper Scope with Sapphire Lens + Glowing Reticle
    const scope = new THREE.Group(); scope.position.set(0.18, 0.17, 0);
    const scTube = latheBarrel([[0.036, -0.16], [0.028, -0.08], [0.026, 0.08], [0.044, 0.15], [0.044, 0.21]], 16, M.darkMetal);
    const scLens = new THREE.Mesh(new THREE.CircleGeometry(0.038, 14), M.opticGlass); scLens.rotation.y = Math.PI / 2; scLens.position.x = 0.205;
    const scLensBack = new THREE.Mesh(new THREE.CircleGeometry(0.032, 14), M.opticGlass); scLensBack.rotation.y = -Math.PI / 2; scLensBack.position.x = -0.155;
    const scDotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc084fc).multiplyScalar(2.0), toneMapped: false });
    const scDot = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), scDotMat); scDot.position.x = -0.13;
    const mount1 = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.055, 0.042), M.steel); mount1.position.set(-0.04, -0.04, 0);
    const mount2 = mount1.clone(); mount2.position.x = 0.08;
    scope.add(scTube, scLens, scLensBack, scDot, mount1, mount2);
    anim.holoDotMat = scDotMat;

    root.add(stock, body, grip, slide, mag, scope);

  } else {
    // 8. SWARM ROCKET LAUNCHER — Quad-Cell Guided Warhead Pod
    anim.muzzleX = 0.80; anim.muzzleY = 0.075;

    const pod = extrudePart([[-0.24, -0.06], [0.64, -0.06], [0.68, 0.20], [-0.20, 0.20]], 0.22, 0.018, M.paintOlive);
    const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.28, 0.26), M.darkMetal); band1.position.set(-0.06, 0.07, 0);
    const band2 = band1.clone(); band2.position.x = 0.48;
    const haz = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.054, 0.264), M.hazard); haz.position.set(0.22, 0.165, 0);
    const grip = extrudePart([[0.04, -0.20], [0.12, -0.20], [0.15, -0.05], [0.07, -0.05]], 0.056, 0.009, M.polymer);
    const rearBell = latheBarrel([[0.095, -0.24], [0.13, -0.34], [0.14, -0.38]], 16, M.darkMetal); rearBell.position.y = 0.07;

    // Removable Quad-Warhead Cassette (slides out during reload!)
    const mag = new THREE.Group();
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.3 });
    for (const [ry, rz] of [[0.13, -0.055], [0.13, 0.055], [0.01, -0.055], [0.01, 0.055]]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.14, 14), M.darkMetal);
      tube.rotation.z = Math.PI / 2; tube.position.set(0.66, ry, rz);
      const war = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.115, 12), tipMat);
      war.rotation.z = -Math.PI / 2; war.position.set(0.75, ry, rz);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.005, 6, 12), M.brass);
      ring.rotation.y = Math.PI / 2; ring.position.set(0.71, ry, rz);
      mag.add(tube, war, ring);
    }
    anim.mag = mag; anim.magRestY = 0;

    // Side Smart Target-Acquisition Rangefinder Optic
    const tracker = new THREE.Group(); tracker.position.set(0.24, 0.16, -0.165);
    const tBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.095), M.darkMetal);
    const tLensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3b30).multiplyScalar(1.9), toneMapped: false });
    const tLens = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), tLensMat); tLens.rotation.z = Math.PI / 2; tLens.position.x = 0.12;
    tracker.add(tBox, tLens);
    anim.holoDotMat = tLensMat;

    root.add(pod, band1, band2, haz, grip, rearBell, mag, tracker);
  }

  return { group: root, anim };
}

// ================= Articulated 5-Finger Stylized First-Person Hands =================
function buildArticulatedArm(isLeft, sleeveMat, cuffMat, gloveMat, knuckleMat, skinMat, watchGlowMat) {
  const g = new THREE.Group();
  const s = isLeft ? -1 : 1;

  // Sculpted Lathe forearm tapering cleanly from muscular elbow to wrist!
  const armPts = [
    new THREE.Vector2(0.062, 0.0), new THREE.Vector2(0.056, 0.05),
    new THREE.Vector2(0.068, 0.18), new THREE.Vector2(0.084, 0.36), new THREE.Vector2(0.092, 0.48)
  ];
  const armGeo = new THREE.LatheGeometry(armPts, 14);
  armGeo.rotateX(Math.PI / 2); // Y -> +Z (back toward camera/shoulder)
  const forearm = new THREE.Mesh(armGeo, sleeveMat);
  forearm.position.set(0, -0.015, 0.03);

  // Rolled jacket cuff + ribbed wrist guard
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.055, 14), cuffMat);
  cuff.rotation.x = Math.PI / 2; cuff.position.set(0, -0.015, 0.045);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.054, 0.065, 12), gloveMat);
  wrist.rotation.x = Math.PI / 2; wrist.position.set(0, -0.012, -0.01);
  g.add(forearm, cuff, wrist);

  // Glowing Tactical Chrono-Watch on Left Wrist (pulses gold during Fever!)
  if (isLeft && watchGlowMat) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.01, 6, 16), knuckleMat);
    strap.position.set(0, -0.012, 0.008);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.016, 0.056), knuckleMat);
    bezel.position.set(0, 0.048, 0.008);
    const dial = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.018, 0.042), watchGlowMat);
    dial.position.set(0, 0.05, 0.008);
    g.add(strap, bezel, dial);
  }

  // Sculpted beveled palm + armored carbon knuckle guard
  const palm = extrudePart([[-0.044, -0.048], [0.044, -0.048], [0.05, 0.045], [-0.048, 0.048]], 0.048, 0.012, gloveMat);
  palm.rotation.x = Math.PI / 2; palm.position.set(0, -0.012, -0.072);
  const knuck = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.024, 0.032), knuckleMat);
  knuck.position.set(0, 0.022, -0.102);
  g.add(palm, knuck);

  // 4 Articulated Curled Fingers (proximal gloved segment + exposed skin fingertip!)
  const fingerOffsets = [-0.036, -0.012, 0.012, 0.035];
  const fingerLens = [0.044, 0.048, 0.044, 0.036];
  for (let i = 0; i < 4; i++) {
    const fg = new THREE.Group();
    fg.position.set(fingerOffsets[i] * s, 0.004, -0.118);
    const isIndex = i === 0;
    // Right index extends cleanly onto trigger; other fingers curl naturally around grip!
    fg.rotation.x = (!isLeft && isIndex) ? -0.25 : -0.82 - i * 0.06;
    const p1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, fingerLens[i] * 0.65, 5, 8), gloveMat);
    p1.rotation.x = Math.PI / 2; p1.position.z = -fingerLens[i] * 0.42;
    const p2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0102, fingerLens[i] * 0.55, 5, 8), skinMat);
    p2.rotation.x = Math.PI / 2 + ((!isLeft && isIndex) ? -0.45 : -0.95);
    p2.position.set(0, -0.018, -fingerLens[i] * 0.92);
    fg.add(p1, p2);
    g.add(fg);
  }

  // Articulated Opposable Thumb wrapping cleanly over the side!
  const thumb = new THREE.Group();
  thumb.position.set(-s * 0.048, 0.005, -0.062);
  thumb.rotation.set(-0.32, s * 0.55, -s * 0.35);
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.032, 5, 8), gloveMat);
  t1.rotation.x = Math.PI / 2; t1.position.z = -0.02;
  const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.026, 5, 8), skinMat);
  t2.rotation.x = Math.PI / 2 - 0.35; t2.position.set(0, -0.008, -0.052);
  thumb.add(t1, t2);
  g.add(thumb);

  return g;
}

export function createHeroHands3D(color) {
  const root = new THREE.Group();
  const swayGrp = new THREE.Group();
  root.add(swayGrp);

  const sleeveMat = new THREE.MeshPhysicalMaterial({
    color, bumpMap: WTEX.fabricBump, bumpScale: 0.01, roughness: 0.82, sheen: 0.45, sheenRoughness: 0.65
  });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, bumpMap: WTEX.fabricBump, bumpScale: 0.008, roughness: 0.85 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x222730, bumpMap: WTEX.knurlBump, bumpScale: 0.009, roughness: 0.78, metalness: 0.1 });
  const knuckleMat = new THREE.MeshStandardMaterial({ color: 0x11151c, metalness: 0.55, roughness: 0.32 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.68 });
  const watchGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.75), toneMapped: false });

  const armR = buildArticulatedArm(false, sleeveMat, cuffMat, gloveMat, knuckleMat, skinMat, null);
  armR.position.set(0.055, -0.105, 0.095);
  armR.rotation.set(0.18, 0.16, -0.14);

  const armL = buildArticulatedArm(true, sleeveMat, cuffMat, gloveMat, knuckleMat, skinMat, watchGlowMat);
  armL.position.set(-0.088, -0.082, -0.145);
  armL.rotation.set(0.22, -0.52, 0.48);

  // Gun mount: hero weapons point +X, so rotation.y = +PI/2 points straight down -Z!
  const gunHolder = new THREE.Group();
  gunHolder.rotation.y = Math.PI / 2;
  gunHolder.scale.setScalar(0.76);

  const gunMeshSlot = new THREE.Group();
  gunHolder.add(gunMeshSlot);

  // Crisp 3D Starburst Muzzle Flash positioned dynamically per weapon barrel!
  const fpFlashMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe066).multiplyScalar(2.0), transparent: true, opacity: 0.95, toneMapped: false });
  const fpFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), fpFlashMat);
  fpFlash.scale.set(1.8, 0.9, 0.9);
  fpFlash.visible = false;
  gunHolder.add(fpFlash);

  swayGrp.add(armR, armL, gunHolder);

  const fp = {
    root, swayGrp, armR, armL, gunHolder, gunMeshSlot, fpFlash, fpFlashMat,
    sleeveMat, watchGlowMat, holoDotMat: null, anim: null,
    armLRest: new THREE.Vector3(-0.088, -0.082, -0.145),
    armRRest: new THREE.Vector3(0.055, -0.105, 0.095),
    gunKind: null, flashT: 0
  };
  setHeroFPGun(fp, 'pistol');
  return fp;
}

export function setHeroFPGun(fp, kind) {
  if (!fp || fp.gunKind === kind) return;
  fp.gunKind = kind;
  while (fp.gunMeshSlot.children.length) {
    const c = fp.gunMeshSlot.children[0]; fp.gunMeshSlot.remove(c);
    c.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m.map && !m.map.userData?.shared) m.map.dispose();
          m.dispose();
        }
      }
    });
  }
  if (!kind || kind === 'none') {
    // Holstered / Unarmed! Show relaxed articulated gloved hands at lower edges (with Chrono-Watch!)
    fp.anim = null;
    fp.holoDotMat = null;
    fp.fpFlash.visible = false;
    fp.gunHolder.visible = false;
    fp.armLRest.set(-0.27, -0.18, -0.02);
    fp.armL.rotation.set(0.32, -0.22, 0.24);
    fp.armRRest.set(0.27, -0.18, -0.02);
    fp.armR.rotation.set(0.32, 0.22, -0.24);
    fp.armL.position.copy(fp.armLRest);
    fp.armR.position.copy(fp.armRRest);
    return;
  }
  fp.gunHolder.visible = true;
  const built = createHeroWeapon3D(kind);
  fp.gunMeshSlot.add(built.group);
  fp.anim = built.anim;
  fp.holoDotMat = built.anim.holoDotMat;
  fp.fpFlash.position.set(built.anim.muzzleX, built.anim.muzzleY, 0);

  // Tailor left support hand grip & right hand pose to each weapon silhouette (zero floating/clipping!)
  if (kind === 'pistol') {
    fp.armLRest.set(-0.028, -0.118, 0.062);
    fp.armL.rotation.set(0.16, -0.26, 0.26);
    fp.armRRest.set(0.040, -0.100, 0.088);
    fp.armR.rotation.set(0.18, 0.14, -0.14);
  } else if (kind === 'shotgun') {
    fp.armLRest.set(-0.056, -0.058, -0.265);
    fp.armL.rotation.set(0.24, -0.42, 0.62);
    fp.armRRest.set(0.050, -0.095, 0.092);
    fp.armR.rotation.set(0.18, 0.16, -0.14);
  } else if (kind === 'rocket' || kind === 'plasma') {
    fp.armLRest.set(-0.092, -0.072, -0.22);
    fp.armL.rotation.set(0.24, -0.40, 0.56);
    fp.armRRest.set(0.062, -0.122, 0.085);
    fp.armR.rotation.set(0.18, 0.16, -0.14);
  } else {
    fp.armLRest.set(-0.068, -0.068, -0.235);
    fp.armL.rotation.set(0.22, -0.44, 0.52);
    fp.armRRest.set(0.050, -0.100, 0.090);
    fp.armR.rotation.set(0.18, 0.16, -0.14);
  }
  fp.armL.position.copy(fp.armLRest);
  fp.armR.position.copy(fp.armRRest);
}
