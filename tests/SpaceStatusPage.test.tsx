import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { SpaceStatusPage } from '../src/pages/SpaceStatusPage';
import { UnitCell } from '../src/components/UnitCell';
import { UnitTooltip } from '../src/components/UnitTooltip';
import { Legend } from '../src/components/Legend';
import { buildTooltipLines } from '../src/domain/masking';
import { createMockApi } from '../src/api/mockApi';
import { buildFloorUnits } from '../src/api/mockData';
import { buildSummary, formatPercent } from '../src/domain/summary';
import { CONSULTANT, OPERATOR, TODAY, unitByCode } from './fixtures';

afterEach(cleanup);

const api = () => createMockApi({ latencyMs: 0, now: () => TODAY });

async function renderPage(extra: Partial<Parameters<typeof SpaceStatusPage>[0]> = {}) {
  const navigate = vi.fn();
  const utils = render(<SpaceStatusPage api={api()} today={TODAY} navigate={navigate} {...extra} />);
  await waitFor(() => expect(screen.getByTestId('floor-canvas')).toBeInTheDocument(), { timeout: 5000 });
  return { ...utils, navigate };
}

describe('AC 3 · 顾问视角下他人预留单元 Tooltip 不显示企业名', () => {
  it('悬停他人预留单元 A7-10：Tooltip 显示「他人预留」，不含任何企业名', () => {
    const unit = unitByCode('A7-10');
    render(
      <div>
        <UnitCell unit={unit} role={CONSULTANT} onOpen={() => {}} />
        <UnitTooltip lines={buildTooltipLines(CONSULTANT, unit)} />
      </div>
    );
    const tip = screen.getByRole('tooltip');
    expect(tip).toHaveTextContent('A7-10');
    expect(tip).toHaveTextContent('独立办公室');
    expect(tip).toHaveTextContent('工位数');
    expect(tip).toHaveTextContent('他人预留');
    expect(tip).not.toHaveTextContent(unit.companyName as string);
    expect(tip.innerHTML).not.toContain(unit.companyName as string);
  });

  it('单元卡片本身也不显示他人预留的企业名', () => {
    const unit = unitByCode('A7-10');
    render(<UnitCell unit={unit} role={CONSULTANT} onOpen={() => {}} />);
    const cell = screen.getByTestId('unit-A7-10');
    expect(cell).not.toHaveTextContent(unit.companyName as string);
    expect(cell).toHaveTextContent('预留');
  });

  it('页面集成：悬停他人预留单元，工具提示层无企业名', async () => {
    await renderPage();
    const unit = unitByCode('A7-10');
    fireEvent.mouseEnter(screen.getByTestId('unit-A7-10'));
    const tip = await screen.findByTestId('unit-tooltip');
    expect(tip).toHaveTextContent('他人预留');
    expect(tip.textContent ?? '').not.toContain(unit.companyName as string);
    fireEvent.mouseLeave(screen.getByTestId('unit-A7-10'));
    await waitFor(() => expect(screen.queryByTestId('unit-tooltip')).toBeNull());
  });

  it('反向对照：运营管理员视角同一单元仍显示企业名（证明不是数据本身就缺）', () => {
    const unit = unitByCode('A7-10');
    render(<UnitTooltip lines={buildTooltipLines(OPERATOR, unit)} />);
    expect(screen.getByRole('tooltip')).toHaveTextContent(unit.companyName as string);
  });

  it('已租单元 Tooltip 显示企业名与到期日', () => {
    const unit = unitByCode('A7-01');
    render(<UnitTooltip lines={buildTooltipLines(CONSULTANT, unit)} />);
    const tip = screen.getByRole('tooltip');
    expect(tip).toHaveTextContent(unit.companyName as string);
    expect(tip).toHaveTextContent(unit.leaseEnd as string);
  });
});

