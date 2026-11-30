// 日期工具：全部按本地日历日处理，避免时区导致 off-by-one。

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function diffDays(fromISO: string, toISO: string): number {
  const a = parseISODate(fromISO).getTime();
  const b = parseISODate(toISO).getTime();
  return Math.round((b - a) / 86400000);
}

/** 日期选择器可选范围：今天起未来 180 天（含今天共 181 个日历日可由选择器校验） */
export const SELECTABLE_DAYS = 180;

export function maxSelectableDate(today = todayISO()): string {
  return addDays(today, SELECTABLE_DAYS);
}

export function isSelectableDate(iso: string, today = todayISO()): boolean {
  return iso >= today && iso <= maxSelectableDate(today);
}

/** 按查询日期推算状态（房态接口可返回历史/未来快照，mock 也按同一规则推算） */
export function isExpiringSoon(endISO: string | null, asOf: string): boolean {
  if (!endISO) return false;
  const d = diffDays(asOf, endISO);
  return d >= 0 && d < 30;
}
