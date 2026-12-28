import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CHARACTER_DIMS, createAnimeCharacter } from './createAnimeCharacter';
import { attachSchoolBackpack, createEducationWorld } from './createEducationWorld';
import { bindSceneTheme, createBackdropGradientTexture } from './textures';

export interface EducationSceneProps {
  paused: boolean;
  replayToken: number;
}

const WALK_START_Z = 0.8;
const WALK_END_Z = -7.0;
const WALK_CYCLE_DURATION = 9.0; // Smooth leisurely stroll toward the school gate

export function EducationScene({ paused, replayToken }: EducationSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  const replayRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (replayToken > 0) {
      replayRef.current?.();
    }
  }, [replayToken]);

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
    scene.fog = new THREE.Fog('#e6f2e9', 9.5, 22.0);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.65;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const isNarrow = width < 960;
    const camera = new THREE.PerspectiveCamera(isNarrow ? 46 : 42, width / height, 0.1, 50);

    // Frame the road, walking anime boy, trees, and school cleanly on the LEFT half on desktop!
    const setCameraHome = (narrow: boolean) => {
      if (narrow) {
        camera.position.set(1.2, 2.5, 6.8);
        return new THREE.Vector3(0, 1.25, -4.2);
      }
      camera.position.set(3.45, 2.5, 7.6);
      return new THREE.Vector3(3.15, 1.32, -4.6);
    };

    const targetVec = setCameraHome(isNarrow);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(targetVec);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 4.0;
    controls.maxDistance = 13.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minPolarAngle = Math.PI / 8;
    controls.update();

    // Sunlit white-sage outdoor lighting rig
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xbfd9be, 1.15);
    scene.add(hemiLight);
    const unbindTheme = bindSceneTheme({
      scene,
      lightBg: bgTex,
      lightFogHex: '#e6f2e9',
      darkFogHex: '#101e17',
      hemiLight,
      lightHemiGround: 0xbfd9be,
      lightHemiIntensity: 1.15,
    });

    const sunLight = new THREE.DirectionalLight(0xfff4df, 1.6);
    sunLight.position.set(-4.5, 8.2, 5.4);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 26;
    sunLight.shadow.camera.left = -8;
    sunLight.shadow.camera.right = 8;
    sunLight.shadow.camera.top = 9;
    sunLight.shadow.camera.bottom = -8;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xd4f2dc, 0.65);
    rimLight.position.set(5.5, 4.0, -7.0);
    scene.add(rimLight);

    // Build tree-lined school road world
    const world = createEducationWorld(maxAniso, !isSoftwareGl);
    scene.add(world.group);

    // Reuse our anime-styled boy & attach the school backpack on his back!
    const boy = createAnimeCharacter(maxAniso, !isSoftwareGl);
    const disposeBackpack = attachSchoolBackpack(boy.chest, !isSoftwareGl);
    boy.root.position.set(-0.22, 0.008, WALK_START_Z);
    // Face directly down the road toward the school building (-Z)
    boy.root.rotation.y = Math.PI;
    scene.add(boy.root);

    let journeyTime = 0;
    let wallTime = 0;
    let nextBlink = 2.0;
    let blinkProg = 0;

    const updateWalkToSchool = (t: number, wt: number) => {
      const cycleT = t % (WALK_CYCLE_DURATION + 1.4);
      const isPausingAtGate = cycleT >= WALK_CYCLE_DURATION;
      const u = Math.min(1, cycleT / WALK_CYCLE_DURATION);

      // Gentle stroll from foreground down the tree-lined road to the school entrance
      const pz = THREE.MathUtils.lerp(WALK_START_Z, WALK_END_Z, u);
      const px = -0.22 + Math.sin(u * Math.PI * 2) * 0.14;
      boy.root.position.set(px, 0.008, pz);
      // Slight gentle body angle as he follows the sunlit lane
      boy.root.rotation.y = Math.PI - Math.cos(u * Math.PI * 2) * 0.04;

      const strideFade = isPausingAtGate
        ? 0
        : u > 0.9
          ? 1 - (u - 0.9) / 0.1
          : u < 0.06
            ? u / 0.06
            : 1;

      const stride = wt * 6.4;
      const sinS = Math.sin(stride);
      const cosS = Math.cos(stride);

      boy.hips.position.y = CHARACTER_DIMS.HIP_STAND_Y + Math.abs(sinS) * 0.025 * strideFade;
      boy.hips.rotation.set(0, sinS * 0.075 * strideFade, sinS * 0.024 * strideFade);
      // Slight cheerful forward lean carrying the backpack
      boy.spine.rotation.set(0.08 * strideFade + 0.03, -sinS * 0.085 * strideFade, 0);
      // Head looks forward and slightly up toward the school clock tower as he arrives
      boy.head.rotation.set(isPausingAtGate ? -0.14 : -0.02, Math.sin(wt * 0.7) * 0.06, 0);
      boy.hairGroup.position.y = 0.016 + Math.abs(cosS) * 0.007 * strideFade;

      boy.leftHip.rotation.x = sinS * 0.48 * strideFade;
      boy.leftKnee.rotation.x = Math.max(0, -sinS * 0.62 + 0.1) * strideFade;
      boy.leftFoot.rotation.x = Math.sin(stride - 0.7) * 0.2 * strideFade;

      boy.rightHip.rotation.x = -sinS * 0.48 * strideFade;
      boy.rightKnee.rotation.x = Math.max(0, sinS * 0.62 + 0.1) * strideFade;
      boy.rightFoot.rotation.x = Math.sin(stride + Math.PI - 0.7) * 0.2 * strideFade;

      // Arms swing happily (left slightly steadying strap, right swinging freely)
      boy.leftShoulder.rotation.set(-sinS * 0.36 * strideFade, 0, -0.12);
      boy.leftElbow.rotation.set(-0.26 - Math.max(0, -sinS) * 0.24 * strideFade, 0, 0);
      boy.rightShoulder.rotation.set(sinS * 0.42 * strideFade, 0, 0.12);
      boy.rightElbow.rotation.set(-0.24 - Math.max(0, sinS) * 0.26 * strideFade, 0, 0);

      // Blinking
      if (wt >= nextBlink) {
        blinkProg = 0.001;
        nextBlink = wt + 3.0;
      }
      if (blinkProg > 0) {
        blinkProg += 0.14;
        boy.setBlink(Math.max(0, Math.min(1, blinkProg < 0.5 ? blinkProg * 2 : (1 - blinkProg) * 2)));
        if (blinkProg >= 1) {
          blinkProg = 0;
          boy.setBlink(0);
        }
      }

      world.update(wt);
    };

    replayRef.current = () => {
      journeyTime = 0;
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = w < 960 ? 46 : 42;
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

      if (!pausedRef.current) {
        journeyTime += delta;
        wallTime += delta;
      }
      updateWalkToSchool(journeyTime, wallTime);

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
      disposeBackpack();
      boy.dispose();
      world.dispose();
      unbindTheme();
      bgTex.dispose();
      envTarget.texture.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      replayRef.current = null;
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-x-0 bottom-0 top-[46%] h-[54%] opacity-65 md:inset-0 md:top-0 md:h-full md:opacity-100 w-full z-0"
      aria-label="Interactive 3D scene of a boy with a school backpack walking toward a school along a sunlit tree-lined road"
    />
  );
}
