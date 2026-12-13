import { SERVICE_INFO } from '../constants';
import type { LineItem, PricingConfig, QuoteAddOn, QuoteTotals, ServiceType } from '../types';
import { clamp, formatMoney, formatQty, round2 } from './format';

export interface PricingInput {
  service: ServiceType;
  bedrooms: number;
  bathrooms: number;
  addOns: QuoteAddOn[];
  discountPercent: number;
}

export interface PricingResult {
  lineItems: LineItem[];
  totals: QuoteTotals;
}

/**
 * Pure pricing function — the single source of truth for every estimate.
 *
 *   subtotal = base + bedrooms × rate + bathrooms × rate + add-ons
 *   (raised to the minimum charge if lower)
 *   discount = subtotal × discount%
 *   tax      = (subtotal − discount) × tax%
 *   total    = subtotal − discount + tax
 */
export function calculateQuote(input: PricingInput, pricing: PricingConfig): PricingResult {
  const rate = pricing.services[input.service];
  const lineItems: LineItem[] = [];

  lineItems.push({
    id: 'base',
    label: `${SERVICE_INFO[input.service].label} — base rate`,
    amount: round2(rate.base),
  });

  const bedrooms = Math.max(0, input.bedrooms);
  if (bedrooms > 0 && rate.perBedroom > 0) {
    lineItems.push({
      id: 'bedrooms',
      label: 'Bedrooms',
      detail: `${formatQty(bedrooms)} × ${formatMoney(rate.perBedroom)}`,
      amount: round2(bedrooms * rate.perBedroom),
    });
  }

  const bathrooms = Math.max(0, input.bathrooms);
  if (bathrooms > 0 && rate.perBathroom > 0) {
    lineItems.push({
      id: 'bathrooms',
      label: 'Bathrooms',
      detail: `${formatQty(bathrooms)} × ${formatMoney(rate.perBathroom)}`,
      amount: round2(bathrooms * rate.perBathroom),
    });
  }

  for (const selected of input.addOns) {
    const def = pricing.addOns.find((a) => a.id === selected.id);
    if (!def || selected.qty <= 0) continue;
    const qty = def.unit === 'each' ? selected.qty : 1;
    lineItems.push({
      id: `addon:${def.id}`,
      label: def.name,
      detail: def.unit === 'each' ? `${formatQty(qty)} × ${formatMoney(def.price)}` : undefined,
      amount: round2(def.price * qty),
    });
  }

  let subtotal = round2(lineItems.reduce((sum, l) => sum + l.amount, 0));

  if (pricing.minimumCharge > subtotal) {
    const adjustment = round2(pricing.minimumCharge - subtotal);
    lineItems.push({
      id: 'minimum',
      label: 'Minimum service charge adjustment',
      amount: adjustment,
    });
    subtotal = round2(subtotal + adjustment);
  }

  const discountPercent = clamp(Number.isFinite(input.discountPercent) ? input.discountPercent : 0, 0, 100);
  const discount = round2((subtotal * discountPercent) / 100);
  const taxable = round2(subtotal - discount);
  const taxRate = Math.max(0, pricing.taxRate);
  const tax = round2((taxable * taxRate) / 100);
  const total = round2(taxable + tax);

  return {
    lineItems,
    totals: { subtotal, discountPercent, discount, taxRate, tax, total },
  };
}
