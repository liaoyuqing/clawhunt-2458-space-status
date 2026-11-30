import { STATUS_META } from '../domain/meta';
import { unitOwnerText } from '../domain/masking';
import type { Role, SpaceUnit } from '../types';
import { workstationCountByStatus } from '../domain/summary';
import { MiniBar } from './MiniBar';

export interface UnitCellProps {
  unit: SpaceUnit;
  role: Role;
  onHover?: (unit: SpaceUnit | null, el: HTMLElement | null) => void;
  onOpen: (unit: SpaceUnit) => void;
}

/**
 * 楼层平面上的单个空间单元：
 * - 主状态色块 + 图案 + 文字标签（色弱可用）
 * - expiringSoon 叠加斜纹，待起租带右上角标
 * - 工位区显示各状态数量迷你条形
 * - 顾问视角下他人预留只显示「他人预留」
 */
export function UnitCell({ unit, role, onHover, onOpen }: UnitCellProps) {
  const meta = STATUS_META[unit.status];
  const owner = unitOwnerText(role, unit);
  const isDeskArea = unit.type === 'open_desk';
  const counts = workstationCountByStatus(unit);
  const classes = [
    'unit',
    `unit--${unit.status}`,
    unit.expiringSoon ? 'unit--expiring' : '',
    isDeskArea ? 'unit--desks' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      style={{
        gridColumn: `${unit.planX} / span ${unit.planW}`,
        gridRow: `${unit.planY} / span ${unit.planH}`
      }}
      data-testid={`unit-${unit.code}`}
      data-unit-id={unit.id}
      data-status={unit.status}
      data-expiring={unit.expiringSoon ? 'true' : 'false'}
      aria-label={[
        unit.code,
        meta.label,
        unit.workstationCount > 0 ? `${unit.workstationCount} 个工位` : '无工位',
        unit.expiringSoon ? '30 天内到期' : ''
      ]
        .filter(Boolean)
        .join(' ')}
      onMouseEnter={(e) => onHover?.(unit, e.currentTarget)}
      onMouseLeave={() => onHover?.(null, null)}
      onFocus={(e) => onHover?.(unit, e.currentTarget)}
      onBlur={() => onHover?.(null, null)}
      onClick={() => onOpen(unit)}
    >
      {unit.status === 'upcoming' ? (
        <>
          <i className="unit__corner" data-testid="corner-marker" aria-hidden="true" />
          <span className="unit__corner-label" aria-hidden="true">起</span>
        </>
      ) : null}
      <span className="unit__head">
        <span className="unit__glyph" aria-hidden="true">{meta.glyph}</span>
        <span className="unit__code">{unit.code}</span>
        <span className="unit__status">{meta.label}</span>
      </span>
      {owner ? <span className="unit__owner">{owner}</span> : null}
      {unit.expiringSoon ? (
        <span className="unit__meta">
          到期 {unit.status === 'reserved' ? unit.reservedUntil ?? '' : unit.leaseEnd ?? ''}
        </span>
      ) : null}
      {isDeskArea ? <MiniBar counts={counts} total={unit.workstationCount} /> : null}
      {unit.status === 'vacant' ? <span className="unit__hint" aria-hidden="true">可洽谈</span> : null}
    </button>
  );
}