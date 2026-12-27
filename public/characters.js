import * as THREE from 'three';
import { PBR } from './pbr.js';
import { createUfoVolumetricBeam } from './volumetrics.js';

// ================= Wave 3 Hero Sculpted Characters, Homestead NPCs, UFOs & Aliens =================
// Stylized high-detail PC indie proportions: contoured anatomy, laced work boots, tailored jackets,
// overalls, plate carriers, lab coats, expressive eyes with blinking eyelids & eyebrows,
// LatheGeometry sci-fi UFO hulls with seated alien pilots inside clearcoat domes + volumetric beams!

// ================= Sculpted Stylized Characters & Unique Homestead NPCs =================
export function createHeroCharacter3D(color, name, opts = {}, deps) {
  const { makeContactShadow, makeLabelSprite, createGun3D } = deps;
  const {
    hasTag = true, hat = 'cap', shirt = null, beard = false, tool = null,
    gun = null, backpack = false, tagBg = 'rgba(12,18,10,0.78)', tagFg = null
  } = opts;

  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);
  if (hasTag) group.add(makeContactShadow(1.22, 1.22, 0.6));

  const isFlora = hat === 'flora';
  const isGus = hat === 'gus';
  const isRex = hat === 'rex';
  const isSprout = hat === 'sprout';
  const isBarnaby = hat === 'straw';

  // Stylized PBR materials with leather/wood/fabric roughness variation
  const skinMat = new THREE.MeshStandardMaterial({ color: isRex ? 0xeab992 : 0xf6cba4, roughness: 0.68 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf48c8c, roughness: 0.75 });
  const pantsColor = isRex ? 0x354329 : isSprout ? 0x334155 : isFlora ? 0x22543d : 0x264675;
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, normalMap: PBR.leather.normal, normalScale: new THREE.Vector2(0.2, 0.2), roughness: 0.86 });
  const bootMat = new THREE.MeshStandardMaterial({ color: isRex ? 0x18181b : 0x3d2415, normalMap: PBR.leather.normal, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.74 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.92 });
  const shirtHex = shirt || (isFlora ? 0x2e8b57 : isRex ? 0x4b5d36 : isSprout ? 0xf8fafc : isGus ? 0x3b6e8c : isBarnaby ? 0xb93327 : 0x2b6cb0);
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.18, clearcoat: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0c24b, metalness: 0.88, roughness: 0.22 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1a, normalMap: PBR.leather.normal, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.9, roughness: 0.16 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x232730, normalMap: PBR.leather.normal, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.78 });

  // ---- Sculpted Articulated Legs + Cuffed Work Boots with Soles ----
  const makeLeg = oz => {
    const p = new THREE.Group(); p.position.set(0, 0.64, oz);
    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), pantsMat);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.098, 0.34, 12), pantsMat); thigh.position.y = -0.17; thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.098, 10, 8), pantsMat); knee.position.y = -0.34;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.102, 0.14, 12), bootMat); cuff.position.y = -0.43; cuff.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.19), bootMat); foot.position.set(0.04, -0.54, 0); foot.castShadow = true;
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), bootMat); toe.scale.set(1.0, 0.62, 1.0); toe.position.set(0.17, -0.55, 0);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.036, 0.205), soleMat); sole.position.set(0.06, -0.60, 0);
    p.add(hip, thigh, knee, cuff, foot, toe, sole);
    return p;
  };
  const legL = makeLeg(-0.145), legR = makeLeg(0.145);
  rig.add(legL, legR);

  // ---- Contoured Sculpted Torso (Lathe chest/waist + tailored NPC outfit!) ----
  const torsoPts = [
    new THREE.Vector2(0.18, 0.0), new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.21, 0.26), new THREE.Vector2(0.255, 0.48),
    new THREE.Vector2(0.22, 0.58), new THREE.Vector2(0.13, 0.62)
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 16);
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.scale.set(0.84, 1.0, 1.12);
  torso.position.y = 0.60;
  torso.castShadow = true;
  rig.add(torso);

  // Sculpted collar, lapel/neck, belt & brass buckle
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.14, 12), skinMat); neck.position.y = 1.24;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.036, 8, 16), new THREE.MeshStandardMaterial({ color: isRex ? 0x2c3622 : 0xf8fafc, roughness: 0.7 }));
  collar.rotation.x = Math.PI / 2; collar.position.y = 1.20;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.085, 16), leatherMat); belt.scale.set(0.86, 1, 1.14); belt.position.y = 0.67;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.13), brassMat); buckle.position.set(0.195, 0.67, 0);
  rig.add(neck, collar, belt, buckle);

  // Tailored Signature Outfit Details per Character/NPC
  if (isGus || isBarnaby) {
    // Denim overalls bib + straps + shiny brass buttons!
    const ovMat = new THREE.MeshStandardMaterial({ color: isGus ? 0x1e3a5f : 0x2c5282, roughness: 0.85 });
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.32), ovMat); bib.position.set(0.155, 0.90, 0);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.16), ovMat); pocket.position.set(0.215, 0.89, 0);
    rig.add(bib, pocket);
    for (const sz of [-0.12, 0.12]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.06), ovMat); strap.position.set(0.04, 1.18, sz); strap.rotation.z = -0.25;
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 8), brassMat); btn.rotation.z = Math.PI / 2; btn.position.set(0.215, 1.03, sz);
      rig.add(strap, btn);
    }
    if (isGus) {
      // Red mechanic bandana neckerchief + hanging side spanner on tool belt!
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.048, 8, 16), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 }));
      scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.21;
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 }));
      knot.rotation.z = Math.PI; knot.position.set(0.19, 1.11, 0);
      const sideTool = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.04), steelMat); sideTool.position.set(0.02, 0.56, -0.26);
      rig.add(scarf, knot, sideTool);
    }
  } else if (isRex) {
    // Tactical armored plate-carrier vest + 3 mag pouches + shoulder radio antenna!
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x2c3622, normalMap: PBR.steel.normal, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.78 });
    const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.38), vestMat); plateF.position.set(0.155, 0.94, 0);
    const plateB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.38), vestMat); plateB.position.set(-0.155, 0.94, 0);
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.09), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 })); radio.position.set(-0.22, 1.04, -0.14);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.48, 6), new THREE.MeshStandardMaterial({ color: 0x111827 })); ant.position.set(-0.22, 1.34, -0.14);
    rig.add(plateF, plateB, radio, ant);
    for (const pz of [-0.12, 0, 0.12]) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.09), leatherMat); pouch.position.set(0.22, 0.80, pz); rig.add(pouch);
    }
  } else if (isFlora) {
    // Mayor Flora's sculpted garden skirt + crisp cream horticultural apron & pocket!
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.36, 16), new THREE.MeshStandardMaterial({ color: 0x1e6b43, roughness: 0.78 }));
    skirt.scale.set(0.86, 1, 1.12); skirt.position.y = 0.52; skirt.castShadow = true;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.34), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82 }));
    apron.position.set(0.19, 0.76, 0);
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.032, 6, 16), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 }));
    ribbon.rotation.x = Math.PI / 2; ribbon.scale.set(0.88, 1.14, 1); ribbon.position.y = 0.70;
    rig.add(skirt, apron, ribbon);
  } else if (isSprout) {
    // Dr. Sprout's flared white lab coat + glowing cyan bio-shirt + lapel pens!
    const coatMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const coatTail = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.42, 14, 1, true, Math.PI * 0.25, Math.PI * 1.5), coatMat);
    coatTail.rotation.y = Math.PI / 2; coatTail.position.y = 0.50; coatTail.castShadow = true;
    const bioV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.16), new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.45, roughness: 0.35 }));
    bioV.position.set(0.185, 0.94, 0);
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.08), coatMat); lapelL.position.set(0.20, 0.99, -0.11); lapelL.rotation.x = 0.18;
    const lapelR = lapelL.clone(); lapelR.position.z = 0.11; lapelR.rotation.x = -0.18;
    rig.add(coatTail, bioV, lapelL, lapelR);
  } else {
    // Player sporty adventure jacket chest stripe + zipper!
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.40, 0.36), accentMat); stripe.position.set(0.165, 0.95, 0);
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.44, 0.032), steelMat); zip.position.set(0.175, 0.93, 0);
    rig.add(stripe, zip);
  }

  if (backpack) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.38), leatherMat); pack.position.set(-0.27, 0.94, 0); pack.castShadow = true;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.12, 0.40), accentMat); flap.position.set(-0.27, 1.11, 0);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }));
    roll.rotation.x = Math.PI / 2; roll.position.set(-0.27, 1.22, 0);
    rig.add(pack, flap, roll);
  }

  // ---- Articulated Tapered Arms + Cuffs + Sculpted Gloved Hands ----
  const handMat = (isGus || isRex || (!isFlora && !isBarnaby && !isSprout)) ? gloveMat : skinMat;
  const makeArm = oz => {
    const p = new THREE.Group(); p.position.set(0, 1.14, oz);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.122, 12, 10), shirtMat); sh.castShadow = true;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.078, 0.24, 12), shirtMat); upper.position.y = -0.12; upper.castShadow = true;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), shirtMat); elbow.position.y = -0.24;
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.068, 0.18, 12), isFlora ? skinMat : shirtMat); fore.position.y = -0.33; fore.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.074, 0.055, 12), isSprout ? shirtMat : leatherMat); cuff.position.y = -0.40;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), handMat); hand.scale.set(1.12, 0.95, 0.88); hand.position.y = -0.47;
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.042, 4, 6), handMat); thumb.position.set(0.065, -0.45, oz > 0 ? -0.055 : 0.055); thumb.rotation.z = -0.5;
    p.add(sh, upper, elbow, fore, cuff, hand, thumb);
    return p;
  };
  const armL = makeArm(-0.32), armR = makeArm(0.32);
  rig.add(armL, armR);
  const gunAnchor = new THREE.Group(); gunAnchor.position.set(0.09, -0.46, 0); armR.add(gunAnchor);

  // ---- Bespoke Handheld NPC Props ----
  if (tool === 'wrench') {
    const wr = new THREE.Group(); wr.position.set(0.08, -0.48, 0);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.068, 0.045), steelMat); shaft.position.x = 0.22;
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.038, 8, 14, Math.PI * 1.45), steelMat); jaw.position.x = 0.50; jaw.rotation.z = 0.8;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.082, 0.058), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 })); grip.position.x = 0.08;
    wr.add(shaft, jaw, grip); armR.add(wr);
  } else if (tool === 'clipboard') {
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.28), new THREE.MeshStandardMaterial({ color: 0x8d5b30, normalMap: PBR.wood.normal, roughness: 0.75 })); cb.position.set(0.16, -0.36, 0);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.06, 0.11), steelMat); clip.position.set(0.17, -0.19, 0);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.30, 0.22), new THREE.MeshBasicMaterial({ color: 0xf8fafc })); paper.position.set(0.165, -0.37, 0);
    armL.add(cb, clip, paper);
  } else if (isSprout) {
    // Glowing bubbling bio-flask in Dr. Sprout's left hand!
    const fl = new THREE.Group(); fl.position.set(0.12, -0.46, 0);
    const glass = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 12), new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.5, roughness: 0.08, clearcoat: 1 }));
    const liq = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4ade80).multiplyScalar(1.75), toneMapped: false })); liq.position.y = -0.04;
    const neckF = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.12, 10), new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55, roughness: 0.1 })); neckF.position.y = 0.14;
    fl.add(glass, liq, neckF); armL.add(fl);
  }

  // ---- Expressive Sculpted Stylized Head (ears, brow, glossy iris eyes, blinking lids, hair/beard!) ----
  const headPivot = new THREE.Group(); headPivot.position.y = 1.48;
  rig.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.275, 20, 16), skinMat); head.scale.set(1.02, 1.06, 0.96); head.castShadow = true;
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), skinMat); jaw.scale.set(0.95, 0.72, 0.88); jaw.position.set(0.06, -0.14, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat); nose.scale.set(1.15, 0.92, 0.88); nose.position.set(0.275, -0.02, 0);
  headPivot.add(head, jaw, nose);

  // Ears + subtle warm cheeks + friendly mouth
  for (const ez of [-0.26, 0.26]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), skinMat); ear.scale.set(0.55, 1.15, 0.6); ear.position.set(-0.02, 0.0, ez);
    headPivot.add(ear);
  }
  for (const cz of [-0.145, 0.145]) {
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), cheekMat); ch.scale.set(0.45, 0.65, 0.9); ch.position.set(0.225, -0.065, cz);
    headPivot.add(ch);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 0x5c2c1d }));
  smile.rotation.y = Math.PI / 2; smile.rotation.x = Math.PI; smile.position.set(0.245, -0.11, 0);
  headPivot.add(smile);

  // Layered Expressive Glossy Eyes + Blink Eyelids + Sculpted Eyebrows!
  const whiteM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });
  const irisHex = isFlora ? 0x16a34a : isSprout ? 0x0891b2 : isGus ? 0x2563eb : 0x3b2a1e;
  const irisM = new THREE.MeshStandardMaterial({ color: irisHex, roughness: 0.12 });
  const pupilM = new THREE.MeshBasicMaterial({ color: 0x090b10 });
  const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = new THREE.MeshStandardMaterial({ color: beard || isSprout ? 0xe5e7eb : 0x3b2416, roughness: 0.85 });
  const blinkLids = [];

  for (const ez of [-0.098, 0.098]) {
    const scl = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), whiteM); scl.scale.set(0.75, 1.05, 0.95); scl.position.set(0.235, 0.038, ez);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), irisM); iris.scale.set(0.65, 1.0, 0.95); iris.position.set(0.258, 0.038, ez);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pupilM); pup.position.set(0.272, 0.038, ez);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), glintM); glint.position.set(0.282, 0.054, ez - 0.012);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), skinMat);
    lid.position.set(0.236, 0.044, ez); lid.scale.set(0.8, 0.12, 1.02); // stretches down smoothly to blink!
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.028, 0.105), browMat);
    brow.position.set(0.255, 0.115, ez); brow.rotation.x = isRex ? (ez > 0 ? 0.25 : -0.25) : 0;
    headPivot.add(scl, iris, pup, glint, lid, brow);
    blinkLids.push(lid);
  }

  // Facial hair / signature NPC features
  if (beard) {
    const bMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.88 });
    const bd = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), bMat); bd.scale.set(0.82, 0.95, 1.08); bd.position.set(0.14, -0.17, 0);
    const stL = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.11, 5, 8), bMat); stL.rotation.x = Math.PI / 2 - 0.35; stL.position.set(0.26, -0.085, -0.075);
    const stR = stL.clone(); stR.rotation.x = Math.PI / 2 + 0.35; stR.position.z = 0.075;
    headPivot.add(bd, stL, stR);
  }
  if (isBarnaby) {
    // Friendly golden hay-stalk sticking out of Barnaby's grin!
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    straw.rotation.z = Math.PI / 2 - 0.35; straw.position.set(0.32, -0.12, 0.05);
    headPivot.add(straw);
  }
  if (isFlora) {
    // Sculpted side hair bun peeking under sunhat!
    const hairM = new THREE.MeshStandardMaterial({ color: 0x7c3f18, roughness: 0.72 });
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hairM); bun.position.set(-0.24, -0.04, 0);
    headPivot.add(bun);
  }

  const hatAnchor = new THREE.Group();
  headPivot.add(hatAnchor);

  let label = null;
  if (hasTag && name) {
    label = makeLabelSprite(name, tagBg, tagFg || color, 26, 16, 0.56);
    label.position.set(0, 2.52, 0);
    group.add(label);
  }

  const ch = {
    group, rig, headPivot, blinkLids, legL, legR, armL, armR,
    accentMat, gunAnchor, hatAnchor, hat: null, hasGun: false,
    label, tagBg, tagFg, blinkTimer: 1.5 + Math.random() * 3.5
  };
  setHeroCharHat(ch, hat);
  if (gun && gun !== 'none') setHeroCharGun(ch, gun, createGun3D);
  return ch;
}

