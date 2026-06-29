'use client';

import {
  NUMBER_ORDER,
  RINGS,
  getDart,
  pointToPolar,
  polarToPoint,
  annularSectorPath,
} from '@/lib/dartboard-geometry';
import type { Dart } from '@/lib/scoring';
import { useGameStore } from '@/store/gameStore';

const R = 100; // board radius in SVG units
const WEDGE = 18;

type Segment = { d: string; fill: string };

function buildSegments(): Segment[] {
  const segs: Segment[] = [];
  for (let i = 0; i < NUMBER_ORDER.length; i++) {
    const a0 = i * WEDGE - WEDGE / 2;
    const a1 = i * WEDGE + WEDGE / 2;
    const even = i % 2 === 0;
    const singleFill = even ? '#1f2937' : '#f5f5dc'; // slate-800 / cream
    const ringDark = even ? '#dc2626' : '#16a34a'; // red-600 / green-600
    const ringLight = even ? '#16a34a' : '#dc2626';

    // inner single (outer bull -> triple inner)
    segs.push({
      d: annularSectorPath(RINGS.outerBull * R, RINGS.tripleInner * R, a0, a1),
      fill: singleFill,
    });
    // triple ring
    segs.push({
      d: annularSectorPath(RINGS.tripleInner * R, RINGS.tripleOuter * R, a0, a1),
      fill: ringDark,
    });
    // outer single
    segs.push({
      d: annularSectorPath(RINGS.tripleOuter * R, RINGS.doubleInner * R, a0, a1),
      fill: singleFill,
    });
    // double ring
    segs.push({
      d: annularSectorPath(RINGS.doubleInner * R, RINGS.doubleOuter * R, a0, a1),
      fill: ringLight,
    });
  }
  return segs;
}

const SEGMENTS = buildSegments();

export function Dartboard({
  onThrow,
}: {
  onThrow: (d: Dart, marker?: { x: number; y: number }) => void;
}) {
  // Markers live in the store alongside the turn's darts, so they clear when
  // the turn is confirmed and pop when a dart is undone.
  const markers = useGameStore((s) => s.currentTurnMarkers);

  function handlePointer(e: React.PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    // map client coords into the -110..110 viewBox
    const x = ((e.clientX - rect.left) / rect.width) * 220 - 110;
    const y = ((e.clientY - rect.top) / rect.height) * 220 - 110;
    const { r, angle } = pointToPolar(x, y);
    const dart = getDart(r / R, angle);
    if (!dart) return; // outside the board: ignore
    onThrow(dart, { x, y });
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <svg
        viewBox="-110 -110 220 220"
        className="w-full max-w-[min(90vw,420px)] touch-none select-none"
        onPointerDown={handlePointer}
      >
        <circle cx={0} cy={0} r={108} fill="#000" />
        {SEGMENTS.map((s, i) => (
          <path key={i} d={s.d} fill={s.fill} stroke="#000" strokeWidth={0.3} />
        ))}
        {/* outer bull (25) */}
        <circle cx={0} cy={0} r={RINGS.outerBull * R} fill="#16a34a" stroke="#000" strokeWidth={0.3} />
        {/* bullseye (50) */}
        <circle cx={0} cy={0} r={RINGS.bull * R} fill="#dc2626" stroke="#000" strokeWidth={0.3} />
        {/* number ring labels */}
        {NUMBER_ORDER.map((n, i) => {
          const [lx, ly] = polarToPoint(R + 6, i * WEDGE);
          return (
            <text
              key={n}
              x={lx}
              y={ly}
              fontSize={8}
              fill="#fff"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {n}
            </text>
          );
        })}
        {markers.map((m, i) =>
          m ? (
            <circle
              key={i}
              cx={m.x}
              cy={m.y}
              r={3}
              fill="#fde047"
              stroke="#000"
              strokeWidth={0.8}
            />
          ) : null,
        )}
      </svg>
      <button
        type="button"
        onClick={() => onThrow({ base: 0, multiplier: 1, label: 'Miss' })}
        className="rounded-lg bg-gray-700 px-6 py-2 text-white"
      >
        Miss / 0
      </button>
    </div>
  );
}
