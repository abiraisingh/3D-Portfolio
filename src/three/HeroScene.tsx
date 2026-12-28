import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CHARACTER_DIMS, createAnimeCharacter } from './createAnimeCharacter';
import {
  CHAIR_PULLOUT_Z_LOCAL,
  CHAIR_REST_Z_LOCAL,
  createStudySetup,
} from './createStudySetup';
import { bindSceneTheme, createBackdropGradientTexture } from './textures';

export type CameraPreset = 'hero' | 'desk' | 'side';

export interface HeroSceneProps {
  replayToken: number;
  skipToken: number;
  cameraPreset: CameraPreset;
  lampBoost: boolean;
  onSeated: () => void;
  onPhaseChange?: (phase: 'walking' | 'turning' | 'sitting' | 'typing') => void;
}

// Pre-allocated math helpers outside render loop (zero GC per frame)
const _targetCamPos = new THREE.Vector3();
const _targetControlsLook = new THREE.Vector3();
const _chairWorldPos = new THREE.Vector3();
const _chairLocalPos = new THREE.Vector3();

// Scene spatial layout constants
const DESK_WORLD_X = 1.68;
const DESK_WORLD_Z = -0.25;
// Desk rotated -1.82 rad (-104°): local +Z (user side) sits slightly left-back,
// so the seated boy faces RIGHT (+X) and slightly toward camera (+Z) — crisp 3/4 profile!
const DESK_ROT_Y = -1.82;

const START_WALK_X = -3.85;
const START_WALK_Z = 0.65;

// Choreography timeline (seconds)
const T_WALK_END = 3.05;
const T_TURN_END = 3.72;
const T_SIT_END = 4.62;
const T_REACH_END = 5.18;

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

