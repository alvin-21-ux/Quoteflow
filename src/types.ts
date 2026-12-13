export type ServiceType = 'standard' | 'deep' | 'moveout';
export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'declined';

export interface ServiceRate {
  base: number;
  perBedroom: number;
  perBathroom: number;
}

export interface AddOn {
  id: string;
  name: string;
  price: number;
  /** "flat" = charged once; "each" = charged per item (windows, loads of laundry...) */
  unit: 'flat' | 'each';
  /** Shown after "per", e.g. "window" -> "$6.00 per window". Only used when unit is "each". */
  unitLabel: string;
}

export interface PricingConfig {
  services: Record<ServiceType, ServiceRate>;
  addOns: AddOn[];
  /** Quotes below this subtotal are raised to this amount. */
  minimumCharge: number;
  /** Percentage, e.g. 8.25 */
  taxRate: number;
}

export interface BusinessProfile {
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
}

export interface Settings extends PricingConfig {
  business: BusinessProfile;
  /** How many days an estimate stays valid. */
  validDays: number;
  /** Notes / terms printed at the bottom of every estimate. */
  terms: string;
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
  address: string;
}

export interface QuoteAddOn {
  id: string;
  qty: number;
}

export interface LineItem {
  id: string;
  label: string;
  detail?: string;
  amount: number;
}

export interface QuoteTotals {
  subtotal: number;
  discountPercent: number;
  discount: number;
  taxRate: number;
  tax: number;
  total: number;
}

export interface Quote {
  id: string;
  /** Human-friendly number such as QF-1001 */
  number: string;
  createdAt: string;
  updatedAt: string;
  status: QuoteStatus;
  customer: Customer;
  bedrooms: number;
  bathrooms: number;
  service: ServiceType;
  addOns: QuoteAddOn[];
  discountPercent: number;
  /** Customer-facing notes shown on the estimate. */
  notes: string;
  /** Optional preferred service date, YYYY-MM-DD. */
  preferredDate: string;
  /** Snapshot of the priced lines at the time of saving, so history never changes by accident. */
  lineItems: LineItem[];
  totals: QuoteTotals;
}

/** What the quote form produces; pricing and numbering are added by the store. */
export interface QuoteDraft {
  customer: Customer;
  bedrooms: number;
  bathrooms: number;
  service: ServiceType;
  addOns: QuoteAddOn[];
  discountPercent: number;
  notes: string;
  preferredDate: string;
  status?: QuoteStatus;
}

export interface AppData {
  version: 1;
  settings: Settings;
  quotes: Quote[];
  nextNumber: number;
}
