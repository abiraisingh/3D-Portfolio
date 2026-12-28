import * as THREE from 'three';
import {
  createAnimeFaceTexture,
  createContactShadowTexture,
  createKeyboardTexture,
  createLaptopScreenTexture,
  createToonGradientMap,
} from './textures';

export interface FormalBoyRig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  hairGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftHand: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightHand: THREE.Group;
  laptopPivot: THREE.Group;
  screenMaterial: THREE.MeshStandardMaterial;
  update: (time: number, lookYaw: number, lookPitch: number) => void;
  dispose: () => void;
}

function addOutline(mesh: THREE.Mesh, outlineMat: THREE.Material, scale = 1.028) {
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(scale);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
}

function createHairSpike(length: number, radius: number, curveAmount: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, length, 8, 5);
  geo.translate(0, -length * 0.42, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, -y / length));
    pos.setX(i, x * (1.28 - t * 0.25));
    pos.setZ(i, z * 0.62 + curveAmount * t * t);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

export function createFormalBoy(
  maxAnisotropy: number,
  enableShadows: boolean
): FormalBoyRig {
  const root = new THREE.Group();
  root.name = 'formal-anime-boy';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const gradientMap = track(createToonGradientMap());
  const faceAsset = createAnimeFaceTexture(maxAnisotropy);
  track(faceAsset.texture);
  const keyTex = track(createKeyboardTexture(maxAnisotropy));
  const screenAsset = createLaptopScreenTexture(maxAnisotropy);
  track(screenAsset.texture);
  const shadowTex = track(createContactShadowTexture());

  const outlineMat = track(
    new THREE.MeshBasicMaterial({ color: 0x18221e, side: THREE.BackSide })
  );
  const skinMat = track(new THREE.MeshToonMaterial({ color: 0xf8dfcb, gradientMap }));
  const faceMat = track(new THREE.MeshToonMaterial({ map: faceAsset.texture, gradientMap }));
  const hairMat = track(new THREE.MeshToonMaterial({ color: 0x202724, gradientMap }));
  const hairHighlightMat = track(new THREE.MeshToonMaterial({ color: 0x33403a, gradientMap }));

  // Crisp executive formalwear materials
  const blazerMat = track(new THREE.MeshToonMaterial({ color: 0x1b2d3c, gradientMap })); // Tailored navy-charcoal suit
  const blazerDarkMat = track(new THREE.MeshToonMaterial({ color: 0x14222e, gradientMap }));
  const shirtMat = track(new THREE.MeshToonMaterial({ color: 0xfafcfa, gradientMap }));
  const tieMat = track(new THREE.MeshToonMaterial({ color: 0x166534, gradientMap })); // Signature forest-emerald silk tie
  const pantsMat = track(new THREE.MeshToonMaterial({ color: 0x19252e, gradientMap }));
  const leatherMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2a1f18, roughness: 0.28, metalness: 0.14 })
  );
  const silverMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd7dde0, roughness: 0.22, metalness: 0.88 })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd0af6a, roughness: 0.26, metalness: 0.88 })
  );

  // Soft contact shadow directly under leather shoes
  const shadowDisc = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.1, 1.1)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    )
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.005;
  root.add(shadowDisc);

  // ==================== HIPS / PELVIS ====================
  const hips = new THREE.Group();
  hips.position.set(0, 0.87, 0);
  root.add(hips);

  const pelvis = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.118, 0.122, 0.135, 18)),
    pantsMat
  );
  pelvis.scale.set(1.08, 1, 0.78);
  pelvis.position.y = 0.02;
  pelvis.castShadow = enableShadows;
  addOutline(pelvis, outlineMat, 1.028);
  hips.add(pelvis);

  // Leather belt & silver buckle
  const belt = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.125, 0.125, 0.032, 20)),
    leatherMat
  );
  belt.scale.set(1.07, 1, 0.79);
  belt.position.y = 0.068;
  hips.add(belt);

  const buckle = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.044, 0.036, 0.016)),
    silverMat
  );
  buckle.position.set(0, 0.068, 0.1);
  hips.add(buckle);

  // ==================== SPINE & TAILORED BLAZER TORSO ====================
  const spine = new THREE.Group();
  spine.position.set(0, 0.072, 0);
  hips.add(spine);

  // Inner tailored blazer jacket body
  const torsoGeo = track(new THREE.CylinderGeometry(0.15, 0.124, 0.39, 20));
  torsoGeo.scale(1.08, 1, 0.77);
  const torso = new THREE.Mesh(torsoGeo, blazerMat);
  torso.position.y = 0.2;
  torso.castShadow = enableShadows;
  torso.receiveShadow = true;
  addOutline(torso, outlineMat, 1.028);
  spine.add(torso);

  // Blazer lower coat skirt flare slightly over hips
  const skirtGeo = track(new THREE.CylinderGeometry(0.128, 0.144, 0.145, 20));
  skirtGeo.scale(1.09, 1, 0.8);
  const skirt = new THREE.Mesh(skirtGeo, blazerMat);
  skirt.position.y = -0.028;
  skirt.castShadow = enableShadows;
  addOutline(skirt, outlineMat, 1.025);
  spine.add(skirt);

  // Crisp white collared dress shirt V front panel
  const shirtFrontShape = new THREE.Shape();
  shirtFrontShape.moveTo(-0.072, 0.14);
  shirtFrontShape.lineTo(0.072, 0.14);
  shirtFrontShape.lineTo(0.016, -0.14);
  shirtFrontShape.lineTo(-0.016, -0.14);
  shirtFrontShape.closePath();
  const shirtPanelGeo = track(
    new THREE.ExtrudeGeometry(shirtFrontShape, { depth: 0.012, bevelEnabled: false })
  );
  const shirtPanel = new THREE.Mesh(shirtPanelGeo, shirtMat);
  shirtPanel.position.set(0, 0.272, 0.104);
  spine.add(shirtPanel);

  // Tailored notched lapels framing the shirt V
  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.048, 0.24, 0.022)),
      blazerDarkMat
    );
    lapel.position.set(side * 0.06, 0.268, 0.106);
    lapel.rotation.z = side * -0.25;
    lapel.rotation.y = side * 0.14;
    spine.add(lapel);
  });

  // Emerald silk necktie knot + blade + subtle silver tie bar
  const tieKnot = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.032, 0.032, 0.024)),
    tieMat
  );
  tieKnot.position.set(0, 0.365, 0.118);
  spine.add(tieKnot);

  const tieShape = new THREE.Shape();
  tieShape.moveTo(-0.013, 0);
  tieShape.lineTo(0.013, 0);
  tieShape.lineTo(0.022, -0.2);
  tieShape.lineTo(0, -0.232);
  tieShape.lineTo(-0.022, -0.2);
  tieShape.closePath();
  const tieBlade = new THREE.Mesh(
    track(new THREE.ExtrudeGeometry(tieShape, { depth: 0.008, bevelEnabled: false })),
    tieMat
  );
  tieBlade.position.set(0, 0.352, 0.118);
  spine.add(tieBlade);

  const tieClip = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.038, 0.006, 0.01)),
    silverMat
  );
  tieClip.position.set(0, 0.252, 0.128);
  spine.add(tieClip);

  // White shirt collar band
  const collar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.072, 0.08, 0.056, 18)),
    shirtMat
  );
  collar.position.set(0, 0.388, 0.008);
  spine.add(collar);

  // Subtle pocket square on left chest
  const pocketSq = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.04, 0.018, 0.01)),
    shirtMat
  );
  pocketSq.position.set(0.086, 0.278, 0.104);
  pocketSq.rotation.z = 0.08;
  spine.add(pocketSq);

  // Blazer front button
  const btn = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 12)),
    brassMat
  );
  btn.rotation.x = Math.PI / 2;
  btn.position.set(0, 0.11, 0.115);
  spine.add(btn);

  // ==================== NECK & HEAD ====================
  const head = new THREE.Group();
  head.position.set(0, 0.415, 0);
  spine.add(head);

  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.048, 0.054, 0.095, 16)),
    skinMat
  );
  neck.position.y = 0.04;
  head.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.195, 0.012);
  head.add(headPivot);

  const craniumGeo = track(new THREE.SphereGeometry(0.162, 28, 24));
  const cPos = craniumGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    let nx = x * 0.96;
    const ny = y * 1.03;
    let nz = z * 0.98;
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

  // Curved anime face patch strictly facing +Z
  const patchGeo = track(new THREE.PlaneGeometry(0.235, 0.215, 16, 16));
  const pPos = patchGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    const r = Math.sqrt(px * px * 0.88 + py * py * 0.72);
    const domeZ = Math.sqrt(Math.max(0.001, 0.168 * 0.168 - r * r * 0.92));
    const chinFactor = py < -0.02 ? 1 - Math.min(1, (-py - 0.02) / 0.1) * 0.16 : 1;
    pPos.setXYZ(i, px * chinFactor, py, domeZ - 0.002);
  }
  patchGeo.computeVertexNormals();
  const facePatch = new THREE.Mesh(patchGeo, faceMat);
  facePatch.position.set(0, -0.004, 0.0);
  headPivot.add(facePatch);

  [-0.15, 0.15].forEach((ex) => {
    const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 12, 10)), skinMat);
    ear.scale.set(0.55, 1.0, 0.82);
    ear.position.set(ex, -0.015, -0.006);
    addOutline(ear, outlineMat, 1.05);
    headPivot.add(ear);
  });

  // Layered spiky anime hair (neatly styled above eyes)
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.016, -0.006);
  headPivot.add(hairGroup);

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

  const hairBack = new THREE.Mesh(track(new THREE.SphereGeometry(0.162, 20, 16)), hairMat);
  hairBack.scale.set(0.98, 0.94, 0.92);
  hairBack.position.set(0, -0.01, -0.055);
  hairBack.castShadow = enableShadows;
  addOutline(hairBack, outlineMat, 1.03);
  hairGroup.add(hairBack);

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

  [-1, 1].forEach((side) => {
    const sideLock = new THREE.Mesh(track(createHairSpike(0.21, 0.042, 0.018)), hairMat);
    sideLock.position.set(side * 0.142, 0.075, 0.068);
    sideLock.rotation.set(-0.08, side * 0.24, side * 0.12);
    sideLock.castShadow = enableShadows;
    addOutline(sideLock, outlineMat, 1.032);
    hairGroup.add(sideLock);
  });

  const tufts = [
    { x: -0.06, y: 0.17, z: -0.03, rx: 0.9, ry: -0.4, rz: 0.4, len: 0.16, r: 0.048, c: -0.025 },
    { x: 0.05, y: 0.18, z: -0.02, rx: 1.05, ry: 0.3, rz: -0.35, len: 0.17, r: 0.048, c: -0.028 },
    { x: 0.0, y: 0.16, z: -0.1, rx: 1.45, ry: 0.0, rz: 0.05, len: 0.175, r: 0.052, c: -0.02 },
    { x: -0.11, y: 0.09, z: -0.11, rx: 0.78, ry: -0.85, rz: 0.22, len: 0.165, r: 0.046, c: -0.018 },
    { x: 0.11, y: 0.09, z: -0.11, rx: 0.78, ry: 0.85, rz: -0.22, len: 0.165, r: 0.046, c: -0.018 },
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

  // ==================== ARMS (Tailored Suit Sleeves + Shirt Cuff + Watch) ====================
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.195, 0.34, 0);
    spine.add(shoulder);

    const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 14, 12)), blazerMat);
    cap.castShadow = enableShadows;
    addOutline(cap, outlineMat, 1.04);
    shoulder.add(cap);

    const upperArm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.051, 0.044, 0.255, 14)),
      blazerMat
    );
    upperArm.position.y = -0.128;
    upperArm.castShadow = enableShadows;
    addOutline(upperArm, outlineMat, 1.04);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.255, 0);
    shoulder.add(elbow);

    elbow.add(new THREE.Mesh(track(new THREE.SphereGeometry(0.043, 12, 10)), blazerMat));

    const forearm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.043, 0.036, 0.21, 14)),
      blazerMat
    );
    forearm.position.y = -0.105;
    forearm.castShadow = enableShadows;
    addOutline(forearm, outlineMat, 1.04);
    elbow.add(forearm);

    // Crisp white shirt cuff peeking cleanly out of blazer sleeve
    const cuff = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.034, 0.033, 0.028, 12)),
      shirtMat
    );
    cuff.position.y = -0.218;
    elbow.add(cuff);

    // Minimalist silver wristwatch on right wrist (viewer's left / character's right)
    if (side === 1) {
      const watchStrap = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 14)),
        leatherMat
      );
      watchStrap.position.y = -0.232;
      elbow.add(watchStrap);
      const watchFace = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 12)),
        silverMat
      );
      watchFace.rotation.x = Math.PI / 2;
      watchFace.position.set(0, -0.232, 0.036);
      elbow.add(watchFace);
    }

    const hand = new THREE.Group();
    hand.position.set(0, -0.245, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(track(new THREE.BoxGeometry(0.056, 0.068, 0.028)), skinMat);
    palm.position.y = -0.028;
    palm.castShadow = enableShadows;
    addOutline(palm, outlineMat, 1.05);
    hand.add(palm);

    const thumb = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.011, 0.028, 4, 6)), skinMat);
    thumb.position.set(-side * 0.032, -0.018, 0.012);
    thumb.rotation.z = side * 0.42;
    hand.add(thumb);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // ==================== LEGS (Tailored Dress Trousers & Leather Shoes) ====================
  const buildLeg = (side: -1 | 1, stanceYaw: number) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.078, -0.005, 0);
    hip.rotation.y = stanceYaw;
    hips.add(hip);

    const thigh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.062, 0.052, 0.39, 16)),
      pantsMat
    );
    thigh.position.y = -0.195;
    thigh.castShadow = enableShadows;
    thigh.receiveShadow = true;
    addOutline(thigh, outlineMat, 1.03);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.39, 0);
    hip.add(knee);

    knee.add(new THREE.Mesh(track(new THREE.SphereGeometry(0.05, 12, 10)), pantsMat));

    const calf = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.05, 0.039, 0.405, 16)),
      pantsMat
    );
    calf.position.y = -0.2025;
    calf.castShadow = enableShadows;
    calf.receiveShadow = true;
    addOutline(calf, outlineMat, 1.03);
    knee.add(calf);

    // Polished leather dress shoe bottom-aligned at y = 0.000
    const foot = new THREE.Group();
    foot.position.set(0, -0.405, 0);
    knee.add(foot);

    const sole = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.088, 0.022, 0.21)),
      track(new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.7 }))
    );
    sole.position.set(0, -0.064, 0.044);
    sole.castShadow = enableShadows;
    foot.add(sole);

    const upper = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.082, 0.048, 0.194)),
      leatherMat
    );
    upper.position.set(0, -0.032, 0.04);
    upper.castShadow = enableShadows;
    addOutline(upper, outlineMat, 1.036);
    foot.add(upper);

    const toe = new THREE.Mesh(track(new THREE.SphereGeometry(0.04, 12, 10)), leatherMat);
    toe.scale.set(1.0, 0.58, 1.25);
    toe.position.set(0, -0.038, 0.125);
    foot.add(toe);
  };

  buildLeg(-1, -0.1);
  buildLeg(1, 0.12);

  // ==================== HELD OPEN LAPTOP (Supported cleanly in hands!) ====================
  const laptopPivot = new THREE.Group();
  laptopPivot.name = 'held-laptop';
  // Positioned right above left palm/forearm at natural executive waist-chest height
  laptopPivot.position.set(-0.075, 0.162, 0.35);
  laptopPivot.rotation.set(0.08, 0.38, -0.05);

  const baseShape = buildRoundedRectShape(0.35, 0.235, 0.012);
  const baseGeo = track(
    new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.011,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    })
  );
  baseGeo.rotateX(Math.PI / 2);
  const laptopBase = new THREE.Mesh(baseGeo, silverMat);
  laptopBase.position.y = 0.012;
  laptopBase.castShadow = enableShadows;
  laptopPivot.add(laptopBase);

  const kb = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.3, 0.12)),
    track(new THREE.MeshStandardMaterial({ map: keyTex, roughness: 0.65, metalness: 0.1 }))
  );
  kb.rotation.x = -Math.PI / 2;
  kb.position.set(0, 0.0155, -0.025);
  laptopPivot.add(kb);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.014, -0.114);
  lidGroup.rotation.x = -0.36; // Crisp open screen facing up toward him & partially glowing to camera

  const lidShape = buildRoundedRectShape(0.35, 0.228, 0.012);
  const lidGeo = track(
    new THREE.ExtrudeGeometry(lidShape, {
      depth: 0.007,
      bevelEnabled: true,
      bevelThickness: 0.0018,
      bevelSize: 0.0018,
      bevelSegments: 2,
    })
  );
  const lidBack = new THREE.Mesh(lidGeo, silverMat);
  lidBack.position.set(0, 0.116, -0.007);
  lidBack.castShadow = enableShadows;
  lidGroup.add(lidBack);

  const logoRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.014, 0.02, 24)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x166534,
        roughness: 0.35,
        metalness: 0.4,
        side: THREE.DoubleSide,
      })
    )
  );
  logoRing.position.set(0, 0.118, -0.0095);
  logoRing.rotation.y = Math.PI;
  lidGroup.add(logoRing);

  const bezel = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.336, 0.214)),
    track(new THREE.MeshStandardMaterial({ color: 0x111714, roughness: 0.35 }))
  );
  bezel.position.set(0, 0.116, 0.002);
  lidGroup.add(bezel);

  const screenMaterial = track(
    new THREE.MeshStandardMaterial({
      map: screenAsset.texture,
      emissiveMap: screenAsset.texture,
      emissive: new THREE.Color(0x9ff7c4),
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  const screenMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.314, 0.19)), screenMaterial);
  screenMesh.position.set(0, 0.118, 0.0026);
  lidGroup.add(screenMesh);

  laptopPivot.add(lidGroup);
  spine.add(laptopPivot);

  // ==================== POSE: CONFIDENT FORMAL STANCE HOLDING LAPTOP ====================
  let nextBlink = 2.2;
  let blinkProg = 0;

  const update = (time: number, lookYaw: number, lookPitch: number) => {
    const breath = Math.sin(time * 1.8);

    // Subtle poised breathing & calm weight sway
    spine.rotation.set(0.02 + breath * 0.012, Math.sin(time * 0.45) * 0.03, 0);
    hips.position.y = 0.87 + breath * 0.004;

    // Head tracks cursor softly with warm confident smile
    headPivot.rotation.set(
      0.03 + lookPitch * 0.08 + Math.sin(time * 0.9) * 0.018,
      lookYaw * 0.18,
      Math.sin(time * 0.55) * 0.015
    );
    hairGroup.position.y = 0.016 + breath * 0.002;

    // Left arm cradles/supports cleanly underneath the open laptop base
    leftArm.shoulder.rotation.set(-0.52, 0, 0.12);
    leftArm.elbow.rotation.set(-1.14, 0, 0.08);
    leftArm.hand.rotation.set(0.18, 0, 0.15);

    // Right arm gently poised typing/tapping cleanly above the laptop keyboard
    const tap = Math.sin(time * 4.5) * 0.028;
    rightArm.shoulder.rotation.set(-0.82, 0, -0.24);
    rightArm.elbow.rotation.set(-1.02 + tap, 0, -0.22);
    rightArm.hand.rotation.set(0.32 + tap * 1.2, 0, -0.1);

    // Subtle float breathing of laptop following cradle arm
    laptopPivot.position.y = 0.162 + breath * 0.004;
    screenMaterial.emissiveIntensity = 0.88 + Math.sin(time * 2.8) * 0.07;
    screenAsset.updateTyping(time, 0.85);

    // Natural eye blinking
    if (time >= nextBlink) {
      blinkProg = 0.001;
      nextBlink = time + 2.8 + (Math.sin(time * 1.3) * 0.5 + 0.5) * 2.4;
    }
    if (blinkProg > 0) {
      blinkProg += 0.14;
      faceAsset.setBlink(
        Math.max(0, Math.min(1, blinkProg < 0.5 ? blinkProg * 2 : (1 - blinkProg) * 2))
      );
      if (blinkProg >= 1) {
        blinkProg = 0;
        faceAsset.setBlink(0);
      }
    }
  };

  update(0, 0, 0);

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    hips,
    spine,
    head: headPivot,
    hairGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftHand: leftArm.hand,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightHand: rightArm.hand,
    laptopPivot,
    screenMaterial,
    update,
    dispose,
  };
}
