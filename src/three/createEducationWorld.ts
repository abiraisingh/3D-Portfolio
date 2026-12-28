import * as THREE from 'three';
import { createToonGradientMap } from './textures';

export interface EducationWorldHandle {
  group: THREE.Group;
  flagMesh: THREE.Mesh;
  leafParticles: THREE.InstancedMesh;
  update: (time: number) => void;
  dispose: () => void;
}

function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Soft warm slate-stone pathway road fitting white-green aesthetic
  ctx.fillStyle = '#5c6a62';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle grain texture
  for (let i = 0; i < 4000; i++) {
    const x = (i * 97) % 512;
    const y = (i * 223 + Math.floor(i / 5) * 13) % 1024;
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.035)' : 'rgba(20,30,24,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle edge wear bands
  ctx.fillStyle = 'rgba(220, 232, 222, 0.25)';
  ctx.fillRect(20, 0, 6, 1024);
  ctx.fillRect(486, 0, 6, 1024);

  // Warm cream dashed center line
  ctx.fillStyle = '#eef4ec';
  for (let y = 32; y < 1024; y += 128) {
    ctx.beginPath();
    ctx.roundRect(248, y, 16, 72, 6);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3.2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSchoolSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1d4d35';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#e5cfa3';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 108);

  ctx.fillStyle = '#faf8f2';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SCHOOL', 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createClockFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fafcf9';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#284a36';
  ctx.lineWidth = 10;
  ctx.stroke();

  // Hour ticks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = '#1f3b2b';
    ctx.lineWidth = i % 3 === 0 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
    ctx.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
    ctx.stroke();
  }

  // Hands at 8:55 morning arrival
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1b2b21';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(80, 120);
  ctx.stroke();

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(106, 56);
  ctx.stroke();

  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(128, 128, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function attachSchoolBackpack(chest: THREE.Group, enableShadows: boolean): () => void {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const gradientMap = track(createToonGradientMap());
  const bagGroup = new THREE.Group();
  bagGroup.name = 'school-backpack';

  // Rich navy-teal canvas backpack with warm amber-leather trim
  const packMainMat = track(
    new THREE.MeshToonMaterial({ color: 0x1e5c6b, gradientMap })
  );
  const packPocketMat = track(
    new THREE.MeshToonMaterial({ color: 0x184b58, gradientMap })
  );
  const leatherMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb4692c, roughness: 0.62, metalness: 0.05 })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd4b06a, roughness: 0.3, metalness: 0.8 })
  );
  const outlineMat = track(
    new THREE.MeshBasicMaterial({ color: 0x162421, side: THREE.BackSide })
  );

  // Rounded main pack shape (positioned cleanly against hoodie back at z < 0)
  const bodyShape = new THREE.Shape();
  const w = 0.132;
  const h = 0.168;
  const r = 0.045;
  bodyShape.moveTo(-w + r, -h);
  bodyShape.lineTo(w - r, -h);
  bodyShape.quadraticCurveTo(w, -h, w, -h + r);
  bodyShape.lineTo(w, h - r * 1.1);
  bodyShape.quadraticCurveTo(w, h, 0, h);
  bodyShape.quadraticCurveTo(-w, h, -w, h - r * 1.1);
  bodyShape.lineTo(-w, -h + r);
  bodyShape.quadraticCurveTo(-w, -h, -w + r, -h);

  const mainGeo = track(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.105,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 3,
      curveSegments: 10,
    })
  );
  const mainMesh = new THREE.Mesh(mainGeo, packMainMat);
  mainMesh.position.set(0, 0.215, -0.225);
  mainMesh.castShadow = enableShadows;
  const outline = new THREE.Mesh(mainGeo, outlineMat);
  outline.scale.setScalar(1.032);
  mainMesh.add(outline);
  bagGroup.add(mainMesh);

  // Front outer zippered pocket
  const pocketGeo = track(new THREE.BoxGeometry(0.195, 0.125, 0.042));
  const pocket = new THREE.Mesh(pocketGeo, packPocketMat);
  pocket.position.set(0, 0.142, -0.242);
  pocket.castShadow = enableShadows;
  bagGroup.add(pocket);

  // Leather accent patch + zipper pull
  const patch = new THREE.Mesh(track(new THREE.BoxGeometry(0.056, 0.032, 0.012)), leatherMat);
  patch.position.set(0, 0.275, -0.248);
  bagGroup.add(patch);

  const zip = new THREE.Mesh(track(new THREE.BoxGeometry(0.175, 0.008, 0.01)), brassMat);
  zip.position.set(0, 0.198, -0.264);
  bagGroup.add(zip);

  // Leather bottom reinforcement strip
  const bottomTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.248, 0.032, 0.118)), leatherMat);
  bottomTrim.position.set(0, 0.068, -0.174);
  bagGroup.add(bottomTrim);

  // Top carry loop
  const loop = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.034, 0.009, 8, 16, Math.PI)),
    leatherMat
  );
  loop.position.set(0, 0.398, -0.156);
  bagGroup.add(loop);

  // Side water-bottle mesh pocket + tiny sage bottle peeking out
  const bottle = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0x56a36e, roughness: 0.32 }))
  );
  bottle.position.set(0.158, 0.158, -0.17);
  bagGroup.add(bottle);

  // Dual shoulder straps wrapping cleanly over shoulders
  [-0.098, 0.098].forEach((sx) => {
    const strap = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.132, 0.018, 8, 18, Math.PI * 1.15)),
      leatherMat
    );
    strap.rotation.y = Math.PI / 2;
    strap.rotation.z = -0.25;
    strap.scale.set(1.05, 1.25, 0.72);
    strap.position.set(sx, 0.24, -0.015);
    bagGroup.add(strap);
  });

  chest.add(bagGroup);

  return () => {
    chest.remove(bagGroup);
    disposables.forEach((d) => d.dispose());
  };
}

