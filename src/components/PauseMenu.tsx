'use client';

import { useState } from 'react';
import { useGameStore } from '@/store/gameStore';

export function PauseMenu() {
  const [open, setOpen] = useState(false);
  const resetGame = useGameStore((s) => s.resetGame);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed left-2 top-2 z-10 rounded-lg bg-black/70 px-3 py-2 text-white"
        aria-label="Menu"
      >
        ☰
      </button>

      {open && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/80">
          <div className="flex w-full max-w-xs flex-col gap-4 rounded-xl bg-gray-800 p-6 text-white">
            <h2 className="text-center text-xl font-bold">Paused</h2>
            <button
              className="rounded-lg bg-emerald-600 px-4 py-3 font-semibold"
              onClick={() => setOpen(false)}
            >
              Resume
            </button>
            <button
              className="rounded-lg bg-red-600 px-4 py-3 font-semibold"
              onClick={() => {
                if (confirm('Reset the game and return to setup?')) {
                  resetGame();
                  setOpen(false);
                }
              }}
            >
              Reset game
            </button>
          </div>
        </div>
      )}
    </>
  );
}
