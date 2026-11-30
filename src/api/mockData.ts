// 虚构 mock 数据：会所、楼栋、楼层、空间单元与工位。
// 覆盖 4 种状态、30 天内到期（租赁到期与预留到期各若干）、待起租与不可租，
// 并故意在他人预留单元上塞入 companyName，用来验证顾问视角脱敏只在展示层发生。
import type { Building, Club, Floor, SpaceUnit, UnitStatus, UnitType, Workstation, WorkstationStatus } from '../types';
import { addDays, diffDays } from './dateUtils';

export const CLUBS: Club[] = [
  { id: 'club-hx', name: '河畔会所（虚构）' },
  { id: 'club-cy', name: '晨屿会所（虚构）' }
];

export const BUILDINGS: Building[] = [
  { id: 'bld-hx-a', clubId: 'club-hx', name: 'A 座' },
  { id: 'bld-hx-b', clubId: 'club-hx', name: 'B 座' },
  { id: 'bld-cy-a', clubId: 'club-cy', name: '甲楼' }
];

export const FLOORS: Floor[] = [
  { id: 'flr-a7', buildingId: 'bld-hx-a', name: '7 层' },
  { id: 'flr-a8', buildingId: 'bld-hx-a', name: '8 层' },
  { id: 'flr-b3', buildingId: 'bld-hx-b', name: '3 层' },
  { id: 'flr-cy5', buildingId: 'bld-cy-a', name: '5 层' }
];

interface UnitSeed {
  code: string;
  type: UnitType;
  x: number;
  y: number;
  w: number;
  h: number;
  workstations: WorkstationStatus[];
  /** 各状态的分组参数：企业名（虚构）、起止偏移天数等 */
}

const FICTIONAL_COMPANIES = ['青禾智能', '云汀物流', '墨川设计', '南屿数据', '听澜教育', '霁月生物'];

