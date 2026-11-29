export type WeaponId = 'pistol' | 'rifle' | 'shotgun';

export type VehicleType =
  | 'limo'
  | 'sports'
  | 'supercar'
  | 'sedan'
  | 'electric'
  | 'suv'
  | 'family'
  | 'pickup'
  | 'taxi'
  | 'van'
  | 'police'
  | 'motorcycle'
  | 'cruiser'
  | 'scooter'
  | 'bicycle_road'
  | 'bicycle_mtb'
  | 'bicycle_city'
  | 'truck_semi'
  | 'truck_dump'
  | 'truck_tanker'
  | 'truck_box';

export type VehicleClass = 'car' | 'motorcycle' | 'bicycle' | 'truck';

export type DistrictName =
  | 'Neon Strip'
  | 'Westside Residential'
  | 'Waterfront Beach'
  | 'Desert Outskirts';

export type ScreenMode = 'loading' | 'playing' | 'paused' | 'main_menu';

export type MenuTab =
  | 'pause'
  | 'missions'
  | 'garage'
  | 'character'
  | 'status'
  | 'settings';

export type TimeOfDayMode = 'auto' | 'day' | 'sunset' | 'night';

export type WeatherMode = 'auto' | 'clear' | 'rain';

export type CameraMode = 'chase' | 'far' | 'hood';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type HumanGender = 'female' | 'male';

export type HumanBodyType = 'slim' | 'athletic' | 'average' | 'curvy' | 'plus_size' | 'muscular';

export type HumanHairStyle =
  | 'short_fade'
  | 'buzz'
  | 'curly_afro'
  | 'locs'
  | 'side_part'
  | 'long_waves'
  | 'sleek_bob'
  | 'high_ponytail'
  | 'braids';

export type HumanOutfitStyle =
  | 'streetwear'
  | 'casual_jeans'
  | 'business_suit'
  | 'luxury_jacket'
  | 'summer_dress'
  | 'skirt_blouse'
  | 'athleisure';

export type HumanAccessory = 'none' | 'sunglasses' | 'watch_chain' | 'cap';

export interface HumanAppearance {
  gender: HumanGender;
  bodyType: HumanBodyType;
  skinTone: string;
  hairStyle: HumanHairStyle;
  hairColor: string;
  eyeColor: string;
  outfitStyle: HumanOutfitStyle;
  topColor: string;
  bottomColor: string;
  shoeColor: string;
  shoeStyle: 'sneakers' | 'heels' | 'dress';
  heightScale: number;
  accessory: HumanAccessory;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  category: string;
  damage: number;
  fireRateMs: number;
  magSize: number;
  reloadMs: number;
  range: number;
  spread: number;
  pellets: number;
  color: string;
  unlockCost: number;
}

export interface VehicleSpec {
  type: VehicleType;
  vehicleClass: VehicleClass;
  name: string;
  brand: string;
  category: string;
  maxSpeed: number; // m/s
  accel: number;
  brake: number;
  turnSpeed: number;
  driftGrip: number;
  mass: number;
  width: number;
  length: number;
  height: number;
  defaultColor: string;
  unlockCost: number;
  drivable: boolean;
}

export type BuildingStyle =
  | 'skyscraper'
  | 'hotel'
  | 'casino'
  | 'mall'
  | 'office'
  | 'bank'
  | 'hospital'
  | 'police_station'
  | 'school'
  | 'restaurant'
  | 'supermarket'
  | 'dealership'
  | 'nightclub'
  | 'garage'
  | 'gas_station'
  | 'villa'
  | 'mansion'
  | 'contemporary_house'
  | 'suburban_house'
  | 'townhouse'
  | 'apartment'
  | 'waterfront_house'
  | 'shop';

export interface BuildingData {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: string;
  accentColor: string;
  roofColor?: string;
  trimColor?: string;
  style: BuildingStyle;
  facingRotY?: number;
  neonText?: string;
  neonColor?: string;
  hasYard?: boolean;
  hasPool?: boolean;
  hasGarage?: boolean;
}

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  kind: 'building' | 'rock' | 'pillar';
}

export interface PropInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  kind: 'palm' | 'deciduous' | 'cactus' | 'rock' | 'streetlight' | 'bench' | 'bus_stop' | 'traffic_light';
  color?: string;
}

