import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { assetRegistry } from '../../game/assetRegistry';
import { BuildingData } from '../../game/types';
import {
  getBrickTexture,
  getGrassTexture,
  getNeonSignTexture,
  getResidentialFacadeTexture,
  getSkyscraperWindowTexture,
  getStoneTexture,
  getWoodSidingTexture,
} from './Textures';

interface BuildingMeshProps {
  building: BuildingData;
  isNight: boolean;
  maxAniso: number;
}

const RESIDENTIAL_STYLES = new Set([
  'villa',
  'mansion',
  'contemporary_house',
  'suburban_house',
  'townhouse',
  'apartment',
  'waterfront_house',
]);

export const BuildingMesh: React.FC<BuildingMeshProps> = ({
  building: b,
  isNight,
  maxAniso,
}) => {
  const [glbVer, setGlbVer] = useState(0);
  useEffect(() => assetRegistry.subscribe(() => setGlbVer((v) => v + 1)), []);

  const isHouse = RESIDENTIAL_STYLES.has(b.style);
  const isTower = b.style === 'skyscraper' || b.style === 'hotel' || b.style === 'casino' || b.style === 'office';
  const glbSlot = isHouse ? 'building_villa' : isTower && b.height > 28 ? 'building_tower' : null;
  const glbInstance = useMemo(() => {
    void glbVer;
    return glbSlot ? assetRegistry.cloneInstance(glbSlot) : null;
  }, [glbSlot, glbVer]);

  const skyTex = useMemo(() => {
    const t = getSkyscraperWindowTexture();
    t.anisotropy = maxAniso;
    return t;
  }, [maxAniso]);

  const resTex = useMemo(() => {
    const t = getResidentialFacadeTexture();
    t.anisotropy = maxAniso;
    return t;
  }, [maxAniso]);

  const brickTex = useMemo(() => {
    const t = getBrickTexture();
    t.anisotropy = maxAniso;
    return t;
  }, [maxAniso]);

  const woodTex = useMemo(() => {
    const t = getWoodSidingTexture();
    t.anisotropy = maxAniso;
    return t;
  }, [maxAniso]);

  const stoneTex = useMemo(() => {
    const t = getStoneTexture();
    t.anisotropy = maxAniso;
    return t;
  }, [maxAniso]);

  const grassTex = useMemo(() => getGrassTexture(), []);

  const neonTex = useMemo(
    () => (b.neonText ? getNeonSignTexture(b.neonText, b.neonColor ?? b.accentColor) : null),
    [b.neonText, b.neonColor, b.accentColor],
  );

  if (glbInstance) {
    return (
      <group position={[b.x, 0, b.z]} rotation={[0, b.facingRotY ?? 0, 0]}>
        <primitive object={glbInstance.root} />
      </group>
    );
  }

  const roofCol = b.roofColor ?? '#27272a';
  const trimCol = b.trimColor ?? '#f8fafc';
  const winGlow = isNight ? 1.15 : 0.12;
  const rotY = b.facingRotY ?? 0;

  // 1. REALISTIC HOUSES, VILLAS, MANSIONS, TOWNHOUSES & APARTMENTS
  if (isHouse) {
    const isPitched = b.style === 'suburban_house' || b.style === 'townhouse';
    const isLuxury = b.style === 'villa' || b.style === 'mansion' || b.style === 'waterfront_house';
    const isApt = b.style === 'apartment';
    const wallMap =
      b.style === 'suburban_house'
        ? woodTex
        : b.style === 'townhouse'
          ? brickTex
          : isLuxury
            ? stoneTex
            : resTex;

    const mainH = b.height;
    const upperW = b.width * (isLuxury ? 0.72 : 0.88);
    const upperD = b.depth * (isLuxury ? 0.78 : 0.88);

    return (
      <group position={[b.x, 0, b.z]} rotation={[0, rotY, 0]}>
        {/* Landscaped Front Yard / Lawn & Perimeter Low Wall */}
        {b.hasYard && (
          <group>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
              <planeGeometry args={[b.width + 5.2, b.depth + 5.6]} />
              <meshStandardMaterial map={grassTex} roughness={0.92} />
            </mesh>
            {/* Concrete Walkway to Front Door */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-b.width * 0.16, 0.04, b.depth * 0.5 + 1.4]} receiveShadow>
              <planeGeometry args={[1.6, 2.8]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
            </mesh>
            {/* Driveway */}
            {b.hasGarage && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[b.width * 0.28, 0.04, b.depth * 0.5 + 1.5]} receiveShadow>
                <planeGeometry args={[3.4, 3.2]} />
                <meshStandardMaterial color="#94a3b8" roughness={0.88} />
              </mesh>
            )}
            {/* Low Decorative Garden Fence / Hedges */}
            <mesh position={[-b.width * 0.5 - 2.3, 0.42, 0]} castShadow>
              <boxGeometry args={[0.35, 0.84, b.depth + 5.0]} />
              <meshStandardMaterial color="#2f5a30" roughness={0.95} />
            </mesh>
            <mesh position={[b.width * 0.5 + 2.3, 0.42, 0]} castShadow>
              <boxGeometry args={[0.35, 0.84, b.depth + 5.0]} />
              <meshStandardMaterial color="#2f5a30" roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.42, -b.depth * 0.5 - 2.5]} castShadow>
              <boxGeometry args={[b.width + 4.9, 0.84, 0.35]} />
              <meshStandardMaterial color="#2f5a30" roughness={0.95} />
            </mesh>
          </group>
        )}

        {/* Stone / Concrete Foundation Plinth */}
        <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
          <boxGeometry args={[b.width + 0.4, 0.4, b.depth + 0.4]} />
          <meshStandardMaterial color="#64748b" roughness={0.88} />
        </mesh>

        {/* Ground Floor Volume */}
        <mesh position={[0, 0.4 + mainH * 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[b.width, mainH * 0.56, b.depth]} />
          <meshStandardMaterial map={wallMap} color={b.color} roughness={0.78} />
        </mesh>

        {/* Upper Story (Cantilevered on Modern Villas / Mansions, Full on Apartments) */}
        <mesh
          position={[isLuxury ? -b.width * 0.08 : 0, 0.4 + mainH * 0.74, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[upperW, mainH * 0.4, upperD]} />
          <meshStandardMaterial
            map={isApt ? resTex : wallMap}
            color={isLuxury ? '#f8fafc' : b.color}
            roughness={0.72}
          />
        </mesh>

        {/* Architectural Roof */}
        {isPitched ? (
          <mesh
            position={[0, 0.4 + mainH + 1.15, 0]}
            rotation={[0, Math.PI / 4, 0]}
            castShadow
          >
            <coneGeometry args={[Math.max(b.width, b.depth) * 0.76, 2.5, 4]} />
            <meshStandardMaterial color={roofCol} roughness={0.88} />
          </mesh>
        ) : (
          <mesh position={[isLuxury ? -b.width * 0.08 : 0, 0.4 + mainH * 0.96, 0]} castShadow>
            <boxGeometry args={[upperW + 0.8, 0.36, upperD + 0.8]} />
            <meshStandardMaterial color={roofCol} roughness={0.65} />
          </mesh>
        )}

        {/* Front Porch Canopy & Steps */}
        <group position={[-b.width * 0.16, 0, b.depth * 0.5]}>
          <mesh position={[0, 0.2, 0.65]} receiveShadow>
            <boxGeometry args={[2.6, 0.4, 1.3]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
          </mesh>
          <mesh position={[0, 2.85, 0.65]} castShadow>
            <boxGeometry args={[2.9, 0.24, 1.45]} />
            <meshStandardMaterial color={trimCol} roughness={0.5} />
          </mesh>
          {[-1.25, 1.25].map((px, idx) => (
            <mesh key={idx} position={[px, 1.5, 1.2]} castShadow>
              <cylinderGeometry args={[0.1, 0.1, 2.5, 8]} />
              <meshStandardMaterial color={trimCol} roughness={0.5} />
            </mesh>
          ))}
          {/* Front Entry Door */}
          <mesh position={[0, 1.45, 0.06]}>
            <boxGeometry args={[1.15, 2.25, 0.12]} />
            <meshStandardMaterial color="#451a03" roughness={0.55} />
          </mesh>
          {/* Warm Porch Sconce Lights */}
          {[-0.85, 0.85].map((lx, i) => (
            <mesh key={i} position={[lx, 2.1, 0.12]}>
              <sphereGeometry args={[0.11, 8, 8]} />
              <meshStandardMaterial
                color="#fef08a"
                emissive="#fbbf24"
                emissiveIntensity={isNight ? 2.2 : 0.25}
              />
            </mesh>
          ))}
        </group>

        {/* Attached Garage Door */}
        {b.hasGarage && (
          <group position={[b.width * 0.26, 0, b.depth * 0.5 + 0.04]}>
            <mesh position={[0, 1.45, 0]}>
              <boxGeometry args={[3.3, 2.45, 0.12]} />
              <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.35} />
            </mesh>
            {[0.7, 1.3, 1.9, 2.4].map((gy, idx) => (
              <mesh key={idx} position={[0, gy, 0.07]}>
                <boxGeometry args={[3.2, 0.05, 0.04]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
            ))}
          </group>
        )}

        {/* Framed Floor-to-Ceiling Modern Glass Windows & Balcony */}
        {[-0.25, 0.22].map((wxRatio, idx) => (
          <group key={idx} position={[b.width * wxRatio, mainH * 0.68 + 0.3, upperD * 0.5 + 0.04]}>
            <mesh>
              <boxGeometry args={[2.1, 1.75, 0.1]} />
              <meshStandardMaterial color="#18181b" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <boxGeometry args={[1.85, 1.5, 0.06]} />
              <meshStandardMaterial
                color="#93c5fd"
                emissive="#fde68a"
                emissiveIntensity={winGlow}
                metalness={0.65}
                roughness={0.18}
              />
            </mesh>
          </group>
        ))}

        {/* Second-Floor Glass Balcony on Villas / Waterfront / Apartments */}
        {(isLuxury || isApt) && (
          <group position={[isLuxury ? -b.width * 0.08 : 0, 0.4 + mainH * 0.55, upperD * 0.5 + 0.55]}>
            <mesh>
              <boxGeometry args={[upperW * 0.7, 0.16, 1.1]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.5, 0.5]}>
              <boxGeometry args={[upperW * 0.7, 0.85, 0.06]} />
              <meshPhysicalMaterial
                color="#7dd3fc"
                metalness={0.2}
                roughness={0.1}
                transparent
                opacity={0.48}
              />
            </mesh>
          </group>
        )}

        {/* Luxury Backyard/Side Pool & Patio */}
        {b.hasPool && (
          <group position={[b.width * 0.5 + 1.1, 0.06, -0.5]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[3.2, 5.2]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
              <planeGeometry args={[2.3, 4.1]} />
              <meshStandardMaterial
                color="#06b6d4"
                emissive="#0891b2"
                emissiveIntensity={isNight ? 0.85 : 0.15}
                roughness={0.12}
                metalness={0.35}
              />
            </mesh>
          </group>
        )}

        {neonTex && (
          <mesh position={[0, Math.min(b.height - 1.2, 6.5), b.depth * 0.5 + 0.25]}>
            <planeGeometry args={[Math.min(b.width * 0.72, 9), 2.1]} />
            <meshStandardMaterial
              map={neonTex}
              emissiveMap={neonTex}
              emissive="#ffffff"
              emissiveIntensity={isNight ? 1.6 : 0.6}
            />
          </mesh>
        )}
      </group>
    );
  }

  // 2. COMMERCIAL, CIVIC & URBAN BUILDINGS
  const isGlassTower =
    b.style === 'skyscraper' || b.style === 'hotel' || b.style === 'casino' || b.style === 'office' || b.style === 'bank';
  const facadeTex =
    b.style === 'school'
      ? brickTex
      : isGlassTower
        ? skyTex
        : b.style === 'hospital' || b.style === 'police_station'
          ? stoneTex
          : resTex;

  return (
    <group position={[b.x, 0, b.z]} rotation={[0, rotY, 0]}>
      {/* Ground Floor Retail / Lobby Podium */}
      <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[b.width + 0.35, 3.6, b.depth + 0.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.3} />
      </mesh>
      {/* Illuminated Storefront Lobby Glass */}
      <mesh position={[0, 1.65, b.depth * 0.5 + 0.2]}>
        <boxGeometry args={[b.width * 0.78, 2.5, 0.08]} />
        <meshStandardMaterial
          color="#bae6fd"
          emissive="#fef3c7"
          emissiveIntensity={isNight ? 1.1 : 0.22}
          metalness={0.6}
          roughness={0.12}
        />
      </mesh>
      {/* Entrance Canopy */}
      <mesh position={[0, 3.35, b.depth * 0.5 + 0.9]} castShadow>
        <boxGeometry args={[b.width * 0.52, 0.26, 1.6]} />
        <meshStandardMaterial color={b.accentColor} roughness={0.35} metalness={0.45} />
      </mesh>

      {/* Main Structure */}
      <mesh position={[0, b.height * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[b.width, b.height, b.depth]} />
        <meshStandardMaterial
          color={b.color}
          map={facadeTex}
          roughness={isGlassTower ? 0.24 : 0.72}
          metalness={isGlassTower ? 0.58 : 0.12}
          emissive={isNight && isGlassTower ? '#1e293b' : '#000000'}
          emissiveIntensity={isNight ? 0.85 : 0}
        />
      </mesh>

      {/* Rooftop Trim / Neon Crown */}
      <mesh position={[0, b.height + 0.3, 0]}>
        <boxGeometry args={[b.width + 0.45, 0.55, b.depth + 0.45]} />
        <meshStandardMaterial
          color={b.accentColor}
          emissive={b.accentColor}
          emissiveIntensity={isNight ? 1.9 : 0.35}
          roughness={0.32}
        />
      </mesh>

      {/* Multi-tier Skyscraper Penthouse & Antenna Spire */}
      {b.height >= 26 && (
        <group position={[0, b.height + 0.55, 0]}>
          <mesh position={[0, 2.2, 0]} castShadow>
            <boxGeometry args={[b.width * 0.58, 4.4, b.depth * 0.58]} />
            <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.28} />
          </mesh>
          <mesh position={[0, 6.2, 0]}>
            <cylinderGeometry args={[0.12, 0.22, 4.5, 6]} />
            <meshStandardMaterial
              color={b.accentColor}
              emissive={b.accentColor}
              emissiveIntensity={isNight ? 1.8 : 0.25}
            />
          </mesh>
        </group>
      )}

      {/* Vertical Neon Pillars on Casinos & Nightclubs */}
      {(b.style === 'casino' || b.style === 'nightclub') && (
        <>
          {[-b.width * 0.48, b.width * 0.48].map((nx, idx) => (
            <mesh key={idx} position={[nx, b.height * 0.5, b.depth * 0.5 + 0.14]}>
              <boxGeometry args={[0.38, b.height * 0.84, 0.18]} />
              <meshStandardMaterial
                color={b.accentColor}
                emissive={b.accentColor}
                emissiveIntensity={isNight ? 2.4 : 0.55}
              />
            </mesh>
          ))}
        </>
      )}

      {/* Hospital Red Cross & Helipad */}
      {b.style === 'hospital' && (
        <group>
          <mesh position={[0, b.height * 0.72, b.depth * 0.5 + 0.2]}>
            <boxGeometry args={[2.2, 0.6, 0.12]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.4} />
          </mesh>
          <mesh position={[0, b.height * 0.72, b.depth * 0.5 + 0.2]}>
            <boxGeometry args={[0.6, 2.2, 0.12]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.4} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, b.height + 0.6, 0]}>
            <ringGeometry args={[3.2, 3.8, 24]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
        </group>
      )}

      {/* Police Station Rooftop Lightbar */}
      {b.style === 'police_station' && (
        <group position={[0, 4.2, b.depth * 0.5 + 0.25]}>
          <mesh position={[-1.4, 0, 0]}>
            <boxGeometry args={[2.2, 0.4, 0.2]} />
            <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={2.0} />
          </mesh>
          <mesh position={[1.4, 0, 0]}>
            <boxGeometry args={[2.2, 0.4, 0.2]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.0} />
          </mesh>
        </group>
      )}

      {/* Car Dealership Glass Showroom Display Pedestal */}
      {b.style === 'dealership' && (
        <group position={[0, 0.2, b.depth * 0.5 + 2.4]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[2.4, 2.6, 0.3, 20]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* Restaurant Outdoor Patio Umbrellas */}
      {b.style === 'restaurant' && (
        <group position={[0, 0, b.depth * 0.5 + 2.5]}>
          {[-3.2, 3.2].map((px, i) => (
            <group key={i} position={[px, 0, 0]}>
              <mesh position={[0, 0.78, 0]}>
                <cylinderGeometry args={[0.65, 0.65, 0.08, 12]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.4} />
              </mesh>
              <mesh position={[0, 1.35, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 2.6, 6]} />
                <meshStandardMaterial color="#18181b" />
              </mesh>
              <mesh position={[0, 2.55, 0]} castShadow>
                <coneGeometry args={[1.4, 0.55, 10]} />
                <meshStandardMaterial color={b.accentColor} roughness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Garage Open Service Bay */}
      {b.style === 'garage' && (
        <group position={[0, 0, b.depth * 0.5 + 0.1]}>
          {[-4.2, 4.2].map((bx, i) => (
            <mesh key={i} position={[bx, 2.1, 0]}>
              <boxGeometry args={[4.4, 4.0, 0.14]} />
              <meshStandardMaterial color="#09090b" roughness={0.8} />
            </mesh>
          ))}
        </group>
      )}

      {/* Gas Station Fuel Canopy & Illuminated Pumps */}
      {b.style === 'gas_station' && (
        <group position={[0, 0, 9]}>
          <mesh position={[0, 4.8, 0]} castShadow>
            <boxGeometry args={[18, 0.65, 10]} />
            <meshStandardMaterial color="#10b981" roughness={0.38} />
          </mesh>
          {[-6, 6].map((px) => (
            <group key={px} position={[px, 0, 0]}>
              <mesh position={[0, 2.4, 0]} castShadow>
                <cylinderGeometry args={[0.35, 0.35, 4.8, 10]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.9, 1.6]} castShadow>
                <boxGeometry args={[1.1, 1.8, 0.7]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Neon Signage */}
      {neonTex && (
        <mesh position={[0, Math.min(b.height - 2, 12), b.depth * 0.5 + 0.24]}>
          <planeGeometry args={[Math.min(b.width * 0.85, 14), 3.4]} />
          <meshStandardMaterial
            map={neonTex}
            emissiveMap={neonTex}
            emissive="#ffffff"
            emissiveIntensity={isNight ? 1.85 : 0.75}
          />
        </mesh>
      )}
    </group>
  );
};