let idSeq = 0;
function nextId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${String(idSeq).padStart(4, '0')}`;
}

function makeWorkstations(unitCode: string, statuses: WorkstationStatus[], asOf: string): Workstation[] {
  return statuses.map((status, idx) => {
    const code = `${unitCode}-${String(idx + 1).padStart(2, '0')}`;
    // 同一单元内各工位分属不同企业，避免平面上千篇一律
    // 以单元号数字部分错开企业，同一单元内各工位尽量分属不同企业
    const unitNum = Number(unitCode.replace(/\D/g, '').slice(-2)) || 1;
    const company = FICTIONAL_COMPANIES[(idx + unitNum * 2) % FICTIONAL_COMPANIES.length];
    const ws: Workstation = {
      id: nextId('ws'),
      code,
      status,
      companyName: null,
      leaseEnd: null,
      leaseStart: null,
      reservedBy: null,
      reservedUntil: null
    };
    if (status === 'rented') {
      ws.companyName = company;
      // 每个已租单元里第一个工位在 30 天内到期（用来演示斜纹），其余在 95 天以后到期
      const soon = idx === 0;
      ws.leaseEnd = addDays(asOf, soon ? 8 + idx * 3 : 95 + idx * 17);
    } else if (status === 'upcoming') {
      ws.companyName = company;
      ws.leaseStart = addDays(asOf, 21 + idx * 5);
      ws.leaseEnd = addDays(asOf, 380);
    } else if (status === 'reserved') {
      ws.reservedBy = idx % 2 === 0 ? 'other' : 'me';
      // 首个预留工位 12 天后到期（验证预留状态的斜纹），其余 45 天以后
      ws.reservedUntil = addDays(asOf, idx === 0 ? 12 : 45 + idx * 4);
    }
    // 待起租 / 已租 / 预留的工位都带企业线索，顾问视角是否展示由展示层决定
    if (ws.reservedBy) ws.companyName = company;
    return ws;
  });
}

function aggregate(workstations: Workstation[]): { status: UnitStatus; companyName: string | null; leaseEnd: string | null; leaseStart: string | null; reservedBy: 'me' | 'other' | null; reservedUntil: string | null } {
  const online = workstations.filter((w) => w.status === 'rented');
  const upcoming = workstations.filter((w) => w.status === 'upcoming');
  const reserved = workstations.filter((w) => w.status === 'reserved');
  const vacant = workstations.filter((w) => w.status === 'vacant');
  if (online.length >= Math.max(upcoming.length, reserved.length, vacant.length) && online.length > 0) {
    const first = online[0];
    return {
      status: 'rented',
      companyName: first.companyName,
      leaseEnd: online.map((w) => w.leaseEnd).sort()[0] ?? null,
      leaseStart: null,
      reservedBy: null,
      reservedUntil: null
    };
  }
  if (upcoming.length > 0 && upcoming.length >= reserved.length && upcoming.length >= vacant.length) {
    return { status: 'upcoming', companyName: upcoming[0].companyName, leaseEnd: upcoming[0].leaseEnd, leaseStart: upcoming[0].leaseStart, reservedBy: null, reservedUntil: null };
  }
  if (reserved.length > 0 && reserved.length >= vacant.length) {
    return { status: 'reserved', companyName: reserved[0].companyName, leaseEnd: null, leaseStart: null, reservedBy: reserved[0].reservedBy, reservedUntil: reserved[0].reservedUntil };
  }
  if (vacant.length > 0) {
    return { status: 'vacant', companyName: null, leaseEnd: null, leaseStart: null, reservedBy: null, reservedUntil: null };
  }
  return { status: 'unavailable', companyName: null, leaseEnd: null, leaseStart: null, reservedBy: null, reservedUntil: null };
}

const FLOOR_SEEDS: Record<string, UnitSeed[]> = {
  'flr-a7': [
    { code: 'A7-01', type: 'private_office', x: 1, y: 1, w: 4, h: 4, workstations: ['rented', 'rented', 'rented', 'rented'] },
    { code: 'A7-02', type: 'private_office', x: 5, y: 1, w: 3, h: 4, workstations: ['rented', 'rented', 'rented'] },
    { code: 'A7-03', type: 'private_office', x: 8, y: 1, w: 3, h: 4, workstations: ['upcoming', 'upcoming', 'upcoming', 'vacant'] },
    { code: 'A7-16', type: 'meeting_room', x: 11, y: 1, w: 3, h: 4, workstations: [] },
    { code: 'A7-04', type: 'private_office', x: 1, y: 5, w: 3, h: 3, workstations: ['reserved', 'reserved', 'vacant'] },
    { code: 'A7-05', type: 'private_office', x: 4, y: 5, w: 3, h: 3, workstations: ['vacant', 'vacant', 'vacant', 'vacant'] },
    { code: 'A7-06', type: 'private_office', x: 7, y: 5, w: 4, h: 3, workstations: ['rented', 'rented', 'upcoming', 'vacant'] },
    { code: 'A7-17', type: 'amenity', x: 11, y: 5, w: 3, h: 3, workstations: [] },
    { code: 'A7-07', type: 'open_desk', x: 1, y: 8, w: 7, h: 3, workstations: ['rented', 'rented', 'rented', 'upcoming', 'reserved', 'reserved', 'vacant', 'vacant', 'vacant', 'vacant'] },
    { code: 'A7-08', type: 'open_desk', x: 8, y: 8, w: 6, h: 3, workstations: ['rented', 'rented', 'rented', 'rented', 'rented', 'vacant', 'vacant', 'reserved'] },
    { code: 'A7-09', type: 'private_office', x: 1, y: 11, w: 4, h: 3, workstations: ['rented', 'rented'] },
    { code: 'A7-10', type: 'private_office', x: 5, y: 11, w: 3, h: 3, workstations: ['reserved', 'reserved', 'reserved'] },
    { code: 'A7-11', type: 'private_office', x: 8, y: 11, w: 3, h: 3, workstations: ['vacant', 'vacant'] },
    { code: 'A7-12', type: 'private_office', x: 11, y: 8, w: 3, h: 6, workstations: ['rented', 'rented', 'rented', 'rented', 'rented'] }
  ],
  'flr-a8': [
    { code: 'A8-01', type: 'open_desk', x: 1, y: 1, w: 6, h: 4, workstations: ['rented', 'rented', 'upcoming', 'vacant', 'vacant', 'vacant'] },
    { code: 'A8-02', type: 'open_desk', x: 7, y: 1, w: 6, h: 4, workstations: ['rented', 'reserved', 'reserved', 'vacant', 'vacant'] },
    { code: 'A8-03', type: 'private_office', x: 1, y: 5, w: 5, h: 4, workstations: ['rented', 'rented', 'rented'] },
    { code: 'A8-04', type: 'private_office', x: 6, y: 5, w: 4, h: 4, workstations: ['vacant', 'vacant', 'vacant', 'vacant'] },
    { code: 'A8-05', type: 'private_office', x: 10, y: 5, w: 4, h: 4, workstations: ['upcoming', 'upcoming'] }
  ],
  'flr-b3': [
    { code: 'B3-01', type: 'private_office', x: 1, y: 1, w: 4, h: 3, workstations: ['rented', 'rented'] },
    { code: 'B3-02', type: 'open_desk', x: 5, y: 1, w: 5, h: 3, workstations: ['rented', 'reserved', 'vacant', 'vacant'] }
  ],
  'flr-cy5': [
    { code: 'CY5-01', type: 'open_desk', x: 1, y: 1, w: 6, h: 3, workstations: ['rented', 'vacant', 'vacant'] },
    { code: 'CY5-02', type: 'private_office', x: 7, y: 1, w: 3, h: 3, workstations: ['reserved', 'reserved'] }
  ]
};

const UNIT_BY_FLOOR: Record<string, string> = {};
for (const f of FLOORS) UNIT_BY_FLOOR[f.id] = f.buildingId;

export function buildFloorUnits(floorId: string, asOf: string): SpaceUnit[] {
  idSeq = 0;
  const seeds = FLOOR_SEEDS[floorId] ?? [];
  return seeds.map((seed) => {
    const workstations = makeWorkstations(seed.code, seed.workstations, asOf);
    const agg = aggregate(workstations);
    const status = workstations.length === 0 && seed.type !== 'open_desk' && seed.type !== 'private_office' ? 'unavailable' : agg.status;
    const expiring = workstations.some((w) => {
      const end = w.status === 'rented' ? w.leaseEnd : w.status === 'reserved' ? w.reservedUntil : null;
      if (!end) return false;
      const d = diffDays(asOf, end);
      return d >= 0 && d < 30;
    });
    return {
      id: `${floorId}-${seed.code.toLowerCase()}`,
      code: seed.code,
      floorId,
      buildingId: UNIT_BY_FLOOR[floorId] ?? '',
      type: seed.type,
      planX: seed.x,
      planY: seed.y,
      planW: seed.w,
      planH: seed.h,
      workstationCount: workstations.length,
      status,
      companyName: agg.companyName,
      leaseEnd: agg.leaseEnd,
      leaseStart: agg.leaseStart,
      reservedBy: agg.reservedBy,
      reservedUntil: agg.reservedUntil,
      expiringSoon: expiring,
      workstations
    } satisfies SpaceUnit;
  });
}

export function floorGrid(floorId: string): { columns: number; rows: number } {
  const seeds = FLOOR_SEEDS[floorId] ?? [];
  let columns = 12;
  let rows = 10;
  for (const s of seeds) {
    columns = Math.max(columns, s.x + s.w - 1);
    rows = Math.max(rows, s.y + s.h - 1);
  }
  return { columns, rows };
}

export const MY_LEADS = [
  { id: 'lead-1001', name: '周女士（虚构）', companyName: '青禾智能', stage: '方案确认' },
  { id: 'lead-1002', name: '李先生（虚构）', companyName: '云汀物流', stage: '初次接洽' },
  { id: 'lead-1003', name: '王女士（虚构）', companyName: '墨川设计', stage: '需求澄清' }
];