describe('AC 4 · 点击「用此单元报价」跳转 URL 带该单元 id', () => {
  it('从空置单元的抽屉点击报价按钮，跳转 URL 的 unitId 等于该单元 id', async () => {
    const { navigate } = await renderPage();
    const unit = unitByCode('A7-05');
    fireEvent.click(screen.getByTestId('unit-A7-05'));
    const btn = await screen.findByTestId('quote-button');
    fireEvent.click(btn);
    expect(navigate).toHaveBeenCalledTimes(1);
    const url = navigate.mock.calls[0][0] as string;
    const parsed = new URL(url, 'https://app.example.test');
    expect(parsed.pathname).toBe('/sales/quotes/new');
    expect(parsed.searchParams.get('unitId')).toBe(unit.id);
    expect(parsed.searchParams.get('floorId')).toBe('flr-a7');
    expect(url).toContain(unit.id);
  });

  it('已租单元同样可发起报价，URL 仍带单元 id', async () => {
    const { navigate } = await renderPage();
    const unit = unitByCode('A7-01');
    fireEvent.click(screen.getByTestId('unit-A7-01'));
    fireEvent.click(await screen.findByTestId('quote-button'));
    const url = navigate.mock.calls[0][0] as string;
    expect(url).toContain(`unitId=${unit.id}`);
  });
});

describe('AC 1 / AC 2 · 状态可辨认与图例', () => {
  it('楼层平面渲染 4 种状态 + 不可租，30 天内到期与待起租角标均存在', async () => {
    await renderPage();
    for (const st of ['rented', 'upcoming', 'reserved', 'vacant', 'unavailable']) {
      expect(document.querySelectorAll(`[data-status="${st}"]`).length).toBeGreaterThan(0);
    }
    expect(document.querySelectorAll('[data-expiring="true"]').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('corner-marker').length).toBeGreaterThan(0);
  });

  it('每个单元的主状态都以文字标签 + 图案呈现，不只靠颜色', async () => {
    await renderPage();
    const units = buildFloorUnits('flr-a7', TODAY);
    const label = { rented: '已租', upcoming: '待起租', reserved: '预留', vacant: '空置', unavailable: '不可租' } as const;
    const glyph = { rented: '■', upcoming: '◐', reserved: '◆', vacant: '○', unavailable: '▨' } as const;
    for (const u of units) {
      const cell = screen.getByTestId(`unit-${u.code}`);
      expect(cell).toHaveTextContent(label[u.status]);
      expect(cell).toHaveTextContent(glyph[u.status]);
    }
  });

  it('图例覆盖全部状态、到期斜纹与待起租角标', () => {
    render(<Legend />);
    const legend = screen.getByTestId('floor-legend');
    for (const [key, text] of [
      ['rented', '已租'], ['upcoming', '待起租'], ['reserved', '预留'], ['vacant', '空置'], ['unavailable', '不可租'],
      ['expiring', '30 天内到期（斜纹叠加）'], ['corner', '待起租（右上角标 ◤）']
    ] as const) {
      const row = legend.querySelector(`[data-legend-status="${key}"]`);
      expect(row, `图例缺少 ${key}`).not.toBeNull();
      expect(row).toHaveTextContent(text);
    }
  });

  it('灰度模式下所有单元文字标签与图案仍在（信息不依赖颜色）', async () => {
    await renderPage();
    fireEvent.click(screen.getByText('灰度自查（关闭颜色）'));
    await waitFor(() => expect(screen.getByTestId('space-status-page')).toHaveAttribute('data-grayscale', 'true'));
    expect(document.querySelector('.app--grayscale')).not.toBeNull();
    expect(screen.getByTestId('unit-A7-01')).toHaveTextContent('已租');
    expect(screen.getByTestId('unit-A7-05')).toHaveTextContent('○');
  });

  it('工位区单元显示各状态数量迷你条形', async () => {
    await renderPage();
    const desk = screen.getByTestId('unit-A7-07');
    const bar = within(desk).getByTestId('mini-bar');
    expect(bar.querySelectorAll('[data-status]').length).toBeGreaterThanOrEqual(4);
    expect(desk).toHaveTextContent('■已租3');
    expect(desk).toHaveTextContent('○空置4');
  });
});

