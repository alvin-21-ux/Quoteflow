import type { QuoteStatus, ServiceType } from './types';

export const SERVICE_ORDER: ServiceType[] = ['standard', 'deep', 'moveout'];

export const SERVICE_INFO: Record<
  ServiceType,
  { label: string; blurb: string; includes: string[] }
> = {
  standard: {
    label: 'Standard cleaning',
    blurb: 'Regular upkeep for a lived-in home.',
    includes: [
      'Dust all reachable surfaces and décor',
      'Vacuum carpets and rugs, sweep and mop hard floors',
      'Kitchen: counters, sink, stovetop and appliance exteriors',
      'Bathrooms: toilets, tubs, showers, sinks and mirrors',
      'Empty trash and make beds on request',
    ],
  },
  deep: {
    label: 'Deep cleaning',
    blurb: 'Top-to-bottom clean for first visits or seasonal resets.',
    includes: [
      'Everything in a standard cleaning',
      'Baseboards, door frames and light switches wiped',
      'Detailed scrubbing of tile, grout and shower doors',
      'Behind and under easily movable furniture',
      'Degrease kitchen surfaces and backsplash',
      'Vents, ceiling fans and window sills dusted',
    ],
  },
  moveout: {
    label: 'Move-out cleaning',
    blurb: 'Empty-home clean to get the deposit back or prep for new owners.',
    includes: [
      'Everything in a deep cleaning',
      'Inside empty cabinets, drawers and closets wiped',
      'Wall spot-cleaning and scuff removal',
      'Floors cleaned edge to edge',
      'Light fixtures and fans wiped down',
      'Property left move-in ready',
    ],
  },
};

export const STATUS_ORDER: QuoteStatus[] = ['draft', 'sent', 'accepted', 'declined'];

export const STATUS_LABEL: Record<QuoteStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  accepted: 'Accepted',
  declined: 'Declined',
};

/** A quote is "pending" while the customer hasn't decided yet. */
export const PENDING_STATUSES: QuoteStatus[] = ['draft', 'sent'];

export const STORAGE_KEY = 'quoteflow:v1';
