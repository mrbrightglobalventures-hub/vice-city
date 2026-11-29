import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { GameScene } from './components/3d/GameScene';
import { GameHud } from './components/hud/GameHud';
import { MobileControls } from './components/hud/MobileControls';
import { GameMenus } from './components/menus/GameMenus';
import { assetRegistry } from './game/assetRegistry';
import { gameAudio } from './game/audio';
import {
  GameActions,
  InputState,
  createEmptyInput,
} from './game/engineBridge';
import {
  VEHICLE_SPECS,
  WEAPON_SPECS,
  loadProgress,
  loadSettings,
  resetProgress,
  saveProgress,
  saveSettings,
} from './game/storage';
import {
  GameSettings,
  HudSnapshot,
  HumanAppearance,
  MenuTab,
  PlayerProgress,
  ScreenMode,
  VehicleType,
  WeaponId,
} from './game/types';

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

const INITIAL_HUD: HudSnapshot = {
  health: 100,
  maxHealth: 100,
  armor: 50,
  maxArmor: 100,
  money: 1200,
  wantedLevel: 0,
  wantedCooldownRatio: 0,
  inVehicle: false,
  vehicleName: '',
  vehicleClass: 'car',
  vehicleHealth: 130,
  vehicleMaxHealth: 130,
  vehicleDrifting: false,
  speedKmh: 0,
  cameraMode: 'chase',
  weaponId: 'pistol',
  weaponName: 'Kestrel 9mm',
  ammoInMag: 12,
  magSize: 12,
  reserveAmmo: 96,
  reloading: false,
  aiming: false,
  district: 'Neon Strip',
  timeOfDayHours: 19.2,
  isRaining: false,
  interactionPrompt: 'Press E to Enter White Wedding Limousine',
  nearVehicleName: 'White Wedding Limousine',
  missionActiveId: 1,
  missionTitle: 'Street Introduction',
  missionObjective: 'Enter the White Wedding Limousine beside you.',
  missionProgressText: 'Enter the White Wedding Limousine beside you',
  missionDistanceM: 7,
  missionBanner: null,
  wastedBanner: false,
  playerX: 0,
  playerZ: 16,
  playerRotY: Math.PI,
  cameraYaw: Math.PI,
  blips: [],
  hitMarkerTimer: 0,
  damageFlashTimer: 0,
  effectiveQuality: 'high',
};

