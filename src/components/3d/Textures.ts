import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

let cachedWindowTex: THREE.CanvasTexture | null = null;
let cachedResTex: THREE.CanvasTexture | null = null;
let cachedBrickTex: THREE.CanvasTexture | null = null;
let cachedWoodTex: THREE.CanvasTexture | null = null;
let cachedStoneTex: THREE.CanvasTexture | null = null;
let cachedRoadTex: THREE.CanvasTexture | null = null;
let cachedSidewalkTex: THREE.CanvasTexture | null = null;
let cachedGrassTex: THREE.CanvasTexture | null = null;
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
const neonSignCache = new Map<string, THREE.CanvasTexture>();

export function getSkyscraperWindowTexture(): THREE.CanvasTexture {
  if (cachedWindowTex) return cachedWindowTex;
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#0c1526';
  ctx.fillRect(0, 0, 512, 512);

  // Architectural aluminum mullions & floor spandrels
  ctx.fillStyle = '#1e293b';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(0, y, 512, 5);
  }
  for (let x = 0; x < 512; x += 32) {
    ctx.fillRect(x, 0, 3, 512);
  }

  for (let y = 7; y < 504; y += 32) {
    for (let x = 5; x < 504; x += 32) {
      const hash = (x * 17 + y * 13) % 19;
      const grad = ctx.createLinearGradient(x, y, x, y + 23);
      if (hash > 10) {
        const warm = (x + y) % 5 === 0;
        const cyan = (x * 3 + y) % 7 === 0;
        grad.addColorStop(0, cyan ? '#67e8f9' : warm ? '#fde68a' : '#bfdbfe');
        grad.addColorStop(1, cyan ? '#0891b2' : warm ? '#d97706' : '#3b82f6');
      } else if (hash > 4) {
        grad.addColorStop(0, '#334155');
        grad.addColorStop(1, '#1e293b');
      } else {
        grad.addColorStop(0, '#172554');
        grad.addColorStop(1, '#090f1d');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, 25, 23);
      // Subtle diagonal glass sky reflection
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 14, y);
      ctx.lineTo(x, y + 14);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedWindowTex = tex;
  return tex;
}

export function getResidentialFacadeTexture(): THREE.CanvasTexture {
  if (cachedResTex) return cachedResTex;
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 512, 512);

  // Stucco micro-grain
  for (let i = 0; i < 1800; i++) {
    const gx = (i * 97) % 512;
    const gy = (i * 193) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  ctx.fillStyle = '#94a3b8';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(0, y, 512, 6);
  }

  for (let y = 26; y < 490; y += 128) {
    for (let x = 28; x < 480; x += 96) {
      // Window frame
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 4, y - 4, 56, 72);
      const lit = (x * 3 + y) % 7 > 2;
      const g = ctx.createLinearGradient(x, y, x, y + 64);
      g.addColorStop(0, lit ? '#fef08a' : '#475569');
      g.addColorStop(1, lit ? '#ca8a04' : '#1e293b');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, 48, 64);
      // Mullion cross
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 23, y, 2, 64);
      ctx.fillRect(x, y + 31, 48, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedResTex = tex;
  return tex;
}

export function getBrickTexture(): THREE.CanvasTexture {
  if (cachedBrickTex) return cachedBrickTex;
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);

  const brickColors = ['#8c4635', '#7c3c2d', '#9a523e', '#6f3427'];
  const rowH = 16;
  const brickW = 32;
  for (let row = 0; row < 16; row++) {
    const offset = row % 2 === 0 ? 0 : brickW / 2;
    for (let x = -brickW; x < 256; x += brickW) {
      const idx = Math.abs(row * 7 + x * 3) % brickColors.length;
      ctx.fillStyle = brickColors[idx];
      ctx.fillRect(x + offset + 1, row * rowH + 1, brickW - 2, rowH - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  cachedBrickTex = tex;
  return tex;
}

export function getWoodSidingTexture(): THREE.CanvasTexture {
  if (cachedWoodTex) return cachedWoodTex;
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9a6b44';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? '#8c5f3a' : '#a8784e';
    ctx.fillRect(0, y, 256, 14);
    ctx.fillStyle = '#5c3c22';
    ctx.fillRect(0, y + 14, 256, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedWoodTex = tex;
  return tex;
}

export function getStoneTexture(): THREE.CanvasTexture {
  if (cachedStoneTex) return cachedStoneTex;
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#cbd5e1', '#b4bcc7', '#a1aab8', '#d6dde6'];
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 48) {
      const off = (y / 32) % 2 === 0 ? 0 : 24;
      ctx.fillStyle = tones[(x + y) % tones.length];
      ctx.fillRect((x + off) % 256 + 1, y + 1, 46, 30);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedStoneTex = tex;
  return tex;
}

export function getRoadTexture(): THREE.CanvasTexture {
  if (cachedRoadTex) return cachedRoadTex;
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#1b2028';
  ctx.fillRect(0, 0, 512, 512);

  // High-detail asphalt aggregate noise
  for (let i = 0; i < 3200; i++) {
    const gx = (i * 73) % 512;
    const gy = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Subtle tire wear tracks in 4 lanes
  ctx.fillStyle = 'rgba(8, 10, 14, 0.28)';
  ctx.fillRect(72, 0, 44, 512);
  ctx.fillRect(156, 0, 44, 512);
  ctx.fillRect(312, 0, 44, 512);
  ctx.fillRect(396, 0, 44, 512);

  // Double yellow center line
  ctx.fillStyle = '#facc15';
  ctx.fillRect(247, 0, 6, 512);
  ctx.fillRect(260, 0, 6, 512);

  // Outer shoulder lines + curb shading
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(16, 0, 7, 512);
  ctx.fillRect(489, 0, 7, 512);

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  for (let y = 20; y < 512; y += 128) {
    ctx.fillRect(128, y, 6, 68);
    ctx.fillRect(378, y, 6, 68);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 26);
  cachedRoadTex = tex;
  return tex;
}

export function getSidewalkTexture(): THREE.CanvasTexture {
  if (cachedSidewalkTex) return cachedSidewalkTex;
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#5b6472';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect((i * 89) % 256, (i * 53) % 256, 2, 2);
  }
  ctx.strokeStyle = '#3f4754';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(55, 55);
  cachedSidewalkTex = tex;
  return tex;
}

export function getGrassTexture(): THREE.CanvasTexture {
  if (cachedGrassTex) return cachedGrassTex;
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#3b6e3c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 79) % 256;
    const y = (i * 149) % 256;
    ctx.fillStyle = i % 3 === 0 ? '#4d854e' : i % 3 === 1 ? '#2f5a30' : '#58914f';
    ctx.fillRect(x, y, 2, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  cachedGrassTex = tex;
  return tex;
}

export function getNeonSignTexture(text: string, color: string): THREE.CanvasTexture {
  const key = `${text}_${color}`;
  const existing = neonSignCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.font = 'bold 46px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  neonSignCache.set(key, tex);
  return tex;
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedContactShadowTex = tex;
  return tex;
}
