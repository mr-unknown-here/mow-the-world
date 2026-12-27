import * as THREE from 'three';

// ================= Procedural PBR Texture Foundry (Albedo + Normal + Roughness + AO) =================
// Generates true tangent-space normal maps via 3x3 Sobel filtering of procedural heightfields,
// paired with properly color-spaced albedo (SRGBColorSpace) and linear scalar maps (NoColorSpace).
// All textures carry userData.shared = true so scene disposal never destroys shared PBR maps.

function mkCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

function wrapTex(tex, rx = 1, ry = 1, srgb = false) {
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  tex.userData = { shared: true };
  return tex;
}

// Convert any grayscale height canvas into a true tangent-space RGB Normal Map (DataTexture)
export function heightToNormalMap(heightCanvas, strength = 2.6, rx = 1, ry = 1) {
  const w = heightCanvas.width, h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);
  const sample = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1), t = sample(x, y - 1), tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y),                             r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1), b = sample(x, y + 1), br = sample(x + 1, y + 1);
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -dx * strength, ny = dy * strength, nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv; ny *= inv; nz *= inv;
      const o = (y * w + x) * 4;
      out[o]     = Math.round((nx * 0.5 + 0.5) * 255);
      out[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[o + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.flipY = true;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return wrapTex(tex, rx, ry, false);
}

// Convert grayscale height canvas into a subtle scalar Roughness map (crevices matte, raised areas smoother)
function heightToRoughnessMap(heightCanvas, minR = 0.38, maxR = 0.92, rx = 1, ry = 1) {
  const w = heightCanvas.width, h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const hv = src[i * 4] / 255;
    const r = Math.round((maxR - hv * (maxR - minR)) * 255);
    const o = i * 4;
    out[o] = r; out[o + 1] = r; out[o + 2] = r; out[o + 3] = 255;
  }
  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.flipY = true;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return wrapTex(tex, rx, ry, false);
}

// Deterministic pseudo-random helper for crisp repeatable procedural maps
const prng = i => { let x = ((i + 1) * 2654435761) >>> 0; x ^= x >>> 15; return (x & 1023) / 1023; };

function buildCobbleMaps() {
  const hCan = mkCanvas(256, 256, (c, s) => {
    c.fillStyle = '#1c1c1c'; c.fillRect(0, 0, s, s); // deep mortar joints
    for (let r = 0; r < 8; r++) {
      const off = (r % 2) * 16;
      for (let col = -1; col < 9; col++) {
        const x = col * 32 + off + 3, y = r * 32 + 3, w = 26, h = 26;
        const g = c.createRadialGradient(x + w * 0.45, y + h * 0.42, 2, x + w * 0.5, y + h * 0.5, 18);
        const peak = 205 + Math.floor(prng(r * 31 + col * 17) * 45);
        g.addColorStop(0, `rgb(${peak},${peak},${peak})`);
        g.addColorStop(0.72, `rgb(${peak - 45},${peak - 45},${peak - 45})`);
        g.addColorStop(1, '#343434');
        c.fillStyle = g;
        c.beginPath(); c.roundRect(x, y, w, h, 7); c.fill();
      }
    }
  });
  return {
    normal: heightToNormalMap(hCan, 3.2, 6, 4.5),
    rough: heightToRoughnessMap(hCan, 0.52, 0.94, 6, 4.5)
  };
}

function buildBarnWoodMaps() {
  const hCan = mkCanvas(256, 256, (c, s) => {
    c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 32) {
      // Plank seam groove + subtle beveled plank edges
      c.fillStyle = '#181818'; c.fillRect(x, 0, 3, s);
      c.fillStyle = '#efefef'; c.fillRect(x + 3, 0, 2, s);
      for (let k = 0; k < 14; k++) {
        const gx = x + 5 + prng(x * 7 + k) * 23;
        c.fillStyle = k % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.18)';
        c.fillRect(gx, 0, 1.5, s);
      }
      // Subtle recessed nail heads
      for (const ny of [42, 128, 214]) {
        c.fillStyle = '#383838'; c.beginPath(); c.arc(x + 16, ny, 2.5, 0, 7); c.fill();
      }
    }
  });
  return {
    normal: heightToNormalMap(hCan, 2.8, 2, 1),
    rough: heightToRoughnessMap(hCan, 0.62, 0.92, 2, 1)
  };
}

