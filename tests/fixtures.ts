import { buildFloorUnits } from '../src/api/mockData';
import type { Role, SpaceUnit } from '../src/types';

export const CONSULTANT: Role = { id: 'consultant', name: '招商顾问', canSeeReservationOwner: false };
export const OPERATOR: Role = { id: 'operator', name: '运营管理员', canSeeReservationOwner: true };
export const TODAY = '2026-11-30';

export function floorUnits(floorId = 'flr-a7'): SpaceUnit[] {
  return buildFloorUnits(floorId, TODAY);
}

export function unitByCode(code: string, floorId = 'flr-a7'): SpaceUnit {
  const u = floorUnits(floorId).find((x) => x.code === code);
  if (!u) throw new Error(`fixture 缺少单元 ${code}`);
  return u;
}
