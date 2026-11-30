import { formatPercent } from '../domain/summary';
import type { FloorSummary } from '../types';

/** 汇总卡片：两种口径的出租率都显示分子 / 分母，颜色不参与信息传递。 */
export function SummaryCards({ summary }: { summary: FloorSummary }) {
  const { occupancy, signed } = summary;
  const pct = (p: { numerator: number; denominator: number }) => (p.denominator ? (p.numerator / p.denominator) * 100 : 0);
  return (
    <section className="cards" aria-label="房态汇总" data-testid="summary-cards">
      <article className="card" data-card="occupancy">
        <div className="card__label">出租率（在租口径）</div>
        <div className="card__value" data-testid="occupancy-percent">{formatPercent(occupancy)}</div>
        <div className="card__fraction">
          分子 <strong data-testid="occupancy-num">{occupancy.numerator}</strong> / 分母{' '}
          <strong data-testid="occupancy-den">{occupancy.denominator}</strong> 个工位
        </div>
        <div className="card__bar"><span style={{ width: `${pct(occupancy)}%` }} /></div>
      </article>
      <article className="card" data-card="signed">
        <div className="card__label">出租率（签约口径，含待起租）</div>
        <div className="card__value" data-testid="signed-percent">{formatPercent(signed)}</div>
        <div className="card__fraction">
          分子 <strong data-testid="signed-num">{signed.numerator}</strong> / 分母 <strong data-testid="signed-den">{signed.denominator}</strong> 个工位
        </div>
        <div className="card__bar"><span style={{ width: `${pct(signed)}%` }} /></div>
      </article>
      <article className="card" data-card="rented">
        <div className="card__label">在租工位</div>
        <div className="card__value" data-testid="count-rented">{summary.rentedCount}</div>
        <div className="card__fraction">■ 已出租并已起租</div>
      </article>
      <article className="card" data-card="upcoming">
        <div className="card__label">待起租工位</div>
        <div className="card__value" data-testid="count-upcoming">{summary.upcomingCount}</div>
        <div className="card__fraction">◐ 已签约、尚未起租</div>
      </article>
      <article className="card" data-card="reserved">
        <div className="card__label">预留工位</div>
        <div className="card__value" data-testid="count-reserved">{summary.reservedCount}</div>
        <div className="card__fraction">◆ 含我的预留与他人预留</div>
      </article>
      <article className="card" data-card="vacant">
        <div className="card__label">空置工位</div>
        <div className="card__value" data-testid="count-vacant">{summary.vacantCount}</div>
        <div className="card__fraction">○ 可立即洽谈</div>
      </article>
      <article className="card card--warn" data-card="expiring">
        <div className="card__label">30 天内到期工位</div>
        <div className="card__value" data-testid="count-expiring">{summary.expiringSoonCount}</div>
        <div className="card__fraction">/// 租赁或预留到期</div>
      </article>
    </section>
  );
}
