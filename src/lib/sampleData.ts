import type {
  AppData,
  Quote,
  QuoteAddOn,
  QuoteStatus,
  ServiceType,
  Settings,
} from '../types';
import { calculateQuote } from './pricing';
import { toDateInputValue } from './format';

export const DEFAULT_SETTINGS: Settings = {
  business: {
    name: 'Fresh Start Cleaning Co.',
    ownerName: 'Maria Alvarez',
    email: 'hello@freshstart-cleaning.example',
    phone: '(512) 555-0142',
    address: '2410 Willow Creek Dr, Austin, TX 78704',
  },
  services: {
    standard: { base: 90, perBedroom: 15, perBathroom: 20 },
    deep: { base: 150, perBedroom: 30, perBathroom: 35 },
    moveout: { base: 180, perBedroom: 35, perBathroom: 40 },
  },
  addOns: [
    { id: 'oven', name: 'Inside oven', price: 45, unit: 'flat', unitLabel: '' },
    { id: 'fridge', name: 'Inside fridge', price: 35, unit: 'flat', unitLabel: '' },
    { id: 'windows', name: 'Interior windows', price: 6, unit: 'each', unitLabel: 'window' },
    { id: 'cabinets', name: 'Inside cabinets', price: 40, unit: 'flat', unitLabel: '' },
    { id: 'laundry', name: 'Laundry (wash, dry, fold)', price: 25, unit: 'each', unitLabel: 'load' },
    { id: 'petHair', name: 'Pet hair treatment', price: 30, unit: 'flat', unitLabel: '' },
    { id: 'patio', name: 'Patio / balcony sweep', price: 20, unit: 'flat', unitLabel: '' },
  ],
  minimumCharge: 120,
  taxRate: 0,
  validDays: 30,
  terms:
    'Payment is due on the day of service. We accept cash, check and major cards. ' +
    'Please give 24 hours’ notice to reschedule or cancel. ' +
    'This estimate is based on the home details above; a revised price may apply if the home’s size or condition differs.',
};

interface SampleSpec {
  daysAgo: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  service: ServiceType;
  addOns: Array<[string, number]>;
  discount: number;
  status: QuoteStatus;
  notes?: string;
  preferredInDays?: number;
}

