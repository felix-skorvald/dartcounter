'use client';

import { useGameStore } from '@/store/gameStore';

export function Scoreboard() {
  const players = useGameStore((s) => s.players);
  const current = useGameStore((s) => s.currentPlayerIndex);

  return (
    <div className="fixed right-2 top-2 z-10 max-w-[42vw] rounded-lg bg-black/70 p-2 text-sm text-white shadow-lg">
      <p className="mb-1 font-semibold text-gray-300">Scoreboard</p>
      <ul className="flex flex-col gap-0.5">
        {players.map((p, i) => (
          <li
            key={i}
            className={`flex justify-between gap-3 rounded px-2 py-0.5 ${
              i === current ? 'bg-emerald-600 font-bold' : ''
            }`}
          >
            <span className="truncate">{p.name}</span>
            <span>{p.score}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
