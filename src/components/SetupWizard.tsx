'use client';

import { useState } from 'react';
import { useGameStore, type GameType } from '@/store/gameStore';
import type { Rules } from '@/lib/scoring';

export function SetupWizard() {
  const startGame = useGameStore((s) => s.startGame);
  const [step, setStep] = useState(0);
  const [gameType, setGameType] = useState<GameType>(501);
  const [rules, setRules] = useState<Rules>('casual');
  const [count, setCount] = useState(2);
  const [names, setNames] = useState<string[]>(['Player 1', 'Player 2']);

  function setCountAndNames(n: number) {
    setCount(n);
    setNames((prev) =>
      Array.from({ length: n }, (_, i) => prev[i] ?? `Player ${i + 1}`),
    );
  }

  const card = 'w-full max-w-md mx-auto flex flex-col gap-4 p-6';
  const bigBtn =
    'rounded-xl px-6 py-4 text-lg font-semibold transition active:scale-95';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-900 text-white">
      <h1 className="mb-2 text-3xl font-bold">🎯 DartCounter</h1>

      {step === 0 && (
        <div className={card}>
          <p className="text-center text-gray-300">Choose a game</p>
          {[501, 301].map((g) => (
            <button
              key={g}
              className={`${bigBtn} ${gameType === g ? 'bg-emerald-600' : 'bg-gray-700'}`}
              onClick={() => {
                setGameType(g as GameType);
                setStep(1);
              }}
            >
              {g}
            </button>
          ))}
        </div>
      )}

      {step === 1 && (
        <div className={card}>
          <p className="text-center text-gray-300">Rules</p>
          <button
            className={`${bigBtn} ${rules === 'casual' ? 'bg-emerald-600' : 'bg-gray-700'}`}
            onClick={() => { setRules('casual'); setStep(2); }}
          >
            Casual<br /><span className="text-sm font-normal">First to exactly 0 wins</span>
          </button>
          <button
            className={`${bigBtn} ${rules === 'official' ? 'bg-emerald-600' : 'bg-gray-700'}`}
            onClick={() => { setRules('official'); setStep(2); }}
          >
            Official<br /><span className="text-sm font-normal">Must finish on a double</span>
          </button>
          <button className="text-gray-400 underline" onClick={() => setStep(0)}>Back</button>
        </div>
      )}

      {step === 2 && (
        <div className={card}>
          <p className="text-center text-gray-300">How many players?</p>
          <div className="grid grid-cols-4 gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <button
                key={n}
                className={`${bigBtn} ${count === n ? 'bg-emerald-600' : 'bg-gray-700'}`}
                onClick={() => setCountAndNames(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <button className={`${bigBtn} bg-emerald-600`} onClick={() => setStep(3)}>
            Next
          </button>
          <button className="text-gray-400 underline" onClick={() => setStep(1)}>Back</button>
        </div>
      )}

      {step === 3 && (
        <div className={card}>
          <p className="text-center text-gray-300">Player names</p>
          {names.map((name, i) => (
            <input
              key={i}
              value={name}
              onChange={(e) =>
                setNames((prev) => prev.map((p, j) => (j === i ? e.target.value : p)))
              }
              className="rounded-lg bg-gray-700 px-4 py-3 text-white"
              placeholder={`Player ${i + 1}`}
            />
          ))}
          <button
            className={`${bigBtn} bg-emerald-600`}
            onClick={() =>
              startGame(
                gameType,
                rules,
                names.map((n, i) => n.trim() || `Player ${i + 1}`),
              )
            }
          >
            Start game
          </button>
          <button className="text-gray-400 underline" onClick={() => setStep(2)}>Back</button>
        </div>
      )}
    </div>
  );
}
