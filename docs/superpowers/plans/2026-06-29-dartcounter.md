# DartCounter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a phone-first Next.js web app for tracking 501/301 darts games, with a tappable SVG dartboard, live scoreboard, and localStorage persistence, deployable to Vercel.

**Architecture:** Fully client-side Next.js (App Router). Pure, unit-tested modules for scoring rules and dartboard geometry. A Zustand store (with `persist`) holds all game state. React components render a setup wizard, the game screen (SVG dartboard + scoreboard + turn tray + pause menu), and a win screen. The single page swaps between these based on `phase`.

**Tech Stack:** Next.js (App Router) + TypeScript + Tailwind CSS, Zustand (+ persist middleware), Vitest (+ jsdom) for tests.

## Global Constraints

- **Phone-first**: design portrait layout first; must be usable with a thumb. Responsive up to desktop.
- **No backend / no database / no env vars.** All state in browser localStorage.
- **Game types:** 501 and 301 only.
- **Rules:** `casual` and `official` (double-out) only. No "double in".
- **Players:** 1–8.
- **Standard dartboard number order (clockwise from top):** `20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5`.
- **Ring radii** as fraction of outer-double radius (1.0): bull `0.037`, outer-bull (25) `0.094`, triple-inner `0.582`, triple-outer `0.629`, double-inner `0.953`, double-outer `1.0`.
- **Bullseye (50)** is represented as `base: 25, multiplier: 2` so it counts as a valid double-out. Outer bull (25) is `base: 25, multiplier: 1`.
- Use `@/` import alias (configured by create-next-app with `--src-dir`, so app code lives under `src/`).

---

## File Structure

- `src/lib/scoring.ts` — pure rules engine (`Dart`, `evaluateTurn`).
- `src/lib/dartboard-geometry.ts` — number-order, ring radii, point→dart mapping, SVG path helpers.
- `src/store/gameStore.ts` — Zustand store with persist.
- `src/components/Dartboard.tsx` — interactive SVG board + Miss button.
- `src/components/Scoreboard.tsx` — corner list of players/scores.
- `src/components/TurnTray.tsx` — current 3 darts + Undo + Next player.
- `src/components/PauseMenu.tsx` — resume / reset.
- `src/components/SetupWizard.tsx` — 4-step setup.
- `src/components/GameScreen.tsx` — playing-phase layout.
- `src/components/WinScreen.tsx` — winner + play again / new game.
- `src/components/Game.tsx` — root client component, swaps on `phase` (with hydration guard).
- `src/app/page.tsx` — renders `<Game/>`.
- Tests: `src/lib/scoring.test.ts`, `src/lib/dartboard-geometry.test.ts`, `src/store/gameStore.test.ts`.

---

## Task 1: Scaffold project + test runner

**Files:**
- Create: whole Next.js scaffold via `create-next-app`
- Create: `vitest.config.ts`
- Modify: `package.json` (add `test` script)

**Interfaces:**
- Produces: a runnable Next.js app (`npm run dev`) and a working test runner (`npm test`) using Vitest with the `jsdom` environment and the `@/` alias.

- [ ] **Step 1: Scaffold Next.js into the current directory**

The dir already contains `.git` and `README.md`, which create-next-app permits.

Run:
```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
```
Expected: scaffolds `src/app/`, `package.json`, `tsconfig.json`, Tailwind config, `next.config.*`. If it refuses due to README conflict, move `README.md` aside (`mv README.md README.bak`), re-run, then restore content.

- [ ] **Step 2: Install runtime + dev dependencies**

Run:
```bash
npm install zustand
npm install -D vitest @vitejs/plugin-react jsdom
```
Expected: installs without errors.

- [ ] **Step 3: Add Vitest config**

Create `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
});
```

- [ ] **Step 4: Add test script**

In `package.json`, add to `"scripts"`:
```json
"test": "vitest run"
```

- [ ] **Step 5: Add a smoke test and verify the runner works**

Create `src/lib/smoke.test.ts`:
```ts
import { describe, it, expect } from 'vitest';

describe('smoke', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2);
  });
});
```
Run: `npm test`
Expected: PASS (1 test).

- [ ] **Step 6: Delete the smoke test and commit**

```bash
rm src/lib/smoke.test.ts
git add -A
git commit -m "chore: scaffold Next.js app with Tailwind, Zustand, and Vitest"
```

---

## Task 2: Scoring rules engine