export function HeroScene({
  replayToken,
  skipToken,
  cameraPreset,
  lampBoost,
  onSeated,
  onPhaseChange,
}: HeroSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSeatedRef = useRef(onSeated);
  const onPhaseChangeRef = useRef(onPhaseChange);
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  const lampBoostRef = useRef(lampBoost);
  const controllerRef = useRef<{
    replay: () => void;
    skipToSeated: () => void;
    applyPreset: (preset: CameraPreset) => void;
    setLamp: (on: boolean) => void;
  } | null>(null);

  useEffect(() => {
    onSeatedRef.current = onSeated;
  }, [onSeated]);

  useEffect(() => {
    onPhaseChangeRef.current = onPhaseChange;
  }, [onPhaseChange]);

  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
    controllerRef.current?.applyPreset(cameraPreset);
  }, [cameraPreset]);

  useEffect(() => {
    lampBoostRef.current = lampBoost;
    controllerRef.current?.setLamp(lampBoost);
  }, [lampBoost]);

  useEffect(() => {
    if (replayToken > 0) {
      controllerRef.current?.replay();
    }
  }, [replayToken]);

  useEffect(() => {
    if (skipToken > 0) {
      controllerRef.current?.skipToSeated();
    }
  }, [skipToken]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly for rendering cost (identical scene content & UI)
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
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const backdropTex = createBackdropGradientTexture();
    scene.background = backdropTex;
    scene.fog = new THREE.Fog('#edf5ef', 7.2, 16.5);

    // Zero-dependency studio environment reflections for brushed aluminum & brass
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const isNarrow = width < 900;
    const camera = new THREE.PerspectiveCamera(isNarrow ? 42 : 34, width / height, 0.1, 40);

    const getPresetCoords = (preset: CameraPreset, narrow: boolean) => {
      if (preset === 'desk') {
        return {
          pos: new THREE.Vector3(0.42, 1.56, 2.55),
          target: new THREE.Vector3(1.58, 0.88, -0.22),
        };
      }
      if (preset === 'side') {
        return {
          pos: new THREE.Vector3(1.95, 1.24, 3.15),
          target: new THREE.Vector3(1.38, 0.84, -0.18),
        };
      }
      // Hero framing: study desk & seated anime boy occupy the right half cleanly
      if (narrow) {
        return {
          pos: new THREE.Vector3(0.85, 1.85, 6.2),
          target: new THREE.Vector3(1.15, 0.92, -0.1),
        };
      }
      return {
        pos: new THREE.Vector3(-0.32, 1.52, 5.05),
        target: new THREE.Vector3(0.18, 0.86, -0.12),
      };
    };

    const initialPreset = getPresetCoords(cameraPresetRef.current, isNarrow);
    camera.position.copy(initialPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 2.1;
    controls.maxDistance = 8.4;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minPolarAngle = Math.PI / 7;
    controls.update();

    let camTransitionActive = false;
    const startCamTransition = (preset: CameraPreset) => {
      const next = getPresetCoords(preset, container.clientWidth < 900);
      _targetCamPos.copy(next.pos);
      _targetControlsLook.copy(next.target);
      camTransitionActive = true;
    };

    controls.addEventListener('start', () => {
      camTransitionActive = false;
    });

    // ==================== LIGHTING RIG (Bright Airy White-Green Studio) ====================
    // Cool-tinted sky / soft sage-green ground hemisphere fill
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xc9e0cf, 1.08);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    // Soft warm directional key light (tight shadow frustum)
    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.48);
    keyLight.position.set(-2.4, 5.8, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    // Gentle green-tinted rim light from rear-right to separate anime hair & hoodie silhouette
    const rimLight = new THREE.DirectionalLight(0xd4f2dc, 0.72);
    rimLight.position.set(4.8, 3.2, -3.5);
    scene.add(rimLight);

    // Ground floor plane seamlessly matching white-sage studio sweep
    const floorGeo = new THREE.PlaneGeometry(36, 36);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf0f6f1,
      roughness: 0.94,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle soft curved sage floor accent disc under the workspace (offset Y to prevent z-fighting)
    const rugGeo = new THREE.CircleGeometry(1.75, 48);
    const rugMat = new THREE.MeshStandardMaterial({
      color: 0xdceade,
      roughness: 0.96,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const unbindTheme = bindSceneTheme({
      scene,
      lightBg: backdropTex,
      lightFogHex: '#edf5ef',
      hemiLight,
      lightHemiGround: 0xc9e0cf,
      lightHemiIntensity: 1.08,
      floorMat,
      onAfterApply: () => {
        const isDark = document.documentElement.dataset.theme === 'dark';
        rugMat.color.setHex(isDark ? 0x1a2c22 : 0xdceade);
      },
    });
    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(DESK_WORLD_X - 0.16, 0.002, DESK_WORLD_Z + 0.06);
    rug.receiveShadow = true;
    scene.add(rug);

    // ==================== BUILD 3D ASSETS ====================
    const study = createStudySetup(maxAniso, !isSoftwareGl);
    study.group.position.set(DESK_WORLD_X, 0, DESK_WORLD_Z);
    study.group.rotation.y = DESK_ROT_Y;
    study.setLampBoost(lampBoostRef.current);
    scene.add(study.group);
    study.group.updateMatrixWorld(true);

    // Compute exact world coordinates of the approach point
    const seatLocalApproach = new THREE.Vector3(0, 0, CHAIR_PULLOUT_Z_LOCAL + 0.12);
    const seatWorldApproach = seatLocalApproach.clone().applyMatrix4(study.group.matrixWorld);

    // Direction character faces when seated on the chair (toward desk local -Z)
    const seatedFacingY = DESK_ROT_Y + Math.PI;
    // Slight walking-entry heading
    const walkHeadingY = Math.atan2(
      seatWorldApproach.x - START_WALK_X,
      seatWorldApproach.z - START_WALK_Z
    );

    const boy = createAnimeCharacter(maxAniso, !isSoftwareGl);
    boy.root.position.set(START_WALK_X, 0, START_WALK_Z);
    boy.root.rotation.y = walkHeadingY;
    scene.add(boy.root);

    // Respect user reduced-motion preference gracefully
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animTime = prefersReduced ? T_REACH_END + 0.4 : 0;
    let seatedFired = false;
    let lastPhase: 'walking' | 'turning' | 'sitting' | 'typing' = 'walking';

    // Subtle blink scheduling
    let nextBlinkTime = 1.6;
    let blinkProgress = 0;

    // Gentle idle mouse look tracking (never overrides OrbitControls)
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const firePhase = (p: 'walking' | 'turning' | 'sitting' | 'typing') => {
      if (p !== lastPhase) {
        lastPhase = p;
        onPhaseChangeRef.current?.(p);
      }
    };

    // Pose updater driven strictly by elapsed animation time (smooth, frame-rate independent)
    const updatePose = (t: number, wallTime: number) => {
      // Natural eye blinking
      if (wallTime >= nextBlinkTime) {
        blinkProgress = 0.001;
        nextBlinkTime = wallTime + 2.8 + (Math.sin(wallTime * 1.7) * 0.5 + 0.5) * 2.4;
      }
      if (blinkProgress > 0) {
        blinkProgress += 0.14;
        const amt = blinkProgress < 0.5 ? blinkProgress * 2 : (1 - blinkProgress) * 2;
        boy.setBlink(Math.max(0, Math.min(1, amt)));
        if (blinkProgress >= 1) {
          blinkProgress = 0;
          boy.setBlink(0);
        }
      }

      if (t < T_WALK_END) {
        // PHASE 1: Smooth walk in from left frame with sinusoidal stride
        firePhase('walking');
        const u = t / T_WALK_END;
        // Blend linear cruise with soft deceleration arrival
        const moveT = u < 0.72 ? u * 1.08 : 0.7776 + easeOutCubic((u - 0.72) / 0.28) * 0.2224;
        const px = THREE.MathUtils.lerp(START_WALK_X, seatWorldApproach.x, moveT);
        const pz = THREE.MathUtils.lerp(START_WALK_Z, seatWorldApproach.z, moveT);
        boy.root.position.set(px, 0, pz);
        boy.root.rotation.y = walkHeadingY;

        // Damp stride amplitude down naturally at end of walk
        const strideAmp = 1 - smoothstep01((u - 0.76) / 0.24);
        const stride = t * 6.8;
        const sinS = Math.sin(stride);
        const cosS = Math.cos(stride);

        boy.hips.position.y = CHARACTER_DIMS.HIP_STAND_Y + Math.abs(sinS) * 0.026 * strideAmp;
        boy.hips.rotation.set(0, sinS * 0.08 * strideAmp, sinS * 0.025 * strideAmp);

        boy.spine.rotation.set(0.06 * strideAmp, -sinS * 0.09 * strideAmp, 0);
        boy.head.rotation.set(
          -0.02 + Math.sin(stride * 2) * 0.02 * strideAmp,
          lerpAngle(0, 0.14, u * 0.6),
          0
        );
        boy.hairGroup.position.y = 0.016 + Math.abs(cosS) * 0.008 * strideAmp;

        // Legs: heel-toe walk cycle
        boy.leftHip.rotation.x = sinS * 0.52 * strideAmp;
        boy.leftKnee.rotation.x = Math.max(0, -sinS * 0.68 + 0.12) * strideAmp;
        boy.leftFoot.rotation.x = Math.sin(stride - 0.8) * 0.22 * strideAmp;

        boy.rightHip.rotation.x = -sinS * 0.52 * strideAmp;
        boy.rightKnee.rotation.x = Math.max(0, sinS * 0.68 + 0.12) * strideAmp;
        boy.rightFoot.rotation.x = Math.sin(stride + Math.PI - 0.8) * 0.22 * strideAmp;

        // Arms counter-swing naturally
        boy.leftShoulder.rotation.set(-sinS * 0.44 * strideAmp, 0, -0.12);
        boy.leftElbow.rotation.set(-0.22 - Math.max(0, -sinS) * 0.3 * strideAmp, 0, 0);
        boy.leftHand.rotation.set(0, 0, 0);

        boy.rightShoulder.rotation.set(sinS * 0.44 * strideAmp, 0, 0.12);
        boy.rightElbow.rotation.set(-0.22 - Math.max(0, sinS) * 0.3 * strideAmp, 0, 0);
        boy.rightHand.rotation.set(0, 0, 0);

        // Chair waits slightly pulled back & subtly angled welcoming him
        study.chair.position.z = CHAIR_PULLOUT_Z_LOCAL;
        study.chairTop.rotation.y = 0.18;
        study.chairTop.position.y = 0.36;
        study.screenMaterial.emissiveIntensity = 0.4;
        study.updateLaptopScreen(wallTime, 0);
        boy.shadowDisc.scale.setScalar(1);
        (boy.shadowDisc.material as THREE.MeshBasicMaterial).opacity = 0.55;
      } else if (t < T_TURN_END) {
        // PHASE 2: Smooth pivot turn to face desk / align back with chair
        firePhase('turning');
        const u = easeInOutQuad((t - T_WALK_END) / (T_TURN_END - T_WALK_END));

        const targetPos = _chairLocalPos.set(0, 0, CHAIR_PULLOUT_Z_LOCAL + 0.04);
        const turnWorld = targetPos.applyMatrix4(study.group.matrixWorld);
        boy.root.position.set(
          THREE.MathUtils.lerp(seatWorldApproach.x, turnWorld.x, u),
          0,
          THREE.MathUtils.lerp(seatWorldApproach.z, turnWorld.z, u)
        );
        boy.root.rotation.y = lerpAngle(walkHeadingY, seatedFacingY, u);

        // Subtle foot shuffle during pivot
        const lift = Math.sin(u * Math.PI);
        boy.hips.position.y = CHARACTER_DIMS.HIP_STAND_Y - lift * 0.015;
        boy.hips.rotation.set(0, 0, 0);
        boy.spine.rotation.set(0.04, 0, 0);
        boy.head.rotation.set(0.04 * u, 0.12 * (1 - u), 0);

        boy.leftHip.rotation.x = -lift * 0.12;
        boy.leftKnee.rotation.x = lift * 0.22;
        boy.leftFoot.rotation.x = -lift * 0.1;

        boy.rightHip.rotation.x = lift * 0.08;
        boy.rightKnee.rotation.x = lift * 0.14;
        boy.rightFoot.rotation.x = -lift * 0.06;

        boy.leftShoulder.rotation.set(0.08 * lift, 0, -0.14);
        boy.leftElbow.rotation.set(-0.28, 0, 0);
        boy.rightShoulder.rotation.set(-0.06 * lift, 0, 0.14);
        boy.rightElbow.rotation.set(-0.28, 0, 0);

        study.chair.position.z = CHAIR_PULLOUT_Z_LOCAL;
        study.chairTop.rotation.y = THREE.MathUtils.lerp(0.18, 0.0, u);
        study.chairTop.position.y = 0.36;
        study.screenMaterial.emissiveIntensity = 0.45;
        study.updateLaptopScreen(wallTime, 0);
      } else if (t < T_SIT_END) {
        // PHASE 3: Sit down naturally onto the chair cushion with slight spring settle
        firePhase('sitting');
        const rawU = (t - T_TURN_END) / (T_SIT_END - T_TURN_END);
        const u = easeInOutQuad(rawU);

        // Slide smoothly over the chair seat as chair tucks in gently toward the desk
        const chairZ = THREE.MathUtils.lerp(CHAIR_PULLOUT_Z_LOCAL, CHAIR_REST_Z_LOCAL, smoothstep01((rawU - 0.32) / 0.68));
        study.chair.position.z = chairZ;
        study.chairTop.rotation.y = 0;

        // Cushion compression spring as weight lands
        const settle = rawU > 0.68 ? Math.sin(((rawU - 0.68) / 0.32) * Math.PI) * 0.018 : 0;
        study.chairTop.position.y = 0.36 - settle;

        _chairWorldPos.set(0, 0, chairZ).applyMatrix4(study.group.matrixWorld);
        boy.root.position.set(_chairWorldPos.x, 0, _chairWorldPos.z);
        boy.root.rotation.y = seatedFacingY;

        boy.hips.position.y =
          THREE.MathUtils.lerp(CHARACTER_DIMS.HIP_STAND_Y, CHARACTER_DIMS.HIP_SIT_Y, u) - settle;
        boy.hips.rotation.set(0, 0, 0);

        // Natural forward balance lean mid-sit, relaxing back upright at finish
        const balanceLean = Math.sin(rawU * Math.PI) * 0.28;
        boy.spine.rotation.set(0.06 + balanceLean, 0, 0);
        boy.head.rotation.set(0.1 * u - balanceLean * 0.35, 0, 0);

        // Thighs fold horizontally forward, knees bend ~90° so soles stay planted on floor!
        boy.leftHip.rotation.x = -u * (Math.PI / 2 - 0.04);
        boy.leftKnee.rotation.x = u * (Math.PI / 2 - 0.04);
        boy.leftFoot.rotation.x = 0;

        boy.rightHip.rotation.x = -u * (Math.PI / 2 - 0.04);
        boy.rightKnee.rotation.x = u * (Math.PI / 2 - 0.04);
        boy.rightFoot.rotation.x = 0;

        // Arms counterbalance forward slightly while sitting
        boy.leftShoulder.rotation.set(-u * 0.34 - balanceLean * 0.4, 0, -0.14);
        boy.leftElbow.rotation.set(-0.28 - u * 0.56, 0, 0);
        boy.rightShoulder.rotation.set(-u * 0.34 - balanceLean * 0.4, 0, 0.14);
        boy.rightElbow.rotation.set(-0.28 - u * 0.56, 0, 0);

        // Fade shadow slightly narrower beneath seated chair
        (boy.shadowDisc.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(0.55, 0.26, u);
        study.screenMaterial.emissiveIntensity = THREE.MathUtils.lerp(0.45, 0.92, u);
        study.updateLaptopScreen(wallTime, u * 0.4);

        // Trigger line-by-line text reveal the moment he lands comfortably on the chair!
        if (rawU >= 0.86 && !seatedFired) {
          seatedFired = true;
          onSeatedRef.current();
        }
      } else {
        // PHASE 4: Reach onto laptop & smooth live typing + breathing loop
        if (!seatedFired) {
          seatedFired = true;
          onSeatedRef.current();
        }
        firePhase('typing');

        const reachU = smoothstep01((t - T_SIT_END) / (T_REACH_END - T_SIT_END));
        const typeTime = Math.max(0, t - T_REACH_END);

        study.chair.position.z = CHAIR_REST_Z_LOCAL;
        study.chairTop.position.y = 0.36;
        study.chairTop.rotation.y = Math.sin(typeTime * 0.38) * 0.02;

        _chairWorldPos.set(0, 0, CHAIR_REST_Z_LOCAL).applyMatrix4(study.group.matrixWorld);
        boy.root.position.set(_chairWorldPos.x, 0, _chairWorldPos.z);
        boy.root.rotation.y = seatedFacingY;

        // Gentle breathing chest rhythm
        const breath = Math.sin(wallTime * 1.9);
        boy.hips.position.y = CHARACTER_DIMS.HIP_SIT_Y;
        boy.spine.rotation.set(0.06 + breath * 0.012 + reachU * 0.04, 0, 0);

        // Subtle head focus toward laptop screen with gentle nod & soft cursor glance
        const typingNod = Math.sin(typeTime * 1.1) * 0.024;
        const lookYaw = THREE.MathUtils.clamp(pointerX * 0.09, -0.09, 0.09);
        const lookPitch = THREE.MathUtils.clamp(pointerY * 0.05, -0.05, 0.05);
        boy.head.rotation.set(
          0.18 + typingNod + lookPitch * 0.4,
          lookYaw * 0.65,
          Math.sin(typeTime * 0.65) * 0.02
        );
        boy.hairGroup.position.y = 0.016 + breath * 0.002;

        // Seated legs planted cleanly
        boy.leftHip.rotation.x = -(Math.PI / 2 - 0.04);
        boy.leftKnee.rotation.x = Math.PI / 2 - 0.04;
        boy.leftFoot.rotation.x = 0.02;

        boy.rightHip.rotation.x = -(Math.PI / 2 - 0.04);
        boy.rightKnee.rotation.x = Math.PI / 2 - 0.04;
        boy.rightFoot.rotation.x = 0.02;

        // Alternating natural typing motion: elbows stay above desk (y ≈ 0.71m),
        // forearms angle gently over laptop, hands hover directly above keyboard keys (y ≈ 0.728m)
        const tapL = Math.sin(typeTime * 8.5) * 0.045 * reachU;
        const tapR = Math.sin(typeTime * 9.8 + 1.8) * 0.045 * reachU;
        const wristL = Math.cos(typeTime * 11.2) * 0.07 * reachU;
        const wristR = Math.cos(typeTime * 10.1 + 1.2) * 0.07 * reachU;

        const baseShoulderX = THREE.MathUtils.lerp(-0.34, -0.94, reachU);
        const baseElbowX = THREE.MathUtils.lerp(-0.84, -0.82, reachU);

        boy.leftShoulder.rotation.set(baseShoulderX + tapL * 0.25, 0, THREE.MathUtils.lerp(-0.14, 0.22, reachU));
        boy.leftElbow.rotation.set(baseElbowX + tapL * 0.7, 0, THREE.MathUtils.lerp(0, 0.12, reachU));
        boy.leftHand.rotation.set(THREE.MathUtils.lerp(0, 0.34, reachU) + wristL, 0, 0);

        boy.rightShoulder.rotation.set(baseShoulderX + tapR * 0.25, 0, THREE.MathUtils.lerp(0.14, -0.22, reachU));
        boy.rightElbow.rotation.set(baseElbowX + tapR * 0.7, 0, THREE.MathUtils.lerp(0, -0.12, reachU));
        boy.rightHand.rotation.set(THREE.MathUtils.lerp(0, 0.34, reachU) + wristR, 0, 0);

        (boy.shadowDisc.material as THREE.MeshBasicMaterial).opacity = 0.26;
        study.screenMaterial.emissiveIntensity = 0.96 + Math.sin(wallTime * 3.1) * 0.06;
        study.updateLaptopScreen(wallTime, reachU);
      }
    };

    controllerRef.current = {
      replay: () => {
        animTime = 0;
        seatedFired = false;
        lastPhase = 'walking';
        onPhaseChangeRef.current?.('walking');
        startCamTransition(cameraPresetRef.current);
      },
      skipToSeated: () => {
        animTime = T_REACH_END + 0.5;
        if (!seatedFired) {
          seatedFired = true;
          onSeatedRef.current();
        }
        firePhase('typing');
      },
      applyPreset: (preset: CameraPreset) => {
        startCamTransition(preset);
      },
      setLamp: (on: boolean) => {
        study.setLampBoost(on);
      },
    };

    // Pre-compile shaders on hardware GPUs to eliminate first-frame hitch
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Handle window resize cleanly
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

    // WebGL context loss/restoration resilience
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // ==================== ANIMATION LOOP ====================
    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();
    const startWall = lastNow;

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
      const wallTime = (now - startWall) / 1000;

      animTime += delta;
      updatePose(animTime, wallTime);

      // Smooth damped camera preset transitions (never fights manual OrbitControls)
      if (camTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 4.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 4.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 4.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetControlsLook.x, 4.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetControlsLook.y, 4.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetControlsLook.z, 4.5, delta);

        if (camera.position.distanceTo(_targetCamPos) < 0.015) {
          camTransitionActive = false;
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
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      study.dispose();
      boy.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      rugGeo.dispose();
      rugMat.dispose();
      unbindTheme();
      backdropTex.dispose();
      envTarget.texture.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      controllerRef.current = null;
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-x-0 top-[24%] h-[52%] opacity-70 md:inset-0 md:top-0 md:h-full md:opacity-100 w-full z-0"
      aria-label="Interactive 3D study room scene with an animated anime-style boy walking to a desk and typing on a laptop"
    />
  );
}
