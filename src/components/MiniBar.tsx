import { WORKSTATION_STATUS_COLOR, WORKSTATION_STATUS_GLYPH, WORKSTATION_STATUS_LABEL, WORKSTATION_STATUS_ORDER } from '../domain/meta';

/** 工位区单元内的各状态数量迷你条形 + 数量文字（数量部分不依赖颜色）。 */
export function MiniBar({ counts, total }: { counts: Record<string, number>; total: number }) {
  if (total <= 0) return null;
  return (
    <div className="mini-bar-wrap" data-testid="mini-bar">
      <div className="mini-bar" role="img" aria-label={WORKSTATION_STATUS_ORDER.map((s) => `${WORKSTATION_STATUS_LABEL[s]} ${counts[s] ?? 0}`).join('，')}>
        {WORKSTATION_STATUS_ORDER.map((s) => {
          const n = counts[s] ?? 0;
          if (!n) return null;
          return (
            <span
              key={s}
              className={`mini-bar__seg mini-bar__seg--${s}`}
              style={{ width: `${(n / total) * 100}%`, background: WORKSTATION_STATUS_COLOR[s] }}
              data-status={s}
              data-count={n}
            />
          );
        })}
      </div>
      <div className="mini-counts">
        {WORKSTATION_STATUS_ORDER.map((s) => (
          <span key={s} data-count-status={s}>
            {WORKSTATION_STATUS_GLYPH[s]}
            {WORKSTATION_STATUS_LABEL[s]}
            {counts[s] ?? 0}
          </span>
        ))}
      </div>
    </div>
  );
}
