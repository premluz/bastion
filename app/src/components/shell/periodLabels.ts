import type { InvestmentsPeriod } from '../../engine/assetsHome';

// A percentage means nothing without its span, so each chart range names the period the change covers, in words.
export const INVESTMENTS_PERIOD_LABELS: Record<InvestmentsPeriod, string> = {
  '24H': 'today',
  '7D': 'this week',
  '1M': 'past month',
  '1Y': 'past year',
  MAX: 'all time',
};

// Money's figure is an earning rate, not a change over a window.
export const EARNING_RATE_PERIOD_LABEL = 'a year';
