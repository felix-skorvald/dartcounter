'use client';

import { useGameStore } from '@/store/gameStore';

export function WinScreen() {
  const players = useGameStore((s) => s.players);
  const winnerIndex = useGameStore((s) => s.winnerIndex);
  const playAgain = useGameStore((s) => s.playAgain);
  const resetGame = useGameStore((s) => s.resetGame);
  const winner = winnerIndex !== null ? players[winnerIndex] : null;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gray-900 px-6 text-white">
      <div className="text-center">
        <p className="text-2xl text-gray-300">🎯 Winner</p>
        <p className="text-5xl font-bold text-emerald-400">{winner?.name}</p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <button
          className="rounded-xl bg-emerald-600 px-6 py-4 text-lg font-semibold"
          onClick={playAgain}
        >
          Play again
        </button>
        <button
          className="rounded-xl bg-gray-700 px-6 py-4 text-lg font-semibold"
          onClick={resetGame}
        >
          New game
        </button>
      </div>
    </div>
  );
}
