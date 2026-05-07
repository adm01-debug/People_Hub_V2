import { describe, it, expect } from 'vitest';
import { parseLocalDate } from '../dates';

describe('parseLocalDate - strict validation for date-only lookalikes', () => {
  it('returns null for malformed ISO strings that look like date-only', () => {
    const malformed = [
      '2099-06-2',    // missing digit in day
      '2099/06/22',   // wrong separator
      '06-22-2099',   // wrong order
      '20991-06-22',  // too many digits in year
      'abcd-ef-gh',   // not numbers
      '2099-6-22',    // missing digit in month
      '2099-06-222',  // too many digits in day
      ' 2099-06-22',  // leading space (if not handled by trim or regex)
      '2099-06-22 '   // trailing space (if not handled by trim or regex)
    ];

    malformed.forEach(val => {
      // Some of these might be accepted by new Date(val) if they fall through,
      // but parseLocalDate should return null if it's not a perfect match
      // or if it's an invalid date.
      const result = parseLocalDate(val);
      
      // If the regex /^\d{4}-\d{2}-\d{2}$/ fails, it goes to new Date(trimmed).
      // We want to ensure that these specific ones don't produce a valid date 
      // when they were intended to be YYYY-MM-DD.
      if (val.trim().length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
         // This is the date-only path
      } else {
         // This is the fall-through path
      }
      
      // Actually, for "2099-06-22 ", trim() is called, so it should be valid.
      if (val.trim() === '2099-06-22') {
        expect(parseLocalDate(val)).not.toBeNull();
      } else {
        expect(parseLocalDate(val)).toBeNull();
      }
    });
  });

  it('returns null for calendar-invalid dates (normalization check)', () => {
    const invalidDates = [
      '2099-02-30',
      '2025-02-29',
      '2025-13-01',
      '2025-06-31',
      '2025-00-15',
      '2025-06-00'
    ];

    invalidDates.forEach(val => {
      expect(parseLocalDate(val)).toBeNull();
    });
  });

  it('correctly parses legitimate date-only strings', () => {
    const valid = '2025-06-15';
    const result = parseLocalDate(valid);
    expect(result).toBeInstanceOf(Date);
    expect(result?.getFullYear()).toBe(2025);
    expect(result?.getMonth()).toBe(5); // June
    expect(result?.getDate()).toBe(15);
  });
});
