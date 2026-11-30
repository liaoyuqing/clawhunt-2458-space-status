import type {
  Building,
  Club,
  Floor,
  FloorPlan,
  Lead
} from '../types';

export interface ReservationRequest {
  unitId: string;
  leadId: string;
  days: number;
}

export interface ReservationResult {
  reservationId: string;
  unitId: string;
  leadId: string;
  until: string;
}

/** 房态页依赖的用户侧接口。后端未就绪时用 mockAdapter 实现，对接点见 README。 */
export interface SpaceStatusApi {
  listClubs(): Promise<Club[]>;
  listBuildings(clubId: string): Promise<Building[]>;
  listFloors(buildingId: string): Promise<Floor[]>;
  getFloorPlan(floorId: string, date: string): Promise<FloorPlan>;
  listMyLeads(): Promise<Lead[]>;
  reserveUnit(req: ReservationRequest): Promise<ReservationResult>;
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}
