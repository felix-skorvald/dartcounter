'use client';

import { useGameStore } from '@/store/gameStore';
import { Dartboard } from './Dartboard';
import { Scoreboard } from './Scoreboard';
import { TurnTray } from './TurnTray';
import { PauseMenu } from './PauseMenu';

export function GameScreen() {
  const players = useGameStore((s) => s.players);
  const current = useGameStore((s) => s.currentPlayerIndex);
  const throwDart = useGameStore((s) => s.throwDart);
  const player = players[current];

  return (
    <div className="flex min-h-screen flex-col items-center gap-4 bg-gray-900 px-3 pb-6 pt-14 text-white">
      <PauseMenu />
      <Scoreboard />
      <div className="text-center">
        <p className="text-lg text-gray-300">{player?.name}</p>
        <p className="text-5xl font-bold">{player?.score}</p>
      </div>
      <Dartboard onThrow={throwDart} />
      <TurnTray />
    </div>
  );
}
