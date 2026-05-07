import { describe, it, expect } from 'vitest';
import { toLocalDateString } from '../dates';

describe('toLocalDateString', () => {
  it('formats a date object to YYYY-MM-DD using local components', () => {
    // We use specific components to avoid TZ issues in the test itself
    const date = new Date(2025, 5, 15); // June 15, 2025 (Local)
    expect(toLocalDateString(date)).toBe('2025-06-15');
  });

  it('handles single digit months and days correctly', () => {
    const date = new Date(2025, 0, 5); // January 5, 2025 (Local)
    expect(toLocalDateString(date)).toBe('2025-01-05');
  });

  it('is consistent across different times of the same day', () => {
    const morning = new Date(2025, 10, 20, 2, 0, 0);
    const evening = new Date(2025, 10, 20, 22, 0, 0);
    
    expect(toLocalDateString(morning)).toBe('2025-11-20');
    expect(toLocalDateString(evening)).toBe('2025-11-20');
  });
  
  it('does not use UTC components (sanity check)', () => {
    // Create a date that would be a different day in UTC vs some TZs
    // For example, 2025-06-15 01:00:00 in UTC-3 is 2025-06-15 04:00:00 UTC
    // But if we were in UTC+1, 2025-06-15 23:30:00 is 2025-06-14 22:30:00 UTC
    const date = new Date(2025, 5, 15, 23, 59, 0);
    const result = toLocalDateString(date);
    
    // The result should ALWAYS be June 15 if the local date is June 15
    expect(result).toBe('2025-06-15');
  });
});
