import { describe, expect, it } from 'vitest';
import { compact, effectiveProductPrice, formatMoney, productPrice } from '@/lib/format';

describe('formatMoney', () => {
  it('formats minor units as currency', () => {
    expect(formatMoney(1299, 'USD')).toContain('12.99');
    expect(formatMoney()).toContain('0.00');
    expect(productPrice({ price: 1000, sale_price: 500, is_on_sale: true, currency: 'USD' })).toContain('5.00');
    expect(productPrice({ price: 1000, sale_price: 0, is_on_sale: false, currency: 'USD' })).toContain('10.00');
    expect(productPrice({})).toContain('0.00');
    expect(effectiveProductPrice({ price: 1000, sale_price: null, is_on_sale: true })).toBe(1000);
    expect(compact([1, null, undefined, 2])).toEqual([1, 2]);
  });
});
