import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AVENUE_COORDS,
  BEACH_START_X,
  CANAL_WIDTH,
  CANAL_X,
  OCEAN_START_X,
  PARK_BLOCK,
  ROAD_WIDTH,
  SAFEHOUSES,
  TRAFFIC_INTERSECTIONS,
  WORLD_DATA,
} from '../../game/worldData';
import { BuildingMesh } from './ArchitectureModels';
import {
  getGrassTexture,
  getRoadTexture,
  getSidewalkTexture,
} from './Textures';

interface CityWorldProps {
  isNight: boolean;
  isRaining: boolean;
  missionMarker: { x: number; z: number; color?: string } | null;
}

export const CityWorld: React.FC<CityWorldProps> = ({
  isNight,
  isRaining,
  missionMarker,
}) => {
  const { gl } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  const roadTex = useMemo(() => {
    const t = getRoadTexture();
    t.anisotropy = maxAniso;
    return t;
  }, [maxAniso]);

  const sidewalkTex = useMemo(() => {
    const t = getSidewalkTexture();
    t.anisotropy = maxAniso;
    return t;
  }, [maxAniso]);

  const grassTex = useMemo(() => {
    const t = getGrassTexture();
    t.anisotropy = maxAniso;
    return t;
  }, [maxAniso]);

  const palmTrunksRef = useRef<THREE.InstancedMesh>(null);
  const palmCrownsRef = useRef<THREE.InstancedMesh>(null);
  const decidTrunksRef = useRef<THREE.InstancedMesh>(null);
  const decidCrownsRef = useRef<THREE.InstancedMesh>(null);
  const cactiRef = useRef<THREE.InstancedMesh>(null);
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const polesRef = useRef<THREE.InstancedMesh>(null);
  const lampsRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const nsGreenMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const nsRedMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ewGreenMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ewRedMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const { palms, deciduous, cacti, rocks, streetlights, benches, busStops, trafficLights } =
    useMemo(() => {
      return {
        palms: WORLD_DATA.props.filter((p) => p.kind === 'palm'),
        deciduous: WORLD_DATA.props.filter((p) => p.kind === 'deciduous'),
        cacti: WORLD_DATA.props.filter((p) => p.kind === 'cactus'),
        rocks: WORLD_DATA.props.filter((p) => p.kind === 'rock'),
        streetlights: WORLD_DATA.props.filter((p) => p.kind === 'streetlight'),
        benches: WORLD_DATA.props.filter((p) => p.kind === 'bench'),
        busStops: WORLD_DATA.props.filter((p) => p.kind === 'bus_stop'),
        trafficLights: WORLD_DATA.props.filter((p) => p.kind === 'traffic_light'),
      };
    }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (palmTrunksRef.current && palmCrownsRef.current) {
      palms.forEach((p, i) => {
        dummy.position.set(p.x, 3.2 * p.scale, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        palmTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x, 6.6 * p.scale, p.z);
        dummy.rotation.set(0, p.rotY + 0.4, 0);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        palmCrownsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      palmTrunksRef.current.instanceMatrix.needsUpdate = true;
      palmCrownsRef.current.instanceMatrix.needsUpdate = true;
      palmTrunksRef.current.computeBoundingSphere();
      palmCrownsRef.current.computeBoundingSphere();
    }

    if (decidTrunksRef.current && decidCrownsRef.current) {
      deciduous.forEach((p, i) => {
        dummy.position.set(p.x, 1.8 * p.scale, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        decidTrunksRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x, 4.3 * p.scale, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.scale * 1.15, p.scale * 0.95, p.scale * 1.15);
        dummy.updateMatrix();
        decidCrownsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      decidTrunksRef.current.instanceMatrix.needsUpdate = true;
      decidCrownsRef.current.instanceMatrix.needsUpdate = true;
      decidTrunksRef.current.computeBoundingSphere();
      decidCrownsRef.current.computeBoundingSphere();
    }

    if (cactiRef.current) {
      cacti.forEach((p, i) => {
        dummy.position.set(p.x, 1.5 * p.scale, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        cactiRef.current!.setMatrixAt(i, dummy.matrix);
      });
      cactiRef.current.instanceMatrix.needsUpdate = true;
      cactiRef.current.computeBoundingSphere();
    }

    if (rocksRef.current) {
      rocks.forEach((p, i) => {
        dummy.position.set(p.x, p.scale * 0.45, p.z);
        dummy.rotation.set(0.2, p.rotY, 0.15);
        dummy.scale.set(p.scale, p.scale * 0.78, p.scale * 0.9);
        dummy.updateMatrix();
        rocksRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rocksRef.current.instanceMatrix.needsUpdate = true;
      rocksRef.current.computeBoundingSphere();
    }

    if (polesRef.current && lampsRef.current) {
      streetlights.forEach((p, i) => {
        dummy.position.set(p.x, 3.2, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        polesRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(p.x - 0.8, 6.3, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        lampsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      polesRef.current.instanceMatrix.needsUpdate = true;
      lampsRef.current.instanceMatrix.needsUpdate = true;
      polesRef.current.computeBoundingSphere();
      lampsRef.current.computeBoundingSphere();
    }
  }, [palms, deciduous, cacti, rocks, streetlights]);

  useFrame((state) => {
    if (beaconRef.current) {
      beaconRef.current.rotation.y = state.clock.elapsedTime * 1.4;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.08;
      beaconRef.current.scale.set(pulse, 1, pulse);
    }

    // Shared 10s NS / EW traffic signal cycle synced with GameScene traffic AI
    const nsGreen = Math.floor(state.clock.elapsedTime / 10) % 2 === 0;
    if (nsGreenMatRef.current && nsRedMatRef.current && ewGreenMatRef.current && ewRedMatRef.current) {
      nsGreenMatRef.current.emissiveIntensity = nsGreen ? 2.8 : 0.15;
      nsRedMatRef.current.emissiveIntensity = nsGreen ? 0.15 : 2.8;
      ewGreenMatRef.current.emissiveIntensity = nsGreen ? 0.15 : 2.8;
      ewRedMatRef.current.emissiveIntensity = nsGreen ? 2.8 : 0.15;
    }
  });

  const roadRoughness = isRaining ? 0.24 : 0.84;
  const roadMetalness = isRaining ? 0.42 : 0.06;

  return (
    <group>
      {/* Main Urban Concrete Sidewalk Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-30, 0, 0]} receiveShadow>
        <planeGeometry args={[380, 520]} />
        <meshStandardMaterial
          map={sidewalkTex}
          color="#64748b"
          roughness={isRaining ? 0.45 : 0.9}
          metalness={isRaining ? 0.2 : 0.02}
        />
      </mesh>

      {/* Westside Central Park Block */}
      <group position={[PARK_BLOCK.x, 0.03, PARK_BLOCK.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[42, 42]} />
          <meshStandardMaterial map={grassTex} roughness={0.94} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
          <planeGeometry args={[4.2, 42]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
          <planeGeometry args={[42, 4.2]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>
        {/* Park Central Fountain */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[3.2, 3.6, 0.9, 18]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.82, 0]}>
          <circleGeometry args={[2.9, 18]} />
          <meshStandardMaterial color="#0ea5e9" roughness={0.12} metalness={0.45} />
        </mesh>
      </group>

      {/* Desert Outskirts Terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -210]} receiveShadow>
        <planeGeometry args={[580, 150]} />
        <meshStandardMaterial color="#c27d4e" roughness={0.96} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-210, 0.015, 20]} receiveShadow>
        <planeGeometry args={[150, 440]} />
        <meshStandardMaterial color="#b97246" roughness={0.96} />
      </mesh>

      {/* Beach Sand & Boardwalk Strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[160, 0.02, 0]} receiveShadow>
        <planeGeometry args={[42, 520]} />
        <meshStandardMaterial color="#e7c68c" roughness={0.9} />
      </mesh>

      {/* Ocean Water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[OCEAN_START_X + 75, 0.01, 0]}>
        <planeGeometry args={[160, 560]} />
        <meshStandardMaterial color="#0284c7" roughness={0.14} metalness={0.55} />
      </mesh>

      {/* Waterfront Canal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CANAL_X, 0.025, 0]}>
        <planeGeometry args={[CANAL_WIDTH, 520]} />
        <meshStandardMaterial color="#0369a1" roughness={0.14} metalness={0.5} />
      </mesh>

      {/* Roads: North-South Avenues */}
      {AVENUE_COORDS.map((ax) => (
        <mesh
          key={`road_ns_${ax}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[ax, 0.04, 0]}
          receiveShadow
        >
          <planeGeometry args={[ROAD_WIDTH, 460]} />
          <meshStandardMaterial
            map={roadTex}
            roughness={roadRoughness}
            metalness={roadMetalness}
          />
        </mesh>
      ))}

      {/* Roads: East-West Avenues */}
      {AVENUE_COORDS.map((az) => (
        <mesh
          key={`road_ew_${az}`}
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          position={[-38, 0.045, az]}
          receiveShadow
        >
          <planeGeometry args={[ROAD_WIDTH, 375]} />
          <meshStandardMaterial
            map={roadTex}
            roughness={roadRoughness}
            metalness={roadMetalness}
          />
        </mesh>
      ))}

      {/* Zebra Crosswalks at Main Intersections */}
      {TRAFFIC_INTERSECTIONS.map((inter, idx) => (
        <group key={`cw_${idx}`} position={[inter.x, 0.055, inter.z]}>
          {[-4.5, -2.5, -0.5, 1.5, 3.5].map((stripe, sIdx) => (
            <React.Fragment key={sIdx}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[stripe, 0, 8.2]}>
                <planeGeometry args={[0.9, 2.6]} />
                <meshBasicMaterial color="#e2e8f0" />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[stripe, 0, -8.2]}>
                <planeGeometry args={[0.9, 2.6]} />
                <meshBasicMaterial color="#e2e8f0" />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[8.2, 0, stripe]}>
                <planeGeometry args={[2.6, 0.9]} />
                <meshBasicMaterial color="#e2e8f0" />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-8.2, 0, stripe]}>
                <planeGeometry args={[2.6, 0.9]} />
                <meshBasicMaterial color="#e2e8f0" />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      ))}

      {/* Cycling Traffic Lights */}
      <meshStandardMaterial
        ref={nsGreenMatRef}
        color="#22c55e"
        emissive="#22c55e"
        emissiveIntensity={2.5}
        visible={false}
      />
      {trafficLights.map((tl, i) => (
        <group key={`tl_${i}`} position={[tl.x, 0, tl.z]} rotation={[0, tl.rotY, 0]}>
          <mesh position={[0, 2.8, 0]}>
            <cylinderGeometry args={[0.1, 0.14, 5.6, 6]} />
            <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[-1.4, 5.4, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.08, 2.8, 6]} />
            <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Signal Box */}
          <mesh position={[-1.6, 5.2, 0]}>
            <boxGeometry args={[0.38, 0.95, 0.34]} />
            <meshStandardMaterial color="#09090b" roughness={0.4} />
          </mesh>
          {/* NS Red / Green Lenses */}
          <mesh position={[-1.6, 5.48, 0.18]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial
              ref={i === 0 ? nsRedMatRef : undefined}
              color="#ef4444"
              emissive="#ef4444"
              emissiveIntensity={i === 0 ? 0.2 : 1.2}
            />
          </mesh>
          <mesh position={[-1.6, 4.92, 0.18]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial
              ref={i === 0 ? nsGreenMatRef : undefined}
              color="#22c55e"
              emissive="#22c55e"
              emissiveIntensity={1.6}
            />
          </mesh>
          {/* EW Red / Green Lenses */}
          <mesh position={[-1.8, 5.48, 0]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial
              ref={i === 0 ? ewRedMatRef : undefined}
              color="#ef4444"
              emissive="#ef4444"
              emissiveIntensity={1.6}
            />
          </mesh>
          <mesh position={[-1.8, 4.92, 0]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial
              ref={i === 0 ? ewGreenMatRef : undefined}
              color="#22c55e"
              emissive="#22c55e"
              emissiveIntensity={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* Street & Park Benches */}
      {benches.map((b, i) => (
        <group key={`bench_${i}`} position={[b.x, 0, b.z]} rotation={[0, b.rotY, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[2.1, 0.1, 0.65]} />
            <meshStandardMaterial color="#78350f" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.78, -0.28]} castShadow>
            <boxGeometry args={[2.1, 0.45, 0.08]} />
            <meshStandardMaterial color="#78350f" roughness={0.75} />
          </mesh>
          {[-0.85, 0.85].map((lx, k) => (
            <mesh key={k} position={[lx, 0.22, 0]}>
              <boxGeometry args={[0.12, 0.44, 0.6]} />
              <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Modern Glass & Steel Bus Stop Shelters */}
      {busStops.map((bs, i) => (
        <group key={`bs_${i}`} position={[bs.x, 0, bs.z]} rotation={[0, bs.rotY, 0]}>
          <mesh position={[0, 2.45, 0]} castShadow>
            <boxGeometry args={[3.4, 0.14, 1.4]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, 1.25, -0.58]}>
            <boxGeometry args={[3.1, 2.3, 0.06]} />
            <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.42} roughness={0.1} />
          </mesh>
          {[-1.55, 1.55].map((px, k) => (
            <mesh key={k} position={[px, 1.22, -0.5]}>
              <cylinderGeometry args={[0.06, 0.06, 2.45, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
            </mesh>
          ))}
          <mesh position={[0, 0.48, -0.22]}>
            <boxGeometry args={[2.2, 0.09, 0.5]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
          <mesh position={[1.85, 1.5, 0.3]}>
            <cylinderGeometry args={[0.04, 0.04, 3.0, 6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} />
          </mesh>
          <mesh position={[1.85, 2.75, 0.3]}>
            <boxGeometry args={[0.55, 0.65, 0.08]} />
            <meshStandardMaterial color="#0284c7" emissive="#0ea5e9" emissiveIntensity={isNight ? 1.2 : 0.25} />
          </mesh>
        </group>
      ))}

      {/* 3 Bridges spanning Canal */}
      {[-60, 0, 60].map((bz) => (
        <group key={`bridge_${bz}`} position={[CANAL_X, 0.08, bz]}>
          <mesh receiveShadow>
            <boxGeometry args={[CANAL_WIDTH + 4, 0.2, ROAD_WIDTH + 2]} />
            <meshStandardMaterial color="#475569" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.55, ROAD_WIDTH * 0.5 + 0.6]} castShadow>
            <boxGeometry args={[CANAL_WIDTH + 3, 0.9, 0.45]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.55, -ROAD_WIDTH * 0.5 - 0.6]} castShadow>
            <boxGeometry args={[CANAL_WIDTH + 3, 0.9, 0.45]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Downtown Parking Lot */}
      <group position={[30, 0.06, 30]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[36, 36]} />
          <meshStandardMaterial color="#1e242c" roughness={roadRoughness} metalness={roadMetalness} />
        </mesh>
        {[-12, -4, 4, 12].map((px) => (
          <mesh key={`stall_${px}`} rotation={[-Math.PI / 2, 0, 0]} position={[px, 0.01, -9]}>
            <planeGeometry args={[0.25, 7]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
        ))}
      </group>

      {/* Detailed Houses & Commercial Landmarks */}
      {WORLD_DATA.buildings.map((b) => (
        <BuildingMesh key={b.id} building={b} isNight={isNight} maxAniso={maxAniso} />
      ))}

      {/* Safehouse Pads */}
      {SAFEHOUSES.map((s) => (
        <group key={s.id} position={[s.x, 0.08, s.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.2, 2.8, 28]} />
            <meshBasicMaterial color="#22c55e" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <octahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}

      {/* Active Mission Objective Beacon */}
      {missionMarker && (
        <group position={[missionMarker.x, 0.1, missionMarker.z]}>
          <mesh ref={beaconRef} position={[0, 16, 0]}>
            <cylinderGeometry args={[2.2, 2.2, 32, 20, 1, true]} />
            <meshBasicMaterial
              color={missionMarker.color ?? '#f59e0b'}
              transparent
              opacity={0.28}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.4, 3.3, 28]} />
            <meshBasicMaterial color={missionMarker.color ?? '#f59e0b'} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Instanced Palm Trees */}
      <instancedMesh ref={palmTrunksRef} args={[undefined, undefined, Math.max(1, palms.length)]} castShadow>
        <cylinderGeometry args={[0.22, 0.36, 6.4, 8]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={palmCrownsRef} args={[undefined, undefined, Math.max(1, palms.length)]} castShadow>
        <coneGeometry args={[2.5, 1.8, 7]} />
        <meshStandardMaterial color="#15803d" roughness={0.75} />
      </instancedMesh>

      {/* Instanced Deciduous Neighborhood & Park Trees */}
      <instancedMesh ref={decidTrunksRef} args={[undefined, undefined, Math.max(1, deciduous.length)]} castShadow>
        <cylinderGeometry args={[0.22, 0.34, 3.6, 8]} />
        <meshStandardMaterial color="#5c3c22" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={decidCrownsRef} args={[undefined, undefined, Math.max(1, deciduous.length)]} castShadow>
        <dodecahedronGeometry args={[2.2, 1]} />
        <meshStandardMaterial color="#2e6f40" roughness={0.82} />
      </instancedMesh>

      {/* Instanced Cacti */}
      <instancedMesh ref={cactiRef} args={[undefined, undefined, Math.max(1, cacti.length)]} castShadow>
        <cylinderGeometry args={[0.28, 0.34, 3.0, 8]} />
        <meshStandardMaterial color="#166534" roughness={0.85} />
      </instancedMesh>

      {/* Instanced Canyon Rocks */}
      <instancedMesh ref={rocksRef} args={[undefined, undefined, Math.max(1, rocks.length)]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#9a3412" roughness={0.92} />
      </instancedMesh>

      {/* Instanced Streetlight Poles & Bulbs */}
      <instancedMesh ref={polesRef} args={[undefined, undefined, Math.max(1, streetlights.length)]}>
        <cylinderGeometry args={[0.1, 0.14, 6.4, 6]} />
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={lampsRef} args={[undefined, undefined, Math.max(1, streetlights.length)]}>
        <boxGeometry args={[0.9, 0.22, 0.45]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fde047"
          emissiveIntensity={isNight ? 2.6 : 0.25}
        />
      </instancedMesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[BEACH_START_X, 0.05, 0]}>
        <planeGeometry args={[1.6, 520]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.85} />
      </mesh>
    </group>
  );
};
