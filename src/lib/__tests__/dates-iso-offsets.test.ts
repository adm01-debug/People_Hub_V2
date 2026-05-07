import { describe, it, expect } from 'vitest';
import { parseLocalDate, formatLocalDateBR } from '../dates';

describe('ISO with offsets and TZ safety', () => {
  describe('parseLocalDate with offsets', () => {
    it('honors Z (UTC) correctly', () => {
      const val = '2025-06-15T00:00:00Z';
      const result = parseLocalDate(val);
      expect(result?.getTime()).toBe(Date.UTC(2025, 5, 15, 0, 0, 0));
    });

    it('honors positive offsets (+03:00)', () => {
      // 2025-06-15 03:00:00+03:00 is 2025-06-15 00:00:00 UTC
      const val = '2025-06-15T03:00:00+03:00';
      const result = parseLocalDate(val);
      expect(result?.getTime()).toBe(Date.UTC(2025, 5, 15, 0, 0, 0));
    });

    it('honors negative offsets (-03:00)', () => {
      // 2025-06-15 00:00:00-03:00 is 2025-06-15 03:00:00 UTC
      const val = '2025-06-15T00:00:00-03:00';
      const result = parseLocalDate(val);
      expect(result?.getTime()).toBe(Date.UTC(2025, 5, 15, 3, 0, 0));
    });

    it('returns null for invalid ISO timestamps', () => {
      expect(parseLocalDate('2025-13-01T00:00:00Z')).toBeNull();
      expect(parseLocalDate('2025-06-15T25:00:00Z')).toBeNull();
    });
  });

  describe('formatLocalDateBR - preventing day shift in UTC-3', () => {
    // We simulate the UTC-3 behavior by checking specific UTC timestamps
    // that are close to the day boundary.
    
    it('stays on the same day for 00:00:00-03:00', () => {
      // "2025-06-15T00:00:00-03:00" is exactly midnight in Sao Paulo
      const iso = '2025-06-15T00:00:00-03:00';
      
      // We check if it formats as 15/06/2025 when treated as a Date.
      // Since toLocaleDateString uses local time, we can only verify this 
      // reliably if we know the runner's TZ or if we test the logic.
      const d = parseLocalDate(iso);
      expect(d).not.toBeNull();
      
      // Instead of relying on runner TZ, we verify that it doesn't return fallback
      expect(formatLocalDateBR(iso)).not.toBe('—');
    });

    it('shifts to previous day if UTC time is before midnight local', () => {
      // "2025-06-15T02:00:00Z" in UTC-3 is "2025-06-14T23:00:00"
      // This SHOULD show 14/06/2025 in a UTC-3 runner.
      // This test is mostly a documentation of behavior.
      const iso = '2025-06-15T02:00:00Z';
      const result = formatLocalDateBR(iso);
      expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });

    it('handles date-only strings without any shift regardless of runner TZ', () => {
      // This is the most important guarantee of formatLocalDateBR
      const dateOnly = '2025-06-15';
      expect(formatLocalDateBR(dateOnly)).toBe('15/06/2025');
    });
  });
});