export default function App() {
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  const [screenMode, setScreenMode] = useState<ScreenMode>('loading');
  const [menuTab, setMenuTab] = useState<MenuTab>('pause');
  const [loadPct, setLoadPct] = useState(15);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    money: loadProgress().money,
    effectiveQuality: loadSettings().graphicsQuality,
  }));
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [limoGlbName, setLimoGlbName] = useState<string | null>(
    () => assetRegistry.getRecord('vehicle_limo')?.fileName ?? null,
  );
  const [glbToast, setGlbToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<InputState>(createEmptyInput());
  const actionsRef = useRef<GameActions | null>(null);
  const keysHeldRef = useRef<Set<string>>(new Set());
  const draggingLookRef = useRef(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    return assetRegistry.subscribe(() => {
      setLimoGlbName(assetRegistry.getRecord('vehicle_limo')?.fileName ?? null);
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setGlbToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setGlbToast(null), 4000);
  }, []);

  const handleLoadLimoGlb = useCallback(
    async (file: File) => {
      try {
        const rec = await assetRegistry.loadFromFile('vehicle_limo', file);
        showToast(`Loaded ${rec.fileName} · Scaled & aligned to y = 0`);
      } catch {
        showToast('Failed to parse .glb/.gltf file');
      }
    },
    [showToast],
  );

  useEffect(() => {
    gameAudio.setVolume(settings.masterVolume, settings.muted);
    const t1 = window.setTimeout(() => setLoadPct(62), 240);
    const t2 = window.setTimeout(() => setLoadPct(100), 580);
    const t3 = window.setTimeout(() => setScreenMode('playing'), 900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  useEffect(() => {
    const checkTouch = () => {
      const hasTouch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 860;
      setIsTouchDevice(hasTouch);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        const el = rootRef.current || document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        }
        const orientation = (screen as unknown as { orientation?: { lock?: (o: string) => Promise<void> } }).orientation;
        if (orientation && typeof orientation.lock === 'function') {
          try {
            await orientation.lock('landscape');
          } catch {
            // Orientation lock may not be permitted outside installed PWAs / certain browsers
          }
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by iframe sandbox policy
    }
  }, []);

  const recomputeMoveAxes = useCallback(() => {
    const keys = keysHeldRef.current;
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
    inputRef.current.moveX = x;
    inputRef.current.moveY = y;
    inputRef.current.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      gameAudio.unlock();
      if (e.code === 'Escape') {
        setScreenMode((prev) => {
          if (prev === 'playing') {
            setMenuTab('pause');
            if (document.pointerLockElement) document.exitPointerLock();
            return 'paused';
          }
          if (prev === 'paused') return 'playing';
          return prev;
        });
        return;
      }

      if (screenMode !== 'playing') return;

      keysHeldRef.current.add(e.code);
      recomputeMoveAxes();

      if (e.code === 'Space') {
        e.preventDefault();
        inputRef.current.jumpPressed = true;
        inputRef.current.driftHeld = true;
      } else if (e.code === 'KeyE') {
        inputRef.current.vehicleTogglePressed = true;
      } else if (e.code === 'KeyF') {
        inputRef.current.interactPressed = true;
      } else if (e.code === 'KeyR') {
        inputRef.current.reloadPressed = true;
      } else if (e.code === 'KeyC') {
        actionsRef.current?.cycleCameraMode();
      } else if (e.code === 'Digit1') {
        actionsRef.current?.selectWeapon('pistol');
      } else if (e.code === 'Digit2') {
        actionsRef.current?.selectWeapon('rifle');
      } else if (e.code === 'Digit3') {
        actionsRef.current?.selectWeapon('shotgun');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
      if (e.code === 'Space') {
        inputRef.current.driftHeld = false;
      }
      recomputeMoveAxes();
    };

    const onBlur = () => {
      keysHeldRef.current.clear();
      inputRef.current.moveX = 0;
      inputRef.current.moveY = 0;
      inputRef.current.gasPedal = 0;
      inputRef.current.brakePedal = 0;
      inputRef.current.driftHeld = false;
      inputRef.current.sprint = false;
      inputRef.current.shootHeld = false;
      inputRef.current.aimHeld = false;
      draggingLookRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [screenMode, recomputeMoveAxes]);

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (screenMode !== 'playing') return;
    gameAudio.unlock();
    if (e.button === 0) {
      draggingLookRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      inputRef.current.shootHeld = true;
    } else if (e.button === 2) {
      inputRef.current.aimHeld = true;
      draggingLookRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (screenMode !== 'playing') return;
    if (document.pointerLockElement) {
      inputRef.current.lookDeltaX += e.movementX;
      inputRef.current.lookDeltaY += e.movementY;
    } else if (draggingLookRef.current || e.buttons > 0) {
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      inputRef.current.lookDeltaX += dx;
      inputRef.current.lookDeltaY += dy;
    }
  };

  const handleCanvasMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button === 0) {
      inputRef.current.shootHeld = false;
      draggingLookRef.current = false;
    } else if (e.button === 2) {
      inputRef.current.aimHeld = false;
      draggingLookRef.current = false;
    }
  };

  const callbacks = useMemo(
    () => ({
      onHudUpdate: (snap: HudSnapshot) => setHud(snap),
      onProgressUpdate: (next: PlayerProgress) => setProgress(next),
      onPauseToggle: () => setScreenMode((m) => (m === 'playing' ? 'paused' : 'playing')),
    }),
    [],
  );

  const showTouchControls =
    settings.showTouchControls === 'always' ||
    (settings.showTouchControls === 'auto' && isTouchDevice);

  const handleUnlockVehicle = (type: VehicleType) => {
    const cost = VEHICLE_SPECS[type].unlockCost;
    if (progress.money < cost || progress.unlockedVehicles.includes(type)) return;
    const next: PlayerProgress = {
      ...progress,
      money: progress.money - cost,
      unlockedVehicles: [...progress.unlockedVehicles, type],
    };
    saveProgress(next);
    setProgress(next);
    actionsRef.current?.syncProgress(next);
  };

  const handleChangeVehicleColor = (type: VehicleType, color: string) => {
    const next: PlayerProgress = {
      ...progress,
      selectedVehicleColor: {
        ...progress.selectedVehicleColor,
        [type]: color,
      },
    };
    saveProgress(next);
    setProgress(next);
    actionsRef.current?.syncProgress(next);
  };

  const handleUpdateCharacter = (character: HumanAppearance) => {
    const next: PlayerProgress = {
      ...progress,
      character,
    };
    saveProgress(next);
    setProgress(next);
    actionsRef.current?.syncProgress(next);
  };

  const handleUnlockWeapon = (id: WeaponId) => {
    const cost = WEAPON_SPECS[id].unlockCost;
    if (progress.money < cost || progress.unlockedWeapons.includes(id)) return;
    const next: PlayerProgress = {
      ...progress,
      money: progress.money - cost,
      unlockedWeapons: [...progress.unlockedWeapons, id],
    };
    saveProgress(next);
    setProgress(next);
    actionsRef.current?.syncProgress(next);
    actionsRef.current?.selectWeapon(id);
  };

  const handleUpdateSettings = (next: GameSettings) => {
    saveSettings(next);
    setSettings(next);
    actionsRef.current?.applySettings(next);
  };

  const handleResetSave = () => {
    const fresh = resetProgress();
    setProgress(fresh);
    actionsRef.current?.syncProgress(fresh);
    actionsRef.current?.startMission(1);
  };

  const nearVehiclePrompt = Boolean(
    hud.nearVehicleName ||
      (hud.interactionPrompt && (hud.interactionPrompt.includes('Enter') || hud.interactionPrompt.includes('Ride'))),
  );
  const canInteractPrompt = Boolean(
    hud.interactionPrompt && !hud.interactionPrompt.includes('Enter') && !hud.interactionPrompt.includes('Ride'),
  );

  const activeQual = hud.effectiveQuality || settings.graphicsQuality;
  const canvasDpr: number | [number, number] = isSoftwareGl
    ? 1
    : activeQual === 'low'
      ? 1
      : activeQual === 'medium'
        ? [1, 1.35]
        : [1, 2];

  const handleDropGlb = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = Array.from(e.dataTransfer.files).find((f) =>
      /\.(glb|gltf)$/i.test(f.name),
    );
    if (file) {
      void handleLoadLimoGlb(file);
    }
  };

  return (
    <div
      ref={rootRef}
      className="relative w-screen h-screen overflow-hidden bg-neutral-950"
      onContextMenu={(e) => e.preventDefault()}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDropGlb}
    >
      {/* Full-Viewport 3D WebGL Canvas */}
      <div
        className="w-full h-full"
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
      >
        <Canvas
          shadows={!isSoftwareGl && activeQual !== 'low'}
          dpr={canvasDpr}
          camera={{ fov: 58, near: 0.2, far: 420, position: [0, 4.2, 23] }}
          gl={{
            antialias: !isSoftwareGl && activeQual !== 'low',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            const el = gl.domElement;
            el.addEventListener('webglcontextlost', (ev) => {
              ev.preventDefault();
              setContextLost(true);
            });
            el.addEventListener('webglcontextrestored', () => {
              setContextLost(false);
            });
          }}
        >
          <GameScene
            paused={screenMode !== 'playing'}
            isSoftwareGl={isSoftwareGl}
            inputRef={inputRef}
            actionsRef={actionsRef}
            initialProgress={progress}
            initialSettings={settings}
            callbacks={callbacks}
          />
        </Canvas>
      </div>

      {contextLost && (
        <div className="fixed inset-0 z-50 bg-neutral-950/95 flex flex-col items-center justify-center p-6 text-center">
          <h2 className="font-display text-2xl font-bold text-amber-400">
            Graphics Context Interrupted
          </h2>
          <p className="text-sm text-neutral-300 mt-2 max-w-md">
            Restoring 3D rendering context. If it does not resume automatically, reload the page.
          </p>
        </div>
      )}

      {/* Loading Screen */}
      {screenMode === 'loading' && (
        <div className="fixed inset-0 z-50 bg-neutral-950 flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full space-y-5">
            <div className="text-xs font-semibold tracking-widest text-cyan-400 uppercase">
              Open-World Action
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
              VICE CITY
              <span className="block text-amber-400 text-2xl sm:text-3xl mt-1">
                STREET DOMINION
              </span>
            </h1>
            <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${loadPct}%` }}
              />
            </div>
            <p className="text-xs text-neutral-400">
              Loading realistic characters, vehicles, neighborhoods &amp; traffic...
            </p>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD */}
      {screenMode === 'playing' && (
        <>
          <GameHud
            hud={hud}
            showTouchControls={showTouchControls}
            isFullscreen={isFullscreen}
            limoGlbName={limoGlbName}
            glbToast={glbToast}
            onLoadLimoGlb={(file) => void handleLoadLimoGlb(file)}
            onToggleFullscreen={handleToggleFullscreen}
            onCycleCamera={() => actionsRef.current?.cycleCameraMode()}
            onOpenMenu={() => {
              setMenuTab('pause');
              setScreenMode('paused');
            }}
            onCycleWeapon={() => actionsRef.current?.cycleWeapon()}
          />
          {showTouchControls && (
            <MobileControls
              inputRef={inputRef}
              inVehicle={hud.inVehicle}
              canInteract={canInteractPrompt}
              nearVehicle={nearVehiclePrompt}
              aiming={hud.aiming}
            />
          )}
        </>
      )}

      {/* Pause / Main / Missions / Garage / Character / Settings Menus */}
      <GameMenus
        screenMode={screenMode}
        activeTab={menuTab}
        setActiveTab={setMenuTab}
        progress={progress}
        settings={settings}
        activeMissionId={hud.missionActiveId}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onResume={() => {
          gameAudio.unlock();
          setScreenMode('playing');
        }}
        onRestartMission={() => actionsRef.current?.restartActiveMission()}
        onStartMission={(id) => actionsRef.current?.startMission(id)}
        onSpawnVehicle={(type) => actionsRef.current?.spawnGarageVehicle(type)}
        onUnlockVehicle={handleUnlockVehicle}
        onChangeVehicleColor={handleChangeVehicleColor}
        onUpdateCharacter={handleUpdateCharacter}
        onUnlockWeapon={handleUnlockWeapon}
        onSelectWeapon={(id) => actionsRef.current?.selectWeapon(id)}
        onUpdateSettings={handleUpdateSettings}
        onResetSave={handleResetSave}
        onReturnMainMenu={() => {
          setMenuTab('pause');
          setScreenMode('main_menu');
        }}
      />
    </div>
  );
}
