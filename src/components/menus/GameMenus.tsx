import React, { useEffect, useState } from 'react';
import {
  Bike,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ListChecks,
  Maximize2,
  Minimize2,
  Palette,
  Play,
  RotateCcw,
  Settings,
  Shield,
  SlidersHorizontal,
  Trash2,
  Truck,
  Upload,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ASSET_MANIFEST, AssetSlotId, assetRegistry } from '../../game/assetRegistry';
import { MISSIONS } from '../../game/missions';
import {
  PLAYER_CHARACTER_PRESETS,
  VEHICLE_SPECS,
  WEAPON_SPECS,
} from '../../game/storage';
import {
  GameSettings,
  GraphicsQuality,
  HumanAccessory,
  HumanAppearance,
  HumanBodyType,
  HumanHairStyle,
  HumanOutfitStyle,
  MenuTab,
  PlayerProgress,
  ScreenMode,
  TimeOfDayMode,
  VehicleClass,
  VehicleType,
  WeaponId,
  WeatherMode,
} from '../../game/types';

interface GameMenusProps {
  screenMode: ScreenMode;
  activeTab: MenuTab;
  setActiveTab: (tab: MenuTab) => void;
  progress: PlayerProgress;
  settings: GameSettings;
  activeMissionId: number | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onResume: () => void;
  onRestartMission: () => void;
  onStartMission: (id: number) => void;
  onSpawnVehicle: (type: VehicleType) => void;
  onUnlockVehicle: (type: VehicleType) => void;
  onChangeVehicleColor: (type: VehicleType, color: string) => void;
  onUpdateCharacter: (appearance: HumanAppearance) => void;
  onUnlockWeapon: (id: WeaponId) => void;
  onSelectWeapon: (id: WeaponId) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onResetSave: () => void;
  onReturnMainMenu: () => void;
}

const PAINT_SWATCHES = ['#dc2626', '#2563eb', '#06b6d4', '#f59e0b', '#10b981', '#18181b', '#f8fafc'];
const SKIN_SWATCHES = ['#3b2013', '#522f1d', '#6e4028', '#9c6644', '#c58c68', '#e5b293', '#f2cbb4'];
const HAIR_SWATCHES = ['#0f0f0f', '#271a12', '#5c3a21', '#a16207', '#7f1d1d', '#d6d3d1'];
const CLOTH_SWATCHES = ['#18181b', '#f8fafc', '#be123c', '#0284c7', '#1d4ed8', '#059669', '#d97706', '#7c3aed'];

const HAIR_OPTIONS: Array<{ id: HumanHairStyle; label: string }> = [
  { id: 'short_fade', label: 'Fade' },
  { id: 'buzz', label: 'Buzz' },
  { id: 'side_part', label: 'Side Part' },
  { id: 'curly_afro', label: 'Curly Afro' },
  { id: 'locs', label: 'Locs' },
  { id: 'braids', label: 'Braids' },
  { id: 'long_waves', label: 'Long Waves' },
  { id: 'sleek_bob', label: 'Sleek Bob' },
  { id: 'high_ponytail', label: 'Ponytail' },
];

const OUTFIT_OPTIONS: Array<{ id: HumanOutfitStyle; label: string }> = [
  { id: 'streetwear', label: 'Streetwear' },
  { id: 'casual_jeans', label: 'Jeans & Tee' },
  { id: 'luxury_jacket', label: 'Luxury Jacket' },
  { id: 'business_suit', label: 'Business Suit' },
  { id: 'summer_dress', label: 'Summer Dress' },
  { id: 'skirt_blouse', label: 'Skirt & Top' },
  { id: 'athleisure', label: 'Athleisure' },
];

const BODY_OPTIONS_FEMALE: Array<{ id: HumanBodyType; label: string }> = [
  { id: 'slim', label: 'Slim' },
  { id: 'athletic', label: 'Athletic' },
  { id: 'average', label: 'Average' },
  { id: 'curvy', label: 'Curvy' },
  { id: 'plus_size', label: 'Plus-Size' },
];