**Files:**
- Create: `src/lib/scoring.ts`
- Test: `src/lib/scoring.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type Multiplier = 1 | 2 | 3;
  export interface Dart { base: number; multiplier: Multiplier; label: string; }
  export type Rules = 'casual' | 'official';
  export type TurnOutcome =
    | { type: 'score'; newScore: number }
    | { type: 'bust' }
    | { type: 'win' };
  export function dartValue(d: Dart): number;
  export function evaluateTurn(startScore: number, darts: Dart[], rules: Rules): TurnOutcome;
  ```
- Consumed by: `gameStore.ts` (Task 4).

- [ ] **Step 1: Write the failing tests**

Create `src/lib/scoring.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { evaluateTurn, dartValue, type Dart } from './scoring';

const single = (n: number): Dart => ({ base: n, multiplier: 1, label: `${n}` });
const double = (n: number): Dart => ({ base: n, multiplier: 2, label: `D${n}` });
const triple = (n: number): Dart => ({ base: n, multiplier: 3, label: `T${n}` });
const bull = (): Dart => ({ base: 25, multiplier: 2, label: 'Bull' });

describe('dartValue', () => {
  it('multiplies base by multiplier', () => {
    expect(dartValue(triple(20))).toBe(60);
    expect(dartValue(bull())).toBe(50);
  });
});

describe('evaluateTurn casual', () => {
  it('subtracts darts and returns new score', () => {
    expect(evaluateTurn(100, [triple(20), single(20), single(5)], 'casual'))
      .toEqual({ type: 'score', newScore: 15 });
  });
  it('wins on exactly zero regardless of multiplier', () => {
    expect(evaluateTurn(40, [single(20), single(20)], 'casual'))
      .toEqual({ type: 'win' });
  });
  it('busts when going below zero', () => {
    expect(evaluateTurn(10, [triple(20)], 'casual')).toEqual({ type: 'bust' });
  });
  it('does not bust on landing at 1 in casual', () => {
    expect(evaluateTurn(2, [single(1)], 'casual'))
      .toEqual({ type: 'score', newScore: 1 });
  });
});

describe('evaluateTurn official (double-out)', () => {
  it('wins on zero reached with a double', () => {
    expect(evaluateTurn(40, [double(20)], 'official')).toEqual({ type: 'win' });
  });
  it('wins on zero reached with the bullseye', () => {
    expect(evaluateTurn(50, [bull()], 'official')).toEqual({ type: 'win' });
  });
  it('busts on zero reached with a non-double', () => {
    expect(evaluateTurn(20, [single(20)], 'official')).toEqual({ type: 'bust' });
  });
  it('busts on landing exactly at 1', () => {
    expect(evaluateTurn(3, [single(2)], 'official')).toEqual({ type: 'bust' });
  });
  it('busts when going below zero', () => {
    expect(evaluateTurn(10, [triple(20)], 'official')).toEqual({ type: 'bust' });
  });
  it('stops scoring darts after a win mid-turn', () => {
    expect(evaluateTurn(40, [double(20), single(20)], 'official'))
      .toEqual({ type: 'win' });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — `./scoring` cannot be resolved.

- [ ] **Step 3: Implement the scoring module**

Create `src/lib/scoring.ts`:
```ts
export type Multiplier = 1 | 2 | 3;

export interface Dart {
  base: number;
  multiplier: Multiplier;
  label: string;
}

export type Rules = 'casual' | 'official';

export type TurnOutcome =
  | { type: 'score'; newScore: number }
  | { type: 'bust' }
  | { type: 'win' };

export function dartValue(d: Dart): number {
  return d.base * d.multiplier;
}

