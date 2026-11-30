import { describe, expect, it } from 'vitest';
import { buildSummary, formatPercent } from '../src/domain/summary';
import { floorUnits, TODAY } from './fixtures';
import { isExpiringSoon, maxSelectableDate, addDays } from '../src/api/dateUtils';
import { UNIT_STATUSES } from '../src/types';

describe('汇总卡片口径', () => {
  const units = floorUnits('flr-a7');
  const s = buildSummary(units, TODAY);

  it('所有工位都被分进四类之一，分母 = 四类之和', () => {
    const sum = s.rentedCount + s.upcomingCount + s.reservedCount + s.vacantCount;
    expect(s.occupancy.denominator).toBe(sum);
    expect(s.signed.denominator).toBe(sum);
  });

  it('在租口径分子只算在租，签约口径把待起租计入分子', () => {
    expect(s.occupancy.numerator).toBe(s.rentedCount);
    expect(s.signed.numerator).toBe(s.rentedCount + s.upcomingCount);
  });

  it('汇总数字与工位明细逐条重算一致（不按单元计）', () => {
    const all = units.flatMap((u) => u.workstations);
    expect(s.rentedCount).toBe(all.filter((w) => w.status === 'rented').length);
    expect(s.upcomingCount).toBe(all.filter((w) => w.status === 'upcoming').length);
    expect(s.reservedCount).toBe(all.filter((w) => w.status === 'reserved').length);
    expect(s.vacantCount).toBe(all.filter((w) => w.status === 'vacant').length);
  });

  it('30 天内到期工位：判定窗口为 [0, 30) 天', () => {
    expect(isExpiringSoon(addDays(TODAY, 29), TODAY)).toBe(true);
    expect(isExpiringSoon(addDays(TODAY, 30), TODAY)).toBe(false);
    expect(isExpiringSoon(addDays(TODAY, 31), TODAY)).toBe(false);
    expect(isExpiringSoon(addDays(TODAY, -1), TODAY)).toBe(false);
    expect(s.expiringSoonCount).toBeGreaterThan(0);
  });

  it('百分比格式固定一位小数', () => {
    expect(formatPercent({ numerator: 1, denominator: 3 })).toBe('33.3%');
    expect(formatPercent({ numerator: 0, denominator: 0 })).toBe('0.0%');
  });
});

describe('mock 覆盖度', () => {
  it('mock 覆盖 4 种状态 + 不可租 + 30 天内到期', () => {
    const units = floorUnits('flr-a7');
    const statuses = new Set(units.map((u) => u.status));
    for (const st of UNIT_STATUSES) expect(statuses.has(st)).toBe(true);
    expect(units.some((u) => u.expiringSoon)).toBe(true);
    expect(units.some((u) => u.type === 'open_desk' && u.workstationCount > 0)).toBe(true);
  });

  it('日期可选范围是今天起 180 天', () => {
    expect(maxSelectableDate(TODAY)).toBe(addDays(TODAY, 180));
  });
});