export function setHeroCharHat(ch, hat) {
  if (!ch || !ch.hatAnchor || ch.hat === hat) return;
  ch.hat = hat;
  while (ch.hatAnchor.children.length) {
    const c = ch.hatAnchor.children[0]; ch.hatAnchor.remove(c);
    c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== ch.accentMat) o.material.dispose(); });
  }
  const a = ch.hatAnchor, accentMat = ch.accentMat;
  // All hat coords are relative to headPivot (0, 0, 0 = center of head!)
  if (hat === 'cap') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.295, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), accentMat); dome.position.y = 0.04;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.30, 0.045, 16, 1, false, -Math.PI * 0.36, Math.PI * 0.72), accentMat);
    brim.rotation.y = Math.PI / 2; brim.position.set(0.15, 0.07, 0);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff })); btn.position.y = 0.34;
    a.add(dome, brim, btn);
  } else if (hat === 'cowboy') {
    const lm = new THREE.MeshStandardMaterial({ color: 0x7c4318, normalMap: PBR.leather.normal, roughness: 0.78 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.49, 0.05, 20), lm); brim.scale.set(1.12, 1, 0.88); brim.position.y = 0.17;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.285, 0.28, 16), lm); crown.position.y = 0.32;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.065, 16), new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.85, roughness: 0.2 })); band.position.y = 0.22;
    a.add(brim, crown, band);
  } else if (hat === 'crown') {
    const gm = new THREE.MeshPhysicalMaterial({ color: 0xffd60a, emissive: 0xc97b00, emissiveIntensity: 0.45, metalness: 0.92, roughness: 0.14, clearcoat: 0.85 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.245, 0.16, 16), gm); base.position.y = 0.26; a.add(base);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.19, 6), gm); pt.position.set(Math.cos(ang) * 0.22, 0.42, Math.sin(ang) * 0.22); a.add(pt);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.058), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xef4444).multiplyScalar(1.7), toneMapped: false })); gem.position.set(0.265, 0.27, 0); a.add(gem);
  } else if (hat === 'astro') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 16), new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.2, clearcoat: 1.0 })); dome.position.y = 0.02;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.048, 8, 20), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.65, roughness: 0.22 })); ring.rotation.x = Math.PI / 2; ring.position.y = -0.22;
    a.add(dome, ring);
  } else if (hat === 'wizard') {
    const wm = new THREE.MeshStandardMaterial({ color: 0x4338ca, roughness: 0.62 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.54, 0.05, 20), wm); brim.position.y = 0.17;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.76, 16), wm); cone.position.set(-0.04, 0.54, 0); cone.rotation.z = 0.14;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd60a).multiplyScalar(1.8), toneMapped: false })); star.position.set(0.22, 0.34, 0);
    a.add(brim, cone, star);
  } else if (hat === 'flora' || hat === 'straw') {
    const hMat = new THREE.MeshStandardMaterial({ color: hat === 'flora' ? 0xf6d365 : 0xe3b857, normalMap: PBR.wood.normal, normalScale: new THREE.Vector2(0.3, 0.3), roughness: 0.85 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.52, 0.055, 20), hMat); brim.position.y = 0.16;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.25, 16), hMat); top.position.y = 0.28;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.068, 16), new THREE.MeshStandardMaterial({ color: hat === 'flora' ? 0x2e8b57 : 0xc0392b, roughness: 0.65 })); band.position.y = 0.20;
    a.add(brim, top, band);
    if (hat === 'flora') {
      // Sculpted layered pink daisy on Mayor Flora's sunhat!
      const daisy = new THREE.Group(); daisy.position.set(0.24, 0.24, 0.21); daisy.rotation.set(0.3, 0.6, 0);
      const petMat = new THREE.MeshStandardMaterial({ color: 0xff6b9d, roughness: 0.45 });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), petMat); p.scale.set(1.2, 0.5, 0.8); p.position.set(Math.cos(ang) * 0.055, 0, Math.sin(ang) * 0.055); daisy.add(p);
      }
      daisy.add(new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })));
      a.add(daisy);
    }
  } else if (hat === 'gus') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.295, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), accentMat); dome.position.y = 0.04;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.04, 14, 1, false, -Math.PI * 0.34, Math.PI * 0.68), accentMat);
    brim.rotation.y = Math.PI / 2; brim.position.set(0.14, 0.06, 0);
    const rim = new THREE.MeshStandardMaterial({ color: 0xe6b647, metalness: 0.88, roughness: 0.2 });
    const lens = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.25, roughness: 0.06, clearcoat: 1.0 });
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.02, 6, 20), new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.85 }));
    strap.rotation.x = Math.PI / 2; strap.position.y = 0.14;
    for (const gz of [-0.105, 0.105]) {
      const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.068, 14), rim); g1.rotation.z = Math.PI / 2; g1.position.set(0.27, 0.14, gz);
      const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.078, 12), lens); l1.rotation.z = Math.PI / 2; l1.position.set(0.275, 0.14, gz);
      a.add(g1, l1);
    }
    a.add(dome, brim, strap);
  } else if (hat === 'rex') {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.265, 0.17, 16), new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.72 }));
    beret.position.set(-0.04, 0.21, 0.04); beret.rotation.z = -0.18;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.058), new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.9, roughness: 0.18 })); star.position.set(0.25, 0.22, -0.05);
    // Reflective tactical aviator sunglasses!
    const frameM = new THREE.MeshStandardMaterial({ color: 0xe6b647, metalness: 0.9, roughness: 0.18 });
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0x090b10, metalness: 0.85, roughness: 0.06, clearcoat: 1.0 });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.12), frameM); bridge.position.set(0.285, 0.048, 0);
    for (const sz of [-0.10, 0.10]) {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.026, 12), glassM); sh.rotation.z = Math.PI / 2; sh.position.set(0.285, 0.035, sz); a.add(sh);
    }
    a.add(beret, star, bridge);
  } else if (hat === 'sprout') {
    // Wild sculpted Einstein scientist hair + brass-rimmed glowing emerald magnifying goggles!
    const hairM = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), hairM);
      tuft.position.set(Math.cos(ang) * 0.24 - 0.04, 0.16 + (i % 2) * 0.08, Math.sin(ang) * 0.24);
      tuft.rotation.set(Math.sin(ang) * 0.85, 0, -Math.cos(ang) * 0.85);
      a.add(tuft);
    }
    const brassM = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.88, roughness: 0.2 });
    const gogM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4ade80).multiplyScalar(1.85), toneMapped: false });
    for (const gz of [-0.102, 0.102]) {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.07, 14), brassM); rim.rotation.z = Math.PI / 2; rim.position.set(0.275, 0.042, gz);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.082, 12), gogM); lens.rotation.z = Math.PI / 2; lens.position.set(0.28, 0.042, gz);
      a.add(rim, lens);
    }
  }
}