describe('顶部筛选与汇总', () => {
  it('汇总卡片显示两种口径的分子 / 分母与五类工位数', async () => {
    await renderPage();
    // 数字与 buildSummary 对同一份 mock 的计算结果逐项对齐（不手写魔数）
    const expected = buildSummary(buildFloorUnits('flr-a7', TODAY), TODAY);
    expect(screen.getByTestId('occupancy-num')).toHaveTextContent(String(expected.occupancy.numerator));
    expect(screen.getByTestId('occupancy-den')).toHaveTextContent(String(expected.occupancy.denominator));
    expect(screen.getByTestId('signed-num')).toHaveTextContent(String(expected.signed.numerator));
    expect(screen.getByTestId('signed-den')).toHaveTextContent(String(expected.signed.denominator));
    expect(screen.getByTestId('count-rented')).toHaveTextContent(String(expected.rentedCount));
    expect(screen.getByTestId('count-upcoming')).toHaveTextContent(String(expected.upcomingCount));
    expect(screen.getByTestId('count-reserved')).toHaveTextContent(String(expected.reservedCount));
    expect(screen.getByTestId('count-vacant')).toHaveTextContent(String(expected.vacantCount));
    expect(screen.getByTestId('count-expiring')).toHaveTextContent(String(expected.expiringSoonCount));
    expect(screen.getByTestId('occupancy-percent')).toHaveTextContent(formatPercent(expected.occupancy));
    // 两种口径分母相同、签约口径分子 = 在租 + 待起租
    expect(expected.signed.denominator).toBe(expected.occupancy.denominator);
    expect(expected.signed.numerator).toBe(expected.occupancy.numerator + expected.upcomingCount);
    expect(Number(screen.getByTestId('count-expiring').textContent)).toBeGreaterThan(0);
  });

  it('日期默认今天，上限为今天 + 180 天', async () => {
    await renderPage();
    const input = screen.getByTestId('date-input') as HTMLInputElement;
    expect(input.value).toBe(TODAY);
    expect(input.max).toBe('2027-05-29');
    expect(input.min).toBe(TODAY);
  });

  it('切楼层 Tab 后平面重新加载', async () => {
    await renderPage();
    expect(screen.getByTestId('floor-canvas')).toHaveAttribute('aria-label', '7 层 楼层平面');
    fireEvent.click(screen.getByTestId('floor-tab-flr-a8'));
    await waitFor(() => expect(screen.getByTestId('floor-canvas')).toHaveAttribute('aria-label', '8 层 楼层平面'));
    expect(screen.getByTestId('unit-A8-01')).toBeInTheDocument();
  });

  it('选中未来日期后按届时房态取数', async () => {
    await renderPage();
    fireEvent.change(screen.getByTestId('date-input'), { target: { value: '2027-01-15' } });
    await waitFor(() => expect(screen.getByTestId('floor-canvas')).toHaveTextContent('2027-01-15'));
  });

  it('空置单元抽屉提供「为我的线索预留」并调用预留接口', async () => {
    const mockApi = api();
    render(<SpaceStatusPage api={mockApi} today={TODAY} navigate={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('floor-canvas')).toBeInTheDocument());
    fireEvent.click(screen.getByTestId('unit-A7-05'));
    expect(await screen.findByLabelText('预留与报价')).toBeInTheDocument();
    expect(within(screen.getByLabelText('预留与报价')).getByRole('heading', { name: '为我的线索预留' })).toBeInTheDocument();
    // 未选线索直接提交会提示
    fireEvent.click(screen.getByTestId('reserve-button'));
    expect(await screen.findByRole('alert')).toHaveTextContent('请选择本人线索');
    expect(mockApi.calls).not.toContain('reserveUnit');
  });

  it('非空置单元不提供预留表单（他人预留不可被抢占）', async () => {
    await renderPage();
    fireEvent.click(screen.getByTestId('unit-A7-10'));
    await screen.findByTestId('quote-button');
    await waitFor(() => expect(screen.getByText('工位明细（3）')).toBeInTheDocument());
    expect(screen.queryByTestId('reserve-button')).toBeNull();
  });
});