export interface SafehouseData {
  id: string;
  name: string;
  x: number;
  z: number;
  district: DistrictName;
}

export interface MissionDef {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  objectiveText: string;
  rewardMoney: number;
  unlockVehicle?: VehicleType;
  unlockWeapon?: WeaponId;
  startPos: { x: number; z: number };
  targetPos: { x: number; z: number };
  type: 'intro_drive' | 'getaway' | 'gang_clear' | 'police_escape' | 'final_delivery';
}

export interface GameSettings {
  masterVolume: number; // 0..1
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  autoAdaptQuality: boolean;
  timeOfDayMode: TimeOfDayMode;
  weatherMode: WeatherMode;
  showTouchControls: 'auto' | 'always' | 'off';
  cameraSensitivity: number; // 0.5..2.0
}

export interface PlayerProgress {
  money: number;
  completedMissions: number[];
  unlockedVehicles: VehicleType[];
  unlockedWeapons: WeaponId[];
  selectedVehicleColor: Partial<Record<VehicleType, string>>;
  character: HumanAppearance;
  stats: {
    missionsCompleted: number;
    enemiesDefeated: number;
    vehiclesDriven: number;
    totalEarnings: number;
    highestWanted: number;
  };
}

export interface VehicleState {
  id: string;
  type: VehicleType;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  steerAngle: number;
  driftAngle: number;
  drifting: boolean;
  bodyRoll: number;
  bodyPitch: number;
  suspensionBounce: number;
  color: string;
  health: number;
  maxHealth: number;
  wrecked: boolean;
  isTraffic: boolean;
  isPolice: boolean;
  trafficDirX: number;
  trafficDirZ: number;
  braking: boolean;
  headlightsOn: boolean;
  sirenPhase: number;
  occupiedByPlayer: boolean;
  driverDead?: boolean;
  riderAppearance?: HumanAppearance;
}

export type NpcActivity =
  | 'walk'
  | 'jog'
  | 'sit'
  | 'phone'
  | 'talk'
  | 'wait_bus'
  | 'flee'
  | 'chase'
  | 'attack'
  | 'dead';

export interface NpcState {
  id: string;
  kind: 'civilian' | 'gang' | 'police';
  x: number;
  y: number;
  z: number;
  rotY: number;
  health: number;
  maxHealth: number;
  state: NpcActivity;
  baseActivity: 'walk' | 'jog' | 'sit' | 'phone' | 'talk' | 'wait_bus';
  targetX: number;
  targetZ: number;
  speed: number;
  shootCooldown: number;
  hitFlash: number;
  walkPhase: number;
  idleTimer: number;
  shirtColor: string;
  appearance: HumanAppearance;
  missionId?: number;
}

export interface PickupItem {
  id: string;
  kind: 'money' | 'health' | 'armor' | 'ammo' | 'briefcase';
  x: number;
  z: number;
  value: number;
  collected: boolean;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'mission' | 'safehouse' | 'police' | 'vehicle' | 'enemy' | 'pickup';
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  money: number;
  wantedLevel: number;
  wantedCooldownRatio: number;
  inVehicle: boolean;
  vehicleName: string;
  vehicleClass: VehicleClass;
  vehicleHealth: number;
  vehicleMaxHealth: number;
  vehicleDrifting: boolean;
  speedKmh: number;
  cameraMode: CameraMode;
  weaponId: WeaponId;
  weaponName: string;
  ammoInMag: number;
  magSize: number;
  reserveAmmo: number;
  reloading: boolean;
  aiming: boolean;
  district: DistrictName;
  timeOfDayHours: number;
  isRaining: boolean;
  interactionPrompt: string | null;
  nearVehicleName: string | null;
  missionActiveId: number | null;
  missionTitle: string;
  missionObjective: string;
  missionProgressText: string;
  missionDistanceM: number;
  missionBanner: { title: string; subtitle: string; reward?: number } | null;
  wastedBanner: boolean;
  playerX: number;
  playerZ: number;
  playerRotY: number;
  cameraYaw: number;
  blips: MinimapBlip[];
  hitMarkerTimer: number;
  damageFlashTimer: number;
  effectiveQuality: GraphicsQuality;
}
