import { describe, it, expect } from 'vitest';
import { safeFormatDistanceToNow } from '../dates';
import { subDays, addDays, subHours } from 'date-fns';

describe('safeFormatDistanceToNow', () => {
  it('returns fallback for null or undefined', () => {
    expect(safeFormatDistanceToNow(null)).toBe('—');
    expect(safeFormatDistanceToNow(undefined)).toBe('—');
    expect(safeFormatDistanceToNow(null, {}, 'N/A')).toBe('N/A');
  });

  it('returns fallback for invalid dates', () => {
    expect(safeFormatDistanceToNow('invalid-date')).toBe('—');
    expect(safeFormatDistanceToNow(NaN)).toBe('—');
  });

  it('formats past intervals correctly', () => {
    const twoDaysAgo = subDays(new Date(), 2);
    // date-fns formatDistanceToNow uses "about 2 days" etc.
    expect(safeFormatDistanceToNow(twoDaysAgo)).toContain('2 days');
  });

  it('formats future intervals correctly', () => {
    const twoDaysFromNow = addDays(new Date(), 2);
    expect(safeFormatDistanceToNow(twoDaysFromNow, { addSuffix: true })).toContain('in 2 days');
  });

  it('handles Date objects, numbers (timestamps), and strings', () => {
    const now = new Date();
    const oneHourAgo = subHours(now, 1);
    
    expect(safeFormatDistanceToNow(oneHourAgo)).toContain('about 1 hour');
    expect(safeFormatDistanceToNow(oneHourAgo.getTime())).toContain('about 1 hour');
    expect(safeFormatDistanceToNow(oneHourAgo.toISOString())).toContain('about 1 hour');
  });

  it('respects date-fns options (like locale)', () => {
    // Note: We'd need to import a locale to test this fully, 
    // but we can verify the options object is passed by checking addSuffix
    const threeDaysAgo = subDays(new Date(), 3);
    const resultWithSuffix = safeFormatDistanceToNow(threeDaysAgo, { addSuffix: true });
    expect(resultWithSuffix).toMatch(/3 days ago|há 3 dias/);
  });
});
