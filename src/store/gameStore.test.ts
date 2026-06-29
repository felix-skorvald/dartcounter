import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from './gameStore';
import type { Dart } from '@/lib/scoring';

const triple = (n: number): Dart => ({ base: n, multiplier: 3, label: `T${n}` });
const single = (n: number): Dart => ({ base: n, multiplier: 1, label: `${n}` });

const reset = () => useGameStore.getState().resetGame();
const start = (names = ['A', 'B']) =>
  useGameStore.getState().startGame(501, 'casual', names);

describe('gameStore', () => {
  beforeEach(() => {
    reset();
    localStorage.clear();
  });

  it('startGame seeds players at the game-type score and enters playing', () => {
    start(['Alice', 'Bob']);
    const s = useGameStore.getState();
    expect(s.phase).toBe('playing');
    expect(s.players).toEqual([
      { name: 'Alice', score: 501, startScore: 501 },
      { name: 'Bob', score: 501, startScore: 501 },
    ]);
    expect(s.currentPlayerIndex).toBe(0);
  });

  it('throwDart adds up to three darts, undoDart removes the last', () => {
    start();
    const { throwDart, undoDart } = useGameStore.getState();
    throwDart(triple(20));
    throwDart(single(5));
    expect(useGameStore.getState().currentTurnDarts).toHaveLength(2);
    undoDart();
    expect(useGameStore.getState().currentTurnDarts).toHaveLength(1);
    throwDart(single(1));
    throwDart(single(1));
    throwDart(single(1)); // 4th ignored
    expect(useGameStore.getState().currentTurnDarts).toHaveLength(3);
  });

  it('tracks markers alongside darts and clears them on turn confirm', () => {
    start();
    const { throwDart, undoDart, nextPlayer } = useGameStore.getState();
    throwDart(triple(20), { x: 1, y: 2 });
    throwDart({ base: 0, multiplier: 1, label: 'Miss' }); // miss: no marker
    expect(useGameStore.getState().currentTurnMarkers).toEqual([{ x: 1, y: 2 }, null]);
    undoDart();
    expect(useGameStore.getState().currentTurnMarkers).toEqual([{ x: 1, y: 2 }]);
    nextPlayer();
    expect(useGameStore.getState().currentTurnMarkers).toHaveLength(0);
  });

  it('nextPlayer applies the score and advances', () => {
    start();
    const { throwDart, nextPlayer } = useGameStore.getState();
    throwDart(triple(20)); // 60
    nextPlayer();
    const s = useGameStore.getState();
    expect(s.players[0].score).toBe(441);
    expect(s.currentPlayerIndex).toBe(1);
    expect(s.currentTurnDarts).toHaveLength(0);
  });

  it('nextPlayer reverts score on a bust', () => {
    useGameStore.getState().startGame(501, 'casual', ['A']);
    useGameStore.setState({ players: [{ name: 'A', score: 10, startScore: 501 }] });
    const { throwDart, nextPlayer } = useGameStore.getState();
    throwDart(triple(20)); // 60 -> bust
    nextPlayer();
    expect(useGameStore.getState().players[0].score).toBe(10);
  });

  it('nextPlayer sets the winner and won phase on a win', () => {
    useGameStore.getState().startGame(501, 'casual', ['A', 'B']);
    useGameStore.setState({ players: [
      { name: 'A', score: 40, startScore: 501 },
      { name: 'B', score: 501, startScore: 501 },
    ] });
    const { throwDart, nextPlayer } = useGameStore.getState();
    throwDart({ base: 20, multiplier: 2, label: 'D20' }); // 40 -> 0
    nextPlayer();
    const s = useGameStore.getState();
    expect(s.phase).toBe('won');
    expect(s.winnerIndex).toBe(0);
    expect(s.players[0].score).toBe(0);
  });

  it('playAgain resets scores and returns to playing', () => {
    start();
    useGameStore.setState({ phase: 'won', winnerIndex: 1 });
    useGameStore.getState().playAgain();
    const s = useGameStore.getState();
    expect(s.phase).toBe('playing');
    expect(s.winnerIndex).toBeNull();
    expect(s.players.every((p) => p.score === 501)).toBe(true);
    expect(s.currentPlayerIndex).toBe(0);
  });
});
