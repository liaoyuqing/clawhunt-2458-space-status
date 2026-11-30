// 展示层脱敏：无论接口返回什么，顾问视角下他人预留的企业名都不能出现在任何文字里。
import type { Role, SpaceUnit, Workstation } from '../types';
import { UNIT_TYPE_LABEL } from './meta';

export const OTHER_RESERVED_TEXT = '他人预留';
export const PROTECTED_OWNER_TEXT = '企业信息受保护';

export function revealReservedOwner(role: Role, unit: SpaceUnit): boolean {
  return unit.status === 'reserved' && unit.reservedBy === 'other' ? role.canSeeReservationOwner : true;
}

export function unitOwnerText(role: Role, unit: SpaceUnit): string | null {
  if (unit.status === 'reserved' && unit.reservedBy === 'other') {
    return role.canSeeReservationOwner ? unit.companyName : null;
  }
  if (unit.status === 'vacant' || unit.status === 'unavailable') return null;
  return unit.companyName;
}

export function workstationOwnerText(_role: Role, ws: Workstation): string {
  if (ws.status === 'reserved' && ws.reservedBy === 'other') return OTHER_RESERVED_TEXT;
  if (ws.status === 'reserved') return ws.companyName ? `我的预留 · ${ws.companyName}` : '我的预留';
  if (ws.status === 'vacant') return '—';
  return ws.companyName ?? PROTECTED_OWNER_TEXT;
}

export function unitTypeText(unit: SpaceUnit): string {
  return unit.type === 'open_desk' ? `${UNIT_TYPE_LABEL[unit.type]}（${unit.workstationCount} 个工位）` : UNIT_TYPE_LABEL[unit.type];
}

export interface TooltipLine {
  label: string;
  value: string;
}

export function buildTooltipLines(role: Role, unit: SpaceUnit): TooltipLine[] {
  const lines: TooltipLine[] = [
    { label: '单元号', value: unit.code },
    { label: '类型', value: unitTypeText(unit) },
    { label: '工位数', value: String(unit.workstationCount) }
  ];
  if (unit.status === 'rented') {
    lines.push({ label: '状态', value: '已租' });
    lines.push({ label: '企业', value: unit.companyName ?? PROTECTED_OWNER_TEXT });
    lines.push({ label: '到期日', value: unit.leaseEnd ?? '未登记' });
  } else if (unit.status === 'upcoming') {
    lines.push({ label: '状态', value: '待起租' });
    lines.push({ label: '企业', value: unit.companyName ?? PROTECTED_OWNER_TEXT });
    lines.push({ label: '起租日', value: unit.leaseStart ?? '未登记' });
  } else if (unit.status === 'reserved') {
    const mine = unit.reservedBy === 'me';
    lines.push({ label: '状态', value: mine ? '我的预留' : OTHER_RESERVED_TEXT });
    const owner = unitOwnerText(role, unit);
    if (owner) lines.push({ label: '企业', value: owner });
    lines.push({ label: '保留至', value: unit.reservedUntil ?? '未登记' });
  } else if (unit.status === 'vacant') {
    lines.push({ label: '状态', value: '空置，可立即洽谈' });
  } else {
    lines.push({ label: '状态', value: '不可租（消防通道或设备间）' });
  }
  if (unit.expiringSoon) {
    lines.push({ label: '提醒', value: '30 天内到期，需跟进续约' });
  }
  return lines;
}

export function tooltipText(role: Role, unit: SpaceUnit): string {
  return buildTooltipLines(role, unit)
    .map((l) => `${l.label}：${l.value}`)
    .join('\n');
}