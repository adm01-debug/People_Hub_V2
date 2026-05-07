import { describe, it, expect } from 'vitest';
import { parseLocalDate } from '../dates';

describe('parseLocalDate - strict validation for date-only lookalikes', () => {
  it('returns null for malformed ISO strings that look like date-only', () => {
    // These should return null because they fail the regex and/or produce invalid dates
    const malformed = [
      '2099-06-2',    // missing digit in day -> new Date() accepts this as 2099-06-02
      '2099/06/22',   // wrong separator -> new Date() accepts this
      '06-22-2099',   // wrong order -> new Date() accepts this
      '20991-06-22',  // too many digits in year -> Invalid Date
      'abcd-ef-gh',   // not numbers -> Invalid Date
      '2099-6-22',    // missing digit in month -> new Date() accepts this
      '2099-06-222',  // too many digits in day -> new Date() accepts this as 2099-07-12
    ];

    malformed.forEach(val => {
      // The current implementation allows these if new Date(trimmed) accepts them.
      // We are testing the current behavior OR if we want to enforce strictness.
      // The user asked to "garantir retorno null" for these specific formats.
      expect(parseLocalDate(val)).toBeNull();
    });
  });

  it('handles spaces correctly', () => {
    expect(parseLocalDate(' 2025-06-15 ')).not.toBeNull();
    expect(parseLocalDate('2025-06-15')).not.toBeNull();
  });

  it('returns null for calendar-invalid dates (normalization check)', () => {
// ... keep existing code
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