export function createEducationWorld(
  maxAnisotropy: number,
  enableShadows: boolean
): EducationWorldHandle {
  const group = new THREE.Group();
  group.name = 'education-journey-world';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const roadTex = track(createRoadTexture(maxAnisotropy));
  const schoolSignTex = track(createSchoolSignTexture(maxAnisotropy));
  const clockTex = track(createClockFaceTexture(maxAnisotropy));

  // ==================== MEADOW GROUND ====================
  const meadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(60, 60)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xdcebd8,
        roughness: 0.96,
        metalness: 0.0,
      })
    )
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.receiveShadow = true;
  group.add(meadow);

  // Subtle lighter sunlit grass strips along the road
  const vergeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcae0c3,
      roughness: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  [-2.6, 2.6].forEach((vx) => {
    const verge = new THREE.Mesh(track(new THREE.PlaneGeometry(2.6, 22)), vergeMat);
    verge.rotation.x = -Math.PI / 2;
    verge.position.set(vx, 0.004, -3.5);
    verge.receiveShadow = true;
    group.add(verge);
  });

  // ==================== SCENIC ROAD & CURBS ====================
  const roadMat = track(
    new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const road = new THREE.Mesh(track(new THREE.PlaneGeometry(2.55, 19.5)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.008, -2.5);
  road.receiveShadow = true;
  group.add(road);

  // Crisp stone sidewalks / curbs on both sides of the road
  const curbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6ece4,
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  const curbGeo = track(new THREE.BoxGeometry(0.46, 0.055, 19.5));
  [-1.5, 1.5].forEach((cx) => {
    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.position.set(cx, 0.0275, -2.5);
    curb.receiveShadow = true;
    group.add(curb);
  });

  // Small stone entry plaza leading up to the school steps
  const plaza = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.6, 0.04, 3.2)),
    curbMat
  );
  plaza.position.set(0, 0.02, -7.2);
  plaza.receiveShadow = true;
  group.add(plaza);

  // ==================== CHARMING SCHOOL BUILDING (z = -9.6) ====================
  const school = new THREE.Group();
  school.name = 'school-building';
  school.position.set(0, 0, -9.8);

  const plasterMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf7f2e7, roughness: 0.86, metalness: 0.0 })
  );
  const trimWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 })
  );
  const roofSageMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2e6448, roughness: 0.62, metalness: 0.08 })
  );
  const roofWarmMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b7a58, roughness: 0.58, metalness: 0.06 })
  );
  const doorWoodMat = track(
    new THREE.MeshStandardMaterial({ color: 0x9b5a2f, roughness: 0.72 })
  );
  const windowGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xaed4e6,
      roughness: 0.14,
      metalness: 0.25,
      emissive: new THREE.Color(0x6fa8c4),
      emissiveIntensity: 0.16,
    })
  );
  const stoneMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd5dcd2, roughness: 0.88 })
  );

  // Foundation plinth + front entrance steps
  const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.26, 3.3)), stoneMat);
  plinth.position.y = 0.13;
  plinth.receiveShadow = true;
  school.add(plinth);

  const step1 = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.14, 0.45)), stoneMat);
  step1.position.set(0, 0.07, 1.85);
  school.add(step1);

  // Main two-wing school body
  const mainBody = new THREE.Mesh(track(new THREE.BoxGeometry(6.4, 2.35, 2.85)), plasterMat);
  mainBody.position.y = 1.42;
  mainBody.castShadow = enableShadows;
  mainBody.receiveShadow = true;
  school.add(mainBody);

  // Horizontal decorative sage cornice band
  const band = new THREE.Mesh(track(new THREE.BoxGeometry(6.54, 0.12, 2.98)), roofWarmMat);
  band.position.y = 2.58;
  school.add(band);

  // Sloped pitched hip/gable roof
  const roofGeo = track(new THREE.ConeGeometry(4.75, 1.25, 4));
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, roofSageMat);
  roof.scale.set(1.12, 1.0, 0.62);
  roof.position.y = 3.2;
  roof.castShadow = enableShadows;
  school.add(roof);

  // Central entrance pediment portico
  const portico = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 2.1, 0.56)), trimWhiteMat);
  portico.position.set(0, 1.3, 1.56);
  portico.castShadow = enableShadows;
  school.add(portico);

  // Triangular gable pediment over entrance
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-1.26, 0);
  pedShape.lineTo(1.26, 0);
  pedShape.lineTo(0, 0.72);
  pedShape.closePath();
  const pedGeo = track(
    new THREE.ExtrudeGeometry(pedShape, { depth: 0.68, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
  );
  const pediment = new THREE.Mesh(pedGeo, roofSageMat);
  pediment.position.set(0, 2.36, 1.24);
  pediment.castShadow = enableShadows;
  school.add(pediment);

  // Wooden double entrance doors
  const doors = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 1.32, 0.08)), doorWoodMat);
  doors.position.set(0, 0.92, 1.84);
  school.add(doors);

  const doorDivider = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 1.32, 0.1)), trimWhiteMat);
  doorDivider.position.set(0, 0.92, 1.85);
  school.add(doorDivider);

  // School signboard cleanly centered above doors
  const signMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.48, 0.36, 0.06)),
    track(new THREE.MeshStandardMaterial({ map: schoolSignTex, roughness: 0.5 }))
  );
  signMesh.position.set(0, 1.94, 1.86);
  school.add(signMesh);

  // Multi-pane windows on left & right wings (2 floors)
  const winFrameGeo = track(new THREE.BoxGeometry(0.76, 0.62, 0.08));
  const winGlassGeo = track(new THREE.PlaneGeometry(0.64, 0.5));
  [-2.35, -1.52, 1.52, 2.35].forEach((wx) => {
    [1.02, 1.96].forEach((wy) => {
      const frame = new THREE.Mesh(winFrameGeo, trimWhiteMat);
      frame.position.set(wx, wy, 1.43);
      school.add(frame);

      const glass = new THREE.Mesh(winGlassGeo, windowGlassMat);
      glass.position.set(wx, wy, 1.475);
      school.add(glass);

      const mullionV = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.035, 0.52, 0.02)),
        trimWhiteMat
      );
      mullionV.position.set(wx, wy, 1.48);
      school.add(mullionV);
      const mullionH = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.66, 0.035, 0.02)),
        trimWhiteMat
      );
      mullionH.position.set(wx, wy, 1.48);
      school.add(mullionH);
    });
  });

  // Rooftop clock cupola tower
  const tower = new THREE.Mesh(track(new THREE.BoxGeometry(1.05, 1.05, 1.05)), trimWhiteMat);
  tower.position.set(0, 3.65, 0.15);
  tower.castShadow = enableShadows;
  school.add(tower);

  const towerRoof = new THREE.Mesh(track(new THREE.ConeGeometry(0.86, 0.72, 4)), roofSageMat);
  towerRoof.rotation.y = Math.PI / 4;
  towerRoof.position.set(0, 4.52, 0.15);
  towerRoof.castShadow = enableShadows;
  school.add(towerRoof);

  const clockFace = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.32, 24)),
    track(new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.3 }))
  );
  clockFace.position.set(0, 3.7, 0.685);
  school.add(clockFace);

  // Flagpole with waving sage-and-amber pennant beside entrance plaza
  const poleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd9e0da, roughness: 0.28, metalness: 0.8 })
  );
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.042, 3.6, 10)), poleMat);
  pole.position.set(2.25, 1.8, 3.25);
  pole.castShadow = enableShadows;
  school.add(pole);

  const flagGeo = track(new THREE.PlaneGeometry(0.86, 0.44, 10, 2));
  flagGeo.translate(0.43, 0, 0);
  const flagMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.78,
      side: THREE.DoubleSide,
    })
  );
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(2.26, 3.3, 3.25);
  school.add(flagMesh);

  group.add(school);

  // ==================== ROADSIDE TREES (Lush layered green avenue) ====================
  const trunkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x76553d, roughness: 0.92 })
  );
  const crownMats = [
    track(new THREE.MeshStandardMaterial({ color: 0x3b804e, roughness: 0.78 })),
    track(new THREE.MeshStandardMaterial({ color: 0x529c60, roughness: 0.74 })),
    track(new THREE.MeshStandardMaterial({ color: 0x72b673, roughness: 0.72 })),
    track(new THREE.MeshStandardMaterial({ color: 0x2d6a41, roughness: 0.8 })),
  ];

  const treeSpecs = [
    // Left avenue
    { x: -2.55, z: 3.2, s: 1.08, c: 0 },
    { x: -2.75, z: 0.4, s: 0.95, c: 1 },
    { x: -2.52, z: -2.2, s: 1.16, c: 3 },
    { x: -2.8, z: -4.8, s: 1.02, c: 2 },
    { x: -3.2, z: -7.1, s: 1.14, c: 0 },
    { x: -4.6, z: -2.8, s: 0.92, c: 1 },
    // Right avenue
    { x: 2.54, z: -2.6, s: 0.96, c: 2 },
    { x: 2.78, z: -5.1, s: 1.1, c: 3 },
    { x: 3.45, z: -7.4, s: 1.12, c: 1 },
    { x: 4.55, z: -1.6, s: 0.9, c: 2 },
  ];

  const trunkGeo = track(new THREE.CylinderGeometry(0.11, 0.19, 1.38, 10));
  const puffGeo = track(new THREE.DodecahedronGeometry(0.68, 1));
  const subPuffGeo = track(new THREE.DodecahedronGeometry(0.48, 1));

  treeSpecs.forEach((t, idx) => {
    const tree = new THREE.Group();
    tree.position.set(t.x, 0, t.z);
    tree.scale.setScalar(t.s);
    tree.rotation.y = idx * 1.1;

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.69;
    trunk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.04;
    trunk.castShadow = enableShadows;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const matMain = crownMats[t.c % crownMats.length];
    const matTop = crownMats[(t.c + 1) % crownMats.length];

    const mainCrown = new THREE.Mesh(puffGeo, matMain);
    mainCrown.position.set(0, 1.72, 0);
    mainCrown.scale.set(1.06, 0.92, 1.02);
    mainCrown.castShadow = enableShadows;
    mainCrown.receiveShadow = true;
    tree.add(mainCrown);

    const sideA = new THREE.Mesh(subPuffGeo, matTop);
    sideA.position.set(0.42, 1.56, 0.24);
    sideA.castShadow = enableShadows;
    tree.add(sideA);

    const sideB = new THREE.Mesh(subPuffGeo, matMain);
    sideB.position.set(-0.38, 1.62, -0.22);
    sideB.castShadow = enableShadows;
    tree.add(sideB);

    const topPuff = new THREE.Mesh(subPuffGeo, matTop);
    topPuff.position.set(0.08, 2.25, -0.05);
    topPuff.scale.setScalar(0.95);
    topPuff.castShadow = enableShadows;
    tree.add(topPuff);

    group.add(tree);
  });

  // Low roadside shrubs flanking the curbs
  const bushGeo = track(new THREE.DodecahedronGeometry(0.28, 1));
  [-2.15, 2.15].forEach((bx) => {
    for (let bz = 2.0; bz >= -5.6; bz -= 1.8) {
      const bush = new THREE.Mesh(bushGeo, crownMats[Math.abs(Math.round(bz)) % crownMats.length]);
      bush.scale.set(1.2, 0.72, 1.0);
      bush.position.set(bx + (bz % 3 === 0 ? 0.14 : -0.1), 0.18, bz);
      bush.castShadow = enableShadows;
      group.add(bush);
    }
  });

  // Cute wooden roadside lamp posts lining the path
  const postMat = track(
    new THREE.MeshStandardMaterial({ color: 0x263a2e, roughness: 0.45, metalness: 0.55 })
  );
  const lampGlobeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e2,
      emissive: new THREE.Color(0xffe09c),
      emissiveIntensity: 0.85,
      roughness: 0.25,
    })
  );
  [-1.92, 1.92].forEach((lx) => {
    [-1.2, -5.6].forEach((lz) => {
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.045, 2.2, 8)), postMat);
      post.position.set(lx, 1.1, lz);
      post.castShadow = enableShadows;
      group.add(post);

      const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 12, 10)), lampGlobeMat);
      globe.position.set(lx, 2.25, lz);
      group.add(globe);
    });
  });

  // ==================== DRIFTING SUNLIT LEAF PARTICLES (InstancedMesh) ====================
  const leafCount = 26;
  const leafGeo = track(new THREE.PlaneGeometry(0.09, 0.055));
  const leafMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x6cb87a,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const leafParticles = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  leafParticles.frustumCulled = false;

  const leafSeeds = Array.from({ length: leafCount }, (_, i) => ({
    x: ((i * 1.7) % 6.2) - 3.1,
    y: 0.8 + ((i * 0.9) % 2.8),
    z: 2.5 - ((i * 1.45) % 10.5),
    speed: 0.22 + (i % 5) * 0.06,
    phase: i * 0.85,
  }));

  const dummy = new THREE.Object3D();
  const baseFlagZ = new Float32Array(flagGeo.attributes.position.count);
  for (let i = 0; i < baseFlagZ.length; i++) {
    baseFlagZ[i] = flagGeo.attributes.position.getX(i);
  }

  const update = (time: number) => {
    // Gentle waving flag pennant
    const fPos = flagGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const dist = baseFlagZ[i];
      fPos.setZ(i, Math.sin(time * 4.2 - dist * 5.0) * 0.09 * dist);
    }
    fPos.needsUpdate = true;

    // Soft floating roadside leaves
    for (let i = 0; i < leafCount; i++) {
      const s = leafSeeds[i];
      const lx = s.x + Math.sin(time * 0.9 + s.phase) * 0.55;
      const ly = ((s.y - time * s.speed) % 3.2 + 3.2) % 3.2 + 0.3;
      const lz = s.z + Math.cos(time * 0.6 + s.phase) * 0.35;
      dummy.position.set(lx, ly, lz);
      dummy.rotation.set(time * 1.4 + s.phase, time * 1.1 + s.phase, Math.sin(time + s.phase));
      dummy.scale.setScalar(0.85 + (i % 3) * 0.15);
      dummy.updateMatrix();
      leafParticles.setMatrixAt(i, dummy.matrix);
    }
    leafParticles.instanceMatrix.needsUpdate = true;
  };
  update(0);
  leafParticles.computeBoundingSphere();
  group.add(leafParticles);

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    flagMesh,
    leafParticles,
    update,
    dispose,
  };
}
