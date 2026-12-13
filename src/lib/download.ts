import { SERVICE_INFO, STATUS_LABEL } from '../constants';
import type { Quote } from '../types';

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Escapes a CSV cell, and neutralises spreadsheet formulas (=, +, -, @). */
function cell(value: string | number): string {
  let s = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function quotesToCsv(quotes: Quote[]): string {
  const header = [
    'Quote #',
    'Created',
    'Customer',
    'Email',
    'Phone',
    'Property address',
    'Service',
    'Bedrooms',
    'Bathrooms',
    'Status',
    'Subtotal',
    'Discount',
    'Tax',
    'Total',
  ];
  const rows = quotes.map((q) => [
    q.number,
    q.createdAt.slice(0, 10),
    q.customer.name,
    q.customer.email,
    q.customer.phone,
    q.customer.address,
    SERVICE_INFO[q.service].label,
    q.bedrooms,
    q.bathrooms,
    STATUS_LABEL[q.status],
    q.totals.subtotal.toFixed(2),
    q.totals.discount.toFixed(2),
    q.totals.tax.toFixed(2),
    q.totals.total.toFixed(2),
  ]);
  return [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
