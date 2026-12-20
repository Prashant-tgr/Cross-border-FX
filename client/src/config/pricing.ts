export const PRICING: {
  currency: string;
  interval: string;
  plans: Array<{
    id: string;
    name: string;
    price: number | null;
    standardPrice: number | null;
    recommended?: boolean;
    features: string[];
  }>;
} = {
  currency: 'USD',
  interval: 'month',
  plans: [
    { id: 'starter', name: 'Starter', price: 0, standardPrice: 0, features: ['Dynamic route evaluation', 'Commercial supplier profiles', 'Transfer/cost audit records'] },
    { id: 'growth', name: 'Growth', price: 19, standardPrice: 29, recommended: true, features: ['Dynamic route evaluation', 'Commercial supplier profiles', 'Transfer/cost audit records'] },
    { id: 'business', name: 'Business', price: 49, standardPrice: 79, features: ['Dynamic route evaluation', 'Commercial supplier profiles', 'Transfer/cost audit records'] },
    { id: 'enterprise', name: 'Enterprise', price: null, standardPrice: null, features: ['Custom requirements review', 'Sales-led onboarding', 'Platform capability discussion'] },
  ],
};
