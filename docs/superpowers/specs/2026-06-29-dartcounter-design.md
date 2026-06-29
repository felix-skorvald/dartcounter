# DartCounter — Design Spec

**Date:** 2026-06-29
**Status:** Approved

A phone-first web app for tracking 501 / 301 darts games. Players are entered up
front, then take turns; each turn you tap a visual dartboard to record where the 3
darts landed, the app keeps score, and a live scoreboard is always visible.

## Goals

- Track scoring for 501 and 301 games for 1–8 players.
- Record darts by tapping a real (SVG) dartboard.
- Always-visible scoreboard.
- Survive an accidental refresh (localStorage).
- Deploy easily to Vercel.

## Non-Goals (YAGNI)

- No accounts, backend, or database.
- No online multiplayer / multi-device sync.
- No match history / statistics beyond the current game.
- No "double in" rule (only Casual and Official double-out).

## Tech Stack

- **Next.js (App Router) + TypeScript + Tailwind CSS**.
- Fully client-side; deployed to **Vercel**.
- State: **Zustand** with the `persist` middleware → `localStorage`.
- Tests: **Vitest** for the pure scoring + geometry modules.
- Phone-first, responsive layout.

## Screen Flow

```
Setup wizard → Game screen → Win screen
   ├ Step 1: Game type (501 / 301)
   ├ Step 2: Rules (Casual / Official double-out)
   ├ Step 3: Number of players (1–8)
   └ Step 4: Enter player names
```

## Game Screen Layout (phone portrait)

- **Center:** the SVG dartboard (primary interactive element).
- **Top:** current player's name + remaining score, large and bold.
- **Current turn tray:** 3 dart slots filling in as you tap (e.g. `T20 · 20 · —`),
  with an **Undo last dart** button.
- **"Next player"** button to confirm the turn and advance.
- **Scoreboard** pinned in a corner: every player with their remaining score;
  current player highlighted.
- **Pause/menu** button (top corner) → Resume, **Reset game** (back to setup), with
  a confirmation prompt.

## Dartboard Component

- Programmatically generated SVG: 20 numbered wedges, each with single (inner +
  outer area), a **triple** ring, a **double** ring, plus the outer **25** ring and
  inner **bullseye (50)**.
- Tapping a region registers one dart with its base value and multiplier
  (e.g. triple-20 = 60).
- A **Miss / 0** button records a dart that misses the board.
- Each tap drops a marker showing where the dart landed; markers clear when the turn
  is confirmed.
- Standard dartboard number order around the wedges:
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5.

## Scoring Logic (pure, testable module)

Lives in its own module, decoupled from the UI.

- Each dart subtracts `baseValue × multiplier` from the player's remaining score.
- **Casual rules:**
  - Reaching exactly 0 → **win**.
  - Going below 0 → **bust**: the turn's darts are voided, the score reverts to its
    value at the start of the turn, and play advances.
- **Official (double-out) rules:**
  - Reaching exactly 0 **on a double or the bullseye** → **win**.
  - Reaching exactly 0 on a non-double, OR landing on exactly **1**, OR going below
    0 → **bust** (revert + advance).
- A turn ends after 3 darts or when the player wins/busts.
- Win → Win screen showing the winner, with **Play again** (same players, fresh
  scores) and **New game** (back to setup).

## State Shape (Zustand, persisted)

```ts
{
  gameType: 501 | 301,
  rules: 'casual' | 'official',
  players: { name: string; score: number; startScore: number }[],
  currentPlayerIndex: number,
  currentTurnDarts: { base: number; multiplier: 1 | 2 | 3; label: string }[],
  winnerIndex: number | null,
  phase: 'setup' | 'playing' | 'won',
}
```

- **Tap dart:** push onto `currentTurnDarts` (max 3).
- **Undo:** pop the last dart from `currentTurnDarts`.
- **Next player:** apply scoring rules to the committed darts (win/bust/normal),
  clear `currentTurnDarts`, advance `currentPlayerIndex` (wrapping), or set
  `phase = 'won'`.
- **Reset:** clear back to `phase = 'setup'`.

## Component Breakdown

- `SetupWizard` — the 4-step setup flow.
- `GameScreen` — orchestrates the playing phase layout.
- `Dartboard` — the interactive SVG board + Miss button.
- `Scoreboard` — corner list of players/scores.
- `TurnTray` — current 3 darts + Undo + Next player.
- `PauseMenu` — resume / reset.
- `WinScreen` — winner + play again / new game.
- `lib/scoring.ts` — pure rules engine.
- `lib/dartboard-geometry.ts` — wedge/ring → value mapping and SVG path generation.
- `store/gameStore.ts` — Zustand store with persist.

## Testing

- Vitest unit tests for `lib/scoring.ts`: normal subtraction, bust on below-zero,
  Casual win at 0, Official double-out win, Official bust on non-double 0, bust on
  score = 1, turn-revert behavior.
- A small test for `lib/dartboard-geometry.ts`: segment → value mapping is correct
  for representative angles/radii.

## Deployment

- Standard Next.js project; push to GitHub, import into Vercel, deploy. No env vars
  or backend required.
