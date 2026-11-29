import {
  BuildingData,
  BuildingStyle,
  ColliderBox,
  DistrictName,
  PropInstance,
  SafehouseData,
} from './types';

export const WORLD_HALF = 230;
export const ROAD_WIDTH = 14;
export const AVENUE_COORDS = [-180, -120, -60, 0, 60, 120];
export const CANAL_X = 88;
export const CANAL_WIDTH = 14;
export const BEACH_START_X = 145;
export const OCEAN_START_X = 178;

export const TRAFFIC_INTERSECTIONS: Array<{ x: number; z: number }> = [
  { x: -60, z: -60 },
  { x: 0, z: -60 },
  { x: 60, z: -60 },
  { x: -60, z: 0 },
  { x: 0, z: 0 },
  { x: 60, z: 0 },
  { x: -60, z: 60 },
  { x: 0, z: 60 },
  { x: 60, z: 60 },
];

export const PARK_BLOCK = { x: -90, z: 90 };

export const BENCH_SPOTS: Array<{ x: number; z: number; rotY: number }> = [
  // Central Park benches
  { x: -96, z: 84, rotY: 0 },
  { x: -84, z: 84, rotY: 0 },
  { x: -96, z: 96, rotY: Math.PI },
  { x: -84, z: 96, rotY: Math.PI },
  // Waterfront boardwalk & plaza benches
  { x: 141, z: -30, rotY: -Math.PI / 2 },
  { x: 141, z: 0, rotY: -Math.PI / 2 },
  { x: 141, z: 30, rotY: -Math.PI / 2 },
  { x: 141, z: 60, rotY: -Math.PI / 2 },
  // Downtown Neon Strip plaza benches
  { x: 11, z: 22, rotY: -Math.PI / 2 },
  { x: -11, z: -22, rotY: Math.PI / 2 },
];

export const BUS_STOP_SPOTS: Array<{ x: number; z: number; rotY: number }> = [
  { x: -8.8, z: 28, rotY: Math.PI / 2 },
  { x: 8.8, z: -28, rotY: -Math.PI / 2 },
  { x: -68.8, z: 18, rotY: Math.PI / 2 },
  { x: 51.2, z: -22, rotY: Math.PI / 2 },
  { x: -24, z: 68.8, rotY: Math.PI },
  { x: 112, z: 51.2, rotY: Math.PI },
];

export const SAFEHOUSES: SafehouseData[] = [
  {
    id: 'safehouse_west',
    name: 'Westside Safehouse',
    x: -102,
    z: 34,
    district: 'Westside Residential',
  },
  {
    id: 'safehouse_canyon',
    name: 'Canyon Outpost',
    x: -158,
    z: -156,
    district: 'Desert Outskirts',
  },
  {
    id: 'safehouse_penthouse',
    name: 'Mirage Penthouse',
    x: 24,
    z: -24,
    district: 'Neon Strip',
  },
];

// Deterministic PRNG so city layout is identical every run
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDistrictAt(x: number, z: number): DistrictName {
  if (x > 82) return 'Waterfront Beach';
  if (z < -138 || x < -138) return 'Desert Outskirts';
  if (x < -52) return 'Westside Residential';
  return 'Neon Strip';
}

export function isOnRoad(x: number, z: number): boolean {
  const half = ROAD_WIDTH * 0.5;
  for (const r of AVENUE_COORDS) {
    if (Math.abs(x - r) <= half || Math.abs(z - r) <= half) {
      if (x > BEACH_START_X + 4) return false;
      return true;
    }
  }
  return false;
}

export function isInWater(x: number, z: number): boolean {
  if (x >= OCEAN_START_X) return true;
  if (Math.abs(x - CANAL_X) < CANAL_WIDTH * 0.5) {
    const onBridge =
      Math.abs(z - -60) < ROAD_WIDTH * 0.5 + 1 ||
      Math.abs(z - 0) < ROAD_WIDTH * 0.5 + 1 ||
      Math.abs(z - 60) < ROAD_WIDTH * 0.5 + 1;
    if (!onBridge) return true;
  }
  return false;
}

export interface GeneratedWorld {
  buildings: BuildingData[];
  colliders: ColliderBox[];
  props: PropInstance[];
}

