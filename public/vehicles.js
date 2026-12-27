import * as THREE from 'three';
import { PBR } from './pbr.js';
import { createHeroWeapon3D } from './weapons.js';
import { createVolumetricHeadlightCones } from './volumetrics.js';

// ================= Wave 2 Hero 3D Driver Cockpit & 4-Tier Evolving Vehicles =================
// Clearcoat metallic car paint, tangent-space normal-mapped tires/leather/steel,
// glass-covered analog cockpit dials with rotating needles, coil-over suspension,
// spinning V8 supercharger pulley & Nitro throttle flaps.

function buildAnalogGauge(dialTex, needleHex, radius = 0.088) {
  const g = new THREE.Group();
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 });
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.011, 8, 22), bezelMat);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.02, radius * 0.95, 0.04, 20), new THREE.MeshStandardMaterial({ color: 0x11151d, metalness: 0.6, roughness: 0.35 }));
  cup.rotation.x = Math.PI / 2; cup.position.z = -0.018;
  const face = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.94, 22), new THREE.MeshBasicMaterial({ map: dialTex }));
  face.position.z = 0.002;

  const needlePivot = new THREE.Group();
  needlePivot.position.z = 0.009;
  const needleMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(needleHex).multiplyScalar(1.85), toneMapped: false });
  const needleBar = new THREE.Mesh(new THREE.BoxGeometry(0.009, radius * 0.78, 0.004), needleMat);
  needleBar.position.y = radius * 0.32;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), bezelMat);
  cap.rotation.x = Math.PI / 2;
  needlePivot.add(needleBar, cap);

  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.95, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.18, roughness: 0.05, clearcoat: 1.0, depthWrite: false })
  );
  glass.position.z = 0.016;

  g.add(bezel, cup, face, needlePivot, glass);
  return { group: g, needlePivot, needleMat };
}