export function evaluateTurn(
  startScore: number,
  darts: Dart[],
  rules: Rules,
): TurnOutcome {
  let running = startScore;

  for (const dart of darts) {
    running -= dartValue(dart);

    if (running < 0) return { type: 'bust' };

    if (running === 0) {
      if (rules === 'casual') return { type: 'win' };
      // official: must finish on a double (multiplier 2, includes bull)
      return dart.multiplier === 2 ? { type: 'win' } : { type: 'bust' };
    }

    if (rules === 'official' && running === 1) return { type: 'bust' };
  }

  return { type: 'score', newScore: running };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (all scoring tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/scoring.ts src/lib/scoring.test.ts
git commit -m "feat: add scoring rules engine for casual and official play"
```

---

## Task 3: Dartboard geometry module

**Files:**
- Create: `src/lib/dartboard-geometry.ts`
- Test: `src/lib/dartboard-geometry.test.ts`

**Interfaces:**
- Consumes: `Dart`, `Multiplier` from `./scoring`.
- Produces:
  ```ts
  export const NUMBER_ORDER: number[]; // 20 entries, clockwise from top
  export const RINGS: { bull; outerBull; tripleInner; tripleOuter; doubleInner; doubleOuter };
  export function wedgeNumberFromAngle(angleDeg: number): number;
  export function pointToPolar(x: number, y: number): { r: number; angle: number }; // y-down; angle clockwise from top, degrees
  export function getDart(r: number, angleDeg: number): Dart | null; // r normalized (1.0 = outer double); null = miss/outside
  export function polarToPoint(r: number, angleDeg: number): [number, number]; // y-down
  export function annularSectorPath(rInner: number, rOuter: number, a0: number, a1: number): string;
  ```
- Consumed by: `Dartboard.tsx` (Task 5).

- [ ] **Step 1: Write the failing tests**

Create `src/lib/dartboard-geometry.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import {
  wedgeNumberFromAngle,
  getDart,
  pointToPolar,
} from './dartboard-geometry';

describe('wedgeNumberFromAngle', () => {
  it('puts 20 at the top', () => {
    expect(wedgeNumberFromAngle(0)).toBe(20);
  });
  it('maps the next wedge clockwise to 1', () => {
    expect(wedgeNumberFromAngle(18)).toBe(1);
  });
  it('maps the wedge counter-clockwise from top to 5', () => {
    expect(wedgeNumberFromAngle(-18)).toBe(5);
    expect(wedgeNumberFromAngle(342)).toBe(5);
  });
  it('keeps 20 within its 18-degree wedge', () => {
    expect(wedgeNumberFromAngle(8)).toBe(20);
    expect(wedgeNumberFromAngle(-8)).toBe(20);
  });
});

describe('pointToPolar', () => {
  it('treats straight up (negative y) as angle 0', () => {
    const { r, angle } = pointToPolar(0, -1);
    expect(r).toBeCloseTo(1);
    expect(angle).toBeCloseTo(0);
  });
  it('treats right as angle 90 (clockwise)', () => {
    expect(pointToPolar(1, 0).angle).toBeCloseTo(90);
  });
});

describe('getDart', () => {
  it('returns bullseye (50) at the center', () => {
    expect(getDart(0.02, 0)).toEqual({ base: 25, multiplier: 2, label: 'Bull' });
  });
  it('returns outer bull (25) just outside the bullseye', () => {
    expect(getDart(0.07, 0)).toEqual({ base: 25, multiplier: 1, label: '25' });
  });
  it('returns a triple in the triple ring', () => {
    expect(getDart(0.6, 0)).toEqual({ base: 20, multiplier: 3, label: 'T20' });
  });
  it('returns a double in the double ring', () => {
    expect(getDart(0.97, 0)).toEqual({ base: 20, multiplier: 2, label: 'D20' });
  });
  it('returns a single elsewhere on the board', () => {
    expect(getDart(0.4, 0)).toEqual({ base: 20, multiplier: 1, label: '20' });
  });
  it('returns null outside the board', () => {
    expect(getDart(1.2, 0)).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — `./dartboard-geometry` cannot be resolved.

- [ ] **Step 3: Implement the geometry module**

Create `src/lib/dartboard-geometry.ts`:
```ts
import type { Dart, Multiplier } from './scoring';

export const NUMBER_ORDER = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];

export const RINGS = {
  bull: 0.037,
  outerBull: 0.094,
  tripleInner: 0.582,
  tripleOuter: 0.629,
  doubleInner: 0.953,
  doubleOuter: 1.0,
};

const WEDGE_DEG = 18;

/** Normalize degrees to [0, 360). */
function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** angle measured clockwise from the top (12 o'clock). */
export function wedgeNumberFromAngle(angleDeg: number): number {
  const a = norm360(angleDeg + WEDGE_DEG / 2);
  const index = Math.floor(a / WEDGE_DEG) % NUMBER_ORDER.length;
  return NUMBER_ORDER[index];
}

/** Screen coords (y points down). Returns angle clockwise from top. */
export function pointToPolar(x: number, y: number): { r: number; angle: number } {
  const r = Math.sqrt(x * x + y * y);
  const angle = norm360((Math.atan2(x, -y) * 180) / Math.PI);
  return { r, angle };
}

/** Screen coords (y points down). */
export function polarToPoint(r: number, angleDeg: number): [number, number] {
  const a = (angleDeg * Math.PI) / 180;
  return [r * Math.sin(a), -r * Math.cos(a)];
}

function makeDart(base: number, multiplier: Multiplier, label: string): Dart {
  return { base, multiplier, label };
}

/** r is normalized so 1.0 is the outer edge of the double ring. */
export function getDart(r: number, angleDeg: number): Dart | null {
  if (r <= RINGS.bull) return makeDart(25, 2, 'Bull');
  if (r <= RINGS.outerBull) return makeDart(25, 1, '25');
  if (r > RINGS.doubleOuter) return null;

  const n = wedgeNumberFromAngle(angleDeg);
  if (r > RINGS.doubleInner) return makeDart(n, 2, `D${n}`);
  if (r > RINGS.tripleOuter) return makeDart(n, 1, `${n}`);
  if (r > RINGS.tripleInner) return makeDart(n, 3, `T${n}`);
  return makeDart(n, 1, `${n}`);
}

/** SVG path for an annular sector between two radii and two angles (y-down). */
export function annularSectorPath(
  rInner: number,
  rOuter: number,
  a0: number,
  a1: number,
): string {
  const [x0o, y0o] = polarToPoint(rOuter, a0);
  const [x1o, y1o] = polarToPoint(rOuter, a1);
  const [x1i, y1i] = polarToPoint(rInner, a1);
  const [x0i, y0i] = polarToPoint(rInner, a0);
  const large = a1 - a0 <= 180 ? 0 : 1;
  return [
    `M ${x0o} ${y0o}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${x1o} ${y1o}`,
    `L ${x1i} ${y1i}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${x0i} ${y0i}`,
    'Z',
  ].join(' ');
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (all geometry + scoring tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/dartboard-geometry.ts src/lib/dartboard-geometry.test.ts
git commit -m "feat: add dartboard geometry and point-to-dart mapping"
```

---

## Task 4: Game store (Zustand + persist)

**Files:**
- Create: `src/store/gameStore.ts`
- Test: `src/store/gameStore.test.ts`

**Interfaces:**
- Consumes: `Dart`, `Rules`, `evaluateTurn` from `@/lib/scoring`.
- Produces:
  ```ts
  export type Phase = 'setup' | 'playing' | 'won';
  export type GameType = 301 | 501;
  export interface Player { name: string; score: number; startScore: number; }
  export interface GameState {
    phase: Phase;
    gameType: GameType;
    rules: Rules;
    players: Player[];
    currentPlayerIndex: number;
    currentTurnDarts: Dart[];
    winnerIndex: number | null;
    startGame: (gameType: GameType, rules: Rules, names: string[]) => void;
    throwDart: (dart: Dart) => void;
    undoDart: () => void;
    nextPlayer: () => void;
    resetGame: () => void;
    playAgain: () => void;
  }
  export const useGameStore: UseBoundStore<...>; // Zustand hook
  ```
- Consumed by: every component in Tasks 5–9.

- [ ] **Step 1: Write the failing tests**

Create `src/store/gameStore.test.ts`:
```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — `./gameStore` cannot be resolved.

- [ ] **Step 3: Implement the store**

Create `src/store/gameStore.ts`:
```ts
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

export interface GameState {
  phase: Phase;
  gameType: GameType;
  rules: Rules;
  players: Player[];
  currentPlayerIndex: number;
  currentTurnDarts: Dart[];
  winnerIndex: number | null;
  startGame: (gameType: GameType, rules: Rules, names: string[]) => void;
  throwDart: (dart: Dart) => void;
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
          winnerIndex: null,
        }),

      throwDart: (dart) => {
        const { currentTurnDarts } = get();
        if (currentTurnDarts.length >= 3) return;
        set({ currentTurnDarts: [...currentTurnDarts, dart] });
      },

      undoDart: () =>
        set((s) => ({ currentTurnDarts: s.currentTurnDarts.slice(0, -1) })),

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
        });
      },

      resetGame: () => set({ ...initial }),

      playAgain: () =>
        set((s) => ({
          phase: 'playing',
          players: s.players.map((p) => ({ ...p, score: p.startScore })),
          currentPlayerIndex: 0,
          currentTurnDarts: [],
          winnerIndex: null,
        })),
    }),
    { name: 'dartcounter-game' },
  ),
);
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (store + earlier tests).