const BODY_OPTIONS_MALE: Array<{ id: HumanBodyType; label: string }> = [
  { id: 'slim', label: 'Slim' },
  { id: 'average', label: 'Average' },
  { id: 'athletic', label: 'Athletic' },
  { id: 'muscular', label: 'Muscular' },
  { id: 'plus_size', label: 'Broad' },
];

export const GameMenus: React.FC<GameMenusProps> = ({
  screenMode,
  activeTab,
  setActiveTab,
  progress,
  settings,
  activeMissionId,
  isFullscreen,
  onToggleFullscreen,
  onResume,
  onRestartMission,
  onStartMission,
  onSpawnVehicle,
  onUnlockVehicle,
  onChangeVehicleColor,
  onUpdateCharacter,
  onUnlockWeapon,
  onSelectWeapon,
  onUpdateSettings,
  onResetSave,
  onReturnMainMenu,
}) => {
  const [garageFilter, setGarageFilter] = useState<'all' | VehicleClass>('all');
  const [showAssetImporter, setShowAssetImporter] = useState(false);
  const [assetStatusMsg, setAssetStatusMsg] = useState<string | null>(null);
  const [assetVer, setAssetVer] = useState(0);

  useEffect(() => assetRegistry.subscribe(() => setAssetVer((v) => v + 1)), []);

  if (screenMode === 'playing' || screenMode === 'loading') return null;

  const isMainMenu = screenMode === 'main_menu';
  const char = progress.character;

  const navItems: Array<{ id: MenuTab; label: string; icon: React.ReactNode }> = [
    { id: 'pause', label: isMainMenu ? 'Overview' : 'Resume', icon: <Play className="w-4 h-4" /> },
    { id: 'missions', label: 'Missions', icon: <ListChecks className="w-4 h-4" /> },
    { id: 'garage', label: 'Garage', icon: <Car className="w-4 h-4" /> },
    { id: 'character', label: 'Character', icon: <Palette className="w-4 h-4" /> },
    { id: 'status', label: 'Status & Armory', icon: <User className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleGlbUpload = async (slot: AssetSlotId, file: File | undefined) => {
    if (!file) return;
    try {
      const rec = await assetRegistry.loadFromFile(slot, file);
      setAssetStatusMsg(`Loaded ${rec.fileName} into ${ASSET_MANIFEST[slot].label}`);
    } catch {
      setAssetStatusMsg('Could not parse .glb/.gltf file. Ensure it is a valid binary glTF.');
    }
  };

  void assetVer;

  return (
    <div className="fixed inset-0 z-30 bg-neutral-950/90 flex items-center justify-center p-2 sm:p-6">
      <div className="w-full max-w-4xl max-h-[94vh] bg-neutral-900 border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-white/10 bg-neutral-950/60">
          <div>
            <h1 className="font-display text-lg sm:text-2xl font-bold tracking-wide text-white">
              VICE CITY: <span className="text-amber-400">STREET DOMINION</span>
            </h1>
            <p className="text-xs text-neutral-400 mt-0.5">
              Cash <span className="font-mono-num text-emerald-400 font-semibold">${progress.money.toLocaleString()}</span>
              {' · '}
              Contracts {progress.completedMissions.length}/{MISSIONS.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="min-h-[44px] px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold text-xs flex items-center gap-1.5 transition-colors"
          >
            <X className="w-4 h-4" />
            <span>{isMainMenu ? 'Enter City' : 'Resume'}</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2 border-b border-white/10 overflow-x-auto touch-pan-x bg-neutral-900">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                activeTab === item.id
                  ? 'bg-cyan-500 text-neutral-950'
                  : 'bg-neutral-800/80 text-neutral-300 hover:bg-neutral-800 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto touch-pan-y p-4 sm:p-6">
          {activeTab === 'pause' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="space-y-3">
                <h2 className="font-display text-lg font-bold text-white">
                  {isMainMenu ? 'Ready for the Strip' : 'Game Paused'}
                </h2>
                <p className="text-sm text-neutral-300 leading-relaxed">
                  Explore four distinct districts — the Neon Strip, Westside Residential neighborhoods, Waterfront Beach villas, and Desert Outskirts. Drive modern cars, motorcycles, bicycles, and heavy trucks, customize your look, and complete city contracts.
                </p>

                <div className="pt-2 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={onResume}
                    className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    <span>{isMainMenu ? 'Play Now' : 'Resume Game'}</span>
                  </button>

                  {!isMainMenu && (
                    <button
                      type="button"
                      onClick={() => {
                        onRestartMission();
                        onResume();
                      }}
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Restart Mission</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onToggleFullscreen}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-cyan-300 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Landscape'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('character')}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Palette className="w-4 h-4 text-amber-400" />
                    <span>Customize Character</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Settings</span>
                  </button>

                  {!isMainMenu && (
                    <button
                      type="button"
                      onClick={onReturnMainMenu}
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-xl border border-white/15 hover:bg-neutral-800 text-neutral-300 font-semibold text-sm transition-colors"
                    >
                      Return to Main Menu
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-neutral-950/70 border border-white/10 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
                  Desktop &amp; Touch Controls
                </h3>
                <div className="grid grid-cols-2 gap-y-2 text-xs">
                  <span className="text-neutral-400">Move / Steer</span>
                  <span className="text-neutral-100 font-medium">WASD / Left Stick</span>
                  <span className="text-neutral-400">Gas / Reverse</span>
                  <span className="text-neutral-100 font-medium">W,S / GAS,REV Pedals</span>
                  <span className="text-neutral-400">Jump / Handbrake Drift</span>
                  <span className="text-neutral-100 font-medium">Space / DRIFT Button</span>
                  <span className="text-neutral-400">Sprint / Nitro Boost</span>
                  <span className="text-neutral-100 font-medium">Shift / Boost Icon</span>
                  <span className="text-neutral-400">Camera Rotate / Mode</span>
                  <span className="text-neutral-100 font-medium">Drag / C Key / Cam Icon</span>
                  <span className="text-neutral-400">Enter / Exit Ride</span>
                  <span className="text-neutral-100 font-medium">E / DRIVE, EXIT</span>
                  <span className="text-neutral-400">Repair / Safehouse</span>
                  <span className="text-neutral-100 font-medium">F / USE Button</span>
                  <span className="text-neutral-400">Shoot / Aim / Reload</span>
                  <span className="text-neutral-100 font-medium">Click,R / FIRE,AIM</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'missions' && (
            <div className="space-y-3">
              {MISSIONS.map((m) => {
                const done = progress.completedMissions.includes(m.id);
                const isActive = activeMissionId === m.id;
                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isActive
                        ? 'bg-amber-500/10 border-amber-500/40'
                        : 'bg-neutral-950/60 border-white/10'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-base text-white">
                          {m.id}. {m.title}
                        </span>
                        {done && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        {isActive && (
                          <span className="text-xs font-semibold text-amber-400">· Active</span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-400">{m.subtitle}</p>
                      <p className="text-sm text-neutral-200">{m.description}</p>
                      <p className="text-xs text-emerald-400 font-mono-num font-semibold">
                        Reward: ${m.rewardMoney.toLocaleString()}
                        {m.unlockVehicle ? ` · Unlocks ${VEHICLE_SPECS[m.unlockVehicle].name}` : ''}
                        {m.unlockWeapon ? ` · Unlocks ${WEAPON_SPECS[m.unlockWeapon].name}` : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onStartMission(m.id);
                        onResume();
                      }}
                      className="px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold text-xs whitespace-nowrap shrink-0 transition-colors"
                    >
                      {isActive ? 'Restart Contract' : done ? 'Replay' : 'Start Mission'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'garage' && (
            <div className="space-y-4">
              {/* Vehicle Category Filters */}
              <div className="flex flex-wrap gap-2">
                {([
                  { id: 'all', label: 'All Rides', icon: null },
                  { id: 'car', label: 'Cars & SUVs', icon: <Car className="w-3.5 h-3.5" /> },
                  { id: 'motorcycle', label: 'Motorcycles', icon: <Bike className="w-3.5 h-3.5" /> },
                  { id: 'bicycle', label: 'Bicycles', icon: <Bike className="w-3.5 h-3.5" /> },
                  { id: 'truck', label: 'Heavy Trucks', icon: <Truck className="w-3.5 h-3.5" /> },
                ] as const).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setGarageFilter(cat.id)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      garageFilter === cat.id
                        ? 'bg-amber-500 text-neutral-950'
                        : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                    }`}
                  >
                    {cat.icon}
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(Object.keys(VEHICLE_SPECS) as VehicleType[])
                  .filter((t) => t !== 'police')
                  .filter((t) => garageFilter === 'all' || VEHICLE_SPECS[t].vehicleClass === garageFilter)
                  .map((type) => {
                    const spec = VEHICLE_SPECS[type];
                    const unlocked = progress.unlockedVehicles.includes(type);
                    const currentColor = progress.selectedVehicleColor[type] || spec.defaultColor;
                    return (
                      <div
                        key={type}
                        className="p-4 rounded-xl bg-neutral-950/70 border border-white/10 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display font-bold text-base text-white">
                              {spec.name}
                            </h3>
                            <span className="text-[11px] text-cyan-400 font-medium">{spec.category}</span>
                          </div>
                          <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-neutral-300 font-mono-num">
                            <span>Top: {Math.round(spec.maxSpeed * 3.6)} km/h</span>
                            <span>Handling: {spec.turnSpeed.toFixed(1)}</span>
                            <span>{spec.length.toFixed(1)}m</span>
                          </div>

                          {unlocked && (
                            <div className="mt-3 flex items-center gap-2">
                              <span className="text-xs text-neutral-400">Paint:</span>
                              {PAINT_SWATCHES.map((swatch) => (
                                <button
                                  key={swatch}
                                  type="button"
                                  onClick={() => onChangeVehicleColor(type, swatch)}
                                  className={`w-5 h-5 rounded-full border-2 ${
                                    currentColor === swatch ? 'border-white scale-110' : 'border-transparent'
                                  }`}
                                  style={{ backgroundColor: swatch }}
                                  aria-label={`Select color ${swatch}`}
                                />
                              ))}
                            </div>
                          )}
                        </div>

                        {unlocked ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onSpawnVehicle(type);
                                onResume();
                              }}
                              className="flex-1 min-h-[42px] py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs transition-colors"
                            >
                              Deliver to Street
                            </button>
                            {type === 'limo' && (
                              <label className="cursor-pointer min-h-[42px] px-3 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-cyan-500/35 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 shrink-0">
                                <Upload className="w-3.5 h-3.5" />
                                <span>{assetRegistry.hasSlot('vehicle_limo') ? 'Swap GLB' : 'limo.glb'}</span>
                                <input
                                  type="file"
                                  accept=".glb,.gltf"
                                  className="hidden"
                                  onChange={(e) => handleGlbUpload('vehicle_limo', e.target.files?.[0])}
                                />
                              </label>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={progress.money < spec.unlockCost}
                            onClick={() => onUnlockVehicle(type)}
                            className="w-full min-h-[42px] py-2 px-3 rounded-lg bg-amber-500 disabled:bg-neutral-800 disabled:text-neutral-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs transition-colors"
                          >
                            Unlock (${spec.unlockCost.toLocaleString()})
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {activeTab === 'character' && (
            <div className="space-y-5">
              {/* Quick Realistic Presets */}
              <div className="space-y-2">
                <h2 className="font-display text-base font-bold text-white">Character Presets</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {PLAYER_CHARACTER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateCharacter(structuredClone(preset.appearance))}
                      className="p-3 rounded-xl bg-neutral-950/70 hover:bg-neutral-800 border border-white/10 text-left transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-6 h-6 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: preset.appearance.skinTone }}
                        />
                        <div>
                          <div className="text-xs font-bold text-white">{preset.label}</div>
                          <div className="text-[11px] text-neutral-400">{preset.subtitle}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Fine-Grained Customization */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-white/10">
                <div className="space-y-4">
                  {/* Gender */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                      Gender
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['female', 'male'] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() =>
                            onUpdateCharacter({
                              ...char,
                              gender: g,
                              bodyType: g === 'female' ? 'curvy' : 'athletic',
                              hairStyle: g === 'female' ? 'long_waves' : 'short_fade',
                              shoeStyle: g === 'female' ? 'heels' : 'sneakers',
                              heightScale: g === 'female' ? 0.96 : 1.02,
                            })
                          }
                          className={`min-h-[40px] rounded-lg text-xs font-semibold capitalize ${
                            char.gender === g
                              ? 'bg-cyan-500 text-neutral-950'
                              : 'bg-neutral-800 text-neutral-300'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Body Type */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                      Body Build
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {(char.gender === 'female' ? BODY_OPTIONS_FEMALE : BODY_OPTIONS_MALE).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onUpdateCharacter({ ...char, bodyType: b.id })}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold ${
                            char.bodyType === b.id
                              ? 'bg-amber-500 text-neutral-950'
                              : 'bg-neutral-800 text-neutral-300'
                          }`}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Skin Tone */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                      Skin Tone
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_SWATCHES.map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() => onUpdateCharacter({ ...char, skinTone: tone })}
                          className={`w-8 h-8 rounded-full border-2 ${
                            char.skinTone === tone ? 'border-cyan-400 scale-110' : 'border-white/20'
                          }`}
                          style={{ backgroundColor: tone }}
                          aria-label={`Skin tone ${tone}`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Hair Style & Color */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                      Hairstyle &amp; Color
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {HAIR_OPTIONS.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => onUpdateCharacter({ ...char, hairStyle: h.id })}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                            char.hairStyle === h.id
                              ? 'bg-cyan-500 text-neutral-950'
                              : 'bg-neutral-800 text-neutral-300'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1.5">
                      {HAIR_SWATCHES.map((hc) => (
                        <button
                          key={hc}
                          type="button"
                          onClick={() => onUpdateCharacter({ ...char, hairColor: hc })}
                          className={`w-6 h-6 rounded-full border-2 ${
                            char.hairColor === hc ? 'border-white scale-110' : 'border-white/15'
                          }`}
                          style={{ backgroundColor: hc }}
                          aria-label={`Hair color ${hc}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Outfit Style */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                      Outfit Style
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {OUTFIT_OPTIONS.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => onUpdateCharacter({ ...char, outfitStyle: o.id })}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                            char.outfitStyle === o.id
                              ? 'bg-amber-500 text-neutral-950'
                              : 'bg-neutral-800 text-neutral-300'
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Top & Bottom Colors */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                      Top Color
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {CLOTH_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => onUpdateCharacter({ ...char, topColor: c })}
                          className={`w-6 h-6 rounded-full border-2 ${
                            char.topColor === c ? 'border-white scale-110' : 'border-white/15'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Top color ${c}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                      Bottom / Pants Color
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {CLOTH_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => onUpdateCharacter({ ...char, bottomColor: c })}
                          className={`w-6 h-6 rounded-full border-2 ${
                            char.bottomColor === c ? 'border-white scale-110' : 'border-white/15'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Bottom color ${c}`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Footwear & Accessories */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                        Footwear
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {(['sneakers', 'heels', 'dress'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => onUpdateCharacter({ ...char, shoeStyle: st })}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                              char.shoeStyle === st
                                ? 'bg-cyan-500 text-neutral-950'
                                : 'bg-neutral-800 text-neutral-300'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-neutral-300 uppercase tracking-wider block">
                        Accessory
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {([
                          { id: 'none', label: 'None' },
                          { id: 'sunglasses', label: 'Shades' },
                          { id: 'watch_chain', label: 'Chain' },
                          { id: 'cap', label: 'Cap' },
                        ] as Array<{ id: HumanAccessory; label: string }>).map((acc) => (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => onUpdateCharacter({ ...char, accessory: acc.id })}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                              char.accessory === acc.id
                                ? 'bg-cyan-500 text-neutral-950'
                                : 'bg-neutral-800 text-neutral-300'
                            }`}
                          >
                            {acc.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'status' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-neutral-950/70 border border-white/10 rounded-xl p-4 space-y-3">
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-cyan-400" />
                  <span>Dominion Career Record</span>
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Current Cash</span>
                    <span className="font-mono-num text-emerald-400 font-bold">
                      ${progress.money.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Lifetime Earnings</span>
                    <span className="font-mono-num text-white">
                      ${progress.stats.totalEarnings.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Missions Completed</span>
                    <span className="font-mono-num text-white">
                      {progress.completedMissions.length} / {MISSIONS.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Hostiles Defeated</span>
                    <span className="font-mono-num text-white">
                      {progress.stats.enemiesDefeated}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Vehicles Driven</span>
                    <span className="font-mono-num text-white">
                      {progress.stats.vehiclesDriven}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Peak Wanted Level</span>
                    <span className="font-mono-num text-amber-400">
                      {progress.stats.highestWanted} Stars
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-white">Armory Loadout</h3>
                {(Object.keys(WEAPON_SPECS) as WeaponId[]).map((wId) => {
                  const w = WEAPON_SPECS[wId];
                  const unlocked = progress.unlockedWeapons.includes(wId);
                  return (
                    <div
                      key={wId}
                      className="p-3.5 rounded-xl bg-neutral-950/70 border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold text-sm text-white">{w.name}</div>
                        <div className="text-xs text-neutral-400">
                          {w.category} · DMG {w.damage * w.pellets} · Mag {w.magSize}
                        </div>
                      </div>
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectWeapon(wId);
                            onResume();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold text-xs"
                        >
                          Equip
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={progress.money < w.unlockCost}
                          onClick={() => onUnlockWeapon(wId)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 disabled:bg-neutral-800 disabled:text-neutral-500 text-neutral-950 font-bold text-xs"
                        >
                          Buy (${w.unlockCost})
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-5 max-w-2xl">
              {/* Fullscreen & Landscape */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-neutral-950/70 border border-white/10">
                <div>
                  <div className="text-sm font-semibold text-white">Display Mode</div>
                  <div className="text-xs text-neutral-400">Fullscreen with landscape lock on supported phones</div>
                </div>
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className="min-h-[44px] px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-neutral-950 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  <span>{isFullscreen ? 'Exit Fullscreen' : 'Go Fullscreen'}</span>
                </button>
              </div>

              {/* Audio */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-white">Master Volume</label>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-neutral-800 text-xs font-semibold text-neutral-200 flex items-center gap-1.5"
                  >
                    {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{settings.muted ? 'Muted' : 'Active'}</span>
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, masterVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>

              {/* Camera Sensitivity */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-white">Camera Sensitivity</label>
                  <span className="font-mono-num text-xs text-cyan-400">
                    {settings.cameraSensitivity.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={settings.cameraSensitivity}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, cameraSensitivity: parseFloat(e.target.value) })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>

              {/* Graphics Quality & Auto-Optimize */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-white">Graphics Quality</label>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, autoAdaptQuality: !settings.autoAdaptQuality })
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                      settings.autoAdaptQuality
                        ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                        : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    Auto-Optimize FPS: {settings.autoAdaptQuality ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, graphicsQuality: q })}
                      className={`min-h-[44px] py-2 rounded-lg text-xs font-semibold capitalize ${
                        settings.graphicsQuality === q
                          ? 'bg-cyan-500 text-neutral-950'
                          : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time of Day */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-white block">Time of Day</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['auto', 'day', 'sunset', 'night'] as TimeOfDayMode[]).map((tod) => (
                    <button
                      key={tod}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, timeOfDayMode: tod })}
                      className={`min-h-[44px] py-2 rounded-lg text-xs font-semibold capitalize ${
                        settings.timeOfDayMode === tod
                          ? 'bg-amber-500 text-neutral-950'
                          : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {tod}
                    </button>
                  ))}
                </div>
              </div>

              {/* Weather Mode */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-white block">Weather &amp; Reflections</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['auto', 'clear', 'rain'] as WeatherMode[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, weatherMode: w })}
                      className={`min-h-[44px] py-2 rounded-lg text-xs font-semibold capitalize ${
                        settings.weatherMode === w
                          ? 'bg-sky-400 text-neutral-950'
                          : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              {/* Touch Controls */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-white block">
                  On-Screen Touch Controls
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['auto', 'always', 'off'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, showTouchControls: mode })}
                      className={`min-h-[44px] py-2 rounded-lg text-xs font-semibold capitalize ${
                        settings.showTouchControls === mode
                          ? 'bg-cyan-500 text-neutral-950'
                          : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom 3D Models (GLB) Importer */}
              <div className="rounded-xl bg-neutral-950/70 border border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowAssetImporter((v) => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left text-xs font-semibold text-neutral-200 hover:bg-neutral-900"
                >
                  <span>Custom 3D Models (.GLB / .GLTF Runtime Loader)</span>
                  {showAssetImporter ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showAssetImporter && (
                  <div className="px-4 pb-4 space-y-2.5 border-t border-white/10 pt-3">
                    <p className="text-[11px] text-neutral-400">
                      Load your own licensed .glb models (humans, cars, trucks, bikes, buildings) directly into the live 3D city. Models are auto-scaled and rigged with Draco support.
                    </p>
                    {assetStatusMsg && (
                      <div className="text-[11px] text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded-lg px-2.5 py-1.5">
                        {assetStatusMsg}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(Object.keys(ASSET_MANIFEST) as AssetSlotId[]).map((slotId) => {
                        const spec = ASSET_MANIFEST[slotId];
                        const rec = assetRegistry.getRecord(slotId);
                        return (
                          <div
                            key={slotId}
                            className="p-2.5 rounded-lg bg-neutral-900 border border-white/10 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">
                                {spec.label}
                              </div>
                              <div className="text-[10px] text-neutral-400 truncate">
                                {rec ? `Loaded: ${rec.fileName}` : 'Built-in procedural 3D'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <label className="cursor-pointer px-2.5 py-1.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-cyan-300 text-[11px] font-semibold flex items-center gap-1">
                                <Upload className="w-3 h-3" />
                                <span>GLB</span>
                                <input
                                  type="file"
                                  accept=".glb,.gltf"
                                  className="hidden"
                                  onChange={(e) => handleGlbUpload(slotId, e.target.files?.[0])}
                                />
                              </label>
                              {rec && (
                                <button
                                  type="button"
                                  onClick={() => assetRegistry.clearSlot(slotId)}
                                  className="p-1.5 rounded-md bg-rose-950/50 text-rose-400 hover:bg-rose-900/50"
                                  aria-label={`Clear ${spec.label}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Reset Progress */}
              <div className="pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={onResetSave}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-300 text-xs font-semibold transition-colors"
                >
                  Reset Saved Progress
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
