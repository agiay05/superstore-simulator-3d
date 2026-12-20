import { describe, it, expect } from 'vitest';
import { STARTING_CASH, shelfPrice, customerDemand, clampPlayerPosition, movementWithinLimit, customerRating, customerSatisfaction } from './index.js';

describe('economy', () => {
  it('starts at $40', () => expect(STARTING_CASH).toBe(40));
  it('calculates markup', () => expect(shelfPrice(2.5, .2)).toBe(3));
  it('demand falls as price rises', () => expect(customerDemand(12, 10)).toBeLessThan(customerDemand(10, 10)));
});
describe('server-safe gameplay helpers', () => {
  it('clamps movement to the store boundary', () => expect(clampPlayerPosition(99, -99)).toEqual({ x: 7.8, z: -7.8 }));
  it('allows realistic movement', () => expect(movementWithinLimit({ x: 0, z: 0 }, { x: 1, z: 0 }, .2)).toBe(true));
  it('rejects teleport-sized movement', () => expect(movementWithinLimit({ x: 0, z: 0 }, { x: 7, z: 7 }, .1)).toBe(false));
  it('rewards quick service and penalizes long waits', () => expect(customerSatisfaction(3)).toBeGreaterThan(customerSatisfaction(25)));
  it('keeps rating within one to five stars', () => {
    expect(customerRating(0, 100, 100, 100)).toBeGreaterThanOrEqual(1);
    expect(customerRating(100, 0, 500, 100)).toBeLessThanOrEqual(5);
  });
});