const SAMPLE_SPECS: SampleSpec[] = [
  {
    daysAgo: 1,
    name: 'Jennifer Walsh',
    email: 'jen.walsh@example.com',
    phone: '(512) 555-0188',
    address: '1184 Barton Hills Dr, Austin, TX 78704',
    bedrooms: 3,
    bathrooms: 2,
    service: 'standard',
    addOns: [['fridge', 1]],
    discount: 0,
    status: 'sent',
    notes: 'Two cats at home. Key is under the front planter.',
    preferredInDays: 6,
  },
  {
    daysAgo: 3,
    name: 'Marcus Reed',
    email: 'marcus.reed@example.com',
    phone: '(737) 555-0124',
    address: '902 Cedar Ridge Ln, Cedar Park, TX 78613',
    bedrooms: 4,
    bathrooms: 3,
    service: 'deep',
    addOns: [
      ['oven', 1],
      ['windows', 12],
      ['cabinets', 1],
    ],
    discount: 0,
    status: 'draft',
    preferredInDays: 12,
  },
  {
    daysAgo: 6,
    name: 'Priya Natarajan',
    email: 'priya.n@example.com',
    phone: '(512) 555-0176',
    address: '77 Lamar Blvd Unit 4B, Austin, TX 78703',
    bedrooms: 2,
    bathrooms: 1,
    service: 'moveout',
    addOns: [
      ['oven', 1],
      ['fridge', 1],
      ['cabinets', 1],
    ],
    discount: 0,
    status: 'accepted',
    notes: 'Lease ends on the 30th. Landlord inspection the next morning.',
    preferredInDays: 9,
  },
  {
    daysAgo: 12,
    name: 'Tom Bellamy',
    email: 'tbellamy@example.com',
    phone: '(512) 555-0111',
    address: '318 E 45th St, Austin, TX 78751',
    bedrooms: 1,
    bathrooms: 1,
    service: 'standard',
    addOns: [],
    discount: 0,
    status: 'accepted',
  },
  {
    daysAgo: 19,
    name: 'Olivia Chen',
    email: 'olivia.chen@example.com',
    phone: '(737) 555-0160',
    address: '4521 Bee Cave Rd, Austin, TX 78746',
    bedrooms: 5,
    bathrooms: 4,
    service: 'deep',
    addOns: [
      ['petHair', 1],
      ['patio', 1],
    ],
    discount: 5,
    status: 'sent',
    notes: 'Large golden retriever. 5% new-customer discount applied.',
  },
  {
    daysAgo: 34,
    name: 'Robert Kowalski',
    email: 'rkowalski@example.com',
    phone: '(512) 555-0199',
    address: '2260 Round Rock Ave, Round Rock, TX 78681',
    bedrooms: 3,
    bathrooms: 2,
    service: 'moveout',
    addOns: [
      ['windows', 10],
      ['oven', 1],
    ],
    discount: 0,
    status: 'declined',
  },
  {
    daysAgo: 52,
    name: 'Hannah Brooks',
    email: 'hannah.brooks@example.com',
    phone: '(512) 555-0133',
    address: '615 Rainey St Unit 12, Austin, TX 78701',
    bedrooms: 2,
    bathrooms: 2,
    service: 'standard',
    addOns: [['laundry', 2]],
    discount: 0,
    status: 'accepted',
  },
  {
    daysAgo: 71,
    name: 'Derrick Johnson',
    email: 'd.johnson@example.com',
    phone: '(737) 555-0145',
    address: '1703 Pecan Grove Ct, Pflugerville, TX 78660',
    bedrooms: 4,
    bathrooms: 2.5,
    service: 'standard',
    addOns: [],
    discount: 10,
    status: 'accepted',
    notes: 'Referral discount (10%).',
  },
  {
    daysAgo: 98,
    name: 'Samantha Ortiz',
    email: 'sam.ortiz@example.com',
    phone: '(512) 555-0152',
    address: '845 Zilker Park Way, Austin, TX 78746',
    bedrooms: 3,
    bathrooms: 2,
    service: 'deep',
    addOns: [
      ['fridge', 1],
      ['oven', 1],
    ],
    discount: 0,
    status: 'accepted',
  },
  {
    daysAgo: 126,
    name: 'Kevin Park',
    email: 'kevin.park@example.com',
    phone: '(512) 555-0167',
    address: '3009 Manor Rd Apt 210, Austin, TX 78723',
    bedrooms: 2,
    bathrooms: 1,
    service: 'standard',
    addOns: [],
    discount: 0,
    status: 'accepted',
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

export function buildSampleData(now: Date = new Date()): AppData {
  const settings: Settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  // Oldest first so quote numbers count upward with time.
  const ordered = [...SAMPLE_SPECS].sort((a, b) => b.daysAgo - a.daysAgo);
  let n = 1001;

  const quotes: Quote[] = ordered.map((spec) => {
    const addOns: QuoteAddOn[] = spec.addOns.map(([id, qty]) => ({ id, qty }));
    const priced = calculateQuote(
      {
        service: spec.service,
        bedrooms: spec.bedrooms,
        bathrooms: spec.bathrooms,
        addOns,
        discountPercent: spec.discount,
      },
      settings,
    );
    const created = new Date(now.getTime() - spec.daysAgo * DAY_MS - (spec.daysAgo % 5) * 3600_000);
    const quote: Quote = {
      id: `sample_${n}`,
      number: `QF-${n}`,
      createdAt: created.toISOString(),
      updatedAt: created.toISOString(),
      status: spec.status,
      customer: {
        name: spec.name,
        email: spec.email,
        phone: spec.phone,
        address: spec.address,
      },
      bedrooms: spec.bedrooms,
      bathrooms: spec.bathrooms,
      service: spec.service,
      addOns,
      discountPercent: spec.discount,
      notes: spec.notes ?? '',
      preferredDate: spec.preferredInDays
        ? toDateInputValue(new Date(now.getTime() + spec.preferredInDays * DAY_MS))
        : '',
      lineItems: priced.lineItems,
      totals: priced.totals,
    };
    n += 1;
    return quote;
  });

  return {
    version: 1,
    settings,
    quotes: quotes.reverse(), // newest first
    nextNumber: n,
  };
}

export function buildEmptyData(settings: Settings = DEFAULT_SETTINGS): AppData {
  return {
    version: 1,
    settings: JSON.parse(JSON.stringify(settings)),
    quotes: [],
    nextNumber: 1001,
  };
}
