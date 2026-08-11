import { describe, expect, test } from 'bun:test';

import {
  calculatePressure,
  encodePetScene,
  normalizeSignals,
  resolvePetScene,
} from './state-engine.js';

describe('normalizeSignals', () => {
  test('clamps counts and rejects non-numeric values', () => {
    expect(
      normalizeSignals({
        notifications: -4,
        tasks: '7.4',
        overdue: 'nope',
        githubUnread: 120,
      }),
    ).toMatchObject({
      notifications: 0,
      tasks: 7,
      overdue: 0,
      githubUnread: 99,
    });
  });
});

describe('resolvePetScene', () => {
  test.each([
    [{}, 'calm'],
    [{ tasks: 10 }, 'attentive'],
    [{ justArrived: true }, 'curious'],
    [{ overdue: 1 }, 'busy'],
    [{ overdue: 3 }, 'saturated'],
    [{ focus: true, overdue: 8 }, 'focused'],
    [{ quiet: true, focus: true }, 'sleeping'],
    [{ hostConnected: false }, 'sleeping'],
    [{ completedBurst: true }, 'celebrating'],
  ])('maps %o to %s', (signals, expectedMood) => {
    expect(resolvePetScene(signals).mood).toBe(expectedMood);
  });

  test('keeps a completion burst from hiding meaningful pressure', () => {
    expect(resolvePetScene({ completedBurst: true, overdue: 4 }).mood).toBe('saturated');
  });

  test('adds pressure for an imminent meeting', () => {
    const signals = normalizeSignals({ meetingInMinutes: 10 });
    expect(calculatePressure(signals)).toBe(2);
  });

  test('produces a minimal versioned device payload', () => {
    const payload = JSON.parse(encodePetScene(resolvePetScene({ tasks: 10 })));
    expect(payload).toEqual({
      v: 1,
      mood: 'attentive',
      color: '#5cb8ff',
      intensity: 0.16,
      cadenceMs: 4200,
    });
  });
});
