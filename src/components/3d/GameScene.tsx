import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CityWorld } from './CityWorld';
import { NpcModel, PlayerModel } from './HumanModels';
import { VehicleModel } from './VehicleModels';
import {
  ParticleFX,
  ParticlePoolRenderer,
  ProceduralSkyDome,
  RainWeatherSystem,
  createParticlePool,
  spawnParticle,
} from './WeatherAndFX';
import {
  GameActions,
  InputState,
  SceneCallbacks,
} from '../../game/engineBridge';
import { gameAudio } from '../../game/audio';
import { MISSIONS } from '../../game/missions';
import {
  BENCH_SPOTS,
  BUS_STOP_SPOTS,
  PARK_BLOCK,
  SAFEHOUSES,
  TRAFFIC_INTERSECTIONS,
  getDistrictAt,
  isInWater,
  raycastWorldColliders,
  resolveCircleColliders,
} from '../../game/worldData';
import {
  VEHICLE_SPECS,
  WEAPON_SPECS,
  saveProgress,
} from '../../game/storage';
import {
  CameraMode,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
  HumanAppearance,
  HumanBodyType,
  HumanHairStyle,
  HumanOutfitStyle,
  MinimapBlip,
  NpcState,
  PickupItem,
  PlayerProgress,
  VehicleState,
  VehicleType,
  WeaponId,
} from '../../game/types';

interface GameSceneProps {
  paused: boolean;
  isSoftwareGl: boolean;
  inputRef: React.MutableRefObject<InputState>;
  actionsRef: React.MutableRefObject<GameActions | null>;
  initialProgress: PlayerProgress;
  initialSettings: GameSettings;
  callbacks: SceneCallbacks;
}

interface BulletTracer {
  id: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  life: number;
  color: string;
}

const _camDesired = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _sunColor = new THREE.Color();
const _fogColor = new THREE.Color();

// Diverse ethnic skin tones (Black African, African-American, Mixed-Race, White European)
const SKIN_TONES = ['#3b2013', '#522f1d', '#6e4028', '#9c6644', '#c58c68', '#e5b293', '#f2cbb4'];
const HAIR_COLORS = ['#0f0f0f', '#1c1917', '#3b2517', '#6b4226', '#a16207', '#7f1d1d'];
const EYE_COLORS = ['#1c1917', '#3b2013', '#1e40af', '#15803d', '#57534e'];
const TOP_COLORS = [
  '#f8fafc', '#18181b', '#be123c', '#0284c7', '#059669',
  '#d97706', '#7c3aed', '#334155', '#e11d48', '#0f172a',
];
const BOTTOM_COLORS = ['#0f172a', '#1e293b', '#1d4ed8', '#334155', '#27272a', '#44403c'];
const SHOE_COLORS = ['#f8fafc', '#18181b', '#334155', '#be123c', '#b45309'];

function createDiverseNpcAppearance(seed: number, role: 'civilian' | 'gang' | 'police'): HumanAppearance {
  const isFemale = role === 'civilian' ? seed % 2 === 0 : seed % 4 === 0;
  const skin = SKIN_TONES[seed % SKIN_TONES.length];
  const hairCol = HAIR_COLORS[(seed * 3) % HAIR_COLORS.length];
  const eyeCol = EYE_COLORS[(seed * 5) % EYE_COLORS.length];

  if (role === 'police') {
    const maleBodies: HumanBodyType[] = ['athletic', 'average', 'muscular'];
    const femaleBodies: HumanBodyType[] = ['athletic', 'average', 'slim'];
    return {
      gender: isFemale ? 'female' : 'male',
      bodyType: isFemale ? femaleBodies[seed % femaleBodies.length] : maleBodies[seed % maleBodies.length],
      skinTone: skin,
      hairStyle: isFemale ? 'high_ponytail' : 'short_fade',
      hairColor: hairCol,
      eyeColor: eyeCol,
      outfitStyle: 'business_suit',
      topColor: '#1e3a8a',
      bottomColor: '#0f172a',
      shoeColor: '#09090b',
      shoeStyle: 'dress',
      heightScale: isFemale ? 0.96 : 1.02,
      accessory: seed % 3 === 0 ? 'sunglasses' : 'none',
    };
  }

  if (role === 'gang') {
    const maleBodies: HumanBodyType[] = ['muscular', 'athletic', 'average', 'slim'];
    return {
      gender: isFemale ? 'female' : 'male',
      bodyType: isFemale ? 'athletic' : maleBodies[seed % maleBodies.length],
      skinTone: skin,
      hairStyle: isFemale ? 'braids' : seed % 2 === 0 ? 'locs' : 'short_fade',
      hairColor: '#111111',
      eyeColor: eyeCol,
      outfitStyle: 'streetwear',
      topColor: '#991b1b',
      bottomColor: '#18181b',
      shoeColor: '#f8fafc',
      shoeStyle: 'sneakers',
      heightScale: isFemale ? 0.97 : 1.02,
      accessory: seed % 2 === 0 ? 'sunglasses' : 'watch_chain',
    };
  }

  if (isFemale) {
    const fBodies: HumanBodyType[] = ['slim', 'athletic', 'curvy', 'plus_size', 'average'];
    const fHairs: HumanHairStyle[] = ['long_waves', 'sleek_bob', 'high_ponytail', 'braids', 'curly_afro', 'locs'];
    const fOutfits: HumanOutfitStyle[] = [
      'summer_dress', 'skirt_blouse', 'casual_jeans', 'luxury_jacket', 'athleisure', 'business_suit',
    ];
    const outfit = fOutfits[(seed * 2) % fOutfits.length];
    const topColor = TOP_COLORS[(seed * 7) % TOP_COLORS.length];
    const useHeels = (outfit === 'summer_dress' || outfit === 'skirt_blouse' || outfit === 'luxury_jacket') && seed % 3 !== 0;
    return {
      gender: 'female',
      bodyType: fBodies[seed % fBodies.length],
      skinTone: skin,
      hairStyle: fHairs[(seed * 3) % fHairs.length],
      hairColor: hairCol,
      eyeColor: eyeCol,
      outfitStyle: outfit,
      topColor,
      bottomColor: outfit === 'summer_dress' ? topColor : BOTTOM_COLORS[(seed * 5) % BOTTOM_COLORS.length],
      shoeColor: SHOE_COLORS[(seed * 2) % SHOE_COLORS.length],
      shoeStyle: useHeels ? 'heels' : 'sneakers',
      heightScale: 0.93 + ((seed % 7) * 0.012),
      accessory: seed % 5 === 0 ? 'sunglasses' : seed % 7 === 0 ? 'watch_chain' : 'none',
    };
  }

  const mBodies: HumanBodyType[] = ['slim', 'athletic', 'muscular', 'average'];
  const mHairs: HumanHairStyle[] = ['short_fade', 'buzz', 'curly_afro', 'locs', 'side_part'];
  const mOutfits: HumanOutfitStyle[] = ['streetwear', 'casual_jeans', 'business_suit', 'luxury_jacket', 'athleisure'];
  const outfit = mOutfits[(seed * 3) % mOutfits.length];
  const topColor = TOP_COLORS[(seed * 5) % TOP_COLORS.length];
  return {
    gender: 'male',
    bodyType: mBodies[seed % mBodies.length],
    skinTone: skin,
    hairStyle: mHairs[(seed * 2) % mHairs.length],
    hairColor: hairCol,
    eyeColor: eyeCol,
    outfitStyle: outfit,
    topColor,
    bottomColor: outfit === 'business_suit' ? topColor : BOTTOM_COLORS[(seed * 3) % BOTTOM_COLORS.length],
    shoeColor: outfit === 'business_suit' ? '#18181b' : SHOE_COLORS[seed % SHOE_COLORS.length],
    shoeStyle: outfit === 'business_suit' ? 'dress' : 'sneakers',
    heightScale: 0.98 + ((seed % 6) * 0.013),
    accessory: seed % 4 === 0 ? 'sunglasses' : seed % 6 === 0 ? 'cap' : seed % 5 === 0 ? 'watch_chain' : 'none',
  };
}

function makeVehicle(
  id: string,
  type: VehicleType,
  x: number,
  z: number,
  rotY: number,
  color: string,
  opts?: Partial<VehicleState>,
): VehicleState {
  const spec = VEHICLE_SPECS[type];
  const maxHealth =
    spec.vehicleClass === 'truck'
      ? 260
      : spec.vehicleClass === 'bicycle'
        ? 55
        : spec.vehicleClass === 'motorcycle'
          ? 90
          : type === 'suv' || type === 'pickup'
            ? 175
            : 130;

  return {
    id,
    type,
    x,
    y: 0,
    z,
    rotY,
    speed: 0,
    steerAngle: 0,
    driftAngle: 0,
    drifting: false,
    bodyRoll: 0,
    bodyPitch: 0,
    suspensionBounce: 0,
    color,
    health: maxHealth,
    maxHealth,
    wrecked: false,
    isTraffic: false,
    isPolice: false,
    trafficDirX: 0,
    trafficDirZ: 0,
    braking: false,
    headlightsOn: true,
    sirenPhase: 0,
    occupiedByPlayer: false,
    ...opts,
  };
}

