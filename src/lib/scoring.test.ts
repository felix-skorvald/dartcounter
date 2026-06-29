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
