import {
  CameraMode,
  GameSettings,
  HudSnapshot,
  PlayerProgress,
  VehicleType,
  WeaponId,
} from './types';

export interface InputState {
  moveX: number; // -1..1 (strafe / steer)
  moveY: number; // -1..1 (forward +1 / back -1)
  gasPedal: number; // 0..1 mobile dedicated gas pedal
  brakePedal: number; // 0..1 mobile dedicated brake/reverse pedal
  driftHeld: boolean; // handbrake / drift
  sprint: boolean; // sprint / nitro boost
  jumpPressed: boolean;
  shootHeld: boolean;
  aimHeld: boolean;
  interactPressed: boolean;
  vehicleTogglePressed: boolean;
  reloadPressed: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
}

export interface GameActions {
  startMission: (missionId: number) => void;
  restartActiveMission: () => void;
  spawnGarageVehicle: (type: VehicleType) => void;
  selectWeapon: (id: WeaponId) => void;
  cycleWeapon: () => void;
  cycleCameraMode: () => CameraMode;
  applySettings: (settings: GameSettings) => void;
  syncProgress: (progress: PlayerProgress) => void;
  respawnPlayer: () => void;
}

export function createEmptyInput(): InputState {
  return {
    moveX: 0,
    moveY: 0,
    gasPedal: 0,
    brakePedal: 0,
    driftHeld: false,
    sprint: false,
    jumpPressed: false,
    shootHeld: false,
    aimHeld: false,
    interactPressed: false,
    vehicleTogglePressed: false,
    reloadPressed: false,
    lookDeltaX: 0,
    lookDeltaY: 0,
  };
}

export interface SceneCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onProgressUpdate: (progress: PlayerProgress) => void;
  onPauseToggle: () => void;
}
