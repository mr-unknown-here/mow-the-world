import * as THREE from 'three';

// ================= Volumetric Lighting Engine (God-Rays, Headlights, Lanterns & UFO Beams) =================
// Uses custom additive Fresnel + longitudinal fade GLSL shaders so every light beam has
// silky soft edges with zero hard cone silhouettes, animated dust shimmer, and clean HDR bloom.

export function makeVolumetricBeamMaterial({
  color = 0xfff3c4,
  opacity = 0.22,
  fresnel = 2.1,
  topFade = 0.18,
  botFade = 0.35,
  scanSpeed = 0.0,
  scanFreq = 0.0,
  scanAmp = 0.0
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uFresnel: { value: fresnel },
      uTopFade: { value: topFade },
      uBotFade: { value: botFade },
      uTime: { value: 0 },
      uScanSpeed: { value: scanSpeed },
      uScanFreq: { value: scanFreq },
      uScanAmp: { value: scanAmp }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity, uFresnel, uTopFade, uBotFade, uTime, uScanSpeed, uScanFreq, uScanAmp;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        // Silky edge falloff: bright along beam center, fades smoothly to 0 at grazing silhouette!
        float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float edge = pow(clamp(ndv, 0.0, 1.0), uFresnel);
        // Smooth longitudinal fade (vUv.y = 1 at top/emitter, 0 at far bottom/ground!)
        float fadeTop = smoothstep(1.0, 1.0 - max(0.001, uTopFade), vUv.y);
        float fadeBot = smoothstep(0.0, max(0.001, uBotFade), vUv.y);
        float beam = edge * fadeTop * fadeBot;
        if (uScanAmp > 0.001) {
          float bands = sin(vUv.y * uScanFreq - uTime * uScanSpeed) * 0.5 + 0.5;
          float shimmer = sin(vUv.x * 18.8495 + uTime * 0.7) * 0.14 + 0.86;
          beam *= (1.0 - uScanAmp + uScanAmp * bands) * shimmer;
        }
        float alpha = beam * uOpacity;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor * (1.0 + beam * 0.45), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false
  });
}

