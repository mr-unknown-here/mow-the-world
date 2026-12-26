import * as THREE from 'three';

// ================= Procedural Textures & Upgraded 3D Models =================

function roundRect2D(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function makeLabelSprite(text, bg, fg, fontPx = 28, padX = 18, scaleH = 0.68) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const font = `bold ${fontPx}px "Segoe UI", system-ui, sans-serif`; ctx.font = font;
  c.width = Math.ceil(ctx.measureText(text).width) + padX * 2; c.height = fontPx + 20;
  ctx.font = font; ctx.fillStyle = bg; roundRect2D(ctx, 2, 2, c.width - 4, c.height - 4, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, c.width / 2, c.height / 2 + 1);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(scaleH * (c.width / c.height), scaleH, 1); sp.renderOrder = 10; return sp;
}

function makeCanvasTex(size, drawFn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  drawFn(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.userData = { shared: true };
  return t;
}

// ---- Shared procedural texture library ----
export const TEX = (() => {
  const cobble = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#8b9096'; ctx.fillRect(0, 0, s, s);
    const rows = 8, cols = 4, rh = s / rows, cw = s / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = 152 + ((r * 37 + c * 73) & 31);
        ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 6})`;
        roundRect2D(ctx, c * cw + off + 2, r * rh + 2, cw - 4, rh - 4, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
  }, 6, 5);

  const wood = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#8d552b'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      const y = i * 32, d = ((i * 29) & 15) - 8;
      ctx.fillStyle = `rgb(${155 + d},${96 + d},${52 + d})`;
      ctx.fillRect(0, y + 1, s, 30);
      ctx.fillStyle = 'rgba(40,18,5,0.28)'; ctx.fillRect(0, y, s, 2);
      ctx.strokeStyle = 'rgba(70,32,8,0.16)'; ctx.lineWidth = 1.5;
      for (let g = 0; g < 3; g++) { ctx.beginPath(); ctx.moveTo(0, y + 8 + g * 8); ctx.bezierCurveTo(85, y + 5 + g * 8, 170, y + 12 + g * 8, s, y + 8 + g * 8); ctx.stroke(); }
    }
  }, 2, 2);

  const barnRed = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#b93327'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      const x = i * 32, d = ((i * 19) & 15) - 8;
      ctx.fillStyle = `rgb(${190 + d},${50 + d},${38 + d})`; ctx.fillRect(x + 1, 0, 30, s);
      ctx.fillStyle = 'rgba(55,10,6,0.35)'; ctx.fillRect(x, 0, 2, s);
    }
  }, 2, 1);

  const roofShingle = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#5e1710'; ctx.fillRect(0, 0, s, s);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
      const off = (r % 2) * 21, d = ((r * 23 + c * 17) & 15) - 7;
      ctx.fillStyle = `rgb(${118 + d},${32 + d},${24 + d})`;
      roundRect2D(ctx, (c * 43 + off) % (s + 20) - 10, r * 32 + 2, 39, 28, 5); ctx.fill();
    }
  }, 2, 2);

  const corrugated = makeCanvasTex(128, (ctx, s) => {
    for (let x = 0; x < s; x += 8) {
      const g = ctx.createLinearGradient(x, 0, x + 8, 0);
      g.addColorStop(0, '#1e535c'); g.addColorStop(0.45, '#3b8c98'); g.addColorStop(1, '#1c4c54');
      ctx.fillStyle = g; ctx.fillRect(x, 0, 8, s);
    }
  }, 3, 1);

  const siloMetal = makeCanvasTex(128, (ctx, s) => {
    for (let x = 0; x < s; x += 8) {
      const g = ctx.createLinearGradient(x, 0, x + 8, 0);
      g.addColorStop(0, '#9ea7b2'); g.addColorStop(0.5, '#dde3ea'); g.addColorStop(1, '#98a1ac');
      ctx.fillStyle = g; ctx.fillRect(x, 0, 8, s);
    }
  }, 4, 2);

  const camo = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#4e5d3e'; ctx.fillRect(0, 0, s, s);
    const cols = ['#38442c', '#63744c', '#3c3a2b', '#758258'];
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      const px = ((i * 73) % s), py = ((i * 119) % s);
      ctx.ellipse(px, py, 24 + (i % 5) * 8, 14 + (i % 4) * 6, (i % 6) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 1);

  const checker = makeCanvasTex(128, (ctx, s) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#e5e7eb' : '#1f2937';
      ctx.fillRect(x * 32, y * 32, 32, 32);
    }
  }, 3, 3);

  const hazard = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#18181b';
    for (let i = -s; i < s * 2; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 16, 0); ctx.lineTo(i - 16, s); ctx.lineTo(i - 32, s); ctx.closePath(); ctx.fill();
    }
  }, 2, 1);

  const tire = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#191b1f'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#2c3038';
    for (let y = 0; y < s; y += 16) {
      ctx.fillRect(6, y + 2, 50, 9);
      ctx.fillRect(72, y + 8, 50, 9);
    }
  }, 1, 3);

  const makeSkyTex = stops => {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256;
    const ctx = c.getContext('2d'), g = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [p, col] of stops) g.addColorStop(p, col);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.userData = { shared: true };
    return t;
  };
  const skyDay = makeSkyTex([
    [0.0, '#1366cc'], [0.34, '#4eb4fa'], [0.52, '#beeaff'], [0.61, '#fff3cf'], [1.0, '#68ab48']
  ]);
  const skySunset = makeSkyTex([
    [0.0, '#191f4d'], [0.28, '#5f2f69'], [0.46, '#d95b43'], [0.58, '#ffbe6b'], [0.68, '#ffe29c'], [1.0, '#4f4030']
  ]);
  const skyNight = makeSkyTex([
    [0.0, '#040817'], [0.35, '#0b1636'], [0.54, '#1a2f5c'], [0.66, '#263e66'], [1.0, '#111e24']
  ]);

  const shadowBlob = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(8, 14, 10, 0.52)');
    g.addColorStop(0.55, 'rgba(8, 14, 10, 0.24)');
    g.addColorStop(1, 'rgba(8, 14, 10, 0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.userData = { shared: true };
    return t;
  })();

  return { cobble, wood, barnRed, roofShingle, corrugated, siloMetal, camo, checker, hazard, tire, sky: skyDay, skyDay, skySunset, skyNight, shadowBlob };
})();

function makeContactShadow(rx, rz, opacity = 0.72) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx, rz),
    new THREE.MeshBasicMaterial({ map: TEX.shadowBlob, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.015;
  return m;
}

// ================= Procedural IBL Environment Map (Sunlit / Sunset / Night) =================
export function createValleyEnvMap(renderer, mode = 'day') {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const skyCol = mode === 'night' ? 0x16264d : mode === 'sunset' ? 0xc2544a : 0x5ab8ff;
  const gndCol = mode === 'night' ? 0x0d1b18 : mode === 'sunset' ? 0x6b4528 : 0x4b7d34;
  const sunCol = mode === 'night' ? 0x99ccff : mode === 'sunset' ? 0xffb866 : 0xfff8dc;
  const sunInt = mode === 'night' ? 2.4 : mode === 'sunset' ? 5.5 : 6.0;

  envScene.add(new THREE.HemisphereLight(skyCol, gndCol, mode === 'night' ? 1.1 : 2.2));
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ map: mode === 'night' ? TEX.skyNight : mode === 'sunset' ? TEX.skySunset : TEX.skyDay, side: THREE.BackSide })
  );
  const sunCard = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(sunCol).multiplyScalar(sunInt) })
  );
  sunCard.position.set(10, mode === 'sunset' ? 5 : 12, -10);
  const bounceCard = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: gndCol, side: THREE.DoubleSide })
  );
  bounceCard.rotation.x = -Math.PI / 2; bounceCard.position.y = -6;
  envScene.add(dome, sunCard, bounceCard);

  const rt = pmrem.fromScene(envScene, 0.04);
  dome.geometry.dispose(); dome.material.dispose();
  sunCard.geometry.dispose(); sunCard.material.dispose();
  bounceCard.geometry.dispose(); bounceCard.material.dispose();
  pmrem.dispose();
  return rt;
}

// ================= Sky Dome, Sun/Moon, 3D Stars & Drifting Clouds =================
export function createSkyAtmosphere(W, H) {
  const grp = new THREE.Group();
  const domeMat = new THREE.MeshBasicMaterial({ map: TEX.skyDay, side: THREE.BackSide, fog: false, depthWrite: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(240, 28, 18), domeMat);
  dome.position.set(W / 2, 0, H / 2);
  grp.add(dome);

  // Radiant sun / luminous moon + soft HDR glow halo
  const sunPos = new THREE.Vector3(W / 2 + 95, 115, H / 2 - 110);
  const sunMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff8cc).multiplyScalar(1.5), fog: false, toneMapped: false });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(11, 18, 14), sunMat);
  sunDisc.position.copy(sunPos);
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xffe588, transparent: true, opacity: 0.28, fog: false, depthWrite: false });
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), haloMat);
  sunHalo.position.copy(sunPos);
  grp.add(sunDisc, sunHalo);

  // 260 crisp 3D stars arching across the upper sky dome (visible at Sunset & Night!)
  const starPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    const u = ((i * 73.137) % 1), v = ((i * 19.713) % 1);
    const theta = u * Math.PI * 2;
    const phi = 0.08 + v * (Math.PI * 0.42);
    const r = 215;
    starPos[i * 3] = W / 2 + Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = H / 2 + Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsMat = new THREE.PointsMaterial({ color: 0xe8f4ff, size: 2.3, sizeAttenuation: true, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeo, starsMat);
  grp.add(stars);

  // Drifting stylized multi-puff 3D clouds
  const clouds = [];
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdff2ff, emissiveIntensity: 0.22 });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 18; i++) {
    const cl = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const r = 2.6 + ((i + p) % 3) * 1.1;
      m.scale.set(r * 1.4, r * 0.72, r * 1.1);
      m.position.set((p - (puffs - 1) / 2) * 3.4, (p % 2) * 0.7, ((p * 17) % 3 - 1) * 1.1);
      cl.add(m);
    }
    const cx = -30 + ((i * 53) % (W + 80));
    const cz = -20 + ((i * 37) % (H + 60));
    const cy = 17 + (i % 4) * 4.5;
    cl.position.set(cx, cy, cz);
    grp.add(cl);
    clouds.push({ g: cl, spd: 0.55 + (i % 4) * 0.22 });
  }
  return { group: grp, domeMat, sunDisc, sunHalo, sunMat, haloMat, stars, starsMat, cloudMat, clouds };
}

// ================= Atmospheric Pollen & Glowing Fireflies =================
export function createAtmosphereMotes(W, H) {
  const count = 150;
  const mat = new THREE.MeshBasicMaterial({ color: 0xfff8b8, transparent: true, opacity: 0.75 });
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.11, 0), mat, count);
  mesh.frustumCulled = false;
  const data = Array.from({ length: count }, (_, i) => ({
    ox: ((i * 53.7) % 1) * W,
    oz: ((i * 31.3) % 1) * H,
    oy: 0.8 + ((i * 17.9) % 1) * 3.8,
    ph: i * 1.37,
    spd: 0.6 + (i % 5) * 0.22
  }));
  return { mesh, mat, data, count };
}

// ================= Biome-Specific 3D Flora & Glowing Crystals =================
export function buildBiomeFlora(floraGroup, W, H, cfg, ringOf, hash) {
  while (floraGroup.children.length) {
    const ch = floraGroup.children[0];
    floraGroup.remove(ch);
    if (ch.geometry) ch.geometry.dispose();
    if (ch.material) ch.material.dispose();
  }
  const daisies = [], sunflowers = [], crystals = [], embers = [], prisms = [];
  const dCols = [new THREE.Color(0xffffff), new THREE.Color(0xffe066), new THREE.Color(0xff99c8), new THREE.Color(0xa8e6ff)];

  for (let i = 0; i < 820; i++) {
    const h1 = hash(i * 19 + 4099), h2 = hash(i * 37 + 8191);
    const wx = 2.5 + ((h1 & 1023) / 1023) * (W - 5);
    const wz = 2.5 + ((h2 & 1023) / 1023) * (H - 5);
    const m = Math.max(Math.abs(wx - W / 2) / (W / 2), Math.abs(wz - H / 2) / (H / 2));
    if (m < cfg.silo + 0.03) continue;
    const z = ringOf(m);
    if (z === 0 && daisies.length < 180) daisies.push({ wx, wz, yaw: (h1 & 63) * 0.1, col: dCols[i % dCols.length], sc: 0.75 + ((h2 >> 10) & 7) * 0.08 });
    else if (z === 1 && sunflowers.length < 130) sunflowers.push({ wx, wz, yaw: (h1 & 63) * 0.1, sc: 0.85 + ((h2 >> 10) & 7) * 0.08 });
    else if (z === 2 && crystals.length < 110) crystals.push({ wx, wz, yaw: (h1 & 63) * 0.1, sc: 0.75 + ((h2 >> 10) & 7) * 0.12 });
    else if (z === 3 && embers.length < 100) embers.push({ wx, wz, yaw: (h1 & 63) * 0.1, sc: 0.8 + ((h2 >> 10) & 7) * 0.1 });
    else if (z === 4 && prisms.length < 95) prisms.push({ wx, wz, yaw: (h1 & 63) * 0.1, sc: 0.8 + ((h2 >> 10) & 7) * 0.1, hue: (i * 0.07) % 1 });
  }

  const dummy = new THREE.Object3D();
  // 1. Backyard wildflowers (blooming 5-petal-style star discs)
  if (daisies.length) {
    const geo = new THREE.CylinderGeometry(0.18, 0.08, 0.24, 6);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const inst = new THREE.InstancedMesh(geo, mat, daisies.length);
    daisies.forEach((d, idx) => {
      dummy.position.set(d.wx, 0.14, d.wz); dummy.rotation.set(0, d.yaw, 0); dummy.scale.setScalar(d.sc); dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix); inst.setColorAt(idx, d.col);
    });
    inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    floraGroup.add(inst);
  }
  // 2. Golden Fields sunflowers (bright gold heads)
  if (sunflowers.length) {
    const geo = new THREE.ConeGeometry(0.28, 0.58, 7); geo.rotateX(Math.PI);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffd026, emissive: 0x9a5b00, emissiveIntensity: 0.15, roughness: 0.65 });
    const inst = new THREE.InstancedMesh(geo, mat, sunflowers.length);
    sunflowers.forEach((d, idx) => {
      dummy.position.set(d.wx, 0.52 * d.sc, d.wz); dummy.rotation.set(0.15, d.yaw, 0); dummy.scale.setScalar(d.sc); dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    floraGroup.add(inst);
  }
  // 3. Crystal Meadow glowing cyan crystal spires (bloom beautifully!)
  let crystalMat = null;
  if (crystals.length) {
    const geo = new THREE.OctahedronGeometry(0.32, 0);
    crystalMat = new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x06b6d4, emissiveIntensity: 1.1, roughness: 0.15, metalness: 0.2 });
    const inst = new THREE.InstancedMesh(geo, crystalMat, crystals.length);
    crystals.forEach((d, idx) => {
      dummy.position.set(d.wx, 0.42 * d.sc, d.wz); dummy.rotation.set(0.12, d.yaw, 0.15); dummy.scale.set(d.sc * 0.72, d.sc * 1.9, d.sc * 0.72); dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    floraGroup.add(inst);
  }
  // 4. Ember Crater glowing magma crystal rocks
  let emberMat = null;
  if (embers.length) {
    const geo = new THREE.DodecahedronGeometry(0.36, 0);
    emberMat = new THREE.MeshStandardMaterial({ color: 0x3b1714, emissive: 0xff4500, emissiveIntensity: 1.35, roughness: 0.55 });
    const inst = new THREE.InstancedMesh(geo, emberMat, embers.length);
    embers.forEach((d, idx) => {
      dummy.position.set(d.wx, 0.25 * d.sc, d.wz); dummy.rotation.set(0.2, d.yaw, 0.1); dummy.scale.set(d.sc * 1.15, d.sc * 0.9, d.sc * 1.1); dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    floraGroup.add(inst);
  }
  // 5. Rainbow Wilds iridescent prism shards
  let prismMat = null;
  if (prisms.length) {
    const geo = new THREE.OctahedronGeometry(0.38, 0);
    prismMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd946ef, emissiveIntensity: 0.85, roughness: 0.12, metalness: 0.45 });
    const inst = new THREE.InstancedMesh(geo, prismMat, prisms.length);
    const tc = new THREE.Color();
    prisms.forEach((d, idx) => {
      dummy.position.set(d.wx, 0.75 * d.sc, d.wz); dummy.rotation.set(0.3, d.yaw, 0.2); dummy.scale.set(d.sc * 0.8, d.sc * 1.65, d.sc * 0.8); dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      tc.setHSL(d.hue, 0.9, 0.62); inst.setColorAt(idx, tc);
    });
    inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    floraGroup.add(inst);
  }
  return { crystalMat, emberMat, prismMat };
}

// ================= Detailed 3D Handheld Weapons =================
export function createGun3D(kind) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.78, roughness: 0.24 });
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x262b34, metalness: 0.55, roughness: 0.38 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.75 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.85, roughness: 0.2 });

  if (kind === 'shotgun') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.09), wood); stock.position.set(-0.08, -0.02, 0); stock.rotation.z = 0.14;
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.11), steel); rec.position.set(0.14, 0.02, 0);
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8), wood); pump.rotation.z = Math.PI / 2; pump.position.set(0.38, -0.01, 0);
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.58, 10), gunMetal); b1.rotation.z = Math.PI / 2; b1.position.set(0.46, 0.05, -0.036);
    const b2 = b1.clone(); b2.position.z = 0.036;
    const sight = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), gold); sight.position.set(0.74, 0.095, 0);
    g.add(stock, rec, pump, b1, b2, sight);
  } else if (kind === 'rifle') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.085), gunMetal); stock.position.set(-0.08, 0, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.11), gunMetal); body.position.set(0.25, 0.03, 0);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.07), steel); mag.position.set(0.28, -0.1, 0); mag.rotation.z = 0.22;
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.125), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); core.position.set(0.26, 0.045, 0);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 8), steel); scope.rotation.z = Math.PI / 2; scope.position.set(0.22, 0.13, 0);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 10), steel); brl.rotation.z = Math.PI / 2; brl.position.set(0.66, 0.04, 0);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); muzzle.rotation.z = Math.PI / 2; muzzle.position.set(0.84, 0.04, 0);
    g.add(stock, body, mag, core, scope, brl, muzzle);
  } else if (kind === 'plasma') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.19), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 })); body.position.set(0.22, 0.04, 0);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.05), gold); railTop.position.set(0.45, 0.14, 0);
    const railBot = railTop.clone(); railBot.position.y = -0.06;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), new THREE.MeshBasicMaterial({ color: 0x52ff7a })); orb.position.set(0.62, 0.04, 0);
    for (let i = 0; i < 3; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.025, 6, 14), gold); coil.rotation.y = Math.PI / 2; coil.position.set(0.32 + i * 0.12, 0.04, 0);
      g.add(coil);
    }
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.16, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, side: THREE.DoubleSide }));
    bell.rotation.z = -Math.PI / 2; bell.position.set(0.66, 0.04, 0);
    g.add(body, railTop, railBot, orb, bell);
  } else if (kind === 'flamer') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.15, 0.12), gunMetal); body.position.set(0.22, 0.03, 0);
    const tankM = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.4, roughness: 0.35 });
    for (const tz of [-0.075, 0.075]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 10), tankM); tank.rotation.z = Math.PI / 2; tank.position.set(0.16, -0.05, tz); g.add(tank);
    }
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.32, 10), gold); noz.rotation.z = Math.PI / 2; noz.position.set(0.62, 0.04, 0);
    const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6b00, toneMapped: false })); pilot.position.set(0.8, 0.04, 0);
    g.add(body, noz, pilot);
  } else if (kind === 'cryo') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.14), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.2 })); body.position.set(0.22, 0.03, 0);
    const ice = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x06b6d4, emissiveIntensity: 1.4, roughness: 0.1 })); ice.rotation.z = Math.PI / 2; ice.position.set(0.32, 0.06, 0);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), new THREE.MeshBasicMaterial({ color: 0xa5f3fc, toneMapped: false })); tip.position.set(0.66, 0.04, 0);
    g.add(body, ice, tip);
  } else if (kind === 'railgun') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.15), gunMetal); body.position.set(0.12, 0.03, 0);
    const railM = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.2 });
    const rT = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.08), railM); rT.position.set(0.6, 0.09, 0);
    const rB = rT.clone(); rB.position.y = -0.02;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.035, 0.04), new THREE.MeshBasicMaterial({ color: 0xc084fc, toneMapped: false })); beam.position.set(0.58, 0.035, 0);
    g.add(body, rT, rB, beam);
  } else if (kind === 'rocket') {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.24), new THREE.MeshStandardMaterial({ color: 0x3f4f32, roughness: 0.72 })); tube.position.set(0.24, 0.06, 0);
    const tipM = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.5 });
    for (const [ry, rz] of [[0.11, -0.06], [0.11, 0.06], [0.01, -0.06], [0.01, 0.06]]) {
      const war = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 8), tipM); war.rotation.z = -Math.PI / 2; war.position.set(0.66, ry, rz); g.add(war);
    }
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), steel); scope.rotation.z = Math.PI / 2; scope.position.set(0.22, 0.22, 0);
    g.add(tube, scope);
  } else {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.07), gunMetal); grip.position.set(0, -0.05, 0); grip.rotation.z = -0.2;
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.085), steel); slide.position.set(0.14, 0.03, 0);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.095), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); vent.position.set(0.15, 0.04, 0);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd60a })); tip.position.set(0.33, 0.03, 0);
    g.add(grip, slide, vent, tip);
  }
  return g;
}

// ================= Upgraded Stylized Articulated 3D Characters =================
export function createCharacter3D(color, name, opts = {}) {
  const { hasTag = true, hat = 'cap', shirt = null, beard = false, tool = null, gun = null, backpack = false, tagBg = 'rgba(12,18,10,0.78)', tagFg = null } = opts;
  const group = new THREE.Group(), rig = new THREE.Group(); group.add(rig);
  if (hasTag) group.add(makeContactShadow(1.15, 1.15, 0.58));
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6cba4, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: hat === 'rex' ? 0x38452c : 0x2a4a7c, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.8 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirt || (hat === 'flora' ? 0x2e8b57 : hat === 'rex' ? 0x4b5d36 : 0x2d68c4), roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.18 });

  const makeLeg = oz => {
    const p = new THREE.Group(); p.position.set(0, 0.62, oz);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.1, 0.44, 10), pantsMat); thigh.position.y = -0.22; thigh.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.09, 10), shoeMat); cuff.position.y = -0.45;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.22), shoeMat); shoe.position.set(0.06, -0.54, 0); shoe.castShadow = true;
    p.add(thigh, cuff, shoe); return p;
  };
  const legL = makeLeg(-0.145), legR = makeLeg(0.145); rig.add(legL, legR);

  // Sculpted torso + collar + overalls straps / vest + belt
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.56, 12), shirtMat); torso.scale.set(0.82, 1, 1.08); torso.position.y = 0.9; torso.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.1, 10), new THREE.MeshLambertMaterial({ color: 0xffffff })); collar.position.y = 1.18;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.09, 12), new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.8 })); belt.scale.set(0.84, 1, 1.1); belt.position.y = 0.65;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.13), new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.8, roughness: 0.2 })); buckle.position.set(0.19, 0.65, 0);
  rig.add(torso, collar, belt, buckle);

  if (backpack) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.36), new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.85 }));
    pack.position.set(-0.26, 0.94, 0); pack.castShadow = true;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.11, 0.38), accentMat); flap.position.set(-0.26, 1.1, 0);
    rig.add(pack, flap);
  }
  if (hat === 'gus') {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 6, 12), new THREE.MeshLambertMaterial({ color: 0xd9362b }));
    scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.19; rig.add(scarf);
  }
  if (hat === 'rex') {
    const pouchMat = new THREE.MeshLambertMaterial({ color: 0x2e3823 });
    for (const pz of [-0.14, 0.14]) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.12), pouchMat); pouch.position.set(0.2, 0.82, pz); rig.add(pouch);
    }
  }

  const makeArm = oz => {
    const p = new THREE.Group(); p.position.set(0, 1.13, oz);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), shirtMat);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.078, 0.42, 10), shirtMat); a.position.y = -0.2; a.castShadow = true;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), hat === 'gus' || hat === 'rex' ? shoeMat : skinMat); glove.position.y = -0.44;
    p.add(sh, a, glove); return p;
  };
  const armL = makeArm(-0.33), armR = makeArm(0.33); rig.add(armL, armR);
  const gunAnchor = new THREE.Group(); gunAnchor.position.set(0.08, -0.42, 0); armR.add(gunAnchor);

  if (tool === 'wrench') {
    const wr = new THREE.Group(); wr.position.set(0.08, -0.45, 0);
    const wm = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.85, roughness: 0.2 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.065, 0.055), wm); shaft.position.x = 0.2;
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 6, 10, Math.PI * 1.45), wm); jaw.position.x = 0.48; jaw.rotation.z = 0.8;
    wr.add(shaft, jaw); armR.add(wr);
  } else if (tool === 'clipboard') {
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.28), new THREE.MeshLambertMaterial({ color: 0x8d5b30 })); cb.position.set(0.16, -0.34, 0);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.22), new THREE.MeshBasicMaterial({ color: 0xf8fafc })); paper.position.set(0.165, -0.34, 0);
    armL.add(cb, paper);
  }

  // Expressive head (sclera + pupil + cheeks + nose)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.275, 16, 12), skinMat); head.position.y = 1.46; head.castShadow = true; rig.add(head);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), skinMat); nose.position.set(0.26, 1.43, 0); rig.add(nose);
  const whiteM = new THREE.MeshBasicMaterial({ color: 0xffffff }), darkM = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const ez of [-0.095, 0.095]) {
    const scl = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), whiteM); scl.position.set(0.23, 1.49, ez);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), darkM); pup.position.set(0.265, 1.49, ez);
    rig.add(scl, pup);
  }

  if (beard) {
    const bMat = new THREE.MeshLambertMaterial({ color: 0xe5e7eb });
    const bd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), bMat); bd.scale.set(0.8, 0.95, 1.1); bd.position.set(0.16, 1.3, 0);
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.3), bMat); stache.position.set(0.24, 1.38, 0);
    rig.add(bd, stache);
  }
  const hatAnchor = new THREE.Group(); rig.add(hatAnchor);
  let label = null;
  if (hasTag && name) {
    label = makeLabelSprite(name, tagBg, tagFg || color, 26, 16, 0.56);
    label.position.set(0, 2.46, 0); group.add(label);
  }
  const ch = { group, rig, legL, legR, armL, armR, accentMat, gunAnchor, hatAnchor, hat: null, label, tagBg, tagFg };
  setCharHat(ch, hat);
  if (gun) setCharGun(ch, gun);
  return ch;
}

export function setCharHat(ch, hat) {
  if (!ch || !ch.hatAnchor || ch.hat === hat) return;
  ch.hat = hat;
  while (ch.hatAnchor.children.length) {
    const c = ch.hatAnchor.children[0]; ch.hatAnchor.remove(c);
    c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== ch.accentMat) o.material.dispose(); });
  }
  const a = ch.hatAnchor, accentMat = ch.accentMat;
  if (hat === 'cap') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), accentMat); dome.position.y = 1.5;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.045, 12, 1, false, -Math.PI * 0.35, Math.PI * 0.7), accentMat);
    brim.rotation.y = Math.PI / 2; brim.position.set(0.14, 1.53, 0);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), new THREE.MeshStandardMaterial({ color: 0xffffff })); btn.position.y = 1.79;
    a.add(dome, brim, btn);
  } else if (hat === 'cowboy') {
    const lm = new THREE.MeshStandardMaterial({ color: 0x7c4318, roughness: 0.8 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.48, 0.05, 16), lm); brim.scale.set(1.1, 1, 0.85); brim.position.y = 1.63;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.28, 12), lm); crown.position.y = 1.78;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.8 })); band.position.y = 1.68;
    a.add(brim, crown, band);
  } else if (hat === 'crown') {
    const gm = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xc97b00, emissiveIntensity: 0.45, metalness: 0.9, roughness: 0.14 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.16, 12), gm); base.position.y = 1.72; a.add(base);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), gm); pt.position.set(Math.cos(ang) * 0.22, 1.88, Math.sin(ang) * 0.22); a.add(pt);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055), new THREE.MeshBasicMaterial({ color: 0xef4444, toneMapped: false })); gem.position.set(0.26, 1.73, 0); a.add(gem);
  } else if (hat === 'astro') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.25 })); dome.position.y = 1.48;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 8, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5 })); ring.rotation.x = Math.PI / 2; ring.position.y = 1.24;
    a.add(dome, ring);
  } else if (hat === 'wizard') {
    const wm = new THREE.MeshStandardMaterial({ color: 0x4338ca, roughness: 0.65 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.05, 16), wm); brim.position.y = 1.63;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 14), wm); cone.position.set(-0.04, 1.98, 0); cone.rotation.z = 0.14;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.065), new THREE.MeshBasicMaterial({ color: 0xffd60a, toneMapped: false })); star.position.set(0.22, 1.8, 0);
    a.add(brim, cone, star);
  } else if (hat === 'flora' || hat === 'straw') {
    const hMat = new THREE.MeshStandardMaterial({ color: hat === 'flora' ? 0xf6d365 : 0xe3b857, roughness: 0.85 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.055, 16), hMat); brim.position.y = 1.62;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.29, 0.24, 14), hMat); top.position.y = 1.74;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.295, 0.065, 14), new THREE.MeshLambertMaterial({ color: hat === 'flora' ? 0x2e8b57 : 0xc0392b })); band.position.y = 1.66;
    a.add(brim, top, band);
    if (hat === 'flora') { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6b9d })); fl.position.set(0.25, 1.7, 0.2); a.add(fl); }
  } else if (hat === 'gus') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), accentMat); dome.position.y = 1.5;
    const rim = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.7, roughness: 0.25 });
    const lens = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.3, roughness: 0.1 });
    for (const gz of [-0.1, 0.1]) {
      const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12), rim); g1.rotation.z = Math.PI / 2; g1.position.set(0.26, 1.59, gz);
      const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 10), lens); l1.rotation.z = Math.PI / 2; l1.position.set(0.265, 1.59, gz);
      a.add(g1, l1);
    }
    a.add(dome);
  } else if (hat === 'rex') {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.16, 14), new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.7 }));
    beret.position.set(-0.04, 1.66, 0.04); beret.rotation.z = -0.18;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.055), new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.8 })); star.position.set(0.24, 1.68, -0.05);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.095, 0.34), new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.8, roughness: 0.1 })); shades.position.set(0.25, 1.49, 0);
    a.add(beret, star, shades);
  } else if (hat === 'sprout') {
    // Wild spiky white scientist hair + glowing green lab goggles!
    const hairM = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), hairM); tuft.position.set(Math.cos(ang) * 0.22 - 0.05, 1.62 + (i % 2) * 0.08, Math.sin(ang) * 0.22); a.add(tuft);
    }
    const gogM = new THREE.MeshBasicMaterial({ color: 0x4ade80, toneMapped: false });
    for (const gz of [-0.1, 0.1]) {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), gogM); lens.rotation.z = Math.PI / 2; lens.position.set(0.27, 1.5, gz); a.add(lens);
    }
  }
}

export function setCharGun(ch, kind) {
  if (!ch || !ch.gunAnchor) return;
  while (ch.gunAnchor.children.length) {
    const c = ch.gunAnchor.children[0]; ch.gunAnchor.remove(c);
    c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
  ch.gunAnchor.add(createGun3D(kind));
}

// ================= Upgraded 4-Tier Evolving 3D Vehicle Models =================
export function createVehicle3D(color, name, isMine) {
  const group = new THREE.Group();
  group.add(makeContactShadow(3.1, 2.3, 0.68));
  const bodyRoot = new THREE.Group(); // tilts with suspension pitch/roll!
  group.add(bodyRoot);

  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.34, side: THREE.DoubleSide });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.72, metalness: 0.2 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.92, roughness: 0.14 });
  const tireMat = new THREE.MeshStandardMaterial({ map: TEX.tire, roughness: 0.92 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x39414a, metalness: 0.5, roughness: 0.45 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff6c4, emissive: 0xffe066, emissiveIntensity: 1.65 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2218, emissiveIntensity: 1.45 });

  // Ground cutting-radius halo ring
  const ringMat = new THREE.MeshBasicMaterial({ color: isMine ? 0xffffff : color, transparent: true, opacity: isMine ? 0.55 : 0.25, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 36), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; group.add(ring);

  // Detailed beveled cutter deck + serrated cross-blades
  const deck = new THREE.Group(); deck.position.y = 0.18;
  const deckShell = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.98, 0.16, 28), deckMat); deckShell.castShadow = true;
  const deckRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 6, 28), darkMat); deckRim.rotation.x = Math.PI / 2; deckRim.position.y = -0.04;
  deck.add(deckShell, deckRim);
  group.add(deck);

  const bladeGroup = new THREE.Group(); bladeGroup.position.y = 0.13;
  bladeGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.035, 0.15), chromeMat), new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 1.82), chromeMat));
  group.add(bladeGroup);

  // Contoured extruded main chassis & tapered nose hood
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.92, 0.34); hoodShape.lineTo(1.06, 0.34); hoodShape.lineTo(1.12, 0.68);
  hoodShape.lineTo(0.98, 1.04); hoodShape.lineTo(0.18, 1.08); hoodShape.lineTo(0.06, 0.74);
  hoodShape.lineTo(-0.92, 0.74); hoodShape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(hoodShape, { depth: 0.96, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
  bodyGeo.translate(0, 0, -0.48);
  const chassis = new THREE.Mesh(bodyGeo, bodyMat); chassis.castShadow = true; chassis.receiveShadow = true;
  bodyRoot.add(chassis);

  // Curved rear wheel fenders arching cleanly over the rear tires
  const fenderGeo = new THREE.CylinderGeometry(0.49, 0.49, 0.32, 16, 1, true, Math.PI / 2, Math.PI);
  for (const fz of [-0.68, 0.68]) {
    const f = new THREE.Mesh(fenderGeo, bodyMat);
    f.rotation.x = Math.PI / 2; f.position.set(-0.54, 0.4, fz); f.castShadow = true; bodyRoot.add(f);
  }

  // Radiator grille slats + chrome bumper + headlights + taillights + steering wheel + seat
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.64), darkMat); grille.position.set(1.09, 0.76, 0);
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.58), chromeMat); slat.position.set(1.1, 0.76 + i * 0.075, 0); bodyRoot.add(slat);
  }
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 1.24), chromeMat); bumper.position.set(1.18, 0.44, 0);
  for (const lz of [-0.32, 0.32]) {
    const hCup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.12, 12), chromeMat); hCup.rotation.z = Math.PI / 2; hCup.position.set(1.08, 0.86, lz);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 12), lightMat); hl.rotation.z = Math.PI / 2; hl.position.set(1.14, 0.86, lz);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.18), tailMat); tl.position.set(-0.98, 0.66, lz * 1.35);
    bodyRoot.add(hCup, hl, tl);
  }
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.62, 10), chromeMat); stack.position.set(0.56, 1.32, 0.42);
  const stackTip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.12, 10), darkMat); stackTip.position.set(0.56, 1.65, 0.42);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.56), darkMat); seat.position.set(-0.34, 0.82, 0);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.46, 0.56), darkMat); back.position.set(-0.56, 1.05, 0);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.52, 8), darkMat); col.position.set(0.14, 1.06, 0); col.rotation.z = 0.48;
  const sWheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 8, 16), darkMat); sWheel.position.set(0.02, 1.3, 0); sWheel.rotation.set(0.48, Math.PI / 2, 0);
  bodyRoot.add(grille, bumper, stack, stackTip, seat, back, col, sWheel);

  // Detailed grass catcher hopper with top lid
  const bagGroup = new THREE.Group(); bagGroup.position.set(-1.24, 0.78, 0);
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x5c7c48, roughness: 0.82 });
  const bagBox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.96), bagMat); bagBox.castShadow = true;
  const bagLid = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 1.0), darkMat); bagLid.position.y = 0.34;
  bagGroup.add(bagBox, bagLid); bodyRoot.add(bagGroup);

  // 4 High-Detail Steerable & Spinning Wheels (with 5-spoke rims + neon ring at T2+)
  const wheels = [], frontSteer = [], neonRims = [];
  const addWheel = (wx, wy, wz, rad, w, isFront) => {
    const steer = new THREE.Group(); steer.position.set(wx, wy, wz);
    const spin = new THREE.Group(); steer.add(spin);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, w, 18), tireMat); tire.rotation.x = Math.PI / 2; tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.56, rad * 0.56, w + 0.03, 14), chromeMat); rim.rotation.x = Math.PI / 2;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.22, rad * 0.22, w + 0.07, 10), darkMat); cap.rotation.x = Math.PI / 2;
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.95, 0.045, w + 0.05), darkMat);
      sp.rotation.z = (s / 5) * Math.PI; spin.add(sp);
    }
    const nRing = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.62, 0.03, 6, 16), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    nRing.position.z = wz > 0 ? w * 0.52 : -w * 0.52; nRing.visible = false;
    spin.add(tire, rim, cap, nRing); neonRims.push(nRing);
    group.add(steer); wheels.push({ g: spin, rad });
    if (isFront) frontSteer.push(steer);
  };
  addWheel(-0.54, 0.4, -0.68, 0.4, 0.28, false); addWheel(-0.54, 0.4, 0.68, 0.4, 0.28, false);
  addWheel(0.66, 0.31, -0.64, 0.31, 0.24, true); addWheel(0.66, 0.31, 0.64, 0.31, 0.24, true);

  // ---- TIER 1+: Baja Dune Buggy Roll-Cage, V8 Blower, Bull-Bar & Floodlights ----
  const tier1Grp = new THREE.Group();
  const cageMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.32 });
  // Angled A/B pillars + roof bars
  for (const pz of [-0.52, 0.52]) {
    const pB = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), cageMat); pB.position.set(-0.58, 1.26, pz);
    const pA = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.08, 8), cageMat); pA.position.set(0.24, 1.3, pz); pA.rotation.z = 0.24;
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.85, 8), cageMat); topBar.rotation.z = Math.PI / 2; topBar.position.set(-0.24, 1.78, pz);
    const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 10), chromeMat); sidePipe.rotation.z = Math.PI / 2; sidePipe.position.set(-0.08, 0.38, pz * 1.15);
    tier1Grp.add(pA, pB, topBar, sidePipe);
  }
  const rRoof = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 1.12), cageMat); rRoof.position.set(-0.24, 1.8, 0); rRoof.castShadow = true;
  // V8 Chrome Supercharger Blower poking through hood
  const blower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.38), chromeMat); blower.position.set(0.62, 1.16, 0);
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.32), new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.35 })); scoop.position.set(0.84, 1.22, 0);
  // Roof rally floodlights
  for (const lz of [-0.34, 0, 0.34]) {
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.1, 10), lightMat); fl.rotation.z = Math.PI / 2; fl.position.set(0.24, 1.84, lz); tier1Grp.add(fl);
  }
  const bull = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 14, Math.PI), cageMat); bull.rotation.y = Math.PI / 2; bull.position.set(1.24, 0.62, 0);
  tier1Grp.add(rRoof, blower, scoop, bull);
  tier1Grp.visible = false; bodyRoot.add(tier1Grp);

  // ---- TIER 2+: Armored Spiked Cyber-Rig Plow, Windshield, Hazard Stripes & Gunner Rail ----
  const tier2Grp = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.25 });
  const hazMat = new THREE.MeshStandardMaterial({ map: TEX.hazard, roughness: 0.5 });
  // Angled V-Plow blade with 5 chrome spikes
  const plowL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.96), steelMat); plowL.position.set(1.36, 0.44, -0.42); plowL.rotation.y = 0.28; plowL.castShadow = true;
  const plowR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.96), steelMat); plowR.position.set(1.36, 0.44, 0.42); plowR.rotation.y = -0.28; plowR.castShadow = true;
  const plowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 1.55), hazMat); plowStrip.position.set(1.3, 0.65, 0);
  for (let i = -2; i <= 2; i++) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.44, 8), chromeMat); sp.rotation.z = -Math.PI / 2; sp.position.set(1.66 - Math.abs(i) * 0.08, 0.44, i * 0.34); tier2Grp.add(sp);
  }
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.0), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3, transparent: true, opacity: 0.58, roughness: 0.1 }));
  visor.position.set(0.24, 1.48, 0); visor.rotation.z = 0.24;
  // Side armor skirts + Co-op Gunner rear safety rail
  for (const sz of [-0.66, 0.66]) {
    const sk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.28, 0.14), steelMat); sk.position.set(0.05, 0.4, sz); tier2Grp.add(sk);
  }
  const gRail = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 6, 14, Math.PI), chromeMat);
  gRail.rotation.x = Math.PI / 2; gRail.rotation.z = Math.PI / 2; gRail.position.set(-0.98, 1.25, 0);
  tier2Grp.add(plowL, plowR, plowStrip, visor, gRail);
  tier2Grp.visible = false; bodyRoot.add(tier2Grp);

  // ---- TIER 3: Apex Gold & Plasma Hover-Harvester ----
  const tier3Grp = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xc97b00, emissiveIntensity: 0.35, metalness: 0.9, roughness: 0.14 });
  const plasmaMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.065, 8, 32), plasmaMat); halo.rotation.x = Math.PI / 2; halo.position.y = 0.22;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 2.1), goldMat); wing.position.set(-1.05, 1.85, 0); wing.rotation.z = -0.16; wing.castShadow = true;
  for (const wz of [-0.98, 0.98]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.07), goldMat); tip.position.set(-1.05, 1.88, wz); tier3Grp.add(tip);
  }
  for (const wz of [-0.55, 0.55]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.08), goldMat); st.position.set(-0.92, 1.48, wz); tier3Grp.add(st);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.65, 10), goldMat); pod.rotation.z = Math.PI / 2; pod.position.set(-0.7, 0.72, wz * 1.45);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), plasmaMat); core.position.set(-1.02, 0.72, wz * 1.45);
    tier3Grp.add(pod, core);
  }
  tier3Grp.add(halo, wing);
  tier3Grp.visible = false; bodyRoot.add(tier3Grp);

  // ---- Upgraded Roof Auto-Turret ----
  const turretGroup = new THREE.Group(); turretGroup.position.set(-0.22, 1.9, 0);
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.24, 12), darkMat);
  const tHead = new THREE.Group(); tHead.position.y = 0.22;
  const tBox = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 0.42), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.65, roughness: 0.25 }));
  const tEye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 })); tEye.position.set(0.28, 0.08, 0);
  const tBrl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.74, 10), chromeMat); tBrl1.rotation.z = Math.PI / 2; tBrl1.position.set(0.46, 0, -0.1);
  const tBrl2 = tBrl1.clone(); tBrl2.position.z = 0.1;
  tHead.add(tBox, tEye, tBrl1, tBrl2); turretGroup.add(tBase, tHead);
  turretGroup.visible = false; bodyRoot.add(turretGroup);

  // ---- Dual-layer Nitro Exhaust Flames ----
  const flameGroup = new THREE.Group();
  const fOut = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
  const fIn = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const fz of [-0.36, 0.36]) {
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.15, 8), fOut); c1.rotation.z = Math.PI / 2; c1.position.set(-1.68, 0.5, fz);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.65, 6), fIn); c2.rotation.z = Math.PI / 2; c2.position.set(-1.48, 0.5, fz);
    flameGroup.add(c1, c2);
  }
  flameGroup.visible = false; bodyRoot.add(flameGroup);

  // Seated Driver
  const driverGroup = createCharacter3D(color, null, { hasTag: false, hat: 'cap' });
  driverGroup.group.position.set(-0.34, 0.3, 0);
  driverGroup.legL.rotation.z = 1.45; driverGroup.legR.rotation.z = 1.45;
  driverGroup.armL.rotation.z = 1.08; driverGroup.armR.rotation.z = 1.08;
  driverGroup.rig.position.y = -0.22;
  bodyRoot.add(driverGroup.group);

  // Volumetric-style glowing headlight cones (illuminated at Sunset & Night!)
  const headlightBeams = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff4c2, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const lz of [-0.32, 0.32]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.92, 4.4, 14, 1, true), beamMat);
    cone.rotation.z = Math.PI / 2;
    cone.position.set(3.3, 0.68, lz);
    headlightBeams.add(cone);
  }
  headlightBeams.visible = false;
  bodyRoot.add(headlightBeams);

  // Blazing Golden Fever Overdrive Aura Ring + Hovering Companion Drones!
  const feverAura = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.09, 8, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb703).multiplyScalar(1.8), transparent: true, opacity: 0.88, toneMapped: false })
  );
  feverAura.rotation.x = Math.PI / 2; feverAura.position.y = 0.25; feverAura.visible = false; group.add(feverAura);

  const harvestDrone = new THREE.Group();
  harvestDrone.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0x22c55e, metalness: 0.6, roughness: 0.25 })),
    new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x86efac).multiplyScalar(1.5), toneMapped: false }))
  );
  harvestDrone.children[1].rotation.x = Math.PI / 2;
  harvestDrone.visible = false; group.add(harvestDrone);

  const laserDrone = new THREE.Group();
  laserDrone.add(
    new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.75, roughness: 0.2 })),
    new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3b30).multiplyScalar(1.7), toneMapped: false }))
  );
  laserDrone.children[1].position.x = 0.24;
  laserDrone.visible = false; group.add(laserDrone);

  const label = makeLabelSprite(name, 'rgba(12,18,10,0.78)', isMine ? '#ffffff' : color, 28, 16, 0.55);
  label.position.set(0, 2.9, 0); group.add(label);

  return { group, bodyRoot, bodyMat, ring, ringMat, deck, bladeGroup, bag: bagGroup, bagMat, wheels, frontSteer, neonRims, driverGroup, label, tier1Grp, tier2Grp, tier3Grp, turretGroup, tHead, flameGroup, headlightBeams, feverAura, harvestDrone, laserDrone };
}

// ================= Upgraded 3D Enemies & 4 Multi-Phase Co-op Bosses =================
export function createEnemy3D(type) {
  const group = new THREE.Group();
  const isBig = type.startsWith('boss_') || type === 'convoy';
  group.add(makeContactShadow(type === 'boss_dread' ? 7.2 : isBig ? 4.8 : type === 'ufo' ? 3.8 : 1.15, type === 'boss_dread' ? 7.2 : isBig ? 4.8 : type === 'ufo' ? 3.8 : 1.15, 0.58));
  const flashMats = [];
  const reg = m => { flashMats.push({ m, orig: m.emissive ? m.emissive.getHex() : null, origI: m.emissiveIntensity || 0 }); return m; };
  let lootBag = null, saucer = null, beam = null, legL = null, legR = null, armL = null, armR = null, rimLights = [], spinner = null, shieldMesh = null;

  if (type === 'thief') {
    const suit = reg(new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.8 }));
    const stripe = new THREE.MeshLambertMaterial({ color: 0xe5e7eb });
    const skin = reg(new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.75 }));
    const makeLimb = (w, h, y, z) => {
      const p = new THREE.Group(); p.position.set(0, y, z);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w * 0.9, h, 8), suit); m.position.y = -h * 0.5; m.castShadow = true;
      p.add(m); return p;
    };
    legL = makeLimb(0.095, 0.52, 0.56, -0.14); legR = makeLimb(0.095, 0.52, 0.56, 0.14);
    armL = makeLimb(0.08, 0.44, 1.08, -0.32); armR = makeLimb(0.08, 0.44, 1.08, 0.32);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.56, 12), suit); torso.scale.set(0.85, 1, 1.08); torso.position.y = 0.86; torso.castShadow = true;
    const st1 = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.242, 0.1, 12), stripe); st1.scale.set(0.86, 1, 1.09); st1.position.y = 0.98;
    const st2 = st1.clone(); st2.position.y = 0.78;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), skin); head.position.y = 1.42; head.castShadow = true;
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.295, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshLambertMaterial({ color: 0x111318 })); beanie.position.y = 1.46;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), new THREE.MeshLambertMaterial({ color: 0x111318 })); pom.position.y = 1.78;
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.46), new THREE.MeshBasicMaterial({ color: 0x09090b })); mask.position.set(0.21, 1.44, 0);
    for (const ez of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); eye.position.set(0.275, 1.44, ez); group.add(eye);
    }
    lootBag = new THREE.Group(); lootBag.position.set(-0.42, 0.98, 0);
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd4a34a, roughness: 0.9 })); sack.scale.set(0.95, 1.15, 0.95); sack.castShadow = true;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 10), new THREE.MeshLambertMaterial({ color: 0x7c4a21 })); tie.rotation.x = Math.PI / 2; tie.position.y = 0.34;
    lootBag.add(sack, tie); lootBag.scale.setScalar(0.55);
    group.add(legL, legR, armL, armR, torso, st1, st2, head, beanie, pom, mask, lootBag);
  } else if (type === 'alien') {
    const green = reg(new THREE.MeshStandardMaterial({ color: 0x52ff7a, emissive: 0x15803d, emissiveIntensity: 0.32, roughness: 0.28 }));
    const armor = reg(new THREE.MeshStandardMaterial({ color: 0x6d28d9, metalness: 0.55, roughness: 0.3 }));
    const makeLimb = (w, h, y, z) => {
      const p = new THREE.Group(); p.position.set(0, y, z);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w * 0.8, h, 8), armor); m.position.y = -h * 0.5; m.castShadow = true;
      p.add(m); return p;
    };
    legL = makeLimb(0.09, 0.54, 0.56, -0.15); legR = makeLimb(0.09, 0.54, 0.56, 0.15);
    armL = makeLimb(0.075, 0.44, 1.06, -0.32); armR = makeLimb(0.075, 0.44, 1.06, 0.32);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.58, 12), armor); torso.position.y = 0.86; torso.castShadow = true;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22d3ee })); core.position.set(0.2, 0.94, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), green); head.scale.set(1.02, 1.24, 0.94); head.position.y = 1.54; head.castShadow = true;
    const eyeM = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.05, metalness: 0.8 });
    for (const ez of [-0.15, 0.15]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), eyeM); eye.scale.set(0.65, 1.35, 0.85); eye.rotation.x = ez > 0 ? 0.25 : -0.25; eye.position.set(0.34, 1.5, ez);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(0.41, 1.56, ez * 0.9);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.42, 6), green); ant.position.set(-0.02, 2.06, ez * 1.15); ant.rotation.x = ez > 0 ? 0.28 : -0.28;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: 0xbef264 })); bulb.position.set(-0.02, 2.27, ez * 1.55);
      group.add(eye, glint, ant, bulb);
    }
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.13, 0.11), new THREE.MeshStandardMaterial({ color: 0xc026d3, emissive: 0xa21caf, emissiveIntensity: 0.4 }));
    ray.position.set(0.25, -0.36, 0); armR.add(ray); armR.rotation.z = 1.2;
    group.add(legL, legR, armL, armR, torso, core, head);
  } else if (type === 'nightstalker') {
    const bodyM = reg(new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x4c1d95, emissiveIntensity: 0.45, metalness: 0.6, roughness: 0.25 }));
    const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.6), toneMapped: false });
    const makeLimb = (w, h, y, z) => { const p = new THREE.Group(); p.position.set(0, y, z); const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w * 0.7, h, 8), bodyM); m.position.y = -h * 0.5; p.add(m); return p; };
    legL = makeLimb(0.1, 0.62, 0.64, -0.16); legR = makeLimb(0.1, 0.62, 0.64, 0.16);
    armL = makeLimb(0.08, 0.5, 1.18, -0.36); armR = makeLimb(0.08, 0.5, 1.18, 0.36);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.64, 10), bodyM); torso.position.y = 0.96; torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 1), bodyM); head.scale.set(1.1, 1.25, 0.9); head.position.y = 1.62;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.52), glowM); visor.position.set(0.28, 1.64, 0);
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 16), glowM); crest.position.set(-0.08, 1.88, 0); crest.rotation.y = Math.PI / 2;
    group.add(legL, legR, armL, armR, torso, head, visor, crest);
  } else if (type === 'convoy') {
    const hull = reg(new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.75, roughness: 0.32 }));
    const goldM = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xd97706, emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.14 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 2.0), hull); body.position.y = 1.05; body.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 1.85), hull); cab.position.set(1.3, 1.95, 0); cab.castShadow = true;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3b30).multiplyScalar(1.8), toneMapped: false })); beacon.position.set(1.3, 2.7, 0);
    const pile = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), goldM); pile.scale.set(1.4, 0.85, 0.88); pile.position.set(-0.55, 1.85, 0);
    const tireM = new THREE.MeshStandardMaterial({ map: TEX.tire, roughness: 0.9 });
    for (const wx of [-1.25, 0.0, 1.25]) for (const wz of [-1.05, 1.05]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 14), tireM); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.5, wz); group.add(w);
    }
    group.add(body, cab, beacon, pile);
  } else if (type === 'pylon') {
    const obM = reg(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 }));
    const cyanM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.8), toneMapped: false });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.95, 2.8, 6), obM); base.position.y = 1.4; base.castShadow = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), cyanM); core.position.y = 3.1;
    spinner = new THREE.Group(); spinner.position.y = 2.4;
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 6, 20), cyanM); r1.rotation.x = Math.PI / 2;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 6, 20), cyanM); r2.rotation.y = Math.PI / 2;
    spinner.add(r1, r2);
    group.add(base, core, spinner);
  } else if (type === 'mine') {
    const iron = reg(new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.75, roughness: 0.3 }));
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.3, 12), iron); disc.position.y = 0.16;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2a2a).multiplyScalar(1.9), toneMapped: false })); dome.position.y = 0.34;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.32, 20), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04;
    group.add(disc, dome, ring);
  } else if (type === 'boss_bandit') {
    // BOSS 1: Bandit King Rusted-Rig (colossal spiked war-truck!)
    const rust = reg(new THREE.MeshStandardMaterial({ color: 0x7c2d12, metalness: 0.55, roughness: 0.5 }));
    const steel = reg(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 }));
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4500).multiplyScalar(1.7), toneMapped: false });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.45, 2.7), rust); body.position.y = 1.45; body.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 2.3), steel); cab.position.set(-0.3, 2.65, 0); cab.castShadow = true;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.0, 2.1), glow); grille.position.set(2.35, 1.35, 0);
    const plow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.3, 3.6), steel); plow.position.set(2.65, 0.9, 0); plow.castShadow = true;
    for (let i = -2; i <= 2; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.0, 6), steel); sp.rotation.z = -Math.PI / 2; sp.position.set(3.4, 0.9, i * 0.72); group.add(sp);
    }
    const tireM = new THREE.MeshStandardMaterial({ map: TEX.tire, roughness: 0.9 });
    for (const wx of [-1.6, 1.5]) for (const wz of [-1.55, 1.55]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.65, 16), tireM); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.88, wz); w.castShadow = true; group.add(w);
    }
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.14, 6, 12), new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xd97706, emissiveIntensity: 0.8, metalness: 0.9 }));
    crown.rotation.x = Math.PI / 2; crown.position.set(-0.3, 3.55, 0);
    group.add(body, cab, grille, plow, crown);
  } else if (type === 'boss_goliath') {
    // BOSS 2: Rogue Harvester Goliath (massive crimson combine + giant spinning front thresher!)
    const redM = reg(new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.5, roughness: 0.35 }));
    const darkM = reg(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.25 }));
    const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff9f1c).multiplyScalar(1.8), toneMapped: false });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 3.0), redM); body.position.set(-0.3, 1.8, 0); body.castShadow = true;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 12), coreM); core.position.set(-0.5, 3.15, 0);
    spinner = new THREE.Group(); spinner.position.set(2.55, 1.05, 0);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 4.4, 14), darkM); drum.rotation.x = Math.PI / 2; spinner.add(drum);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 4.55), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.9 }));
      bar.position.set(Math.cos(ang) * 0.9, Math.sin(ang) * 0.9, 0); spinner.add(bar);
    }
    group.add(body, core, spinner);
  } else if (type === 'boss_dread') {
    // BOSS 3: Commander Zorg's Dreadnought UFO (giant battleship saucer + shield bubble!)
    saucer = new THREE.Group(); saucer.position.y = 4.2;
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.4, 1.1, 28), reg(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.16 }))); hull.castShadow = true;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.22, 8, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd946ef).multiplyScalar(1.6), toneMapped: false })); ring2.rotation.x = Math.PI / 2;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.9, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.08 })); dome.position.y = 0.55;
    saucer.add(hull, ring2, dome);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? 0x52ff7a : 0x38bdf8).multiplyScalar(1.7), toneMapped: false }));
      orb.position.set(Math.cos(a) * 4.2, -0.2, Math.sin(a) * 4.2); saucer.add(orb); rimLights.push(orb);
    }
    shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(5.1, 24, 18), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.24, wireframe: true, toneMapped: false }));
    shieldMesh.position.y = 4.2;
    beam = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.6, 4.2, 22, 1, true), new THREE.MeshBasicMaterial({ color: 0x52ff7a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); cone.position.y = 2.1;
    beam.add(cone);
    group.add(saucer, beam, shieldMesh);
  } else if (type === 'boss_leviathan') {
    // BOSS 4: Cosmic Vine Leviathan (towering alien bio-titan!)
    const vineM = reg(new THREE.MeshStandardMaterial({ color: 0x15803d, emissive: 0x166534, emissiveIntensity: 0.45, roughness: 0.5 }));
    const petalM = reg(new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x7e22ce, emissiveIntensity: 0.85, roughness: 0.3 }));
    const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfef08a).multiplyScalar(1.9), toneMapped: false });
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.65, 4.2, 12), vineM); stalk.position.y = 2.1; stalk.castShadow = true;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), petalM); head.position.y = 4.5; head.castShadow = true;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), eyeM); eye.position.set(1.25, 4.5, 0);
    spinner = new THREE.Group(); spinner.position.y = 1.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tent = new THREE.Mesh(new THREE.ConeGeometry(0.36, 3.2, 8), vineM);
      tent.position.set(Math.cos(a) * 1.9, 0.4, Math.sin(a) * 1.9); tent.rotation.z = -Math.cos(a) * 0.7; tent.rotation.x = Math.sin(a) * 0.7;
      spinner.add(tent);
    }
    group.add(stalk, head, eye, spinner);
  } else {
    // Standard UFO Saucer
    saucer = new THREE.Group(); saucer.position.y = 3.6;
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.05, 0.56, 24), reg(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.86, roughness: 0.18 }))); hull.castShadow = true;
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.18, 0.22, 24), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.22 })); topCap.position.y = 0.34;
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 0.85, 0.42, 24), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.25 })); bottom.position.y = -0.45;
    const reactor = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.12, 8, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x52ff7a).multiplyScalar(1.6), toneMapped: false })); reactor.rotation.x = Math.PI / 2; reactor.position.y = -0.66;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.98, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.46, roughness: 0.08, metalness: 0.2 })); dome.position.y = 0.38;
    const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), new THREE.MeshStandardMaterial({ color: 0x52ff7a, emissive: 0x16a34a, emissiveIntensity: 0.4 })); pilot.scale.set(1, 1.2, 1); pilot.position.y = 0.72;
    const pEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0x050505 })); pEyeL.position.set(0.3, 0.72, -0.12);
    const pEyeR = pEyeL.clone(); pEyeR.position.z = 0.12;
    saucer.add(hull, topCap, bottom, reactor, dome, pilot, pEyeL, pEyeR);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? 0x52ff7a : 0xf0abfc).multiplyScalar(1.65), toneMapped: false });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lm);
      orb.position.set(Math.cos(a) * 1.98, -0.12, Math.sin(a) * 1.98);
      saucer.add(orb); rimLights.push(orb);
    }
    beam = new THREE.Group();
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.6, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x52ff7a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); cone1.position.y = 1.8;
    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.6, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); cone2.position.y = 1.8;
    beam.add(cone1, cone2);
    group.add(saucer, beam);
  }
  return { group, lootBag, saucer, beam, legL, legR, armL, armR, rimLights, spinner, shieldMesh, flashMats, hitFlash: 0, type };
}

// ================= 3D World Pickups, Field Gadgets & Hazards =================
export function createPickup3D(type) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  g.add(makeContactShadow(1.3, 1.3, 0.5));
  const goldM = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xd97706, emissiveIntensity: 0.85, metalness: 0.85, roughness: 0.18 });
  if (type === 'chest') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.68), new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.75 })); box.position.y = 0.45; box.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.14, 0.72), goldM); band.position.y = 0.62;
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.82, 20), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.06;
    body.add(box, band); g.add(glow);
  } else if (type === 'clover') {
    const leafM = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 1.5, roughness: 0.25 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), leafM); lf.scale.set(1, 0.45, 1); lf.position.set(Math.cos(a) * 0.22, 0.8, Math.sin(a) * 0.22); body.add(lf);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 6, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x86efac).multiplyScalar(1.6), toneMapped: false })); ring.position.y = 0.8; body.add(ring);
  } else if (type === 'cryo') {
    const iceM = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x06b6d4, emissiveIntensity: 1.8, roughness: 0.1 });
    const c1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), iceM); c1.scale.set(0.8, 1.6, 0.8); c1.position.y = 0.85; body.add(c1);
  } else if (type === 'airdrop') {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 })); crate.position.y = 0.58; crate.castShadow = true;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.22, 1.26), goldM); strap.position.y = 0.6;
    const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 28, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4ade80).multiplyScalar(1.6), transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    skyBeam.position.y = 14;
    body.add(crate, strap); g.add(skyBeam);
  } else {
    // Meteor Shard or Meteor Crash Core!
    const big = type === 'meteorCore';
    const gemM = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xc026d3, emissiveIntensity: 1.85, roughness: 0.15, metalness: 0.35 });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(big ? 0.65 : 0.42, 0), gemM); crystal.scale.set(0.9, 1.45, 0.9); crystal.position.y = big ? 0.95 : 0.82;
    body.add(crystal);
    if (big) {
      const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 22, 10, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe879f9).multiplyScalar(1.6), transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      skyBeam.position.y = 11; g.add(skyBeam);
    }
  }
  return { group: g, body, type };
}

export function createGadget3D(kind) {
  const g = new THREE.Group();
  const darkM = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
  const chromeM = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });
  let head = null;
  if (kind === 'beacon') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.45, 10), darkM); base.position.y = 0.22;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.4, 8), chromeM); pole.position.y = 1.05;
    head = new THREE.Group(); head.position.y = 2.0;
    const hMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4ade80).multiplyScalar(1.7), toneMapped: false });
    head.add(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.22), hMat), new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 0.22), hMat));
    const ring = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.5, 42), new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
    g.add(base, pole, head, ring);
  } else {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.72, 0.85, 10), darkM); base.position.y = 0.44; base.castShadow = true;
    head = new THREE.Group(); head.position.y = 1.18;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.65), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.65, roughness: 0.25 }));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.8), toneMapped: false })); eye.position.set(0.44, 0.12, 0);
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.05, 8), chromeM); b1.rotation.z = Math.PI / 2; b1.position.set(0.68, 0, -0.15);
    const b2 = b1.clone(); b2.position.z = 0.15;
    head.add(box, eye, b1, b2);
    g.add(base, head);
  }
  return { group: g, head, kind };
}

export function createHazard3D(rad) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(rad * 0.78, rad, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4500).multiplyScalar(1.6), transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.48, rad * 0.72, 5.5, 14, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6b00).multiplyScalar(1.9), transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  pillar.position.y = 2.75; pillar.visible = false;
  g.add(ring, pillar);
  return { group: g, ring, pillar };
}

// ================= Upgraded Homestead Town Plaza & Rich Environment =================
export function buildSceneryModels(sceneryGroup, W, H, hash) {
  while (sceneryGroup.children.length) sceneryGroup.remove(sceneryGroup.children[0]);
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(480, 480), new THREE.MeshLambertMaterial({ color: 0x457c2d }));
  skirt.rotation.x = -Math.PI / 2; skirt.position.set(W / 2, -0.05, H / 2); skirt.receiveShadow = true; sceneryGroup.add(skirt);

  const hillMat = new THREE.MeshLambertMaterial({ color: 0x518f37 }), hillMat2 = new THREE.MeshLambertMaterial({ color: 0x3e7429 });
  const hillGeo = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + 0.12;
    const h = new THREE.Mesh(hillGeo, i % 2 ? hillMat : hillMat2);
    h.position.set(W / 2 + Math.cos(ang) * (W * 0.68 + (i % 3) * 18), -0.5, H / 2 + Math.sin(ang) * (H * 0.72 + ((i + 1) % 3) * 16));
    h.scale.set(20 + (i % 4) * 7, 5.5 + (i % 3) * 3.8, 17 + ((i + 2) % 4) * 6); sceneryGroup.add(h);
  }

  // Multi-tiered stylized pine trees, leafy oaks & decorative rocks around perimeter
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 2.0, 8), trunkMat = new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.9 });
  const pineGeo1 = new THREE.ConeGeometry(1.7, 2.4, 8), pineGeo2 = new THREE.ConeGeometry(1.3, 2.0, 8), pineGeo3 = new THREE.ConeGeometry(0.85, 1.6, 8);
  const pineMat = new THREE.MeshLambertMaterial({ color: 0x2a6b2b }), pineMat2 = new THREE.MeshLambertMaterial({ color: 0x357d32 });
  const oakGeo = new THREE.IcosahedronGeometry(1.3, 1), oakMat = new THREE.MeshLambertMaterial({ color: 0x4ea634 }), oakMat2 = new THREE.MeshLambertMaterial({ color: 0x62bd42 });
  const rockGeo = new THREE.DodecahedronGeometry(0.85, 0), rockMat = new THREE.MeshStandardMaterial({ color: 0x7c828a, roughness: 0.92 });

  for (let i = 0; i < 64; i++) {
    const hs = hash(i + 777), side = i % 4, t = ((i / 4) / 16) + (((hs & 255) / 255) - 0.5) * 0.04, pad = 3.5 + ((hs >> 8) & 15) * 1.15;
    let tx, tz;
    if (side === 0) { tx = -4 + t * (W + 8); tz = -pad; } else if (side === 1) { tx = -4 + t * (W + 8); tz = H + pad; }
    else if (side === 2) { tx = -pad; tz = -4 + t * (H + 8); } else { tx = W + pad; tz = -4 + t * (H + 8); }

    const tree = new THREE.Group(); tree.position.set(tx, 0, tz); tree.scale.setScalar(0.85 + ((hs >> 12) & 7) * 0.11);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat); trunk.position.y = 1.0; trunk.castShadow = true; tree.add(trunk);
    if (i % 2 === 0) {
      const c1 = new THREE.Mesh(pineGeo1, pineMat); c1.position.y = 2.4; c1.castShadow = true;
      const c2 = new THREE.Mesh(pineGeo2, pineMat2); c2.position.y = 3.7; c2.castShadow = true;
      const c3 = new THREE.Mesh(pineGeo3, pineMat); c3.position.y = 4.8; c3.castShadow = true;
      tree.add(c1, c2, c3);
    } else {
      const c1 = new THREE.Mesh(oakGeo, oakMat); c1.position.set(0, 2.8, 0); c1.castShadow = true;
      const c2 = new THREE.Mesh(oakGeo, oakMat2); c2.scale.setScalar(0.75); c2.position.set(0.75, 2.45, 0.35); c2.castShadow = true;
      const c3 = new THREE.Mesh(oakGeo, oakMat2); c3.scale.setScalar(0.7); c3.position.set(-0.65, 2.55, -0.45); c3.castShadow = true;
      tree.add(c1, c2, c3);
    }
    sceneryGroup.add(tree);
    if (i % 3 === 0) {
      const rk = new THREE.Mesh(rockGeo, rockMat);
      rk.position.set(tx + 2.1, 0.3, tz + 1.4); rk.scale.set(1.2, 0.65, 1.0); rk.rotation.y = i; rk.castShadow = true;
      sceneryGroup.add(rk);
    }
  }
}

export function buildHomesteadModels(townGroup, cfg, W, H, won) {
  while (townGroup.children.length) townGroup.remove(townGroup.children[0]);
  const cx = W / 2, cz = H / 2, sw = cfg.silo * W, sh = cfg.silo * H;

  // Cobblestone plaza apron + warm stone walkways
  const pad = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.1, sh), new THREE.MeshStandardMaterial({ map: TEX.cobble, roughness: 0.9 }));
  pad.position.set(cx, 0.02, cz); pad.receiveShadow = true; townGroup.add(pad);
  const walkMat = new THREE.MeshStandardMaterial({ color: 0xd4cab8, roughness: 0.92 });
  const wH = new THREE.Mesh(new THREE.BoxGeometry(sw - 1.2, 0.11, 2.0), walkMat); wH.position.set(cx, 0.025, 48.6); wH.receiveShadow = true;
  const wV = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.11, sh - 0.6), walkMat); wV.position.set(cx, 0.025, cz); wV.receiveShadow = true;
  townGroup.add(wH, wV);

  const siloBorderMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xffb703, emissiveIntensity: 0.2, roughness: 0.3 });
  const bN = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.3, 0.15, 0.26), siloBorderMat); bN.position.set(cx, 0.075, cz - sh / 2);
  const bS = bN.clone(); bS.position.z = cz + sh / 2;
  const bW_ = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.15, sh + 0.3), siloBorderMat); bW_.position.set(cx - sw / 2, 0.075, cz);
  const bE = bW_.clone(); bE.position.x = cx + sw / 2; townGroup.add(bN, bS, bW_, bE);

  // 4 Detailed Iron Lantern Posts at Plaza Corners (with glowing Sunset/Night PointLights!)
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2b2d34, metalness: 0.72, roughness: 0.36 });
  const lampGlow = new THREE.MeshStandardMaterial({ color: 0xfff6cc, emissive: 0xffcb5c, emissiveIntensity: 0.55 });
  const lanternLights = [];
  for (const [lx, lz] of [[cx - sw / 2 + 0.65, cz - sh / 2 + 0.65], [cx + sw / 2 - 0.65, cz - sh / 2 + 0.65], [cx - sw / 2 + 0.65, cz + sh / 2 - 0.65], [cx + sw / 2 - 0.65, cz + sh / 2 - 0.65]]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.35, 8), ironMat); base.position.set(lx, 0.2, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.5, 8), ironMat); pole.position.set(lx, 1.45, lz); pole.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 6), ironMat); cap.position.set(lx, 2.98, lz);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.32, 6), lampGlow); glass.position.set(lx, 2.75, lz);
    const pt = new THREE.PointLight(0xffcb66, 0, 15, 2);
    pt.position.set(lx, 2.65, lz);
    lanternLights.push(pt);
    townGroup.add(base, pole, cap, glass, pt);
  }

  // 4 Numbered Personal Car Parking Bays (P1..P4)
  for (let i = 0; i < 4; i++) {
    const bx = 57.45 + i * 1.8;
    const pC = document.createElement('canvas'); pC.width = 96; pC.height = 96;
    const pc = pC.getContext('2d'); pc.strokeStyle = '#ffd60a'; pc.lineWidth = 7; pc.strokeRect(8, 8, 80, 80);
    pc.fillStyle = '#ffd60a'; pc.font = 'bold 40px Segoe UI'; pc.textAlign = 'center'; pc.textBaseline = 'middle'; pc.fillText('P' + (i + 1), 48, 50);
    const pT = new THREE.CanvasTexture(pC); pT.colorSpace = THREE.SRGBColorSpace;
    const bay = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.65), new THREE.MeshBasicMaterial({ map: pT, transparent: true, depthWrite: false }));
    bay.rotation.x = -Math.PI / 2; bay.position.set(bx, 0.09, 52.1); townGroup.add(bay);
  }

  // 1. NORTH: Red Wood-Sided Sell Barn & Ribbed Silver Grain Silo
  const barnGrp = new THREE.Group(); barnGrp.position.set(64.0, 0, 44.3);
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const barn = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 3.0), new THREE.MeshStandardMaterial({ map: TEX.barnRed, roughness: 0.78 })); barn.position.set(-0.6, 1.24, 0); barn.castShadow = true; barn.receiveShadow = true; barnGrp.add(barn);
  for (const [tx, tz] of [[-2.48, -1.48], [1.28, -1.48], [-2.48, 1.48], [1.28, 1.48]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.45, 0.2), trimMat); p.position.set(tx, 1.24, tz); barnGrp.add(p);
  }
  const gable = new THREE.Shape(); gable.moveTo(-1.95, 0); gable.lineTo(1.95, 0); gable.lineTo(0, 1.45); gable.closePath();
  const rGeo = new THREE.ExtrudeGeometry(gable, { depth: 4.25, bevelEnabled: false }); rGeo.translate(0, 0, -2.125); rGeo.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(rGeo, new THREE.MeshStandardMaterial({ map: TEX.roofShingle, roughness: 0.72 })); roof.position.set(-0.6, 2.4, 0); roof.castShadow = true; barnGrp.add(roof);
  // Hayloft window + open double doorway + golden hay bales + hazard-bordered sell grate
  const loft = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.65, 0.16), new THREE.MeshBasicMaterial({ color: 0x2b150e })); loft.position.set(-0.6, 2.9, 1.46); barnGrp.add(loft);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.15), new THREE.MeshBasicMaterial({ color: 0x22100a })); door.position.set(-0.6, 0.8, 1.5); barnGrp.add(door);
  const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.22), trimMat); dFrame.position.set(-0.6, 1.6, 1.52); barnGrp.add(dFrame);
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.9 });
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.45), hayMat); h1.position.set(-0.85, 0.28, 1.55); h1.rotation.y = 0.2;
  const h2 = h1.clone(); h2.position.set(-0.28, 0.28, 1.6); h2.rotation.y = -0.15;
  const h3 = h1.clone(); h3.position.set(-0.56, 0.7, 1.54); h3.rotation.y = 0.08; barnGrp.add(h1, h2, h3);
  const grateBorder = new THREE.Mesh(new THREE.PlaneGeometry(3.45, 1.85), new THREE.MeshBasicMaterial({ map: TEX.hazard })); grateBorder.rotation.x = -Math.PI / 2; grateBorder.position.set(-0.6, 0.09, 2.55); barnGrp.add(grateBorder);
  const grate = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.4), new THREE.MeshBasicMaterial({ color: 0x22252a })); grate.rotation.x = -Math.PI / 2; grate.position.set(-0.6, 0.098, 2.55); barnGrp.add(grate);

  // Corrugated Silver Grain Silo with metal hoop bands + ladder
  const siloBody = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 4.4, 24), new THREE.MeshStandardMaterial({ map: TEX.siloMetal, metalness: 0.62, roughness: 0.3 })); siloBody.position.set(2.38, 2.24, -0.3); siloBody.castShadow = true; barnGrp.add(siloBody);
  const siloDome = new THREE.Mesh(new THREE.SphereGeometry(1.18, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9aa4af, metalness: 0.72, roughness: 0.24 })); siloDome.position.set(2.38, 4.44, -0.3); siloDome.castShadow = true; barnGrp.add(siloDome);
  for (const ry of [1.1, 2.2, 3.3, 4.2]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.17, 0.05, 8, 24), ironMat); band.rotation.x = Math.PI / 2; band.position.set(2.38, ry, -0.3); barnGrp.add(band);
  }
  const cGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.15, 22); cGeo.rotateX(Math.PI / 2);
  const siloCoinMesh = new THREE.Mesh(cGeo, new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xd98a00, emissiveIntensity: 0.38, metalness: 0.85, roughness: 0.18 })); siloCoinMesh.position.set(-0.6, 4.65, 0); barnGrp.add(siloCoinMesh);
  const siloSign = makeLabelSprite('SELL 💰', 'rgba(180,38,24,0.92)', '#fff8dc', 30, 20, 0.78); siloSign.position.set(-0.6, 5.55, 0); barnGrp.add(siloSign);
  townGroup.add(barnGrp);
  const npcBarnaby = createCharacter3D('#c0392b', 'Barnaby', { hat: 'straw', shirt: 0xd9822b, tagBg: 'rgba(60,24,14,0.85)', tagFg: '#ffe4a0' });
  npcBarnaby.group.position.set(61.8, 0.05, 46.5); npcBarnaby.group.rotation.y = -Math.PI / 3; townGroup.add(npcBarnaby.group);

  // 2. WEST: Old Gus's Mechanic Garage (corrugated siding, checkered bay floor, tool chest, tires, engine)
  const garGrp = new THREE.Group(); garGrp.position.set(58.3, 0, 48.6);
  const gWallMat = new THREE.MeshStandardMaterial({ map: TEX.corrugated, roughness: 0.55, metalness: 0.35 });
  const gFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.9), new THREE.MeshStandardMaterial({ map: TEX.checker, roughness: 0.6 })); gFloor.rotation.x = -Math.PI / 2; gFloor.position.set(0.2, 0.095, 0); garGrp.add(gFloor);
  const gBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.85, 4.2), gWallMat); gBack.position.set(-1.6, 1.44, 0); gBack.castShadow = true;
  const gN = new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.85, 0.35), gWallMat); gN.position.set(0, 1.44, -1.92); gN.castShadow = true;
  const gS = gN.clone(); gS.position.z = 1.92;
  const gRoof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 4.55), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.45 })); gRoof.position.set(0.15, 2.95, 0); gRoof.castShadow = true;
  const gAwning = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 4.35), new THREE.MeshStandardMaterial({ map: TEX.hazard, roughness: 0.45 })); gAwning.position.set(2.15, 2.48, 0); gAwning.rotation.z = -0.25; gAwning.castShadow = true;
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 2.2), new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.8 })); bench.position.set(0.75, 0.46, 0.1); bench.castShadow = true;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 1.15), new THREE.MeshStandardMaterial({ color: 0xd9362b, roughness: 0.35, metalness: 0.4 })); chest.position.set(-1.0, 0.64, -1.15); chest.castShadow = true;
  const dispBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 })); dispBlade.position.set(0.75, 0.94, -0.5);
  const dispEng = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.48), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })); dispEng.position.set(0.75, 1.1, 0.45);
  // Stack of spare tires
  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 8, 16), new THREE.MeshStandardMaterial({ map: TEX.tire, roughness: 0.92 }));
    st.rotation.x = Math.PI / 2; st.position.set(-0.92, 0.22 + i * 0.27, 1.25); st.castShadow = true; garGrp.add(st);
  }
  const wrenchMesh = new THREE.Group(); wrenchMesh.position.set(0.2, 4.15, 0);
  const wMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xc97b00, emissiveIntensity: 0.3, metalness: 0.85, roughness: 0.18 });
  wrenchMesh.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 0.18), wMat));
  const wE1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.12, 8, 14, Math.PI * 1.45), wMat); wE1.position.x = 1.0; wE1.rotation.z = 0.8;
  const wE2 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.11, 8, 14, Math.PI * 1.45), wMat); wE2.position.x = -0.96; wE2.rotation.z = -2.3;
  wrenchMesh.add(wE1, wE2);
  garGrp.add(gBack, gN, gS, gRoof, gAwning, bench, chest, dispBlade, dispEng, wrenchMesh);
  const gusSign = makeLabelSprite('🔧 CAR GARAGE', 'rgba(22,64,74,0.92)', '#ffd60a', 26, 16, 0.72); gusSign.position.set(0.4, 5.15, 0); garGrp.add(gusSign);
  townGroup.add(garGrp);
  const ringGarage = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 28), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  ringGarage.rotation.x = -Math.PI / 2; ringGarage.position.set(61.1, 0.095, 48.6); townGroup.add(ringGarage);
  const npcGus = createCharacter3D('#ffb703', 'Old Gus · Car Shop', { hat: 'gus', shirt: 0x3b6e8c, beard: true, tool: 'wrench', tagBg: 'rgba(18,46,52,0.88)', tagFg: '#ffd60a' });
  npcGus.group.position.set(60.35, 0.05, 48.6); townGroup.add(npcGus.group);

  // 3. NORTH-WEST: Sgt. Rex's Tactical Armory Bunker
  const armGrp = new THREE.Group(); armGrp.position.set(58.3, 0, 44.2);
  const aBody = new THREE.Mesh(new THREE.BoxGeometry(3.25, 2.35, 2.75), new THREE.MeshStandardMaterial({ map: TEX.camo, roughness: 0.82 })); aBody.position.y = 1.2; aBody.castShadow = true;
  const aRoof = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.3, 3.15), new THREE.MeshStandardMaterial({ color: 0x2b3325, roughness: 0.72 })); aRoof.position.y = 2.46; aRoof.castShadow = true;
  const sbMat = new THREE.MeshStandardMaterial({ color: 0xc2ab7c, roughness: 0.95 });
  for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) {
    const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.68, 8), sbMat);
    sb.rotation.x = Math.PI / 2; sb.position.set(1.85, 0.22 + row * 0.32, -0.95 + i * 0.64 + (row ? 0.15 : 0)); sb.castShadow = true; armGrp.add(sb);
  }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.6), new THREE.MeshStandardMaterial({ color: 0x3f4f32, roughness: 0.85 })); crate.position.set(1.78, 0.32, 1.35); crate.castShadow = true;
  const dGun1 = createGun3D('plasma'); dGun1.position.set(1.7, 1.5, -0.55); dGun1.scale.setScalar(1.3);
  const dGun2 = createGun3D('rifle'); dGun2.position.set(1.7, 1.12, 0.15); dGun2.scale.setScalar(1.3);
  const dGun3 = createGun3D('shotgun'); dGun3.position.set(1.7, 0.82, 0.72); dGun3.scale.setScalar(1.3);
  const radarMesh = new THREE.Group(); radarMesh.position.set(-0.4, 2.8, 0);
  const rMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.75, 10), ironMat);
  const rDish = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.34, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide }));
  rDish.position.set(0, 0.48, 0.12); rDish.rotation.x = 1.1;
  const rLight = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3b30 })); rLight.position.set(0, 0.55, 0.48);
  radarMesh.add(rMast, rDish, rLight);
  armGrp.add(aBody, aRoof, crate, dGun1, dGun2, dGun3, radarMesh);
  const rexSign = makeLabelSprite('🔫 ARMORY', 'rgba(72,24,18,0.92)', '#ff9e7d', 26, 16, 0.72); rexSign.position.set(0.2, 4.4, 0); armGrp.add(rexSign);
  townGroup.add(armGrp);
  const ringArmory = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 28), new THREE.MeshBasicMaterial({ color: 0xff5a52, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  ringArmory.rotation.x = -Math.PI / 2; ringArmory.position.set(60.8, 0.095, 44.5); townGroup.add(ringArmory);
  const npcRex = createCharacter3D('#dc2626', 'Sgt. Rex · Guns', { hat: 'rex', gun: 'rifle', tagBg: 'rgba(64,20,16,0.88)', tagFg: '#ffb3a7' });
  npcRex.group.position.set(60.3, 0.05, 44.5); townGroup.add(npcRex.group);

  // 4. EAST: Mayor Flora's Timber Co-op HQ Gazebo
  const hqGrp = new THREE.Group(); hqGrp.position.set(69.7, 0, 48.6);
  const postMat = new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.85 });
  for (const [px, pz] of [[-1.5, -1.6], [1.5, -1.6], [-1.5, 1.6], [1.5, 1.6]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.8, 0.26), postMat); post.position.set(px, 1.42, pz); post.castShadow = true; hqGrp.add(post);
  }
  const hqRoof = new THREE.Mesh(new THREE.ConeGeometry(2.95, 1.6, 4), new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.65 }));
  hqRoof.rotation.y = Math.PI / 4; hqRoof.position.y = 3.6; hqRoof.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), wMat); finial.position.y = 4.45;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.08, 10), new THREE.MeshStandardMaterial({ color: 0xbcc2c8, roughness: 0.82 })); ped.position.set(0.15, 0.56, 0); ped.castShadow = true;
  const hqGlobeMesh = new THREE.Group(); hqGlobeMesh.position.set(0.15, 1.76, 0);
  hqGlobeMesh.add(
    new THREE.Mesh(new THREE.SphereGeometry(0.64, 18, 14), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 })),
    new THREE.Mesh(new THREE.SphereGeometry(0.67, 12, 10, 0, Math.PI * 0.9, 0.4, 1.5), new THREE.MeshLambertMaterial({ color: 0x52c43a })),
    new THREE.Mesh(new THREE.SphereGeometry(0.665, 12, 10, Math.PI, Math.PI * 0.7, 0.9, 1.2), new THREE.MeshLambertMaterial({ color: 0xf59e0b })),
    new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 6, 24), new THREE.MeshBasicMaterial({ color: 0x7bd35b }))
  );
  hqGrp.add(hqRoof, finial, ped, hqGlobeMesh);
  const hqSign = makeLabelSprite('🤝 CO-OP HQ', 'rgba(26,70,32,0.92)', '#b9f27c', 26, 16, 0.72); hqSign.position.set(0, 5.1, 0); hqGrp.add(hqSign);
  townGroup.add(hqGrp);
  const ringHQ = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 28), new THREE.MeshBasicMaterial({ color: 0x7bd35b, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  ringHQ.rotation.x = -Math.PI / 2; ringHQ.position.set(66.8, 0.095, 48.6); townGroup.add(ringHQ);
  const npcFlora = createCharacter3D('#ffd60a', 'Mayor Flora · HQ', { hat: 'flora', shirt: 0x2e8b57, tool: 'clipboard', tagBg: 'rgba(18,52,24,0.88)', tagFg: '#b9f27c' });
  npcFlora.group.position.set(67.6, 0.05, 48.6); npcFlora.group.rotation.y = Math.PI; townGroup.add(npcFlora.group);

  // 5. Restored Park Bench (cozy SE corner beside Bell), Swinging Bronze Town Bell & Glowing Meteor Memorial Monument
  const benchGrp = new THREE.Group(); benchGrp.position.set(69.1, 0, 51.8);
  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 0.58), postMat); bSeat.position.y = 0.48; bSeat.castShadow = true;
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.46, 0.12), postMat); bBack.position.set(0, 0.8, -0.24); bBack.castShadow = true;
  for (const bx of [-0.78, 0.78]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.56), ironMat); leg.position.set(bx, 0.34, 0); benchGrp.add(leg);
  }
  benchGrp.add(bSeat, bBack); townGroup.add(benchGrp);

  const bellPost = new THREE.Group(); bellPost.position.set(66.6, 0, 51.8);
  const bpL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.35, 0.2), postMat); bpL.position.set(-0.68, 1.18, 0); bpL.castShadow = true;
  const bpR = bpL.clone(); bpR.position.x = 0.68;
  const bpTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.22, 0.24), postMat); bpTop.position.set(0, 2.32, 0);
  const bellPivot = new THREE.Group(); bellPivot.position.set(0, 2.24, 0);
  const bellBody = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.7, 16), new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.85, roughness: 0.2 })); bellBody.position.y = -0.38; bellBody.castShadow = true;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), ironMat); clapper.position.y = -0.74;
  bellPivot.add(bellBody, clapper);
  const bellSign = makeLabelSprite('🔔 Bell', 'rgba(20,20,16,0.78)', '#ffd60a', 22, 12, 0.42); bellSign.position.set(0, 2.9, 0);
  bellPost.add(bpL, bpR, bpTop, bellPivot, bellSign); townGroup.add(bellPost);

  const plqGrp = new THREE.Group(); plqGrp.position.set(64.75, 0, 52.3);
  const plqBase = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0x6f7a85, roughness: 0.9 })); plqBase.position.y = 0.28; plqBase.castShadow = true;
  const meteor = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.35, roughness: 0.35 }));
  meteor.position.y = 0.85; meteor.castShadow = true;
  const meteorLight = new THREE.PointLight(0x4ade80, 0, 9, 2); meteorLight.position.y = 1.1;
  const plqSign = makeLabelSprite('☄️ Story', 'rgba(20,24,20,0.82)', '#e6ffbe', 22, 12, 0.44); plqSign.position.set(0, 1.9, 0);
  plqGrp.add(plqBase, meteor, meteorLight, plqSign); townGroup.add(plqGrp);

  // 5b. Iconic Animated Wooden Farm Windmill (behind Silver Silo)
  const millGrp = new THREE.Group(); millGrp.position.set(67.5, 0, 42.1);
  const millTower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.72, 5.2, 6), postMat);
  millTower.position.y = 2.6; millTower.castShadow = true;
  const millCap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.72, 6), new THREE.MeshStandardMaterial({ map: TEX.roofShingle, roughness: 0.7 }));
  millCap.position.y = 5.48; millCap.castShadow = true;
  const millHub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 10), ironMat);
  millHub.rotation.x = Math.PI / 2; millHub.position.set(0, 4.75, 0.48);
  const windmillBlades = new THREE.Group(); windmillBlades.position.set(0, 4.75, 0.68);
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xf7f1e1, roughness: 0.85, side: THREE.DoubleSide });
  for (let b = 0; b < 4; b++) {
    const arm = new THREE.Group(); arm.rotation.z = (b / 4) * Math.PI * 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, 0.08), postMat); spar.position.y = 1.18; spar.castShadow = true;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.75, 0.03), sailMat); sail.position.set(0.32, 1.42, 0.02); sail.castShadow = true;
    arm.add(spar, sail); windmillBlades.add(arm);
  }
  millGrp.add(millTower, millCap, millHub, windmillBlades); townGroup.add(millGrp);

  // 5c. NORTH-EAST: Dr. Sprout's Sci-Fi Tech Lab (Drones, Skills, Field Turrets & Cosmetics!)
  const labGrp = new THREE.Group(); labGrp.position.set(69.8, 0, 44.5);
  const labPod = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.72, 1.65, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.3 }));
  labPod.position.y = 0.85; labPod.castShadow = true;
  const labBand = new THREE.Mesh(new THREE.CylinderGeometry(1.64, 1.68, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 1.25 }));
  labBand.position.y = 1.55;
  const labDome = new THREE.Mesh(new THREE.SphereGeometry(1.48, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.2 }));
  labDome.position.y = 1.68;
  const labHelixMesh = new THREE.Group(); labHelixMesh.position.y = 3.55;
  const orbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc084fc).multiplyScalar(1.65), toneMapped: false });
  const rA = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 6, 20), orbMat); rA.rotation.x = 0.7;
  const rB = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 6, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.65), toneMapped: false })); rB.rotation.y = 0.9;
  const coreAtom = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4ade80).multiplyScalar(1.8), toneMapped: false }));
  labHelixMesh.add(rA, rB, coreAtom);
  const labSign = makeLabelSprite('🧪 TECH LAB', 'rgba(20,44,68,0.92)', '#67e8f9', 26, 16, 0.72); labSign.position.set(0, 4.7, 0);
  labGrp.add(labPod, labBand, labDome, labHelixMesh, labSign); townGroup.add(labGrp);
  const ringLab = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 28), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  ringLab.rotation.x = -Math.PI / 2; ringLab.position.set(67.2, 0.095, 44.6); townGroup.add(ringLab);
  const npcSprout = createCharacter3D('#22d3ee', 'Dr. Sprout · Tech Lab', { hat: 'sprout', shirt: 0xf8fafc, tagBg: 'rgba(14,42,56,0.9)', tagFg: '#67e8f9' });
  npcSprout.group.position.set(67.9, 0.05, 44.6); npcSprout.group.rotation.y = Math.PI; townGroup.add(npcSprout.group);

  // 6. Victory Monument: Golden World Mower
  const monumentGroup = new THREE.Group(); monumentGroup.position.set(64.0, 0, 48.6);
  const mPed = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.55, 0.72, 14), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.35 })); mPed.position.y = 0.38; mPed.castShadow = true;
  const statueSpin = new THREE.Group();
  const st1 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 0.92), wMat); st1.position.y = 1.12; st1.castShadow = true;
  const st2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.66), wMat); st2.position.set(0.36, 1.52, 0);
  const st3 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.09, 8, 24), wMat); st3.rotation.x = Math.PI / 2; st3.position.y = 0.84;
  statueSpin.add(st1, st2, st3);
  const sLabel = makeLabelSprite('🏆 WORLD MOWER', 'rgba(60,40,0,0.9)', '#ffd60a', 26, 16, 0.62); sLabel.position.y = 2.68;
  monumentGroup.add(mPed, statueSpin, sLabel); monumentGroup.visible = won; townGroup.add(monumentGroup);

  return { siloBorderMat, siloCoinMesh, siloSign, wrenchMesh, radarMesh, hqGlobeMesh, labHelixMesh, bellPivot, monumentGroup, ringGarage, ringArmory, ringHQ, ringLab, npcGus, npcRex, npcFlora, npcBarnaby, npcSprout, meteor, meteorLight, lanternLights, lampGlow, windmillBlades };
}

// ================= First-Person 3D Hands & Weapon Viewmodel =================
export function createFirstPersonHands3D(color) {
  const root = new THREE.Group();
  const swayGrp = new THREE.Group();
  root.add(swayGrp);

  const sleeveMat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.12 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x262b34, roughness: 0.72, metalness: 0.15 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.72 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });

  const makeArm = (isLeft) => {
    const g = new THREE.Group();
    const s = isLeft ? -1 : 1;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.46, 10), sleeveMat);
    sleeve.rotation.x = Math.PI / 2; sleeve.position.set(0, -0.02, 0.24);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.068, 0.055, 10), cuffMat);
    cuff.rotation.x = Math.PI / 2; cuff.position.set(0, -0.015, 0.02);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.09, 0.12), gloveMat);
    palm.position.set(0, -0.01, -0.055);
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.075), skinMat);
    fingers.position.set(-s * 0.02, 0.02, -0.09);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.045, 0.07), gloveMat);
    thumb.position.set(-s * 0.05, 0.032, -0.045);
    g.add(sleeve, cuff, palm, fingers, thumb);
    return g;
  };

  const armR = makeArm(false);
  armR.position.set(0.055, -0.085, 0.14);
  armR.rotation.set(0.16, 0.12, -0.06);

  const armL = makeArm(true);
  armL.position.set(-0.095, -0.095, -0.06);
  armL.rotation.set(0.24, -0.42, 0.32);

  // Gun mount: createGun3D points +X, so rotation.y = +PI/2 points straight down -Z!
  const gunHolder = new THREE.Group();
  gunHolder.rotation.y = Math.PI / 2;
  gunHolder.scale.setScalar(0.76);

  // Crisp holographic reflex sight frame + glowing dot (lined up for Right-Click ADS!)
  const holoGrp = new THREE.Group();
  const hFrameM = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.24 });
  const hBase = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.046), hFrameM);
  const hSideL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.055, 0.008), hFrameM); hSideL.position.set(0, 0.032, -0.022);
  const hSideR = hSideL.clone(); hSideR.position.z = 0.022;
  const hTop = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, 0.052), hFrameM); hTop.position.set(0, 0.06, 0);
  const holoDotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.9), toneMapped: false });
  const holoDot = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), holoDotMat); holoDot.position.set(0.01, 0.034, 0);
  holoGrp.add(hBase, hSideL, hSideR, hTop, holoDot);
  holoGrp.position.set(0.08, 0.105, 0);
  gunHolder.add(holoGrp);

  const gunMeshSlot = new THREE.Group();
  gunHolder.add(gunMeshSlot);

  // First-person 3D barrel muzzle flash starburst
  const fpFlashMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe066).multiplyScalar(2.0), transparent: true, opacity: 0.95, toneMapped: false });
  const fpFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), fpFlashMat);
  fpFlash.scale.set(1.6, 1.0, 1.0);
  fpFlash.visible = false;
  gunHolder.add(fpFlash);

  swayGrp.add(armR, armL, gunHolder);

  const fp = { root, swayGrp, armR, armL, gunHolder, gunMeshSlot, holoGrp, holoDotMat, fpFlash, fpFlashMat, sleeveMat, gunKind: null, flashT: 0 };
  setFPGun(fp, 'pistol');
  return fp;
}

export function setFPGun(fp, kind) {
  if (!fp || fp.gunKind === kind) return;
  fp.gunKind = kind;
  while (fp.gunMeshSlot.children.length) {
    const c = fp.gunMeshSlot.children[0]; fp.gunMeshSlot.remove(c);
    c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
  const gun = createGun3D(kind);
  fp.gunMeshSlot.add(gun);

  const muzzleX = { pistol: 0.40, shotgun: 0.80, rifle: 0.92, plasma: 0.78, flamer: 0.88, cryo: 0.76, railgun: 1.02, rocket: 0.78 }[kind] || 0.55;
  fp.fpFlash.position.set(muzzleX, 0.04, 0);

  // Adjust holo-sight height & support hand pose per weapon class
  const isPistol = kind === 'pistol';
  const isHeavy = kind === 'plasma' || kind === 'rocket' || kind === 'railgun';
  fp.holoGrp.position.set(isPistol ? 0.10 : 0.16, isHeavy ? 0.155 : isPistol ? 0.088 : 0.105, 0);
  fp.holoGrp.visible = kind !== 'rocket';
  if (isPistol) {
    fp.armL.position.set(-0.045, -0.145, 0.08);
    fp.armL.rotation.set(0.12, -0.22, 0.25);
  } else {
    fp.armL.position.set(-0.105, -0.115, -0.14);
    fp.armL.rotation.set(0.24, -0.46, 0.35);
  }
}

// ================= First-Person Evolving 3D Vehicle Cockpit =================
export function createCockpit3D(color) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.26, metalness: 0.34, side: THREE.DoubleSide });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.72, metalness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.9, roughness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xc97b00, emissiveIntensity: 0.4, metalness: 0.9, roughness: 0.15 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.35 });

  // Forward painted hood visible right over the dashboard (+X is forward!)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 1.04), bodyMat);
  hood.position.set(1.06, 0.92, 0);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.96), bodyMat);
  nose.position.set(1.66, 0.86, 0); nose.rotation.z = -0.35;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.02, 0.18), chromeMat);
  stripe.position.set(1.06, 1.05, 0);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.52, 10), chromeMat);
  stack.position.set(0.92, 1.24, -0.56);
  const stackTip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.1, 10), darkMat);
  stackTip.position.set(0.92, 1.52, -0.56);
  group.add(hood, nose, stripe, stack, stackTip);

  // Side cockpit sills so looking left/right feels inside a real rig
  for (const sz of [-0.62, 0.62]) {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.1), bodyMat);
    sill.position.set(0.28, 0.88, sz);
    group.add(sill);
  }

  // Sloped instrument dashboard facing the driver (-X) — positioned clearly in lower windshield view!
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.28, 1.16), darkMat);
  dash.position.set(0.42, 1.15, 0); dash.rotation.z = 0.26;
  group.add(dash);

  // Live Glowing Dashboard Gauges (mounted on the -X face of the dash!)
  const dashFace = new THREE.Group();
  dashFace.position.set(0.255, 1.22, 0);
  dashFace.rotation.z = 0.26;
  const panelBg = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.19, 0.94), new THREE.MeshBasicMaterial({ color: 0x090d14 }));
  dashFace.add(panelBg);

  const makeGauge = (zOff, w, colHex) => {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.036, w), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
    track.position.set(-0.005, 0, zOff);
    const fillMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colHex).multiplyScalar(1.6), toneMapped: false });
    const fill = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, w), fillMat);
    fill.position.set(-0.008, 0, zOff);
    return { track, fill, fillMat, w };
  };
  const spdGauge = makeGauge(-0.28, 0.26, 0x38bdf8);
  spdGauge.track.position.y = 0.04; spdGauge.fill.position.y = 0.04;
  const bagGauge = makeGauge(0.28, 0.26, 0x4ade80);
  bagGauge.track.position.y = 0.04; bagGauge.fill.position.y = 0.04;
  const hpGauge = makeGauge(-0.28, 0.26, 0x22d3ee);
  hpGauge.track.position.y = -0.035; hpGauge.fill.position.y = -0.035;
  const feverGauge = makeGauge(0.28, 0.26, 0xffb703);
  feverGauge.track.position.y = -0.035; feverGauge.fill.position.y = -0.035;
  dashFace.add(spdGauge.track, spdGauge.fill, bagGauge.track, bagGauge.fill, hpGauge.track, hpGauge.fill, feverGauge.track, feverGauge.fill);
  group.add(dashFace);

  // Turning 3D Steering Wheel (elevated cleanly above HUD hotbar!)
  const wheelColumn = new THREE.Group();
  wheelColumn.position.set(0.18, 1.23, 0);
  wheelColumn.rotation.z = 0.72;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.34, 8), darkMat);
  shaft.position.y = -0.14;
  const wheelSpin = new THREE.Group();
  wheelSpin.position.y = 0.03;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 10, 24), darkMat);
  rim.rotation.x = Math.PI / 2;
  const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.06), redMat); topMark.position.set(0.21, 0, 0);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.045, 12), chromeMat);
  const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.38), darkMat);
  const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.024, 0.04), darkMat); spoke2.position.x = -0.1;
  wheelSpin.add(rim, topMark, hub, spoke1, spoke2);
  wheelColumn.add(shaft, wheelSpin);
  group.add(wheelColumn);

  // Tier 1+: Roll-Cage A-Pillars + V8 Supercharger Blower poking out of the hood!
  const t1Grp = new THREE.Group();
  for (const pz of [-0.56, 0.56]) {
    const pA = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 1.05, 8), darkMat);
    pA.position.set(0.32, 1.48, pz); pA.rotation.z = 0.32;
    t1Grp.add(pA);
  }
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 1.16, 8), darkMat);
  topBar.rotation.x = Math.PI / 2; topBar.position.set(0.15, 1.96, 0);
  const blower = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.34), chromeMat); blower.position.set(1.06, 1.12, 0);
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.28), redMat); scoop.position.set(1.26, 1.17, 0);
  t1Grp.add(topBar, blower, scoop);
  t1Grp.visible = false;
  group.add(t1Grp);

  // Tier 2+: Spiked V-Plow tips peeking out front + glowing cyan windshield brow!
  const t2Grp = new THREE.Group();
  const visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.5), toneMapped: false }));
  visorBar.position.set(0.18, 1.91, 0);
  t2Grp.add(visorBar);
  for (let i = -2; i <= 2; i++) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 6), chromeMat);
    sp.rotation.z = -Math.PI / 2; sp.position.set(1.88 - Math.abs(i) * 0.06, 0.86, i * 0.28);
    t2Grp.add(sp);
  }
  t2Grp.visible = false;
  group.add(t2Grp);

  // Tier 3: Golden Apex Trim + Plasma Hood Rails!
  const t3Grp = new THREE.Group();
  for (const rz of [-0.46, 0.46]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.045, 0.055), goldMat); rail.position.set(1.08, 1.07, rz);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.025, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.7), toneMapped: false }));
    glow.position.set(1.08, 1.095, rz);
    t3Grp.add(rail, glow);
  }
  t3Grp.visible = false;
  group.add(t3Grp);

  // Right-Fender Mounted Aiming Cannon (tracks crosshair pitch/yaw & flashes!)
  const gunMount = new THREE.Group();
  gunMount.position.set(0.95, 1.10, 0.56);
  const gunPivot = new THREE.Group();
  const gunSlot = new THREE.Group();
  gunPivot.add(gunSlot);
  const cockFlashMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe066).multiplyScalar(2.0), transparent: true, opacity: 0.95, toneMapped: false });
  const cockFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), cockFlashMat);
  cockFlash.position.set(0.75, 0.04, 0); cockFlash.visible = false;
  gunPivot.add(cockFlash);
  gunMount.add(gunPivot);
  group.add(gunMount);

  const cp = { group, bodyMat, wheelSpin, spdGauge, bagGauge, hpGauge, feverGauge, t1Grp, t2Grp, t3Grp, gunPivot, gunSlot, cockFlash, cockFlashMat, gunKind: null, flashT: 0, recoil: 0 };
  setCockpitGun(cp, 'pistol');
  return cp;
}

export function setCockpitGun(cp, kind) {
  if (!cp || cp.gunKind === kind) return;
  cp.gunKind = kind;
  while (cp.gunSlot.children.length) {
    const c = cp.gunSlot.children[0]; cp.gunSlot.remove(c);
    c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
  const gun = createGun3D(kind);
  gun.scale.setScalar(1.15);
  cp.gunSlot.add(gun);
}
