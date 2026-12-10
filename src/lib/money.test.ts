import { describe, expect, test } from 'vitest';
import { amountToInput, formatMoney, parseAmount } from './money';

describe('parseAmount', () => {
  test.each([
    ['1250', 125000],
    ['1,250.50', 125050],
    ['  99.9 ', 9990],
    ['0.01', 1],
    ['1,25,000', 12500000],
  ])('parses %j into %i paise', (input, want) => {
    expect(parseAmount(input)).toBe(want);
  });

  test.each(['', 'abc', '-50', '0', '0.00', '12.345', '1.2.3'])(
    'rejects %j',
    (input) => {
      expect(parseAmount(input)).toBeNull();
    },
  );
});

describe('formatMoney', () => {
  test('uses Indian digit grouping for rupees and drops .00', () => {
    expect(formatMoney(12500000, 'INR')).toBe('₹1,25,000');
  });

  test('keeps paise when present', () => {
    expect(formatMoney(125050, 'INR')).toBe('₹1,250.50');
  });

  test('shows a minus sign for negative values', () => {
    expect(formatMoney(-5000, 'INR')).toBe('-₹50');
  });

  test('formats other currencies', () => {
    expect(formatMoney(123456, 'USD')).toBe('$1,234.56');
  });
});

describe('amountToInput', () => {
  test.each([
    [125000, '1250'],
    [125050, '1250.50'],
    [5, '0.05'],
  ])('turns %i paise back into %j for editing', (minor, want) => {
    expect(amountToInput(minor)).toBe(want);
  });
});
