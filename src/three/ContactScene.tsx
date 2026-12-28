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

export interface ContactSceneProps {
  /** Incremented each time the user clicks Send Message to trigger the paper airplane launch */
  sendToken: number;
  resetToken: number;
}

function createLetterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = 'rgba(20, 83, 45, 0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 344);

  // Clean decorative letter header
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Hello Abirai,', 48, 86);

  // Crisp ruled ink lines representing a message letter
  [
    [48, 134, 410],
    [48, 168, 372],
    [48, 202, 396],
    [48, 236, 268],
  ].forEach(([x, y, w]) => {
    ctx.fillStyle = '#b9cbbd';
    ctx.fillRect(x, y, w, 9);
  });

  ctx.fillStyle = '#0f766e';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('Sent via portfolio contact', 48, 318);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildPaperPlane(): THREE.Group {
  const plane = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e9dd,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // Left wing
  const leftGeo = new THREE.BufferGeometry();
  leftGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0.0, 0.0, 0.24,   // nose
        -0.18, 0.04, -0.18, // wingtip
        -0.025, 0.0, -0.16, // spine left
      ],
      3
    )
  );
  leftGeo.computeVertexNormals();
  plane.add(new THREE.Mesh(leftGeo, paperMat));

  // Right wing
  const rightGeo = new THREE.BufferGeometry();
  rightGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0.0, 0.0, 0.24,
        0.025, 0.0, -0.16,
        0.18, 0.04, -0.18,
      ],
      3
    )
  );
  rightGeo.computeVertexNormals();
  plane.add(new THREE.Mesh(rightGeo, paperMat));

  // Keel folds underneath
  const keelL = new THREE.BufferGeometry();
  keelL.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0.0, 0.0, 0.24,
        -0.025, 0.0, -0.16,
        0.0, -0.065, -0.15,
      ],
      3
    )
  );
  keelL.computeVertexNormals();
  plane.add(new THREE.Mesh(keelL, shadeMat));

  const keelR = new THREE.BufferGeometry();
  keelR.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0.0, 0.0, 0.24,
        0.0, -0.065, -0.15,
        0.025, 0.0, -0.16,
      ],
      3
    )
  );
  keelR.computeVertexNormals();
  plane.add(new THREE.Mesh(keelR, shadeMat));

  return plane;
}

