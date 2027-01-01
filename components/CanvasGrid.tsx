import { useCallback, useRef, useState } from 'react';
import type { PixelRow } from '../lib/supabase';
import { GRID_SIZE, SELECTION_TIERS, priceForSize, formatMMSS } from '../lib/gameConfig';

interface CanvasGridProps {
  pixels: PixelRow[];
  userId: string | undefined;
  now: number;
  onAreaSelected: (x: number, y: number, size: number) => void;
  adminMode: boolean;
  onDeletePixel?: (id: string) => void;
}

const CELL_MIN = 4;

export function CanvasGrid({
  pixels,
  userId,
  now,
  onAreaSelected,
  adminMode,
  onDeletePixel,
}: CanvasGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragRect, setDragRect] = useState<{ x: number; y: number; size: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ gx: number; gy: number } | null>(null);
  const suppressClickRef = useRef(false);

  const getCellFromEvent = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      const el = containerRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const clientX =
        'touches' in e ? e.touches[0]?.clientX ?? 0 : e.clientX;
      const clientY =
        'touches' in e ? e.touches[0]?.clientY ?? 0 : e.clientY;
      const gx = Math.floor(((clientX - rect.left) / rect.width) * GRID_SIZE);
      const gy = Math.floor(((clientY - rect.top) / rect.height) * GRID_SIZE);
      if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
      return { gx, gy };
    },
    []
  );

  const tierSizeForDrag = (dist: number) => {
    let best = 5;
    for (const t of SELECTION_TIERS) {
      if (dist + 1 >= t.size) best = t.size;
    }
    return best;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const cell = getCellFromEvent(e);
    if (!cell) return;
    suppressClickRef.current = false;
    dragStartRef.current = cell;
    setIsDragging(true);
    setDragRect({ x: cell.gx, y: cell.gy, size: 5 });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const cell = getCellFromEvent(e);
    if (!cell) return;
    const dist =
      Math.max(
        Math.abs(cell.gx - dragStartRef.current.gx),
        Math.abs(cell.gy - dragStartRef.current.gy)
      ) + 1;
    const size = tierSizeForDrag(dist);
    if (dist > 2) suppressClickRef.current = true;
    // Anchor: mulai dari titik awal, clamp agar tetap di dalam kanvas
    const x = Math.min(dragStartRef.current.gx, GRID_SIZE - size);
    const y = Math.min(dragStartRef.current.gy, GRID_SIZE - size);
    setDragRect({ x, y, size });
  };

  const handleMouseUp = () => {
    if (isDragging && dragRect) {
      if (suppressClickRef.current) {
        // Selesai drag — tawarkan tier terakhir yang tersorot
        onAreaSelected(dragRect.x, dragRect.y, dragRect.size);
      } else {
        // Klik 1x — area 5x5
        onAreaSelected(dragRect.x, dragRect.y, 5);
      }
    }
    setIsDragging(false);
    dragStartRef.current = null;
    setDragRect(null);
  };

  const pct = (v: number) => `${(v / GRID_SIZE) * 100}%`;

  return (
    <div className="relative w-full max-w-[640px] mx-auto aspect-square select-none">
      <div
        ref={containerRef}
        className="absolute inset-0 bg-night-900 border-2 border-night-600 rounded-lg overflow-hidden cursor-crosshair touch-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.07) 1px, transparent 1px)',
          backgroundSize: '1% 1%',
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Piksel terpasang */}
        {pixels.map((p) => {
          const isRegular = p.coin_type === 'regular';
          const expired =
            isRegular && p.expires_at && new Date(p.expires_at).getTime() <= now;
          if (expired) return null;
          const secondsLeft = p.expires_at
            ? Math.max(0, Math.floor((new Date(p.expires_at).getTime() - now) / 1000))
            : null;
          const mine = userId && p.owner_id === userId;
          return (
            <div
              key={p.id}
              className="absolute group"
              style={{
                left: pct(p.x),
                top: pct(p.y),
                width: pct(p.size),
                height: pct(p.size),
                padding: '1px',
              }}
            >
              <div
                className={`relative w-full h-full rounded-sm overflow-hidden ${
                  p.coin_type === 'premium'
                    ? 'ring-2 ring-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                    : 'ring-1 ring-night-600'
                }`}
              >
                <img
                  src={p.image_url}
                  alt={`Piksel di (${p.x},${p.y})`}
                  className="w-full h-full object-cover pointer-events-none"
                  draggable={false}
                />
                {isRegular && secondsLeft !== null && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black/75 text-center text-[8px] sm:text-[9px] font-display font-semibold text-amber-300 py-0.5 tabular-digits">
                    {formatMMSS(secondsLeft)}
                  </div>
                )}
                {adminMode && onDeletePixel && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeletePixel(p.id);
                    }}
                    className="absolute top-0.5 right-0.5 hidden group-hover:flex items-center justify-center bg-red-500/90 text-white rounded-sm w-4 h-4 text-[10px] font-bold cursor-pointer hover:bg-red-400"
                    title="Hapus piksel (admin)"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Kotak seleksi drag */}
        {dragRect && (
          <div
            className="absolute border-2 border-neon-green bg-neon-green/15 pointer-events-none rounded-sm"
            style={{
              left: pct(dragRect.x),
              top: pct(dragRect.y),
              width: pct(dragRect.size),
              height: pct(dragRect.size),
            }}
          >
            <div className="absolute -top-6 left-0 bg-night-950/90 text-neon-green text-[10px] font-display font-semibold px-2 py-0.5 rounded whitespace-nowrap border border-neon-green/40">
              {dragRect.size}×{dragRect.size} — {priceForSize(dragRect.size)} Koin
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-slate-500 mt-3">
        Klik = pilih 5×5 (25 Koin) · Tahan & geser = perbesar area (10×10, 15×15, …)
      </p>
    </div>
  );
}