function createInitialVehicles(colors: Partial<Record<VehicleType, string>>): VehicleState[] {
  const list: VehicleState[] = [
    // White Wedding Limousine parked right on the street next to player spawn (0, 16)
    makeVehicle('veh_starter_limo', 'limo', 4.5, 10, Math.PI, colors.limo || VEHICLE_SPECS.limo.defaultColor),
    makeVehicle('veh_parked_sports', 'sports', -4.8, 26, 0, colors.sports || VEHICLE_SPECS.sports.defaultColor),
    makeVehicle('veh_parked_sedan', 'sedan', -4.8, -12, 0, colors.sedan || '#1e3a8a'),
    makeVehicle('veh_parked_supercar', 'supercar', 28, 76, 0, colors.supercar || '#f59e0b'), // Dealership display car
    makeVehicle('veh_parked_ev', 'electric', 16, 20, Math.PI / 2, colors.electric || '#e2e8f0'),
    makeVehicle('veh_parked_moto', 'motorcycle', 24, 22, -Math.PI / 2, colors.motorcycle || '#06b6d4'),
    makeVehicle('veh_parked_bike_spawn', 'bicycle_city', -7.2, 16, 0, colors.bicycle_city || '#38bdf8'),
    makeVehicle('veh_parked_bike_park', 'bicycle_road', -76, 86, Math.PI / 2, colors.bicycle_road || '#ef4444'),
    makeVehicle('veh_parked_suv', 'suv', -108, 30, Math.PI / 2, colors.suv || '#18181b'),
    makeVehicle('veh_parked_pickup', 'pickup', 22, -148, 0, colors.pickup || '#b45309'),
    makeVehicle('veh_parked_boxtruck', 'truck_box', 35, 36, Math.PI, colors.truck_box || '#f1f5f9'),
    makeVehicle('veh_parked_semi', 'truck_semi', -22, -110, Math.PI / 2, colors.truck_semi || '#1e40af'),
  ];

  // Diverse moving traffic: modern cars, taxis, vans, SUVs, motorcycles, bicycles, and large trucks
  const trafficConfigs: Array<{
    type: VehicleType;
    x: number;
    z: number;
    dx: number;
    dz: number;
    rotY: number;
    color: string;
    speed: number;
  }> = [
    { type: 'sedan', x: -60 + 3.4, z: -85, dx: 0, dz: 1, rotY: 0, color: '#1e3a8a', speed: 11 },
    { type: 'taxi', x: 0 - 3.4, z: 78, dx: 0, dz: -1, rotY: Math.PI, color: '#eab308', speed: 10.5 },
    { type: 'suv', x: 60 + 3.4, z: -45, dx: 0, dz: 1, rotY: 0, color: '#18181b', speed: 10 },
    { type: 'electric', x: -120 - 3.4, z: 42, dx: 0, dz: -1, rotY: Math.PI, color: '#e2e8f0', speed: 11.5 },
    { type: 'truck_semi', x: -85, z: 0 + 3.6, dx: 1, dz: 0, rotY: Math.PI / 2, color: '#1e40af', speed: 8.5 },
    { type: 'truck_box', x: 75, z: -60 - 3.6, dx: -1, dz: 0, rotY: -Math.PI / 2, color: '#f1f5f9', speed: 8.8 },
    { type: 'family', x: -30, z: 60 + 3.4, dx: 1, dz: 0, rotY: Math.PI / 2, color: '#475569', speed: 10.2 },
    { type: 'truck_tanker', x: 45, z: -120 - 3.6, dx: -1, dz: 0, rotY: -Math.PI / 2, color: '#dc2626', speed: 8.4 },
    { type: 'motorcycle', x: 0 + 3.4, z: -98, dx: 0, dz: 1, rotY: 0, color: '#06b6d4', speed: 13 },
    { type: 'scooter', x: 60 - 3.8, z: 32, dx: 0, dz: -1, rotY: Math.PI, color: '#10b981', speed: 9.2 },
    { type: 'van', x: -115, z: -60 + 3.4, dx: 1, dz: 0, rotY: Math.PI / 2, color: '#f8fafc', speed: 9.5 },
    { type: 'supercar', x: 18, z: 0 - 3.4, dx: -1, dz: 0, rotY: -Math.PI / 2, color: '#dc2626', speed: 13.5 },
    { type: 'truck_dump', x: -140, z: -120 + 3.6, dx: 1, dz: 0, rotY: Math.PI / 2, color: '#eab308', speed: 8.2 },
    // Curb-lane bicycles riding through downtown & residential neighborhoods
    { type: 'bicycle_road', x: -60 + 5.8, z: 24, dx: 0, dz: 1, rotY: 0, color: '#ef4444', speed: 6.2 },
    { type: 'bicycle_city', x: 0 - 5.8, z: -28, dx: 0, dz: -1, rotY: Math.PI, color: '#38bdf8', speed: 5.8 },
    { type: 'bicycle_mtb', x: -88, z: 60 + 5.8, dx: 1, dz: 0, rotY: Math.PI / 2, color: '#f97316', speed: 5.5 },
  ];

  trafficConfigs.forEach((cfg, idx) => {
    const vClass = VEHICLE_SPECS[cfg.type].vehicleClass;
    const riderApp =
      vClass === 'bicycle' || vClass === 'motorcycle'
        ? createDiverseNpcAppearance(idx + 50, 'civilian')
        : undefined;
    list.push(
      makeVehicle(`traffic_${idx}`, cfg.type, cfg.x, cfg.z, cfg.rotY, cfg.color, {
        speed: cfg.speed,
        isTraffic: true,
        trafficDirX: cfg.dx,
        trafficDirZ: cfg.dz,
        riderAppearance: riderApp,
      }),
    );
  });

  return list;
}

function createInitialCivilians(): NpcState[] {
  const npcs: NpcState[] = [];
  let idx = 0;

  const pushCiv = (
    x: number,
    z: number,
    rotY: number,
    activity: 'walk' | 'jog' | 'sit' | 'phone' | 'talk' | 'wait_bus',
    speed = 2.1,
  ) => {
    const app = createDiverseNpcAppearance(idx + 1, 'civilian');
    npcs.push({
      id: `civ_${idx}`,
      kind: 'civilian',
      x,
      y: 0,
      z,
      rotY,
      health: 55,
      maxHealth: 55,
      state: activity,
      baseActivity: activity,
      targetX: x + (idx % 2 === 0 ? 1 : -1) * 20,
      targetZ: z + (idx % 3 === 0 ? 1 : -1) * 20,
      speed,
      shootCooldown: 0,
      hitFlash: 0,
      walkPhase: idx * 0.65,
      idleTimer: 2 + (idx % 5),
      shirtColor: app.topColor,
      appearance: app,
    });
    idx++;
  };

  // 1. People sitting on park & boardwalk benches
  BENCH_SPOTS.slice(0, 6).forEach((b, i) => {
    const offset = i % 2 === 0 ? -0.35 : 0.35;
    pushCiv(b.x + Math.cos(b.rotY) * offset, b.z - Math.sin(b.rotY) * offset, b.rotY, 'sit', 0);
  });

  // 2. Commuters waiting at bus stops (standing / using phone)
  BUS_STOP_SPOTS.forEach((bs, i) => {
    pushCiv(
      bs.x + (i % 2 === 0 ? 0.5 : -0.5),
      bs.z,
      bs.rotY,
      i % 2 === 0 ? 'wait_bus' : 'phone',
      0,
    );
  });

  // 3. Talking pairs on sidewalks & near restaurants/malls
  const talkPairs: Array<[number, number, number]> = [
    [-12, 10, 0.4],
    [13, -12, -0.8],
    [22, -74, 0.2],
    [-74, 28, 1.1],
    [140, -18, 0.5],
  ];
  talkPairs.forEach(([px, pz, ang]) => {
    pushCiv(px - Math.sin(ang) * 0.55, pz - Math.cos(ang) * 0.55, ang, 'talk', 0);
    pushCiv(px + Math.sin(ang) * 0.55, pz + Math.cos(ang) * 0.55, ang + Math.PI, 'talk', 0);
  });

  // 4. Joggers in Central Park & Beach Boardwalk
  const joggerSpots: Array<[number, number]> = [
    [PARK_BLOCK.x - 10, PARK_BLOCK.z],
    [PARK_BLOCK.x + 10, PARK_BLOCK.z - 8],
    [142, 18],
    [143, -44],
  ];
  joggerSpots.forEach(([jx, jz], i) => {
    pushCiv(jx, jz, i * 1.4, 'jog', 3.9);
  });

  // 5. Walking pedestrians across Neon Strip, Westside, Commercial centers & Beach
  const walkSpots: Array<[number, number]> = [
    [-11, -18], [12, 18], [-48, -14], [46, 14],
    [-74, -46], [-72, 42], [72, -12], [72, 48],
    [104, -14], [104, 46], [-14, 72], [18, -74],
    [-108, -14], [48, -72], [-28, 12], [38, 12],
    [-46, 48], [141, 44],
  ];
  walkSpots.forEach(([wx, wz], i) => {
    pushCiv(wx, wz, i * 0.9, i % 5 === 0 ? 'phone' : 'walk', i % 5 === 0 ? 0 : 2.15);
  });

  return npcs;
}

