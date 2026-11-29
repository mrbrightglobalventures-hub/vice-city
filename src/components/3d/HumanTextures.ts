import * as THREE from 'three';

const faceTextureCache = new Map<string, THREE.CanvasTexture>();
const skinTextureCache = new Map<string, THREE.CanvasTexture>();
const fabricTextureCache = new Map<string, THREE.CanvasTexture>();

function shadeHex(hex: string, amount: number): string {
  const c = new THREE.Color(hex);
  if (amount > 0) {
    c.lerp(new THREE.Color('#ffffff'), amount);
  } else {
    c.lerp(new THREE.Color('#000000'), -amount);
  }
  return `#${c.getHexString()}`;
}

export function getHumanFaceTexture(
  skinTone: string,
  eyeColor: string,
  gender: 'female' | 'male',
): THREE.CanvasTexture {
  const key = `${skinTone}_${eyeColor}_${gender}`;
  const cached = faceTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Base skin tone with natural cheek/forehead subsurface warmth
  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle forehead & jaw shading
  const faceGrad = ctx.createRadialGradient(128, 128, 25, 128, 128, 128);
  faceGrad.addColorStop(0, shadeHex(skinTone, 0.08));
  faceGrad.addColorStop(0.7, skinTone);
  faceGrad.addColorStop(1, shadeHex(skinTone, -0.15));
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Cheek warmth
  ctx.fillStyle = 'rgba(210, 95, 95, 0.12)';
  ctx.beginPath();
  ctx.ellipse(96, 146, 16, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(160, 146, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Note: On SphereGeometry UV, front center (+Z) maps near u=0.25 or u=0.75 depending on rotation.
  // We rotate head sphere so u=0.5 (x=128) faces +Z!
  // Eyebrows
  ctx.strokeStyle = '#1c1410';
  ctx.lineWidth = gender === 'female' ? 3.5 : 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(92, 104);
  ctx.quadraticCurveTo(106, 98, 118, 103);
  ctx.moveTo(138, 103);
  ctx.quadraticCurveTo(150, 98, 164, 104);
  ctx.stroke();

  // Detailed Eyes (sclera, iris, pupil, specular glint)
  const drawEye = (ex: number, ey: number) => {
    // Upper lash line
    ctx.fillStyle = '#181210';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 1, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sclera
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 9.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(ex, ey, 4.4, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1.5, ey - 1.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEye(106, 118);
  drawEye(150, 118);

  // Subtle nose bridge shadow
  ctx.fillStyle = shadeHex(skinTone, -0.14);
  ctx.beginPath();
  ctx.ellipse(128, 139, 4, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Natural Lips
  ctx.fillStyle = gender === 'female' ? shadeHex(skinTone, -0.22) : shadeHex(skinTone, -0.18);
  ctx.beginPath();
  ctx.ellipse(128, 162, 13, gender === 'female' ? 4.8 : 4.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = shadeHex(skinTone, -0.34);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(116, 162);
  ctx.lineTo(140, 162);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceTextureCache.set(key, tex);
  return tex;
}

export function getSkinTexture(skinTone: string): THREE.CanvasTexture {
  const cached = skinTextureCache.get(skinTone);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle organic skin tone variation
  for (let i = 0; i < 400; i++) {
    const x = (i * 59) % 128;
    const y = (i * 103) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,220,0.035)' : 'rgba(60,30,15,0.035)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  skinTextureCache.set(skinTone, tex);
  return tex;
}

export function getFabricTexture(baseColor: string, kind: 'denim' | 'cotton' | 'leather' | 'suit'): THREE.CanvasTexture {
  const key = `${baseColor}_${kind}`;
  const cached = fabricTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 128, 128);

  if (kind === 'denim') {
    for (let i = 0; i < 128; i += 2) {
      ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, i, 128, 1);
      ctx.fillRect(i, 0, 1, 128);
    }
  } else if (kind === 'suit') {
    for (let x = 0; x < 128; x += 8) {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(x, 0, 1, 128);
    }
  } else if (kind === 'leather') {
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect((i * 37) % 128, (i * 83) % 128, 2, 2);
    }
  } else {
    for (let y = 0; y < 128; y += 3) {
      ctx.fillStyle = 'rgba(0,0,0,0.03)';
      ctx.fillRect(0, y, 128, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  fabricTextureCache.set(key, tex);
  return tex;
}