function generateWorld(): GeneratedWorld {
  const rand = mulberry32(20261128);
  const buildings: BuildingData[] = [];
  const colliders: ColliderBox[] = [];
  const props: PropInstance[] = [];

  const addBuilding = (b: BuildingData) => {
    buildings.push(b);
    colliders.push({
      id: b.id,
      minX: b.x - b.width * 0.5,
      maxX: b.x + b.width * 0.5,
      minZ: b.z - b.depth * 0.5,
      maxZ: b.z + b.depth * 0.5,
      height: b.height,
      kind: b.style === 'gas_station' ? 'pillar' : 'building',
    });
  };

  // --- MAJOR LANDMARKS & CIVIC BUILDINGS ---
  // 1. Golden Mirage Casino (Neon Strip center)
  addBuilding({
    id: 'landmark_mirage',
    x: 28,
    z: -32,
    width: 24,
    depth: 20,
    height: 46,
    color: '#1e1b4b',
    accentColor: '#f59e0b',
    style: 'casino',
    neonText: 'MIRAGE ROYALE',
    neonColor: '#f59e0b',
  });

  // 2. Palms Stardust Tower
  addBuilding({
    id: 'landmark_stardust',
    x: -30,
    z: -30,
    width: 22,
    depth: 22,
    height: 54,
    color: '#172554',
    accentColor: '#06b6d4',
    style: 'skyscraper',
    neonText: 'STARDUST',
    neonColor: '#06b6d4',
  });

  // 3. Crimson Velvet Nightclub
  addBuilding({
    id: 'landmark_velvet',
    x: -30,
    z: 30,
    width: 20,
    depth: 18,
    height: 28,
    color: '#3b0764',
    accentColor: '#ec4899',
    style: 'nightclub',
    neonText: 'VELVET CLUB',
    neonColor: '#ec4899',
  });

  // 4. Apex Luxury Mall & Grand Plaza Hotel (Block 30, -90)
  addBuilding({
    id: 'landmark_mall',
    x: 28,
    z: -90,
    width: 28,
    depth: 20,
    height: 16,
    color: '#334155',
    accentColor: '#38bdf8',
    style: 'mall',
    neonText: 'APEX MALL',
    neonColor: '#38bdf8',
  });

  // 5. Apex Bank & Financial Tower (Block -30, -90)
  addBuilding({
    id: 'landmark_bank',
    x: -30,
    z: -90,
    width: 22,
    depth: 20,
    height: 36,
    color: '#0f172a',
    accentColor: '#fbbf24',
    style: 'bank',
    neonText: 'APEX BANK',
    neonColor: '#fbbf24',
  });

  // 6. Luxury Car Dealership (Block 30, 90)
  addBuilding({
    id: 'landmark_dealership',
    x: 28,
    z: 90,
    width: 24,
    depth: 18,
    height: 10,
    color: '#e2e8f0',
    accentColor: '#ef4444',
    style: 'dealership',
    neonText: 'AURELIA MOTORS',
    neonColor: '#ef4444',
  });

  // 7. VCSD Police Precinct & Central Hospital (Block -30, 90)
  addBuilding({
    id: 'landmark_police',
    x: -40,
    z: 92,
    width: 16,
    depth: 16,
    height: 13,
    color: '#cbd5e1',
    accentColor: '#3b82f6',
    style: 'police_station',
    neonText: 'VCSD HQ',
    neonColor: '#3b82f6',
  });
  addBuilding({
    id: 'landmark_hospital',
    x: -18,
    z: 92,
    width: 18,
    depth: 18,
    height: 22,
    color: '#f8fafc',
    accentColor: '#ef4444',
    style: 'hospital',
    neonText: 'CENTRAL HOSPITAL',
    neonColor: '#ef4444',
  });

  // 8. Dominion Auto Garage (Westside)
  addBuilding({
    id: 'landmark_garage',
    x: -90,
    z: -28,
    width: 18,
    depth: 14,
    height: 8,
    color: '#27272a',
    accentColor: '#f97316',
    style: 'garage',
    neonText: 'DOMINION AUTO',
    neonColor: '#f97316',
  });

  // 9. Westside Supermarket & School (Block -90, -90)
  addBuilding({
    id: 'landmark_market',
    x: -102,
    z: -98,
    width: 16,
    depth: 14,
    height: 8,
    color: '#e2e8f0',
    accentColor: '#10b981',
    style: 'supermarket',
    neonText: 'FRESH MARKET',
    neonColor: '#10b981',
  });
  addBuilding({
    id: 'landmark_school',
    x: -78,
    z: -84,
    width: 18,
    depth: 14,
    height: 10,
    color: '#b45309',
    accentColor: '#f59e0b',
    style: 'school',
    neonText: 'WESTSIDE ACADEMY',
    neonColor: '#f59e0b',
  });

  // 10. Westside Safehouse Luxury Villa
  addBuilding({
    id: 'landmark_safehouse_west',
    x: -94,
    z: 24,
    width: 14,
    depth: 12,
    height: 8.5,
    color: '#e2e8f0',
    accentColor: '#22c55e',
    roofColor: '#1e293b',
    style: 'villa',
    neonText: 'SAFEHOUSE',
    neonColor: '#22c55e',
    hasYard: true,
    hasGarage: true,
    hasPool: true,
  });

  // 11. Apex Fuel Gas Station (Desert Highway edge)
  addBuilding({
    id: 'landmark_gas',
    x: 30,
    z: -152,
    width: 16,
    depth: 12,
    height: 6,
    color: '#1e293b',
    accentColor: '#10b981',
    style: 'gas_station',
    neonText: 'APEX FUEL',
    neonColor: '#10b981',
  });

  // 12. Canyon Outpost Safehouse
  addBuilding({
    id: 'landmark_safehouse_canyon',
    x: -150,
    z: -146,
    width: 12,
    depth: 10,
    height: 7,
    color: '#78350f',
    accentColor: '#22c55e',
    style: 'shop',
    neonText: 'OUTPOST',
    neonColor: '#22c55e',
  });

  // --- PROCEDURAL CITY BLOCKS ---
  const blockCenters = [-150, -90, -30, 30, 114];
  const neonPalette = ['#06b6d4', '#f59e0b', '#ec4899', '#38bdf8', '#a855f7'];
  const urbanColors = ['#1e293b', '#0f172a', '#27272a', '#1e1b4b', '#312e81'];
  const housePalettes = [
    { wall: '#f1f5f9', roof: '#1e293b', trim: '#e2e8f0' },
    { wall: '#e7e5e4', roof: '#44403c', trim: '#fafaf9' },
    { wall: '#d6d3d1', roof: '#27272a', trim: '#f5f5f4' },
    { wall: '#cbd5e1', roof: '#334155', trim: '#f8fafc' },
    { wall: '#f5ebe0', roof: '#7c2d12', trim: '#ffffff' },
    { wall: '#e2e8f0', roof: '#0f172a', trim: '#cbd5e1' },
  ];

  const occupiedBlocks = new Set([
    '30,-30',
    '-30,-30',
    '-30,30',
    '30,-90',
    '-30,-90',
    '30,90',
    '-30,90',
    '-90,-30',
    '-90,-90',
    '-90,30',
    '-90,90', // Central Park!
    '30,-150',
    '-150,-150',
    '30,30', // Open Downtown Parking Lot
    '114,30', // Waterfront Plaza (Mission 3)
  ]);

  let bIdx = 0;
  for (const bx of blockCenters) {
    for (const bz of blockCenters) {
      if (occupiedBlocks.has(`${bx},${bz}`)) continue;
      if (bz <= -150 || bx <= -150) continue;

      const isCenter = Math.abs(bx) <= 40 && Math.abs(bz) <= 40;
      const isCommercialBelt = Math.abs(bx) <= 40 && Math.abs(bz) > 40;
      const isWaterfront = bx > 95;

      const subOffsets = [
        [-12, -12],
        [12, -12],
        [-12, 12],
        [12, 12],
      ];

      for (const [ox, oz] of subOffsets) {
        if (rand() < 0.18) continue;
        const cx = bx + ox;
        const cz = bz + oz;
        if (Math.abs(cx - CANAL_X) < 15) continue;

        bIdx++;

        if (isCenter || isCommercialBelt) {
          const w = 13 + rand() * 5;
          const d = 13 + rand() * 5;
          const commercialStyles: BuildingStyle[] = isCenter
            ? ['skyscraper', 'hotel', 'office', 'casino', 'restaurant']
            : ['office', 'restaurant', 'supermarket', 'hotel', 'apartment'];
          const style = commercialStyles[Math.floor(rand() * commercialStyles.length)];
          const h =
            style === 'restaurant' || style === 'supermarket'
              ? 8 + rand() * 5
              : isCenter
                ? 24 + rand() * 34
                : 15 + rand() * 20;
          addBuilding({
            id: `b_${bIdx}`,
            x: cx,
            z: cz,
            width: w,
            depth: d,
            height: h,
            color: urbanColors[Math.floor(rand() * urbanColors.length)],
            accentColor: neonPalette[Math.floor(rand() * neonPalette.length)],
            style,
          });
        } else if (isWaterfront) {
          // Coastal Luxury Villas, Waterfront Houses & Boardwalk Cafes
          const isCafe = cz < -40 && rand() > 0.5;
          const style: BuildingStyle = isCafe
            ? 'restaurant'
            : rand() > 0.3
              ? 'waterfront_house'
              : 'villa';
          const pal = housePalettes[Math.floor(rand() * housePalettes.length)];
          const w = 10.5 + rand() * 3.5;
          const d = 10 + rand() * 3;
          const h = isCafe ? 6.5 : 7.5 + rand() * 3.5;
          addBuilding({
            id: `b_${bIdx}`,
            x: cx,
            z: cz,
            width: w,
            depth: d,
            height: h,
            color: pal.wall,
            roofColor: pal.roof,
            trimColor: pal.trim,
            accentColor: '#0ea5e9',
            style,
            facingRotY: Math.PI / 2,
            hasYard: !isCafe,
            hasGarage: !isCafe && rand() > 0.4,
            hasPool: !isCafe && rand() > 0.45,
          });
        } else {
          // Westside Residential Neighborhood: Mansions, Villas, Contemporary, Suburban, Townhouses, Apartments
          const houseTypes: BuildingStyle[] = [
            'villa',
            'mansion',
            'contemporary_house',
            'suburban_house',
            'townhouse',
            'apartment',
          ];
          const style = houseTypes[Math.floor(rand() * houseTypes.length)];
          const pal = housePalettes[Math.floor(rand() * housePalettes.length)];
          const isApt = style === 'apartment';
          const isMansion = style === 'mansion';
          const w = isMansion ? 13.5 : isApt ? 14 : 9.5 + rand() * 3;
          const d = isMansion ? 12 : isApt ? 12 : 9 + rand() * 2.5;
          const h = isApt ? 14 + rand() * 6 : isMansion ? 9.5 : 6.8 + rand() * 2.6;
          addBuilding({
            id: `b_${bIdx}`,
            x: cx,
            z: cz,
            width: w,
            depth: d,
            height: h,
            color: pal.wall,
            roofColor: pal.roof,
            trimColor: pal.trim,
            accentColor: '#38bdf8',
            style,
            facingRotY: oz > 0 ? 0 : Math.PI,
            hasYard: !isApt,
            hasGarage: !isApt && style !== 'townhouse',
            hasPool: isMansion || (style === 'villa' && rand() > 0.5),
          });
        }
      }
    }
  }

  // --- STREETLIGHTS ---
  for (const r of [-120, -60, 0, 60]) {
    for (let pos = -165; pos <= 135; pos += 30) {
      if (isOnRoad(r + 8.5, pos) || isInWater(r + 8.5, pos)) continue;
      props.push({
        x: r + 8.5,
        y: 0,
        z: pos,
        scale: 1,
        rotY: Math.PI / 2,
        kind: 'streetlight',
      });
    }
  }

  // --- INTERSECTION TRAFFIC LIGHTS ---
  for (const inter of TRAFFIC_INTERSECTIONS) {
    props.push({
      x: inter.x + 8.2,
      y: 0,
      z: inter.z + 8.2,
      scale: 1,
      rotY: 0,
      kind: 'traffic_light',
    });
    props.push({
      x: inter.x - 8.2,
      y: 0,
      z: inter.z - 8.2,
      scale: 1,
      rotY: Math.PI,
      kind: 'traffic_light',
    });
  }

  // --- BENCHES & BUS STOPS ---
  for (const b of BENCH_SPOTS) {
    props.push({ x: b.x, y: 0, z: b.z, scale: 1, rotY: b.rotY, kind: 'bench' });
  }
  for (const bs of BUS_STOP_SPOTS) {
    props.push({ x: bs.x, y: 0, z: bs.z, scale: 1, rotY: bs.rotY, kind: 'bus_stop' });
  }

  // --- PALM TREES (Neon Strip & Beachfront) & DECIDUOUS TREES (Westside & Central Park) ---
  for (let i = 0; i < 88; i++) {
    const px = -132 + rand() * 295;
    const pz = -132 + rand() * 265;
    if (isOnRoad(px, pz) || isInWater(px, pz)) continue;
    let blocked = false;
    for (const c of colliders) {
      if (px > c.minX - 2.2 && px < c.maxX + 2.2 && pz > c.minZ - 2.2 && pz < c.maxZ + 2.2) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    const isWestside = px < -52;
    props.push({
      x: px,
      y: 0,
      z: pz,
      scale: 0.85 + rand() * 0.45,
      rotY: rand() * Math.PI * 2,
      kind: isWestside ? 'deciduous' : 'palm',
    });
  }

  // Extra leafy trees around Central Park
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const rad = 14 + (i % 3) * 4;
    props.push({
      x: PARK_BLOCK.x + Math.cos(angle) * rad,
      y: 0,
      z: PARK_BLOCK.z + Math.sin(angle) * rad,
      scale: 0.95 + rand() * 0.35,
      rotY: rand() * Math.PI * 2,
      kind: 'deciduous',
    });
  }

  // --- DESERT CANYON ROCKS & CACTI ---
  for (let i = 0; i < 42; i++) {
    const isNorth = i % 2 === 0;
    const px = isNorth ? -205 + rand() * 320 : -215 + rand() * 65;
    const pz = isNorth ? -215 + rand() * 65 : -205 + rand() * 320;
    if (isOnRoad(px, pz)) continue;
    if (Math.hypot(px - -158, pz - -156) < 22) continue;
    if (Math.hypot(px - 30, pz - -152) < 22) continue;

    const isRock = rand() > 0.45;
    const sc = isRock ? 2.2 + rand() * 3.5 : 0.9 + rand() * 0.45;
    props.push({
      x: px,
      y: 0,
      z: pz,
      scale: sc,
      rotY: rand() * Math.PI * 2,
      kind: isRock ? 'rock' : 'cactus',
    });
    if (isRock) {
      colliders.push({
        id: `rock_${i}`,
        minX: px - sc * 0.9,
        maxX: px + sc * 0.9,
        minZ: pz - sc * 0.9,
        maxZ: pz + sc * 0.9,
        height: sc * 1.3,
        kind: 'rock',
      });
    }
  }

  return { buildings, colliders, props };
}

