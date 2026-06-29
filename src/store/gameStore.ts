import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { evaluateTurn, type Dart, type Rules } from '@/lib/scoring';

export type Phase = 'setup' | 'playing' | 'won';
export type GameType = 301 | 501;

export interface Player {
  name: string;
  score: number;
  startScore: number;
}

/** Position of a dart marker on the board, in SVG viewBox units. null = a
 *  dart with no board position (a miss). Kept index-aligned with
 *  currentTurnDarts so undo stays in sync. */
export type Marker = { x: number; y: number } | null;

export interface GameState {
  phase: Phase;
  gameType: GameType;
  rules: Rules;
  players: Player[];
  currentPlayerIndex: number;
  currentTurnDarts: Dart[];
  currentTurnMarkers: Marker[];
  winnerIndex: number | null;
  startGame: (gameType: GameType, rules: Rules, names: string[]) => void;
  throwDart: (dart: Dart, marker?: Marker) => void;
  undoDart: () => void;
  nextPlayer: () => void;
  resetGame: () => void;
  playAgain: () => void;
}

const initial = {
  phase: 'setup' as Phase,
  gameType: 501 as GameType,
  rules: 'casual' as Rules,
  players: [] as Player[],
  currentPlayerIndex: 0,
  currentTurnDarts: [] as Dart[],
  currentTurnMarkers: [] as Marker[],
  winnerIndex: null as number | null,
};

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...initial,

      startGame: (gameType, rules, names) =>
        set({
          phase: 'playing',
          gameType,
          rules,
          players: names.map((name) => ({
            name,
            score: gameType,
            startScore: gameType,
          })),
          currentPlayerIndex: 0,
          currentTurnDarts: [],
          currentTurnMarkers: [],
          winnerIndex: null,
        }),

      throwDart: (dart, marker = null) => {
        const { currentTurnDarts, currentTurnMarkers } = get();
        if (currentTurnDarts.length >= 3) return;
        set({
          currentTurnDarts: [...currentTurnDarts, dart],
          currentTurnMarkers: [...currentTurnMarkers, marker],
        });
      },

      undoDart: () =>
        set((s) => ({
          currentTurnDarts: s.currentTurnDarts.slice(0, -1),
          currentTurnMarkers: s.currentTurnMarkers.slice(0, -1),
        })),

      nextPlayer: () => {
        const { players, currentPlayerIndex, currentTurnDarts, rules } = get();
        const player = players[currentPlayerIndex];
        const outcome = evaluateTurn(player.score, currentTurnDarts, rules);

        if (outcome.type === 'win') {
          const players2 = players.map((p, i) =>
            i === currentPlayerIndex ? { ...p, score: 0 } : p,
          );
          set({
            players: players2,
            winnerIndex: currentPlayerIndex,
            phase: 'won',
            currentTurnDarts: [],
            currentTurnMarkers: [],
          });
          return;
        }

        const players2 =
          outcome.type === 'score'
            ? players.map((p, i) =>
                i === currentPlayerIndex ? { ...p, score: outcome.newScore } : p,
              )
            : players; // bust: leave score unchanged

        set({
          players: players2,
          currentPlayerIndex: (currentPlayerIndex + 1) % players.length,
          currentTurnDarts: [],
          currentTurnMarkers: [],
        });
      },

      resetGame: () => set({ ...initial }),

      playAgain: () =>
        set((s) => ({
          phase: 'playing',
          players: s.players.map((p) => ({ ...p, score: p.startScore })),
          currentPlayerIndex: 0,
          currentTurnDarts: [],
          currentTurnMarkers: [],
          winnerIndex: null,
        })),
    }),
    { name: 'dartcounter-game' },
  ),
);
