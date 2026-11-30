import { Legend } from './Legend';
import { UnitCell } from './UnitCell';
import type { FloorPlan, Role, SpaceUnit } from '../types';

export interface FloorCanvasProps {
  plan: FloorPlan;
  role: Role;
  onHover?: (unit: SpaceUnit | null, el: HTMLElement | null) => void;
  onOpen: (unit: SpaceUnit) => void;
}

/**
 * 按 plan_x / plan_y / plan_w / plan_h 把空间单元摆到 CSS Grid 上。
 * 网格尺寸与位置全部由数据驱动（grid-column / grid-row 的 span），不写死在样式里。
 */
export function FloorCanvas({ plan, role, onHover, onOpen }: FloorCanvasProps) {
  return (
    <section
      className="floor"
      aria-label={`${plan.floorName} 楼层平面`}
      data-testid="floor-canvas"
      data-columns={plan.columns}
      data-rows={plan.rows}
    >
      <div className="floor__caption">
        {plan.floorName} · {plan.units.length} 个空间单元 · 房态日期 {plan.asOfDate}
      </div>
      <Legend />
      <div
        className="floor__grid"
        data-testid="floor-grid"
        style={{
          gridTemplateColumns: `repeat(${plan.columns}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${plan.rows}, minmax(64px, auto))`
        }}
      >
        {plan.units.map((unit) => (
          <UnitCell key={unit.id} unit={unit} role={role} onHover={onHover} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}