// ================= Wave 2 Hero First-Person Driver Cockpit =================
export function createHeroCockpit3D(color) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.22, metalness: 0.32, clearcoat: 0.92, clearcoatRoughness: 0.14,
    normalMap: PBR.steel.normal, normalScale: new THREE.Vector2(0.25, 0.25), side: THREE.DoubleSide
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f27, normalMap: PBR.leather.normal, normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: PBR.leather.rough, roughness: 0.82, metalness: 0.06
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2b323e, normalMap: PBR.steel.normal, normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: PBR.steel.rough, metalness: 0.72, roughness: 0.38
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.95, roughness: 0.12 });
  const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xffd60a, emissive: 0xc97b00, emissiveIntensity: 0.32, metalness: 0.92, roughness: 0.14, clearcoat: 0.85 });
  const redMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.26, clearcoat: 0.8 });

  // Sculpted Contoured Painted Hood (+X forward) with beveled profile, cooling louvers & chrome latches!
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(0.45, 0.90); hoodShape.lineTo(1.62, 0.88); hoodShape.lineTo(1.74, 1.02);
  hoodShape.lineTo(1.56, 1.14); hoodShape.lineTo(0.48, 1.17); hoodShape.closePath();
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, { depth: 1.04, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 });
  hoodGeo.translate(0, 0, -0.52);
  const hood = new THREE.Mesh(hoodGeo, bodyMat);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.016, 0.18), chromeMat); stripe.position.set(1.06, 1.195, 0);
  group.add(hood, stripe);

  // Hood cooling louvers + chrome bonnet latches + radiator crest
  for (const lz of [-0.30, 0.30]) {
    for (let i = 0; i < 4; i++) {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.22), steelMat);
      sl.position.set(0.84 + i * 0.14, 1.19, lz); sl.rotation.z = -0.18; group.add(sl);
    }
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.045), chromeMat); latch.position.set(1.54, 1.165, lz * 1.45); group.add(latch);
  }
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), goldMat); crest.scale.set(0.6, 1.4, 0.6); crest.position.set(1.64, 1.18, 0); group.add(crest);

  // Chrome Exhaust Stack with perforated heatshield on left fender
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.56, 14), chromeMat); stack.position.set(0.92, 1.28, -0.58);
  const stackGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.30, 12, 1, true), steelMat); stackGuard.position.set(0.92, 1.22, -0.58);
  const stackTip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.046, 0.12, 14), steelMat); stackTip.position.set(0.92, 1.58, -0.58);
  group.add(stack, stackGuard, stackTip);

  // Side cockpit sills + Sculpted Left/Right Rear-View Mirrors!
  const mirrorGlass = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, metalness: 0.96, roughness: 0.06, clearcoat: 1.0 });
  for (const sz of [-0.64, 0.64]) {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 0.12), bodyMat); sill.position.set(0.28, 0.90, sz);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.24, 8), steelMat);
    arm.position.set(0.46, 1.18, sz * 1.04); arm.rotation.x = sz > 0 ? 0.65 : -0.65;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.13, 0.19), bodyMat);
    housing.position.set(0.47, 1.28, sz * 1.18); housing.rotation.y = sz > 0 ? -0.22 : 0.22;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.105), mirrorGlass);
    glass.position.set(0.434, 1.28, sz * 1.18); glass.rotation.y = -Math.PI / 2 + (sz > 0 ? -0.22 : 0.22);
    group.add(sill, arm, housing, glass);
  }

  // Sculpted Leather Dashboard Cowl with Visor Lip (faces -X toward driver, pitched up!)
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 1.24), leatherMat);
  dashBody.position.set(0.48, 1.12, 0); dashBody.rotation.z = -0.24;
  const cowlLip = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.036, 1.14), leatherMat);
  cowlLip.position.set(0.34, 1.30, 0); cowlLip.rotation.z = -0.10;
  group.add(dashBody, cowlLip);

  // Instrument Cluster Panel mounted cleanly on the -X face of the dashboard
  const dashFace = new THREE.Group();
  dashFace.position.set(0.30, 1.20, 0);
  dashFace.rotation.order = 'YXZ'; // yaw first so local +Z faces driver (-X), then pitch upward!
  dashFace.rotation.set(-0.24, -Math.PI / 2, 0);
  const backing = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.22, 0.02), new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.4, metalness: 0.5 }));
  dashFace.add(backing);

  // 3 Glass-Covered Analog Dial Gauges with Rotating Glowing Needles!
  const spdDial = buildAnalogGauge(PBR.dialSpd, 0x38bdf8, 0.076); spdDial.group.position.set(-0.26, 0.015, 0.012);
  const rpmDial = buildAnalogGauge(PBR.dialRpm, 0xf59e0b, 0.088); rpmDial.group.position.set(0.0, 0.02, 0.012);
  const bagDial = buildAnalogGauge(PBR.dialBag, 0x4ade80, 0.076); bagDial.group.position.set(0.26, 0.015, 0.012);
  dashFace.add(spdDial.group, rpmDial.group, bagDial.group);

  // Compact LED Shield & Fever Bars + Engine Start Button + Toggle Switches
  const makeLedBar = (x, y, w, hex) => {
    const bg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.022, 0.016), new THREE.MeshBasicMaterial({ color: 0x1e293b })); bg.position.set(x, y, 0.012);
    const fillMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(1.75), toneMapped: false });
    const fill = new THREE.Mesh(new THREE.BoxGeometry(w, 0.016, 0.02), fillMat); fill.position.set(x, y, 0.014);
    dashFace.add(bg, fill);
    return { fill, fillMat };
  };
  const hpGauge = makeLedBar(-0.42, 0.045, 0.14, 0x22d3ee);
  const feverGauge = makeLedBar(0.42, 0.045, 0.14, 0xffb703);
  const startBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xef4444).multiplyScalar(1.6), toneMapped: false }));
  startBtn.rotation.x = Math.PI / 2; startBtn.position.set(0.42, -0.04, 0.014);
  dashFace.add(startBtn);
  for (let i = 0; i < 3; i++) {
    const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.032, 6), chromeMat);
    sw.rotation.x = Math.PI / 3; sw.position.set(-0.46 + i * 0.04, -0.04, 0.018); dashFace.add(sw);
  }
  group.add(dashFace);

  // Stitched Pebbled-Leather 3-Spoke Sports Steering Wheel + Turn-Signal Stalks!
  const wheelColumn = new THREE.Group();
  wheelColumn.position.set(0.09, 1.17, 0);
  wheelColumn.rotation.z = 0.72;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.36, 12), steelMat); shaft.position.y = -0.15;
  for (const sz of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.16, 8), steelMat);
    stalk.rotation.x = Math.PI / 2; stalk.position.set(0, -0.04, sz * 0.10); wheelColumn.add(stalk);
  }
  const wheelSpin = new THREE.Group(); wheelSpin.position.y = 0.03;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.027, 12, 32), leatherMat); rim.rotation.x = Math.PI / 2;
  // Sculpted ergonomic 9-and-3 thumb bolsters + red racing 12-o'clock stripe
  for (const tz of [-0.20, 0.20]) {
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.031, 0.052, 6, 10), leatherMat);
    grip.position.set(0.02, 0, tz); wheelSpin.add(grip);
  }
  const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.056, 0.035), redMat); topMark.position.set(0.205, 0, 0);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.068, 0.044, 16), leatherMat);
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.008, 6, 18), chromeMat); hubRing.rotation.x = Math.PI / 2; hubRing.position.y = 0.021;
  const crestBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 12), goldMat); crestBadge.position.y = 0.023;
  const spL = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.022, 0.37), chromeMat);
  const spB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.044), chromeMat); spB.position.x = -0.095;
  wheelSpin.add(rim, topMark, hub, hubRing, crestBadge, spL, spB);
  wheelColumn.add(shaft, wheelSpin);
  group.add(wheelColumn);

  // Right-Side Console Gear Shifter (tilts forward in Drive, back in Reverse!)
  const shifterPivot = new THREE.Group(); shifterPivot.position.set(0.18, 0.88, 0.36);
  const boot = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.11, 10), leatherMat); boot.position.y = 0.05;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.24, 8), chromeMat); rod.position.y = 0.18;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), redMat); knob.position.y = 0.31;
  shifterPivot.add(boot, rod, knob);
  group.add(shifterPivot);

  // ---- TIER 1+: Tubular Roll-Cage + Animated Chrome V8 Supercharger Blower! ----
  const t1Grp = new THREE.Group();
  for (const pz of [-0.57, 0.57]) {
    const pA = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 1.08, 10), steelMat);
    pA.position.set(0.32, 1.48, pz); pA.rotation.z = 0.32;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.013, 6, 12, Math.PI), leatherMat);
    handle.position.set(0.24, 1.54, pz * 0.92); handle.rotation.z = Math.PI / 2 + 0.32;
    t1Grp.add(pA, handle);
  }
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.18, 10), steelMat);
  topBar.rotation.x = Math.PI / 2; topBar.position.set(0.15, 1.96, 0);
  // Detailed Chrome V8 Blower Housing + Ribbed Fins + Spinning Pulley + Nitro Throttle Butterflies!
  const blowerBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.36), chromeMat); blowerBody.position.set(1.06, 1.26, 0);
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.022, 0.39), steelMat); fin.position.set(1.06, 1.20 + i * 0.038, 0); t1Grp.add(fin);
  }
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.30), redMat); scoop.position.set(1.18, 1.40, 0);
  const blowerPulley = new THREE.Group(); blowerPulley.position.set(1.30, 1.25, 0);
  const pWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 14), goldMat); pWheel.rotation.z = Math.PI / 2;
  const pBar = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.13, 0.024), steelMat);
  blowerPulley.add(pWheel, pBar);
  const blowerFlaps = new THREE.Group(); blowerFlaps.position.set(1.32, 1.40, 0);
  for (const fz of [-0.075, 0, 0.075]) {
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 10), goldMat); fl.rotation.z = Math.PI / 2; fl.position.z = fz; blowerFlaps.add(fl);
  }
  t1Grp.add(topBar, blowerBody, scoop, blowerPulley, blowerFlaps);
  t1Grp.visible = false;
  group.add(t1Grp);

  // ---- TIER 2+: Armored Spiked Cyber V-Plow & Glowing HUD Visor Bar! ----
  const t2Grp = new THREE.Group();
  const visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 1.14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.65), toneMapped: false }));
  visorBar.position.set(0.18, 1.91, 0); t2Grp.add(visorBar);
  for (let i = -2; i <= 2; i++) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.42, 8), chromeMat);
    sp.rotation.z = -Math.PI / 2; sp.position.set(1.94 - Math.abs(i) * 0.07, 0.90, i * 0.28);
    t2Grp.add(sp);
  }
  t2Grp.visible = false;
  group.add(t2Grp);

  // ---- TIER 3: Golden Apex Trim + Glowing Plasma Intake Conduits! ----
  const t3Grp = new THREE.Group();
  const plasmaGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.85), toneMapped: false });
  for (const rz of [-0.46, 0.46]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.048, 0.06), goldMat); rail.position.set(1.08, 1.21, rz);
    const conduit = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.55, 1.22, rz), new THREE.Vector3(1.05, 1.26, rz * 1.06), new THREE.Vector3(1.58, 1.20, rz)
    ]), 16, 0.018, 8, false), plasmaGlow);
    t3Grp.add(rail, conduit);
  }
  t3Grp.visible = false;
  group.add(t3Grp);

  // Articulated Right-Fender Turret Mount (cleanly raised above clearcoat hood — zero clipping!)
  const gunMount = new THREE.Group(); gunMount.position.set(0.96, 1.25, 0.62);
  const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 0.20, 12), steelMat); cradle.position.y = -0.11;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.015, 6, 14), chromeMat); collar.rotation.x = Math.PI / 2; collar.position.y = -0.02;
  gunMount.add(cradle, collar);
  const gunPivot = new THREE.Group();
  const gunSlot = new THREE.Group();
  gunPivot.add(gunSlot);
  const cockFlashMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe066).multiplyScalar(2.0), transparent: true, opacity: 0.95, toneMapped: false });
  const cockFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), cockFlashMat);
  cockFlash.position.set(0.75, 0.05, 0); cockFlash.visible = false;
  gunPivot.add(cockFlash);
  gunMount.add(gunPivot);
  group.add(gunMount);

  // Soft Volumetric Headlight Beams starting cleanly ahead of front bumper (zero hood glare!)
  const cockpitBeams = createVolumetricHeadlightCones(11.5, 1.85, 0.48, 0.88, 1.82);
  cockpitBeams.visible = false;
  group.add(cockpitBeams);

  const cp = {
    group, bodyMat, wheelSpin, spdDial, rpmDial, bagDial, hpGauge, feverGauge,
    shifterPivot, blowerPulley, blowerFlaps, t1Grp, t2Grp, t3Grp, cockpitBeams,
    gunMount, gunPivot, gunSlot, cockFlash, cockFlashMat, gunKind: null, flashT: 0, recoil: 0
  };
  setHeroCockpitGun(cp, 'pistol');
  return cp;
}

