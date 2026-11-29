import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { assetRegistry, AssetSlotId } from '../../game/assetRegistry';
import { VEHICLE_SPECS } from '../../game/storage';
import {
  GraphicsQuality,
  HumanAppearance,
  VehicleState,
  VehicleType,
} from '../../game/types';
import { ArticulatedHuman, HumanAnimPose } from './HumanModels';
import { getContactShadowTexture } from './Textures';

const DEFAULT_RIDER: HumanAppearance = {
  gender: 'male',
  bodyType: 'athletic',
  skinTone: '#b87d56',
  hairStyle: 'short_fade',
  hairColor: '#18181b',
  eyeColor: '#1c1917',
  outfitStyle: 'luxury_jacket',
  topColor: '#18181b',
  bottomColor: '#1e293b',
  shoeColor: '#f8fafc',
  shoeStyle: 'sneakers',
  heightScale: 1.0,
  accessory: 'sunglasses',
};

// Cached sculpted side-profile extrusions (length along Z, height along Y, width along X)
const bodyGeoCache = new Map<string, THREE.BufferGeometry>();

function getSculptedAutoBody(kind: 'limo' | 'supercar' | 'sports' | 'sedan' | 'suv' | 'pickup' | 'van' | 'cab'): THREE.BufferGeometry {
  const cached = bodyGeoCache.get(kind);
  if (cached) return cached;

  // Draw 2D silhouette in (z, y) plane, then extrude along X and rotate -PI/2 around Y
  const s = new THREE.Shape();
  if (kind === 'limo') {
    // 7.6m Stretch Wedding Limousine silhouette
    s.moveTo(-3.68, 0.25);
    s.lineTo(3.64, 0.25);
    s.lineTo(3.74, 0.56);
    s.quadraticCurveTo(3.15, 0.84, 2.38, 0.88);
    s.lineTo(1.65, 1.44);
    s.lineTo(-2.15, 1.44);
    s.lineTo(-2.85, 0.94);
    s.lineTo(-3.65, 0.88);
    s.lineTo(-3.72, 0.45);
    s.lineTo(-3.68, 0.25);
  } else if (kind === 'supercar' || kind === 'sports') {
    const low = kind === 'supercar' ? 0.08 : 0;
    s.moveTo(-2.22, 0.24);
    s.lineTo(2.18, 0.22); // low front splitter
    s.lineTo(2.28, 0.44); // nose tip
    s.quadraticCurveTo(1.75, 0.72 - low * 0.4, 1.05, 0.78 - low * 0.4); // sleek hood
    s.lineTo(0.35, 1.18 - low); // sloped windshield
    s.quadraticCurveTo(-0.25, 1.24 - low, -0.95, 1.1 - low); // fastback roofline
    s.lineTo(-2.05, 0.88); // rear deck
    s.lineTo(-2.26, 0.65);
    s.lineTo(-2.22, 0.24);
  } else if (kind === 'sedan') {
    s.moveTo(-2.35, 0.26);
    s.lineTo(2.3, 0.25);
    s.lineTo(2.38, 0.56);
    s.quadraticCurveTo(1.85, 0.82, 1.12, 0.86);
    s.lineTo(0.45, 1.38);
    s.lineTo(-0.85, 1.38);
    s.lineTo(-1.55, 0.94);
    s.lineTo(-2.32, 0.88);
    s.lineTo(-2.38, 0.45);
    s.lineTo(-2.35, 0.26);
  } else if (kind === 'suv') {
    s.moveTo(-2.42, 0.34);
    s.lineTo(2.38, 0.34);
    s.lineTo(2.46, 0.76);
    s.quadraticCurveTo(2.2, 1.04, 1.25, 1.06);
    s.lineTo(0.65, 1.72);
    s.lineTo(-1.95, 1.7);
    s.lineTo(-2.38, 1.08);
    s.lineTo(-2.45, 0.55);
    s.lineTo(-2.42, 0.34);
  } else if (kind === 'pickup') {
    s.moveTo(-2.62, 0.36);
    s.lineTo(2.58, 0.36);
    s.lineTo(2.65, 0.82);
    s.lineTo(2.38, 1.08);
    s.lineTo(1.25, 1.1);
    s.lineTo(0.65, 1.76);
    s.lineTo(-0.45, 1.76);
    s.lineTo(-0.52, 1.1);
    s.lineTo(-2.6, 1.08);
    s.lineTo(-2.64, 0.54);
    s.lineTo(-2.62, 0.36);
  } else if (kind === 'van') {
    s.moveTo(-2.65, 0.32);
    s.lineTo(2.58, 0.32);
    s.lineTo(2.68, 0.85);
    s.lineTo(2.05, 1.55);
    s.lineTo(1.45, 2.26);
    s.lineTo(-2.55, 2.26);
    s.lineTo(-2.68, 1.0);
    s.lineTo(-2.65, 0.32);
  } else {
    // Heavy truck tractor cab
    s.moveTo(-1.4, 0.45);
    s.lineTo(1.55, 0.45);
    s.lineTo(1.65, 1.25);
    s.lineTo(1.15, 1.55);
    s.lineTo(0.85, 2.85);
    s.lineTo(-1.35, 2.85);
    s.lineTo(-1.42, 0.95);
    s.lineTo(-1.4, 0.45);
  }

  const width =
    kind === 'cab'
      ? 2.28
      : kind === 'limo'
        ? 1.94
        : kind === 'pickup'
          ? 1.94
          : kind === 'suv'
            ? 1.94
            : kind === 'van'
              ? 1.96
              : 1.84;

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    steps: 1,
  });
  geo.translate(0, 0, -width / 2);
  // Rotate so silhouette X -> +Z (forward) and extruded Z -> X (width)
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  bodyGeoCache.set(kind, geo);
  return geo;
}

