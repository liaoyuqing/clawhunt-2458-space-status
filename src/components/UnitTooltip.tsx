import type { SpaceUnit } from '../types';
import type { TooltipLine } from '../domain/masking';

export function unitTooltipId(unit: SpaceUnit): string {
  return `unit-tip-${unit.code.replace(/[^a-zA-Z0-9-]/g, '')}`;
}

/** 悬停 Tooltip 的正文：每行「标签：值」，值文本已经过角色脱敏。 */
export function UnitTooltip({ lines, testId = 'unit-tooltip' }: { lines: TooltipLine[]; testId?: string }) {
  return (
    <div role="tooltip" className="tip" data-testid={testId}>
      {lines.map((l) => (
        <div className="tip__row" key={l.label}>
          <span className="tip__k">{l.label}</span>
          <span className="tip__v">{l.value}</span>
        </div>
      ))}
    </div>
  );
}
