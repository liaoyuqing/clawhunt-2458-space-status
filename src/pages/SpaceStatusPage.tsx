import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, MessagePlugin, Radio } from 'tdesign-react';
import type { Building, Club, Floor, FloorPlan, Lead, Role, SpaceUnit } from '../types';
import type { SpaceStatusApi } from '../api/types';
import { createMockApi } from '../api/mockApi';
import { isSelectableDate, maxSelectableDate, todayISO } from '../api/dateUtils';
import { buildSummary } from '../domain/summary';
import { buildTooltipLines } from '../domain/masking';
import { FloorCanvas } from '../components/FloorCanvas';
import { SummaryCards } from '../components/SummaryCards';
import { UnitDrawer, buildQuoteUrl } from '../components/UnitDrawer';
import type { TooltipLine } from '../domain/masking';

export interface SpaceStatusPageProps {
  /** 依赖注入：默认 mock，后端就绪后换成 createHttpApi */
  api?: SpaceStatusApi;
  /** 今天（组件测试固定日期） */
  today?: string;
  /** 报价编辑页路由；只作为跳转路径使用，不参与任何数据请求 */
  quotePath?: string;
  /** 跳转实现，默认 window.location.assign */
  navigate?: (url: string) => void;
  initialClubId?: string;
}

const DEFAULT_QUOTE_PATH = '/sales/quotes/new';