- [ ] **Step 5: Commit**

```bash
git add src/store/gameStore.ts src/store/gameStore.test.ts
git commit -m "feat: add persisted Zustand game store"
```

---

## Task 5: Dartboard component

**Files:**
- Create: `src/components/Dartboard.tsx`

**Interfaces:**
- Consumes: `NUMBER_ORDER`, `RINGS`, `getDart`, `pointToPolar`, `polarToPoint`, `annularSectorPath` from `@/lib/dartboard-geometry`; `Dart` from `@/lib/scoring`.
- Produces: `export function Dartboard({ onThrow }: { onThrow: (d: Dart) => void }): JSX.Element` — renders the SVG board (viewBox `-110 -110 220 220`, board radius 100), drops a temporary marker on tap, and includes a **Miss** button that calls `onThrow` with a 0-value dart.

- [ ] **Step 1: Implement the component**

Create `src/components/Dartboard.tsx`:
```tsx
'use client';

import { useState } from 'react';
import {
  NUMBER_ORDER,
  RINGS,
  getDart,
  pointToPolar,
  polarToPoint,
  annularSectorPath,
} from '@/lib/dartboard-geometry';
import type { Dart } from '@/lib/scoring';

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

export function Dartboard({ onThrow }: { onThrow: (d: Dart) => void }) {
  const [marker, setMarker] = useState<{ x: number; y: number } | null>(null);

  function handlePointer(e: React.PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    // map client coords into the -110..110 viewBox
    const x = ((e.clientX - rect.left) / rect.width) * 220 - 110;
    const y = ((e.clientY - rect.top) / rect.height) * 220 - 110;
    const { r, angle } = pointToPolar(x, y);
    const dart = getDart(r / R, angle);
    if (!dart) return; // outside the board: ignore
    setMarker({ x, y });
    onThrow(dart);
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
        {marker && (
          <circle cx={marker.x} cy={marker.y} r={3} fill="#fde047" stroke="#000" strokeWidth={0.8} />
        )}
      </svg>
      <button
        type="button"
        onClick={() => {
          setMarker(null);
          onThrow({ base: 0, multiplier: 1, label: 'Miss' });
        }}
        className="rounded-lg bg-gray-700 px-6 py-2 text-white"
      >
        Miss / 0
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/Dartboard.tsx
git commit -m "feat: add interactive SVG dartboard component"
```

