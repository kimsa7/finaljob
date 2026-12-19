import { describe, expect, it } from 'vitest';
import { formatDate, formatMoney, formatSalaryRange } from '../src/lib/format';

describe('locale-aware formatting', () => {
  it('renders Jalali (persian calendar) dates with Persian digits for fa', () => {
    // Nowruz 1405 falls on 2026-03-21 (UTC).
    const s = formatDate('2026-03-21T00:00:00Z', 'fa');
    expect(s).toContain('۱۴۰۵');
    expect(s).toContain('فروردین');
  });

  it('renders Gregorian dates for en and hy', () => {
    expect(formatDate('2026-03-21T00:00:00Z', 'en')).toContain('2026');
    expect(formatDate('2026-03-21T00:00:00Z', 'hy')).toContain('2026');
  });

  it('formats money with zero fraction digits', () => {
    expect(formatMoney(1500000, 'IRR', 'fa')).toContain('۱٬۵۰۰٬۰۰۰');
    expect(formatMoney(1500, 'USD', 'en')).toContain('1,500');
  });

  it('returns null salary range for negotiable jobs', () => {
    expect(formatSalaryRange(null, null, 'IRR', 'fa')).toBeNull();
    expect(formatSalaryRange(1000, 2000, 'USD', 'en')).toContain('1,000');
    expect(formatSalaryRange(1000, null, 'USD', 'en')).toContain('≥');
  });
});