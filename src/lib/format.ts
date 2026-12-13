const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const moneyWhole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const moneyCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export const formatMoney = (n: number): string => money.format(Number.isFinite(n) ? n : 0);
export const formatMoneyWhole = (n: number): string => moneyWhole.format(Number.isFinite(n) ? n : 0);
export const formatMoneyCompact = (n: number): string => moneyCompact.format(Number.isFinite(n) ? n : 0);

/** Show 3 as "3" and 2.5 as "2.5". */
export const formatQty = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Parses ISO timestamps and plain YYYY-MM-DD dates (as local dates, avoiding timezone shifts). */
export function parseDate(value: string): Date | null {
  if (!value) return null;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const d = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value: string): string {
  const d = parseDate(value);
  return d
    ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';
}

export function formatDateLong(value: string): string {
  const d = parseDate(value);
  return d
    ? d.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';
}

export function addDays(value: string, days: number): string {
  const d = parseDate(value) ?? new Date();
  const out = new Date(d.getTime());
  out.setDate(out.getDate() + days);
  return out.toISOString();
}

export function toDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
