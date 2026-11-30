import { describe, expect, it } from 'vitest';
import { buildTooltipLines, tooltipText, unitOwnerText, workstationOwnerText } from '../src/domain/masking';
import { CONSULTANT, OPERATOR, unitByCode } from './fixtures';

describe('顾问视角脱敏（AC 3 的纯逻辑层）', () => {
  it('他人预留单元：顾问视角 Tooltip 不出现企业名，只显示「他人预留」', () => {
    const unit = unitByCode('A7-10'); // 3 个他人预留工位，mock 里故意带 companyName
    expect(unit.status).toBe('reserved');
    expect(unit.reservedBy).toBe('other');
    expect(unit.companyName).toBeTruthy(); // 数据层确有企业名，证明脱敏发生在展示层
    const lines = buildTooltipLines(CONSULTANT, unit);
    expect(lines.find((l) => l.label === '状态')?.value).toBe('他人预留');
    expect(lines.find((l) => l.label === '企业')).toBeUndefined();
    expect(tooltipText(CONSULTANT, unit)).not.toContain(unit.companyName as string);
    expect(unitOwnerText(CONSULTANT, unit)).toBeNull();
  });

  it('他人预留单元：运营管理员视角仍可见企业名（脱敏不是数据丢失）', () => {
    const unit = unitByCode('A7-10');
    const lines = buildTooltipLines(OPERATOR, unit);
    expect(lines.find((l) => l.label === '企业')?.value).toBe(unit.companyName);
  });

  it('已租单元 Tooltip 含企业名与到期日', () => {
    const unit = unitByCode('A7-01');
    const lines = buildTooltipLines(CONSULTANT, unit);
    expect(lines.find((l) => l.label === '企业')?.value).toBe(unit.companyName);
    expect(lines.find((l) => l.label === '到期日')?.value).toBe(unit.leaseEnd);
  });

  it('工位明细中的他人预留工位只显示「他人预留」', () => {
    const unit = unitByCode('A7-10');
    // 该单元 3 个预留工位里混有「本人预留」，只对他人预留做脱敏
    expect(unit.workstations.some((w) => w.reservedBy === 'other')).toBe(true);
    for (const ws of unit.workstations.filter((w) => w.reservedBy === 'other')) {
      const text = workstationOwnerText(CONSULTANT, ws);
      expect(text).toBe('他人预留');
      expect(text).not.toContain(ws.companyName as string);
    }
  });
});