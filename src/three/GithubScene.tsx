import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  bindSceneTheme,
  createBackdropGradientTexture,
  createContactShadowTexture,
  createWoodTextures,
} from './textures';

export interface GithubSceneProps {
  /** 84-element array (12 weeks × 7 days) of real GitHub public event activity counts */
  activityGrid: number[];
  paused: boolean;
  resetToken: number;
}

const WEEKS = 12;
const DAYS = 7;

const CONTRIBUTION_COLORS = [
  new THREE.Color('#dce9df'), // 0: quiet
  new THREE.Color('#86efac'), // 1: light
  new THREE.Color('#22c55e'), // 2: medium
  new THREE.Color('#15803d'), // 3: high
  new THREE.Color('#14532d'), // 4: intense
];

function levelForCount(count: number, maxVal: number): number {
  if (count <= 0) return 0;
  const ratio = count / Math.max(1, maxVal);
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.78) return 3;
  return 4;
}

export function GithubScene({
  activityGrid,
  paused,
  resetToken,
}: GithubSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<number[]>(activityGrid);
  const pausedRef = useRef<boolean>(paused);
  const resetCamRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    gridRef.current = activityGrid;
  }, [activityGrid]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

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
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const bgTex = createBackdropGradientTexture();
    scene.background = bgTex;
    scene.fog = new THREE.Fog('#edf5ef', 7.5, 19);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.68;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const isNarrow = width < 900;
    const camera = new THREE.PerspectiveCamera(isNarrow ? 42 : 34, width / height, 0.1, 35);

    const defaultCamPos = (narrow: boolean) =>
      narrow ? new THREE.Vector3(0.0, 2.08, 3.45) : new THREE.Vector3(1.32, 2.02, 3.85);
    const defaultTarget = (narrow: boolean) =>
      narrow ? new THREE.Vector3(0.0, 0.48, -0.02) : new THREE.Vector3(0.86, 0.48, -0.04);

    camera.position.copy(defaultCamPos(isNarrow));
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget(isNarrow));
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.maxPolarAngle = Math.PI / 2 - 0.1;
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

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.48);
    keyLight.position.set(-2.2, 5.4, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -2.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4f2dc, 0.72);
    rimLight.position.set(3.2, 3.0, -3.2);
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
    const boardShadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.6, 1.85)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.68,
          depthWrite: false,
        })
      )
    );
    boardShadow.rotation.x = -Math.PI / 2;
    boardShadow.position.y = 0.004;
    scene.add(boardShadow);

    // ==================== 3D GITHUB CONTRIBUTION BOARD ====================
    const wood = createWoodTextures(maxAniso);
    track(wood.map);
    track(wood.roughnessMap);

    const sculpture = new THREE.Group();
    sculpture.rotation.y = 0.24;
    scene.add(sculpture);

    const cellPitch = 0.135;
    const boardW = WEEKS * cellPitch + 0.18;
    const boardD = DAYS * cellPitch + 0.18;
    const baseH = 0.095;

    // Oak base tray
    const oakBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(boardW, baseH, boardD)),
      track(
        new THREE.MeshStandardMaterial({
          map: wood.map,
          roughnessMap: wood.roughnessMap,
          roughness: 0.72,
          metalness: 0.02,
        })
      )
    );
    oakBase.position.y = baseH / 2;
    oakBase.castShadow = !isSoftwareGl;
    oakBase.receiveShadow = true;
    sculpture.add(oakBase);

    // Dark sage inset grid plate
    const plateMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1d2e24, roughness: 0.48, metalness: 0.45 })
    );
    const insetPlate = new THREE.Mesh(
      track(new THREE.BoxGeometry(boardW - 0.1, 0.024, boardD - 0.1)),
      plateMat
    );
    insetPlate.position.y = baseH + 0.012;
    insetPlate.receiveShadow = true;
    sculpture.add(insetPlate);

    // 12 × 7 = 84 animated emerald contribution towers driven by real GitHub activity
    const barBaseY = baseH + 0.024;
    const barGeo = track(new THREE.BoxGeometry(0.104, 1.0, 0.104));
    barGeo.translate(0, 0.5, 0); // pivot at bottom so scale.y grows cleanly upward

    const bars: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      week: number;
      day: number;
      index: number;
    }> = [];

    const startX = -((WEEKS - 1) * cellPitch) / 2;
    const startZ = -((DAYS - 1) * cellPitch) / 2;

    for (let w = 0; w < WEEKS; w++) {
      for (let d = 0; d < DAYS; d++) {
        const index = w * DAYS + d;
        const mat = track(
          new THREE.MeshStandardMaterial({
            color: CONTRIBUTION_COLORS[0].clone(),
            roughness: 0.42,
            metalness: 0.08,
          })
        );
        const mesh = new THREE.Mesh(barGeo, mat);
        mesh.position.set(startX + w * cellPitch, barBaseY, startZ + d * cellPitch);
        mesh.scale.y = 0.04;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = true;
        sculpture.add(mesh);
        bars.push({ mesh, mat, week: w, day: d, index });
      }
    }

    // ==================== FLOATING GIT BRANCH & COMMIT GRAPH ARCS ====================
    const branchGroup = new THREE.Group();
    branchGroup.position.set(0, 0.88, -0.34);
    sculpture.add(branchGroup);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 0.0, 0.0),
      new THREE.Vector3(-0.28, 0.02, 0.04),
      new THREE.Vector3(0.28, 0.02, 0.04),
      new THREE.Vector3(0.78, 0.0, 0.0),
    ]);
    const featureCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.56, 0.0, 0.0),
      new THREE.Vector3(-0.26, 0.28, 0.12),
      new THREE.Vector3(0.24, 0.28, 0.12),
      new THREE.Vector3(0.56, 0.0, 0.0),
    ]);

    const mainTube = new THREE.Mesh(
      track(new THREE.TubeGeometry(mainCurve, 44, 0.016, 12, false)),
      track(new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.35, metalness: 0.35 }))
    );
    branchGroup.add(mainTube);

    const featureTube = new THREE.Mesh(
      track(new THREE.TubeGeometry(featureCurve, 44, 0.013, 12, false)),
      track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.35 }))
    );
    branchGroup.add(featureTube);

    // Static commit anchor nodes at fork/merge points
    const anchorGeo = track(new THREE.SphereGeometry(0.046, 20, 16));
    const anchorMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.25,
        metalness: 0.1,
        emissive: new THREE.Color('#22c55e'),
        emissiveIntensity: 0.28,
      })
    );
    [
      new THREE.Vector3(-0.56, 0.0, 0.0),
      new THREE.Vector3(0.56, 0.0, 0.0),
      new THREE.Vector3(0.0, 0.29, 0.125),
    ].forEach((pos) => {
      const node = new THREE.Mesh(anchorGeo, anchorMat);
      node.position.copy(pos);
      branchGroup.add(node);
    });

    // Moving glowing commit pulses gliding along main + feature branches
    const pulseGeo = track(new THREE.SphereGeometry(0.036, 16, 12));
    const pulseMainMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: new THREE.Color('#16a34a'),
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );
    const pulseFeatMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: new THREE.Color('#0f766e'),
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );

    const pulses = [
      { mesh: new THREE.Mesh(pulseGeo, pulseMainMat), curve: mainCurve, offset: 0.0, speed: 0.22 },
      { mesh: new THREE.Mesh(pulseGeo, pulseMainMat), curve: mainCurve, offset: 0.5, speed: 0.22 },
      { mesh: new THREE.Mesh(pulseGeo, pulseFeatMat), curve: featureCurve, offset: 0.25, speed: 0.19 },
    ];
    pulses.forEach((p) => branchGroup.add(p.mesh));

    // Floating slim halo ring subtly orbiting behind commit graph
    const haloRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.22, 0.012, 12, 40)),
      track(new THREE.MeshStandardMaterial({ color: 0xcba86a, roughness: 0.3, metalness: 0.85 }))
    );
    haloRing.position.set(0, 0.29, -0.06);
    branchGroup.add(haloRing);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = w < 900 ? 42 : 34;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastNow = performance.now();
    const tmpPoint = new THREE.Vector3();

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
          frameId = window.setTimeout(cb, 75);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      if (!pausedRef.current) {
        elapsed += delta;
      }

      const grid = gridRef.current;
      let maxVal = 1;
      for (let i = 0; i < grid.length; i++) {
        if (grid[i] > maxVal) maxVal = grid[i];
      }

      // Smooth damped height & color transition reflecting real GitHub activity
      for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        const count = grid[b.index] ?? 0;
        const level = levelForCount(count, maxVal);
        const wave = Math.sin(elapsed * 2.1 - b.week * 0.48 - b.day * 0.25) * 0.018;
        const baseHeight = count > 0 ? 0.09 + (count / maxVal) * 0.48 : 0.036;
        const targetH = Math.max(0.025, baseHeight + (pausedRef.current ? 0 : wave));

        b.mesh.scale.y = THREE.MathUtils.damp(b.mesh.scale.y, targetH, 5.5, delta);
        b.mat.color.lerp(CONTRIBUTION_COLORS[level], Math.min(1, delta * 5.0));
      }

      // Gentle breathing bob + commit pulses traveling along git branch arcs
      branchGroup.position.y = 0.88 + Math.sin(elapsed * 1.4) * 0.028;
      haloRing.rotation.z = elapsed * 0.65;
      haloRing.rotation.y = Math.sin(elapsed * 0.5) * 0.4;

      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        const t = (elapsed * p.speed + p.offset) % 1;
        p.curve.getPointAt(t, tmpPoint);
        p.mesh.position.copy(tmpPoint);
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
      aria-label="Interactive 3D GitHub contribution tower board with animated commit pulses traveling along branch arcs"
    />
  );
}
