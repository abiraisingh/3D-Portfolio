import * as THREE from 'three';
import {
  createContactShadowTexture,
  createFabricTexture,
  createKeyboardTexture,
  createLaptopScreenTexture,
  createWoodTextures,
} from './textures';

export interface StudySetupHandle {
  group: THREE.Group;
  chair: THREE.Group;
  chairTop: THREE.Group; // Seat & backrest swivel/compress group
  laptopLid: THREE.Group;
  screenMaterial: THREE.MeshStandardMaterial;
  lampBulbMaterial: THREE.MeshStandardMaterial;
  lampLight: THREE.SpotLight;
  updateLaptopScreen: (time: number, typingIntensity: number) => void;
  setLampBoost: (enabled: boolean) => void;
  dispose: () => void;
}

export const DESK_TOP_Y = 0.68;
export const CHAIR_SEAT_TOP_Y = 0.43;
export const CHAIR_REST_Z_LOCAL = 0.56;
export const CHAIR_PULLOUT_Z_LOCAL = 0.80;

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

export function createStudySetup(maxAnisotropy: number, enableShadows: boolean): StudySetupHandle {
  const group = new THREE.Group();
  group.name = 'study-workspace';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const wood = createWoodTextures(maxAnisotropy);
  track(wood.map);
  track(wood.roughnessMap);

  const fabricTex = createFabricTexture('#3a5244', maxAnisotropy);
  track(fabricTex);

  const keyTex = createKeyboardTexture(maxAnisotropy);
  track(keyTex);

  const screenAsset = createLaptopScreenTexture(maxAnisotropy);
  track(screenAsset.texture);

  const shadowTex = createContactShadowTexture();
  track(shadowTex);

  // Materials (varied roughness & metalness between adjacent parts)
  const oakMat = track(
    new THREE.MeshStandardMaterial({
      map: wood.map,
      roughnessMap: wood.roughnessMap,
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  const darkSageMetal = track(
    new THREE.MeshStandardMaterial({
      color: 0x26352c,
      roughness: 0.42,
      metalness: 0.65,
    })
  );
  const brushedAlum = track(
    new THREE.MeshStandardMaterial({
      color: 0xd0d6d2,
      roughness: 0.24,
      metalness: 0.88,
    })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc9a86a,
      roughness: 0.28,
      metalness: 0.88,
    })
  );
  const lampSageMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b6e52,
      roughness: 0.36,
      metalness: 0.35,
    })
  );
  const ceramicWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4f6f3,
      roughness: 0.22,
      metalness: 0.04,
    })
  );
  const terracottaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb97c5c,
      roughness: 0.86,
      metalness: 0.0,
    })
  );
  const soilMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b2c22,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const foliageMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3c7d4d,
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const foliageLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5ca066,
      roughness: 0.64,
      metalness: 0.02,
    })
  );
  const deskMatFabric = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c3c33,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const chairFabricMat = track(
    new THREE.MeshStandardMaterial({
      map: fabricTex,
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const rubberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2421,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  // Soft contact shadow directly under desk & chair
  const floorShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.0, 2.4)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    )
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.set(0, 0.004, 0.25);
  group.add(floorShadow);

  // ==================== STUDY TABLE ====================
  const desk = new THREE.Group();
  desk.name = 'study-table';

  // Beveled oak tabletop (width 1.56, depth 0.78, thickness 0.044)
  const topShape = buildRoundedRectShape(1.56, 0.78, 0.032);
  const topGeo = track(
    new THREE.ExtrudeGeometry(topShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 3,
      curveSegments: 12,
    })
  );
  topGeo.rotateX(Math.PI / 2);
  // Normalize UVs smoothly onto tabletop surface so wood grain reads crisp
  const uv = topGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) + 0.8) / 1.6, (uv.getY(i) + 0.4) / 0.8);
  }
  const tabletop = new THREE.Mesh(topGeo, oakMat);
  tabletop.position.y = DESK_TOP_Y - 0.006;
  tabletop.castShadow = enableShadows;
  tabletop.receiveShadow = true;
  desk.add(tabletop);

  // Under-desk slim drawer / modesty apron with brass handle (generous knee clearance)
  const apronGeo = track(new THREE.BoxGeometry(1.18, 0.058, 0.56));
  const apron = new THREE.Mesh(apronGeo, darkSageMetal);
  apron.position.set(0, DESK_TOP_Y - 0.068, -0.02);
  apron.castShadow = enableShadows;
  apron.receiveShadow = true;
  desk.add(apron);

  // Right-side drawer front face + handle
  const drawerFrontGeo = track(new THREE.BoxGeometry(0.46, 0.048, 0.016));
  const drawerFront = new THREE.Mesh(drawerFrontGeo, oakMat);
  drawerFront.position.set(0.32, DESK_TOP_Y - 0.068, 0.268);
  desk.add(drawerFront);

  const handleBarGeo = track(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 12));
  handleBarGeo.rotateZ(Math.PI / 2);
  const handle = new THREE.Mesh(handleBarGeo, brassMat);
  handle.position.set(0.32, DESK_TOP_Y - 0.068, 0.29);
  desk.add(handle);

  // Minimalist A-frame steel legs + bottom floor feet grounded flush at y = 0
  const legH = DESK_TOP_Y - 0.044;
  const legTubeGeo = track(new THREE.BoxGeometry(0.042, legH, 0.042));
  const footGeo = track(new THREE.CylinderGeometry(0.026, 0.028, 0.016, 12));
  const crossGeo = track(new THREE.BoxGeometry(0.032, 0.032, 0.62));
  const backBeamGeo = track(new THREE.BoxGeometry(1.36, 0.036, 0.028));

  [-0.66, 0.66].forEach((lx) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(lx, 0, 0);

    // Front & back slanted steel uprights
    [-0.28, 0.28].forEach((lz, idx) => {
      const upright = new THREE.Mesh(legTubeGeo, darkSageMetal);
      upright.position.set(0, legH / 2 + 0.008, lz * 0.92);
      upright.rotation.x = idx === 0 ? -0.065 : 0.065;
      upright.castShadow = enableShadows;
      upright.receiveShadow = true;
      legGroup.add(upright);

      const foot = new THREE.Mesh(footGeo, rubberMat);
      foot.position.set(0, 0.008, lz);
      legGroup.add(foot);
    });

    // Side crossbar
    const sideBar = new THREE.Mesh(crossGeo, darkSageMetal);
    sideBar.position.set(0, 0.16, 0);
    legGroup.add(sideBar);

    desk.add(legGroup);
  });

  // Back horizontal stretcher bar for structural realism
  const backBeam = new THREE.Mesh(backBeamGeo, darkSageMetal);
  backBeam.position.set(0, 0.22, -0.24);
  backBeam.castShadow = enableShadows;
  desk.add(backBeam);

  // Desk mat under laptop & mouse
  const matShape = buildRoundedRectShape(0.84, 0.44, 0.02);
  const matGeo = track(
    new THREE.ExtrudeGeometry(matShape, { depth: 0.004, bevelEnabled: false })
  );
  matGeo.rotateX(Math.PI / 2);
  const deskMat = new THREE.Mesh(matGeo, deskMatFabric);
  deskMat.position.set(0.02, DESK_TOP_Y + 0.0045, 0.05);
  deskMat.receiveShadow = true;
  desk.add(deskMat);

  // ==================== LAPTOP ====================
  const laptop = new THREE.Group();
  laptop.name = 'laptop';
  laptop.position.set(0.0, DESK_TOP_Y + 0.005, 0.12);

  // Aluminum base chassis
  const baseShape = buildRoundedRectShape(0.36, 0.245, 0.012);
  const baseGeo = track(
    new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    })
  );
  baseGeo.rotateX(Math.PI / 2);
  const laptopBase = new THREE.Mesh(baseGeo, brushedAlum);
  laptopBase.position.y = 0.014;
  laptopBase.castShadow = enableShadows;
  laptopBase.receiveShadow = true;
  laptop.add(laptopBase);

  // Keyboard texture recess
  const kbGeo = track(new THREE.PlaneGeometry(0.31, 0.125));
  const kbMat = track(
    new THREE.MeshStandardMaterial({
      map: keyTex,
      roughness: 0.65,
      metalness: 0.12,
    })
  );
  const kb = new THREE.Mesh(kbGeo, kbMat);
  kb.rotation.x = -Math.PI / 2;
  kb.position.set(0, 0.0168, -0.028);
  laptop.add(kb);

  // Trackpad
  const tpGeo = track(new THREE.PlaneGeometry(0.115, 0.07));
  const tpMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xbac2be,
      roughness: 0.28,
      metalness: 0.72,
    })
  );
  const trackpad = new THREE.Mesh(tpGeo, tpMat);
  trackpad.rotation.x = -Math.PI / 2;
  trackpad.position.set(0, 0.0167, 0.078);
  laptop.add(trackpad);

  // Hinge cylinder
  const hingeGeo = track(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 12));
  hingeGeo.rotateZ(Math.PI / 2);
  const hinge = new THREE.Mesh(hingeGeo, darkSageMetal);
  hinge.position.set(0, 0.014, -0.118);
  laptop.add(hinge);

  // Hinged lid tilted back toward viewer slightly (user sits at +Z local)
  const laptopLid = new THREE.Group();
  laptopLid.position.set(0, 0.014, -0.118);
  laptopLid.rotation.x = -0.34; // Open ~110°

  const lidShape = buildRoundedRectShape(0.36, 0.235, 0.012);
  const lidGeo = track(
    new THREE.ExtrudeGeometry(lidShape, {
      depth: 0.007,
      bevelEnabled: true,
      bevelThickness: 0.0018,
      bevelSize: 0.0018,
      bevelSegments: 2,
    })
  );
  const lidBack = new THREE.Mesh(lidGeo, brushedAlum);
  lidBack.position.set(0, 0.12, -0.007);
  lidBack.castShadow = enableShadows;
  laptopLid.add(lidBack);

  // Minimal geometric logo badge on aluminum lid back
  const logoRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.014, 0.02, 24)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x3b6e52,
        roughness: 0.35,
        metalness: 0.4,
        side: THREE.DoubleSide,
      })
    )
  );
  logoRing.position.set(0, 0.122, -0.0095);
  logoRing.rotation.y = Math.PI;
  laptopLid.add(logoRing);

  // Dark screen bezel
  const bezel = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.346, 0.222)),
    track(new THREE.MeshStandardMaterial({ color: 0x111714, roughness: 0.38, metalness: 0.2 }))
  );
  bezel.position.set(0, 0.12, 0.0021);
  laptopLid.add(bezel);

  // Glowing animated IDE display
  const screenMaterial = track(
    new THREE.MeshStandardMaterial({
      map: screenAsset.texture,
      emissiveMap: screenAsset.texture,
      emissive: new THREE.Color(0x9ff7c4),
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.05,
    })
  );
  const screenMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.324, 0.198)),
    screenMaterial
  );
  screenMesh.position.set(0, 0.122, 0.0026);
  laptopLid.add(screenMesh);

  laptop.add(laptopLid);
  desk.add(laptop);

  // Wireless mouse beside laptop
  const mouseGroup = new THREE.Group();
  mouseGroup.position.set(0.28, DESK_TOP_Y + 0.005, 0.09);
  const mouseBody = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.032, 16, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0xeef2ee, roughness: 0.35, metalness: 0.1 }))
  );
  mouseBody.scale.set(0.82, 0.48, 1.32);
  mouseBody.position.y = 0.012;
  mouseBody.castShadow = enableShadows;
  mouseGroup.add(mouseBody);
  const wheel = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.005, 0.005, 0.008, 10)),
    darkSageMetal
  );
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.025, -0.016);
  mouseGroup.add(wheel);
  desk.add(mouseGroup);

  // ==================== ARTICULATED STUDY LAMP ====================
  const lamp = new THREE.Group();
  lamp.name = 'study-lamp';
  lamp.position.set(-0.54, DESK_TOP_Y, -0.18);
  lamp.rotation.y = 0.58; // Angled warmly toward laptop

  // Weighted base
  const lampBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.105, 0.026, 28)),
    lampSageMat
  );
  lampBase.position.y = 0.013;
  lampBase.castShadow = enableShadows;
  lampBase.receiveShadow = true;
  lamp.add(lampBase);

  // Brass stem collar
  const collar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.02, 0.026, 0.032, 16)),
    brassMat
  );
  collar.position.y = 0.038;
  lamp.add(collar);

  // Twin lower arms
  const lowerArmGroup = new THREE.Group();
  lowerArmGroup.position.set(0, 0.048, 0);
  lowerArmGroup.rotation.z = 0.34;
  const lowerRodGeo = track(new THREE.CylinderGeometry(0.007, 0.007, 0.28, 10));
  [-0.012, 0.012].forEach((oz) => {
    const rod = new THREE.Mesh(lowerRodGeo, brushedAlum);
    rod.position.set(0, 0.14, oz);
    rod.castShadow = enableShadows;
    lowerArmGroup.add(rod);
  });

  // Elbow knuckle
  const knuckle = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 14)),
    brassMat
  );
  knuckle.rotation.x = Math.PI / 2;
  knuckle.position.set(0, 0.28, 0);
  lowerArmGroup.add(knuckle);

  // Upper arm
  const upperArmGroup = new THREE.Group();
  upperArmGroup.position.set(0, 0.28, 0);
  upperArmGroup.rotation.z = -1.18;
  const upperRod = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.0085, 0.0085, 0.27, 10)),
    brushedAlum
  );
  upperRod.position.set(0, 0.135, 0);
  upperRod.castShadow = enableShadows;
  upperArmGroup.add(upperRod);

  // Dome cone lampshade at tip
  const shadeGroup = new THREE.Group();
  shadeGroup.position.set(0, 0.27, 0);
  shadeGroup.rotation.z = 0.65;

  const shadeCap = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.036, 0.038, 20)),
    brassMat
  );
  shadeCap.position.y = 0.02;
  shadeGroup.add(shadeCap);

  const shadePoints = [
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.068, -0.026),
    new THREE.Vector2(0.098, -0.088),
    new THREE.Vector2(0.104, -0.102),
  ];
  const shadeGeo = track(new THREE.LatheGeometry(shadePoints, 28));
  const shadeOuterMat = lampSageMat.clone();
  shadeOuterMat.side = THREE.DoubleSide;
  track(shadeOuterMat);
  const shade = new THREE.Mesh(shadeGeo, shadeOuterMat);
  shade.castShadow = enableShadows;
  shadeGroup.add(shade);

  // Warm glowing inner bulb
  const lampBulbMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: new THREE.Color(0xffc978),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );
  const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.034, 16, 12)), lampBulbMaterial);
  bulb.position.y = -0.048;
  shadeGroup.add(bulb);

  upperArmGroup.add(shadeGroup);
  lowerArmGroup.add(upperArmGroup);
  lamp.add(lowerArmGroup);

  // Warm SpotLight casting cozy desk pool
  const lampLight = new THREE.SpotLight(0xffe1b0, 3.6, 2.8, Math.PI / 3.4, 0.72, 1.5);
  lampLight.position.set(0.28, 0.44, 0);
  lampLight.target.position.set(0.45, 0, 0.14);
  lamp.add(lampLight);
  lamp.add(lampLight.target);

  desk.add(lamp);

  // ==================== DESK PROPS (Warm lived-in accents) ====================
  // Ceramic coffee mug + saucer
  const mugGroup = new THREE.Group();
  mugGroup.position.set(0.48, DESK_TOP_Y, 0.12);
  const saucer = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.062, 0.046, 0.012, 22)),
    ceramicWhiteMat
  );
  saucer.position.y = 0.006;
  mugGroup.add(saucer);
  const mug = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.036, 0.033, 0.076, 20)),
    ceramicWhiteMat
  );
  mug.position.y = 0.048;
  mug.castShadow = enableShadows;
  mugGroup.add(mug);
  const coffee = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.032, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0x3f2414, roughness: 0.18 }))
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.082;
  mugGroup.add(coffee);
  const mugHandle = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.022, 0.0055, 8, 16, Math.PI)),
    ceramicWhiteMat
  );
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.035, 0.05, 0);
  mugGroup.add(mugHandle);
  desk.add(mugGroup);

  // Stacked hardcover books on far right corner
  const booksGroup = new THREE.Group();
  booksGroup.position.set(0.54, DESK_TOP_Y, -0.18);
  const bookSpecs = [
    { w: 0.21, h: 0.028, d: 0.26, c: 0x2d5a42, ry: 0.08 },
    { w: 0.19, h: 0.024, d: 0.24, c: 0xe6ebe6, ry: -0.1 },
    { w: 0.17, h: 0.022, d: 0.22, c: 0x6c8d77, ry: 0.14 },
  ];
  let stackY = 0;
  bookSpecs.forEach((b) => {
    const bMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(b.w, b.h, b.d)),
      track(new THREE.MeshStandardMaterial({ color: b.c, roughness: 0.78 }))
    );
    bMesh.position.y = stackY + b.h / 2;
    bMesh.rotation.y = b.ry;
    bMesh.castShadow = enableShadows;
    bMesh.receiveShadow = true;
    booksGroup.add(bMesh);
    stackY += b.h;
  });
  desk.add(booksGroup);

  // Small potted succulent on top of books
  const potGroup = new THREE.Group();
  potGroup.position.set(0.54, DESK_TOP_Y + stackY, -0.18);
  const pot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.052, 0.038, 0.072, 18)),
    terracottaMat
  );
  pot.position.y = 0.036;
  pot.castShadow = enableShadows;
  potGroup.add(pot);
  const soil = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 16)), soilMat);
  soil.position.y = 0.068;
  potGroup.add(soil);
  // Rosette succulent leaves
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.018, 0.058, 6)),
      i % 2 === 0 ? foliageMat : foliageLightMat
    );
    leaf.position.set(Math.cos(angle) * 0.024, 0.092, Math.sin(angle) * 0.024);
    leaf.rotation.z = -Math.cos(angle) * 0.65;
    leaf.rotation.x = Math.sin(angle) * 0.65;
    potGroup.add(leaf);
  }
  const centerLeaf = new THREE.Mesh(track(new THREE.ConeGeometry(0.015, 0.052, 6)), foliageLightMat);
  centerLeaf.position.y = 0.098;
  potGroup.add(centerLeaf);
  desk.add(potGroup);

  // Small ceramic pen holder beside lamp
  const cup = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.036, 0.032, 0.088, 16)),
    ceramicWhiteMat
  );
  cup.position.set(-0.36, DESK_TOP_Y + 0.044, -0.22);
  cup.castShadow = enableShadows;
  desk.add(cup);
  [
    { c: 0x2f6848, rx: 0.14, rz: 0.16, ox: -0.008 },
    { c: 0x1e2823, rx: -0.1, rz: -0.15, ox: 0.008 },
  ].forEach((p) => {
    const pen = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.0042, 0.0042, 0.135, 8)),
      track(new THREE.MeshStandardMaterial({ color: p.c, roughness: 0.4 }))
    );
    pen.position.set(-0.36 + p.ox, DESK_TOP_Y + 0.078, -0.22);
    pen.rotation.set(p.rx, 0, p.rz);
    desk.add(pen);
  });

  group.add(desk);

  // ==================== ERGONOMIC STUDY CHAIR ====================
  const chair = new THREE.Group();
  chair.name = 'study-chair';
  chair.position.set(0.0, 0, CHAIR_PULLOUT_Z_LOCAL);

  // 5-star brushed aluminum caster base
  const starBase = new THREE.Group();
  const hub = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.04, 0.044, 0.068, 18)),
    darkSageMetal
  );
  hub.position.y = 0.082;
  starBase.add(hub);

  const armGeo = track(new THREE.BoxGeometry(0.03, 0.022, 0.28));
  const casterGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 0.026, 12));
  casterGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.rotation.y = ang;
    const strut = new THREE.Mesh(armGeo, brushedAlum);
    strut.position.set(0, 0.068, 0.13);
    strut.rotation.x = 0.1;
    strut.castShadow = enableShadows;
    arm.add(strut);

    const wheelMesh = new THREE.Mesh(casterGeo, rubberMat);
    wheelMesh.position.set(0, 0.022, 0.255);
    arm.add(wheelMesh);
    starBase.add(arm);
  }
  chair.add(starBase);

  // Hydraulic gas cylinder stem
  const piston = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.024, 0.028, 0.26, 16)),
    darkSageMetal
  );
  piston.position.y = 0.23;
  chair.add(piston);

  // Swiveling/compressible upper seat & backrest group
  const chairTop = new THREE.Group();
  chairTop.position.set(0, 0.36, 0);

  // Seat base bracket
  const mech = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.22, 0.035, 0.22)),
    darkSageMetal
  );
  chairTop.add(mech);

  // Rounded cushioned seat pad (top surface sits at CHAIR_SEAT_TOP_Y = 0.43 when chairTop.y = 0.36)
  const seatShape = buildRoundedRectShape(0.46, 0.44, 0.09);
  const seatGeo = track(
    new THREE.ExtrudeGeometry(seatShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 4,
    })
  );
  seatGeo.rotateX(Math.PI / 2);
  const seatPad = new THREE.Mesh(seatGeo, chairFabricMat);
  seatPad.position.set(0, 0.056, 0);
  seatPad.castShadow = enableShadows;
  seatPad.receiveShadow = true;
  chairTop.add(seatPad);

  // Curved backrest support spine
  const spineBar = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.068, 0.36, 0.026)),
    darkSageMetal
  );
  spineBar.position.set(0, 0.2, 0.215);
  spineBar.rotation.x = 0.16;
  spineBar.castShadow = enableShadows;
  chairTop.add(spineBar);

  // Ergonomic curved sage-green backrest pad
  const backShape = buildRoundedRectShape(0.43, 0.46, 0.1);
  const backGeo = track(
    new THREE.ExtrudeGeometry(backShape, {
      depth: 0.038,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
    })
  );
  const backPad = new THREE.Mesh(backGeo, chairFabricMat);
  backPad.position.set(0, 0.37, 0.2);
  backPad.rotation.x = 0.14;
  backPad.castShadow = enableShadows;
  backPad.receiveShadow = true;
  chairTop.add(backPad);

  // T-shaped padded armrests
  [-0.255, 0.255].forEach((ax) => {
    const post = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.024, 0.18, 0.032)),
      darkSageMetal
    );
    post.position.set(ax, 0.13, 0.02);
    chairTop.add(post);

    const armRest = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.062, 0.022, 0.24)),
      rubberMat
    );
    armRest.position.set(ax, 0.225, 0.0);
    armRest.castShadow = enableShadows;
    chairTop.add(armRest);
  });

  chair.add(chairTop);
  group.add(chair);

  // ==================== TALL STUDIO FLOOR PLANT (Far right green accent) ====================
  const floorPlant = new THREE.Group();
  floorPlant.name = 'studio-floor-plant';
  floorPlant.position.set(1.18, 0, -0.58);

  const floorPot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.18, 0.13, 0.32, 24)),
    ceramicWhiteMat
  );
  floorPot.position.y = 0.16;
  floorPot.castShadow = enableShadows;
  floorPot.receiveShadow = true;
  floorPlant.add(floorPot);

  const potSoil = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.168, 0.168, 0.02, 20)),
    soilMat
  );
  potSoil.position.y = 0.31;
  floorPlant.add(potSoil);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.14, 0.08, 0.16, 0.28, 0, 0.42);
  leafShape.bezierCurveTo(-0.16, 0.28, -0.14, 0.08, 0, 0);
  const bigLeafGeo = track(
    new THREE.ExtrudeGeometry(leafShape, { depth: 0.008, bevelEnabled: false, curveSegments: 10 })
  );
  bigLeafGeo.rotateX(Math.PI / 2);

  const plantLeaves = [
    { h: 0.48, ry: 0.2, rx: -0.45, s: 1.0, light: false },
    { h: 0.62, ry: 1.35, rx: -0.35, s: 0.92, light: true },
    { h: 0.72, ry: 2.55, rx: -0.42, s: 1.08, light: false },
    { h: 0.56, ry: 3.7, rx: -0.52, s: 0.88, light: true },
    { h: 0.82, ry: 4.85, rx: -0.28, s: 0.95, light: true },
    { h: 0.42, ry: 5.5, rx: -0.58, s: 0.82, light: false },
  ];
  plantLeaves.forEach((cfg) => {
    const stemGroup = new THREE.Group();
    stemGroup.rotation.y = cfg.ry;
    const stem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.01, 0.014, cfg.h, 8)),
      foliageMat
    );
    stem.position.set(0, 0.3 + cfg.h * 0.48, 0.06);
    stem.rotation.x = 0.22;
    stemGroup.add(stem);

    const blade = new THREE.Mesh(bigLeafGeo, cfg.light ? foliageLightMat : foliageMat);
    blade.position.set(0, 0.3 + cfg.h * 0.92, 0.14);
    blade.rotation.x = cfg.rx;
    blade.scale.setScalar(cfg.s);
    blade.castShadow = enableShadows;
    stemGroup.add(blade);
    floorPlant.add(stemGroup);
  });
  group.add(floorPlant);

  const setLampBoost = (enabled: boolean) => {
    lampLight.intensity = enabled ? 5.2 : 2.2;
    lampBulbMaterial.emissiveIntensity = enabled ? 2.6 : 1.1;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    chair,
    chairTop,
    laptopLid,
    screenMaterial,
    lampBulbMaterial,
    lampLight,
    updateLaptopScreen: screenAsset.updateTyping,
    setLampBoost,
    dispose,
  };
}
