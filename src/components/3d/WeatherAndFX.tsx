import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GraphicsQuality } from '../../game/types';

export interface ParticleFX {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  maxLife: number;
  life: number;
  color: string;
}

export const MAX_PARTICLES = 110;

export function createParticlePool(): ParticleFX[] {
  return Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: -50,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    size: 0.3,
    maxLife: 0.6,
    life: 0,
    color: '#cbd5e1',
  }));
}

export function spawnParticle(
  pool: ParticleFX[],
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  size: number,
  life: number,
  color: string,
): void {
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!p.active) {
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
      p.size = size;
      p.maxLife = life;
      p.life = life;
      p.color = color;
      return;
    }
  }
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export const ParticlePoolRenderer: React.FC<{
  poolRef: React.MutableRefObject<ParticleFX[]>;
}> = ({ poolRef }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dt = Math.min(rawDelta, 0.05);
    const pool = poolRef.current;

    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      const s = p.size * (0.5 + (1 - ratio) * 1.1) * ratio;

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(Math.max(0.01, s));
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _color.set(p.color);
      mesh.setColorAt(i, _color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, MAX_PARTICLES]}
      frustumCulled={false}
    >
      <dodecahedronGeometry args={[0.5, 0]} />
      <meshBasicMaterial transparent opacity={0.65} depthWrite={false} />
    </instancedMesh>
  );
};

interface SkyDomeProps {
  timeOfDayRef: React.MutableRefObject<number>;
  isRainingRef: React.MutableRefObject<boolean>;
}

export const ProceduralSkyDome: React.FC<SkyDomeProps> = ({
  timeOfDayRef,
  isRainingRef,
}) => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { camera } = useThree();
  const domeRef = useRef<THREE.Mesh>(null);

  const uniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color('#090d1a') },
      uHorizonColor: { value: new THREE.Color('#1e1b4b') },
      uCloudColor: { value: new THREE.Color('#f8fafc') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.3, -0.8) },
      uStarIntensity: { value: 0.8 },
      uCloudDensity: { value: 0.45 },
      uTime: { value: 0 },
    }),
    [],
  );

  const _top = useMemo(() => new THREE.Color(), []);
  const _hor = useMemo(() => new THREE.Color(), []);
  const _cloud = useMemo(() => new THREE.Color(), []);

  useFrame((state) => {
    if (domeRef.current) {
      domeRef.current.position.copy(camera.position);
    }
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime;

    const hr = timeOfDayRef.current;
    const sunAngle = ((hr - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle);
    matRef.current.uniforms.uSunDir.value.set(sunX, sunY, -0.45).normalize();

    const rain = isRainingRef.current;
    const daylight = THREE.MathUtils.clamp(sunY * 1.6 + 0.35, 0, 1);

    if (daylight < 0.25) {
      _top.set(rain ? '#050814' : '#030712');
      _hor.set(rain ? '#111827' : '#17153b');
      _cloud.set(rain ? '#1e293b' : '#26284a');
      matRef.current.uniforms.uStarIntensity.value = rain ? 0.1 : 0.9;
      matRef.current.uniforms.uCloudDensity.value = rain ? 0.72 : 0.32;
    } else if (daylight < 0.65) {
      _top.set(rain ? '#1e293b' : '#1e3a8a');
      _hor.set(rain ? '#475569' : '#fb7185');
      _cloud.set(rain ? '#64748b' : '#fed7aa');
      matRef.current.uniforms.uStarIntensity.value = 0.2;
      matRef.current.uniforms.uCloudDensity.value = rain ? 0.75 : 0.52;
    } else {
      _top.set(rain ? '#334155' : '#0284c7');
      _hor.set(rain ? '#64748b' : '#bae6fd');
      _cloud.set(rain ? '#64748b' : '#ffffff');
      matRef.current.uniforms.uStarIntensity.value = 0.0;
      matRef.current.uniforms.uCloudDensity.value = rain ? 0.8 : 0.45;
    }

    matRef.current.uniforms.uTopColor.value.copy(_top);
    matRef.current.uniforms.uHorizonColor.value.copy(_hor);
    matRef.current.uniforms.uCloudColor.value.copy(_cloud);
  });

  return (
    <mesh ref={domeRef} frustumCulled={false}>
      <sphereGeometry args={[360, 24, 16]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uTopColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uCloudColor;
          uniform vec3 uSunDir;
          uniform float uStarIntensity;
          uniform float uCloudDensity;
          uniform float uTime;
          varying vec3 vWorldDir;

          float hash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }

          float noise2D(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
            float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
            float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
            float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * noise2D(p);
              p *= 2.04;
              a *= 0.5;
            }
            return v;
          }

          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = clamp(dir.y, 0.0, 1.0);
            vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.56));
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            sky += vec3(1.0, 0.82, 0.58) * pow(sunDot, 42.0) * 0.72;

            // Drifting volumetric-style cloud layer
            if (h > 0.04) {
              vec2 cloudUv = dir.xz / (h + 0.18) * 1.4 + vec2(uTime * 0.008, uTime * 0.003);
              float n = fbm(cloudUv);
              float cloudMask = smoothstep(0.55 - uCloudDensity * 0.25, 0.85, n) * smoothstep(0.04, 0.22, h);
              sky = mix(sky, uCloudColor, cloudMask * 0.78);
            }

            if (uStarIntensity > 0.01 && h > 0.12) {
              float s = hash(floor(dir * 190.0));
              if (s > 0.994) {
                sky += vec3(0.95) * uStarIntensity * smoothstep(0.12, 0.45, h);
              }
            }
            gl_FragColor = vec4(sky, 1.0);
          }
        `}
      />
    </mesh>
  );
};

export const RainWeatherSystem: React.FC<{
  isRainingRef: React.MutableRefObject<boolean>;
  quality: GraphicsQuality;
}> = ({ isRainingRef, quality }) => {
  const count = quality === 'ultra' ? 320 : quality === 'high' ? 240 : quality === 'medium' ? 140 : 70;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const { camera } = useThree();

  const drops = useMemo(
    () =>
      Array.from({ length: 320 }, () => ({
        ox: (Math.random() - 0.5) * 56,
        y: Math.random() * 24,
        oz: (Math.random() - 0.5) * 56,
        speed: 24 + Math.random() * 10,
      })),
    [],
  );

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const active = isRainingRef.current;
    mesh.visible = active;
    if (!active) return;

    const dt = Math.min(rawDelta, 0.05);
    const cx = camera.position.x;
    const cz = camera.position.z;

    for (let i = 0; i < count; i++) {
      const d = drops[i];
      d.y -= d.speed * dt;
      if (d.y < 0) d.y = 22 + Math.random() * 4;
      _dummy.position.set(cx + d.ox, d.y, cz + d.oz);
      _dummy.rotation.set(0, 0, 0.08);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      frustumCulled={false}
    >
      <boxGeometry args={[0.03, 0.85, 0.03]} />
      <meshBasicMaterial color="#93c5fd" transparent opacity={0.42} depthWrite={false} />
    </instancedMesh>
  );
};