export const WORLD_DATA: GeneratedWorld = generateWorld();

export function resolveCircleColliders(
  x: number,
  z: number,
  radius: number,
): { x: number; z: number; hit: boolean } {
  let nx = Math.max(-WORLD_HALF, Math.min(OCEAN_START_X - radius - 1, x));
  let nz = Math.max(-WORLD_HALF, Math.min(WORLD_HALF, z));
  let hit = nx !== x || nz !== z;

  if (Math.abs(nx - CANAL_X) < CANAL_WIDTH * 0.5 + radius) {
    const onBridge =
      Math.abs(nz - -60) < ROAD_WIDTH * 0.5 - 0.5 ||
      Math.abs(nz - 0) < ROAD_WIDTH * 0.5 - 0.5 ||
      Math.abs(nz - 60) < ROAD_WIDTH * 0.5 - 0.5;
    if (!onBridge) {
      if (nx < CANAL_X) {
        nx = CANAL_X - CANAL_WIDTH * 0.5 - radius;
      } else {
        nx = CANAL_X + CANAL_WIDTH * 0.5 + radius;
      }
      hit = true;
    }
  }

  for (const box of WORLD_DATA.colliders) {
    const closestX = Math.max(box.minX, Math.min(nx, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(nz, box.maxZ));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      hit = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const overlap = radius - dist;
        nx += (dx / dist) * overlap;
        nz += (dz / dist) * overlap;
      } else {
        const leftPen = Math.abs(nx - box.minX);
        const rightPen = Math.abs(box.maxX - nx);
        const topPen = Math.abs(nz - box.minZ);
        const botPen = Math.abs(box.maxZ - nz);
        const minPen = Math.min(leftPen, rightPen, topPen, botPen);
        if (minPen === leftPen) nx = box.minX - radius;
        else if (minPen === rightPen) nx = box.maxX + radius;
        else if (minPen === topPen) nz = box.minZ - radius;
        else nz = box.maxZ + radius;
      }
    }
  }

  return { x: nx, z: nz, hit };
}

export function raycastWorldColliders(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  maxDist: number,
): number {
  let closest = maxDist;
  for (const box of WORLD_DATA.colliders) {
    const invX = dx !== 0 ? 1 / dx : 1e9;
    const invZ = dz !== 0 ? 1 / dz : 1e9;
    const t1 = (box.minX - ox) * invX;
    const t2 = (box.maxX - ox) * invX;
    const t3 = (box.minZ - oz) * invZ;
    const t4 = (box.maxZ - oz) * invZ;
    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));
    if (tmax >= 0 && tmin <= tmax && tmin >= 0 && tmin < closest) {
      closest = tmin;
    }
  }
  return closest;
}
