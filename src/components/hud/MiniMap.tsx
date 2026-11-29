import React, { useEffect, useRef } from 'react';
import { AVENUE_COORDS, CANAL_X, OCEAN_START_X } from '../../game/worldData';
import { DistrictName, MinimapBlip } from '../../game/types';

interface MiniMapProps {
  playerX: number;
  playerZ: number;
  playerRotY: number;
  cameraYaw: number;
  district: DistrictName;
  blips: MinimapBlip[];
}

const MAP_SIZE = 128;
const WORLD_RANGE = 115; // meters radius shown on radar

export const MiniMap: React.FC<MiniMapProps> = ({
  playerX,
  playerZ,
  cameraYaw,
  district,
  blips,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const r = MAP_SIZE / 2;
    const scale = r / WORLD_RANGE;

    ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE);

    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 2, 0, Math.PI * 2);
    ctx.clip();

    // Base radar terrain
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    // Rotate map relative to camera yaw so "up" is camera forward
    ctx.translate(r, r);
    ctx.rotate(cameraYaw);

    const toMapX = (wx: number) => (wx - playerX) * scale;
    const toMapY = (wz: number) => (wz - playerZ) * scale;

    // Ocean & Canal
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(toMapX(OCEAN_START_X), -400, 300, 800);
    ctx.fillRect(toMapX(CANAL_X - 7), -400, 14 * scale, 800);

    // Roads
    ctx.fillStyle = '#334155';
    const rw = 14 * scale;
    for (const ax of AVENUE_COORDS) {
      ctx.fillRect(toMapX(ax) - rw / 2, -400, rw, 800);
      ctx.fillRect(-400, toMapY(ax) - rw / 2, 800, rw);
    }

    // Blips
    for (const b of blips) {
      const bx = toMapX(b.x);
      const by = toMapY(b.z);
      // Clamp mission blip to edge of radar so player always knows direction
      const dist = Math.hypot(bx, by);
      let drawX = bx;
      let drawY = by;
      const maxR = r - 9;
      if (dist > maxR) {
        if (b.kind !== 'mission') continue;
        drawX = (bx / dist) * maxR;
        drawY = (by / dist) * maxR;
      }

      ctx.beginPath();
      if (b.kind === 'mission') {
        ctx.fillStyle = '#f59e0b';
        ctx.arc(drawX, drawY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (b.kind === 'safehouse') {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(drawX - 3.5, drawY - 3.5, 7, 7);
      } else if (b.kind === 'police') {
        ctx.fillStyle = '#ef4444';
        ctx.arc(drawX, drawY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'enemy') {
        ctx.fillStyle = '#f43f5e';
        ctx.arc(drawX, drawY, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'vehicle') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(drawX - 2.5, drawY - 2.5, 5, 5);
      }
    }

    ctx.restore();

    // Player Arrow at Center (always points up along camera forward)
    ctx.save();
    ctx.translate(r, r);
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Outer Ring
    ctx.beginPath();
    ctx.arc(r, r, r - 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }, [playerX, playerZ, cameraYaw, blips]);

  return (
    <div className="flex flex-col items-center gap-1 pointer-events-none">
      <div className="relative rounded-full bg-neutral-950/85 shadow-lg">
        <canvas
          ref={canvasRef}
          width={MAP_SIZE}
          height={MAP_SIZE}
          className="block w-28 h-28 sm:w-32 sm:h-32 rounded-full"
        />
      </div>
      <span className="text-[11px] font-medium tracking-wide text-neutral-200 bg-neutral-950/75 px-2.5 py-0.5 rounded border border-white/10">
        {district}
      </span>
    </div>
  );
};