---

## Task 6: Setup wizard

**Files:**
- Create: `src/components/SetupWizard.tsx`

**Interfaces:**
- Consumes: `useGameStore` from `@/store/gameStore`; types `GameType`.
- Produces: `export function SetupWizard(): JSX.Element` — 4 steps (game type → rules → player count → names), calls `useGameStore().startGame(gameType, rules, names)` on finish.

- [ ] **Step 1: Implement the component**

Create `src/components/SetupWizard.tsx`:
```tsx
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
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/SetupWizard.tsx
git commit -m "feat: add 4-step setup wizard"
```

---

## Task 7: Scoreboard, TurnTray, PauseMenu

**Files:**
- Create: `src/components/Scoreboard.tsx`
- Create: `src/components/TurnTray.tsx`
- Create: `src/components/PauseMenu.tsx`

**Interfaces:**
- Consumes: `useGameStore`.
- Produces:
  - `export function Scoreboard(): JSX.Element` — fixed corner panel listing every player and score; highlights `currentPlayerIndex`.
  - `export function TurnTray(): JSX.Element` — shows the up-to-3 current darts, total this turn, an **Undo** button (disabled when empty), and a **Next player** button.
  - `export function PauseMenu(): JSX.Element` — a menu button toggling an overlay with **Resume** and **Reset game** (Reset calls `resetGame`).

- [ ] **Step 1: Implement Scoreboard**

Create `src/components/Scoreboard.tsx`:
```tsx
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
```

- [ ] **Step 2: Implement TurnTray**

Create `src/components/TurnTray.tsx`:
```tsx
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
```

- [ ] **Step 3: Implement PauseMenu**

Create `src/components/PauseMenu.tsx`:
```tsx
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
```