export function setHeroCockpitGun(cp, kind) {
  if (!cp || cp.gunKind === kind) return;
  cp.gunKind = kind;
  while (cp.gunSlot.children.length) {
    const c = cp.gunSlot.children[0]; cp.gunSlot.remove(c);
    c.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) { if (m.map && !m.map.userData?.shared) m.map.dispose(); m.dispose(); }
      }
    });
  }
  if (!kind || kind === 'none') {
    cp.gunMount.visible = false;
    cp.cockFlash.visible = false;
    return;
  }
  cp.gunMount.visible = true;
  const built = createHeroWeapon3D(kind);
  built.group.scale.setScalar(1.12);
  cp.gunSlot.add(built.group);
  cp.cockFlash.position.set(built.anim.muzzleX * 1.12, built.anim.muzzleY * 1.12, 0);
}

// ================= Wave 2 Hero 4-Tier Evolving 3D Vehicle =================
export function createHeroVehicle3D(color, name, isMine, deps) {
  const { makeContactShadow, makeLabelSprite, createCharacter3D, TEX } = deps;
  const group = new THREE.Group();
  group.add(makeContactShadow(3.15, 2.35, 0.68));
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Glossy Clearcoat Metallic Car Paint + PBR Normal-Mapped Steel, Leather & Off-Road Tire Treads!
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.22, metalness: 0.34, clearcoat: 0.92, clearcoatRoughness: 0.14,
    normalMap: PBR.steel.normal, normalScale: new THREE.Vector2(0.22, 0.22), side: THREE.DoubleSide
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e242d, normalMap: PBR.steel.normal, normalScale: new THREE.Vector2(0.5, 0.5),
    roughnessMap: PBR.steel.rough, roughness: 0.45, metalness: 0.65
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x1c2026, normalMap: PBR.leather.normal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.78
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xeef5fc, metalness: 0.94, roughness: 0.12 });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1f2329, map: TEX.tire, normalMap: PBR.tire.normal, normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: PBR.tire.rough, roughness: 0.92
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x374151, normalMap: PBR.steel.normal, normalScale: new THREE.Vector2(0.6, 0.6), metalness: 0.62, roughness: 0.38
  });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff6c4, emissive: 0xffe066, emissiveIntensity: 1.75 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2218, emissiveIntensity: 1.55 });
  const redCalMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.4 });

  // Ground cutting-radius halo ring
  const ringMat = new THREE.MeshBasicMaterial({ color: isMine ? 0xffffff : color, transparent: true, opacity: isMine ? 0.55 : 0.25, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 36), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; group.add(ring);

  // Heavy Bolted Rotary Mower Deck + Safety Discharge Chute + Spinning Cross-Blades
  const deck = new THREE.Group(); deck.position.y = 0.18;
  const deckShell = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.17, 28), deckMat); deckShell.castShadow = true;
  const deckRim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.048, 8, 28), darkMat); deckRim.rotation.x = Math.PI / 2; deckRim.position.y = -0.04;
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.42), new THREE.MeshStandardMaterial({ map: TEX.hazard, roughness: 0.45 }));
  chute.position.set(0.05, -0.02, 0.98); chute.rotation.x = 0.28;
  deck.add(deckShell, deckRim, chute);
  group.add(deck);

  const bladeGroup = new THREE.Group(); bladeGroup.position.y = 0.13;
  bladeGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.038, 0.16), chromeMat), new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.038, 1.86), chromeMat));
  group.add(bladeGroup);

  // Contoured Beveled Main Chassis & Tapered Hood
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.94, 0.34); hoodShape.lineTo(1.08, 0.34); hoodShape.lineTo(1.16, 0.68);
  hoodShape.lineTo(0.98, 1.06); hoodShape.lineTo(0.16, 1.10); hoodShape.lineTo(0.04, 0.74);
  hoodShape.lineTo(-0.94, 0.74); hoodShape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(hoodShape, { depth: 0.96, bevelEnabled: true, bevelThickness: 0.065, bevelSize: 0.055, bevelSegments: 3 });
  bodyGeo.translate(0, 0, -0.48);
  const chassis = new THREE.Mesh(bodyGeo, bodyMat); chassis.castShadow = true; chassis.receiveShadow = true;
  bodyRoot.add(chassis);

  // Curved rear wheel fenders arching cleanly over rear off-road tires
  const fenderGeo = new THREE.CylinderGeometry(0.51, 0.51, 0.34, 18, 1, true, Math.PI / 2, Math.PI);
  for (const fz of [-0.68, 0.68]) {
    const f = new THREE.Mesh(fenderGeo, bodyMat);
    f.rotation.x = Math.PI / 2; f.position.set(-0.54, 0.40, fz); f.castShadow = true; bodyRoot.add(f);
  }

  // Exposed Coil-Over Suspension Struts & Red Springs at all 4 corners!
  for (const [sx, sz] of [[-0.54, -0.52], [-0.54, 0.52], [0.66, -0.48], [0.66, 0.48]]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 8), chromeMat);
    strut.position.set(sx, 0.46, sz); strut.rotation.x = sz > 0 ? 0.25 : -0.25;
    for (let k = 0; k < 4; k++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 6, 12), redCalMat);
      coil.rotation.x = Math.PI / 2; coil.position.set(sx, 0.36 + k * 0.065, sz); bodyRoot.add(coil);
    }
    bodyRoot.add(strut);
  }

  // Chrome Radiator Grille, Headlights, Taillights, Stitched Bucket Seat & Exhaust Stack
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 0.66), darkMat); grille.position.set(1.11, 0.76, 0);
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.60), chromeMat); slat.position.set(1.13, 0.76 + i * 0.075, 0); bodyRoot.add(slat);
  }
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 1.28), chromeMat); bumper.position.set(1.20, 0.44, 0);
  for (const lz of [-0.33, 0.33]) {
    const hCup = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.12, 14), chromeMat); hCup.rotation.z = Math.PI / 2; hCup.position.set(1.10, 0.87, lz);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.04, 14), lightMat); hl.rotation.z = Math.PI / 2; hl.position.set(1.16, 0.87, lz);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.19), tailMat); tl.position.set(-1.00, 0.66, lz * 1.35);
    bodyRoot.add(hCup, hl, tl);
  }
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.66, 12), chromeMat); stack.position.set(0.56, 1.34, 0.44);
  const stackTip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.12, 12), darkMat); stackTip.position.set(0.56, 1.68, 0.44);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.15, 0.58), leatherMat); seat.position.set(-0.34, 0.82, 0);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.58), leatherMat); back.position.set(-0.56, 1.06, 0);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.54, 10), darkMat); col.position.set(0.14, 1.06, 0); col.rotation.z = 0.48;
  const sWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 10, 20), leatherMat); sWheel.position.set(0.02, 1.30, 0); sWheel.rotation.set(0.48, Math.PI / 2, 0);
  bodyRoot.add(grille, bumper, stack, stackTip, seat, back, col, sWheel);

  // Detailed Woven Grass Hopper with Steel Hinge Frame
  const bagGroup = new THREE.Group(); bagGroup.position.set(-1.26, 0.78, 0);
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x5c7c48, normalMap: PBR.leather.normal, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.82 });
  const bagBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.98), bagMat); bagBox.castShadow = true;
  const bagLid = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.10, 1.02), darkMat); bagLid.position.y = 0.35;
  bagGroup.add(bagBox, bagLid); bodyRoot.add(bagGroup);

  // 4 High-Detail Off-Road Lugged Tires + Deep-Dish 5-Spoke Rims + Red Brake Calipers!
  const wheels = [], frontSteer = [], neonRims = [];
  const addWheel = (wx, wy, wz, rad, w, isFront) => {
    const steer = new THREE.Group(); steer.position.set(wx, wy, wz);
    const cal = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.45, rad * 0.36, w * 0.65), redCalMat);
    cal.position.set(-rad * 0.3, 0.05, wz > 0 ? -w * 0.25 : w * 0.25); steer.add(cal);
    const spin = new THREE.Group(); steer.add(spin);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, w, 22), tireMat); tire.rotation.x = Math.PI / 2; tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.58, rad * 0.58, w + 0.03, 16), chromeMat); rim.rotation.x = Math.PI / 2;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.24, rad * 0.24, w + 0.08, 12), darkMat); cap.rotation.x = Math.PI / 2;
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.96, 0.048, w + 0.05), darkMat);
      sp.rotation.z = (s / 5) * Math.PI; spin.add(sp);
    }
    const nRing = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.64, 0.032, 6, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.65), toneMapped: false }));
    nRing.position.z = wz > 0 ? w * 0.53 : -w * 0.53; nRing.visible = false;
    spin.add(tire, rim, cap, nRing); neonRims.push(nRing);
    group.add(steer); wheels.push({ g: spin, rad });
    if (isFront) frontSteer.push(steer);
  };
  addWheel(-0.54, 0.41, -0.69, 0.41, 0.30, false); addWheel(-0.54, 0.41, 0.69, 0.41, 0.30, false);
  addWheel(0.66, 0.32, -0.65, 0.32, 0.25, true); addWheel(0.66, 0.32, 0.65, 0.32, 0.25, true);

  // ---- TIER 1+: Baja Roll-Cage, V8 Blower, Bull-Bar & Floodlights ----
  const tier1Grp = new THREE.Group();
  const cageMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.28 });
  for (const pz of [-0.52, 0.52]) {
    const pB = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.06, 10), cageMat); pB.position.set(-0.58, 1.26, pz);
    const pA = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.10, 10), cageMat); pA.position.set(0.24, 1.30, pz); pA.rotation.z = 0.24;
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.86, 10), cageMat); topBar.rotation.z = Math.PI / 2; topBar.position.set(-0.24, 1.78, pz);
    const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.88, 12), chromeMat); sidePipe.rotation.z = Math.PI / 2; sidePipe.position.set(-0.08, 0.38, pz * 1.16);
    tier1Grp.add(pA, pB, topBar, sidePipe);
  }
  const rRoof = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.085, 1.14), cageMat); rRoof.position.set(-0.24, 1.80, 0); rRoof.castShadow = true;
  const blower = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.26, 0.40), chromeMat); blower.position.set(0.62, 1.18, 0);
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.34), new THREE.MeshPhysicalMaterial({ color: 0xd92626, roughness: 0.28, clearcoat: 0.8 })); scoop.position.set(0.84, 1.24, 0);
  for (const lz of [-0.34, 0, 0.34]) {
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.11, 12), lightMat); fl.rotation.z = Math.PI / 2; fl.position.set(0.24, 1.85, lz); tier1Grp.add(fl);
  }
  const bull = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.052, 8, 16, Math.PI), cageMat); bull.rotation.y = Math.PI / 2; bull.position.set(1.26, 0.62, 0);
  tier1Grp.add(rRoof, blower, scoop, bull); tier1Grp.visible = false; bodyRoot.add(tier1Grp);

  // ---- TIER 2+: Armored Spiked Cyber-Rig Plow, Windshield & Gunner Rail ----
  const tier2Grp = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, normalMap: PBR.steel.normal, metalness: 0.85, roughness: 0.26 });
  const hazMat = new THREE.MeshStandardMaterial({ map: TEX.hazard, roughness: 0.48 });
  const plowL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.58, 0.98), steelMat); plowL.position.set(1.38, 0.45, -0.42); plowL.rotation.y = 0.28; plowL.castShadow = true;
  const plowR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.58, 0.98), steelMat); plowR.position.set(1.38, 0.45, 0.42); plowR.rotation.y = -0.28; plowR.castShadow = true;
  const plowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 1.58), hazMat); plowStrip.position.set(1.32, 0.66, 0);
  for (let i = -2; i <= 2; i++) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.098, 0.46, 8), chromeMat); sp.rotation.z = -Math.PI / 2; sp.position.set(1.68 - Math.abs(i) * 0.08, 0.45, i * 0.34); tier2Grp.add(sp);
  }
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 1.02), new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, transparent: true, opacity: 0.54, roughness: 0.08, clearcoat: 1.0 }));
  visor.position.set(0.24, 1.48, 0); visor.rotation.z = 0.24;
  for (const sz of [-0.67, 0.67]) {
    const sk = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.30, 0.15), steelMat); sk.position.set(0.05, 0.40, sz); tier2Grp.add(sk);
  }
  const gRail = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.042, 8, 16, Math.PI), chromeMat);
  gRail.rotation.x = Math.PI / 2; gRail.rotation.z = Math.PI / 2; gRail.position.set(-0.98, 1.25, 0);
  tier2Grp.add(plowL, plowR, plowStrip, visor, gRail); tier2Grp.visible = false; bodyRoot.add(tier2Grp);

  // ---- TIER 3: Apex Gold & Plasma Hover-Harvester ----
  const tier3Grp = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xffd60a, emissive: 0xc97b00, emissiveIntensity: 0.35, metalness: 0.92, roughness: 0.14, clearcoat: 0.9 });
  const plasmaMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.75), toneMapped: false });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.068, 8, 32), plasmaMat); halo.rotation.x = Math.PI / 2; halo.position.y = 0.22;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.085, 2.14), goldMat); wing.position.set(-1.05, 1.86, 0); wing.rotation.z = -0.16; wing.castShadow = true;
  for (const wz of [-1.0, 1.0]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.28, 0.075), goldMat); tip.position.set(-1.05, 1.89, wz); tier3Grp.add(tip);
  }
  for (const wz of [-0.55, 0.55]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.085), goldMat); st.position.set(-0.92, 1.48, wz); tier3Grp.add(st);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.68, 12), goldMat); pod.rotation.z = Math.PI / 2; pod.position.set(-0.70, 0.72, wz * 1.46);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), plasmaMat); core.position.set(-1.04, 0.72, wz * 1.46);
    tier3Grp.add(pod, core);
  }
  tier3Grp.add(halo, wing); tier3Grp.visible = false; bodyRoot.add(tier3Grp);

  // ---- Upgraded Roof Auto-Turret ----
  const turretGroup = new THREE.Group(); turretGroup.position.set(-0.22, 1.90, 0);
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.24, 14), darkMat);
  const tHead = new THREE.Group(); tHead.position.y = 0.22;
  const tBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 0.44), new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, metalness: 0.65, roughness: 0.22, clearcoat: 0.8 }));
  const tEye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3b30).multiplyScalar(1.8), toneMapped: false })); tEye.position.set(0.28, 0.08, 0);
  const tBrl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.76, 10), chromeMat); tBrl1.rotation.z = Math.PI / 2; tBrl1.position.set(0.46, 0, -0.10);
  const tBrl2 = tBrl1.clone(); tBrl2.position.z = 0.10;
  tHead.add(tBox, tEye, tBrl1, tBrl2); turretGroup.add(tBase, tHead);
  turretGroup.visible = false; bodyRoot.add(turretGroup);

  // ---- Dual-Layer Nitro Exhaust Flames ----
  const flameGroup = new THREE.Group();
  const fOut = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x38bdf8).multiplyScalar(1.8), transparent: true, opacity: 0.85, toneMapped: false });
  const fIn = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.9), toneMapped: false });
  for (const fz of [-0.36, 0.36]) {
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1.2, 8), fOut); c1.rotation.z = Math.PI / 2; c1.position.set(-1.68, 0.50, fz);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.68, 6), fIn); c2.rotation.z = Math.PI / 2; c2.position.set(-1.48, 0.50, fz);
    flameGroup.add(c1, c2);
  }
  flameGroup.visible = false; bodyRoot.add(flameGroup);

  // Seated Driver
  const driverGroup = createCharacter3D(color, null, { hasTag: false, hat: 'cap' });
  driverGroup.group.position.set(-0.34, 0.30, 0);
  driverGroup.legL.rotation.z = 1.45; driverGroup.legR.rotation.z = 1.45;
  driverGroup.armL.rotation.z = 1.08; driverGroup.armR.rotation.z = 1.08;
  driverGroup.rig.position.y = -0.22;
  bodyRoot.add(driverGroup.group);

  // Silky Volumetric Fresnel Headlight Shafts (illuminated at Sunset & Night!)
  const headlightBeams = createVolumetricHeadlightCones(8.8, 1.55, 0.34, 0.84, 1.18);
  headlightBeams.visible = false;
  bodyRoot.add(headlightBeams);

  // Blazing Golden Fever Overdrive Aura Ring + Hovering Companion Drones!
  const feverAura = new THREE.Mesh(
    new THREE.TorusGeometry(1.58, 0.09, 8, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb703).multiplyScalar(1.85), transparent: true, opacity: 0.88, toneMapped: false })
  );
  feverAura.rotation.x = Math.PI / 2; feverAura.position.y = 0.25; feverAura.visible = false; group.add(feverAura);

  const harvestDrone = new THREE.Group();
  harvestDrone.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.36, 0.16, 14), new THREE.MeshPhysicalMaterial({ color: 0x22c55e, metalness: 0.55, roughness: 0.22, clearcoat: 0.8 })),
    new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.036, 6, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x86efac).multiplyScalar(1.6), toneMapped: false }))
  );
  harvestDrone.children[1].rotation.x = Math.PI / 2; harvestDrone.visible = false; group.add(harvestDrone);

  const laserDrone = new THREE.Group();
  laserDrone.add(
    new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, metalness: 0.75, roughness: 0.18, clearcoat: 0.85 })),
    new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3b30).multiplyScalar(1.75), toneMapped: false }))
  );
  laserDrone.children[1].position.x = 0.24; laserDrone.visible = false; group.add(laserDrone);

  const label = makeLabelSprite(name, 'rgba(12,18,10,0.78)', isMine ? '#ffffff' : color, 28, 16, 0.55);
  label.position.set(0, 2.95, 0); group.add(label);

  return { group, bodyRoot, bodyMat, ring, ringMat, deck, bladeGroup, bag: bagGroup, bagMat, wheels, frontSteer, neonRims, driverGroup, label, tier1Grp, tier2Grp, tier3Grp, turretGroup, tHead, flameGroup, headlightBeams, feverAura, harvestDrone, laserDrone };
}
