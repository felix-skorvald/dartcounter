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
