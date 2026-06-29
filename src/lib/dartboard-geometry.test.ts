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
