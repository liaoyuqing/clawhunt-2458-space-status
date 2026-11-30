import { useMemo, useState } from 'react';
import { Button, Drawer, MessagePlugin, Select, Table, Tag } from 'tdesign-react';
import { STATUS_META, WORKSTATION_STATUS_LABEL } from '../domain/meta';
import type { Lead, Role, SpaceUnit, Workstation } from '../types';
import type { SpaceStatusApi } from '../api/types';
import { addDays, diffDays, todayISO } from '../api/dateUtils';
import { unitOwnerText, unitTypeText, workstationOwnerText } from '../domain/masking';

export interface UnitDrawerProps {
  api: SpaceStatusApi;
  role: Role;
  unit: SpaceUnit | null;
  leads: Lead[];
  asOfDate: string;
  onClose: () => void;
  /** 报价编辑页路由（由宿主注入，落库带 unitId） */
  quotePath: string;
  onNavigate: (url: string) => void;
  onReserved?: (unit: SpaceUnit, lead: Lead, days: number) => void;
}

const WS_TAG: Record<string, 'primary' | 'warning' | 'success' | 'default'> = {
  rented: 'primary',
  upcoming: 'warning',
  reserved: 'warning',
  vacant: 'default'
};

export function buildQuoteUrl(quotePath: string, unit: SpaceUnit, asOfDate: string): string {
  const sep = quotePath.includes('?') ? '&' : '?';
  return `${quotePath}${sep}unitId=${encodeURIComponent(unit.id)}&floorId=${encodeURIComponent(unit.floorId)}&date=${encodeURIComponent(asOfDate)}`;
}

/**
 * 单元抽屉：工位明细 + 空置单元的「为我的线索预留」与「用此单元报价」。
 * 报价跳转 URL 固定带 unitId 查询参数，报价编辑页据此预选单元（AC 4）。
 */
export function UnitDrawer({ api, role, unit, leads, asOfDate, onClose, quotePath, onNavigate, onReserved }: UnitDrawerProps) {
  const [leadId, setLeadId] = useState('');
  const [days, setDays] = useState(7);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isVacant = unit?.status === 'vacant';
  const quoteUrl = useMemo(() => (unit ? buildQuoteUrl(quotePath, unit, asOfDate) : ''), [unit, asOfDate, quotePath]);
  const minDate = todayISO();

  const columns = [
    { colKey: 'code', title: '工位号', width: 96 },
    {
      colKey: 'status',
      title: '状态',
      width: 88,
      cell: ({ row }: { row: Workstation }) => (
        <Tag theme={WS_TAG[row.status] ?? 'default'} variant="light-outline">
          {WORKSTATION_STATUS_LABEL[row.status]}
        </Tag>
      )
    },
    { colKey: 'owner', title: '企业 / 预留', cell: ({ row }: { row: Workstation }) => workstationOwnerText(role, row) },
    {
      colKey: 'end',
      title: '到期 / 保留至',
      width: 118,
      cell: ({ row }: { row: Workstation }) => (row.status === 'rented' ? row.leaseEnd : row.status === 'reserved' ? row.reservedUntil : row.leaseStart) ?? '—'
    }
  ];

  async function handleReserve() {
    if (!unit) return;
    if (!leadId) {
      setError('请选择本人线索');
      return;
    }
    if (!(days >= 1 && days <= 30)) {
      setError('预留天数需在 1~30 天之间');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const lead = leads.find((l) => l.id === leadId);
      await api.reserveUnit({ unitId: unit.id, leadId, days });
      if (lead) onReserved?.(unit, lead, days);
      MessagePlugin.success(`已预留 ${unit.code}，${days} 天`);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : '预留失败');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Drawer
      visible={unit !== null}
      header={unit ? `${unit.code} · ${unitTypeText(unit)} · ${STATUS_META[unit.status].label}` : ''}
      size="560px"
      onClose={onClose}
      footer={
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="outline" onClick={onClose}>关闭</Button>
          <Button theme="primary" variant="outline" onClick={() => unit && onNavigate(quoteUrl)} data-testid="quote-button">
            用此单元报价
          </Button>
        </div>
      }
    >
      {unit ? (
        <div className="drawer__body">
          <section className="drawer__section" aria-label="单元概况">
            <h4>单元概况</h4>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              <li>类型：{unitTypeText(unit)}</li>
              <li>工位数：{unit.workstationCount}</li>
              <li>状态：{STATUS_META[unit.status].glyph} {STATUS_META[unit.status].label}</li>
              {unit.status === 'reserved' ? <li>预留方：{unitOwnerText(role, unit) ? '本人预留' : '他人预留'}</li> : null}
              {unit.expiringSoon ? <li>30 天内到期：是（到期 {unit.leaseEnd ?? unit.reservedUntil}）</li> : null}
              <li>房态日期：{asOfDate}（{diffDays(minDate, asOfDate)} 天后）</li>
            </ul>
          </section>

          <section className="drawer__section" aria-label="工位明细">
            <h4>工位明细（{unit.workstations.length}）</h4>
            {unit.workstations.length ? (
              <Table data={unit.workstations} columns={columns as never} rowKey="id" size="small" />
            ) : (
              <p style={{ color: '#5c6b80', fontSize: 13 }}>该单元为非工位空间，无工位明细。</p>
            )}
          </section>

          {isVacant ? (
            <section className="drawer__section" aria-label="预留与报价">
              <h4>为我的线索预留</h4>
              <div className="drawer__form">
                <Select
                  value={leadId || undefined}
                  onChange={(v) => setLeadId(String(v ?? ''))}
                  clearable
                  options={leads.map((l) => ({ label: `${l.companyName} · ${l.name} · ${l.stage}`, value: l.id }))}
                />
                <Select
                  value={days}
                  onChange={(v) => setDays(Number(v))}
                  options={[3, 7, 14, 30].map((d) => ({ label: `${d} 天`, value: d }))}
                />
                <div style={{ fontSize: 12, color: '#5c6b80' }}>保留至 {addDays(asOfDate, days)}（自房态日期起算）</div>
                {error ? <div className="drawer__error" role="alert">{error}</div> : null}
                <Button theme="primary" loading={submitting} onClick={handleReserve} data-testid="reserve-button">
                  为我的线索预留
                </Button>
              </div>
            </section>
          ) : null}

          <section className="drawer__section" aria-label="报价跳转">
            <h4>报价</h4>
            <p style={{ fontSize: 12, color: '#5c6b80' }}>
              点击下方「用此单元报价」跳转报价编辑页并预选单元：
              <code data-testid="quote-url">{quoteUrl}</code>
            </p>
          </section>
        </div>
      ) : null}
    </Drawer>
  );
}