import { describe, expect, it } from 'vitest';
import { DAY_STARTS, between, hourAt, placeOf } from './draw-day';

describe('a day drawn down the fold', () => {
  const hours = Array.from({ length: 24 }, (_, hour) => (hour === 21 ? 60 : hour === 0 ? 30 : 0));

  it('is true to each hour at its middle, and closes over midnight', () => {
    hours.forEach((seconds, hour) => expect(between(hours, hour + 0.5)).toBeCloseTo(seconds));
    expect(between(hours, 24.5)).toBeCloseTo(30);
    expect(between(hours, 24)).toBeCloseTo(15);
  });

  it('finds the hour under a pointer', () => {
    for (let hour = 0; hour < 24; hour++) expect(hourAt(placeOf(hour) + 0.01)).toBe(hour);
    expect(hourAt(0)).toBe(DAY_STARTS);
    expect(hourAt(1)).toBe(DAY_STARTS - 1);
  });
});