- [ ] **Step 4: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no type errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/Scoreboard.tsx src/components/TurnTray.tsx src/components/PauseMenu.tsx
git commit -m "feat: add scoreboard, turn tray, and pause menu"
```

---

## Task 8: GameScreen, WinScreen, and root wiring

**Files:**
- Create: `src/components/GameScreen.tsx`
- Create: `src/components/WinScreen.tsx`
- Create: `src/components/Game.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/app/layout.tsx` (metadata title — optional copy tweak)

**Interfaces:**
- Consumes: `useGameStore`, `Dartboard`, `Scoreboard`, `TurnTray`, `PauseMenu`, `SetupWizard`.
- Produces:
  - `export function GameScreen(): JSX.Element` — current player header + `Dartboard` (wired to `throwDart`) + `TurnTray` + `Scoreboard` + `PauseMenu`.
  - `export function WinScreen(): JSX.Element` — winner banner + **Play again** / **New game**.
  - `export function Game(): JSX.Element` — hydration-guarded root that renders by `phase`.

- [ ] **Step 1: Implement GameScreen**

Create `src/components/GameScreen.tsx`:
```tsx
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
```

- [ ] **Step 2: Implement WinScreen**

Create `src/components/WinScreen.tsx`:
```tsx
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
```

- [ ] **Step 3: Implement the hydration-guarded root**

Create `src/components/Game.tsx`:
```tsx
'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { SetupWizard } from './SetupWizard';
import { GameScreen } from './GameScreen';
import { WinScreen } from './WinScreen';

export function Game() {
  const phase = useGameStore((s) => s.phase);
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch: persisted state only exists after mount.
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return <div className="min-h-screen bg-gray-900" />;
  }

  if (phase === 'won') return <WinScreen />;
  if (phase === 'playing') return <GameScreen />;
  return <SetupWizard />;
}
```

- [ ] **Step 4: Wire up the page**

Replace `src/app/page.tsx` with:
```tsx
import { Game } from '@/components/Game';

export default function Home() {
  return <Game />;
}
```

- [ ] **Step 5: Set the app title** (in `src/app/layout.tsx`, update the `metadata` export)

```tsx
export const metadata = {
  title: 'DartCounter',
  description: '501 / 301 darts scorekeeper',
};
```

- [ ] **Step 6: Verify build and types**

Run: `npx tsc --noEmit && npm run build`
Expected: type-check passes and Next.js build succeeds.

- [ ] **Step 7: Run the full test suite**

Run: `npm test`
Expected: PASS (scoring, geometry, store).

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: wire up game screen, win screen, and root page"
```

---

## Task 9: Manual verification + deploy notes

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Manual smoke test in the browser**

Run: `npm run dev`, open the local URL on a narrow viewport (or phone). Verify:
- Setup: pick 501 → Official → 2 players → names → Start.
- Tap triple-20 region three times → header shows 501 − 180 = 321 after Next player.
- Undo removes the last dart.
- Reach a checkout on a double to trigger the Win screen; try **Play again** and **New game**.
- Refresh mid-game → state restored.
- Pause menu → Reset returns to setup.

- [ ] **Step 2: Update the README**

Replace `README.md` with:
```markdown
# DartCounter

A phone-first 501 / 301 darts scorekeeper. Tap a visual dartboard to record
throws; the app tracks scores, enforces casual or official (double-out) rules,
and keeps a live scoreboard. State persists in your browser via localStorage.

## Develop

```bash
npm install
npm run dev
```

## Test

```bash
npm test
```

## Deploy

Push to GitHub and import the repo into [Vercel](https://vercel.com/new) — no
configuration or environment variables required.
```

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: project README with develop and deploy instructions"
```

---

## Self-Review Notes

- **Spec coverage:** setup wizard (Task 6), casual/official rules (Task 2), 1–8 players (Tasks 4/6), SVG board with markers + miss (Task 5), live scoreboard (Task 7), turn tray with undo + next player (Task 7), pause/reset (Task 7), localStorage persistence + hydration guard (Tasks 4/8), win screen play-again/new-game (Task 8), tests (Tasks 2–4), Vercel deploy (Task 9). All covered.
- **Bull as double-out:** represented `base 25 / multiplier 2`, consistent across `getDart` (Task 3), `evaluateTurn` (Task 2), and tests.
- **Type consistency:** `Dart`, `Rules`, `GameType`, `Phase`, store action names (`startGame`, `throwDart`, `undoDart`, `nextPlayer`, `resetGame`, `playAgain`) match across tasks.
