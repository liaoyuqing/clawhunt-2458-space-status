// 汇总口径：按工位数统计，而不是按单元数统计。
import type { FloorSummary, SpaceUnit } from '../types';
import { isExpiringSoon } from '../api/dateUtils';

function blank(): FloorSummary {
  return {
    occupancy: { numerator: 0, denominator: 0 },
    signed: { numerator: 0, denominator: 0 },
    rentedCount: 0,
    upcomingCount: 0,
    reservedCount: 0,
    vacantCount: 0,
    expiringSoonCount: 0,
    totalWorkstations: 0
  };
}

export function buildSummary(units: SpaceUnit[], asOfDate: string, isExpiring = isExpiringSoon): FloorSummary {
  const s = blank();
  for (const unit of units) {
    if (unit.type === 'amenity') continue; // 配套空间不计入可租工位
    for (const ws of unit.workstations) {
      s.totalWorkstations += 1;
      switch (ws.status) {
        case 'rented':
          s.rentedCount += 1;
          break;
        case 'upcoming':
          s.upcomingCount += 1;
          break;
        case 'reserved':
          s.reservedCount += 1;
          break;
        case 'vacant':
          s.vacantCount += 1;
          break;
      }
      if (isExpiring(ws.leaseEnd, asOfDate) && ws.status === 'rented') {
        s.expiringSoonCount += 1;
      } else if (ws.status === 'reserved' && isExpiring(ws.reservedUntil, asOfDate)) {
        s.expiringSoonCount += 1;
      }
    }
  }
  const denominator = s.rentedCount + s.upcomingCount + s.reservedCount + s.vacantCount;
  s.occupancy = { numerator: s.rentedCount, denominator };
  s.signed = { numerator: s.rentedCount + s.upcomingCount, denominator };
  return s;
}

export function formatPercent(part: { numerator: number; denominator: number }): string {
  if (part.denominator === 0) return '0.0%';
  return `${((part.numerator / part.denominator) * 100).toFixed(1)}%`;
}

export function workstationCountByStatus(unit: SpaceUnit): Record<string, number> {
  const out: Record<string, number> = { rented: 0, upcoming: 0, reserved: 0, vacant: 0 };
  for (const ws of unit.workstations) out[ws.status] = (out[ws.status] ?? 0) + 1;
  return out;
}
