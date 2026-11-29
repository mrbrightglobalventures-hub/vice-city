import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  Car,
  Crosshair,
  Flame,
  Hand,
  LogOut,
  RotateCw,
  Zap,
} from 'lucide-react';
import { InputState } from '../../game/engineBridge';

interface MobileControlsProps {
  inputRef: React.MutableRefObject<InputState>;
  inVehicle: boolean;
  canInteract: boolean;
  nearVehicle: boolean;
  aiming: boolean;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  inputRef,
  inVehicle,
  canInteract,
  nearVehicle,
  aiming,
}) => {
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const stickTouchIdRef = useRef<number | null>(null);
  const lookTouchIdRef = useRef<number | null>(null);
  const lastLookPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sprintToggle, setSprintToggle] = useState(false);

  const MAX_RADIUS = 44;

  const updateStick = (clientX: number, clientY: number) => {
    const base = stickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });
    // Apply slight 10% deadzone for crisp control
    const nx = dx / MAX_RADIUS;
    const ny = -dy / MAX_RADIUS;
    inputRef.current.moveX = Math.abs(nx) < 0.1 ? 0 : nx;
    inputRef.current.moveY = Math.abs(ny) < 0.1 ? 0 : ny;
  };

  const handleStickStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (stickTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    stickTouchIdRef.current = touch.identifier;
    updateStick(touch.clientX, touch.clientY);
  };

  const handleStickMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === stickTouchIdRef.current) {
        updateStick(t.clientX, t.clientY);
      }
    }
  };

  const handleStickEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === stickTouchIdRef.current) {
        stickTouchIdRef.current = null;
        setKnobOffset({ x: 0, y: 0 });
        inputRef.current.moveX = 0;
        inputRef.current.moveY = 0;
      }
    }
  };

  // Touch camera swipe area
  const handleLookStart = (e: React.TouchEvent) => {
    if (lookTouchIdRef.current !== null) return;
    const t = e.changedTouches[0];
    lookTouchIdRef.current = t.identifier;
    lastLookPosRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleLookMove = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchIdRef.current) {
        const dx = t.clientX - lastLookPosRef.current.x;
        const dy = t.clientY - lastLookPosRef.current.y;
        lastLookPosRef.current = { x: t.clientX, y: t.clientY };
        inputRef.current.lookDeltaX += dx * 1.45;
        inputRef.current.lookDeltaY += dy * 1.15;
      }
    }
  };

  const handleLookEnd = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchIdRef.current) {
        lookTouchIdRef.current = null;
      }
    }
  };

  const lastTouchTapRef = useRef<number>(0);

  const handleTap = (e: React.SyntheticEvent, fn: () => void, isTouch: boolean) => {
    e.stopPropagation();
    const now = performance.now();
    if (isTouch) {
      lastTouchTapRef.current = now;
      fn();
      return;
    }
    if (now - lastTouchTapRef.current < 450) {
      return;
    }
    fn();
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-10">
      {/* Camera Swipe Zone: upper-middle & right open area, keeping HUD & buttons clear */}
      <div
        className="absolute left-36 right-0 top-24 bottom-40 pointer-events-auto touch-none"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        onTouchCancel={handleLookEnd}
      />

      {/* Bottom-Left Virtual Joystick (Walk/Run or Vehicle Steering) */}
      <div
        ref={stickBaseRef}
        onTouchStart={handleStickStart}
        onTouchMove={handleStickMove}
        onTouchEnd={handleStickEnd}
        onTouchCancel={handleStickEnd}
        className="absolute bottom-5 left-4 sm:left-6 w-32 h-32 rounded-full bg-neutral-950/60 border-2 border-white/25 flex items-center justify-center pointer-events-auto touch-none"
      >
        <div className="absolute inset-3 rounded-full border border-white/10 pointer-events-none" />
        <div
          className="w-13 h-13 rounded-full bg-cyan-400/85 border-2 border-white shadow-lg"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
        <span className="absolute -top-5 text-[10px] font-semibold tracking-wider text-neutral-300 uppercase pointer-events-none">
          {inVehicle ? 'Steer' : 'Move'}
        </span>
      </div>

      {/* Bottom-Right Thumb Controls */}
      {inVehicle ? (
        /* VEHICLE CONTROLS CLUSTER */
        <div className="absolute bottom-4 right-4 sm:right-6 flex flex-col items-end gap-2.5 pointer-events-auto">
          <div className="flex items-center gap-2.5">
            {canInteract && (
              <button
                type="button"
                onTouchStart={(e) => handleTap(e, () => { inputRef.current.interactPressed = true; }, true)}
                onClick={(e) => handleTap(e, () => { inputRef.current.interactPressed = true; }, false)}
                className="min-w-[48px] min-h-[48px] px-3 rounded-xl bg-emerald-500/90 active:scale-95 text-neutral-950 font-bold text-xs flex items-center gap-1.5 border border-white/40 shadow-lg"
                aria-label="Interact or Repair"
              >
                <Hand className="w-4 h-4" />
                <span>USE</span>
              </button>
            )}

            <button
              type="button"
              onTouchStart={(e) => handleTap(e, () => { inputRef.current.vehicleTogglePressed = true; }, true)}
              onClick={(e) => handleTap(e, () => { inputRef.current.vehicleTogglePressed = true; }, false)}
              className="min-w-[48px] min-h-[48px] px-3 rounded-xl bg-neutral-900/85 active:scale-95 text-amber-400 font-bold text-xs flex items-center gap-1.5 border border-amber-400/40 shadow-lg"
              aria-label="Exit vehicle"
            >
              <LogOut className="w-4 h-4" />
              <span>EXIT</span>
            </button>

            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                lastTouchTapRef.current = performance.now();
                inputRef.current.sprint = true;
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                inputRef.current.sprint = false;
              }}
              onTouchCancel={() => {
                inputRef.current.sprint = false;
              }}
              onMouseDown={() => {
                if (performance.now() - lastTouchTapRef.current < 450) return;
                inputRef.current.sprint = true;
              }}
              onMouseUp={() => {
                inputRef.current.sprint = false;
              }}
              className="min-w-[48px] min-h-[48px] rounded-xl bg-cyan-500/85 active:scale-95 text-neutral-950 font-bold text-xs flex items-center justify-center border border-white/40 shadow-lg"
              aria-label="Turbo boost"
            >
              <Flame className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-end gap-2.5">
            {/* DRIFT / HANDBRAKE */}
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                lastTouchTapRef.current = performance.now();
                inputRef.current.driftHeld = true;
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                inputRef.current.driftHeld = false;
              }}
              onTouchCancel={() => {
                inputRef.current.driftHeld = false;
              }}
              onMouseDown={() => {
                if (performance.now() - lastTouchTapRef.current < 450) return;
                inputRef.current.driftHeld = true;
              }}
              onMouseUp={() => {
                inputRef.current.driftHeld = false;
              }}
              className="w-13 h-13 rounded-xl bg-amber-500/90 active:scale-95 text-neutral-950 font-display font-bold text-[11px] flex items-center justify-center border border-white/40 shadow-lg"
              aria-label="Drift handbrake"
            >
              DRIFT
            </button>

            {/* BRAKE / REVERSE PEDAL */}
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                lastTouchTapRef.current = performance.now();
                inputRef.current.brakePedal = 1;
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                inputRef.current.brakePedal = 0;
              }}
              onTouchCancel={() => {
                inputRef.current.brakePedal = 0;
              }}
              onMouseDown={() => {
                if (performance.now() - lastTouchTapRef.current < 450) return;
                inputRef.current.brakePedal = 1;
              }}
              onMouseUp={() => {
                inputRef.current.brakePedal = 0;
              }}
              className="w-14 h-14 rounded-xl bg-rose-600/90 active:scale-95 text-white font-display font-bold text-[11px] flex items-center justify-center border border-white/40 shadow-lg"
              aria-label="Brake or Reverse"
            >
              REV
            </button>

            {/* GAS PEDAL */}
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                lastTouchTapRef.current = performance.now();
                inputRef.current.gasPedal = 1;
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                inputRef.current.gasPedal = 0;
              }}
              onTouchCancel={() => {
                inputRef.current.gasPedal = 0;
              }}
              onMouseDown={() => {
                if (performance.now() - lastTouchTapRef.current < 450) return;
                inputRef.current.gasPedal = 1;
              }}
              onMouseUp={() => {
                inputRef.current.gasPedal = 0;
              }}
              className="w-16 h-18 rounded-xl bg-emerald-500/95 active:scale-95 text-neutral-950 font-display font-bold text-xs flex items-center justify-center border-2 border-white/50 shadow-lg"
              aria-label="Accelerate"
            >
              GAS
            </button>
          </div>
        </div>
      ) : (
        /* ON-FOOT COMBAT & MOVEMENT CLUSTER */
        <div className="absolute bottom-4 right-4 sm:right-6 flex flex-col items-end gap-2.5 pointer-events-auto">
          <div className="flex items-center gap-2.5">
            {nearVehicle && (
              <button
                type="button"
                onTouchStart={(e) => handleTap(e, () => { inputRef.current.vehicleTogglePressed = true; }, true)}
                onClick={(e) => handleTap(e, () => { inputRef.current.vehicleTogglePressed = true; }, false)}
                className="min-w-[48px] min-h-[48px] px-3 rounded-full bg-amber-500/95 active:scale-95 text-neutral-950 font-bold text-xs flex items-center gap-1.5 border border-white/40 shadow-lg"
                aria-label="Enter vehicle"
              >
                <Car className="w-4 h-4" />
                <span>DRIVE</span>
              </button>
            )}

            {canInteract && (
              <button
                type="button"
                onTouchStart={(e) => handleTap(e, () => { inputRef.current.interactPressed = true; }, true)}
                onClick={(e) => handleTap(e, () => { inputRef.current.interactPressed = true; }, false)}
                className="min-w-[48px] min-h-[48px] px-3 rounded-full bg-emerald-500/95 active:scale-95 text-neutral-950 font-bold text-xs flex items-center gap-1.5 border border-white/40 shadow-lg"
                aria-label="Interact"
              >
                <Hand className="w-4 h-4" />
                <span>USE</span>
              </button>
            )}

            <button
              type="button"
              onTouchStart={(e) => handleTap(e, () => { inputRef.current.reloadPressed = true; }, true)}
              onClick={(e) => handleTap(e, () => { inputRef.current.reloadPressed = true; }, false)}
              className="w-12 h-12 rounded-full bg-neutral-900/85 active:scale-95 text-neutral-100 flex items-center justify-center border border-white/25"
              aria-label="Reload weapon"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onTouchStart={(e) =>
                handleTap(
                  e,
                  () => {
                    const next = !sprintToggle;
                    setSprintToggle(next);
                    inputRef.current.sprint = next;
                  },
                  true,
                )
              }
              onClick={(e) =>
                handleTap(
                  e,
                  () => {
                    const next = !sprintToggle;
                    setSprintToggle(next);
                    inputRef.current.sprint = next;
                  },
                  false,
                )
              }
              className={`w-12 h-12 rounded-full flex items-center justify-center border transition-colors ${
                sprintToggle
                  ? 'bg-cyan-500 text-neutral-950 border-white'
                  : 'bg-neutral-900/85 text-neutral-100 border-white/25'
              }`}
              aria-label="Toggle sprint"
            >
              <Zap className="w-5 h-5" />
            </button>

            <button
              type="button"
              onTouchStart={(e) => handleTap(e, () => { inputRef.current.jumpPressed = true; }, true)}
              onClick={(e) => handleTap(e, () => { inputRef.current.jumpPressed = true; }, false)}
              className="w-12 h-12 rounded-full bg-neutral-900/85 active:bg-neutral-700 text-neutral-100 flex items-center justify-center border border-white/25"
              aria-label="Jump"
            >
              <ArrowUp className="w-5 h-5" />
            </button>

            <button
              type="button"
              onTouchStart={(e) =>
                handleTap(
                  e,
                  () => {
                    inputRef.current.aimHeld = !inputRef.current.aimHeld;
                  },
                  true,
                )
              }
              onClick={(e) =>
                handleTap(
                  e,
                  () => {
                    inputRef.current.aimHeld = !inputRef.current.aimHeld;
                  },
                  false,
                )
              }
              className={`w-12 h-12 rounded-full flex items-center justify-center border transition-colors ${
                aiming
                  ? 'bg-amber-500 text-neutral-950 border-white'
                  : 'bg-neutral-900/85 text-neutral-100 border-white/25'
              }`}
              aria-label="Toggle aim"
            >
              <Crosshair className="w-5 h-5" />
            </button>

            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                lastTouchTapRef.current = performance.now();
                inputRef.current.shootHeld = true;
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                inputRef.current.shootHeld = false;
              }}
              onTouchCancel={() => {
                inputRef.current.shootHeld = false;
              }}
              onMouseDown={() => {
                if (performance.now() - lastTouchTapRef.current < 450) return;
                inputRef.current.shootHeld = true;
              }}
              onMouseUp={() => {
                inputRef.current.shootHeld = false;
              }}
              className="w-16 h-16 rounded-full bg-rose-600/95 active:scale-95 text-white font-display font-bold text-xs tracking-wider flex items-center justify-center border-2 border-white/50 shadow-lg"
              aria-label="Fire weapon"
            >
              FIRE
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