export function setHeroCharGun(ch, kind, createGun3D) {
  if (!ch || !ch.gunAnchor) return;
  while (ch.gunAnchor.children.length) {
    const c = ch.gunAnchor.children[0]; ch.gunAnchor.remove(c);
    c.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) { if (m.map && !m.map.userData?.shared) m.map.dispose(); m.dispose(); }
      }
    });
  }
  if (!kind || kind === 'none') {
    ch.hasGun = false;
    return;
  }
  ch.hasGun = true;
  ch.gunAnchor.add(createGun3D(kind));
}

// ================= Hero Sculpted Sci-Fi Scout UFO & Dreadnought Battleship UFO =================
export function createHeroUfo3D(isBossDread, deps) {
  const { makeContactShadow } = deps;
  const group = new THREE.Group();
  const scale = isBossDread ? 2.05 : 1.0;
  group.add(makeContactShadow(isBossDread ? 7.6 : 4.1, isBossDread ? 7.6 : 4.1, 0.62));

  const flashMats = [];
  const reg = m => { flashMats.push({ m, orig: m.emissive ? m.emissive.getHex() : null, origI: m.emissiveIntensity || 0 }); return m; };

  const hullMat = reg(new THREE.MeshPhysicalMaterial({
    color: isBossDread ? 0x3b4861 : 0x8ea0b5,
    normalMap: PBR.steel.normal, normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: PBR.steel.rough,
    metalness: 0.88, roughness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.14
  }));
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b, normalMap: PBR.steel.normal, normalScale: new THREE.Vector2(0.5, 0.5), metalness: 0.82, roughness: 0.28
  });
  const glassDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.12,
    clearcoat: 1.0, clearcoatRoughness: 0.04, iridescence: 0.65, iridescenceIOR: 1.35
  });
  const plasmaGreen = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x52ff7a).multiplyScalar(1.85), toneMapped: false });
  const plasmaCyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.85), toneMapped: false });
  const plasmaMag = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe879f9).multiplyScalar(1.85), toneMapped: false });

  const saucer = new THREE.Group();
  saucer.position.y = isBossDread ? 4.4 : 3.6;

  // Smooth multi-profile sculpted LatheGeometry saucer hull!
  const profile = [
    new THREE.Vector2(0.01, -0.78),
    new THREE.Vector2(0.76, -0.74),
    new THREE.Vector2(1.42, -0.44),
    new THREE.Vector2(2.12, -0.14),
    new THREE.Vector2(2.18, 0.02),
    new THREE.Vector2(2.04, 0.18),
    new THREE.Vector2(1.36, 0.36),
    new THREE.Vector2(1.04, 0.44)
  ].map(p => p.multiplyScalar(scale));
  const hull = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), hullMat);
  hull.castShadow = true;
  saucer.add(hull);

  // Armored Rim Collar + Beveled Stabilizer Fins + Glowing Energy Trench!
  const collar = new THREE.Mesh(new THREE.TorusGeometry(2.14 * scale, 0.08 * scale, 10, 36), darkMetal);
  collar.rotation.x = Math.PI / 2;
  const trench = new THREE.Mesh(new THREE.TorusGeometry(1.52 * scale, 0.055 * scale, 8, 32), isBossDread ? plasmaMag : plasmaCyan);
  trench.rotation.x = Math.PI / 2; trench.position.y = 0.34 * scale;
  saucer.add(collar, trench);

  const finCount = isBossDread ? 8 : 4;
  for (let i = 0; i < finCount; i++) {
    const a = (i / finCount) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.65 * scale, 0.14 * scale, 0.24 * scale), darkMetal);
    fin.position.set(Math.cos(a) * 1.98 * scale, 0.12 * scale, Math.sin(a) * 1.98 * scale);
    fin.rotation.y = -a;
    saucer.add(fin);
    if (isBossDread && i % 2 === 0) {
      // Dreadnought Dorsal Plasma Turret Pods!
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.34, 12), darkMetal);
      pod.position.set(Math.cos(a) * 2.75, 0.72, Math.sin(a) * 2.75);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 8), plasmaMag);
      barrel.rotation.z = Math.PI / 2; barrel.rotation.y = -a;
      barrel.position.set(Math.cos(a) * 3.15, 0.72, Math.sin(a) * 3.15);
      saucer.add(pod, barrel);
    }
  }

  // Glowing Underside Reactor Iris + Counter-Rotating Energy Rings
  const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.66 * scale, 0.42 * scale, 0.16 * scale, 22), plasmaGreen);
  iris.position.y = -0.76 * scale;
  const spinner = new THREE.Group(); spinner.position.y = -0.78 * scale;
  const rInner = new THREE.Mesh(new THREE.TorusGeometry(0.86 * scale, 0.065 * scale, 8, 24), isBossDread ? plasmaMag : plasmaCyan);
  rInner.rotation.x = Math.PI / 2;
  spinner.add(rInner);
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.05 * scale, 0.08 * scale), darkMetal);
    vane.position.set(Math.cos(ang) * 0.76 * scale, 0, Math.sin(ang) * 0.76 * scale); vane.rotation.y = -ang;
    spinner.add(vane);
  }
  saucer.add(iris, spinner);

  // Clearcoat Iridescent Glass Canopy Dome + Detailed Alien Pilot & Flight Console Inside!
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.04 * scale, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), glassDomeMat);
  dome.position.y = 0.36 * scale;
  const domeRing = new THREE.Mesh(new THREE.TorusGeometry(1.04 * scale, 0.06 * scale, 8, 28), darkMetal);
  domeRing.rotation.x = Math.PI / 2; domeRing.position.y = 0.38 * scale;
  saucer.add(dome, domeRing);

  // Sculpted Alien Pilot gripping dual glowing joysticks + holo console!
  const pilotGrp = new THREE.Group();
  pilotGrp.position.y = 0.40 * scale;
  pilotGrp.scale.setScalar(isBossDread ? 1.55 : 0.95);
  const pSkin = new THREE.MeshStandardMaterial({ color: 0x52ff7a, emissive: 0x15803d, emissiveIntensity: 0.4, roughness: 0.28 });
  const pArmor = new THREE.MeshPhysicalMaterial({ color: isBossDread ? 0x7e22ce : 0x581c87, metalness: 0.55, roughness: 0.25, clearcoat: 0.8 });
  const pEyeM = new THREE.MeshPhysicalMaterial({ color: 0x050508, roughness: 0.04, clearcoat: 1.0 });
  const pTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.42, 12), pArmor); pTorso.position.y = 0.20;
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), pSkin); pHead.scale.set(1.0, 1.24, 0.92); pHead.position.y = 0.60;
  for (const ez of [-0.14, 0.14]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), pEyeM); eye.scale.set(0.65, 1.38, 0.85); eye.rotation.x = ez > 0 ? 0.25 : -0.25; eye.position.set(0.28, 0.57, ez);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); gl.position.set(0.34, 0.62, ez * 0.88);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.28, 6), pSkin); ant.position.set(-0.02, 0.98, ez * 1.05); ant.rotation.x = ez > 0 ? 0.3 : -0.3;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), plasmaGreen); bulb.position.set(-0.02, 1.12, ez * 1.4);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 6), plasmaCyan); stick.position.set(0.42, 0.26, ez * 1.4); stick.rotation.z = -0.3;
    pilotGrp.add(eye, gl, ant, bulb, stick);
  }
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.62), darkMetal); consoleBox.position.set(0.46, 0.12, 0);
  const consoleGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.12), plasmaCyan); consoleGlow.rotation.y = -Math.PI / 2; consoleGlow.position.set(0.325, 0.14, 0);
  if (isBossDread) {
    // Commander Zorg's Golden Alien War-Crown!
    const zCrown = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 6, 12), new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xd97706, emissiveIntensity: 0.7, metalness: 0.9 }));
    zCrown.rotation.x = Math.PI / 2; zCrown.position.y = 0.98;
    pilotGrp.add(zCrown);
  }
  pilotGrp.add(pTorso, pHead, consoleBox, consoleGlow);
  saucer.add(pilotGrp);

  // Orbiting Rim Beacons (12 crisp HDR pods!)
  const rimLights = [];
  const podCount = isBossDread ? 14 : 10;
  for (let i = 0; i < podCount; i++) {
    const a = (i / podCount) * Math.PI * 2;
    const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? 0x52ff7a : isBossDread ? 0xe879f9 : 0x38bdf8).multiplyScalar(1.85), toneMapped: false });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16 * scale, 10, 8), lm);
    orb.position.set(Math.cos(a) * 2.16 * scale, -0.04 * scale, Math.sin(a) * 2.16 * scale);
    saucer.add(orb);
    rimLights.push(orb);
  }

  // Volumetric Fresnel Tractor Beam with Rising Energy Rings!
  const beam = createUfoVolumetricBeam(isBossDread ? 3.8 : 2.25, isBossDread ? 4.4 : 3.6, isBossDread ? 0x22d3ee : 0x52ff7a);
  group.add(saucer, beam);

  let shieldMesh = null;
  if (isBossDread) {
    shieldMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(5.2, 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0x22d3ee).multiplyScalar(1.4), transparent: true, opacity: 0.24, wireframe: true, toneMapped: false })
    );
    shieldMesh.position.y = 4.4;
    group.add(shieldMesh);
  }

  return {
    group, lootBag: null, saucer, beam, legL: null, legR: null, armL: null, armR: null,
    rimLights, spinner, shieldMesh, flashMats, hitFlash: 0, type: isBossDread ? 'boss_dread' : 'ufo'
  };
}

