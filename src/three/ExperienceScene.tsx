import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createFormalBoy } from './createFormalBoy';
import { bindSceneTheme, createBackdropGradientTexture } from './textures';

export interface ExperienceSceneProps {
  paused: boolean;
}

export function ExperienceScene({ paused }: ExperienceSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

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

    const scene = new THREE.Scene();
    const bgTex = createBackdropGradientTexture();
    scene.background = bgTex;
    scene.fog = new THREE.Fog('#edf5ef', 7.5, 17.5);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const isNarrow = width < 900;
    const camera = new THREE.PerspectiveCamera(isNarrow ? 40 : 34, width / height, 0.1, 35);

    // Frame the formal boy holding his laptop cleanly on the RIGHT side on desktop!
    if (isNarrow) {
      camera.position.set(0.3, 1.4, 4.4);
    } else {
      camera.position.set(-0.55, 1.38, 4.15);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(isNarrow ? 0 : -0.78, 0.94, 0);
    if (isNarrow) {
      controls.target.set(0, 0.92, 0);
    } else {
      // Looking slightly left puts the boy (at x = +0.18? Wait: place boy at x = +0.05 and target x = -0.78 so he sits nicely at ~68% right!)
      controls.target.set(-0.78, 0.94, 0);
    }
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false; // Scroll/pinch zoom disabled as requested
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minPolarAngle = Math.PI / 6;
    controls.update();

    // Crisp airy white-green executive studio lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xc7e0cd, 1.12);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.5);
    keyLight.position.set(-2.6, 5.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -2.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xcff0d9, 0.78);
    rimLight.position.set(3.8, 3.0, -3.2);
    scene.add(rimLight);

    // Seamless bright matte floor + subtle sage circular stage disc
    const floorGeo = new THREE.PlaneGeometry(32, 32);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf0f6f1,
      roughness: 0.94,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const stageDiscGeo = new THREE.CylinderGeometry(1.15, 1.18, 0.024, 48);
    const stageDiscMat = new THREE.MeshStandardMaterial({
      color: 0xdceade,
      roughness: 0.92,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const unbindTheme = bindSceneTheme({
      scene,
      lightBg: bgTex,
      lightFogHex: '#edf5ef',
      hemiLight: hemi,
      lightHemiGround: 0xc7e0cd,
      lightHemiIntensity: 1.12,
      floorMat,
      onAfterApply: () => {
        const isDark = document.documentElement.dataset.theme === 'dark';
        stageDiscMat.color.setHex(isDark ? 0x1a2c22 : 0xdceade);
      },
    });
    const stageDisc = new THREE.Mesh(stageDiscGeo, stageDiscMat);
    stageDisc.position.set(0.05, 0.012, 0);
    stageDisc.receiveShadow = true;
    scene.add(stageDisc);

    // Build formal anime boy standing confidently at slight 3/4 angle holding open laptop
    const boy = createFormalBoy(renderer.capabilities.getMaxAnisotropy(), !isSoftwareGl);
    boy.root.position.set(0.05, 0.024, 0);
    boy.root.rotation.y = -0.34; // Natural friendly 3/4 pose toward viewer
    scene.add(boy.root);

    // Minimalist tall studio accent plant behind him on the far right for botanical balance
    const potGroup = new THREE.Group();
    potGroup.position.set(1.02, 0.0, -0.78);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.125, 0.34, 22),
      new THREE.MeshStandardMaterial({ color: 0xf4f6f3, roughness: 0.25 })
    );
    pot.position.y = 0.17;
    pot.castShadow = !isSoftwareGl;
    potGroup.add(pot);

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.158, 0.158, 0.02, 18),
      new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.95 })
    );
    soil.position.y = 0.33;
    potGroup.add(soil);

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.13, 0.08, 0.15, 0.26, 0, 0.4);
    leafShape.bezierCurveTo(-0.15, 0.26, -0.13, 0.08, 0, 0);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.008, bevelEnabled: false, curveSegments: 8 });
    leafGeo.rotateX(Math.PI / 2);
    const leafMatA = new THREE.MeshStandardMaterial({ color: 0x3b7e4e, roughness: 0.68 });
    const leafMatB = new THREE.MeshStandardMaterial({ color: 0x5ca066, roughness: 0.64 });

    [
      { h: 0.56, ry: 0.4, rx: -0.45, s: 1.0 },
      { h: 0.72, ry: 1.8, rx: -0.35, s: 0.94 },
      { h: 0.64, ry: 3.1, rx: -0.48, s: 0.9 },
      { h: 0.82, ry: 4.5, rx: -0.32, s: 0.96 },
      { h: 0.48, ry: 5.5, rx: -0.55, s: 0.82 },
    ].forEach((cfg, idx) => {
      const g = new THREE.Group();
      g.rotation.y = cfg.ry;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.014, cfg.h, 8),
        leafMatA
      );
      stem.position.set(0, 0.33 + cfg.h * 0.48, 0.05);
      stem.rotation.x = 0.2;
      g.add(stem);

      const blade = new THREE.Mesh(leafGeo, idx % 2 === 0 ? leafMatA : leafMatB);
      blade.position.set(0, 0.33 + cfg.h * 0.92, 0.12);
      blade.rotation.x = cfg.rx;
      blade.scale.setScalar(cfg.s);
      blade.castShadow = !isSoftwareGl;
      g.add(blade);
      potGroup.add(g);
    });
    scene.add(potGroup);

    // Subtle floating minimalist geometric emerald accent cubes softly drifting behind pedestal
    const accentGeo = new THREE.OctahedronGeometry(0.055, 0);
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x3b8c58,
      roughness: 0.32,
      metalness: 0.25,
    });
    const accents = [
      { x: -0.68, y: 1.65, z: -0.55, phase: 0.2 },
      { x: 0.72, y: 1.85, z: -0.35, phase: 1.8 },
      { x: 0.86, y: 1.05, z: 0.28, phase: 3.1 },
    ].map((a) => {
      const m = new THREE.Mesh(accentGeo, accentMat);
      m.position.set(a.x, a.y, a.z);
      scene.add(m);
      return { mesh: m, ...a };
    });

    // Subtle mouse gaze tracking
    let px = 0;
    let py = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      px = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      py = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = w < 900 ? 40 : 34;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();
    let animTime = 0;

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
        animTime += delta;
      }
      boy.update(animTime, px, py);

      accents.forEach((a) => {
        a.mesh.position.y = a.y + Math.sin(animTime * 1.4 + a.phase) * 0.08;
        a.mesh.rotation.y = animTime * 0.65 + a.phase;
        a.mesh.rotation.x = animTime * 0.4 + a.phase;
      });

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
      controls.dispose();
      boy.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      stageDiscGeo.dispose();
      stageDiscMat.dispose();
      leafGeo.dispose();
      leafMatA.dispose();
      leafMatB.dispose();
      accentGeo.dispose();
      accentMat.dispose();
      unbindTheme();
      bgTex.dispose();
      envTarget.texture.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-x-0 bottom-0 top-[44%] h-[56%] opacity-70 md:inset-0 md:top-0 md:h-full md:opacity-100 w-full z-0"
      aria-label="Interactive 3D scene of an anime-style boy wearing a formal suit and holding an open laptop"
    />
  );
}
