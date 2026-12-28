import * as THREE from 'three';
import { createAnimeFaceTexture, createContactShadowTexture, createToonGradientMap } from './textures';

export interface AnimeCharacterRig {
  root: THREE.Group;
  body: THREE.Group; // Shifts/bobs/leans inside root
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  hairGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftHand: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightHand: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftFoot: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightFoot: THREE.Group;
  shadowDisc: THREE.Mesh;
  setBlink: (amount: number) => void;
  dispose: () => void;
}

export const CHARACTER_DIMS = {
  THIGH_LEN: 0.39,
  CALF_LEN: 0.405,
  FOOT_SOLE: 0.075,
  HIP_STAND_Y: 0.87,
  HIP_SIT_Y: 0.48,
};

function addOutline(
  mesh: THREE.Mesh,
  outlineMat: THREE.Material,
  scale = 1.032,
  disposables?: Array<{ dispose: () => void }>
) {
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(scale);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  if (disposables) {
    // Shared geometry/material tracked at caller
  }
}

function createHairSpike(
  length: number,
  radius: number,
  curveAmount: number
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, length, 8, 5);
  geo.translate(0, -length * 0.42, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, -y / length));
    // Flatten slightly side-to-side like sculpted anime hair ribbons and curve naturally
    pos.setX(i, x * (1.28 - t * 0.25));
    pos.setZ(i, z * 0.62 + curveAmount * t * t);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createAnimeCharacter(
  maxAnisotropy: number,
  enableShadows: boolean
): AnimeCharacterRig {
  const root = new THREE.Group();
  root.name = 'anime-boy-character';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const gradientMap = track(createToonGradientMap());
  const faceAsset = createAnimeFaceTexture(maxAnisotropy);
  track(faceAsset.texture);
  const shadowTex = track(createContactShadowTexture());

  // Soft anime toon materials paired with subtle dark ink outline hull
  const outlineMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x1e2822,
      side: THREE.BackSide,
    })
  );

  const skinMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf8dfcb,
      gradientMap,
    })
  );
  const faceMat = track(
    new THREE.MeshToonMaterial({
      map: faceAsset.texture,
      gradientMap,
    })
  );
  const hairMat = track(
    new THREE.MeshToonMaterial({
      color: 0x202724,
      gradientMap,
    })
  );
  const hairHighlightMat = track(
    new THREE.MeshToonMaterial({
      color: 0x33403a,
      gradientMap,
    })
  );
  const hoodieMat = track(
    new THREE.MeshToonMaterial({
      color: 0x3d7253, // Signature forest-sage developer hoodie
      gradientMap,
    })
  );
  const hoodieDarkMat = track(
    new THREE.MeshToonMaterial({
      color: 0x2c563e,
      gradientMap,
    })
  );
  const teeMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf5f7f3,
      gradientMap,
    })
  );
  const pantsMat = track(
    new THREE.MeshToonMaterial({
      color: 0x283236,
      gradientMap,
    })
  );
  const shoeWhiteMat = track(
    new THREE.MeshToonMaterial({
      color: 0xf3f5f2,
      gradientMap,
    })
  );
  const shoeAccentMat = track(
    new THREE.MeshToonMaterial({
      color: 0x2f6b48,
      gradientMap,
    })
  );
  const shoeSoleMat = track(
    new THREE.MeshToonMaterial({
      color: 0x222926,
      gradientMap,
    })
  );
  const headphoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1f2823,
      roughness: 0.34,
      metalness: 0.52,
    })
  );
  const headphoneAccentMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5ca06c,
      roughness: 0.4,
      metalness: 0.35,
    })
  );

  // Dynamic grounded shadow disc following character on y = 0.006
  const shadowDisc = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.95, 0.95)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    )
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.006;
  root.add(shadowDisc);

  const body = new THREE.Group();
  root.add(body);

  // ==================== HIPS / PELVIS ====================
  const hips = new THREE.Group();
  hips.position.set(0, CHARACTER_DIMS.HIP_STAND_Y, 0);
  body.add(hips);

  const pelvisMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.118, 0.122, 0.13, 18)),
    pantsMat
  );
  pelvisMesh.scale.set(1.08, 1, 0.78);
  pelvisMesh.position.y = 0.02;
  pelvisMesh.castShadow = enableShadows;
  addOutline(pelvisMesh, outlineMat, 1.03);
  hips.add(pelvisMesh);

  // ==================== SPINE & TORSO (Layered Sage Hoodie) ====================
  const spine = new THREE.Group();
  spine.position.set(0, 0.06, 0);
  hips.add(spine);

  const chest = new THREE.Group();
  spine.add(chest);

  // Main hoodie torso (subtle athletic taper)
  const torsoGeo = track(new THREE.CylinderGeometry(0.148, 0.126, 0.39, 20));
  torsoGeo.scale(1.06, 1, 0.76);
  const torso = new THREE.Mesh(torsoGeo, hoodieMat);
  torso.position.y = 0.2;
  torso.castShadow = enableShadows;
  torso.receiveShadow = true;
  addOutline(torso, outlineMat, 1.028);
  chest.add(torso);

  // Ribbed hoodie bottom hem
  const hemGeo = track(new THREE.CylinderGeometry(0.132, 0.13, 0.055, 20));
  hemGeo.scale(1.06, 1, 0.78);
  const hem = new THREE.Mesh(hemGeo, hoodieDarkMat);
  hem.position.y = 0.026;
  chest.add(hem);

  // Front kangaroo pocket
  const pocket = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.18, 0.095, 0.026)),
    hoodieDarkMat
  );
  pocket.position.set(0, 0.115, 0.098);
  pocket.castShadow = enableShadows;
  chest.add(pocket);

  // Cream crew t-shirt triangle visible at neckline
  const collarTee = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.068, 0.082, 0.075, 16)),
    teeMat
  );
  collarTee.position.set(0, 0.382, 0.015);
  chest.add(collarTee);

  // Folded hood collar resting naturally around upper back & shoulders
  const hoodBack = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.115, 0.046, 12, 24, Math.PI * 1.4)),
    hoodieDarkMat
  );
  hoodBack.position.set(0, 0.38, -0.028);
  hoodBack.rotation.x = Math.PI / 2 - 0.28;
  hoodBack.rotation.z = Math.PI * 0.8;
  hoodBack.castShadow = enableShadows;
  addOutline(hoodBack, outlineMat, 1.03);
  chest.add(hoodBack);

  // Hoodie drawstring cords on chest
  [-0.036, 0.036].forEach((dx) => {
    const cord = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.0055, 0.0055, 0.12, 8)),
      teeMat
    );
    cord.position.set(dx, 0.315, 0.11);
    cord.rotation.x = -0.08;
    chest.add(cord);

    const tip = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.007, 0.006, 0.018, 8)),
      headphoneMat
    );
    tip.position.set(dx, 0.252, 0.115);
    chest.add(tip);
  });

  // Minimalist over-ear headphones resting casually around neck
  const hpBand = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.088, 0.012, 10, 22, Math.PI * 1.15)),
    headphoneMat
  );
  hpBand.position.set(0, 0.405, -0.008);
  hpBand.rotation.x = Math.PI / 2 + 0.22;
  hpBand.rotation.z = Math.PI * 0.92;
  chest.add(hpBand);

  [-0.085, 0.085].forEach((hx, i) => {
    const cup = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.038, 0.038, 0.028, 16)),
      headphoneMat
    );
    cup.position.set(hx, 0.398, 0.056);
    cup.rotation.z = Math.PI / 2 - (i === 0 ? 0.35 : -0.35);
    cup.rotation.y = i === 0 ? -0.45 : 0.45;
    chest.add(cup);

    const ring = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.026, 0.026, 0.031, 16)),
      headphoneAccentMat
    );
    ring.position.copy(cup.position);
    ring.rotation.copy(cup.rotation);
    chest.add(ring);
  });

  // ==================== NECK & HEAD (Stylized Anime Proportions) ====================
  const head = new THREE.Group();
  head.position.set(0, 0.415, 0);
  chest.add(head);

  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.048, 0.054, 0.095, 16)),
    skinMat
  );
  neck.position.y = 0.04;
  head.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.195, 0.012);
  head.add(headPivot);

  // Subtle sculpted anime head sphere with gently tapered chin
  const craniumGeo = track(new THREE.SphereGeometry(0.162, 28, 24));
  const cPos = craniumGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    let nx = x * 0.96;
    let ny = y * 1.03;
    let nz = z * 0.98;
    // Gently taper lower cheeks into cute anime chin
    if (y < -0.02) {
      const t = Math.min(1, (-y - 0.02) / 0.14);
      nx *= 1 - t * 0.24;
      if (z > 0) nz += t * 0.024;
    }
    cPos.setXYZ(i, nx, ny, nz);
  }
  craniumGeo.computeVertexNormals();

  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.castShadow = enableShadows;
  addOutline(cranium, outlineMat, 1.024);
  headPivot.add(cranium);

  // Clean curved anime face shell strictly facing +Z with upright UVs
  const patchW = 0.235;
  const patchH = 0.215;
  const patchGeo = track(new THREE.PlaneGeometry(patchW, patchH, 16, 16));
  const pPos = patchGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    const r = Math.sqrt(px * px * 0.88 + py * py * 0.72);
    const domeZ = Math.sqrt(Math.max(0.001, 0.168 * 0.168 - r * r * 0.92));
    // Gentle chin taper
    const chinFactor = py < -0.02 ? 1 - Math.min(1, (-py - 0.02) / 0.1) * 0.16 : 1;
    pPos.setXYZ(i, px * chinFactor, py, domeZ - 0.002);
  }
  patchGeo.computeVertexNormals();
  const facePatch = new THREE.Mesh(patchGeo, faceMat);
  facePatch.position.set(0, -0.004, 0.0);
  headPivot.add(facePatch);

  // Cute stylized anime ears
  [-0.15, 0.15].forEach((ex) => {
    const ear = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.032, 12, 10)),
      skinMat
    );
    ear.scale.set(0.55, 1.0, 0.82);
    ear.position.set(ex, -0.015, -0.006);
    addOutline(ear, outlineMat, 1.05);
    headPivot.add(ear);
  });

  // ==================== LAYERED ANIME HAIR ====================
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.016, -0.006);
  headPivot.add(hairGroup);

  // Main hair volume dome (covers crown, sides, and back)
  const hairCapGeo = track(
    new THREE.SphereGeometry(0.174, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.62)
  );
  hairCapGeo.scale(1.01, 1.04, 1.06);
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.018, -0.014);
  hairCap.rotation.x = -0.16;
  hairCap.castShadow = enableShadows;
  addOutline(hairCap, outlineMat, 1.028);
  hairGroup.add(hairCap);

  // Swept back anime hair mass covering nape
  const hairBack = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.162, 20, 16)),
    hairMat
  );
  hairBack.scale.set(0.98, 0.94, 0.92);
  hairBack.position.set(0, -0.01, -0.055);
  hairBack.castShadow = enableShadows;
  addOutline(hairBack, outlineMat, 1.03);
  hairGroup.add(hairBack);

  // Sculpted anime bangs framing forehead cleanly above the eyes
  const bangs = [
    { x: -0.095, y: 0.146, z: 0.126, rx: -0.28, ry: 0.22, rz: -0.34, len: 0.132, r: 0.042, c: 0.028 },
    { x: -0.046, y: 0.158, z: 0.146, rx: -0.22, ry: 0.08, rz: -0.16, len: 0.124, r: 0.044, c: 0.024 },
    { x: 0.008, y: 0.162, z: 0.154, rx: -0.18, ry: -0.05, rz: 0.08, len: 0.118, r: 0.046, c: 0.026 },
    { x: 0.06, y: 0.156, z: 0.144, rx: -0.24, ry: -0.14, rz: 0.22, len: 0.128, r: 0.042, c: 0.024 },
    { x: 0.105, y: 0.142, z: 0.122, rx: -0.28, ry: -0.28, rz: 0.36, len: 0.135, r: 0.039, c: 0.022 },
  ];
  bangs.forEach((b, i) => {
    const spike = new THREE.Mesh(
      track(createHairSpike(b.len, b.r, b.c)),
      i === 2 ? hairHighlightMat : hairMat
    );
    spike.position.set(b.x, b.y, b.z);
    spike.rotation.set(b.rx, b.ry, b.rz);
    spike.castShadow = enableShadows;
    addOutline(spike, outlineMat, 1.032);
    hairGroup.add(spike);
  });

  // Side cheek locks
  [-1, 1].forEach((side) => {
    const sideLock = new THREE.Mesh(
      track(createHairSpike(0.21, 0.042, 0.018)),
      hairMat
    );
    sideLock.position.set(side * 0.142, 0.075, 0.068);
    sideLock.rotation.set(-0.08, side * 0.24, side * 0.12);
    sideLock.castShadow = enableShadows;
    addOutline(sideLock, outlineMat, 1.032);
    hairGroup.add(sideLock);
  });

  // Dynamic spiky crown & back tufts for crisp anime silhouette
  const tufts = [
    { x: -0.06, y: 0.17, z: -0.03, rx: 0.9, ry: -0.4, rz: 0.4, len: 0.16, r: 0.048, c: -0.025 },
    { x: 0.05, y: 0.18, z: -0.02, rx: 1.05, ry: 0.3, rz: -0.35, len: 0.17, r: 0.048, c: -0.028 },
    { x: 0.0, y: 0.16, z: -0.1, rx: 1.45, ry: 0.0, rz: 0.05, len: 0.175, r: 0.052, c: -0.02 },
    { x: -0.11, y: 0.09, z: -0.11, rx: 0.78, ry: -0.85, rz: 0.22, len: 0.165, r: 0.046, c: -0.018 },
    { x: 0.11, y: 0.09, z: -0.11, rx: 0.78, ry: 0.85, rz: -0.22, len: 0.165, r: 0.046, c: -0.018 },
    { x: 0.0, y: -0.01, z: -0.145, rx: 0.45, ry: 0.0, rz: 0.0, len: 0.14, r: 0.052, c: -0.02 },
    { x: -0.08, y: -0.01, z: -0.135, rx: 0.45, ry: -0.35, rz: 0.14, len: 0.135, r: 0.048, c: -0.016 },
    { x: 0.08, y: -0.01, z: -0.135, rx: 0.45, ry: 0.35, rz: -0.14, len: 0.135, r: 0.048, c: -0.016 },
  ];
  tufts.forEach((t, idx) => {
    const spike = new THREE.Mesh(
      track(createHairSpike(t.len, t.r, t.c)),
      idx === 1 ? hairHighlightMat : hairMat
    );
    spike.position.set(t.x, t.y, t.z);
    spike.rotation.set(t.rx, t.ry, t.rz);
    spike.castShadow = enableShadows;
    addOutline(spike, outlineMat, 1.03);
    hairGroup.add(spike);
  });

  // Subtle ahoge (signature anime top hair curl)
  const ahoge = new THREE.Mesh(
    track(createHairSpike(0.11, 0.024, 0.048)),
    hairHighlightMat
  );
  ahoge.position.set(0.01, 0.195, 0.03);
  ahoge.rotation.set(2.45, 0.35, -0.32);
  hairGroup.add(ahoge);

  // ==================== ARMS (Left & Right Articulated) ====================
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.192, 0.34, 0);
    chest.add(shoulder);

    // Hoodie shoulder cap
    const cap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.056, 14, 12)),
      hoodieMat
    );
    cap.castShadow = enableShadows;
    addOutline(cap, outlineMat, 1.04);
    shoulder.add(cap);

    // Upper sleeve
    const upperArm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.052, 0.046, 0.255, 14)),
      hoodieMat
    );
    upperArm.position.y = -0.128;
    upperArm.castShadow = enableShadows;
    addOutline(upperArm, outlineMat, 1.04);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.255, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.045, 12, 10)),
      hoodieMat
    );
    elbow.add(elbowJoint);

    // Forearm sleeve
    const forearm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.045, 0.037, 0.22, 14)),
      hoodieMat
    );
    forearm.position.y = -0.11;
    forearm.castShadow = enableShadows;
    addOutline(forearm, outlineMat, 1.04);
    elbow.add(forearm);

    // Ribbed cuff
    const cuff = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.039, 0.034, 0.036, 12)),
      hoodieDarkMat
    );
    cuff.position.y = -0.215;
    elbow.add(cuff);

    // Articulated stylized hand
    const hand = new THREE.Group();
    hand.position.set(0, -0.245, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.056, 0.068, 0.028)),
      skinMat
    );
    palm.position.y = -0.028;
    palm.castShadow = enableShadows;
    addOutline(palm, outlineMat, 1.05);
    hand.add(palm);

    const thumb = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.011, 0.028, 4, 6)),
      skinMat
    );
    thumb.position.set(-side * 0.032, -0.018, 0.012);
    thumb.rotation.z = side * 0.42;
    hand.add(thumb);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // ==================== LEGS (Exact Standing & Sitting Math) ====================
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.076, -0.005, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.064, 0.054, CHARACTER_DIMS.THIGH_LEN, 16)),
      pantsMat
    );
    thigh.position.y = -CHARACTER_DIMS.THIGH_LEN / 2;
    thigh.castShadow = enableShadows;
    thigh.receiveShadow = true;
    addOutline(thigh, outlineMat, 1.032);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -CHARACTER_DIMS.THIGH_LEN, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.053, 12, 10)),
      pantsMat
    );
    knee.add(kneeCap);

    const calf = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.052, 0.041, CHARACTER_DIMS.CALF_LEN, 16)),
      pantsMat
    );
    calf.position.y = -CHARACTER_DIMS.CALF_LEN / 2;
    calf.castShadow = enableShadows;
    calf.receiveShadow = true;
    addOutline(calf, outlineMat, 1.032);
    knee.add(calf);

    // Rolled ankle cuff
    const ankleCuff = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.046, 0.046, 0.032, 14)),
      track(new THREE.MeshToonMaterial({ color: 0x3b484d, gradientMap }))
    );
    ankleCuff.position.y = -CHARACTER_DIMS.CALF_LEN + 0.025;
    knee.add(ankleCuff);

    // Clean white-and-sage sneaker grounded at exact local y = -FOOT_SOLE
    const foot = new THREE.Group();
    foot.position.set(0, -CHARACTER_DIMS.CALF_LEN, 0);
    knee.add(foot);

    // Dark outsole bottom sits at y = -0.075
    const sole = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.092, 0.024, 0.198)),
      shoeSoleMat
    );
    sole.position.set(0, -0.063, 0.038);
    sole.castShadow = enableShadows;
    sole.receiveShadow = true;
    foot.add(sole);

    // Sneaker upper body
    const upper = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.086, 0.054, 0.184)),
      shoeWhiteMat
    );
    upper.position.set(0, -0.028, 0.034);
    upper.castShadow = enableShadows;
    addOutline(upper, outlineMat, 1.04);
    foot.add(upper);

    // Rounded toe cap
    const toe = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.043, 12, 10)),
      shoeWhiteMat
    );
    toe.scale.set(1.0, 0.65, 1.1);
    toe.position.set(0, -0.032, 0.112);
    foot.add(toe);

    // Sage-green side stripe accent
    const stripe = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.091, 0.018, 0.095)),
      shoeAccentMat
    );
    stripe.position.set(0, -0.026, 0.032);
    foot.add(stripe);

    return { hip, knee, foot };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    body,
    hips,
    spine,
    chest,
    head: headPivot,
    hairGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftHand: leftArm.hand,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightHand: rightArm.hand,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftFoot: leftLeg.foot,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightFoot: rightLeg.foot,
    shadowDisc,
    setBlink: faceAsset.setBlink,
    dispose,
  };
}