// ================= Hero Sculpted Ground Alien & Night-Stalker =================
export function createHeroAlien3D(isNightStalker, deps) {
  const { makeContactShadow } = deps;
  const group = new THREE.Group();
  group.add(makeContactShadow(1.25, 1.25, 0.58));

  const flashMats = [];
  const reg = m => { flashMats.push({ m, orig: m.emissive ? m.emissive.getHex() : null, origI: m.emissiveIntensity || 0 }); return m; };

  const skinMat = reg(new THREE.MeshPhysicalMaterial({
    color: isNightStalker ? 0x312e81 : 0x52ff7a,
    emissive: isNightStalker ? 0x581c87 : 0x15803d,
    emissiveIntensity: isNightStalker ? 0.5 : 0.32,
    roughness: 0.26, clearcoat: 0.72
  }));
  const armorMat = reg(new THREE.MeshPhysicalMaterial({
    color: isNightStalker ? 0x1e1b4b : 0x6d28d9,
    normalMap: PBR.steel.normal, normalScale: new THREE.Vector2(0.45, 0.45),
    metalness: 0.65, roughness: 0.26, clearcoat: 0.8, iridescence: 0.85, iridescenceIOR: 1.4
  }));
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(isNightStalker ? 0x22d3ee : 0xbef264).multiplyScalar(1.9), toneMapped: false });

  const makeLimb = (w, h, y, z) => {
    const p = new THREE.Group(); p.position.set(0, y, z);
    const j = new THREE.Mesh(new THREE.SphereGeometry(w * 1.15, 10, 8), armorMat);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w * 0.72, h, 10), armorMat); m.position.y = -h * 0.5; m.castShadow = true;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(w * 0.9, 8, 6), skinMat); tip.position.y = -h;
    p.add(j, m, tip); return p;
  };
  const legL = makeLimb(0.095, 0.58, 0.60, -0.15), legR = makeLimb(0.095, 0.58, 0.60, 0.15);
  const armL = makeLimb(0.078, 0.46, 1.12, -0.33), armR = makeLimb(0.078, 0.46, 1.12, 0.33);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.17, 0.62, 14), armorMat); torso.position.y = 0.90; torso.castShadow = true;
  const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), armorMat); pauldronL.scale.set(1.1, 0.65, 1.2); pauldronL.position.set(0, 1.17, -0.30);
  const pauldronR = pauldronL.clone(); pauldronR.position.z = 0.30;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat); core.position.set(0.22, 0.96, 0);

  // Sculpted alien cranium with huge glossy wrap-around obsidian eyes & neural antennae
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 18, 14), skinMat);
  head.scale.set(1.04, 1.26, 0.94); head.position.y = 1.58; head.castShadow = true;
  const eyeM = new THREE.MeshPhysicalMaterial({ color: 0x050508, roughness: 0.04, metalness: 0.6, clearcoat: 1.0 });

  if (isNightStalker) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.54), glowMat); visor.position.set(0.30, 1.62, 0);
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 20), glowMat); crest.position.set(-0.08, 1.92, 0); crest.rotation.y = Math.PI / 2;
    group.add(visor, crest);
  } else {
    for (const ez of [-0.15, 0.15]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), eyeM); eye.scale.set(0.65, 1.38, 0.85); eye.rotation.x = ez > 0 ? 0.25 : -0.25; eye.position.set(0.33, 1.54, ez);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(0.40, 1.60, ez * 0.9);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 0.44, 8), skinMat); ant.position.set(-0.02, 2.12, ez * 1.15); ant.rotation.x = ez > 0 ? 0.28 : -0.28;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), glowMat); bulb.position.set(-0.02, 2.34, ez * 1.55);
      group.add(eye, glint, ant, bulb);
    }
  }

  // Sculpted Glowing Alien Ray-Blaster in right hand!
  const rayGrp = new THREE.Group(); rayGrp.position.set(0.12, -0.44, 0);
  const rayBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.48, 10), new THREE.MeshPhysicalMaterial({ color: 0xc026d3, metalness: 0.6, roughness: 0.22, clearcoat: 0.85 }));
  rayBody.rotation.z = Math.PI / 2; rayBody.position.x = 0.22;
  const rayRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 6, 14), glowMat); rayRing.rotation.y = Math.PI / 2; rayRing.position.x = 0.36;
  const rayTip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), glowMat); rayTip.position.x = 0.48;
  rayGrp.add(rayBody, rayRing, rayTip);
  armR.add(rayGrp); armR.rotation.z = 1.22;

  group.add(legL, legR, armL, armR, torso, pauldronL, pauldronR, core, head);
  return {
    group, lootBag: null, saucer: null, beam: null, legL, legR, armL, armR,
    rimLights: [], spinner: null, shieldMesh: null, flashMats, hitFlash: 0,
    type: isNightStalker ? 'nightstalker' : 'alien'
  };
}