function buildCorrugatedMaps(rx = 3, ry = 1) {
  const hCan = mkCanvas(128, 128, (c, s) => {
    for (let x = 0; x < s; x++) {
      const v = Math.round((Math.sin((x / s) * Math.PI * 16) * 0.45 + 0.52) * 255);
      c.fillStyle = `rgb(${v},${v},${v})`;
      c.fillRect(x, 0, 1, s);
    }
    // Horizontal riveted sheet seam
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 62, s, 3);
    for (let x = 8; x < s; x += 16) {
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, 58, 2, 0, 7); c.fill();
    }
  });
  return {
    normal: heightToNormalMap(hCan, 3.0, rx, ry),
    rough: heightToRoughnessMap(hCan, 0.24, 0.56, rx, ry)
  };
}

function buildShingleMaps() {
  const hCan = mkCanvas(256, 256, (c, s) => {
    c.fillStyle = '#404040'; c.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 24) {
      const off = ((y / 24) % 2) * 16;
      for (let x = -16; x < s + 16; x += 32) {
        const g = c.createLinearGradient(0, y, 0, y + 24);
        g.addColorStop(0, '#585858'); g.addColorStop(0.82, '#e2e2e2'); g.addColorStop(1, '#1a1a1a');
        c.fillStyle = g;
        c.fillRect(x + off + 1, y, 30, 23);
      }
    }
  });
  return {
    normal: heightToNormalMap(hCan, 3.1, 3, 2),
    rough: heightToRoughnessMap(hCan, 0.58, 0.90, 3, 2)
  };
}

function buildWoodTimberMaps() {
  const hCan = mkCanvas(256, 256, (c, s) => {
    c.fillStyle = '#a0a0a0'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 64; i++) {
      const y = (i / 64) * s;
      c.strokeStyle = i % 2 ? 'rgba(255,255,255,0.28)' : 'rgba(20,20,20,0.34)';
      c.lineWidth = 2 + (i % 3);
      c.beginPath(); c.moveTo(0, y);
      c.bezierCurveTo(s * 0.35, y + Math.sin(i) * 8, s * 0.65, y - Math.cos(i) * 8, s, y);
      c.stroke();
    }
    c.fillStyle = '#202020'; c.fillRect(0, 126, s, 3);
  });
  return {
    normal: heightToNormalMap(hCan, 2.5, 2, 2),
    rough: heightToRoughnessMap(hCan, 0.66, 0.92, 2, 2)
  };
}

function buildTireTreadMaps() {
  const hCan = mkCanvas(128, 128, (c, s) => {
    c.fillStyle = '#181818'; c.fillRect(0, 0, s, s);
    c.fillStyle = '#ececec';
    for (let y = 0; y < s; y += 16) {
      // Aggressive chevron tractor/off-road lugs!
      c.beginPath();
      c.moveTo(4, y + 2); c.lineTo(s * 0.46, y + 7); c.lineTo(s * 0.46, y + 14); c.lineTo(4, y + 9);
      c.closePath(); c.fill();
      c.beginPath();
      c.moveTo(s - 4, y + 9); c.lineTo(s * 0.54, y + 14); c.lineTo(s * 0.54, y + 7); c.lineTo(s - 4, y + 2);
      c.closePath(); c.fill();
    }
  });
  return {
    normal: heightToNormalMap(hCan, 4.0, 2, 4),
    rough: heightToRoughnessMap(hCan, 0.72, 0.96, 2, 4)
  };
}

function buildLeatherMaps() {
  const hCan = mkCanvas(128, 128, (c, s) => {
    c.fillStyle = '#707070'; c.fillRect(0, 0, s, s);
    // Pebbled cockpit leather grain + subtle stitched seam
    for (let i = 0; i < 650; i++) {
      const x = prng(i * 3) * s, y = prng(i * 3 + 1) * s, r = 1.6 + prng(i * 3 + 2) * 2.4;
      c.fillStyle = i % 2 ? '#b8b8b8' : '#424242';
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
    c.strokeStyle = '#202020'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, s / 2); c.lineTo(s, s / 2); c.stroke();
    c.strokeStyle = '#f0f0f0'; c.setLineDash([5, 5]); c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, s / 2 - 4); c.lineTo(s, s / 2 - 4); c.stroke();
    c.beginPath(); c.moveTo(0, s / 2 + 4); c.lineTo(s, s / 2 + 4); c.stroke();
  });
  return {
    normal: heightToNormalMap(hCan, 2.2, 3, 3),
    rough: heightToRoughnessMap(hCan, 0.45, 0.78, 3, 3)
  };
}

