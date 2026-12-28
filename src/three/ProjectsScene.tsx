import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PROJECTS, type ProjectItem } from '../data/projects';
import {
  bindSceneTheme,
  createBackdropGradientTexture,
  createContactShadowTexture,
  createWoodTextures,
} from './textures';

export interface ProjectsSceneProps {
  activeIndex: number;
  onPrev: () => void;
  onNext: () => void;
  resetToken: number;
}

const PAGE_W = 0.72;
const PAGE_H = 0.94;
const BLOCK_H = 0.056;
const PAGE_TOP_Y = 0.022 + BLOCK_H;
const SEG_X = 28;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
  }
  return curY + lineHeight;
}

function createLeftTextPageTexture(
  project: ProjectItem,
  total: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1000;
  const ctx = canvas.getContext('2d')!;

  // Warm crisp cream book paper
  const paperGrad = ctx.createLinearGradient(0, 0, 768, 0);
  paperGrad.addColorStop(0, '#fcfaf4');
  paperGrad.addColorStop(0.86, '#f9f5eb');
  paperGrad.addColorStop(1, '#e6dfd0'); // subtle gutter shade near spine
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, 768, 1000);

  // Subtle decorative inset frame
  ctx.strokeStyle = 'rgba(20, 83, 45, 0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 52, 656, 896);

  // Header label
  ctx.fillStyle = project.accentColor;
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`PROJECT ${project.index} OF 0${total}`, 84, 96);

  // Crisp accent rule
  ctx.fillStyle = project.accentColor;
  ctx.fillRect(84, 138, 110, 6);

  // Bold Project Name
  ctx.fillStyle = '#0c1a11';
  ctx.font = 'bold 54px sans-serif';
  const afterTitleY = wrapText(ctx, project.title, 84, 184, 580, 66);

  // Subtitle
  ctx.fillStyle = project.accentColor;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(project.subtitle, 84, afterTitleY + 18);

  // Small clean divider
  ctx.fillStyle = '#d3dfd6';
  ctx.fillRect(84, afterTitleY + 70, 560, 2);

  // Readable project description
  ctx.fillStyle = '#1b2e22';
  ctx.font = '500 30px sans-serif';
  const afterDescY = wrapText(
    ctx,
    project.description,
    84,
    afterTitleY + 108,
    576,
    46
  );

  // Tech stack label
  ctx.fillStyle = '#476152';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('TECH STACK', 84, Math.max(afterDescY + 46, 730));

  ctx.fillStyle = '#14261b';
  ctx.font = '600 24px sans-serif';
  wrapText(ctx, project.tech, 84, Math.max(afterDescY + 84, 768), 576, 36);

  // Footer page number
  ctx.fillStyle = '#62796b';
  ctx.font = '500 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`— ${project.index} —`, 84, 892);
  ctx.textAlign = 'right';
  ctx.fillText('Click page to turn', 666, 892);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRightPicturePageTexture(
  project: ProjectItem,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1000;
  const ctx = canvas.getContext('2d')!;

  // Warm crisp cream book paper with gutter shading on left edge (spine)
  const paperGrad = ctx.createLinearGradient(0, 0, 768, 0);
  paperGrad.addColorStop(0, '#e3dcd0');
  paperGrad.addColorStop(0.14, '#f9f5eb');
  paperGrad.addColorStop(1, '#fcfaf4');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, 768, 1000);

  // Inset mat border
  ctx.strokeStyle = 'rgba(20, 83, 45, 0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 52, 656, 896);

  // Caption header
  ctx.fillStyle = '#4f6859';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('PROJECT PREVIEW', 98, 96);

  // Framed project artwork box
  const fx = 98;
  const fy = 152;
  const fw = 588;
  const fh = 610;

  ctx.save();
  drawRoundedRect(ctx, fx, fy, fw, fh, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#d3dfd6';
  ctx.stroke();
  ctx.clip();

  // App header bar inside illustration
  ctx.fillStyle = project.accentColor;
  ctx.fillRect(fx, fy, fw, 56);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  [fx + 28, fx + 50, fx + 72].forEach((cx) => {
    ctx.beginPath();
    ctx.arc(cx, fy + 28, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(project.title, fx + 100, fy + 28);

  if (project.screenTheme === 'velnora') {
    // Soft warm stone e-commerce backdrop
    ctx.fillStyle = '#fbfaf8';
    ctx.fillRect(fx, fy + 56, fw, fh - 56);

    // Top storefront banner
    ctx.fillStyle = '#18181b';
    drawRoundedRect(ctx, fx + 26, fy + 80, fw - 52, 108, 14);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde68a';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('VELNORA STOREFRONT', fx + 50, fy + 114);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Curated Essentials', fx + 50, fy + 150);

    // Accent shopping bag badge on right of banner
    ctx.fillStyle = '#d97706';
    drawRoundedRect(ctx, fx + fw - 122, fy + 104, 72, 60, 12);
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, fx + fw - 102, fy + 122, 32, 30, 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(fx + fw - 86, fy + 122, 9, Math.PI, 0);
    ctx.stroke();

    // 2x2 Product catalog grid
    const products = [
      { label: 'Linen Coat', price: '₹2,499', tint: '#e7e5e4', swatch: '#78350f' },
      { label: 'Studio Pack', price: '₹1,899', tint: '#e2e8f0', swatch: '#1e293b' },
      { label: 'Ceramic Mug', price: '₹699', tint: '#fef3c7', swatch: '#b45309' },
      { label: 'Desk Lamp', price: '₹1,499', tint: '#dcfce7', swatch: '#166534' },
    ];
    const cardW = (fw - 72) / 2;
    const cardH = 148;
    products.forEach((item, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = fx + 26 + col * (cardW + 20);
      const cy = fy + 208 + row * (cardH + 16);

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, cx, cy, cardW, cardH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = item.tint;
      drawRoundedRect(ctx, cx + 12, cy + 12, cardW - 24, 78, 8);
      ctx.fill();

      // Minimal product silhouette
      ctx.fillStyle = item.swatch;
      if (i === 0) {
        drawRoundedRect(ctx, cx + cardW / 2 - 22, cy + 24, 44, 54, 8);
        ctx.fill();
      } else if (i === 1) {
        drawRoundedRect(ctx, cx + cardW / 2 - 26, cy + 28, 52, 46, 10);
        ctx.fill();
      } else if (i === 2) {
        ctx.beginPath();
        ctx.arc(cx + cardW / 2, cy + 51, 22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(cx + cardW / 2 - 5, cy + 36, 10, 42);
        ctx.beginPath();
        ctx.moveTo(cx + cardW / 2 - 24, cy + 40);
        ctx.lineTo(cx + cardW / 2 + 24, cy + 40);
        ctx.lineTo(cx + cardW / 2 + 12, cy + 22);
        ctx.lineTo(cx + cardW / 2 - 12, cy + 22);
        ctx.closePath();
        ctx.fill();
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#18181b';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(item.label, cx + 16, cy + 114);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#15803d';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(item.price, cx + cardW - 16, cy + 114);
    });

    // Bottom Cashfree checkout bar
    ctx.fillStyle = '#0f766e';
    drawRoundedRect(ctx, fx + 26, fy + 532, fw - 52, 54, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Cashfree Verified Checkout · RLS Active', fx + fw / 2, fy + 560);
  } else if (project.screenTheme === 'portfolio') {
    // Light sage studio backdrop preview
    const bg = ctx.createLinearGradient(fx, fy + 56, fx, fy + fh);
    bg.addColorStop(0, '#eef7f0');
    bg.addColorStop(1, '#dcece0');
    ctx.fillStyle = bg;
    ctx.fillRect(fx, fy + 56, fw, fh - 56);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#14532d';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText("Hii, I'm", fx + 44, fy + 136);
    ctx.fillStyle = '#09140d';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('Abirai Singh', fx + 44, fy + 186);
    ctx.fillStyle = '#2b4234';
    ctx.font = '600 19px sans-serif';
    ctx.fillText('Full Stack · MERN · 3D Web', fx + 44, fy + 230);

    // Desk + laptop + lamp stylized studio scene
    ctx.fillStyle = '#b98d5f';
    drawRoundedRect(ctx, fx + 92, fy + 400, 404, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#26362c';
    ctx.fillRect(fx + 126, fy + 434, 20, 128);
    ctx.fillRect(fx + 442, fy + 434, 20, 128);

    // Laptop
    ctx.fillStyle = '#1f2937';
    drawRoundedRect(ctx, fx + 210, fy + 296, 170, 106, 10);
    ctx.fill();
    ctx.fillStyle = '#34d399';
    drawRoundedRect(ctx, fx + 222, fy + 308, 146, 82, 5);
    ctx.fill();
    // Little code lines on screen
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(fx + 238, fy + 328, 86, 8);
    ctx.fillRect(fx + 238, fy + 346, 108, 8);
    ctx.fillRect(fx + 238, fy + 364, 72, 8);

    // Plant on right of desk
    ctx.fillStyle = '#b97c5c';
    drawRoundedRect(ctx, fx + 422, fy + 356, 38, 44, 6);
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.arc(fx + 441, fy + 334, 28, 0, Math.PI * 2);
    ctx.fill();
    // Lamp on left of desk
    ctx.fillStyle = '#1f3628';
    ctx.fillRect(fx + 132, fy + 388, 44, 12);
    ctx.fillRect(fx + 148, fy + 312, 10, 78);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(fx + 134, fy + 312);
    ctx.lineTo(fx + 188, fy + 286);
    ctx.lineTo(fx + 196, fy + 318);
    ctx.closePath();
    ctx.fill();
  } else if (project.screenTheme === 'neoid') {
    // Crisp identity verification blue-slate backdrop
    const bg = ctx.createLinearGradient(fx, fy + 56, fx, fy + fh);
    bg.addColorStop(0, '#eff6ff');
    bg.addColorStop(1, '#dbeafe');
    ctx.fillStyle = bg;
    ctx.fillRect(fx, fy + 56, fw, fh - 56);

    // Main digital ID card
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, fx + 36, fy + 98, fw - 72, 290, 20);
    ctx.fill();

    // Subtle diagonal accent stripe on card
    ctx.fillStyle = '#1d4ed8';
    drawRoundedRect(ctx, fx + 36, fy + 98, fw - 72, 72, 20);
    ctx.fill();
    ctx.fillRect(fx + 36, fy + 138, fw - 72, 32);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#bfdbfe';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('NEOID · PRIVACY-FIRST DIGITAL ID', fx + 64, fy + 136);

    // Shield emblem on card right
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.moveTo(fx + fw - 92, fy + 114);
    ctx.lineTo(fx + fw - 66, fy + 122);
    ctx.lineTo(fx + fw - 66, fy + 144);
    ctx.quadraticCurveTo(fx + fw - 66, fy + 160, fx + fw - 92, fy + 166);
    ctx.quadraticCurveTo(fx + fw - 118, fy + 160, fx + fw - 118, fy + 144);
    ctx.lineTo(fx + fw - 118, fy + 122);
    ctx.closePath();
    ctx.fill();

    // Masked name & crypto ID details
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px sans-serif';
    ctx.fillText('HOLDER (MASKED)', fx + 64, fy + 216);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('A*** S****', fx + 64, fy + 252);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px sans-serif';
    ctx.fillText('ISSUED CRYPTO ID', fx + 64, fy + 298);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('NID-8F3A-91C0', fx + 64, fy + 332);

    // Stylized QR matrix inside white tile
    const qx = fx + fw - 196;
    const qy = fy + 206;
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, qx, qy, 130, 130, 12);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const corner =
          (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
        const bit = (r * 7 + c * 3) % 2 === 0;
        if (corner || bit) {
          ctx.fillRect(qx + 16 + c * 14, qy + 16 + r * 14, 11, 11);
        }
      }
    }

    // Bottom status tiles
    const tiles = [
      { title: 'Zero Photos', sub: 'No Biometrics', color: '#065f46', bg: '#d1fae5' },
      { title: 'Consent API', sub: 'Public Verify', color: '#1e40af', bg: '#dbeafe' },
      { title: 'Razorpay', sub: 'Signed Webhooks', color: '#6b21a8', bg: '#f3e8ff' },
    ];
    const tw = (fw - 96) / 3;
    tiles.forEach((tile, ti) => {
      const tx = fx + 36 + ti * (tw + 12);
      ctx.fillStyle = tile.bg;
      ctx.strokeStyle = tile.color;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, tx, fy + 422, tw, 92, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = tile.color;
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(tile.title, tx + tw / 2, fy + 458);
      ctx.fillStyle = '#334155';
      ctx.font = '600 14px sans-serif';
      ctx.fillText(tile.sub, tx + tw / 2, fy + 486);
    });

    // Bottom strip
    ctx.fillStyle = '#1e3a8a';
    drawRoundedRect(ctx, fx + 36, fy + 536, fw - 72, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Address-Free Access to Welfare & Aid', fx + fw / 2, fy + 560);
  } else {
    // 'villagers' — geolocation heritage map + story card
    ctx.fillStyle = '#f2faf3';
    ctx.fillRect(fx, fy + 56, fw, fh - 56);

    // Map canvas
    ctx.fillStyle = '#e2f1e5';
    ctx.strokeStyle = '#b9d9bf';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, fx + 28, fy + 82, fw - 56, 300, 16);
    ctx.fill();
    ctx.stroke();

    // Gentle contour roads
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(fx + 28, fy + 260);
    ctx.bezierCurveTo(fx + 180, fy + 160, fx + 340, fy + 320, fx + fw - 28, fy + 180);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fx + 150, fy + 82);
    ctx.bezierCurveTo(fx + 220, fy + 200, fx + 280, fy + 260, fx + 360, fy + 382);
    ctx.stroke();

    // Pincode cluster rings
    ctx.strokeStyle = 'rgba(22, 101, 52, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(fx + 250, fy + 216, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(fx + 250, fy + 216, 42, 0, Math.PI * 2);
    ctx.stroke();

    // Heritage pins
    const pins = [
      { x: fx + 250, y: fy + 216, c: '#b45309', r: 16 },
      { x: fx + 156, y: fy + 172, c: '#15803d', r: 12 },
      { x: fx + 382, y: fy + 166, c: '#15803d', r: 12 },
      { x: fx + 432, y: fy + 286, c: '#0f766e', r: 12 },
      { x: fx + 142, y: fy + 308, c: '#b45309', r: 11 },
    ];
    pins.forEach((p) => {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y - p.r * 0.6, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(p.x - p.r * 0.65, p.y - p.r * 0.1);
      ctx.lineTo(p.x + p.r * 0.65, p.y - p.r * 0.1);
      ctx.lineTo(p.x, p.y + p.r * 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y - p.r * 0.6, p.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Pincode tag pill on map
    ctx.fillStyle = '#14532d';
    drawRoundedRect(ctx, fx + 48, fy + 102, 168, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PIN · 560067 Archive', fx + 132, fy + 122);

    // Heritage story card below map
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cfe2d2';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, fx + 28, fy + 404, fw - 56, 174, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('COMMUNITY ARCHIVE · PRISMA + POSTGRESQL', fx + 54, fy + 440);
    ctx.fillStyle = '#0f2417';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Stories, Recipes & Local Lore', fx + 54, fy + 478);

    // Three media bar previews
    ['Folklore', 'Recipes', 'Specialties'].forEach((tag, ti) => {
      const bx = fx + 54 + ti * 168;
      ctx.fillStyle = '#eaf5ec';
      drawRoundedRect(ctx, bx, fy + 510, 150, 44, 10);
      ctx.fill();
      ctx.fillStyle = '#166534';
      ctx.font = 'bold 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tag, bx + 75, fy + 533);
    });
  }
  ctx.restore();

  // Caption under image
  ctx.fillStyle = '#1b2e22';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(project.title, 392, 796);

  ctx.fillStyle = '#546b5d';
  ctx.font = '500 21px sans-serif';
  ctx.fillText('Preview Illustration', 392, 834);

  // Page footer
  ctx.fillStyle = '#62796b';
  ctx.font = '500 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Click to flip', 98, 892);
  ctx.textAlign = 'right';
  ctx.fillText(`Fig. ${project.index}`, 686, 892);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPageEdgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(0, 0, 256, 64);
  for (let y = 0; y < 64; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 114, 88, 0.24)' : 'rgba(255,255,255,0.45)';
    ctx.fillRect(0, y, 256, 1.4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Smooth static arch curve mimicking an open hardcover book spread */
function archOffset(tFromSpine: number): number {
  return Math.sin(tFromSpine * Math.PI) * 0.022 + (1 - Math.exp(-tFromSpine * 7.5)) * 0.012 - 0.012;
}

function buildCurvedPageGeo(side: 'left' | 'right'): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEG_X, 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const xLocal = pos.getX(i); // [-PAGE_W/2, PAGE_W/2]
    const shiftedX = side === 'right' ? xLocal + PAGE_W / 2 : xLocal - PAGE_W / 2;
    const distFromSpine = Math.abs(shiftedX) / PAGE_W;
    pos.setX(i, shiftedX);
    pos.setY(i, archOffset(distFromSpine));
  }
  geo.computeVertexNormals();
  return geo;
}

export function ProjectsScene({
  activeIndex,
  onPrev,
  onNext,
  resetToken,
}: ProjectsSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const targetIndexRef = useRef(activeIndex);
  const onPrevRef = useRef(onPrev);
  const onNextRef = useRef(onNext);
  const resetCamRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    targetIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    onPrevRef.current = onPrev;
  }, [onPrev]);

  useEffect(() => {
    onNextRef.current = onNext;
  }, [onNext]);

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
    renderer.toneMappingExposure = 1.04;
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
    scene.environmentIntensity = 0.62;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const isNarrow = width < 900;
    const camera = new THREE.PerspectiveCamera(isNarrow ? 42 : 34, width / height, 0.1, 35);

    const defaultCamPos = (narrow: boolean) =>
      narrow ? new THREE.Vector3(0.0, 1.85, 2.05) : new THREE.Vector3(-0.76, 1.98, 2.48);
    const defaultTarget = (narrow: boolean) =>
      narrow ? new THREE.Vector3(0.0, 0.06, 0.04) : new THREE.Vector3(-0.68, 0.08, 0.04);

    camera.position.copy(defaultCamPos(isNarrow));
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget(isNarrow));
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.maxPolarAngle = Math.PI / 2 - 0.12;
    controls.minPolarAngle = 0.16;
    controls.update();

    let camResetActive = false;
    resetCamRef.current = () => {
      camResetActive = true;
    };
    controls.addEventListener('start', () => {
      camResetActive = false;
    });

    // Studio Lighting (warm key from upper-left front for crisp page depth)
    const hemi = new THREE.HemisphereLight(0xffffff, 0xc7e0cd, 1.15);
    scene.add(hemi);
    const unbindTheme = bindSceneTheme({
      scene,
      lightBg: bgTex,
      lightFogHex: '#edf5ef',
      hemiLight: hemi,
      lightHemiGround: 0xc7e0cd,
      lightHemiIntensity: 1.15,
    });

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.38);
    keyLight.position.set(1.8, 4.8, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.2;
    keyLight.shadow.camera.bottom = -2.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4f2dc, 0.6);
    rimLight.position.set(-3.0, 2.8, -2.8);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    // Subtle matte studio surface underneath the open book
    const wood = createWoodTextures(maxAniso);
    track(wood.map);
    track(wood.roughnessMap);

    const tableSurface = new THREE.Mesh(
      track(new THREE.PlaneGeometry(30, 30)),
      track(new THREE.MeshStandardMaterial({ color: 0xf1f6f2, roughness: 0.94 }))
    );
    tableSurface.rotation.x = -Math.PI / 2;
    tableSurface.receiveShadow = true;
    scene.add(tableSurface);

    const shadowTex = track(createContactShadowTexture());
    const bookShadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.15, 1.48)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        })
      )
    );
    bookShadow.rotation.x = -Math.PI / 2;
    bookShadow.position.y = 0.003;
    scene.add(bookShadow);

    // Pre-generate crisp textures for all projects once
    const leftTexes = PROJECTS.map((p) =>
      track(createLeftTextPageTexture(p, PROJECTS.length, maxAniso))
    );
    const rightTexes = PROJECTS.map((p) =>
      track(createRightPicturePageTexture(p, maxAniso))
    );
    const edgeTex = track(createPageEdgeTexture());

    // ==================== OPEN HARDCOVER BOOK ====================
    const book = new THREE.Group();
    scene.add(book);

    const coverMat = track(
      new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.78, metalness: 0.04 })
    );
    const brassMat = track(
      new THREE.MeshStandardMaterial({ color: 0xcba86a, roughness: 0.28, metalness: 0.88 })
    );
    const edgeMat = track(
      new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.92, metalness: 0.0 })
    );

    // Left & Right cloth hardcover boards
    const coverH = 0.022;
    const coverBoardGeo = track(new THREE.BoxGeometry(PAGE_W + 0.05, coverH, PAGE_H + 0.07));
    const leftCover = new THREE.Mesh(coverBoardGeo, coverMat);
    leftCover.position.set(-(PAGE_W + 0.05) / 2 - 0.006, coverH / 2, 0);
    leftCover.castShadow = !isSoftwareGl;
    leftCover.receiveShadow = true;
    book.add(leftCover);

    const rightCover = new THREE.Mesh(coverBoardGeo, coverMat);
    rightCover.position.set((PAGE_W + 0.05) / 2 + 0.006, coverH / 2, 0);
    rightCover.castShadow = !isSoftwareGl;
    rightCover.receiveShadow = true;
    book.add(rightCover);

    // Central spine cradle bridge
    const spineBridge = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.08, coverH + 0.006, PAGE_H + 0.07)),
      coverMat
    );
    spineBridge.position.set(0, coverH / 2, 0);
    book.add(spineBridge);

    // Brass decorative corner caps on hardcover outer corners
    const cornerGeo = track(new THREE.BoxGeometry(0.055, coverH + 0.008, 0.055));
    [
      [-PAGE_W - 0.028, -PAGE_H / 2 - 0.008],
      [-PAGE_W - 0.028, PAGE_H / 2 + 0.008],
      [PAGE_W + 0.028, -PAGE_H / 2 - 0.008],
      [PAGE_W + 0.028, PAGE_H / 2 + 0.008],
    ].forEach(([cx, cz]) => {
      const cap = new THREE.Mesh(cornerGeo, brassMat);
      cap.position.set(cx, coverH / 2, cz);
      book.add(cap);
    });

    // Subtle oak-framed resting coaster mat underneath for warm visual grounding
    const matTrim = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.74, 0.008, 1.18)),
      track(
        new THREE.MeshStandardMaterial({
          map: wood.map,
          roughnessMap: wood.roughnessMap,
          roughness: 0.72,
        })
      )
    );
    matTrim.position.y = -0.002;
    matTrim.receiveShadow = true;
    book.add(matTrim);

    // Thick stacked left & right paper blocks
    const blockGeo = track(new THREE.BoxGeometry(PAGE_W, BLOCK_H, PAGE_H));
    const leftBlock = new THREE.Mesh(blockGeo, edgeMat);
    leftBlock.position.set(-PAGE_W / 2 - 0.004, coverH + BLOCK_H / 2, 0);
    leftBlock.castShadow = !isSoftwareGl;
    leftBlock.receiveShadow = true;
    book.add(leftBlock);

    const rightBlock = new THREE.Mesh(blockGeo, edgeMat);
    rightBlock.position.set(PAGE_W / 2 + 0.004, coverH + BLOCK_H / 2, 0);
    rightBlock.castShadow = !isSoftwareGl;
    rightBlock.receiveShadow = true;
    book.add(rightBlock);

    // Satin ribbon bookmark peeking softly out the bottom spine
    const ribbon = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.032, 0.004, 0.19)),
      track(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.65 }))
    );
    ribbon.position.set(0.02, coverH + 0.003, PAGE_H / 2 + 0.06);
    ribbon.rotation.y = 0.08;
    book.add(ribbon);

    // Static open spread curved pages
    const initialIdx = Math.max(0, Math.min(PROJECTS.length - 1, activeIndex));
    const leftPageMat = track(
      new THREE.MeshStandardMaterial({
        map: leftTexes[initialIdx],
        roughness: 0.86,
        metalness: 0.0,
      })
    );
    const rightPageMat = track(
      new THREE.MeshStandardMaterial({
        map: rightTexes[initialIdx],
        roughness: 0.86,
        metalness: 0.0,
      })
    );

    const leftPageMesh = new THREE.Mesh(track(buildCurvedPageGeo('left')), leftPageMat);
    leftPageMesh.position.y = PAGE_TOP_Y;
    leftPageMesh.receiveShadow = true;
    leftPageMesh.userData = { side: 'left' };
    book.add(leftPageMesh);

    const rightPageMesh = new THREE.Mesh(track(buildCurvedPageGeo('right')), rightPageMat);
    rightPageMesh.position.y = PAGE_TOP_Y;
    rightPageMesh.receiveShadow = true;
    rightPageMesh.userData = { side: 'right' };
    book.add(rightPageMesh);

    // ==================== ANIMATED CURVED TURNING SHEET ====================
    const sheetPivot = new THREE.Group();
    sheetPivot.position.set(0, PAGE_TOP_Y + 0.003, 0);
    sheetPivot.visible = false;
    book.add(sheetPivot);

    const frontTurnGeo = track(new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEG_X, 1));
    frontTurnGeo.rotateX(-Math.PI / 2);
    frontTurnGeo.translate(PAGE_W / 2, 0, 0);

    const backTurnGeo = track(new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEG_X, 1));
    backTurnGeo.rotateX(Math.PI / 2);
    backTurnGeo.translate(PAGE_W / 2, 0, 0);
    // Flip both U and V so the back face is 100% upright and un-mirrored once rotated z = PI
    const backUv = backTurnGeo.attributes.uv;
    for (let i = 0; i < backUv.count; i++) {
      backUv.setXY(i, 1 - backUv.getX(i), 1 - backUv.getY(i));
    }

    const turnFrontMat = track(
      new THREE.MeshStandardMaterial({
        map: rightTexes[initialIdx],
        roughness: 0.86,
        metalness: 0.0,
      })
    );
    const turnBackMat = track(
      new THREE.MeshStandardMaterial({
        map: leftTexes[initialIdx],
        roughness: 0.86,
        metalness: 0.0,
      })
    );

    const turnFrontMesh = new THREE.Mesh(frontTurnGeo, turnFrontMat);
    const turnBackMesh = new THREE.Mesh(backTurnGeo, turnBackMat);
    turnFrontMesh.castShadow = !isSoftwareGl;
    turnBackMesh.castShadow = !isSoftwareGl;
    sheetPivot.add(turnFrontMesh);
    sheetPivot.add(turnBackMesh);

    // Cache original X coordinates of turning sheets for smooth dynamic bend deformation
    const frontPos = frontTurnGeo.attributes.position;
    const backPos = backTurnGeo.attributes.position;
    const frontBaseX = new Float32Array(frontPos.count);
    const backBaseX = new Float32Array(backPos.count);
    for (let i = 0; i < frontPos.count; i++) frontBaseX[i] = frontPos.getX(i);
    for (let i = 0; i < backPos.count; i++) backBaseX[i] = backPos.getX(i);

    let flipDir: 'next' | 'prev' = 'next';

    function applyPageFlex(progress: number) {
      // Smooth sine arch peaking halfway through the flip, with trailing tip lag matching flip direction
      const bend = Math.sin(progress * Math.PI);
      const lift = bend * 0.11;
      const lagSign = flipDir === 'next' ? -1 : 1;
      for (let i = 0; i < frontPos.count; i++) {
        const u = Math.min(1, Math.max(0, frontBaseX[i] / PAGE_W));
        const yArch =
          archOffset(u) * (1 - bend) +
          Math.sin(u * Math.PI) * lift +
          Math.pow(u, 2.2) * bend * 0.065 * lagSign;
        frontPos.setY(i, yArch);
      }
      for (let i = 0; i < backPos.count; i++) {
        const u = Math.min(1, Math.max(0, backBaseX[i] / PAGE_W));
        const yArch =
          archOffset(u) * (1 - bend) +
          Math.sin(u * Math.PI) * lift +
          Math.pow(u, 2.2) * bend * 0.065 * lagSign -
          0.0012;
        backPos.setY(i, yArch);
      }
      frontPos.needsUpdate = true;
      backPos.needsUpdate = true;
      frontTurnGeo.computeVertexNormals();
      backTurnGeo.computeVertexNormals();
    }

    // ==================== FLIP STATE MACHINE ====================
    let displayedIdx = initialIdx;
    let flipActive = false;
    let flipProgress = 0;
    let pendingTargetIdx = initialIdx;
    const FLIP_DURATION = 0.68;

    function startFlip(toIdx: number) {
      if (toIdx === displayedIdx) return;

      // Determine shortest logical direction (handles circular wrap too)
      const count = PROJECTS.length;
      const isForwardWrap = displayedIdx === count - 1 && toIdx === 0;
      const isBackwardWrap = displayedIdx === 0 && toIdx === count - 1;
      flipDir = isForwardWrap
        ? 'next'
        : isBackwardWrap
        ? 'prev'
        : toIdx > displayedIdx
        ? 'next'
        : 'prev';

      pendingTargetIdx = toIdx;
      flipProgress = 0;
      flipActive = true;

      if (flipDir === 'next') {
        // Right old page flips over to land as left new page
        leftPageMat.map = leftTexes[displayedIdx];
        rightPageMat.map = rightTexes[toIdx];
        turnFrontMat.map = rightTexes[displayedIdx];
        turnBackMat.map = leftTexes[toIdx];
      } else {
        // Left old page flips back over to land as right new page
        leftPageMat.map = leftTexes[toIdx];
        rightPageMat.map = rightTexes[displayedIdx];
        turnFrontMat.map = rightTexes[toIdx];
        turnBackMat.map = leftTexes[displayedIdx];
      }
      leftPageMat.needsUpdate = true;
      rightPageMat.needsUpdate = true;
      turnFrontMat.needsUpdate = true;
      turnBackMat.needsUpdate = true;

      sheetPivot.visible = true;
      sheetPivot.rotation.z = flipDir === 'next' ? 0 : Math.PI;
      applyPageFlex(0);
    }

    function finishFlip() {
      displayedIdx = pendingTargetIdx;
      flipActive = false;
      sheetPivot.visible = false;
      leftPageMat.map = leftTexes[displayedIdx];
      rightPageMat.map = rightTexes[displayedIdx];
      leftPageMat.needsUpdate = true;
      rightPageMat.needsUpdate = true;
    }

    // Raycast clicks directly on left/right book pages to turn Prev / Next
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pageTargets = [leftPageMesh, rightPageMesh];

    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pageTargets, false);
      if (hits.length > 0) {
        const side = hits[0].object.userData?.side;
        if (side === 'left') onPrevRef.current();
        else if (side === 'right') onNextRef.current();
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pageTargets, false);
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
      camera.fov = w < 900 ? 42 : 34;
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

      const desiredIdx = Math.max(0, Math.min(PROJECTS.length - 1, targetIndexRef.current));
      if (!flipActive && desiredIdx !== displayedIdx) {
        startFlip(desiredIdx);
      } else if (flipActive && desiredIdx !== pendingTargetIdx) {
        // User clicked rapidly again — settle previous flip immediately and start new flip
        finishFlip();
        if (desiredIdx !== displayedIdx) startFlip(desiredIdx);
      }

      if (flipActive) {
        flipProgress = Math.min(1, flipProgress + delta / FLIP_DURATION);
        // Smooth cubic ease-in-out
        const eased =
          flipProgress < 0.5
            ? 4 * flipProgress * flipProgress * flipProgress
            : 1 - Math.pow(-2 * flipProgress + 2, 3) / 2;

        const angle = flipDir === 'next' ? eased * Math.PI : (1 - eased) * Math.PI;
        sheetPivot.rotation.z = angle;
        applyPageFlex(eased);

        if (flipProgress >= 1) {
          finishFlip();
        }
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
      aria-label="Interactive 3D open hardcover book showing the selected project title and description on the left page and project preview picture on the right page"
    />
  );
}
