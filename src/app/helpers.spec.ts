import { day, isOpen, total } from './helpers';

describe('helpers', () => {
  it('moves a date across a year end', () => {
    expect(day(3, new Date(2026, 11, 30))).toBe('2027-01-02');
  });

  it('totals lines and treats empty inputs as zero', () => {
    expect(total([{ quantity: 2, unitPrice: 10.5 }, { quantity: null, unitPrice: 99 }])).toBe(21);
  });

  it('counts only open and part-done documents as open', () => {
    expect(['Open', 'Partial', 'Completed', 'Cancelled'].filter(status => isOpen({ status }))).toEqual(['Open', 'Partial']);
  });
});
