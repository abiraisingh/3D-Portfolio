import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SHELF_SKILLS, SKILLS, type SkillItem } from '../data/skills';
import {
  bindSceneTheme,
  createBackdropGradientTexture,
  createContactShadowTexture,
  createWoodTextures,
} from './textures';

export interface SkillsSceneProps {
  activeSkillId: string | null;
  onSelectSkill: (id: string | null) => void;
  resetToken: number;
}

const DESK_TOP_Y = 0.72;

function createSpineTexture(
  skill: SkillItem,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skill.bookColor;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle classic gold/cream book spine bands
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(42, 0, 8, 128);
  ctx.fillRect(462, 0, 8, 128);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillRect(0, 116, 512, 12);

  // Crisp readable title along spine (auto-scale longer labels so nothing clips)
  ctx.fillStyle = skill.textColor;
  let fontSize = 44;
  ctx.font = `bold ${fontSize}px sans-serif`;
  while (ctx.measureText(skill.spineLabel).width > 400 && fontSize > 26) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(skill.spineLabel, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCoverTexture(
  skill: SkillItem,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skill.bookColor;
  ctx.fillRect(0, 0, 384, 512);

  // Subtle border frame
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 336, 464);

  // Spine crease accent stripe
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 0, 28, 512);

  // Subtle title badge block
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(48, 150, 288, 150);

  ctx.fillStyle = skill.textColor;
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(skill.spineLabel, 192, 224);

  ctx.font = '500 22px sans-serif';
  ctx.globalAlpha = 0.88;
  ctx.fillText(skill.category, 192, 345);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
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

export function SkillsScene({
  activeSkillId,
  onSelectSkill,
  resetToken,
}: SkillsSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeSkillRef = useRef<string | null>(activeSkillId);
  const onSelectRef = useRef(onSelectSkill);
  const resetCamRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeSkillRef.current = activeSkillId;
  }, [activeSkillId]);

  useEffect(() => {
    onSelectRef.current = onSelectSkill;
  }, [onSelectSkill]);

  useEffect(() => {
    if (resetToken > 0) {
      resetCamRef.current?.();
    }
  }, [resetToken]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const bgTex = createBackdropGradientTexture();
    scene.background = bgTex;
    scene.fog = new THREE.Fog('#edf5ef', 7.0, 17.5);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const isNarrow = width < 900;
    const camera = new THREE.PerspectiveCamera(isNarrow ? 44 : 34, width / height, 0.1, 35);

    const defaultCamPos = (narrow: boolean) =>
      narrow ? new THREE.Vector3(0.32, 1.72, 4.75) : new THREE.Vector3(1.36, 1.86, 4.42);
    const defaultTarget = (narrow: boolean) =>
      narrow ? new THREE.Vector3(0, 1.08, -0.25) : new THREE.Vector3(0.96, 1.12, -0.28);

    camera.position.copy(defaultCamPos(isNarrow));
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget(isNarrow));
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false; // Scroll/pinch zoom disabled as requested
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minPolarAngle = Math.PI / 6;
    controls.update();

    let camResetActive = false;
    resetCamRef.current = () => {
      camResetActive = true;
    };
    controls.addEventListener('start', () => {
      camResetActive = false;
    });

    // Balanced warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xc7e0cd, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.52);
    keyLight.position.set(-1.8, 5.2, 4.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -2.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4f2dc, 0.72);
    rimLight.position.set(3.5, 3.0, -3.2);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    // Floor & soft contact shadow
    const floorMat = track(new THREE.MeshStandardMaterial({ color: 0xf0f6f1, roughness: 0.94 }));
    const floor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(30, 30)),
      floorMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const unbindTheme = bindSceneTheme({
      scene,
      lightBg: bgTex,
      lightFogHex: '#edf5ef',
      hemiLight: hemi,
      lightHemiGround: 0xc7e0cd,
      lightHemiIntensity: 1.15,
      floorMat,
    });

    const shadowTex = track(createContactShadowTexture());
    const tableShadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.0, 2.6)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.68,
          depthWrite: false,
        })
      )
    );
    tableShadow.rotation.x = -Math.PI / 2;
    tableShadow.position.set(0, 0.005, -0.34);
    scene.add(tableShadow);

    // ==================== OAK STUDY TABLE ====================
    const wood = createWoodTextures(maxAniso);
    track(wood.map);
    track(wood.roughnessMap);

    const oakMat = track(
      new THREE.MeshStandardMaterial({
        map: wood.map,
        roughnessMap: wood.roughnessMap,
        roughness: 0.7,
        metalness: 0.02,
      })
    );
    const legMat = track(
      new THREE.MeshStandardMaterial({ color: 0x26362c, roughness: 0.42, metalness: 0.65 })
    );
    const brassMat = track(
      new THREE.MeshStandardMaterial({ color: 0xcba86a, roughness: 0.28, metalness: 0.88 })
    );
    const pageMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.9, metalness: 0.0 })
    );

    const table = new THREE.Group();
    table.rotation.y = 0.22; // Slight natural 3/4 view toward viewer
    scene.add(table);

    // Beveled tabletop (width 1.62, depth 0.82)
    const topGeo = track(
      new THREE.ExtrudeGeometry(buildRoundedRectShape(1.62, 0.82, 0.032), {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 3,
      })
    );
    topGeo.rotateX(Math.PI / 2);
    const uv = topGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) + 0.85) / 1.7, (uv.getY(i) + 0.45) / 0.9);
    }
    const tabletop = new THREE.Mesh(topGeo, oakMat);
    tabletop.position.y = DESK_TOP_Y - 0.006;
    tabletop.castShadow = !isSoftwareGl;
    tabletop.receiveShadow = true;
    table.add(tabletop);

    // Apron beam & slim steel legs grounded at y = 0
    const apron = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.36, 0.06, 0.58)),
      legMat
    );
    apron.position.set(0, DESK_TOP_Y - 0.072, 0);
    table.add(apron);

    const legH = DESK_TOP_Y - 0.042;
    const legGeo = track(new THREE.BoxGeometry(0.042, legH, 0.042));
    [
      [-0.68, -0.28],
      [-0.68, 0.28],
      [0.68, -0.28],
      [0.68, 0.28],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = !isSoftwareGl;
      table.add(leg);
    });

    // Brass L-shaped bookends holding the standing row of tech books
    const buildBookend = (x: number, flip: number) => {
      const be = new THREE.Group();
      be.position.set(x, DESK_TOP_Y, -0.06);
      const upright = new THREE.Mesh(track(new THREE.BoxGeometry(0.016, 0.22, 0.16)), brassMat);
      upright.position.set(0, 0.11, 0);
      upright.castShadow = !isSoftwareGl;
      be.add(upright);
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.012, 0.16)), brassMat);
      base.position.set(flip * 0.048, 0.006, 0);
      be.add(base);
      table.add(be);
    };
    buildBookend(-0.62, 1);
    buildBookend(0.08, -1);

    // ==================== 10 TECH-STACK HARDCOVER BOOKS ====================
    interface BookRecord {
      id: string;
      group: THREE.Group;
      basePos: THREE.Vector3;
      baseRot: THREE.Euler;
      highlightOffset: THREE.Vector3;
      coverMat: THREE.MeshStandardMaterial;
      spineMat: THREE.MeshStandardMaterial;
    }

    const bookRecords: BookRecord[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    const makeBook = (
      skill: SkillItem,
      thickness: number,
      height: number,
      depth: number
    ) => {
      const group = new THREE.Group();
      group.userData = { skillId: skill.id };

      const spineTex = track(createSpineTexture(skill, maxAniso));
      const coverTex = track(createCoverTexture(skill, maxAniso));

      const coverMat = track(
        new THREE.MeshStandardMaterial({
          map: coverTex,
          roughness: 0.68,
          metalness: 0.04,
          emissive: new THREE.Color(skill.bookColor),
          emissiveIntensity: 0,
        })
      );
      const spineMat = track(
        new THREE.MeshStandardMaterial({
          map: spineTex,
          roughness: 0.64,
          metalness: 0.04,
          emissive: new THREE.Color(skill.bookColor),
          emissiveIntensity: 0,
        })
      );
      const plainCoverMat = track(
        new THREE.MeshStandardMaterial({
          color: skill.bookColor,
          roughness: 0.72,
          metalness: 0.04,
        })
      );

      // Rotate spine texture so text runs vertically up standing books cleanly
      spineTex.center.set(0.5, 0.5);
      spineTex.rotation = -Math.PI / 2;

      const geo = track(new THREE.BoxGeometry(thickness, height, depth));
      // Material order: +X (front cover), -X (back), +Y (top pages), -Y (bottom), +Z (spine), -Z (pages)
      const mesh = new THREE.Mesh(geo, [
        coverMat,
        plainCoverMat,
        pageMat,
        plainCoverMat,
        spineMat,
        pageMat,
      ]);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = true;
      mesh.userData = { skillId: skill.id };
      group.add(mesh);
      clickableMeshes.push(mesh);

      return { group, coverMat, spineMat };
    };

    // Row of 6 standing tech books (React, JavaScript, Node.js, Express.js, MongoDB, HTML5)
    const standingHeights = [0.34, 0.365, 0.33, 0.35, 0.375, 0.32];
    const standingWidths = [0.068, 0.074, 0.066, 0.072, 0.07, 0.062];
    let cursorX = -0.56;
    SKILLS.slice(0, 6).forEach((skill, i) => {
      const w = standingWidths[i];
      const h = standingHeights[i];
      const d = 0.255;
      const { group, coverMat, spineMat } = makeBook(skill, w, h, d);
      const basePos = new THREE.Vector3(cursorX + w / 2, DESK_TOP_Y + h / 2, -0.06);
      const baseRot = new THREE.Euler(0, 0, i === 5 ? -0.04 : 0);
      group.position.copy(basePos);
      group.rotation.copy(baseRot);
      table.add(group);
      bookRecords.push({
        id: skill.id,
        group,
        basePos,
        baseRot,
        highlightOffset: new THREE.Vector3(0, 0.055, 0.14),
        coverMat,
        spineMat,
      });
      cursorX += w + 0.008;
    });

    // Stack of 4 horizontal tech books on right side of tabletop (CSS3, Git, REST APIs, AI Integrations)
    const stackSpecs = [
      { d: 0.26, h: 0.062, w: 0.34, ry: -0.08 },
      { d: 0.25, h: 0.058, w: 0.32, ry: 0.07 },
      { d: 0.24, h: 0.056, w: 0.31, ry: -0.14 },
      { d: 0.23, h: 0.054, w: 0.29, ry: 0.1 },
    ];
    let stackY = DESK_TOP_Y;
    SKILLS.slice(6, 10).forEach((skill, i) => {
      const spec = stackSpecs[i];
      // Build horizontally laid book with spine facing forward (+Z)
      const group = new THREE.Group();
      group.userData = { skillId: skill.id };

      const spineTex = track(createSpineTexture(skill, maxAniso));
      const coverTex = track(createCoverTexture(skill, maxAniso));
      const coverMat = track(
        new THREE.MeshStandardMaterial({
          map: coverTex,
          roughness: 0.68,
          metalness: 0.04,
          emissive: new THREE.Color(skill.bookColor),
          emissiveIntensity: 0,
        })
      );
      const spineMat = track(
        new THREE.MeshStandardMaterial({
          map: spineTex,
          roughness: 0.64,
          metalness: 0.04,
          emissive: new THREE.Color(skill.bookColor),
          emissiveIntensity: 0,
        })
      );
      const plainMat = track(
        new THREE.MeshStandardMaterial({ color: skill.bookColor, roughness: 0.72 })
      );

      // Material order: +X (pages), -X (pages), +Y (top cover), -Y (bottom), +Z (spine readable!), -Z (pages)
      const geo = track(new THREE.BoxGeometry(spec.w, spec.h, spec.d));
      const mesh = new THREE.Mesh(geo, [pageMat, plainMat, coverMat, plainMat, spineMat, pageMat]);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = true;
      mesh.userData = { skillId: skill.id };
      group.add(mesh);
      clickableMeshes.push(mesh);

      const basePos = new THREE.Vector3(0.41, stackY + spec.h / 2, 0.06);
      const baseRot = new THREE.Euler(0, spec.ry, 0);
      group.position.copy(basePos);
      group.rotation.copy(baseRot);
      table.add(group);
      bookRecords.push({
        id: skill.id,
        group,
        basePos,
        baseRot,
        highlightOffset: new THREE.Vector3(0, i === 3 ? 0.036 : 0.004, 0.16),
        coverMat,
        spineMat,
      });
      stackY += spec.h + 0.001;
    });

    // Small ceramic coffee mug + tiny succulent on front-left table accent
    const ceramicMat = track(new THREE.MeshStandardMaterial({ color: 0xf4f6f3, roughness: 0.24 }));
    const mug = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.032, 0.075, 18)), ceramicMat);
    mug.position.set(-0.46, DESK_TOP_Y + 0.0375, 0.22);
    mug.castShadow = !isSoftwareGl;
    table.add(mug);
    const coffee = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.031, 16)),
      track(new THREE.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.2 }))
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(-0.46, DESK_TOP_Y + 0.07, 0.22);
    table.add(coffee);

    // Small potted succulent perched gracefully atop the horizontal stack
    const pot = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.048, 0.035, 0.068, 16)),
      track(new THREE.MeshStandardMaterial({ color: 0xb97c5c, roughness: 0.85 }))
    );
    pot.position.set(0.42, stackY + 0.034, 0.04);
    pot.castShadow = !isSoftwareGl;
    table.add(pot);
    const leafMatA = track(new THREE.MeshStandardMaterial({ color: 0x3b804e, roughness: 0.65 }));
    const leafMatB = track(new THREE.MeshStandardMaterial({ color: 0x5ea367, roughness: 0.62 }));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.017, 0.056, 6)),
        i % 2 === 0 ? leafMatA : leafMatB
      );
      leaf.position.set(0.42 + Math.cos(a) * 0.022, stackY + 0.088, 0.04 + Math.sin(a) * 0.022);
      leaf.rotation.set(Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62);
      table.add(leaf);
    }

    // ==================== BOOKSHELF BEHIND THE TABLE ====================
    const shelfCenterZ = -0.78;
    const shelfW = 1.64;
    const shelfD = 0.3;
    const shelfH = 2.15;
    const shelfBoardT = 0.026;
    const postSize = 0.032;

    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(0, 0, shelfCenterZ);
    table.add(shelfGroup);

    // 4 slim dark-steel vertical corner posts grounded at y = 0
    const postGeo = track(new THREE.BoxGeometry(postSize, shelfH, postSize));
    const pxOff = shelfW / 2 - postSize / 2;
    const pzOff = shelfD / 2 - postSize / 2;
    [
      [-pxOff, -pzOff],
      [-pxOff, pzOff],
      [pxOff, -pzOff],
      [pxOff, pzOff],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, legMat);
      post.position.set(px, shelfH / 2, pz);
      post.castShadow = !isSoftwareGl;
      post.receiveShadow = true;
      shelfGroup.add(post);
    });

    // Horizontal side tie bars + back X-brace rods for realistic architectural depth
    const sideBarGeo = track(new THREE.BoxGeometry(0.018, 0.02, shelfD - postSize));
    const boardGeo = track(new THREE.BoxGeometry(shelfW - 0.02, shelfBoardT, shelfD));
    const railGeo = track(new THREE.BoxGeometry(shelfW - postSize * 2, 0.022, 0.014));
    const shelfTopYs = [0.34, 1.08, 1.44, 1.8, shelfH];

    shelfTopYs.forEach((topY) => {
      const board = new THREE.Mesh(boardGeo, oakMat);
      board.position.set(0, topY - shelfBoardT / 2, 0);
      board.castShadow = !isSoftwareGl;
      board.receiveShadow = true;
      shelfGroup.add(board);

      // Subtle dark side rails
      [-pxOff, pxOff].forEach((sx) => {
        const sb = new THREE.Mesh(sideBarGeo, legMat);
        sb.position.set(sx, topY - shelfBoardT / 2, 0);
        shelfGroup.add(sb);
      });

      // Oak back lip stop on each active book shelf so books look cleanly aligned
      if (topY > 0.5 && topY < shelfH) {
        const rail = new THREE.Mesh(railGeo, oakMat);
        rail.position.set(0, topY + 0.011, -shelfD / 2 + 0.012);
        shelfGroup.add(rail);
      }
    });

    // Subtle steel diagonal X-brace behind the shelf tiers
    const braceLen = Math.hypot(shelfW - 0.08, shelfH - 0.36);
    const braceAngle = Math.atan2(shelfW - 0.08, shelfH - 0.36);
    const braceGeo = track(new THREE.CylinderGeometry(0.0055, 0.0055, braceLen, 6));
    [-1, 1].forEach((dir) => {
      const brace = new THREE.Mesh(braceGeo, legMat);
      brace.position.set(0, (shelfH + 0.34) / 2, -shelfD / 2 + 0.006);
      brace.rotation.z = dir * braceAngle;
      shelfGroup.add(brace);
    });

    // Soft muted sage storage boxes on the bottom decorative shelf (y = 0.34)
    const binMatA = track(new THREE.MeshStandardMaterial({ color: 0xdbe6dc, roughness: 0.88 }));
    const binMatB = track(new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.9 }));
    [
      { x: -0.44, w: 0.42, mat: binMatA },
      { x: 0.44, w: 0.42, mat: binMatB },
    ].forEach((bin) => {
      const box = new THREE.Mesh(track(new THREE.BoxGeometry(bin.w, 0.22, 0.23)), bin.mat);
      box.position.set(bin.x, 0.34 + 0.11, 0.01);
      box.castShadow = !isSoftwareGl;
      box.receiveShadow = true;
      shelfGroup.add(box);
      const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.018, 0.014)), brassMat);
      handle.position.set(bin.x, 0.34 + 0.15, 0.128);
      shelfGroup.add(handle);
    });

    // Helper for small brass L-bookends sitting on shelf tiers
    const addShelfBookend = (x: number, y: number, flip: number) => {
      const be = new THREE.Group();
      be.position.set(x, y, 0.01);
      const up = new THREE.Mesh(track(new THREE.BoxGeometry(0.014, 0.17, 0.14)), brassMat);
      up.position.set(0, 0.085, 0);
      up.castShadow = !isSoftwareGl;
      be.add(up);
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.01, 0.14)), brassMat);
      base.position.set(flip * 0.04, 0.005, 0);
      be.add(base);
      shelfGroup.add(be);
    };

    // Place all 22 "Also Worked With" books across the 3 unobstructed upper shelves
    const shelfTiers: Array<{
      topY: number;
      skills: SkillItem[];
      startX: number;
      alignRight?: boolean;
      leanLast?: boolean;
    }> = [
      { topY: 1.08, skills: SHELF_SKILLS.slice(0, 8), startX: -0.71, leanLast: true },
      { topY: 1.44, skills: SHELF_SKILLS.slice(8, 15), startX: -0.18, alignRight: true },
      { topY: 1.8, skills: SHELF_SKILLS.slice(15, 22), startX: -0.66, leanLast: true },
    ];

    const shelfHeights = [0.275, 0.255, 0.285, 0.245, 0.27, 0.26, 0.28, 0.25];
    const shelfWidths = [0.086, 0.078, 0.09, 0.08, 0.088, 0.082, 0.084, 0.078];

    shelfTiers.forEach((tier, ti) => {
      let cx = tier.startX;
      addShelfBookend(cx - 0.022, tier.topY, 1);

      tier.skills.forEach((skill, si) => {
        const w = shelfWidths[(si + ti * 2) % shelfWidths.length];
        const h = shelfHeights[(si + ti * 3) % shelfHeights.length];
        const d = 0.21;
        const { group, coverMat, spineMat } = makeBook(skill, w, h, d);
        const isLastLean = tier.leanLast && si === tier.skills.length - 1;
        const basePos = new THREE.Vector3(
          cx + w / 2 + (isLastLean ? 0.012 : 0),
          tier.topY + h / 2,
          0.025
        );
        const baseRot = new THREE.Euler(0, 0, isLastLean ? -0.1 : 0);
        group.position.copy(basePos);
        group.rotation.copy(baseRot);
        shelfGroup.add(group);

        bookRecords.push({
          id: skill.id,
          group,
          basePos,
          baseRot,
          highlightOffset: new THREE.Vector3(0, 0.024, 0.145),
          coverMat,
          spineMat,
        });
        cx += w + 0.011;
      });

      addShelfBookend(cx + 0.018, tier.topY, -1);
    });

    // Curated studio shelf accents filling negative space cleanly on each tier
    // Tier 1 right: small sage ceramic vase
    const vaseMat = track(new THREE.MeshStandardMaterial({ color: 0x8fb098, roughness: 0.42 }));
    const vase1 = new THREE.Mesh(
      track(new THREE.LatheGeometry([
        new THREE.Vector2(0.036, 0),
        new THREE.Vector2(0.056, 0.06),
        new THREE.Vector2(0.048, 0.13),
        new THREE.Vector2(0.026, 0.175),
        new THREE.Vector2(0.03, 0.2),
      ], 18)),
      vaseMat
    );
    vase1.position.set(0.46, 1.08, 0.02);
    vase1.castShadow = !isSoftwareGl;
    shelfGroup.add(vase1);

    // Tier 2 left: brass ring sculpture + miniature stacked notebooks
    const ringGeo = track(new THREE.TorusGeometry(0.072, 0.011, 10, 28));
    const ring = new THREE.Mesh(ringGeo, brassMat);
    ring.position.set(-0.5, 1.44 + 0.088, 0.02);
    ring.castShadow = !isSoftwareGl;
    shelfGroup.add(ring);
    const ringBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.018, 0.065)), legMat);
    ringBase.position.set(-0.5, 1.44 + 0.009, 0.02);
    shelfGroup.add(ringBase);

    // Tier 3 right: framed mini minimalist botanical print
    const frameOuter = new THREE.Mesh(track(new THREE.BoxGeometry(0.17, 0.21, 0.02)), oakMat);
    frameOuter.position.set(0.44, 1.8 + 0.105, 0.0);
    frameOuter.rotation.y = -0.18;
    frameOuter.castShadow = !isSoftwareGl;
    shelfGroup.add(frameOuter);
    const frameCard = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.135, 0.175)),
      track(new THREE.MeshStandardMaterial({ color: 0xf4f9f5, roughness: 0.9 }))
    );
    frameCard.position.set(0.44, 1.8 + 0.105, 0.011);
    frameCard.rotation.y = -0.18;
    shelfGroup.add(frameCard);
    const frameDot = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.036, 18)),
      track(new THREE.MeshStandardMaterial({ color: 0x3f7d55, roughness: 0.8 }))
    );
    frameDot.position.set(0.44, 1.8 + 0.108, 0.013);
    frameDot.rotation.y = -0.18;
    shelfGroup.add(frameDot);

    // Top cap shelf (y = 2.15): potted trailing plant on left + small terracotta pot on right
    const topPot = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.062, 0.044, 0.085, 18)),
      track(new THREE.MeshStandardMaterial({ color: 0xf2f4f0, roughness: 0.45 }))
    );
    topPot.position.set(-0.46, shelfH + 0.0425, 0.03);
    topPot.castShadow = !isSoftwareGl;
    shelfGroup.add(topPot);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.022, 0.082, 6)),
        i % 2 === 0 ? leafMatA : leafMatB
      );
      leaf.position.set(
        -0.46 + Math.cos(a) * 0.032,
        shelfH + 0.115,
        0.03 + Math.sin(a) * 0.032
      );
      leaf.rotation.set(Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72);
      shelfGroup.add(leaf);
    }

    const globeStand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.048, 0.016, 16)), brassMat);
    globeStand.position.set(0.46, shelfH + 0.008, 0.02);
    shelfGroup.add(globeStand);
    const globeStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 10)), brassMat);
    globeStem.position.set(0.46, shelfH + 0.05, 0.02);
    shelfGroup.add(globeStem);
    const globe = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.072, 20, 16)),
      track(new THREE.MeshStandardMaterial({ color: 0x3b6e5c, roughness: 0.35, metalness: 0.12 }))
    );
    globe.position.set(0.46, shelfH + 0.125, 0.02);
    globe.castShadow = !isSoftwareGl;
    shelfGroup.add(globe);

    // ==================== RAYCASTING FOR CLICKING BOOKS DIRECTLY ====================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData?.skillId as string | undefined;
        if (hitId) {
          onSelectRef.current(activeSkillRef.current === hitId ? null : hitId);
        }
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = w < 900 ? 44 : 34;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const selectedId = activeSkillRef.current;

      // Smooth damped lift & glow on the selected tech-stack book
      for (let i = 0; i < bookRecords.length; i++) {
        const b = bookRecords[i];
        const isActive = b.id === selectedId;
        const tx = b.basePos.x + (isActive ? b.highlightOffset.x : 0);
        const ty = b.basePos.y + (isActive ? b.highlightOffset.y : 0);
        const tz = b.basePos.z + (isActive ? b.highlightOffset.z : 0);
        b.group.position.x = THREE.MathUtils.damp(b.group.position.x, tx, 7.5, delta);
        b.group.position.y = THREE.MathUtils.damp(b.group.position.y, ty, 7.5, delta);
        b.group.position.z = THREE.MathUtils.damp(b.group.position.z, tz, 7.5, delta);
        b.coverMat.emissiveIntensity = THREE.MathUtils.damp(
          b.coverMat.emissiveIntensity,
          isActive ? 0.3 : 0,
          7,
          delta
        );
        b.spineMat.emissiveIntensity = THREE.MathUtils.damp(
          b.spineMat.emissiveIntensity,
          isActive ? 0.34 : 0,
          7,
          delta
        );
      }

      if (camResetActive) {
        const n = (container?.clientWidth ?? window.innerWidth) < 900;
        const targetPos = defaultCamPos(n);
        const targetLook = defaultTarget(n);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, 5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, 5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, 5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLook.x, 5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLook.y, 5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLook.z, 5, delta);
        if (camera.position.distanceTo(targetPos) < 0.015) {
          camResetActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      unbindTheme();
      bgTex.dispose();
      envTarget.texture.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      resetCamRef.current = null;
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-x-0 bottom-0 top-[50%] h-[50%] opacity-65 md:inset-0 md:top-0 md:h-full md:opacity-100 w-full z-0"
      aria-label="Interactive 3D wooden table holding books representing each programming language and tech stack"
    />
  );
}