function buildCarbonSteelMaps() {
  const hCan = mkCanvas(256, 256, (c, s) => {
    c.fillStyle = '#909090'; c.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      c.fillStyle = y % 4 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      c.fillRect(0, y, s, 1);
    }
    c.strokeStyle = '#252525'; c.lineWidth = 3; c.strokeRect(8, 8, s - 16, s - 16);
    c.strokeStyle = '#d8d8d8'; c.lineWidth = 1.5; c.strokeRect(11, 11, s - 22, s - 22);
    for (const [rx, ry] of [[22, 22], [s - 22, 22], [22, s - 22], [s - 22, s - 22], [s / 2, 22], [s / 2, s - 22]]) {
      c.fillStyle = '#e8e8e8'; c.beginPath(); c.arc(rx, ry, 4.5, 0, 7); c.fill();
    }
  });
  return {
    normal: heightToNormalMap(hCan, 2.6, 1, 1),
    rough: heightToRoughnessMap(hCan, 0.22, 0.54, 1, 1)
  };
}

function buildTerrainReliefMaps() {
  const hCan = mkCanvas(256, 256, (c, s) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 950; i++) {
      const x = prng(i * 5) * s, y = prng(i * 5 + 1) * s, r = 2 + prng(i * 5 + 2) * 8;
      const g = c.createRadialGradient(x, y, 0.5, x, y, r);
      const bright = i % 2 === 0;
      g.addColorStop(0, bright ? 'rgba(230,230,230,0.35)' : 'rgba(30,30,30,0.35)');
      g.addColorStop(1, 'rgba(128,128,128,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
  });
  return {
    normal: heightToNormalMap(hCan, 2.0, 26, 20),
    rough: heightToRoughnessMap(hCan, 0.78, 0.98, 26, 20)
  };
}

// Illuminated Analog Cockpit Dial Face Texture (Speed / RPM / Bag Hopper!)
export function makeDialFaceTex(title, unit, accentHex, ticks = 8, redZoneFrom = 6) {
  const c = mkCanvas(256, 256, (ctx, s) => {
    const cx = s / 2, cy = s / 2;
    const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 122);
    bg.addColorStop(0, '#131d2e'); bg.addColorStop(0.85, '#070b12'); bg.addColorStop(1, '#020408');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx, cy, 122, 0, Math.PI * 2); ctx.fill();

    // Glowing accent outer ring + tick marks spanning 225 deg -> -45 deg
    const a0 = Math.PI * 0.78, a1 = Math.PI * 2.22;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, 102, a0, a1); ctx.stroke();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, 102, a0 + (redZoneFrom / ticks) * (a1 - a0), a1); ctx.stroke();

    for (let i = 0; i <= ticks; i++) {
      const a = a0 + (i / ticks) * (a1 - a0);
      const isRed = i >= redZoneFrom;
      ctx.strokeStyle = isRed ? '#ff6b6b' : accentHex;
      ctx.lineWidth = i % 2 === 0 ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
      ctx.lineTo(cx + Math.cos(a) * 106, cy + Math.sin(a) * 106);
      ctx.stroke();
    }
    ctx.fillStyle = accentHex; ctx.font = 'bold 26px Segoe UI'; ctx.textAlign = 'center';
    ctx.fillText(title, cx, cy + 54);
    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 18px Segoe UI';
    ctx.fillText(unit, cx, cy + 80);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData = { shared: true };
  return t;
}

export const PBR = {
  cobble: buildCobbleMaps(),
  barnWood: buildBarnWoodMaps(),
  corrugated: buildCorrugatedMaps(3, 1),
  siloMetal: buildCorrugatedMaps(4, 1),
  shingle: buildShingleMaps(),
  wood: buildWoodTimberMaps(),
  tire: buildTireTreadMaps(),
  leather: buildLeatherMaps(),
  steel: buildCarbonSteelMaps(),
  terrain: buildTerrainReliefMaps(),
  dialSpd: makeDialFaceTex('MPH', 'NITRO', '#38bdf8', 8, 6),
  dialRpm: makeDialFaceTex('RPM', 'FEVER', '#f59e0b', 8, 6),
  dialBag: makeDialFaceTex('BAG', 'CLIPS', '#4ade80', 8, 7)
};