export function SpaceStatusPage({
  api: apiProp,
  today = todayISO(),
  quotePath = DEFAULT_QUOTE_PATH,
  navigate,
  initialClubId
}: SpaceStatusPageProps) {
  const api = useMemo(() => apiProp ?? createMockApi({ latencyMs: 60, now: () => today }), [apiProp, today]);
  const go = navigate ?? ((url: string) => window.location.assign(url));

  const [grayscale, setGrayscale] = useState(false);
  const [role] = useState<Role>({ id: 'consultant', name: '招商顾问', canSeeReservationOwner: false });

  const [clubs, setClubs] = useState<Club[]>([]);
  const [clubId, setClubId] = useState<string>(initialClubId ?? '');
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [buildingId, setBuildingId] = useState('');
  const [floors, setFloors] = useState<Floor[]>([]);
  const [floorId, setFloorId] = useState('');
  const [date, setDate] = useState(today);
  const [plan, setPlan] = useState<FloorPlan | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<SpaceUnit | null>(null);
  const [hover, setHover] = useState<{ unit: SpaceUnit; el: HTMLElement } | null>(null);
  const [tipPos, setTipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [lastReserved, setLastReserved] = useState<string | null>(null);
  const versionRef = useRef(0);

  // 会所列表
  useEffect(() => {
    let alive = true;
    api
      .listClubs()
      .then((list) => {
        if (!alive) return;
        setClubs(list);
        setClubId((cur) => cur || list[0]?.id || '');
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      alive = false;
    };
  }, [api]);

  // 楼栋列表随会所联动，默认选中第一栋
  useEffect(() => {
    if (!clubId) return;
    let alive = true;
    api
      .listBuildings(clubId)
      .then((list) => {
        if (!alive) return;
        setBuildings(list);
        setBuildingId(list[0]?.id ?? '');
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      alive = false;
    };
  }, [api, clubId]);

  // 楼层列表随楼栋联动，默认选中第一个楼层
  useEffect(() => {
    if (!buildingId) return;
    let alive = true;
    api
      .listFloors(buildingId)
      .then((list) => {
        if (!alive) return;
        setFloors(list);
        setFloorId(list[0]?.id ?? '');
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      alive = false;
    };
  }, [api, buildingId]);

  // 楼层平面：楼层或日期变化都重新取数（未来日期即「届时房态」）
  useEffect(() => {
    if (!floorId) return;
    const v = ++versionRef.current;
    setLoading(true);
    setError(null);
    api
      .getFloorPlan(floorId, date)
      .then((p) => {
        if (v !== versionRef.current) return;
        setPlan(p);
        setActive((cur) => (cur ? p.units.find((u) => u.id === cur.id) ?? null : null));
      })
      .catch((e: Error) => {
        if (v === versionRef.current) setError(e.message);
      })
      .finally(() => {
        if (v === versionRef.current) setLoading(false);
      });
  }, [api, floorId, date, lastReserved]);

  useEffect(() => {
    api
      .listMyLeads()
      .then(setLeads)
      .catch((e: Error) => setError(e.message));
  }, [api]);

  const summary = useMemo(() => (plan ? buildSummary(plan.units, plan.asOfDate) : null), [plan]);

  const handleHover = useCallback((unit: SpaceUnit | null, el: HTMLElement | null) => {
    if (!unit || !el) {
      setHover(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setTipPos({ x: rect.left + rect.width / 2, y: rect.top + 18 });
    setHover({ unit, el });
  }, []);

  const tipLines: TooltipLine[] = hover ? buildTooltipLines(role, hover.unit) : [];
  const maxDate = maxSelectableDate(today);

  return (
    <div className={grayscale ? 'page app--grayscale' : 'page'} data-testid="space-status-page" data-grayscale={grayscale ? 'true' : 'false'}>
      <header className="page__head">
        <h1 className="page__title">房态平面网格</h1>
        <span className="page__sub">招商业务员工作台 · /sales/space-status · 顾问视角（他人预留脱敏）</span>
        <span style={{ flex: 1 }} />
        <Radio.Group
          value={grayscale ? 'gray' : 'color'}
          variant="default-filled"
          onChange={(v) => setGrayscale(v === 'gray')}
        >
          <Radio.Button value="color">彩色视图</Radio.Button>
          <Radio.Button value="gray">灰度自查（关闭颜色）</Radio.Button>
        </Radio.Group>
      </header>

      <section className="toolbar" aria-label="筛选条件">
        <label className="toolbar__field">
          <span className="toolbar__label">会所</span>
          <select
            value={clubId}
            onChange={(e) => setClubId(e.target.value)}
            data-testid="club-select"
            style={{ height: 32 }}
          >
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="toolbar__field">
          <span className="toolbar__label">楼栋</span>
          <select
            value={buildingId}
            onChange={(e) => setBuildingId(e.target.value)}
            data-testid="building-select"
            style={{ height: 32 }}
          >
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <div className="toolbar__field" style={{ minWidth: 260 }}>
          <span className="toolbar__label">楼层</span>
          <div className="toolbar__tabs" role="tablist" aria-label="楼层">
            {floors.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={f.id === floorId}
                className="toolbar__tab"
                onClick={() => setFloorId(f.id)}
                data-testid={`floor-tab-${f.id}`}
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>
        <label className="toolbar__field" style={{ minWidth: 200 }}>
          <span className="toolbar__label">房态日期（默认今天，可选未来 180 天）</span>
          <input
            type="date"
            value={date}
            min={today}
            max={maxDate}
            data-testid="date-input"
            onChange={(e) => {
              const v = e.target.value;
              if (!v) return;
              if (!isSelectableDate(v, today)) {
                MessagePlugin.warning(`只能查看今天至 ${maxDate} 之间的房态`);
                return;
              }
              setDate(v);
            }}
          />
        </label>
        <span className="toolbar__hint" data-testid="date-hint">
          可选范围 {today} ~ {maxDate}
        </span>
      </section>

      {error ? (
        <Dialog visible header="加载失败" onClose={() => setError(null)} onCancel={() => setError(null)} onConfirm={() => setError(null)}>
          {error}
        </Dialog>
      ) : null}

      {summary ? <SummaryCards summary={summary} /> : null}

      {plan && !loading ? (
        <FloorCanvas plan={plan} role={role} onHover={handleHover} onOpen={(u) => setActive(u)} />
      ) : (
        <div className="floor" data-testid="floor-loading" style={{ minHeight: 240, paddingTop: 24, color: '#5c6b80' }}>
          正在加载楼层平面…
        </div>
      )}

      {hover ? (
        <div
          role="tooltip"
          className="tip"
          data-testid="unit-tooltip"
          style={{
            position: 'fixed',
            left: Math.min(window.innerWidth - 220, tipPos.x),
            top: tipPos.y,
            zIndex: 9999,
            background: '#1f2329',
            color: '#fff',
            padding: '10px 12px',
            borderRadius: 6,
            pointerEvents: 'none',
            boxShadow: '0 6px 18px rgba(0,0,0,0.24)'
          }}
        >
          {tipLines.map((l) => (
            <div className="tip__row" key={l.label}>
              <span className="tip__k">{l.label}</span>
              <span className="tip__v">{l.value}</span>
            </div>
          ))}
        </div>
      ) : null}

      <UnitDrawer
        api={api}
        role={role}
        unit={active}
        leads={leads}
        asOfDate={date}
        quotePath={quotePath}
        onNavigate={go}
        onClose={() => setActive(null)}
        onReserved={(unit) => {
          MessagePlugin.success(`${unit.code} 已预留`);
          setLastReserved(unit.id);
        }}
      />

      <p className="sr-only" data-testid="quote-url-preview">
        {active ? buildQuoteUrl(quotePath, active, date) : ''}
      </p>
    </div>
  );
}