// ================= Diagonal Atmospheric Sun & Moon God-Rays =================
export function createSunGodRays(W, H) {
  const group = new THREE.Group();
  const mats = [];
  const shafts = [];
  const cx = W / 2, cz = H / 2;

  // 10 gently spaced crepuscular volumetric shafts streaming down across Homestead & inner fields
  const layout = [
    [-12, -10, 4.4, 1.15], [14, -9, 4.8, 1.0], [0, -2, 5.2, 1.25],
    [-22, 6, 5.4, 0.95], [22, 8, 5.0, 1.05], [-7, 15, 4.6, 1.1],
    [9, 17, 4.5, 0.95], [-26, -18, 6.0, 0.9], [28, -16, 5.8, 0.9], [0, -22, 5.5, 1.0]
  ];

  for (let i = 0; i < layout.length; i++) {
    const [ox, oz, rad, str] = layout[i];
    const h = 44;
    const geo = new THREE.CylinderGeometry(rad * 0.36, rad * 1.15, h, 20, 1, true);
    const mat = makeVolumetricBeamMaterial({
      color: 0xfff3c4,
      opacity: 0.075 * str,
      fresnel: 2.35,
      topFade: 0.25,
      botFade: 0.48,
      scanSpeed: 0.65,
      scanFreq: 8.0,
      scanAmp: 0.18
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx + ox, h * 0.44, cz + oz);
    mesh.frustumCulled = false;
    group.add(mesh);
    mats.push(mat);
    shafts.push({ mesh, ox, oz, str, ph: i * 1.17, baseY: h * 0.44 });
  }

  const targetDir = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion();

  function update(t, sunOff, mode, enabled = true) {
    group.visible = enabled;
    if (!enabled) return;
    targetDir.set(sunOff[0], Math.max(10, sunOff[1]), sunOff[2]).normalize();
    quat.setFromUnitVectors(upVec, targetDir);

    const colHex = mode === 'sunset' ? 0xffa852 : mode === 'night' ? 0x6ea8ff : 0xfff5cc;
    const baseOp = mode === 'sunset' ? 0.135 : mode === 'night' ? 0.085 : 0.072;

    for (let i = 0; i < shafts.length; i++) {
      const s = shafts[i], m = mats[i];
      s.mesh.quaternion.copy(quat);
      const drift = Math.sin(t * 0.22 + s.ph) * 2.2;
      s.mesh.position.set(cx + s.ox + drift, s.baseY, cz + s.oz + Math.cos(t * 0.18 + s.ph) * 1.6);
      m.uniforms.uTime.value = t + s.ph;
      m.uniforms.uColor.value.setHex(colHex);
      const pulse = 0.82 + 0.18 * Math.sin(t * 0.55 + s.ph);
      m.uniforms.uOpacity.value = baseOp * s.str * pulse;
    }
  }

  return { group, mats, update };
}

// ================= Twin Volumetric Vehicle Headlight Light-Shafts =================
export function createVolumetricHeadlightCones(len = 9.5, radius = 1.65, spreadZ = 0.35, yOff = 0.78, xStart = 1.18) {
  const grp = new THREE.Group();
  const mat = makeVolumetricBeamMaterial({
    color: 0xfff3c4,
    opacity: 0.22,
    fresnel: 2.05,
    topFade: 0.24,
    botFade: 0.58,
    scanSpeed: 1.2,
    scanFreq: 6.0,
    scanAmp: 0.08
  });
  const geo = new THREE.CylinderGeometry(0.11, radius, len, 20, 1, true);
  // Rotate so top emitter (+Y) sits at -X and wide cone (-Y) points along +X forward!
  geo.rotateZ(Math.PI / 2);
  geo.translate(len * 0.5, 0, 0);

  for (const lz of [-spreadZ, spreadZ]) {
    const cone = new THREE.Mesh(geo, mat);
    cone.position.set(xStart, yOff, lz);
    cone.rotation.z = -0.07; // gently angle downward toward the turf & road ahead
    grp.add(cone);
  }
  grp.userData.volMat = mat;
  return grp;
}

// ================= Soft Volumetric Street-Lantern Light Cones =================
export function createLanternVolumetricCone(height = 2.75, radius = 1.85) {
  const mat = makeVolumetricBeamMaterial({
    color: 0xffcf70,
    opacity: 0.0,
    fresnel: 2.0,
    topFade: 0.12,
    botFade: 0.45
  });
  const geo = new THREE.CylinderGeometry(0.16, radius, height, 18, 1, true);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = height * 0.5;
  return { mesh, mat };
}

// ================= Volumetric Fresnel UFO Abduction Tractor Beam =================
export function createUfoVolumetricBeam(radius = 2.2, height = 3.8, colorHex = 0x52ff7a) {
  const grp = new THREE.Group();
  const outerMat = makeVolumetricBeamMaterial({
    color: colorHex,
    opacity: 0.34,
    fresnel: 1.75,
    topFade: 0.12,
    botFade: 0.28,
    scanSpeed: 4.5,
    scanFreq: 22.0,
    scanAmp: 0.42
  });
  const innerMat = makeVolumetricBeamMaterial({
    color: 0xc8ffd8,
    opacity: 0.26,
    fresnel: 2.1,
    topFade: 0.10,
    botFade: 0.36,
    scanSpeed: -6.2,
    scanFreq: 16.0,
    scanAmp: 0.35
  });
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.36, radius, height, 24, 1, true), outerMat);
  outer.position.y = height * 0.5;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius * 0.55, height, 18, 1, true), innerMat);
  inner.position.y = height * 0.5;
  // Floating abduction energy rings that rise smoothly inside the beam!
  const rings = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex).multiplyScalar(1.85), transparent: true, opacity: 0.65, toneMapped: false });
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.65, 0.045, 6, 24), ringMat);
    r.rotation.x = Math.PI / 2;
    r.userData.phase = i / 3;
    r.userData.maxR = radius;
    r.userData.h = height;
    grp.add(r);
    rings.push(r);
  }
  grp.add(outer, inner);
  grp.userData = { outerMat, innerMat, rings };
  return grp;
}