function getSlotForVehicle(type: VehicleType): AssetSlotId {
  if (type === 'limo') return 'vehicle_limo';
  const cls = VEHICLE_SPECS[type].vehicleClass;
  if (cls === 'truck') return 'vehicle_truck';
  if (cls === 'motorcycle') return 'vehicle_motorcycle';
  if (cls === 'bicycle') return 'vehicle_bicycle';
  if (type === 'sports' || type === 'supercar') return 'vehicle_sports';
  if (type === 'suv' || type === 'pickup' || type === 'van') return 'vehicle_suv';
  return 'vehicle_sedan';
}

const AlloyWheel: React.FC<{
  radius: number;
  width: number;
  isTruck?: boolean;
  isBike?: boolean;
}> = ({ radius, width, isTruck, isBike }) => {
  if (isBike) {
    return (
      <group>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[radius - 0.03, 0.032, 8, 22]} />
          <meshStandardMaterial color="#09090b" roughness={0.85} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[radius - 0.06, 0.012, 6, 20]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} rotation={[(i * Math.PI) / 5, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, (radius - 0.06) * 2, 4]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
      </group>
    );
  }

  return (
    <group>
      {/* Grooved Rubber Tire */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[radius, radius, width, 18]} />
        <meshStandardMaterial color="#0d0f12" roughness={0.88} />
      </mesh>
      {/* Multi-spoke Alloy Rim */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius * 0.62, radius * 0.62, width + 0.015, 14]} />
        <meshStandardMaterial
          color={isTruck ? '#cbd5e1' : '#e2e8f0'}
          metalness={0.92}
          roughness={0.18}
        />
      </mesh>
      {/* Inner Brake Rotor + Hub Cap */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius * 0.25, radius * 0.25, width + 0.03, 10]} />
        <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.3} />
      </mesh>
      {[0, 1, 2].map((sIdx) => (
        <mesh key={sIdx} rotation={[(sIdx * Math.PI) / 3, 0, 0]}>
          <boxGeometry args={[width + 0.024, radius * 1.15, 0.045]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
};

export const VehicleModel: React.FC<{
  vehicle: VehicleState;
  isNight: boolean;
  quality: GraphicsQuality;
  playerAppearance?: HumanAppearance;
  lowDetailLod?: boolean;
}> = ({ vehicle, isNight, quality, playerAppearance, lowDetailLod = false }) => {
  const [glbVer, setGlbVer] = useState(0);
  useEffect(() => assetRegistry.subscribe(() => setGlbVer((v) => v + 1)), []);

  const glbSlot = getSlotForVehicle(vehicle.type);
  const glbInstance = useMemo(() => {
    void glbVer;
    const inst = assetRegistry.cloneInstance(glbSlot);
    if (!inst) return null;

    // Collect wheel nodes whose pivot is centered at the wheel hub so driving spins them cleanly
    const wheelNodes: THREE.Object3D[] = [];
    const tmpBox = new THREE.Box3();
    const tmpCenter = new THREE.Vector3();
    const worldPos = new THREE.Vector3();
    inst.root.updateMatrixWorld(true);
    inst.root.traverse((obj) => {
      const name = (obj.name || '').toLowerCase();
      if (/wheel|tire|tyre|rim/.test(name)) {
        const parentIsWheel = obj.parent && /wheel|tire|tyre|rim/.test((obj.parent.name || '').toLowerCase());
        if (parentIsWheel) return;
        tmpBox.setFromObject(obj);
        tmpBox.getCenter(tmpCenter);
        obj.getWorldPosition(worldPos);
        if (tmpCenter.distanceTo(worldPos) < 0.2) {
          wheelNodes.push(obj);
        }
      }
    });
    return { ...inst, wheelNodes };
  }, [glbSlot, glbVer]);

  const chassisRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<Array<THREE.Group | null>>([]);
  const frontSteerRefs = useRef<Array<THREE.Group | null>>([]);
  const headlightMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const taillightMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const redSirenMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const blueSirenMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const bodyMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const riderPoseRef = useRef<HumanAnimPose>('ride_moto');
  const riderPhaseRef = useRef(0);
  const riderSpeedRef = useRef(0);

  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const _paintColor = useMemo(() => new THREE.Color(), []);

  const spec = VEHICLE_SPECS[vehicle.type];
  const vClass = spec.vehicleClass;
  const clearcoatVal = quality === 'low' ? 0 : quality === 'ultra' ? 1.0 : 0.85;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    if (chassisRef.current) {
      if (vClass === 'motorcycle' || vClass === 'bicycle') {
        chassisRef.current.rotation.z = THREE.MathUtils.lerp(
          chassisRef.current.rotation.z,
          -vehicle.steerAngle * (vClass === 'bicycle' ? 0.55 : 0.78),
          10 * dt,
        );
      } else {
        chassisRef.current.rotation.z = THREE.MathUtils.lerp(
          chassisRef.current.rotation.z,
          vehicle.bodyRoll,
          10 * dt,
        );
      }
      chassisRef.current.rotation.x = THREE.MathUtils.lerp(
        chassisRef.current.rotation.x,
        vehicle.bodyPitch,
        10 * dt,
      );
      chassisRef.current.rotation.y = THREE.MathUtils.lerp(
        chassisRef.current.rotation.y,
        vehicle.driftAngle,
        9 * dt,
      );
      chassisRef.current.position.y = vehicle.suspensionBounce;
    }

    const spin = vehicle.speed * dt * (vClass === 'truck' ? 1.75 : 2.5);
    if (glbInstance && glbInstance.wheelNodes.length > 0) {
      for (let i = 0; i < glbInstance.wheelNodes.length; i++) {
        glbInstance.wheelNodes[i].rotation.x += spin;
      }
    }
    for (let i = 0; i < wheelRefs.current.length; i++) {
      const w = wheelRefs.current[i];
      if (w) w.rotation.x += spin;
    }
    for (let i = 0; i < frontSteerRefs.current.length; i++) {
      const fg = frontSteerRefs.current[i];
      if (fg) fg.rotation.y = vehicle.steerAngle;
    }

    riderPoseRef.current = vClass === 'bicycle' ? 'ride_bike' : 'ride_moto';
    riderSpeedRef.current = Math.abs(vehicle.speed);
    riderPhaseRef.current += Math.abs(vehicle.speed) * dt * 0.95;

    const hlOn = !vehicle.wrecked && (isNight || vehicle.occupiedByPlayer || vehicle.isTraffic);
    for (let i = 0; i < headlightMatRefs.current.length; i++) {
      const hm = headlightMatRefs.current[i];
      if (hm) hm.emissiveIntensity = hlOn ? 2.6 : 0.35;
    }
    for (let i = 0; i < taillightMatRefs.current.length; i++) {
      const tm = taillightMatRefs.current[i];
      if (tm) tm.emissiveIntensity = vehicle.wrecked ? 0.08 : vehicle.braking ? 3.5 : 0.95;
    }
    if (vehicle.isPolice && redSirenMatRef.current && blueSirenMatRef.current) {
      const redActive = Math.sin(vehicle.sirenPhase * 12) > 0;
      redSirenMatRef.current.emissiveIntensity = vehicle.wrecked ? 0 : redActive ? 3.5 : 0.3;
      blueSirenMatRef.current.emissiveIntensity = vehicle.wrecked ? 0 : !redActive ? 3.5 : 0.3;
    }
    if (!vehicle.isPolice && bodyMatRef.current) {
      _paintColor.set(vehicle.color);
      if (vehicle.wrecked) {
        _paintColor.multiplyScalar(0.26);
      } else if (vehicle.health < vehicle.maxHealth * 0.45) {
        _paintColor.lerp(new THREE.Color('#27272a'), 0.35);
      }
      bodyMatRef.current.color.copy(_paintColor);
    }
  });

  if (glbInstance) {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <planeGeometry args={[spec.width * 1.4, spec.length * 1.15]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.66} />
        </mesh>
        <group ref={chassisRef}>
          <primitive object={glbInstance.root} />
        </group>
      </group>
    );
  }

  // 1. BICYCLES (Road, Mountain, Electric City)
  if (vClass === 'bicycle') {
    const showRider = vehicle.occupiedByPlayer || vehicle.isTraffic;
    const riderApp = vehicle.occupiedByPlayer && playerAppearance
      ? playerAppearance
      : vehicle.riderAppearance ?? DEFAULT_RIDER;

    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <planeGeometry args={[0.9, 2.0]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.55} />
        </mesh>
        <group ref={chassisRef}>
          {/* Diamond Frame Tubes */}
          <mesh position={[0, 0.68, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.72, 8]} />
            <meshPhysicalMaterial ref={bodyMatRef} color={vehicle.color} metalness={0.75} roughness={0.22} clearcoat={clearcoatVal} />
          </mesh>
          <mesh position={[0, 0.56, -0.05]} rotation={[-0.22, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.68, 8]} />
            <meshStandardMaterial color={vehicle.color} metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.52, 0.14]} rotation={[0.78, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.024, 0.74, 8]} />
            <meshStandardMaterial color={vehicle.color} metalness={0.7} roughness={0.25} />
          </mesh>
          {/* Saddle */}
          <mesh position={[0, 0.9, -0.15]}>
            <boxGeometry args={[0.14, 0.05, 0.28]} />
            <meshStandardMaterial color="#18181b" roughness={0.7} />
          </mesh>
          {/* Front Fork + Handlebars */}
          <group
            position={[0, 0.35, 0.56]}
            ref={(el) => {
              frontSteerRefs.current[0] = el;
            }}
          >
            <mesh position={[0, 0.25, -0.04]} rotation={[-0.22, 0, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.62, 8]} />
              <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.56, -0.09]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.016, 0.016, 0.56, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            <group
              ref={(el) => {
                wheelRefs.current[0] = el;
              }}
            >
              <AlloyWheel radius={0.34} width={0.05} isBike />
            </group>
          </group>
          {/* Rear Wheel */}
          <group
            position={[0, 0.34, -0.56]}
            ref={(el) => {
              wheelRefs.current[1] = el;
            }}
          >
            <AlloyWheel radius={0.34} width={0.05} isBike />
          </group>
          {/* Rider */}
          {showRider && !vehicle.driverDead && (
            <group position={[0, 0.08, -0.1]}>
              <ArticulatedHuman
                appearance={riderApp}
                poseRef={riderPoseRef}
                phaseRef={riderPhaseRef}
                speedRef={riderSpeedRef}
                lowDetailLod={lowDetailLod}
              />
            </group>
          )}
        </group>
      </group>
    );
  }

  // 2. MOTORCYCLES & SCOOTERS
  if (vClass === 'motorcycle') {
    const isCruiser = vehicle.type === 'cruiser';
    const isScooter = vehicle.type === 'scooter';
    const showRider = vehicle.occupiedByPlayer || vehicle.isTraffic;
    const riderApp = vehicle.occupiedByPlayer && playerAppearance
      ? playerAppearance
      : vehicle.riderAppearance ?? DEFAULT_RIDER;

    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <planeGeometry args={[1.3, 2.6]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.64} />
        </mesh>
        <group ref={chassisRef}>
          {/* Engine Block & Chassis Frame */}
          <mesh position={[0, 0.44, 0.02]}>
            <boxGeometry args={[0.34, 0.34, 0.72]} />
            <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.28} />
          </mesh>
          {/* Sculpted Fuel Tank / Fairing */}
          <mesh position={[0, 0.72, isCruiser ? 0.16 : 0.24]} scale={[0.92, 0.65, 1.55]} castShadow>
            <sphereGeometry args={[0.24, 14, 10]} />
            <meshPhysicalMaterial
              ref={bodyMatRef}
              color={vehicle.color}
              metalness={0.72}
              roughness={0.2}
              clearcoat={clearcoatVal}
            />
          </mesh>
          {/* Rider Seat */}
          <mesh position={[0, 0.68, -0.26]} rotation={[0.08, 0, 0]}>
            <capsuleGeometry args={[0.14, 0.42, 4, 8]} />
            <meshStandardMaterial color="#18181b" roughness={0.82} />
          </mesh>
          {/* Twin Exhaust Pipes */}
          {[-0.2, 0.2].map((ex, i) => (
            <mesh key={i} position={[ex, 0.34, -0.45]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
              <cylinderGeometry args={[0.045, 0.055, 0.85, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.94} roughness={0.14} />
            </mesh>
          ))}
          {/* Front Fairing + Forks + Handlebars + Front Wheel */}
          <group
            position={[0, 0.35, isCruiser ? 0.86 : 0.72]}
            ref={(el) => {
              frontSteerRefs.current[0] = el;
            }}
          >
            <mesh position={[0, 0.32, -0.1]} rotation={[-0.36, 0, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 0.78, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.64, -0.2]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, isCruiser ? 0.82 : 0.68, 8]} />
              <meshStandardMaterial color="#09090b" metalness={0.7} roughness={0.25} />
            </mesh>
            {!isCruiser && (
              <mesh position={[0, 0.52, -0.02]} rotation={[-0.4, 0, 0]}>
                <boxGeometry args={[isScooter ? 0.42 : 0.38, 0.32, 0.34]} />
                <meshPhysicalMaterial color={vehicle.color} metalness={0.7} roughness={0.2} clearcoat={clearcoatVal} />
              </mesh>
            )}
            <mesh position={[0, 0.46, 0.14]}>
              <boxGeometry args={[0.2, 0.11, 0.04]} />
              <meshStandardMaterial
                ref={(el) => {
                  headlightMatRefs.current[0] = el;
                }}
                color="#ffffff"
                emissive="#fef08a"
                emissiveIntensity={2.2}
              />
            </mesh>
            <group
              ref={(el) => {
                wheelRefs.current[0] = el;
              }}
            >
              <AlloyWheel radius={isScooter ? 0.25 : 0.34} width={0.16} />
            </group>
          </group>
          {/* Rear Wheel */}
          <group
            position={[0, isScooter ? 0.25 : 0.34, -0.74]}
            ref={(el) => {
              wheelRefs.current[1] = el;
            }}
          >
            <AlloyWheel radius={isScooter ? 0.25 : 0.34} width={0.2} />
          </group>

          {showRider && !vehicle.driverDead && (
            <group position={[0, 0.02, -0.2]}>
              <ArticulatedHuman
                appearance={riderApp}
                poseRef={riderPoseRef}
                phaseRef={riderPhaseRef}
                speedRef={riderSpeedRef}
                lowDetailLod={lowDetailLod}
              />
            </group>
          )}
        </group>
      </group>
    );
  }

  // 3. LARGE TRUCKS (Semi Tractor-Trailer, Box Truck, Dump Truck, Tanker Truck)
  if (vClass === 'truck') {
    const isSemi = vehicle.type === 'truck_semi';
    const isTanker = vehicle.type === 'truck_tanker';
    const isDump = vehicle.type === 'truck_dump';
    const cabGeo = getSculptedAutoBody('cab');
    const cabOffsetZ = isSemi ? 3.55 : isTanker ? 2.65 : 2.15;

    const truckWheels: Array<[number, number, number]> = isSemi
      ? [
          [-1.18, 0.52, cabOffsetZ + 0.95],
          [1.18, 0.52, cabOffsetZ + 0.95],
          [-1.18, 0.52, cabOffsetZ - 0.95],
          [1.18, 0.52, cabOffsetZ - 0.95],
          [-1.18, 0.52, -3.4],
          [1.18, 0.52, -3.4],
          [-1.18, 0.52, -4.65],
          [1.18, 0.52, -4.65],
        ]
      : [
          [-1.16, 0.52, cabOffsetZ + 0.9],
          [1.16, 0.52, cabOffsetZ + 0.9],
          [-1.16, 0.52, -1.65],
          [1.16, 0.52, -1.65],
          [-1.16, 0.52, -2.85],
          [1.16, 0.52, -2.85],
        ];

    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <planeGeometry args={[spec.width * 1.38, spec.length * 1.12]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.72} />
        </mesh>

        <group ref={chassisRef}>
          {/* Heavy Steel Frame Rails */}
          <mesh position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[1.6, 0.26, spec.length * 0.92]} />
            <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.45} />
          </mesh>

          {/* Tractor Cab */}
          <group position={[0, 0.12, cabOffsetZ]}>
            <mesh geometry={cabGeo} castShadow receiveShadow>
              <meshPhysicalMaterial
                ref={bodyMatRef}
                color={vehicle.color}
                metalness={0.55}
                roughness={0.28}
                clearcoat={clearcoatVal}
              />
            </mesh>
            {/* Tall Windshield */}
            <mesh position={[0, 2.22, 0.98]} rotation={[-0.22, 0, 0]}>
              <boxGeometry args={[2.08, 0.85, 0.14]} />
              <meshPhysicalMaterial color="#09101c" metalness={0.9} roughness={0.08} transparent opacity={0.75} />
            </mesh>
            {/* Chrome Radiator Grille */}
            <mesh position={[0, 1.05, 1.66]}>
              <boxGeometry args={[1.65, 0.82, 0.08]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
            </mesh>
            {/* Tall Exhaust Stacks */}
            {[-1.12, 1.12].map((ex, i) => (
              <mesh key={i} position={[ex, 2.35, -1.25]}>
                <cylinderGeometry args={[0.075, 0.085, 2.35, 8]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
              </mesh>
            ))}
            {/* Large Truck Mirrors */}
            {[-1.34, 1.34].map((mx, i) => (
              <mesh key={i} position={[mx, 2.05, 0.65]}>
                <boxGeometry args={[0.14, 0.45, 0.18]} />
                <meshStandardMaterial color="#18181b" roughness={0.4} />
              </mesh>
            ))}
            {/* Headlights */}
            {[-0.85, 0.85].map((hx, i) => (
              <mesh key={i} position={[hx, 0.82, 1.66]}>
                <boxGeometry args={[0.36, 0.18, 0.05]} />
                <meshStandardMaterial
                  ref={(el) => {
                    headlightMatRefs.current[i] = el;
                  }}
                  color="#ffffff"
                  emissive="#fef08a"
                  emissiveIntensity={1.8}
                />
              </mesh>
            ))}
          </group>

          {/* Cargo Body / Trailer */}
          {isTanker ? (
            <group position={[0, 2.1, -1.3]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[1.15, 1.15, 6.2, 18]} />
                <meshPhysicalMaterial color="#e2e8f0" metalness={0.88} roughness={0.18} clearcoat={0.8} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
                <cylinderGeometry args={[1.17, 1.17, 1.1, 18]} />
                <meshStandardMaterial color="#dc2626" roughness={0.4} />
              </mesh>
            </group>
          ) : isDump ? (
            <group position={[0, 1.85, -1.2]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[2.38, 1.45, 4.9]} />
                <meshStandardMaterial color="#d97706" metalness={0.4} roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.72, 0]}>
                <boxGeometry args={[2.1, 0.25, 4.5]} />
                <meshStandardMaterial color="#57534e" roughness={0.95} />
              </mesh>
            </group>
          ) : (
            <mesh position={[0, 2.25, isSemi ? -1.8 : -1.05]} castShadow receiveShadow>
              <boxGeometry args={[2.45, 2.55, isSemi ? 7.6 : 5.2]} />
              <meshStandardMaterial color={isSemi ? '#f8fafc' : vehicle.color} roughness={0.45} metalness={0.18} />
            </mesh>
          )}

          {/* Rear Taillights */}
          {[-0.95, 0.95].map((tx, i) => (
            <mesh key={i} position={[tx, 0.78, -spec.length * 0.49]}>
              <boxGeometry args={[0.36, 0.16, 0.06]} />
              <meshStandardMaterial
                ref={(el) => {
                  taillightMatRefs.current[i] = el;
                }}
                color="#dc2626"
                emissive="#ef4444"
                emissiveIntensity={0.95}
              />
            </mesh>
          ))}
        </group>

        {/* Heavy Dual-Style Wheels */}
        {truckWheels.map(([wx, wy, wz], idx) => (
          <group
            key={idx}
            position={[wx, wy, wz]}
            ref={(el) => {
              if (idx < 2) frontSteerRefs.current[idx] = el;
            }}
          >
            <group
              ref={(el) => {
                wheelRefs.current[idx] = el;
              }}
            >
              <AlloyWheel radius={0.52} width={0.34} isTruck />
            </group>
          </group>
        ))}
      </group>
    );
  }

  // 4. MODERN 2024-2026 PASSENGER CARS, WHITE WEDDING LIMOUSINE, SUVS, PICKUPS, TAXIS, VANS & POLICE
  const bodyKind: 'limo' | 'supercar' | 'sports' | 'sedan' | 'suv' | 'pickup' | 'van' =
    vehicle.type === 'limo'
      ? 'limo'
      : vehicle.type === 'supercar'
        ? 'supercar'
        : vehicle.type === 'sports'
          ? 'sports'
          : vehicle.type === 'suv' || vehicle.type === 'family'
            ? 'suv'
            : vehicle.type === 'pickup'
              ? 'pickup'
              : vehicle.type === 'van'
                ? 'van'
                : 'sedan';

  const bodyGeo = getSculptedAutoBody(bodyKind);
  const bodyW = spec.width;
  const bodyL = spec.length;
  const wheelR = vehicle.type === 'suv' || vehicle.type === 'pickup' ? 0.42 : vehicle.type === 'limo' ? 0.37 : 0.36;
  const wheelbaseZ = bodyKind === 'limo' ? bodyL * 0.36 : bodyL * 0.31;

  const carWheels: Array<[number, number, number]> = [
    [-bodyW * 0.46, wheelR, wheelbaseZ],
    [bodyW * 0.46, wheelR, wheelbaseZ],
    [-bodyW * 0.46, wheelR, -wheelbaseZ],
    [bodyW * 0.46, wheelR, -wheelbaseZ],
  ];

  const isLimo = vehicle.type === 'limo';
  const isPolice = vehicle.type === 'police';
  const isTaxi = vehicle.type === 'taxi';
  const isSports = vehicle.type === 'sports' || vehicle.type === 'supercar';
  const isEv = vehicle.type === 'electric';

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <planeGeometry args={[bodyW * 1.45, bodyL * 1.14]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.68} />
      </mesh>

      <group ref={chassisRef}>
        {/* Sculpted Main Body */}
        <mesh geometry={bodyGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            ref={bodyMatRef}
            color={isPolice ? '#0f172a' : vehicle.color}
            metalness={vehicle.type === 'van' ? 0.25 : isLimo ? 0.45 : 0.78}
            roughness={vehicle.type === 'van' ? 0.45 : isLimo ? 0.14 : 0.16}
            clearcoat={clearcoatVal}
            clearcoatRoughness={0.06}
          />
        </mesh>

        {/* White Wedding Limousine Chrome Trim & Hood Silk Ribbons */}
        {isLimo && (
          <>
            {/* Chrome Lower Door & Beltline Mouldings */}
            {[-bodyW * 0.495, bodyW * 0.495].map((tx, idx) => (
              <mesh key={idx} position={[tx, 0.62, -0.15]}>
                <boxGeometry args={[0.03, 0.06, 4.95]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.14} />
              </mesh>
            ))}
            {/* Stretch Center Roof Opera Pillars */}
            {[-0.45, 0.45].map((pz, idx) => (
              <mesh key={idx} position={[0, 1.24, pz]}>
                <boxGeometry args={[bodyW * 0.91, 0.4, 0.26]} />
                <meshPhysicalMaterial color={vehicle.color} roughness={0.18} clearcoat={clearcoatVal} />
              </mesh>
            ))}
            {/* Wedding Hood Satin V-Ribbons & Rose Bow */}
            <mesh position={[-0.36, 0.9, 2.75]} rotation={[0.04, 0.36, 0]}>
              <boxGeometry args={[0.06, 0.02, 1.45]} />
              <meshStandardMaterial color="#fdf2f8" roughness={0.4} />
            </mesh>
            <mesh position={[0.36, 0.9, 2.75]} rotation={[0.04, -0.36, 0]}>
              <boxGeometry args={[0.06, 0.02, 1.45]} />
              <meshStandardMaterial color="#fdf2f8" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.91, 3.38]}>
              <sphereGeometry args={[0.11, 10, 8]} />
              <meshStandardMaterial color="#f43f5e" roughness={0.45} />
            </mesh>
          </>
        )}

        {/* Police Two-Tone White Doors */}
        {isPolice && (
          <mesh position={[0, 0.78, -0.05]}>
            <boxGeometry args={[bodyW * 0.99, 0.74, 1.75]} />
            <meshPhysicalMaterial color="#f8fafc" roughness={0.28} metalness={0.25} clearcoat={clearcoatVal} />
          </mesh>
        )}

        {/* Glass Canopy Shell (with interior seats/dashboard visible inside!) */}
        {!lowDetailLod && (
          <group position={[0, bodyKind === 'suv' || bodyKind === 'pickup' ? 1.28 : 0.96, bodyKind === 'pickup' ? 0.15 : isLimo ? 1.15 : -0.15]}>
            {/* Bucket Seats */}
            <mesh position={[-0.42, -0.05, 0.05]}>
              <boxGeometry args={[0.42, 0.52, 0.36]} />
              <meshStandardMaterial color="#1f2937" roughness={0.85} />
            </mesh>
            <mesh position={[0.42, -0.05, 0.05]}>
              <boxGeometry args={[0.42, 0.52, 0.36]} />
              <meshStandardMaterial color="#1f2937" roughness={0.85} />
            </mesh>
            {/* Dashboard + Glowing Digital Screen + Steering Wheel */}
            <mesh position={[0, -0.06, 0.62]}>
              <boxGeometry args={[1.45, 0.24, 0.32]} />
              <meshStandardMaterial color="#09090b" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.04, 0.55]}>
              <boxGeometry args={[0.45, 0.12, 0.04]} />
              <meshStandardMaterial color="#0ea5e9" emissive="#38bdf8" emissiveIntensity={1.4} />
            </mesh>
            <mesh position={[0.42, 0.05, 0.46]} rotation={[0.45, 0, 0]}>
              <torusGeometry args={[0.14, 0.02, 6, 14]} />
              <meshStandardMaterial color="#18181b" roughness={0.4} />
            </mesh>
          </group>
        )}

        {/* Tinted Reflective Windshields & Side Glass */}
        <mesh
          position={[
            0,
            bodyKind === 'suv' || bodyKind === 'pickup' ? 1.38 : bodyKind === 'van' ? 1.78 : isLimo ? 1.12 : 1.02,
            bodyKind === 'pickup' ? 0.15 : bodyKind === 'van' ? 1.55 : isLimo ? -0.25 : -0.18,
          ]}
        >
          <boxGeometry
            args={[
              bodyW * 0.86,
              bodyKind === 'van' ? 0.68 : 0.42,
              bodyKind === 'pickup' ? 1.35 : bodyKind === 'van' ? 1.05 : isLimo ? 4.35 : 1.95,
            ]}
          />
          <meshPhysicalMaterial
            color="#070d17"
            metalness={0.85}
            roughness={0.05}
            clearcoat={1.0}
            transparent
            opacity={isLimo ? 0.86 : 0.72}
          />
        </mesh>

        {/* Front Grille + Lower Splitter */}
        <mesh position={[0, 0.52, bodyL * 0.49]}>
          <boxGeometry args={[bodyW * 0.66, 0.24, 0.08]} />
          <meshStandardMaterial
            color={isLimo ? '#cbd5e1' : '#09090b'}
            metalness={isLimo ? 0.92 : 0.78}
            roughness={isLimo ? 0.16 : 0.25}
          />
        </mesh>

        {/* Side Mirrors */}
        {[-bodyW * 0.51, bodyW * 0.51].map((mx, idx) => (
          <mesh
            key={idx}
            position={[
              mx,
              bodyKind === 'suv' || bodyKind === 'pickup' ? 1.24 : 0.94,
              isLimo ? 1.75 : 0.52,
            ]}
          >
            <boxGeometry args={[0.16, 0.09, 0.14]} />
            <meshStandardMaterial color={isLimo ? vehicle.color : '#18181b'} roughness={0.35} />
          </mesh>
        ))}

        {/* Exhaust Tips */}
        {!isEv &&
          [-bodyW * 0.3, bodyW * 0.3].map((ex, idx) => (
            <mesh
              key={idx}
              position={[ex, 0.34, -bodyL * 0.5]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.06, 0.06, 0.14, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
            </mesh>
          ))}

        {/* Carbon Rear Wing on Sports & Supercar */}
        {isSports && (
          <group position={[0, 1.06, -bodyL * 0.44]}>
            <mesh>
              <boxGeometry args={[bodyW * 0.92, 0.05, 0.3]} />
              <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.22} />
            </mesh>
            {[-0.55, 0.55].map((sx, i) => (
              <mesh key={i} position={[sx, -0.12, 0]}>
                <boxGeometry args={[0.06, 0.22, 0.14]} />
                <meshStandardMaterial color="#09090b" />
              </mesh>
            ))}
          </group>
        )}

        {/* Taxi Roof Sign */}
        {isTaxi && (
          <mesh position={[0, 1.52, 0]}>
            <boxGeometry args={[0.62, 0.18, 0.28]} />
            <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.6} />
          </mesh>
        )}

        {/* Police LED Lightbar & Pushbar */}
        {isPolice && (
          <>
            <group position={[0, 1.52, -0.05]}>
              <mesh position={[-0.36, 0, 0]}>
                <boxGeometry args={[0.48, 0.11, 0.22]} />
                <meshStandardMaterial ref={redSirenMatRef} color="#ef4444" emissive="#ef4444" emissiveIntensity={2.2} />
              </mesh>
              <mesh position={[0.36, 0, 0]}>
                <boxGeometry args={[0.48, 0.11, 0.22]} />
                <meshStandardMaterial ref={blueSirenMatRef} color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.6} />
              </mesh>
            </group>
            <mesh position={[0, 0.52, bodyL * 0.52]}>
              <boxGeometry args={[0.85, 0.38, 0.1]} />
              <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.3} />
            </mesh>
          </>
        )}

        {/* Modern LED Headlights */}
        {isEv ? (
          <mesh position={[0, 0.68, bodyL * 0.5]}>
            <boxGeometry args={[bodyW * 0.86, 0.08, 0.05]} />
            <meshStandardMaterial
              ref={(el) => {
                headlightMatRefs.current[0] = el;
              }}
              color="#ffffff"
              emissive="#e0f2fe"
              emissiveIntensity={2.2}
            />
          </mesh>
        ) : (
          [-bodyW * 0.34, bodyW * 0.34].map((hx, idx) => (
            <mesh
              key={idx}
              position={[hx, bodyKind === 'suv' || bodyKind === 'pickup' ? 0.82 : 0.62, bodyL * 0.49]}
            >
              <boxGeometry args={[0.38, 0.11, 0.05]} />
              <meshStandardMaterial
                ref={(el) => {
                  headlightMatRefs.current[idx] = el;
                }}
                color="#ffffff"
                emissive="#fef08a"
                emissiveIntensity={1.8}
              />
            </mesh>
          ))
        )}

        {/* Modern LED Taillight Bar */}
        {[-bodyW * 0.33, bodyW * 0.33].map((tx, idx) => (
          <mesh
            key={idx}
            position={[tx, bodyKind === 'suv' || bodyKind === 'pickup' ? 0.88 : 0.72, -bodyL * 0.49]}
          >
            <boxGeometry args={[0.44, 0.11, 0.05]} />
            <meshStandardMaterial
              ref={(el) => {
                taillightMatRefs.current[idx] = el;
              }}
              color="#dc2626"
              emissive="#ef4444"
              emissiveIntensity={0.95}
            />
          </mesh>
        ))}
      </group>

      {/* Steerable / Spinning Alloy Wheels */}
      {carWheels.map(([wx, wy, wz], idx) => (
        <group
          key={idx}
          position={[wx, wy, wz]}
          ref={(el) => {
            if (idx < 2) frontSteerRefs.current[idx] = el;
          }}
        >
          <group
            ref={(el) => {
              wheelRefs.current[idx] = el;
            }}
          >
            <AlloyWheel radius={wheelR} width={0.27} />
          </group>
        </group>
      ))}
    </group>
  );
};
