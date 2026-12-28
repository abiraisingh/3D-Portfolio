import * as THREE from 'three';

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

export function createToonGradientMap(): THREE.DataTexture {
  // Smooth 4-band stylized anime shading ramp (warm shadow -> mid -> crisp light -> highlight)
  const data = new Uint8Array([
    132, 132, 132, 255,
    185, 185, 185, 255,
    232, 232, 232, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const { canvas, ctx } = makeCanvas(1024, 512);
  // Warm Scandinavian light oak base
  ctx.fillStyle = '#d7b892';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle plank bands
  const plankCount = 6;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const shade = (p % 3 - 1) * 7;
    ctx.fillStyle = `rgb(${215 + shade}, ${184 + shade}, ${146 + shade})`;
    ctx.fillRect(0, y0, 1024, plankH);

    // Fine wood grain fibers
    for (let i = 0; i < 42; i++) {
      const gy = y0 + (i / 42) * plankH;
      const alpha = 0.04 + (Math.sin(i * 1.9 + p * 3.1) * 0.5 + 0.5) * 0.09;
      ctx.strokeStyle = i % 5 === 0 ? `rgba(116, 79, 44, ${alpha})` : `rgba(160, 118, 72, ${alpha})`;
      ctx.lineWidth = 1 + (i % 3) * 0.6;
      ctx.beginPath();
      for (let x = 0; x <= 1024; x += 32) {
        const wave = Math.sin(x * 0.008 + i * 0.7 + p * 2.0) * 3.2;
        if (x === 0) ctx.moveTo(x, gy + wave);
        else ctx.lineTo(x, gy + wave);
      }
      ctx.stroke();
    }

    // Subtle knot in selected planks
    if (p === 1 || p === 4) {
      const kx = p === 1 ? 310 : 720;
      const ky = y0 + plankH * 0.52;
      const grad = ctx.createRadialGradient(kx, ky, 2, kx, ky, 26);
      grad.addColorStop(0, 'rgba(112, 75, 42, 0.25)');
      grad.addColorStop(0.5, 'rgba(140, 96, 56, 0.12)');
      grad.addColorStop(1, 'rgba(140, 96, 56, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Plank seam
    ctx.strokeStyle = 'rgba(104, 72, 42, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(1024, y0);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  // Roughness map (linear)
  const r = makeCanvas(512, 256);
  r.ctx.fillStyle = '#a8a8a8';
  r.ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * 256;
    const v = 152 + Math.floor(Math.sin(i * 1.4) * 22);
    r.ctx.strokeStyle = `rgb(${v},${v},${v})`;
    r.ctx.lineWidth = 1.5;
    r.ctx.beginPath();
    r.ctx.moveTo(0, y);
    r.ctx.lineTo(512, y);
    r.ctx.stroke();
  }
  const roughnessMap = new THREE.CanvasTexture(r.canvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

export function createFabricTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = alt ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(x, y, 3, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createKeyboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256);
  ctx.fillStyle = '#1e2421';
  ctx.fillRect(0, 0, 512, 256);

  const rows = [14, 14, 13, 12, 8];
  const padX = 18;
  const padY = 18;
  const usableW = 512 - padX * 2;
  const usableH = 256 - padY * 2;
  const rowH = usableH / rows.length;

  rows.forEach((count, rIdx) => {
    const y = padY + rIdx * rowH + 3;
    const h = rowH - 7;
    if (rIdx === rows.length - 1) {
      // Spacebar bottom row
      const widths = [1, 1, 1, 4.6, 1, 1, 1, 1];
      const total = widths.reduce((a, b) => a + b, 0);
      let cx = padX;
      widths.forEach((w) => {
        const kw = (w / total) * usableW - 4;
        ctx.fillStyle = '#2d3531';
        ctx.beginPath();
        ctx.roundRect(cx + 2, y, kw, h, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        ctx.stroke();
        cx += (w / total) * usableW;
      });
    } else {
      const kw = usableW / count;
      for (let c = 0; c < count; c++) {
        const x = padX + c * kw + 2.5;
        ctx.fillStyle = rIdx === 0 ? '#29302d' : '#313935';
        ctx.beginPath();
        ctx.roundRect(x, y, kw - 5, h, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLaptopScreenTexture(maxAnisotropy: number): {
  texture: THREE.CanvasTexture;
  updateTyping: (time: number, typingIntensity: number) => void;
} {
  const { canvas, ctx } = makeCanvas(512, 320);

  const codeLines = [
    { indent: 0, parts: [['#5eead4', 'import '], ['#e2e8f0', '{ useState } '], ['#5eead4', 'from '], ['#a7f3d0', "'react'"]] },
    { indent: 0, parts: [['#5eead4', 'import '], ['#e2e8f0', 'express '], ['#5eead4', 'from '], ['#a7f3d0', "'express'"]] },
    { indent: 0, parts: [] },
    { indent: 0, parts: [['#86efac', 'export function '], ['#fde68a', 'Portfolio'], ['#cbd5e1', '() {']] },
    { indent: 1, parts: [['#5eead4', 'const '], ['#e2e8f0', 'stack = ['], ['#a7f3d0', "'React', 'Node', 'MongoDB'"], ['#e2e8f0', '];']] },
    { indent: 1, parts: [['#5eead4', 'const '], ['#e2e8f0', '[ready, setReady] = '], ['#fde68a', 'useState'], ['#e2e8f0', '(true);']] },
    { indent: 0, parts: [] },
    { indent: 1, parts: [['#86efac', 'return '], ['#cbd5e1', '(']] },
    { indent: 2, parts: [['#6ee7b7', '<main '], ['#fde68a', 'className'], ['#e2e8f0', '='], ['#a7f3d0', '"workspace"'], ['#6ee7b7', '>']] },
    { indent: 3, parts: [['#6ee7b7', '<h1>'], ['#f1f5f9', 'Abirai Singh'], ['#6ee7b7', '</h1>']] },
    { indent: 3, parts: [['#6ee7b7', '<p>'], ['#cbd5e1', 'Full Stack MERN Dev'], ['#6ee7b7', '</p>']] },
    { indent: 2, parts: [['#6ee7b7', '</main>']] },
    { indent: 1, parts: [['#cbd5e1', ');']] },
    { indent: 0, parts: [['#cbd5e1', '}']] },
  ];

  const draw = (time: number, typingIntensity: number) => {
    // Deep forest-slate IDE background
    ctx.fillStyle = '#0d1914';
    ctx.fillRect(0, 0, 512, 320);

    // Top window chrome bar
    ctx.fillStyle = '#14241d';
    ctx.fillRect(0, 0, 512, 24);
    ['#ef4444', '#f59e0b', '#22c55e'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(14 + i * 14, 12, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#8aa896';
    ctx.font = '11px monospace';
    ctx.fillText('portfolio — App.tsx', 64, 15.5);

    // Left sidebar explorer
    ctx.fillStyle = '#101f19';
    ctx.fillRect(0, 24, 96, 296);
    ctx.fillStyle = '#20382e';
    ctx.fillRect(0, 62, 96, 20);
    const files = ['src/', 'App.tsx', 'server.ts', 'models/', 'api.ts', 'styles.css'];
    files.forEach((f, idx) => {
      ctx.fillStyle = idx === 1 ? '#86efac' : '#6c8a79';
      ctx.font = '10px monospace';
      ctx.fillText(f, idx === 0 || idx === 3 ? 10 : 18, 52 + idx * 22);
    });

    // Code editor area
    const visibleFactor = typingIntensity > 0.05 ? 1 : 0.72;
    const totalChars = typingIntensity > 0.05 ? Math.floor(8 + ((time * 18) % 24)) : 24;

    codeLines.forEach((line, lIdx) => {
      const y = 46 + lIdx * 15;
      // Line number
      ctx.fillStyle = '#3f5a4b';
      ctx.font = '10px monospace';
      ctx.fillText(String(lIdx + 1).padStart(2, ' '), 106, y);

      let x = 132 + line.indent * 16;
      line.parts.forEach(([color, txt]) => {
        ctx.fillStyle = color;
        ctx.font = '11px monospace';
        const show = lIdx === 10 && typingIntensity > 0.05 ? txt.slice(0, Math.min(txt.length, totalChars)) : txt;
        ctx.fillText(show, x, y);
        x += ctx.measureText(show).width;
      });

      // Caret on active line
      if (lIdx === 10 && Math.sin(time * 6) > 0 && typingIntensity > 0.05) {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x + 1, y - 9, 2, 12);
      }
    });

    // Bottom terminal panel
    ctx.fillStyle = '#09120e';
    ctx.fillRect(96, 258, 416, 62);
    ctx.strokeStyle = '#1f362c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(96, 258);
    ctx.lineTo(512, 258);
    ctx.stroke();

    ctx.fillStyle = '#4ade80';
    ctx.font = '10px monospace';
    ctx.fillText('$ npm run dev', 108, 276);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('  VITE v8 ready — Local: http://localhost:3000', 108, 293);
    ctx.fillStyle = '#6c8a79';
    ctx.fillText(`  compiled cleanly ${visibleFactor > 0.9 ? '✓' : '...'}`, 108, 309);
  };

  draw(0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  let lastFrame = -1;
  const updateTyping = (time: number, typingIntensity: number) => {
    const quantized = Math.floor(time * 6);
    if (quantized === lastFrame) return;
    lastFrame = quantized;
    draw(time, typingIntensity);
    texture.needsUpdate = true;
  };

  return { texture, updateTyping };
}

export function createAnimeFaceTexture(maxAnisotropy: number): {
  texture: THREE.CanvasTexture;
  setBlink: (blinkAmount: number) => void;
} {
  const { canvas, ctx } = makeCanvas(512, 512);

  const drawFace = (blink: number) => {
    // Warm ivory-peach anime skin base
    ctx.fillStyle = '#f8dfcb';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle soft cheek blush
    const drawBlush = (cx: number, cy: number) => {
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
      g.addColorStop(0, 'rgba(235, 134, 118, 0.28)');
      g.addColorStop(1, 'rgba(235, 134, 118, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 48, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawBlush(158, 306);
    drawBlush(354, 306);

    // Eye drawing helper (crisp modern anime style, dark emerald-hazel iris)
    const drawEye = (cx: number, side: -1 | 1) => {
      const cy = 248;
      const openScale = Math.max(0.06, 1 - blink);

      ctx.save();
      ctx.translate(cx, cy);

      if (blink > 0.78) {
        // Closed happy-calm blink arc
        ctx.strokeStyle = '#241e1b';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-36, 6);
        ctx.quadraticCurveTo(0, 18, 36, 4);
        ctx.stroke();
      } else {
        ctx.scale(1, openScale);

        // Sclera (white with soft upper lash shadow)
        ctx.beginPath();
        ctx.moveTo(-38, -2);
        ctx.quadraticCurveTo(0, -40, 38, -4);
        ctx.quadraticCurveTo(32, 30, 0, 32);
        ctx.quadraticCurveTo(-32, 30, -38, -2);
        ctx.closePath();
        ctx.fillStyle = '#fcfdfc';
        ctx.fill();

        ctx.save();
        ctx.clip();

        // Subtle cool shadow under upper lid
        const lidShadow = ctx.createLinearGradient(0, -36, 0, 6);
        lidShadow.addColorStop(0, 'rgba(130, 148, 138, 0.34)');
        lidShadow.addColorStop(1, 'rgba(130, 148, 138, 0)');
        ctx.fillStyle = lidShadow;
        ctx.fillRect(-44, -40, 88, 52);

        // Large expressive anime iris (deep forest-emerald & warm teal)
        const irisX = side * -2;
        const irisGrad = ctx.createLinearGradient(0, -28, 0, 30);
        irisGrad.addColorStop(0, '#0f2b1f');
        irisGrad.addColorStop(0.42, '#1d5e3f');
        irisGrad.addColorStop(0.82, '#3b9b69');
        irisGrad.addColorStop(1, '#79d29f');
        ctx.fillStyle = irisGrad;
        ctx.beginPath();
        ctx.ellipse(irisX, 2, 23, 27, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dark outer iris ring
        ctx.strokeStyle = '#0f2419';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Pupil
        ctx.fillStyle = '#0b1812';
        ctx.beginPath();
        ctx.ellipse(irisX, 2, 9.5, 12.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Bright anime catchlight sparkles
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(irisX - 9, -11, 7.5, 6.2, -0.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.beginPath();
        ctx.arc(irisX + 10, 10, 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Thick crisp upper eyelash line
        ctx.strokeStyle = '#1c1715';
        ctx.lineWidth = 9.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-40, -1);
        ctx.quadraticCurveTo(0, -39, 39, -3);
        ctx.stroke();

        // Tapered outer wing
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(side * 33, -7);
        ctx.lineTo(side * 44, -12);
        ctx.stroke();

        // Subtle delicate lower lash
        ctx.strokeStyle = 'rgba(60, 44, 38, 0.35)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-22, 31);
        ctx.quadraticCurveTo(0, 34, 22, 30);
        ctx.stroke();
      }
      ctx.restore();

      // Eyebrow (friendly confident dark-brown anime arc)
      ctx.strokeStyle = '#251e1a';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 34, 198 + blink * 5);
      ctx.quadraticCurveTo(cx, 186 + blink * 4, cx + 34, 196 + blink * 5);
      ctx.stroke();
    };

    drawEye(172, -1);
    drawEye(340, 1);

    // Subtle anime nose mark
    ctx.fillStyle = 'rgba(176, 126, 98, 0.55)';
    ctx.beginPath();
    ctx.ellipse(256, 314, 4.5, 7, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Warm friendly slight smile
    ctx.strokeStyle = '#8b5242';
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(226, 360);
    ctx.quadraticCurveTo(256, 379, 288, 358);
    ctx.stroke();

    // Tiny subtle lower lip shadow
    ctx.strokeStyle = 'rgba(190, 128, 108, 0.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(246, 382);
    ctx.quadraticCurveTo(256, 386, 266, 382);
    ctx.stroke();
  };

  drawFace(0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  let lastBlinkQuant = -1;
  const setBlink = (blinkAmount: number) => {
    const q = Math.round(blinkAmount * 10);
    if (q === lastBlinkQuant) return;
    lastBlinkQuant = q;
    drawFace(q / 10);
    texture.needsUpdate = true;
  };

  return { texture, setBlink };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
  g.addColorStop(0, 'rgba(18, 42, 26, 0.28)');
  g.addColorStop(0.55, 'rgba(24, 52, 34, 0.12)');
  g.addColorStop(1, 'rgba(24, 52, 34, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBackdropGradientTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, '#f6fbf7');
  g.addColorStop(0.78, '#e3f1e6');
  g.addColorStop(1, '#d2e6d7');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle airy botanical radial bloom on upper right behind study desk
  const r = ctx.createRadialGradient(410, 140, 20, 410, 140, 290);
  r.addColorStop(0, 'rgba(194, 228, 202, 0.5)');
  r.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDarkBackdropGradientTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#0a120d');
  g.addColorStop(0.45, '#0f1c15');
  g.addColorStop(0.78, '#14261c');
  g.addColorStop(1, '#193124');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle calm emerald twilight ambient bloom
  const r = ctx.createRadialGradient(380, 140, 20, 380, 140, 310);
  r.addColorStop(0, 'rgba(52, 211, 153, 0.14)');
  r.addColorStop(1, 'rgba(10, 18, 13, 0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function bindSceneTheme(opts: {
  scene: THREE.Scene;
  lightBg: THREE.CanvasTexture;
  lightFogHex: string;
  darkFogHex?: string;
  hemiLight?: THREE.HemisphereLight;
  lightHemiSky?: number;
  lightHemiGround?: number;
  lightHemiIntensity?: number;
  floorMat?: THREE.MeshStandardMaterial;
  lightFloorColor?: number;
  darkFloorColor?: number;
  onAfterApply?: () => void;
}): () => void {
  const darkBg = createDarkBackdropGradientTexture();
  const darkFog = new THREE.Color(opts.darkFogHex ?? '#0f1c15');
  const lightFog = new THREE.Color(opts.lightFogHex);

  const apply = (isDark: boolean) => {
    opts.scene.background = isDark ? darkBg : opts.lightBg;
    if (opts.scene.fog && 'color' in opts.scene.fog) {
      opts.scene.fog.color.copy(isDark ? darkFog : lightFog);
    }
    if (opts.hemiLight) {
      opts.hemiLight.color.setHex(isDark ? 0xa7d4ba : (opts.lightHemiSky ?? 0xffffff));
      opts.hemiLight.groundColor.setHex(isDark ? 0x1a2d22 : (opts.lightHemiGround ?? 0xc7e0cd));
      opts.hemiLight.intensity = isDark
        ? Math.max(0.68, (opts.lightHemiIntensity ?? 1.12) * 0.65)
        : (opts.lightHemiIntensity ?? 1.12);
    }
    if (opts.floorMat) {
      opts.floorMat.color.setHex(
        isDark ? (opts.darkFloorColor ?? 0x101c15) : (opts.lightFloorColor ?? 0xf0f6f1)
      );
    }
    opts.onAfterApply?.();
  };

  apply(typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark');

  const onThemeEvent = (e: Event) => {
    const mode = (e as CustomEvent<'light' | 'dark'>).detail;
    apply(mode === 'dark');
  };
  window.addEventListener('portfolio-theme-change', onThemeEvent);

  return () => {
    window.removeEventListener('portfolio-theme-change', onThemeEvent);
    darkBg.dispose();
  };
}