export function ContactScene({ sendToken, resetToken }: ContactSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sendTokenRef = useRef(sendToken);
  const resetCamRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    sendTokenRef.current = sendToken;
  }, [sendToken]);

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
    scene.fog = new THREE.Fog('#edf5ef', 7.5, 19);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const isNarrow = width < 900;
    const camera = new THREE.PerspectiveCamera(isNarrow ? 42 : 34, width / height, 0.1, 35);

    const defaultCamPos = (narrow: boolean) =>
      narrow ? new THREE.Vector3(0.0, 1.38, 2.75) : new THREE.Vector3(-0.98, 1.48, 3.18);
    const defaultTarget = (narrow: boolean) =>
      narrow ? new THREE.Vector3(0.0, 0.68, 0.0) : new THREE.Vector3(-0.74, 0.68, 0.0);

    camera.position.copy(defaultCamPos(isNarrow));
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget(isNarrow));
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false;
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

    // Studio Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xc7e0cd, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.5);
    keyLight.position.set(2.2, 5.2, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -2.0;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4f2dc, 0.72);
    rimLight.position.set(-3.0, 2.8, -3.0);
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
    const pedestalShadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.1, 2.1)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        })
      )
    );
    pedestalShadow.rotation.x = -Math.PI / 2;
    pedestalShadow.position.y = 0.005;
    scene.add(pedestalShadow);

    // ==================== ROUND OAK STUDIO PEDESTAL ====================
    const wood = createWoodTextures(maxAniso);
    track(wood.map);
    track(wood.roughnessMap);

    const oakMat = track(
      new THREE.MeshStandardMaterial({
        map: wood.map,
        roughnessMap: wood.roughnessMap,
        roughness: 0.7,
      })
    );
    const steelMat = track(
      new THREE.MeshStandardMaterial({ color: 0x223329, roughness: 0.4, metalness: 0.68 })
    );
    const brassMat = track(
      new THREE.MeshStandardMaterial({ color: 0xcba86a, roughness: 0.28, metalness: 0.88 })
    );

    const discBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.68, 0.72, 0.08, 40)),
      steelMat
    );
    discBase.position.y = 0.04;
    discBase.receiveShadow = true;
    discBase.castShadow = !isSoftwareGl;
    scene.add(discBase);

    const discTop = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.64, 0.64, 0.055, 40)),
      oakMat
    );
    discTop.position.y = 0.105;
    discTop.receiveShadow = true;
    discTop.castShadow = !isSoftwareGl;
    scene.add(discTop);

    // Tiny potted plant accent on left side of pedestal
    const pot = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.085, 0.068, 0.125, 20)),
      track(new THREE.MeshStandardMaterial({ color: 0xb97c5c, roughness: 0.84 }))
    );
    pot.position.set(-0.4, 0.195, 0.12);
    pot.castShadow = !isSoftwareGl;
    scene.add(pot);
    const leafMatA = track(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.65 }));
    const leafMatB = track(new THREE.MeshStandardMaterial({ color: 0x3f8f59, roughness: 0.6 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.032, 0.12, 7)),
        i % 2 === 0 ? leafMatA : leafMatB
      );
      leaf.position.set(-0.4 + Math.cos(a) * 0.04, 0.305, 0.12 + Math.sin(a) * 0.04);
      leaf.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
      scene.add(leaf);
    }

    // ==================== FLOATING TACTILE ENVELOPE & LETTER ====================
    const envGroup = new THREE.Group();
    envGroup.position.set(0.05, 0.68, 0.0);
    envGroup.rotation.y = -0.22;
    scene.add(envGroup);

    const envW = 0.88;
    const envH = 0.56;
    const envD = 0.048;

    const envMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf9f5ea, roughness: 0.78, metalness: 0.02 })
    );
    const envInnerMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd9e8dc, roughness: 0.82 })
    );

    // Envelope main body
    const envBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(envW, envH, envD)),
      envMat
    );
    envBody.castShadow = !isSoftwareGl;
    envBody.receiveShadow = true;
    envGroup.add(envBody);

    // Forest green trim pocket fold lines on front face
    const trimShape = new THREE.Shape();
    trimShape.moveTo(-envW / 2, -envH / 2);
    trimShape.lineTo(envW / 2, -envH / 2);
    trimShape.lineTo(0, 0.05);
    trimShape.closePath();
    const frontPocket = new THREE.Mesh(
      track(new THREE.ShapeGeometry(trimShape)),
      envInnerMat
    );
    frontPocket.position.z = envD / 2 + 0.002;
    envGroup.add(frontPocket);

    // Peeking letter card with procedural ruled text
    const letterTex = track(createLetterTexture(maxAniso));
    const letterMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(envW * 0.82, envH * 0.82, 0.012)),
      track(
        new THREE.MeshStandardMaterial({
          map: letterTex,
          roughness: 0.86,
        })
      )
    );
    letterMesh.position.set(0, 0.24, 0.0);
    letterMesh.castShadow = !isSoftwareGl;
    envGroup.add(letterMesh);

    // Articulated top triangular flap
    const flapPivot = new THREE.Group();
    flapPivot.position.set(0, envH / 2, envD / 2 + 0.004);
    envGroup.add(flapPivot);

    const flapShape = new THREE.Shape();
    flapShape.moveTo(-envW / 2, 0);
    flapShape.lineTo(envW / 2, 0);
    flapShape.lineTo(0, -envH * 0.56);
    flapShape.closePath();
    const flapMesh = new THREE.Mesh(
      track(new THREE.ShapeGeometry(flapShape)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0x166534,
          roughness: 0.65,
          side: THREE.DoubleSide,
        })
      )
    );
    flapPivot.add(flapMesh);

    // Brass-ringed emerald wax seal centered on flap tip
    const seal = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.068, 0.072, 0.018, 24)),
      brassMat
    );
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, -envH * 0.52, 0.012);
    flapPivot.add(seal);

    // Default open flap showing the peeking letter
    flapPivot.rotation.x = -2.25;

    // ==================== ORBITING / LAUNCHING PAPER AIRPLANE ====================
    const airplane = buildPaperPlane();
    airplane.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        track(obj.geometry);
        if (obj.material instanceof THREE.Material) track(obj.material);
        obj.castShadow = !isSoftwareGl;
      }
    });
    scene.add(airplane);

    // Subtle floating brass ring behind envelope
    const ring = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.62, 0.012, 12, 48)),
      brassMat
    );
    ring.position.set(0.05, 0.72, -0.22);
    scene.add(ring);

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
    let seenSendToken = sendToken;
    let sendAnimTime = -1; // >= 0 while celebrating a sent message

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
          frameId = window.setTimeout(cb, 70);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      elapsed += delta;

      if (sendTokenRef.current !== seenSendToken) {
        seenSendToken = sendTokenRef.current;
        sendAnimTime = 0;
      }

      if (sendAnimTime >= 0) {
        sendAnimTime += delta;
        // Tuck letter inside & fold flap shut, then reopen gently after 3.2s
        const t = sendAnimTime;
        const closing = t < 2.6;
        letterMesh.position.y = THREE.MathUtils.damp(
          letterMesh.position.y,
          closing ? 0.0 : 0.24,
          6,
          delta
        );
        flapPivot.rotation.x = THREE.MathUtils.damp(
          flapPivot.rotation.x,
          closing ? 0.0 : -2.25,
          6,
          delta
        );

        // Swoop paper airplane upward and around joyfully
        const p = Math.min(1, t / 2.2);
        const angle = p * Math.PI * 2;
        const r = 0.72 + Math.sin(p * Math.PI) * 0.48;
        airplane.position.set(
          0.05 + Math.cos(angle) * r,
          0.74 + Math.sin(p * Math.PI) * 0.62,
          Math.sin(angle) * 0.55
        );
        airplane.rotation.set(-0.22 * Math.cos(p * Math.PI), -angle, 0.28);

        if (t > 3.6) {
          sendAnimTime = -1;
        }
      } else {
        // Gentle idle bob + lazy paper airplane loop
        letterMesh.position.y = THREE.MathUtils.damp(
          letterMesh.position.y,
          0.24 + Math.sin(elapsed * 1.4) * 0.025,
          4,
          delta
        );
        flapPivot.rotation.x = THREE.MathUtils.damp(flapPivot.rotation.x, -2.25, 4, delta);

        const orbit = elapsed * 0.68;
        airplane.position.set(
          0.05 + Math.cos(orbit) * 0.78,
          0.86 + Math.sin(orbit * 1.6) * 0.09,
          Math.sin(orbit) * 0.46
        );
        airplane.rotation.set(-0.1, -orbit, 0.16);
      }

      envGroup.position.y = 0.68 + Math.sin(elapsed * 1.25) * 0.032;
      envGroup.rotation.y = -0.22 + Math.sin(elapsed * 0.6) * 0.08;
      ring.rotation.z = elapsed * 0.22;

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
      aria-label="Interactive 3D floating envelope with peeking letter and orbiting paper airplane"
    />
  );
}
