import { describe, it, expect } from 'vitest';
import { formatLocalDateBR } from '../dates';

describe('formatLocalDateBR', () => {
  it('formats valid ISO date-only strings correctly', () => {
    expect(formatLocalDateBR('2025-06-15')).toBe('15/06/2025');
  });

  it('returns fallback for invalid inputs', () => {
    expect(formatLocalDateBR(null)).toBe('—');
    expect(formatLocalDateBR(undefined)).toBe('—');
    expect(formatLocalDateBR('')).toBe('—');
    expect(formatLocalDateBR('invalid-date')).toBe('—');
    expect(formatLocalDateBR('2025-02-30')).toBe('—'); // Invalid calendar date
  });

  it('passes Intl.DateTimeFormatOptions correctly', () => {
    const options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' };
    const result = formatLocalDateBR('2025-06-15', options);
    // Locale is pt-BR, so month should be 'junho'
    expect(result.toLowerCase()).toContain('junho');
    expect(result).toContain('2025');
  });

  it('handles custom fallback string', () => {
    expect(formatLocalDateBR(null, {}, 'Não disponível')).toBe('Não disponível');
  });

  it('handles timestamptz (ISO with time and zone)', () => {
    // Note: Behavior for timestamptz depends on the local timezone of the runner
    // as it falls through to new Date(value).toLocaleDateString().
    // We just check it returns a string and not the fallback.
    const result = formatLocalDateBR('2025-06-15T10:00:00Z');
    expect(result).not.toBe('—');
    expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/);
  });
});
