// 状态与类型的展示元数据：颜色永远与文字标签 + 图案同时出现，保证色弱用户可区分。
import type { UnitStatus, UnitType, WorkstationStatus } from '../types';

export interface StatusMeta {
  status: UnitStatus;
  /** 单元主状态文字标签，直接印在单元格上 */
  label: string;
  /** 图案符号（不同状态形状不同，灰度下仍可区分） */
  glyph: string;
  /** 色块颜色（仅作强调，信息不单靠颜色传递） */
  color: string;
  /** 图例与 Tooltip 的背景类名对应色 */
  textColor: string;
}

export const STATUS_META: Record<UnitStatus, StatusMeta> = {
  rented: { status: 'rented', label: '已租', glyph: '■', color: '#1f6feb', textColor: '#ffffff' },
  upcoming: { status: 'upcoming', label: '待起租', glyph: '◐', color: '#7b3fe4', textColor: '#ffffff' },
  reserved: { status: 'reserved', label: '预留', glyph: '◆', color: '#e08b00', textColor: '#ffffff' },
  vacant: { status: 'vacant', label: '空置', glyph: '○', color: '#65748b', textColor: '#ffffff' },
  unavailable: { status: 'unavailable', label: '不可租', glyph: '▨', color: '#c2c9d2', textColor: '#1f2329' }
};

export const STATUS_LIST: UnitStatus[] = ['rented', 'upcoming', 'reserved', 'vacant', 'unavailable'];

export const UNIT_TYPE_LABEL: Record<UnitType, string> = {
  private_office: '独立办公室',
  open_desk: '工位区',
  meeting_room: '会议室',
  amenity: '配套空间'
};

export const WORKSTATION_STATUS_LABEL: Record<WorkstationStatus, string> = {
  rented: '已租',
  upcoming: '待起租',
  reserved: '预留',
  vacant: '空置'
};

/** 工位区迷你条形固定顺序，保证图例与条形一一对应 */
export const WORKSTATION_STATUS_ORDER: WorkstationStatus[] = ['rented', 'upcoming', 'reserved', 'vacant'];

export const WORKSTATION_STATUS_GLYPH: Record<WorkstationStatus, string> = {
  rented: '■',
  upcoming: '◐',
  reserved: '◆',
  vacant: '○'
};

export const WORKSTATION_STATUS_COLOR: Record<WorkstationStatus, string> = {
  rented: '#1f6feb',
  upcoming: '#7b3fe4',
  reserved: '#e08b00',
  vacant: '#a8b2c1'
};
