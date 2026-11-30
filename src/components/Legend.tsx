import { STATUS_LIST, STATUS_META, WORKSTATION_STATUS_COLOR, WORKSTATION_STATUS_GLYPH, WORKSTATION_STATUS_LABEL, WORKSTATION_STATUS_ORDER } from '../domain/meta';

/**
 * 图例固定在楼层平面右上角。每一条都是「色块 + 图案 + 文字」三件套，
 * 关闭颜色后仍可依靠图案与文字区分状态（AC 2）。
 */
export function Legend() {
  return (
    <aside className="legend" aria-label="房态图例" data-testid="floor-legend">
      <div className="legend__title">图例</div>
      {STATUS_LIST.map((s) => {
        const meta = STATUS_META[s];
        return (
          <div className="legend__row" key={s} data-legend-status={s}>
            <span className="legend__swatch" style={{ background: meta.color, color: meta.textColor }} aria-hidden="true">
              {meta.glyph}
            </span>
            <span>
              {meta.label} {meta.glyph}
            </span>
          </div>
        );
      })}
      <div className="legend__row" data-legend-status="expiring">
        <span className="legend__swatch legend__swatch--expiring" aria-hidden="true">
          ///
        </span>
        <span>30 天内到期（斜纹叠加）</span>
      </div>
      <div className="legend__row" data-legend-status="corner">
        <span className="legend__swatch" style={{ background: '#7b3fe4', position: 'relative' }} aria-hidden="true">
          <i className="legend__corner" />
        </span>
        <span>待起租（右上角标 ◤）</span>
      </div>
      <div className="legend__note">工位区迷你条形自左向右依次为：</div>
      {WORKSTATION_STATUS_ORDER.map((s) => (
        <div className="legend__row" key={s}>
          <span className="legend__swatch" style={{ background: WORKSTATION_STATUS_COLOR[s], color: '#fff' }} aria-hidden="true">
            {WORKSTATION_STATUS_GLYPH[s]}
          </span>
          <span>
            {WORKSTATION_STATUS_LABEL[s]} {WORKSTATION_STATUS_GLYPH[s]}
          </span>
        </div>
      ))}
    </aside>
  );
}
