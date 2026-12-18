import {describe, expect, it} from 'vitest';
import {decimalInput, number} from './format';

describe('decimal presentation', () => {
  it('shows no more than two decimal places without trailing zeros', () => {
    expect(number('0.50000000')).toBe('0.5');
    expect(number('0.25000000')).toBe('0.25');
    expect(number('0.25600000')).toBe('0.26');
  });

  it('removes only padding zeros from editable values', () => {
    expect(decimalInput('0.50000000')).toBe('0.5');
    expect(decimalInput('0.25000000')).toBe('0.25');
    expect(decimalInput('1.23456789')).toBe('1.23456789');
  });
});
