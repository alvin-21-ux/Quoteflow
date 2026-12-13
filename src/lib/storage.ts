import { SERVICE_ORDER, STATUS_ORDER, STORAGE_KEY } from '../constants';
import type { AddOn, AppData, Quote, ServiceRate, ServiceType, Settings } from '../types';
import { DEFAULT_SETTINGS } from './sampleData';

type Rec = Record<string, unknown>;

const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

function parseRate(v: unknown, fallback: ServiceRate): ServiceRate {
  if (!isRec(v)) return { ...fallback };
  return {
    base: Math.max(0, num(v.base, fallback.base)),
    perBedroom: Math.max(0, num(v.perBedroom, fallback.perBedroom)),
    perBathroom: Math.max(0, num(v.perBathroom, fallback.perBathroom)),
  };
}

function parseAddOns(v: unknown): AddOn[] {
  if (!Array.isArray(v)) return DEFAULT_SETTINGS.addOns.map((a) => ({ ...a }));
  const out: AddOn[] = [];
  for (const item of v) {
    if (!isRec(item) || typeof item.id !== 'string' || typeof item.name !== 'string') continue;
    out.push({
      id: item.id,
      name: item.name,
      price: Math.max(0, num(item.price)),
      unit: item.unit === 'each' ? 'each' : 'flat',
      unitLabel: str(item.unitLabel),
    });
  }
  return out;
}

function parseSettings(v: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  if (!isRec(v)) return JSON.parse(JSON.stringify(d));
  const b = isRec(v.business) ? v.business : {};
  const s = isRec(v.services) ? v.services : {};
  const services = {} as Record<ServiceType, ServiceRate>;
  for (const key of SERVICE_ORDER) services[key] = parseRate(s[key], d.services[key]);
  return {
    business: {
      name: str(b.name, d.business.name),
      ownerName: str(b.ownerName, d.business.ownerName),
      email: str(b.email, d.business.email),
      phone: str(b.phone, d.business.phone),
      address: str(b.address, d.business.address),
    },
    services,
    addOns: parseAddOns(v.addOns),
    minimumCharge: Math.max(0, num(v.minimumCharge, d.minimumCharge)),
    taxRate: Math.max(0, num(v.taxRate, d.taxRate)),
    validDays: Math.max(1, Math.round(num(v.validDays, d.validDays))),
    terms: str(v.terms, d.terms),
  };
}

function parseQuote(v: unknown): Quote | null {
  if (!isRec(v)) return null;
  if (typeof v.id !== 'string' || typeof v.number !== 'string') return null;
  if (!isRec(v.customer) || !isRec(v.totals) || !Array.isArray(v.lineItems)) return null;
  if (typeof v.totals.total !== 'number') return null;
  if (!SERVICE_ORDER.includes(v.service as ServiceType)) return null;

  const status = STATUS_ORDER.includes(v.status as Quote['status'])
    ? (v.status as Quote['status'])
    : 'draft';
  const t = v.totals;
  const c = v.customer;

  return {
    id: v.id,
    number: v.number,
    createdAt: str(v.createdAt, new Date().toISOString()),
    updatedAt: str(v.updatedAt, str(v.createdAt, new Date().toISOString())),
    status,
    customer: {
      name: str(c.name),
      email: str(c.email),
      phone: str(c.phone),
      address: str(c.address),
    },
    bedrooms: Math.max(0, num(v.bedrooms)),
    bathrooms: Math.max(0, num(v.bathrooms)),
    service: v.service as ServiceType,
    addOns: Array.isArray(v.addOns)
      ? v.addOns
          .filter((a): a is Rec => isRec(a) && typeof a.id === 'string')
          .map((a) => ({ id: String(a.id), qty: Math.max(1, Math.round(num(a.qty, 1))) }))
      : [],
    discountPercent: Math.min(100, Math.max(0, num(v.discountPercent))),
    notes: str(v.notes),
    preferredDate: str(v.preferredDate),
    lineItems: v.lineItems
      .filter((l): l is Rec => isRec(l) && typeof l.label === 'string')
      .map((l, i) => ({
        id: str(l.id, `line${i}`),
        label: String(l.label),
        detail: typeof l.detail === 'string' ? l.detail : undefined,
        amount: num(l.amount),
      })),
    totals: {
      subtotal: num(t.subtotal),
      discountPercent: num(t.discountPercent),
      discount: num(t.discount),
      taxRate: num(t.taxRate),
      tax: num(t.tax),
      total: num(t.total),
    },
  };
}

/** Validates and normalises unknown data (from localStorage or an imported backup). */
export function parseAppData(raw: unknown): AppData | null {
  if (!isRec(raw) || !Array.isArray(raw.quotes) || !isRec(raw.settings)) return null;
  const quotes = raw.quotes.map(parseQuote).filter((q): q is Quote => q !== null);
  const highest = quotes.reduce((max, q) => {
    const m = /(\d+)$/.exec(q.number);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 1000);
  return {
    version: 1,
    settings: parseSettings(raw.settings),
    quotes,
    nextNumber: Math.max(Math.round(num(raw.nextNumber, 1001)), highest + 1),
  };
}

export function loadData(): AppData | null {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY);
    if (!text) return null;
    return parseAppData(JSON.parse(text));
  } catch {
    return null;
  }
}

export function saveData(data: AppData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
