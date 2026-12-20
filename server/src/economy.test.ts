import { describe, it, expect } from 'vitest';
import { customerRating, customerSatisfaction, movementWithinLimit } from '@marketverse/shared';

describe('authoritative store rules', () => {
  it('rejects implausible movement updates', () => {
    expect(movementWithinLimit({ x: 0, z: 0 }, { x: 8, z: 8 }, 0.1)).toBe(false);
  });
  it('awards a higher service score for a short queue', () => {
    expect(customerSatisfaction(4)).toBeGreaterThan(customerSatisfaction(20));
  });
  it('reduces store rating when customers are lost', () => {
    const healthy = customerRating(10, 0, 50, 10);
    const poor = customerRating(2, 8, 10, 10);
    expect(healthy).toBeGreaterThan(poor);
  });
  it('keeps the rating inside the supported range', () => {
    expect(customerRating(0, 50, 50, 50)).toBeGreaterThanOrEqual(1);
    expect(customerRating(50, 0, 250, 50)).toBeLessThanOrEqual(5);
  });
});
