import React from 'react';
import {
  Bike,
  CloudRain,
  Crosshair,
  Gauge,
  Heart,
  Maximize2,
  Menu,
  Minimize2,
  Shield,
  Star,
  Target,
  Truck,
  Upload,
  Video,
  Wrench,
} from 'lucide-react';
import { HudSnapshot } from '../../game/types';
import { MiniMap } from './MiniMap';

interface GameHudProps {
  hud: HudSnapshot;
  showTouchControls: boolean;
  isFullscreen: boolean;
  limoGlbName: string | null;
  glbToast: string | null;
  onLoadLimoGlb: (file: File) => void;
  onToggleFullscreen: () => void;
  onCycleCamera: () => void;
  onOpenMenu: () => void;
  onCycleWeapon: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  showTouchControls,
  isFullscreen,
  limoGlbName,
  glbToast,
  onLoadLimoGlb,
  onToggleFullscreen,
  onCycleCamera,
  onOpenMenu,
  onCycleWeapon,
}) => {
  const healthPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const armorPct = Math.max(0, Math.min(100, (hud.armor / hud.maxArmor) * 100));
  const vehHpPct =
    hud.inVehicle && hud.vehicleMaxHealth > 0
      ? Math.max(0, Math.min(100, (hud.vehicleHealth / hud.vehicleMaxHealth) * 100))
      : 100;

  const hoursInt = Math.floor(hud.timeOfDayHours) % 24;
  const minsInt = Math.floor((hud.timeOfDayHours % 1) * 60);
  const timeFormatted = `${String(hoursInt).padStart(2, '0')}:${String(minsInt).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {hud.damageFlashTimer > 0 && (
        <div
          className="fixed inset-0 pointer-events-none border-8 border-rose-600/70 bg-rose-950/20"
          aria-hidden="true"
        />
      )}

      {!hud.inVehicle && !hud.wastedBanner && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
          <div
            className={`w-4 h-4 rounded-full border transition-transform ${
              hud.aiming ? 'scale-75 border-amber-400' : 'scale-100 border-white/60'
            }`}
          />
          <div className="absolute w-1 h-1 rounded-full bg-white" />
          {hud.hitMarkerTimer > 0 && (
            <Crosshair className="absolute w-6 h-6 text-rose-500 rotate-45" />
          )}
        </div>
      )}

      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Circular Mini-Map */}
        <div className="shrink-0">
          <MiniMap
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            playerRotY={hud.playerRotY}
            cameraYaw={hud.cameraYaw}
            district={hud.district}
            blips={hud.blips}
          />
        </div>

        {/* Top-Center: Mission Objective */}
        <div className="hidden md:flex flex-col items-center max-w-md bg-neutral-950/80 border border-white/10 rounded-lg px-4 py-2 text-center shadow-lg">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
            <Target className="w-3.5 h-3.5" />
            <span>{hud.missionTitle}</span>
            {hud.missionActiveId !== null && (
              <>
                <span className="text-neutral-500">·</span>
                <span className="font-mono-num text-neutral-300">{hud.missionDistanceM}m</span>
              </>
            )}
          </div>
          <p className="text-sm font-semibold text-white mt-0.5 leading-snug">
            {hud.missionObjective}
          </p>
          {hud.missionProgressText && (
            <p className="text-xs text-cyan-300 mt-0.5">{hud.missionProgressText}</p>
          )}
        </div>

        {/* Top-Right: Money, Stars, Camera, Fullscreen, Menu */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="bg-neutral-950/85 border border-white/10 rounded-lg px-2.5 sm:px-3 py-1.5 flex items-center gap-2 sm:gap-3 min-h-[44px]">
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-neutral-400 font-mono-num">
                {hud.isRaining && <CloudRain className="w-3.5 h-3.5 text-sky-400" />}
                <span>{timeFormatted}</span>
              </div>
              <span className="hidden sm:inline text-neutral-700">|</span>
              <span className="font-mono-num text-sm sm:text-lg font-bold text-emerald-400">
                ${hud.money.toLocaleString()}
              </span>
            </div>

            {hud.inVehicle && (
              <button
                type="button"
                onClick={onCycleCamera}
                className="pointer-events-auto min-w-[44px] min-h-[44px] px-2.5 rounded-lg bg-neutral-950/85 hover:bg-neutral-800 border border-white/15 text-neutral-100 flex items-center justify-center gap-1 text-xs font-semibold transition-colors"
                title="Cycle camera (C)"
                aria-label="Switch driving camera"
              >
                <Video className="w-4 h-4 text-cyan-400" />
                <span className="hidden sm:inline capitalize">{hud.cameraMode}</span>
              </button>
            )}

            <label
              className={`pointer-events-auto cursor-pointer min-h-[44px] px-2.5 sm:px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                limoGlbName
                  ? 'bg-emerald-950/85 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/80'
                  : 'bg-neutral-950/85 border-cyan-400/40 text-cyan-300 hover:bg-neutral-800'
              }`}
              title={limoGlbName ? `Active: ${limoGlbName} (click to replace)` : 'Load limo.glb model'}
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {limoGlbName ? 'limo.glb' : 'Load limo.glb'}
              </span>
              <input
                type="file"
                accept=".glb,.gltf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onLoadLimoGlb(file);
                  e.target.value = '';
                }}
              />
            </label>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="pointer-events-auto min-w-[44px] min-h-[44px] px-2.5 rounded-lg bg-neutral-950/85 hover:bg-neutral-800 border border-white/15 text-neutral-100 flex items-center justify-center transition-colors"
              title="Toggle fullscreen"
              aria-label="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenMenu}
              className="pointer-events-auto min-w-[44px] min-h-[44px] px-3 rounded-lg bg-neutral-950/85 hover:bg-neutral-800 border border-white/15 text-neutral-100 flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors"
              aria-label="Open pause menu"
            >
              <Menu className="w-4 h-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>

          {glbToast && (
            <div className="bg-neutral-950/90 border border-emerald-400/40 rounded-lg px-3 py-1.5 text-xs font-medium text-emerald-300 shadow-lg">
              {glbToast}
            </div>
          )}

          {/* 5-Star Wanted Level */}
          <div className="flex items-center gap-2 bg-neutral-950/80 border border-white/10 rounded-lg px-2.5 py-1">
            <div className="flex items-center gap-0.5 sm:gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                    star <= hud.wantedLevel
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-neutral-700'
                  }`}
                />
              ))}
            </div>
            {hud.wantedLevel > 0 && hud.wantedCooldownRatio > 0 && (
              <div className="w-14 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all"
                  style={{ width: `${Math.round(hud.wantedCooldownRatio * 100)}%` }}
                />
              </div>
            )}
          </div>

          {/* Weapon Switcher */}
          {!hud.inVehicle && (
            <button
              type="button"
              onClick={onCycleWeapon}
              className="pointer-events-auto min-h-[44px] bg-neutral-950/85 hover:bg-neutral-900 border border-white/10 rounded-lg px-3 py-1.5 flex items-center gap-3 text-left transition-colors"
              title="Switch weapon (1, 2, 3)"
            >
              <div>
                <div className="text-xs font-semibold text-neutral-100">{hud.weaponName}</div>
                <div className="font-mono-num text-xs text-amber-400">
                  {hud.reloading
                    ? 'RELOADING...'
                    : `${hud.ammoInMag} / ${hud.reserveAmmo}`}
                </div>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Compact Mission Banner */}
      <div className="md:hidden self-center bg-neutral-950/80 border border-white/10 rounded-lg px-3 py-1 text-center max-w-xs -mt-1">
        <div className="text-[11px] font-semibold text-amber-400">
          {hud.missionTitle} {hud.missionActiveId !== null ? `· ${hud.missionDistanceM}m` : ''}
        </div>
        <div className="text-xs text-neutral-100 truncate">{hud.missionObjective}</div>
      </div>

      {/* Mission Banner */}
      {hud.missionBanner && (
        <div className="self-center my-auto bg-neutral-950/90 border border-amber-500/40 rounded-xl px-6 py-4 text-center shadow-2xl max-w-md">
          <div className="font-display text-lg sm:text-xl font-bold text-amber-400">
            {hud.missionBanner.title}
          </div>
          <div className="text-sm text-neutral-200 mt-1">{hud.missionBanner.subtitle}</div>
          {hud.missionBanner.reward !== undefined && (
            <div className="font-mono-num text-lg font-bold text-emerald-400 mt-2">
              +${hud.missionBanner.reward.toLocaleString()}
            </div>
          )}
        </div>
      )}

      {/* Knocked Out Overlay */}
      {hud.wastedBanner && (
        <div className="self-center my-auto bg-neutral-950/95 border border-rose-500/50 rounded-xl px-8 py-5 text-center shadow-2xl">
          <div className="font-display text-3xl font-bold text-rose-500 tracking-wider">
            KNOCKED OUT
          </div>
          <p className="text-xs text-neutral-300 mt-1">Respawning at Central Hospital...</p>
        </div>
      )}

      {/* Interaction Prompt */}
      {hud.interactionPrompt && (
        <div className="self-center mb-1 bg-neutral-950/90 border border-cyan-400/50 rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold text-cyan-200 shadow-lg">
          {hud.interactionPrompt}
        </div>
      )}

      {/* BOTTOM BAR */}
      <div
        className={`flex items-end justify-between gap-3 ${
          showTouchControls ? 'pb-36 sm:pb-34' : ''
        }`}
      >
        {/* Health & Armor */}
        <div className="bg-neutral-950/80 border border-white/10 rounded-lg p-2 sm:p-2.5 w-38 sm:w-52 space-y-1.5">
          <div className="flex items-center gap-2">
            <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <div className="flex-1 h-2 bg-neutral-800 rounded-full overflow-hidden">
              <div className="h-full bg-rose-500 transition-all" style={{ width: `${healthPct}%` }} />
            </div>
            <span className="font-mono-num text-[11px] text-neutral-200 w-7 text-right">
              {hud.health}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <div className="flex-1 h-2 bg-neutral-800 rounded-full overflow-hidden">
              <div className="h-full bg-sky-400 transition-all" style={{ width: `${armorPct}%` }} />
            </div>
            <span className="font-mono-num text-[11px] text-neutral-200 w-7 text-right">
              {hud.armor}
            </span>
          </div>
        </div>

        {/* Desktop Controls Helper */}
        {!showTouchControls && (
          <div className="hidden lg:flex items-center gap-3 bg-neutral-950/75 border border-white/10 rounded-lg px-3.5 py-1.5 text-[11px] text-neutral-300">
            <span>WASD Move/Drive</span>
            <span className="text-neutral-600">·</span>
            <span>Space Jump/Drift</span>
            <span className="text-neutral-600">·</span>
            <span>E Enter/Exit</span>
            <span className="text-neutral-600">·</span>
            <span>C Camera</span>
            <span className="text-neutral-600">·</span>
            <span>Click Shoot · R Reload</span>
          </div>
        )}

        {/* Speedometer & Vehicle Condition while Driving / Riding */}
        {hud.inVehicle ? (
          <div className="bg-neutral-950/85 border border-amber-500/30 rounded-lg px-3 py-2 flex items-center gap-3">
            {hud.vehicleClass === 'bicycle' || hud.vehicleClass === 'motorcycle' ? (
              <Bike className="w-5 h-5 text-cyan-400 shrink-0" />
            ) : hud.vehicleClass === 'truck' ? (
              <Truck className="w-5 h-5 text-amber-400 shrink-0" />
            ) : (
              <Gauge className="w-5 h-5 text-amber-400 shrink-0" />
            )}
            <div className="text-right space-y-1">
              <div className="flex items-center justify-end gap-2">
                {hud.vehicleDrifting && (
                  <span className="text-[10px] font-bold text-amber-400 tracking-wider">
                    DRIFT
                  </span>
                )}
                <span className="text-[11px] text-neutral-400 font-medium">{hud.vehicleName}</span>
              </div>
              <div className="font-mono-num text-lg sm:text-xl font-bold text-white leading-none">
                {hud.speedKmh} <span className="text-xs font-normal text-amber-400">KM/H</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Wrench className="w-3 h-3 text-neutral-400" />
                <div className="w-20 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      vehHpPct > 55 ? 'bg-emerald-400' : vehHpPct > 28 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${vehHpPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-2" />
        )}
      </div>
    </div>
  );
};
