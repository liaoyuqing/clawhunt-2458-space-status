// 房态域模型：字段与后端房态接口（GET /api/v1/sales/floors/{floorId}/space-status）约定一致，
// 后端未就绪时由 src/api/mockApi.ts 提供同一形状的 mock 数据。

export type UnitStatus = 'rented' | 'upcoming' | 'reserved' | 'vacant' | 'unavailable';
export type UnitType = 'private_office' | 'open_desk' | 'meeting_room' | 'amenity';
export type WorkstationStatus = 'rented' | 'upcoming' | 'reserved' | 'vacant';

export interface Workstation {
  id: string;
  code: string;
  status: WorkstationStatus;
  companyName: string | null;
  leaseEnd: string | null;
  leaseStart: string | null;
  reservedBy: 'me' | 'other' | null;
  reservedUntil: string | null;
}

export interface SpaceUnit {
  id: string;
  code: string;
  floorId: string;
  buildingId: string;
  type: UnitType;
  /** CSS Grid 列起点（从 1 开始） */
  planX: number;
  /** CSS Grid 行起点（从 1 开始） */
  planY: number;
  planW: number;
  planH: number;
  workstationCount: number;
  status: UnitStatus;
  companyName: string | null;
  leaseEnd: string | null;
  leaseStart: string | null;
  reservedBy: 'me' | 'other' | null;
  reservedUntil: string | null;
  /** 离查询日期不足 30 天到期（租赁或预留） */
  expiringSoon: boolean;
  workstations: Workstation[];
}

export interface FloorPlan {
  clubId: string;
  buildingId: string;
  floorId: string;
  floorName: string;
  /** 平面网格最大列数、行数，决定网格尺寸 */
  columns: number;
  rows: number;
  asOfDate: string;
  units: SpaceUnit[];
}

export interface FloorSummary {
  /** 在租口径：在租工位 / 可租工位（在租 + 待起租 + 预留 + 空置） */
  occupancy: { numerator: number; denominator: number };
  /** 签约口径：已签约工位 / 可租工位，待起租计入分子 */
  signed: { numerator: number; denominator: number };
  rentedCount: number;
  upcomingCount: number;
  reservedCount: number;
  vacantCount: number;
  expiringSoonCount: number;
  totalWorkstations: number;
}

export interface Club {
  id: string;
  name: string;
}

export interface Building {
  id: string;
  clubId: string;
  name: string;
}

export interface Floor {
  id: string;
  buildingId: string;
  name: string;
}

export interface Lead {
  id: string;
  name: string;
  companyName: string;
  stage: string;
}

export interface Role {
  id: 'consultant' | 'operator';
  name: string;
  /** 顾问视角下他人预留的企业名一律不展示 */
  canSeeReservationOwner: boolean;
}

export const UNIT_STATUSES: UnitStatus[] = ['rented', 'upcoming', 'reserved', 'vacant', 'unavailable'];
