'use client';

import { useGameStore } from '@/store/gameStore';
import { dartValue } from '@/lib/scoring';

export function TurnTray() {
  const darts = useGameStore((s) => s.currentTurnDarts);
  const undoDart = useGameStore((s) => s.undoDart);
  const nextPlayer = useGameStore((s) => s.nextPlayer);

  const total = darts.reduce((sum, d) => sum + dartValue(d), 0);
  const slots = [0, 1, 2];

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-3">
      <div className="flex w-full justify-center gap-2">
        {slots.map((i) => (
          <div
            key={i}
            className="flex h-12 w-20 items-center justify-center rounded-lg border border-gray-600 bg-gray-800 text-lg font-semibold text-white"
          >
            {darts[i] ? darts[i].label : '—'}
          </div>
        ))}
      </div>
      <p className="text-gray-300">Turn total: {total}</p>
      <div className="flex w-full gap-3">
        <button
          type="button"
          onClick={undoDart}
          disabled={darts.length === 0}
          className="flex-1 rounded-lg bg-gray-700 px-4 py-3 font-semibold text-white disabled:opacity-40"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={nextPlayer}
          className="flex-1 rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white"
        >
          Next player
        </button>
      </div>
    </div>
  );
}
