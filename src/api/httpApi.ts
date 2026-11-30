// mock 适配器：与真实房态接口同形状。后端就绪后把 main.tsx 里的 createMockApi()
// 换成 createHttpApi(import.meta.env.VITE_API_BASE) 即可，页面组件无需改动。
import type { SpaceStatusApi } from './types';
import type { Building, Club, Floor, FloorPlan, Lead } from '../types';
import { BUILDINGS, CLUBS, FLOORS, MY_LEADS, buildFloorUnits, floorGrid } from './mockData';
import { addDays, isSelectableDate, todayISO } from './dateUtils';

export interface MockApiOptions {
  /** 模拟接口延迟，测试里传 0 */
  latencyMs?: number;
  /** 今天（测试固定日期用） */
  now?: () => string;
  /** 让某个方法失败，用于验证错误态 */
  failOn?: Partial<Record<keyof SpaceStatusApi, boolean>>;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function createMockApi(options: MockApiOptions = {}): SpaceStatusApi & { calls: string[] } {
  const latency = options.latencyMs ?? 0;
  const now = options.now ?? (() => todayISO());
  const calls: string[] = [];
  const reservations: { unitId: string; leadId: string; days: number; until: string }[] = [];

  async function guard<K extends keyof SpaceStatusApi>(name: K): Promise<void> {
    calls.push(name as string);
    await wait(latency);
    if (options.failOn?.[name]) {
      throw new Error(`${String(name)} 接口暂不可用`);
    }
  }

  return {
    calls,
    async listClubs(): Promise<Club[]> {
      await guard('listClubs');
      return CLUBS;
    },
    async listBuildings(clubId: string): Promise<Building[]> {
      await guard('listBuildings');
      return BUILDINGS.filter((b) => b.clubId === clubId);
    },
    async listFloors(buildingId: string): Promise<Floor[]> {
      await guard('listFloors');
      return FLOORS.filter((f) => f.buildingId === buildingId);
    },
    async getFloorPlan(floorId: string, date: string): Promise<FloorPlan> {
      await guard('getFloorPlan');
      if (!isSelectableDate(date, now())) {
        throw new Error(`日期 ${date} 超出可查看范围（今天起 180 天内）`);
      }
      const floor = FLOORS.find((f) => f.id === floorId);
      if (!floor) throw new Error(`楼层 ${floorId} 不存在`);
      const grid = floorGrid(floorId);
      const units = buildFloorUnits(floorId, date).map((u) =>
        reservations.some((r) => r.unitId === u.id) ? { ...u, status: 'reserved' as const, reservedBy: 'me' as const } : u
      );
      return {
        clubId: CLUBS.find((c) => c.id === floor.buildingId.slice(0, 6))?.id ?? CLUBS[0].id,
        buildingId: floor.buildingId,
        floorId,
        floorName: floor.name,
        columns: grid.columns,
        rows: grid.rows,
        asOfDate: date,
        units
      };
    },
    async listMyLeads(): Promise<Lead[]> {
      await guard('listMyLeads');
      return MY_LEADS;
    },
    async reserveUnit(req) {
      await guard('reserveUnit');
      if (!(req.days >= 1 && req.days <= 30)) throw new Error('预留天数需在 1~30 天之间');
      const until = addDays(now(), req.days);
      reservations.push({ unitId: req.unitId, leadId: req.leadId, days: req.days, until });
      return { reservationId: `rsv-${reservations.length}`, unitId: req.unitId, leadId: req.leadId, until };
    }
  };
}
