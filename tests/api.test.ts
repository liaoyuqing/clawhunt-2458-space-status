import { describe, expect, it } from 'vitest';
import { createMockApi } from '../src/api/mockApi';
import { TODAY } from './fixtures';

describe('mock 适配器', () => {
  const api = createMockApi({ latencyMs: 0, now: () => TODAY });

  it('会所 → 楼栋 → 楼层逐级联动', async () => {
    const clubs = await api.listClubs();
    expect(clubs.length).toBeGreaterThan(0);
    const buildings = await api.listBuildings(clubs[0].id);
    expect(buildings.every((b) => b.clubId === clubs[0].id)).toBe(true);
    const floors = await api.listFloors(buildings[0].id);
    expect(floors.length).toBeGreaterThan(0);
  });

  it('未来 60 天的房态可按届时日期返回', async () => {
    const plan = await api.getFloorPlan('flr-a7', '2027-01-29');
    expect(plan.asOfDate).toBe('2027-01-29');
    expect(plan.units.length).toBeGreaterThan(0);
  });

  it('超出 180 天范围时拒绝请求（与页面日期控件上限一致）', async () => {
    await expect(api.getFloorPlan('flr-a7', '2027-06-30')).rejects.toThrow(/180/);
  });

  it('预留接口返回保留到期日，预留天数校验 1~30', async () => {
    const res = await api.reserveUnit({ unitId: 'flr-a7-a7-05', leadId: 'lead-1001', days: 7 });
    expect(res.until).toBe('2026-12-07');
    await expect(api.reserveUnit({ unitId: 'x', leadId: 'lead-1001', days: 45 })).rejects.toThrow();
  });
});