export const GameScene: React.FC<GameSceneProps> = ({
  paused,
  isSoftwareGl,
  inputRef,
  actionsRef,
  initialProgress,
  initialSettings,
  callbacks,
}) => {
  const { scene, gl, camera } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    if (!(scene.background instanceof THREE.Color)) {
      scene.background = new THREE.Color(0x090d1a);
    }
    roomEnv.dispose();
    pmrem.dispose();
    return () => {
      envTex.dispose();
    };
  }, [gl, scene]);

  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const headlightRef = useRef<THREE.SpotLight>(null);
  const headlightTarget = useMemo(() => new THREE.Object3D(), []);
  const playerGroupRef = useRef<THREE.Group>(null);
  const walkPhaseRef = useRef(0);
  const playerSpeedRef = useRef(0);
  const aimingRef = useRef(false);
  const muzzleFlashRef = useRef(false);
  const timeOfDayRef = useRef(19.2);
  const isRainingRef = useRef(false);
  const particlePoolRef = useRef<ParticleFX[]>(createParticlePool());

  const simRef = useRef({
    player: {
      x: 0,
      y: 0,
      z: 16,
      vy: 0,
      rotY: Math.PI,
      grounded: true,
      health: 100,
      maxHealth: 100,
      armor: 50,
      maxArmor: 100,
      vehicleId: null as string | null,
      wastedTimer: 0,
      stepTimer: 0,
    },
    camera: {
      yaw: Math.PI,
      pitch: 0.3,
      mode: 'chase' as CameraMode,
      manualLookCooldown: 0,
      pos: new THREE.Vector3(0, 4.2, 23),
      target: new THREE.Vector3(0, 1.5, 16),
    },
    weapons: {
      active: 'pistol' as WeaponId,
      mag: { pistol: 12, rifle: 30, shotgun: 6 } as Record<WeaponId, number>,
      reserve: { pistol: 96, rifle: 150, shotgun: 36 } as Record<WeaponId, number>,
      lastShotAt: 0,
      reloadingUntil: 0,
      muzzleFlashTimer: 0,
    },
    wanted: {
      level: 0,
      heat: 0,
      cooldownTimer: 0,
      spawnTimer: 0,
    },
    mission: {
      activeId: 1 as number | null,
      stage: 0,
      targetPos: { x: 4.5, z: 10 },
      objectiveText: MISSIONS[0].objectiveText,
      progressText: 'Enter the White Wedding Limousine beside you',
      banner: null as { title: string; subtitle: string; reward?: number } | null,
      bannerTimer: 0,
    },
    perf: {
      avgDt: 0.016,
      lowFpsTimer: 0,
      effectiveQuality: initialSettings.graphicsQuality as GraphicsQuality,
    },
    timeOfDayHours: 19.2,
    weatherCycleTimer: 0,
    autoRainActive: false,
    smokeTimer: 0,
    progress: structuredClone(initialProgress),
    settings: { ...initialSettings },
    vehicles: createInitialVehicles(initialProgress.selectedVehicleColor),
    npcs: createInitialCivilians(),
    pickups: [] as PickupItem[],
    tracers: [] as BulletTracer[],
    nextTracerId: 1,
    nextPoliceId: 1,
    hitMarkerTimer: 0,
    damageFlashTimer: 0,
    hudTimer: 0,
  });

  const [renderVersion, setRenderVersion] = useState(0);
  const [isNightVisual, setIsNightVisual] = useState(true);
  const [isRainVisual, setIsRainVisual] = useState(false);
  const [missionMarker, setMissionMarker] = useState<{ x: number; z: number; color?: string } | null>({
    x: 4.5,
    z: 10,
    color: '#06b6d4',
  });

  const vehicleMeshRefs = useRef<Map<string, THREE.Group>>(new Map());
  const npcMeshRefs = useRef<Map<string, THREE.Group>>(new Map());
  const pickupMeshRefs = useRef<Map<string, THREE.Group>>(new Map());

  useEffect(() => {
    scene.add(headlightTarget);
    return () => {
      scene.remove(headlightTarget);
    };
  }, [scene, headlightTarget]);

  const spawnMissionEntities = (missionId: number) => {
    const s = simRef.current;
    s.npcs = s.npcs.filter((n) => n.missionId === undefined);
    s.pickups = s.pickups.filter((p) => p.kind !== 'briefcase');

    const m = MISSIONS.find((x) => x.id === missionId);
    if (!m) return;

    s.mission.activeId = missionId;
    s.mission.stage = 0;
    s.mission.objectiveText = m.objectiveText;
    s.mission.banner = { title: `Mission ${m.id}: ${m.title}`, subtitle: m.subtitle };
    s.mission.bannerTimer = 4.0;

    if (missionId === 1) {
      s.mission.targetPos = s.player.vehicleId ? { x: 0, z: -25 } : { x: 4.5, z: 10 };
      s.mission.progressText = s.player.vehicleId
        ? 'Drive to Checkpoint 1/2'
        : 'Enter the White Wedding Limousine beside you';
      setMissionMarker({ x: s.mission.targetPos.x, z: s.mission.targetPos.z, color: '#06b6d4' });
    } else if (missionId === 2) {
      s.mission.targetPos = { ...m.targetPos };
      s.mission.progressText = 'Drive to Westside Safehouse';
      setMissionMarker({ x: m.targetPos.x, z: m.targetPos.z, color: '#f59e0b' });
    } else if (missionId === 3) {
      s.mission.targetPos = { ...m.targetPos };
      s.mission.progressText = '0 / 5 Syndicate Enforcers defeated';
      const gangOffsets: Array<[number, number]> = [
        [-6, -6], [6, -6], [0, 0], [-7, 7], [7, 7],
      ];
      gangOffsets.forEach(([ox, oz], idx) => {
        const app = createDiverseNpcAppearance(200 + idx, 'gang');
        s.npcs.push({
          id: `gang_m3_${idx}_${Date.now()}`,
          kind: 'gang',
          x: m.targetPos.x + ox,
          y: 0,
          z: m.targetPos.z + oz,
          rotY: Math.random() * Math.PI * 2,
          health: 85,
          maxHealth: 85,
          state: 'attack',
          baseActivity: 'walk',
          targetX: m.targetPos.x + ox,
          targetZ: m.targetPos.z + oz,
          speed: 3.4,
          shootCooldown: 0.6 + idx * 0.25,
          hitFlash: 0,
          walkPhase: idx,
          idleTimer: 0,
          shirtColor: app.topColor,
          appearance: app,
          missionId: 3,
        });
      });
      setMissionMarker({ x: m.targetPos.x, z: m.targetPos.z, color: '#ef4444' });
    } else if (missionId === 4) {
      s.wanted.level = 3;
      s.wanted.heat = 300;
      s.wanted.cooldownTimer = 0;
      s.wanted.spawnTimer = 0.2;
      s.mission.targetPos = { ...m.targetPos };
      s.mission.progressText = 'Escape Police & reach Canyon Outpost';
      setMissionMarker({ x: m.targetPos.x, z: m.targetPos.z, color: '#f59e0b' });
    } else if (missionId === 5) {
      s.mission.targetPos = { ...m.startPos };
      s.mission.progressText = 'Collect the Syndicate Ledger at Apex Fuel';
      s.pickups.push({
        id: 'mission5_ledger',
        kind: 'briefcase',
        x: m.startPos.x,
        z: m.startPos.z + 5,
        value: 1,
        collected: false,
      });
      [[-5, 4], [5, 4], [0, 10]].forEach(([ox, oz], idx) => {
        const app = createDiverseNpcAppearance(300 + idx, 'gang');
        s.npcs.push({
          id: `gang_m5_${idx}_${Date.now()}`,
          kind: 'gang',
          x: m.startPos.x + ox,
          y: 0,
          z: m.startPos.z + oz,
          rotY: 0,
          health: 95,
          maxHealth: 95,
          state: 'attack',
          baseActivity: 'walk',
          targetX: m.startPos.x + ox,
          targetZ: m.startPos.z + oz,
          speed: 3.5,
          shootCooldown: 0.8 + idx * 0.2,
          hitFlash: 0,
          walkPhase: idx,
          idleTimer: 0,
          shirtColor: app.topColor,
          appearance: app,
          missionId: 5,
        });
      });
      setMissionMarker({ x: m.startPos.x, z: m.startPos.z + 5, color: '#f59e0b' });
    }

    setRenderVersion((v) => v + 1);
  };

  useEffect(() => {
    actionsRef.current = {
      startMission: (missionId: number) => {
        spawnMissionEntities(missionId);
      },
      restartActiveMission: () => {
        const active = simRef.current.mission.activeId ?? 1;
        spawnMissionEntities(active);
      },
      spawnGarageVehicle: (type: VehicleType) => {
        const s = simRef.current;
        const spec = VEHICLE_SPECS[type];
        const spawnDist = spec.vehicleClass === 'truck' ? 6.2 : 4.5;
        const spawnX = s.player.x + Math.sin(s.player.rotY + Math.PI / 2) * spawnDist;
        const spawnZ = s.player.z + Math.cos(s.player.rotY + Math.PI / 2) * spawnDist;
        const resolved = resolveCircleColliders(spawnX, spawnZ, spec.width * 0.65);
        const existing = s.vehicles.find((v) => v.id === `garage_${type}`);
        const color = s.progress.selectedVehicleColor[type] || spec.defaultColor;
        if (existing) {
          existing.x = resolved.x;
          existing.z = resolved.z;
          existing.rotY = s.player.rotY;
          existing.speed = 0;
          existing.color = color;
          existing.health = existing.maxHealth;
          existing.wrecked = false;
          existing.occupiedByPlayer = false;
        } else {
          s.vehicles.push(makeVehicle(`garage_${type}`, type, resolved.x, resolved.z, s.player.rotY, color));
        }
        setRenderVersion((v) => v + 1);
      },
      selectWeapon: (id: WeaponId) => {
        const s = simRef.current;
        if (!s.progress.unlockedWeapons.includes(id)) return;
        s.weapons.active = id;
        s.weapons.reloadingUntil = 0;
        setRenderVersion((v) => v + 1);
      },
      cycleWeapon: () => {
        const s = simRef.current;
        const unlocked = s.progress.unlockedWeapons;
        if (unlocked.length <= 1) return;
        const idx = unlocked.indexOf(s.weapons.active);
        s.weapons.active = unlocked[(idx + 1) % unlocked.length];
        s.weapons.reloadingUntil = 0;
        setRenderVersion((v) => v + 1);
      },
      cycleCameraMode: () => {
        const s = simRef.current;
        const order: CameraMode[] = ['chase', 'far', 'hood'];
        const next = order[(order.indexOf(s.camera.mode) + 1) % order.length];
        s.camera.mode = next;
        return next;
      },
      applySettings: (settings: GameSettings) => {
        const s = simRef.current;
        s.settings = { ...settings };
        s.perf.effectiveQuality = settings.graphicsQuality;
        s.perf.lowFpsTimer = 0;
        gameAudio.setVolume(settings.masterVolume, settings.muted);
        setRenderVersion((v) => v + 1);
      },
      syncProgress: (progress: PlayerProgress) => {
        const s = simRef.current;
        s.progress = structuredClone(progress);
        for (const v of s.vehicles) {
          if (!v.isTraffic && !v.isPolice && progress.selectedVehicleColor[v.type]) {
            v.color = progress.selectedVehicleColor[v.type]!;
          }
        }
        setRenderVersion((v) => v + 1);
      },
      respawnPlayer: () => {
        const s = simRef.current;
        s.player.health = 100;
        s.player.armor = 50;
        s.player.x = 0;
        s.player.z = 16;
        s.player.y = 0;
        s.player.vy = 0;
        s.player.vehicleId = null;
        s.player.wastedTimer = 0;
        s.wanted.level = 0;
        s.wanted.heat = 0;
        s.npcs = s.npcs.filter((n) => n.kind !== 'police');
        s.vehicles = s.vehicles.filter((v) => !v.isPolice);
        setRenderVersion((v) => v + 1);
      },
    };
  }, [actionsRef]);

  const completeCurrentMission = (mId: number) => {
    const s = simRef.current;
    const m = MISSIONS.find((x) => x.id === mId);
    if (!m) return;

    s.progress.money += m.rewardMoney;
    s.progress.stats.totalEarnings += m.rewardMoney;
    if (!s.progress.completedMissions.includes(mId)) {
      s.progress.completedMissions.push(mId);
      s.progress.stats.missionsCompleted += 1;
    }
    if (m.unlockVehicle && !s.progress.unlockedVehicles.includes(m.unlockVehicle)) {
      s.progress.unlockedVehicles.push(m.unlockVehicle);
    }
    if (m.unlockWeapon && !s.progress.unlockedWeapons.includes(m.unlockWeapon)) {
      s.progress.unlockedWeapons.push(m.unlockWeapon);
    }
    saveProgress(s.progress);
    callbacks.onProgressUpdate(structuredClone(s.progress));
    gameAudio.playChime('mission');

    s.mission.banner = {
      title: `Mission Passed: ${m.title}`,
      subtitle: m.unlockVehicle
        ? `Unlocked ${VEHICLE_SPECS[m.unlockVehicle].name}`
        : m.unlockWeapon
          ? `Unlocked ${WEAPON_SPECS[m.unlockWeapon].name}`
          : 'Reputation increased',
      reward: m.rewardMoney,
    };
    s.mission.bannerTimer = 4.5;

    const nextMission = MISSIONS.find((x) => x.id === mId + 1);
    if (nextMission) {
      s.mission.activeId = nextMission.id;
      s.mission.stage = 0;
      s.mission.objectiveText = nextMission.objectiveText;
      setTimeout(() => {
        if (simRef.current.mission.activeId === nextMission.id) {
          spawnMissionEntities(nextMission.id);
        }
      }, 2200);
    } else {
      s.mission.activeId = null;
      s.mission.objectiveText = 'Free Roam · Explore Vice City or replay missions';
      s.mission.progressText = 'All story contracts complete!';
      setMissionMarker(null);
    }
  };

  function safeExitVehicle(v: VehicleState) {
    const spec = VEHICLE_SPECS[v.type];
    const sideOffset = spec.width * 0.5 + 1.1;
    const candidates: Array<[number, number]> = [
      [-Math.cos(v.rotY) * sideOffset, Math.sin(v.rotY) * sideOffset],
      [Math.cos(v.rotY) * sideOffset, -Math.sin(v.rotY) * sideOffset],
      [-Math.sin(v.rotY) * (spec.length * 0.5 + 1.0), -Math.cos(v.rotY) * (spec.length * 0.5 + 1.0)],
      [Math.sin(v.rotY) * (spec.length * 0.5 + 1.0), Math.cos(v.rotY) * (spec.length * 0.5 + 1.0)],
    ];
    for (const [ox, oz] of candidates) {
      const tx = v.x + ox;
      const tz = v.z + oz;
      if (isInWater(tx, tz)) continue;
      const res = resolveCircleColliders(tx, tz, 0.5);
      if (!res.hit) {
        return { x: res.x, z: res.z };
      }
    }
    return resolveCircleColliders(v.x, v.z, 0.5);
  }

  function damageVehicle(v: VehicleState, dmg: number, s: typeof simRef.current) {
    if (v.wrecked) return;
    v.health = Math.max(0, v.health - dmg);
    v.suspensionBounce = 0.12;
    for (let i = 0; i < 6; i++) {
      spawnParticle(
        particlePoolRef.current,
        v.x + (Math.random() - 0.5) * 1.4,
        0.7,
        v.z + (Math.random() - 0.5) * 1.4,
        (Math.random() - 0.5) * 6,
        2 + Math.random() * 4,
        (Math.random() - 0.5) * 6,
        0.24,
        0.45,
        '#fbbf24',
      );
    }
    if (v.health <= 0) {
      v.wrecked = true;
      v.speed = 0;
      gameAudio.playCollision(1.0);
      for (let i = 0; i < 16; i++) {
        spawnParticle(
          particlePoolRef.current,
          v.x + (Math.random() - 0.5) * 1.5,
          0.9,
          v.z + (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 9,
          4 + Math.random() * 6,
          (Math.random() - 0.5) * 9,
          0.95,
          0.85,
          i % 2 === 0 ? '#f97316' : '#ef4444',
        );
      }
      if (v.occupiedByPlayer) {
        v.occupiedByPlayer = false;
        s.player.vehicleId = null;
        const exitPos = safeExitVehicle(v);
        s.player.x = exitPos.x;
        s.player.z = exitPos.z;
        s.player.y = 0;
        applyPlayerDamage(s, 25);
      }
    }
  }

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = simRef.current;
    const input = inputRef.current;

    if (paused) {
      gameAudio.updateContinuous(false, 0, 1, 0, state.clock.elapsedTime, true, false);
      return;
    }

    // Automatic Adaptive Performance Scaler for Android/Mobile
    if (s.settings.autoAdaptQuality && !isSoftwareGl) {
      s.perf.avgDt = THREE.MathUtils.lerp(s.perf.avgDt, rawDelta, 0.06);
      if (s.perf.avgDt > 0.041 && s.perf.effectiveQuality !== 'low') {
        s.perf.lowFpsTimer += dt;
        if (s.perf.lowFpsTimer > 2.8) {
          const order: GraphicsQuality[] = ['ultra', 'high', 'medium', 'low'];
          const curIdx = order.indexOf(s.perf.effectiveQuality);
          if (curIdx < order.length - 1) {
            s.perf.effectiveQuality = order[curIdx + 1];
            s.perf.lowFpsTimer = 0;
            setRenderVersion((v) => v + 1);
          }
        }
      } else {
        s.perf.lowFpsTimer = Math.max(0, s.perf.lowFpsTimer - dt * 0.5);
      }
    }

    // 1. Day/Night Cycle & Weather State
    if (s.settings.timeOfDayMode === 'auto') {
      s.timeOfDayHours = (s.timeOfDayHours + dt * 0.13) % 24;
    } else if (s.settings.timeOfDayMode === 'day') {
      s.timeOfDayHours = 13.5;
    } else if (s.settings.timeOfDayMode === 'sunset') {
      s.timeOfDayHours = 18.6;
    } else {
      s.timeOfDayHours = 23.0;
    }
    timeOfDayRef.current = s.timeOfDayHours;

    if (s.settings.weatherMode === 'auto') {
      s.weatherCycleTimer += dt;
      if (s.weatherCycleTimer > 55) {
        s.weatherCycleTimer = 0;
        s.autoRainActive = !s.autoRainActive;
      }
    }
    const raining =
      s.settings.weatherMode === 'rain' ||
      (s.settings.weatherMode === 'auto' && s.autoRainActive);
    isRainingRef.current = raining;
    if (raining !== isRainVisual) {
      setIsRainVisual(raining);
    }

    const hr = s.timeOfDayHours;
    const nightFlag = hr < 6.0 || hr >= 19.0;
    if (nightFlag !== isNightVisual) {
      setIsNightVisual(nightFlag);
    }

    const sunAngle = ((hr - 6) / 24) * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle);
    const daylight = THREE.MathUtils.clamp(sunHeight * 1.6 + 0.35, 0, 1);

    if (sunRef.current && hemiRef.current) {
      sunRef.current.position.set(
        Math.cos(sunAngle) * 110,
        Math.max(18, sunHeight * 120),
        55,
      );
      sunRef.current.intensity = THREE.MathUtils.lerp(0.35, raining ? 1.15 : 1.85, daylight);
      _sunColor.setHex(
        raining
          ? 0x94a3b8
          : daylight < 0.35
            ? 0x93c5fd
            : daylight < 0.65
              ? 0xfdba74
              : 0xfff7ed,
      );
      sunRef.current.color.copy(_sunColor);
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.45, 0.9, daylight);
    }

    if (daylight < 0.25) {
      _fogColor.setHex(raining ? 0x0b1120 : 0x090d1a);
    } else if (daylight < 0.65) {
      _fogColor.setHex(raining ? 0x334155 : 0x3b1d4a);
    } else {
      _fogColor.setHex(raining ? 0x475569 : 0x38bdf8);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(_fogColor);
      scene.fog.density = raining ? 0.0062 : 0.0038;
    }

    // 2. Camera Orbit Input
    const sens = 0.0032 * s.settings.cameraSensitivity;
    if (Math.abs(input.lookDeltaX) > 0.01 || Math.abs(input.lookDeltaY) > 0.01) {
      s.camera.manualLookCooldown = 1.6;
    } else {
      s.camera.manualLookCooldown = Math.max(0, s.camera.manualLookCooldown - dt);
    }
    s.camera.yaw -= input.lookDeltaX * sens;
    s.camera.pitch = THREE.MathUtils.clamp(
      s.camera.pitch + input.lookDeltaY * sens,
      0.06,
      1.15,
    );
    input.lookDeltaX = 0;
    input.lookDeltaY = 0;

    // 3. Wasted / Respawn
    if (s.player.wastedTimer > 0) {
      s.player.wastedTimer -= dt;
      if (s.player.wastedTimer <= 0) {
        actionsRef.current?.respawnPlayer();
      }
      return;
    }

    if (s.hitMarkerTimer > 0) s.hitMarkerTimer = Math.max(0, s.hitMarkerTimer - dt);
    if (s.damageFlashTimer > 0) s.damageFlashTimer = Math.max(0, s.damageFlashTimer - dt);
    if (s.mission.bannerTimer > 0) {
      s.mission.bannerTimer -= dt;
      if (s.mission.bannerTimer <= 0) s.mission.banner = null;
    }
    if (s.weapons.muzzleFlashTimer > 0) {
      s.weapons.muzzleFlashTimer -= dt;
      if (s.weapons.muzzleFlashTimer <= 0) muzzleFlashRef.current = false;
    }
    aimingRef.current = input.aimHeld;

    // 4. Vehicle Enter / Exit Toggle (accounts for stretch limousine & large truck dimensions)
    let nearestVehicle: VehicleState | null = null;
    let nearestVehDist = 6.6;
    for (const v of s.vehicles) {
      if (v.wrecked) continue;
      const spec = VEHICLE_SPECS[v.type];
      const maxReach = Math.max(4.8, spec.length * 0.68);
      const d = Math.hypot(v.x - s.player.x, v.z - s.player.z);
      if (d < maxReach && d < nearestVehDist) {
        nearestVehDist = d;
        nearestVehicle = v;
      }
    }

    if (input.vehicleTogglePressed) {
      input.vehicleTogglePressed = false;
      if (s.player.vehicleId) {
        const veh = s.vehicles.find((v) => v.id === s.player.vehicleId);
        if (veh) {
          veh.occupiedByPlayer = false;
          veh.braking = true;
          veh.drifting = false;
          const exitPos = safeExitVehicle(veh);
          s.player.x = exitPos.x;
          s.player.z = exitPos.z;
          s.player.y = 0;
        }
        s.player.vehicleId = null;
      } else if (nearestVehicle) {
        s.player.vehicleId = nearestVehicle.id;
        nearestVehicle.occupiedByPlayer = true;
        nearestVehicle.isTraffic = false;
        nearestVehicle.driverDead = false;
        nearestVehicle.suspensionBounce = -0.07;
        s.progress.stats.vehiclesDriven += 1;
        if (nearestVehicle.isPolice && s.wanted.level < 2) {
          s.wanted.level = Math.max(s.wanted.level, 2);
          s.wanted.heat = Math.max(s.wanted.heat, 200);
          gameAudio.playChime('wanted');
        }
        if (s.mission.activeId === 1 && s.mission.stage === 0) {
          s.mission.stage = 1;
          s.mission.targetPos = { x: 0, z: -25 };
          s.mission.objectiveText = 'Drive through Checkpoint 1 on Neon Strip';
          s.mission.progressText = 'Checkpoint 1 / 2';
          setMissionMarker({ x: 0, z: -25, color: '#06b6d4' });
        }
      }
    }

    // 5. Player On-Foot vs Arcade Driving Physics (Cars, Motorcycles, Bicycles, Large Trucks)
    const activeVehicle = s.player.vehicleId
      ? s.vehicles.find((v) => v.id === s.player.vehicleId) ?? null
      : null;

    if (activeVehicle) {
      const spec = VEHICLE_SPECS[activeVehicle.type];
      const vClass = spec.vehicleClass;
      const throttle = THREE.MathUtils.clamp(
        input.moveY + input.gasPedal - input.brakePedal,
        -1,
        1,
      );
      const steerInput = -input.moveX;
      const boost = input.sprint ? (vClass === 'bicycle' ? 1.25 : 1.2) : 1.0;
      const handbrake = input.driftHeld || input.jumpPressed;
      const absSpeed = Math.abs(activeVehicle.speed);

      let targetPitch = 0;
      if (!handbrake && throttle > 0.05) {
        activeVehicle.speed += spec.accel * boost * throttle * dt;
        activeVehicle.braking = false;
        targetPitch = vClass === 'truck' ? -0.025 * throttle : -0.045 * throttle;
      } else if (!handbrake && throttle < -0.05) {
        if (activeVehicle.speed > 1.5) {
          activeVehicle.speed -= spec.brake * dt;
          activeVehicle.braking = true;
          targetPitch = vClass === 'truck' ? 0.035 : 0.065;
        } else {
          activeVehicle.speed += spec.accel * 0.52 * throttle * dt;
          activeVehicle.braking = false;
          targetPitch = 0.02;
        }
      } else {
        activeVehicle.speed *= Math.exp((handbrake ? -3.4 : -1.85) * dt);
        activeVehicle.braking = handbrake;
      }

      activeVehicle.speed = THREE.MathUtils.clamp(
        activeVehicle.speed,
        -spec.maxSpeed * 0.42,
        spec.maxSpeed * boost,
      );

      const canDrift = vClass === 'car' || vClass === 'motorcycle';
      const isDrifting =
        canDrift && handbrake && absSpeed > 8.5 && Math.abs(steerInput) > 0.15;
      activeVehicle.drifting = isDrifting;

      const speedFactor = Math.min(1, absSpeed / (vClass === 'bicycle' ? 2.5 : 5));
      const dirSign = activeVehicle.speed >= -0.2 ? 1 : -1;
      const turnMult = isDrifting ? 1.38 : 1.0;

      activeVehicle.steerAngle = THREE.MathUtils.lerp(
        activeVehicle.steerAngle,
        steerInput * 0.46,
        11 * dt,
      );
      activeVehicle.rotY +=
        steerInput * spec.turnSpeed * turnMult * speedFactor * dirSign * dt;

      const targetDriftAngle = isDrifting ? steerInput * 0.34 : 0;
      activeVehicle.driftAngle = THREE.MathUtils.lerp(
        activeVehicle.driftAngle,
        targetDriftAngle,
        8 * dt,
      );
      activeVehicle.bodyRoll = THREE.MathUtils.lerp(
        activeVehicle.bodyRoll,
        -steerInput * speedFactor * (isDrifting ? 0.095 : vClass === 'truck' ? 0.04 : 0.065),
        9 * dt,
      );
      activeVehicle.bodyPitch = THREE.MathUtils.lerp(
        activeVehicle.bodyPitch,
        targetPitch,
        9 * dt,
      );
      activeVehicle.suspensionBounce *= Math.exp(-9 * dt);

      if (isDrifting && Math.random() < 0.65) {
        const rearX = activeVehicle.x - Math.sin(activeVehicle.rotY) * (spec.length * 0.38);
        const rearZ = activeVehicle.z - Math.cos(activeVehicle.rotY) * (spec.length * 0.38);
        spawnParticle(
          particlePoolRef.current,
          rearX + (Math.random() - 0.5) * 1.1,
          0.22,
          rearZ + (Math.random() - 0.5) * 1.1,
          (Math.random() - 0.5) * 1.8,
          0.9 + Math.random() * 0.8,
          (Math.random() - 0.5) * 1.8,
          0.55,
          0.55,
          '#e2e8f0',
        );
      }

      const moveHeading = activeVehicle.rotY - activeVehicle.driftAngle * 0.35;
      const vx = Math.sin(moveHeading) * activeVehicle.speed;
      const vz = Math.cos(moveHeading) * activeVehicle.speed;
      const nextX = activeVehicle.x + vx * dt;
      const nextZ = activeVehicle.z + vz * dt;
      const colRadius =
        vClass === 'truck' ? 1.55 : activeVehicle.type === 'limo' ? 1.38 : spec.width * 0.58;
      const col = resolveCircleColliders(nextX, nextZ, colRadius);
      activeVehicle.x = col.x;
      activeVehicle.z = col.z;

      if (col.hit && absSpeed > 7) {
        activeVehicle.speed *= -0.3;
        gameAudio.playCollision(absSpeed / spec.maxSpeed);
        if (absSpeed > 13) {
          damageVehicle(activeVehicle, Math.round((absSpeed - 10) * 1.2), s);
        } else {
          activeVehicle.suspensionBounce = 0.07;
        }
      }

      s.player.x = activeVehicle.x;
      s.player.z = activeVehicle.z;
      s.player.y = 0;
      s.player.rotY = activeVehicle.rotY;
      playerSpeedRef.current = Math.abs(activeVehicle.speed);

      if (s.camera.manualLookCooldown <= 0 && (absSpeed > 2.5 || s.camera.mode === 'hood')) {
        const targetYaw = activeVehicle.rotY + Math.PI;
        let diff = targetYaw - s.camera.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.camera.yaw += diff * Math.min(1, dt * (s.camera.mode === 'hood' ? 8 : 2.8));
      }
    } else {
      // On-Foot Movement
      const forwardX = -Math.sin(s.camera.yaw);
      const forwardZ = -Math.cos(s.camera.yaw);
      const rightX = Math.cos(s.camera.yaw);
      const rightZ = -Math.sin(s.camera.yaw);

      let moveDirX = forwardX * input.moveY + rightX * input.moveX;
      let moveDirZ = forwardZ * input.moveY + rightZ * input.moveX;
      const len = Math.hypot(moveDirX, moveDirZ);
      const isSprinting = input.sprint || len > 0.88;
      const moveSpeed = isSprinting ? 10.6 : 6.0;

      if (len > 0.08) {
        moveDirX /= len;
        moveDirZ /= len;
        const stepSpeed = moveSpeed * Math.min(1, len);
        playerSpeedRef.current = stepSpeed;
        walkPhaseRef.current += dt * (isSprinting ? 13 : 9);

        s.player.stepTimer -= dt;
        if (s.player.stepTimer <= 0 && s.player.grounded) {
          gameAudio.playFootstep(isSprinting);
          s.player.stepTimer = isSprinting ? 0.28 : 0.42;
        }

        const nextX = s.player.x + moveDirX * stepSpeed * dt;
        const nextZ = s.player.z + moveDirZ * stepSpeed * dt;
        const col = resolveCircleColliders(nextX, nextZ, 0.45);
        s.player.x = col.x;
        s.player.z = col.z;

        if (!input.aimHeld) {
          const targetRot = Math.atan2(moveDirX, moveDirZ);
          let diff = targetRot - s.player.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          s.player.rotY += diff * Math.min(1, dt * 12);
        }
      } else {
        playerSpeedRef.current = 0;
      }

      if (input.aimHeld) {
        const aimRot = s.camera.yaw + Math.PI;
        let diff = aimRot - s.player.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.player.rotY += diff * Math.min(1, dt * 16);
      }

      if (input.jumpPressed && s.player.grounded) {
        s.player.vy = 7.4;
        s.player.grounded = false;
      }

      if (!s.player.grounded) {
        s.player.vy -= 19.5 * dt;
        s.player.y += s.player.vy * dt;
        if (s.player.y <= 0) {
          s.player.y = 0;
          s.player.vy = 0;
          s.player.grounded = true;
        }
      }

      if (playerGroupRef.current) {
        playerGroupRef.current.position.set(s.player.x, s.player.y, s.player.z);
        playerGroupRef.current.rotation.y = s.player.rotY;
      }
    }
    input.jumpPressed = false;

    // 6. Reloading & Shooting (On Foot)
    const nowMs = performance.now();
    const wSpec = WEAPON_SPECS[s.weapons.active];
    if (input.reloadPressed) {
      input.reloadPressed = false;
      if (
        !activeVehicle &&
        s.weapons.reloadingUntil === 0 &&
        s.weapons.mag[s.weapons.active] < wSpec.magSize &&
        s.weapons.reserve[s.weapons.active] > 0
      ) {
        s.weapons.reloadingUntil = nowMs + wSpec.reloadMs;
        gameAudio.playReload();
      }
    }

    if (s.weapons.reloadingUntil > 0 && nowMs >= s.weapons.reloadingUntil) {
      const needed = wSpec.magSize - s.weapons.mag[s.weapons.active];
      const avail = Math.min(needed, s.weapons.reserve[s.weapons.active]);
      s.weapons.mag[s.weapons.active] += avail;
      s.weapons.reserve[s.weapons.active] -= avail;
      s.weapons.reloadingUntil = 0;
    }

    if (
      !activeVehicle &&
      input.shootHeld &&
      s.weapons.reloadingUntil === 0 &&
      nowMs - s.weapons.lastShotAt >= wSpec.fireRateMs
    ) {
      if (s.weapons.mag[s.weapons.active] > 0) {
        s.weapons.lastShotAt = nowMs;
        s.weapons.mag[s.weapons.active] -= 1;
        s.weapons.muzzleFlashTimer = 0.06;
        muzzleFlashRef.current = true;
        gameAudio.playGunshot(s.weapons.active);
        setRenderVersion((v) => v + 1);

        const baseDirX = -Math.sin(s.camera.yaw);
        const baseDirZ = -Math.cos(s.camera.yaw);
        const originX = s.player.x + Math.sin(s.player.rotY) * 0.4;
        const originZ = s.player.z + Math.cos(s.player.rotY) * 0.4;

        for (const npc of s.npcs) {
          if (npc.kind === 'civilian' && npc.state !== 'dead') {
            if (Math.hypot(npc.x - s.player.x, npc.z - s.player.z) < 32) {
              npc.state = 'flee';
              npc.speed = 5.6;
            }
          }
        }

        let hitAny = false;
        let crimeCommitted = false;

        for (let p = 0; p < wSpec.pellets; p++) {
          const spreadAngle = (Math.random() - 0.5) * wSpec.spread;
          const cosA = Math.cos(spreadAngle);
          const sinA = Math.sin(spreadAngle);
          const dx = baseDirX * cosA - baseDirZ * sinA;
          const dz = baseDirX * sinA + baseDirZ * cosA;

          const wallDist = raycastWorldColliders(originX, originZ, dx, dz, wSpec.range);
          let bestDist = wallDist;
          let hitNpc: NpcState | null = null;
          let hitVeh: VehicleState | null = null;

          for (const npc of s.npcs) {
            if (npc.state === 'dead') continue;
            const toX = npc.x - originX;
            const toZ = npc.z - originZ;
            const proj = toX * dx + toZ * dz;
            if (proj > 0 && proj < bestDist) {
              const perpSq = toX * toX + toZ * toZ - proj * proj;
              if (perpSq < 0.75 * 0.75) {
                bestDist = proj;
                hitNpc = npc;
              }
            }
          }

          for (const veh of s.vehicles) {
            if (veh.wrecked) continue;
            const toX = veh.x - originX;
            const toZ = veh.z - originZ;
            const proj = toX * dx + toZ * dz;
            if (proj > 0 && proj < bestDist) {
              const perpSq = toX * toX + toZ * toZ - proj * proj;
              const hitRad = VEHICLE_SPECS[veh.type].vehicleClass === 'truck' ? 1.85 : 1.35;
              if (perpSq < hitRad * hitRad) {
                bestDist = proj;
                hitVeh = veh;
                hitNpc = null;
              }
            }
          }

          if (hitNpc) {
            hitAny = true;
            hitNpc.health -= wSpec.damage;
            hitNpc.hitFlash = 0.12;
            if (hitNpc.kind === 'civilian') {
              crimeCommitted = true;
              hitNpc.state = 'flee';
              hitNpc.speed = 5.8;
            } else if (hitNpc.kind === 'police') {
              crimeCommitted = true;
            }
            if (hitNpc.health <= 0) {
              hitNpc.health = 0;
              hitNpc.state = 'dead';
              s.progress.stats.enemiesDefeated += 1;
              s.pickups.push({
                id: `cash_${Date.now()}_${Math.random()}`,
                kind: 'money',
                x: hitNpc.x,
                z: hitNpc.z,
                value: hitNpc.kind === 'gang' ? 120 : 45,
                collected: false,
              });
              setRenderVersion((v) => v + 1);
            }
          } else if (hitVeh) {
            hitAny = true;
            crimeCommitted = true;
            damageVehicle(hitVeh, wSpec.damage * 0.55, s);
          }

          s.tracers.push({
            id: s.nextTracerId++,
            start: new THREE.Vector3(originX, s.player.y + 1.35, originZ),
            end: new THREE.Vector3(
              originX + dx * bestDist,
              s.player.y + 1.25,
              originZ + dz * bestDist,
            ),
            life: 0.07,
            color: wSpec.color,
          });
        }

        if (hitAny) s.hitMarkerTimer = 0.18;
        if (crimeCommitted) addWantedHeat(s, 95);

        if (s.weapons.mag[s.weapons.active] === 0 && s.weapons.reserve[s.weapons.active] > 0) {
          s.weapons.reloadingUntil = nowMs + wSpec.reloadMs;
          gameAudio.playReload();
        }
      } else if (s.weapons.reserve[s.weapons.active] > 0) {
        s.weapons.reloadingUntil = nowMs + wSpec.reloadMs;
        gameAudio.playReload();
      }
    }

    // 7. Traffic (Synced with Traffic Lights), Parked, Police Vehicles & Damage Smoke
    const nsGreen = Math.floor(state.clock.elapsedTime / 10) % 2 === 0;
    s.smokeTimer += dt;
    const emitSmoke = s.smokeTimer > 0.14;
    if (emitSmoke) s.smokeTimer = 0;

    for (const v of s.vehicles) {
      const vSpec = VEHICLE_SPECS[v.type];
      if (emitSmoke && !v.wrecked && v.health < v.maxHealth * 0.6 && vSpec.vehicleClass !== 'bicycle') {
        const hoodX = v.x + Math.sin(v.rotY) * 1.4;
        const hoodZ = v.z + Math.cos(v.rotY) * 1.4;
        const dark = v.health < v.maxHealth * 0.3;
        spawnParticle(
          particlePoolRef.current,
          hoodX + (Math.random() - 0.5) * 0.4,
          1.05,
          hoodZ + (Math.random() - 0.5) * 0.4,
          (Math.random() - 0.5) * 0.8,
          2.1,
          (Math.random() - 0.5) * 0.8,
          dark ? 0.72 : 0.48,
          0.75,
          dark ? '#3f3f46' : '#94a3b8',
        );
      }

      if (v.wrecked) {
        v.speed *= Math.exp(-5 * dt);
      } else if (v.occupiedByPlayer) {
        v.sirenPhase += dt;
      } else if (v.isPolice) {
        v.sirenPhase += dt;
        const dx = s.player.x - v.x;
        const dz = s.player.z - v.z;
        const dist = Math.hypot(dx, dz);
        if (s.wanted.level > 0 && dist > 15) {
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - v.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.rotY += THREE.MathUtils.clamp(diff, -2.5 * dt, 2.5 * dt);
          const targetSpd = 18 + s.wanted.level * 2.5;
          v.speed = THREE.MathUtils.lerp(v.speed, targetSpd, 2.5 * dt);
          const nextX = v.x + Math.sin(v.rotY) * v.speed * dt;
          const nextZ = v.z + Math.cos(v.rotY) * v.speed * dt;
          const col = resolveCircleColliders(nextX, nextZ, 1.3);
          v.x = col.x;
          v.z = col.z;
          if (col.hit) {
            v.rotY += 0.9;
            v.speed *= 0.4;
          }
        } else {
          v.speed *= Math.exp(-4 * dt);
          if (s.wanted.level > 0 && dist <= 18 && !v.driverDead) {
            v.driverDead = true;
            const copApp = createDiverseNpcAppearance(s.nextPoliceId, 'police');
            s.npcs.push({
              id: `cop_${s.nextPoliceId++}`,
              kind: 'police',
              x: v.x + 2,
              y: 0,
              z: v.z,
              rotY: 0,
              health: 90,
              maxHealth: 90,
              state: 'attack',
              baseActivity: 'walk',
              targetX: s.player.x,
              targetZ: s.player.z,
              speed: 4.5,
              shootCooldown: 0.7,
              hitFlash: 0,
              walkPhase: 0,
              idleTimer: 0,
              shirtColor: copApp.topColor,
              appearance: copApp,
            });
            setRenderVersion((ver) => ver + 1);
          }
        }
      } else if (v.isTraffic) {
        const distToPlayer = Math.hypot(v.x - s.player.x, v.z - s.player.z);
        const movingNS = Math.abs(v.trafficDirZ) > 0.5;
        let stopForSignal = false;
        let stopForLeadVehicle = false;

        // Check red light at upcoming intersection
        const isRedLight = (movingNS && !nsGreen) || (!movingNS && nsGreen);
        if (isRedLight) {
          for (const inter of TRAFFIC_INTERSECTIONS) {
            if (movingNS && Math.abs(v.x - inter.x) < 7) {
              const ahead = (inter.z - v.z) * v.trafficDirZ;
              if (ahead > 8.5 && ahead < 16.5) {
                stopForSignal = true;
                break;
              }
            } else if (!movingNS && Math.abs(v.z - inter.z) < 7) {
              const ahead = (inter.x - v.x) * v.trafficDirX;
              if (ahead > 8.5 && ahead < 16.5) {
                stopForSignal = true;
                break;
              }
            }
          }
        }

        // Check gap to vehicle directly ahead in lane
        for (const other of s.vehicles) {
          if (other.id === v.id) continue;
          const dx = other.x - v.x;
          const dz = other.z - v.z;
          const along = dx * v.trafficDirX + dz * v.trafficDirZ;
          const lateral = Math.abs(dx * v.trafficDirZ - dz * v.trafficDirX);
          const safeGap = (vSpec.length + VEHICLE_SPECS[other.type].length) * 0.5 + 4.5;
          if (along > 0 && along < safeGap && lateral < 2.2) {
            stopForLeadVehicle = true;
            break;
          }
        }

        const cruiseSpeed =
          vSpec.vehicleClass === 'bicycle'
            ? 5.8
            : vSpec.vehicleClass === 'truck'
              ? 8.5
              : vSpec.vehicleClass === 'motorcycle'
                ? 12.2
                : 10.6;

        if (distToPlayer < 8.5 || stopForSignal || stopForLeadVehicle) {
          v.speed = THREE.MathUtils.lerp(v.speed, 0, 6.5 * dt);
          v.braking = true;
        } else {
          v.speed = THREE.MathUtils.lerp(v.speed, cruiseSpeed, 2.2 * dt);
          v.braking = false;
        }
        v.x += v.trafficDirX * v.speed * dt;
        v.z += v.trafficDirZ * v.speed * dt;
        if (v.x > 135) v.x = -195;
        if (v.x < -195) v.x = 135;
        if (v.z > 195) v.z = -195;
        if (v.z < -195) v.z = 195;
      } else {
        v.speed *= Math.exp(-3.5 * dt);
        v.bodyRoll *= Math.exp(-6 * dt);
        v.bodyPitch *= Math.exp(-6 * dt);
        v.driftAngle *= Math.exp(-6 * dt);
        v.suspensionBounce *= Math.exp(-8 * dt);
      }

      if (activeVehicle && v.id !== activeVehicle.id) {
        const activeSpec = VEHICLE_SPECS[activeVehicle.type];
        const minSep = (activeSpec.width + vSpec.width) * 0.62;
        const dx = activeVehicle.x - v.x;
        const dz = activeVehicle.z - v.z;
        const dist = Math.hypot(dx, dz);
        if (dist < minSep && dist > 0.01) {
          const overlap = minSep - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          const totalMass = activeSpec.mass + vSpec.mass;
          const activeRatio = vSpec.mass / totalMass;
          const otherRatio = activeSpec.mass / totalMass;
          activeVehicle.x += nx * overlap * activeRatio;
          activeVehicle.z += nz * overlap * activeRatio;
          v.x -= nx * overlap * otherRatio;
          v.z -= nz * overlap * otherRatio;
          if (Math.abs(activeVehicle.speed) > 7.5) {
            const impactSpd = Math.abs(activeVehicle.speed);
            gameAudio.playCollision(0.55);
            activeVehicle.speed *= 0.62;
            damageVehicle(activeVehicle, Math.round(impactSpd * 0.65), s);
            damageVehicle(v, Math.round(impactSpd * 1.15), s);
            if (v.isPolice) addWantedHeat(s, 80);
          }
        }
      }

      const mesh = vehicleMeshRefs.current.get(v.id);
      if (mesh) {
        mesh.position.set(v.x, v.y, v.z);
        mesh.rotation.y = v.rotY;
      }
    }

    // 8. Living City Crowd AI, Behaviors & Distance LOD Culling
    const effQual = s.perf.effectiveQuality;
    const maxRenderDistSq =
      effQual === 'low' ? 68 * 68 : effQual === 'medium' ? 88 * 88 : 118 * 118;

    for (const npc of s.npcs) {
      if (npc.hitFlash > 0) npc.hitFlash = Math.max(0, npc.hitFlash - dt);
      const distToPlayer = Math.hypot(s.player.x - npc.x, s.player.z - npc.z);
      const mesh = npcMeshRefs.current.get(npc.id);
      if (mesh) {
        const alwaysShow = npc.kind !== 'civilian' || npc.missionId !== undefined;
        mesh.visible = alwaysShow || distToPlayer * distToPlayer <= maxRenderDistSq;
      }

      if (npc.state === 'dead') {
        if (mesh) {
          mesh.position.set(npc.x, 0, npc.z);
          mesh.rotation.y = npc.rotY;
        }
        continue;
      }

      if (activeVehicle && Math.abs(activeVehicle.speed) > 6) {
        const hitRad = VEHICLE_SPECS[activeVehicle.type].vehicleClass === 'truck' ? 2.8 : 2.1;
        const dVeh = Math.hypot(npc.x - activeVehicle.x, npc.z - activeVehicle.z);
        if (dVeh < hitRad) {
          npc.health = 0;
          npc.state = 'dead';
          gameAudio.playCollision(0.45);
          if (npc.kind === 'civilian' || npc.kind === 'police') {
            addWantedHeat(s, 100);
          }
          s.progress.stats.enemiesDefeated += 1;
          s.pickups.push({
            id: `cash_${Date.now()}_${Math.random()}`,
            kind: 'money',
            x: npc.x,
            z: npc.z,
            value: 50,
            collected: false,
          });
          setRenderVersion((v) => v + 1);
          continue;
        }
      }

      if (npc.kind === 'civilian') {
        if (npc.state === 'flee') {
          const fx = npc.x - s.player.x;
          const fz = npc.z - s.player.z;
          const fl = Math.hypot(fx, fz) || 1;
          npc.rotY = Math.atan2(fx, fz);
          const col = resolveCircleColliders(
            npc.x + (fx / fl) * npc.speed * dt,
            npc.z + (fz / fl) * npc.speed * dt,
            0.4,
          );
          npc.x = col.x;
          npc.z = col.z;
          npc.walkPhase += dt * 11;
          if (distToPlayer > 50) {
            npc.state = npc.baseActivity;
            npc.speed = npc.baseActivity === 'jog' ? 3.9 : npc.baseActivity === 'walk' ? 2.15 : 0;
          }
        } else if (npc.state === 'sit' || npc.state === 'talk' || npc.state === 'phone' || npc.state === 'wait_bus') {
          // Stationary living city animations (sitting on benches, talking, checking phone, waiting at bus stop)
          if (npc.state === 'phone' && npc.baseActivity === 'walk') {
            npc.idleTimer -= dt;
            if (npc.idleTimer <= 0) {
              npc.state = 'walk';
              npc.speed = 2.15;
            }
          }
        } else {
          // Walking or Jogging pedestrians
          const tx = npc.targetX - npc.x;
          const tz = npc.targetZ - npc.z;
          const td = Math.hypot(tx, tz);
          if (td < 1.5) {
            npc.targetX = npc.x + (Math.random() - 0.5) * 34;
            npc.targetZ = npc.z + (Math.random() - 0.5) * 34;
            if (npc.baseActivity === 'walk' && Math.random() < 0.2) {
              npc.state = 'phone';
              npc.idleTimer = 3.5 + Math.random() * 4;
            }
          } else {
            npc.rotY = Math.atan2(tx, tz);
            const col = resolveCircleColliders(
              npc.x + (tx / td) * npc.speed * dt,
              npc.z + (tz / td) * npc.speed * dt,
              0.4,
            );
            npc.x = col.x;
            npc.z = col.z;
            if (col.hit) {
              npc.targetX = npc.x + (Math.random() - 0.5) * 26;
              npc.targetZ = npc.z + (Math.random() - 0.5) * 26;
            }
          }
          npc.walkPhase += dt * (npc.state === 'jog' ? 10.5 : 6.2);
        }
      } else {
        if (npc.kind === 'police' && s.wanted.level === 0) {
          npc.state = 'walk';
        }
        if (distToPlayer < 45 && (npc.kind === 'gang' || s.wanted.level > 0)) {
          const dx = s.player.x - npc.x;
          const dz = s.player.z - npc.z;
          const d = Math.hypot(dx, dz) || 1;
          npc.rotY = Math.atan2(dx, dz);

          if (d > 14) {
            npc.state = 'chase';
            const col = resolveCircleColliders(
              npc.x + (dx / d) * npc.speed * dt,
              npc.z + (dz / d) * npc.speed * dt,
              0.45,
            );
            npc.x = col.x;
            npc.z = col.z;
            npc.walkPhase += dt * 8.5;
          } else {
            npc.state = 'attack';
          }

          if (d < 32) {
            npc.shootCooldown -= dt;
            if (npc.shootCooldown <= 0) {
              npc.shootCooldown = npc.kind === 'police' ? 1.1 : 1.35;
              const wallDist = raycastWorldColliders(npc.x, npc.z, dx / d, dz / d, d);
              if (wallDist >= d - 0.5) {
                const hitChance = activeVehicle ? 0.35 : 0.55;
                if (Math.random() < hitChance) {
                  applyPlayerDamage(s, npc.kind === 'police' ? 9 : 8);
                }
                s.tracers.push({
                  id: s.nextTracerId++,
                  start: new THREE.Vector3(npc.x, 1.3, npc.z),
                  end: new THREE.Vector3(s.player.x, 1.2, s.player.z),
                  life: 0.08,
                  color: '#ef4444',
                });
              }
            }
          }
        }
      }

      if (mesh) {
        mesh.position.set(npc.x, 0, npc.z);
        mesh.rotation.y = npc.rotY;
      }
    }

    // 9. Police Pursuit Spawner & Cooldown
    if (s.wanted.level > 0) {
      const policeUnits = s.vehicles.filter((v) => v.isPolice && !v.wrecked);
      const policeNpcs = s.npcs.filter((n) => n.kind === 'police' && n.state !== 'dead');
      const maxPoliceCars = Math.min(4, s.wanted.level);

      s.wanted.spawnTimer -= dt;
      if (s.wanted.spawnTimer <= 0 && policeUnits.length < maxPoliceCars) {
        s.wanted.spawnTimer = 6.5;
        const angle = Math.random() * Math.PI * 2;
        const sx = s.player.x + Math.cos(angle) * 58;
        const sz = s.player.z + Math.sin(angle) * 58;
        const resolved = resolveCircleColliders(sx, sz, 1.5);
        if (!isInWater(resolved.x, resolved.z)) {
          s.vehicles.push(
            makeVehicle(
              `police_car_${s.nextPoliceId++}`,
              'police',
              resolved.x,
              resolved.z,
              Math.atan2(s.player.x - resolved.x, s.player.z - resolved.z),
              '#0f172a',
              { speed: 14, isPolice: true },
            ),
          );
          setRenderVersion((v) => v + 1);
        }
      }

      let minCopDist = 999;
      for (const p of policeUnits) {
        minCopDist = Math.min(minCopDist, Math.hypot(p.x - s.player.x, p.z - s.player.z));
      }
      for (const n of policeNpcs) {
        minCopDist = Math.min(minCopDist, Math.hypot(n.x - s.player.x, n.z - s.player.z));
      }

      if (minCopDist > 75) {
        s.wanted.cooldownTimer += dt;
        if (s.wanted.cooldownTimer >= 10) {
          s.wanted.level = 0;
          s.wanted.heat = 0;
          s.wanted.cooldownTimer = 0;
          s.vehicles = s.vehicles.filter((v) => !v.isPolice || v.occupiedByPlayer);
          s.npcs = s.npcs.filter((n) => n.kind !== 'police');
          setRenderVersion((v) => v + 1);
        }
      } else {
        s.wanted.cooldownTimer = Math.max(0, s.wanted.cooldownTimer - dt * 0.6);
      }
    }

    // 10. Pickups, Garage Repair & Safehouse Interaction
    let interactionPrompt: string | null = null;
    if (!activeVehicle && nearestVehicle) {
      const vSpec = VEHICLE_SPECS[nearestVehicle.type];
      const actionVerb = vSpec.vehicleClass === 'bicycle' || vSpec.vehicleClass === 'motorcycle' ? 'Ride' : 'Enter';
      interactionPrompt = `Press E to ${actionVerb} ${vSpec.name}`;
    }

    if (activeVehicle && activeVehicle.health < activeVehicle.maxHealth) {
      const nearRepair =
        Math.hypot(activeVehicle.x - -90, activeVehicle.z - -20) < 12 ||
        Math.hypot(activeVehicle.x - 30, activeVehicle.z - -143) < 12;
      if (nearRepair) {
        interactionPrompt = 'Press F to Repair Vehicle ($50)';
        if (input.interactPressed) {
          input.interactPressed = false;
          if (s.progress.money >= 50) {
            s.progress.money -= 50;
            activeVehicle.health = activeVehicle.maxHealth;
            saveProgress(s.progress);
            callbacks.onProgressUpdate(structuredClone(s.progress));
            gameAudio.playChime('pickup');
          }
        }
      }
    }

    for (const p of s.pickups) {
      if (p.collected) continue;
      const dist = Math.hypot(p.x - s.player.x, p.z - s.player.z);
      if (p.kind === 'briefcase') {
        if (dist < 4.5) {
          interactionPrompt = 'Press F to Collect Syndicate Ledger';
          if (input.interactPressed || dist < 2.2) {
            input.interactPressed = false;
            p.collected = true;
            gameAudio.playChime('pickup');
            if (s.mission.activeId === 5 && s.mission.stage === 0) {
              s.mission.stage = 1;
              s.mission.targetPos = { x: 24, z: -24 };
              s.mission.objectiveText = 'Deliver the Ledger to Mirage Penthouse';
              s.mission.progressText = 'Ledger Acquired · Reach Mirage Penthouse';
              addWantedHeat(s, 220);
              setMissionMarker({ x: 24, z: -24, color: '#22c55e' });
            }
            setRenderVersion((v) => v + 1);
          }
        }
      } else if (dist < 2.2) {
        p.collected = true;
        s.progress.money += p.value;
        s.progress.stats.totalEarnings += p.value;
        s.weapons.reserve[s.weapons.active] += 18;
        saveProgress(s.progress);
        callbacks.onProgressUpdate(structuredClone(s.progress));
        gameAudio.playChime('pickup');
        setRenderVersion((v) => v + 1);
      }
    }

    for (const sh of SAFEHOUSES) {
      if (Math.hypot(sh.x - s.player.x, sh.z - s.player.z) < 4.5) {
        if (
          s.player.health < 100 ||
          s.player.armor < 100 ||
          s.wanted.level > 0 ||
          (activeVehicle && activeVehicle.health < activeVehicle.maxHealth)
        ) {
          interactionPrompt = `Press F to Rest at ${sh.name} (Heal, Repair & Clear Heat)`;
          if (input.interactPressed) {
            input.interactPressed = false;
            s.player.health = 100;
            s.player.armor = 100;
            if (activeVehicle) activeVehicle.health = activeVehicle.maxHealth;
            s.wanted.level = 0;
            s.wanted.heat = 0;
            s.vehicles = s.vehicles.filter((v) => !v.isPolice || v.occupiedByPlayer);
            s.npcs = s.npcs.filter((n) => n.kind !== 'police');
            gameAudio.playChime('pickup');
            setRenderVersion((v) => v + 1);
          }
        }
      }
    }
    input.interactPressed = false;

    // 11. Mission Objective Progression
    if (s.mission.activeId === 1) {
      if (s.mission.stage === 1) {
        if (Math.hypot(s.player.x - 0, s.player.z - -25) < 8) {
          s.mission.stage = 2;
          s.mission.targetPos = { x: 0, z: -60 };
          s.mission.objectiveText = 'Drive to Checkpoint 2 at Central Plaza';
          s.mission.progressText = 'Checkpoint 2 / 2';
          gameAudio.playChime('pickup');
          setMissionMarker({ x: 0, z: -60, color: '#06b6d4' });
        }
      } else if (s.mission.stage === 2) {
        if (Math.hypot(s.player.x - 0, s.player.z - -60) < 8.5) {
          completeCurrentMission(1);
        }
      }
    } else if (s.mission.activeId === 2) {
      const m2 = MISSIONS[1];
      if (Math.hypot(s.player.x - m2.targetPos.x, s.player.z - m2.targetPos.z) < 7.5) {
        completeCurrentMission(2);
      }
    } else if (s.mission.activeId === 3) {
      const m3Npcs = s.npcs.filter((n) => n.missionId === 3);
      const alive = m3Npcs.filter((n) => n.state !== 'dead').length;
      s.mission.progressText = `${m3Npcs.length - alive} / ${m3Npcs.length} Enforcers defeated`;
      if (m3Npcs.length > 0 && alive === 0) {
        completeCurrentMission(3);
      }
    } else if (s.mission.activeId === 4) {
      const m4 = MISSIONS[3];
      if (Math.hypot(s.player.x - m4.targetPos.x, s.player.z - m4.targetPos.z) < 8) {
        s.wanted.level = 0;
        s.wanted.heat = 0;
        s.vehicles = s.vehicles.filter((v) => !v.isPolice || v.occupiedByPlayer);
        s.npcs = s.npcs.filter((n) => n.kind !== 'police');
        completeCurrentMission(4);
      }
    } else if (s.mission.activeId === 5 && s.mission.stage === 1) {
      const m5 = MISSIONS[4];
      if (Math.hypot(s.player.x - m5.targetPos.x, s.player.z - m5.targetPos.z) < 7.5) {
        s.wanted.level = 0;
        s.wanted.heat = 0;
        completeCurrentMission(5);
      }
    }

    // 12. Third-Person Follow & Driving Cameras (Adapts cleanly for Trucks, Cars, Bikes & On-Foot)
    const isDriving = Boolean(activeVehicle);
    const activeSpec = activeVehicle ? VEHICLE_SPECS[activeVehicle.type] : null;
    const isTruck = activeSpec?.vehicleClass === 'truck';
    const isLimo = activeVehicle?.type === 'limo';
    const isTwoWheeler =
      activeSpec?.vehicleClass === 'motorcycle' || activeSpec?.vehicleClass === 'bicycle';

    if (isDriving && s.camera.mode === 'hood') {
      const v = activeVehicle!;
      const forwardOff = isTruck ? 3.2 : isLimo ? 2.1 : isTwoWheeler ? 0.55 : 0.9;
      const heightOff = isTruck ? 2.65 : isTwoWheeler ? 1.45 : 1.55;
      _camDesired.set(
        v.x + Math.sin(v.rotY) * forwardOff,
        heightOff,
        v.z + Math.cos(v.rotY) * forwardOff,
      );
      _lookTarget.set(
        v.x + Math.sin(v.rotY) * 24,
        heightOff - 0.3,
        v.z + Math.cos(v.rotY) * 24,
      );
      s.camera.pos.copy(_camDesired);
      s.camera.target.copy(_lookTarget);
    } else {
      const baseDist = isDriving
        ? s.camera.mode === 'far'
          ? isTruck ? 17.5 : isLimo ? 15.2 : 12.8
          : isTruck
            ? 13.5
            : isLimo
              ? 11.4 + Math.min(1.6, Math.abs(activeVehicle!.speed) * 0.04)
              : isTwoWheeler
                ? 6.6 + Math.min(1.2, Math.abs(activeVehicle!.speed) * 0.03)
                : 9.0 + Math.min(1.6, Math.abs(activeVehicle!.speed) * 0.04)
        : input.aimHeld
          ? 3.4
          : 5.8;
      const targetHeight = isDriving
        ? isTruck
          ? 2.8
          : s.camera.mode === 'far'
            ? 2.4
            : 1.85
        : input.aimHeld
          ? 1.55
          : 1.62;
      const pivotX =
        s.player.x + (input.aimHeld && !isDriving ? Math.cos(s.camera.yaw) * 0.55 : 0);
      const pivotZ =
        s.player.z + (input.aimHeld && !isDriving ? -Math.sin(s.camera.yaw) * 0.55 : 0);

      const horizDist = baseDist * Math.cos(s.camera.pitch);
      const vertOffset = baseDist * Math.sin(s.camera.pitch);
      const rayDirX = Math.sin(s.camera.yaw);
      const rayDirZ = Math.cos(s.camera.yaw);
      const clippedHoriz = Math.max(
        1.6,
        raycastWorldColliders(pivotX, pivotZ, rayDirX, rayDirZ, horizDist) - 0.65,
      );

      _camDesired.set(
        pivotX + rayDirX * clippedHoriz,
        s.player.y + targetHeight + vertOffset,
        pivotZ + rayDirZ * clippedHoriz,
      );
      _lookTarget.set(pivotX, s.player.y + targetHeight, pivotZ);

      s.camera.pos.x = THREE.MathUtils.damp(s.camera.pos.x, _camDesired.x, 12, dt);
      s.camera.pos.y = THREE.MathUtils.damp(s.camera.pos.y, _camDesired.y, 12, dt);
      s.camera.pos.z = THREE.MathUtils.damp(s.camera.pos.z, _camDesired.z, 12, dt);

      s.camera.target.x = THREE.MathUtils.damp(s.camera.target.x, _lookTarget.x, 16, dt);
      s.camera.target.y = THREE.MathUtils.damp(s.camera.target.y, _lookTarget.y, 16, dt);
      s.camera.target.z = THREE.MathUtils.damp(s.camera.target.z, _lookTarget.z, 16, dt);
    }

    camera.position.copy(s.camera.pos);
    camera.lookAt(s.camera.target);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isDriving
        ? 62 + Math.min(14, Math.abs(activeVehicle!.speed) * 0.36)
        : input.aimHeld
          ? 48
          : 58;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 8, dt);
        camera.updateProjectionMatrix();
      }
    }

    // Headlight Spotlight
    if (headlightRef.current) {
      if (activeVehicle && nightFlag && !activeVehicle.wrecked && activeSpec?.vehicleClass !== 'bicycle') {
        headlightRef.current.intensity = 48;
        headlightRef.current.position.set(
          activeVehicle.x + Math.sin(activeVehicle.rotY) * (isTruck || isLimo ? 3.6 : 2.0),
          isTruck ? 1.5 : 1.1,
          activeVehicle.z + Math.cos(activeVehicle.rotY) * (isTruck || isLimo ? 3.6 : 2.0),
        );
        headlightTarget.position.set(
          activeVehicle.x + Math.sin(activeVehicle.rotY) * 24,
          0.2,
          activeVehicle.z + Math.cos(activeVehicle.rotY) * 24,
        );
      } else {
        headlightRef.current.intensity = 0;
      }
    }

    // 13. Tracers & Pickup spin
    if (s.tracers.length > 0) {
      const before = s.tracers.length;
      s.tracers = s.tracers
        .map((t) => ({ ...t, life: t.life - dt }))
        .filter((t) => t.life > 0);
      if (s.tracers.length !== before) {
        setRenderVersion((v) => v + 1);
      }
    }
    for (const p of s.pickups) {
      if (p.collected) continue;
      const pm = pickupMeshRefs.current.get(p.id);
      if (pm) {
        pm.rotation.y += dt * 2.5;
        pm.position.y = 0.65 + Math.sin(state.clock.elapsedTime * 3.5) * 0.12;
      }
    }

    // 14. Audio continuous update (Bicycles stay silent!)
    const engineActive = Boolean(activeVehicle) && activeSpec?.vehicleClass !== 'bicycle';
    gameAudio.updateContinuous(
      engineActive,
      activeVehicle ? Math.abs(activeVehicle.speed) : 0,
      activeSpec ? activeSpec.maxSpeed : 1,
      s.wanted.level,
      state.clock.elapsedTime,
      false,
      Boolean(activeVehicle?.drifting),
    );

    // 15. Throttled HUD Snapshot (~15Hz)
    s.hudTimer += dt;
    if (s.hudTimer >= 0.065) {
      s.hudTimer = 0;
      const blips: MinimapBlip[] = [];
      if (s.mission.activeId !== null) {
        blips.push({ x: s.mission.targetPos.x, z: s.mission.targetPos.z, kind: 'mission' });
      }
      for (const sh of SAFEHOUSES) {
        blips.push({ x: sh.x, z: sh.z, kind: 'safehouse' });
      }
      for (const v of s.vehicles) {
        if (v.occupiedByPlayer || v.wrecked) continue;
        if (v.isPolice) blips.push({ x: v.x, z: v.z, kind: 'police' });
        else if (!v.isTraffic) blips.push({ x: v.x, z: v.z, kind: 'vehicle' });
      }
      for (const n of s.npcs) {
        if (n.state === 'dead') continue;
        if (n.kind === 'gang') blips.push({ x: n.x, z: n.z, kind: 'enemy' });
        if (n.kind === 'police') blips.push({ x: n.x, z: n.z, kind: 'police' });
      }

      const distM =
        s.mission.activeId !== null
          ? Math.round(Math.hypot(s.mission.targetPos.x - s.player.x, s.mission.targetPos.z - s.player.z))
          : 0;

      const snapshot: HudSnapshot = {
        health: Math.ceil(s.player.health),
        maxHealth: s.player.maxHealth,
        armor: Math.ceil(s.player.armor),
        maxArmor: s.player.maxArmor,
        money: s.progress.money,
        wantedLevel: s.wanted.level,
        wantedCooldownRatio: s.wanted.level > 0 ? Math.min(1, s.wanted.cooldownTimer / 10) : 0,
        inVehicle: Boolean(activeVehicle),
        vehicleName: activeSpec ? activeSpec.name : '',
        vehicleClass: activeSpec ? activeSpec.vehicleClass : 'car',
        vehicleHealth: activeVehicle ? Math.ceil(activeVehicle.health) : 0,
        vehicleMaxHealth: activeVehicle ? activeVehicle.maxHealth : 100,
        vehicleDrifting: Boolean(activeVehicle?.drifting),
        speedKmh: activeVehicle ? Math.round(Math.abs(activeVehicle.speed) * 3.6) : 0,
        cameraMode: s.camera.mode,
        weaponId: s.weapons.active,
        weaponName: wSpec.name,
        ammoInMag: s.weapons.mag[s.weapons.active],
        magSize: wSpec.magSize,
        reserveAmmo: s.weapons.reserve[s.weapons.active],
        reloading: s.weapons.reloadingUntil > 0,
        aiming: input.aimHeld && !activeVehicle,
        district: getDistrictAt(s.player.x, s.player.z),
        timeOfDayHours: s.timeOfDayHours,
        isRaining: raining,
        interactionPrompt,
        nearVehicleName: !activeVehicle && nearestVehicle ? VEHICLE_SPECS[nearestVehicle.type].name : null,
        missionActiveId: s.mission.activeId,
        missionTitle:
          s.mission.activeId !== null
            ? MISSIONS.find((m) => m.id === s.mission.activeId)?.title ?? 'Contract'
            : 'Free Roam',
        missionObjective: s.mission.objectiveText,
        missionProgressText: s.mission.progressText,
        missionDistanceM: distM,
        missionBanner: s.mission.banner,
        wastedBanner: s.player.wastedTimer > 0,
        playerX: s.player.x,
        playerZ: s.player.z,
        playerRotY: s.player.rotY,
        cameraYaw: s.camera.yaw,
        blips,
        hitMarkerTimer: s.hitMarkerTimer,
        damageFlashTimer: s.damageFlashTimer,
        effectiveQuality: s.perf.effectiveQuality,
      };
      callbacks.onHudUpdate(snapshot);
    }
  });

  function addWantedHeat(s: typeof simRef.current, amount: number) {
    const prevLevel = s.wanted.level;
    s.wanted.heat = Math.min(500, s.wanted.heat + amount);
    s.wanted.level = Math.min(5, Math.max(1, Math.ceil(s.wanted.heat / 100)));
    s.wanted.cooldownTimer = 0;
    if (s.wanted.level > s.progress.stats.highestWanted) {
      s.progress.stats.highestWanted = s.wanted.level;
    }
    if (s.wanted.level > prevLevel) {
      gameAudio.playChime('wanted');
    }
  }

  function applyPlayerDamage(s: typeof simRef.current, dmg: number) {
    s.damageFlashTimer = 0.25;
    if (s.player.armor > 0) {
      const absorbed = Math.min(s.player.armor, dmg * 0.65);
      s.player.armor -= absorbed;
      s.player.health -= dmg - absorbed;
    } else {
      s.player.health -= dmg;
    }
    if (s.player.health <= 0) {
      s.player.health = 0;
      s.player.wastedTimer = 2.6;
    }
  }

  const s = simRef.current;
  const effQual = s.perf.effectiveQuality;
  const shadowMapSize =
    effQual === 'ultra' || effQual === 'high' ? 2048 : effQual === 'medium' ? 1024 : 512;

  return (
    <>
      <fogExp2 attach="fog" args={['#090d1a', 0.0038]} />

      <ProceduralSkyDome timeOfDayRef={timeOfDayRef} isRainingRef={isRainingRef} />
      <RainWeatherSystem isRainingRef={isRainingRef} quality={effQual} />
      <ParticlePoolRenderer poolRef={particlePoolRef} />

      <hemisphereLight ref={hemiRef} args={['#93c5fd', '#451a03', 0.65]} />
      <directionalLight
        ref={sunRef}
        position={[60, 80, 40]}
        intensity={1.2}
        castShadow={!isSoftwareGl && effQual !== 'low'}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={5}
        shadow-camera-far={240}
        shadow-camera-left={-95}
        shadow-camera-right={95}
        shadow-camera-top={95}
        shadow-camera-bottom={-95}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />

      <spotLight
        ref={headlightRef}
        target={headlightTarget}
        color="#fef9c3"
        intensity={0}
        distance={58}
        angle={0.55}
        penumbra={0.5}
        decay={1.5}
      />

      <CityWorld
        isNight={isNightVisual}
        isRaining={isRainVisual}
        missionMarker={missionMarker}
      />

      <group
        ref={playerGroupRef}
        position={[s.player.x, s.player.y, s.player.z]}
        rotation={[0, s.player.rotY, 0]}
      >
        <PlayerModel
          appearance={s.progress.character}
          weaponId={s.weapons.active}
          aimingRef={aimingRef}
          muzzleFlashRef={muzzleFlashRef}
          walkPhaseRef={walkPhaseRef}
          speedRef={playerSpeedRef}
          visible={!s.player.vehicleId}
        />
      </group>

      {s.vehicles.map((v) => {
        const dSq =
          (v.x - s.player.x) * (v.x - s.player.x) + (v.z - s.player.z) * (v.z - s.player.z);
        return (
          <group
            key={v.id}
            ref={(el) => {
              if (el) vehicleMeshRefs.current.set(v.id, el);
              else vehicleMeshRefs.current.delete(v.id);
            }}
            position={[v.x, v.y, v.z]}
            rotation={[0, v.rotY, 0]}
          >
            <VehicleModel
              vehicle={v}
              isNight={isNightVisual}
              quality={effQual}
              playerAppearance={s.progress.character}
              lowDetailLod={effQual === 'low' || dSq > 55 * 55}
            />
          </group>
        );
      })}

      {s.npcs.map((n) => {
        const dSq =
          (n.x - s.player.x) * (n.x - s.player.x) + (n.z - s.player.z) * (n.z - s.player.z);
        return (
          <group
            key={n.id}
            ref={(el) => {
              if (el) npcMeshRefs.current.set(n.id, el);
              else npcMeshRefs.current.delete(n.id);
            }}
            position={[n.x, 0, n.z]}
            rotation={[0, n.rotY, 0]}
          >
            <NpcModel npc={n} quality={effQual} distanceSq={dSq} />
          </group>
        );
      })}

      {s.pickups
        .filter((p) => !p.collected)
        .map((p) => (
          <group
            key={p.id}
            ref={(el) => {
              if (el) pickupMeshRefs.current.set(p.id, el);
              else pickupMeshRefs.current.delete(p.id);
            }}
            position={[p.x, 0.7, p.z]}
          >
            {p.kind === 'briefcase' ? (
              <mesh castShadow>
                <boxGeometry args={[0.75, 0.52, 0.25]} />
                <meshStandardMaterial
                  color="#f59e0b"
                  emissive="#f59e0b"
                  emissiveIntensity={0.8}
                  metalness={0.6}
                  roughness={0.25}
                />
              </mesh>
            ) : (
              <mesh castShadow>
                <boxGeometry args={[0.5, 0.25, 0.28]} />
                <meshStandardMaterial
                  color="#22c55e"
                  emissive="#16a34a"
                  emissiveIntensity={0.65}
                />
              </mesh>
            )}
          </group>
        ))}

      {s.tracers.map((t) => {
        const len = t.start.distanceTo(t.end);
        if (len < 0.05) return null;
        const mid = t.start.clone().add(t.end).multiplyScalar(0.5);
        const dir = t.end.clone().sub(t.start).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir,
        );
        return (
          <mesh key={t.id} position={mid} quaternion={quat}>
            <cylinderGeometry args={[0.025, 0.025, len, 4]} />
            <meshBasicMaterial color={t.color} />
          </mesh>
        );
      })}

      <group visible={false} userData={{ renderVersion }} />
    </>
  );
};
