export interface PricingPlanConfig {
  id: 'starter' | 'growth' | 'business' | 'enterprise';
  name: string;
  tagline: string;
  price: number | null;
  standardPrice: number | null;
  recommended?: boolean;
  badgeText?: string;
  features: string[];
  limitations?: string[];
  ctaLabel: string;
}

export const PRICING: {
  currency: string;
  interval: string;
  plans: PricingPlanConfig[];
} = {
  currency: 'USD',
  interval: 'month',
  plans: [
    {
      id: 'starter',
      name: 'Starter',
      tagline: 'Core FX spread monitoring for single-seat evaluation',
      price: 0,
      standardPrice: 0,
      features: [
        'Basic FX dashboard',
        '3 core corridors (USD-EUR, USD-GBP, USD-INR)',
        'Basic FX spread monitoring',
        'Basic routing insights (Lowest Cost)',
        '7-day historical analytics',
        'Basic on-screen reporting',
        '1 team member seat',
        'Standard payment support',
      ],
      limitations: ['No API access', 'No quote locking', 'No CSV report exports'],
      ctaLabel: 'Choose Starter (Free)',
    },
    {
      id: 'growth',
      name: 'Growth',
      tagline: 'Multi-strategy routing and exports for finance ops teams',
      price: 19,
      standardPrice: 29,
      recommended: true,
      badgeText: 'MOST POPULAR',
      features: [
        'Advanced FX dashboard',
        'Up to 10 currency corridors (all 8 live corridors)',
        'Extended FX spread monitoring',
        'All 4 standard routing strategies',
        '120-second quote locking',
        '90-day historical analytics',
        'Exportable CSV reports',
        'Team seat allocation — Coming soon (up to 3)',
        'Limited API access — Coming soon',
      ],
      limitations: ['No operational seat invites or self-service API keys'],
      ctaLabel: 'Upgrade to Growth',
    },
    {
      id: 'business',
      name: 'Business',
      tagline: 'Full corridor coverage, custom routing rules & priority desk',
      price: 49,
      standardPrice: 79,
      features: [
        'Full FX dashboard',
        'All supported currency corridors',
        'Advanced spread analytics (min/max/range)',
        'All strategies + custom routing rules',
        '120-second quote locking',
        '1-year (365-day) historical analytics',
        'Advanced CSV reporting (spread & benchmark metrics)',
        'Team seat allocation — Coming soon (up to 10)',
        'Full API access & webhook management — Coming soon',
        'Priority support ticket routing',
      ],
      limitations: ['No operational seat invites, API keys, or webhook management'],
      ctaLabel: 'Upgrade to Business',
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      tagline: 'Tailored treasury controls and dedicated deployment review',
      price: null,
      standardPrice: null,
      features: [
        'All Business entitlements included',
        'Custom corridor and partner feed review',
        'Up to 25 team seats — Coming soon',
        'Sales-led onboarding & compliance alignment',
        'API and webhook management — Coming soon',
      ],
      limitations: ['No operational seat, API-key, or webhook-management workflows'],
      ctaLabel: 'Contact sales',
    },
  ],
};
