export interface FaqEntry {
  id: string;
  category: 'Routing Basics' | 'FX Pricing & Spreads' | 'Payment Rails' | 'Platform & Scope';
  question: string;
  shortAnswer: string;
  details: string[];
}

export const FAQ_ITEMS: FaqEntry[] = [
  {
    id: 'what-is-cross-border-payment-routing',
    category: 'Routing Basics',
    question: 'What is cross-border payment routing?',
    shortAnswer:
      'Cross-border payment routing is the software-driven process of comparing available settlement networks—such as SWIFT correspondent banking, local domestic clearing rails, and fintech partner APIs—to select the path that best meets a business’s cost, speed, and reliability rules for a given currency corridor.',
    details: [
      'Instead of defaulting every international supplier invoice to a single corporate bank wire, payment routing evaluates each candidate rail’s FX spread, fixed wire charge, percentage intermediary fee, and delivery timeframe before initiating payment.',
      'In Cross-Border FX Spread & Remittance Router, finance teams compare these variables side-by-side inside the Dynamic Remittance Router before locking a 120-second quote.',
    ],
  },
  {
    id: 'what-is-an-fx-spread',
    category: 'FX Pricing & Spreads',
    question: 'What is an FX spread?',
    shortAnswer:
      'An FX spread is the difference between the interbank mid-market exchange rate and the actual conversion rate offered to a buyer by a bank or payment provider, typically measured in basis points (bps), where 100 bps equals 1.00%.',
    details: [
      'Because many commercial banks advertise low or flat wire transfer fees while widening the currency exchange rate margin, the FX spread is frequently the largest hidden cost in an international B2B payment.',
      'Tracking spread in basis points lets corporate treasury teams separate true exchange-rate markup from visible fixed wire fees.',
    ],
  },
  {
    id: 'how-does-fx-spread-monitoring-work',
    category: 'FX Pricing & Spreads',
    question: 'How does FX spread monitoring work?',
    shortAnswer:
      'FX spread monitoring compares each payment rail’s quoted exchange rate against a corridor’s mid-market benchmark rate and adds explicit fixed and percentage fees to compute the true total effective cost of a transfer.',
    details: [
      'Inside the Multi-Rail Spread Matrix, each currency corridor (such as USD-EUR, USD-INR, USD-GBP, USD-SGD, EUR-BRL, USD-JPY, and USD-MXN) tracks basis-point spreads, fixed charges, and expected settlement hours per rail.',
      'Comparing spreads continuously across corridors helps finance teams spot when a bank spread widens relative to domestic clearing or fintech alternatives.',
    ],
  },
  {
    id: 'difference-between-swift-and-local-payment-rails',
    category: 'Payment Rails',
    question: 'What is the difference between SWIFT and local payment rails?',
    shortAnswer:
      'SWIFT is an international bank-to-bank messaging network that often routes funds through intermediary correspondent banks over 1 to 3 business days, whereas local payment rails settle directly within a destination country’s domestic clearing system—typically faster and with fewer intermediary deductions.',
    details: [
      'Traditional SWIFT wires can incur fixed originating bank fees, percentage lifting fees from intermediary banks, and wider FX markups when converted by correspondent institutions.',
      'Local domestic rails—such as SEPA Instant in Europe, Faster Payments in the UK, NEFT/IMPS in India, and Pix in Brazil—clear natively inside local banking infrastructure when supported by a local partner or treasury account.',
    ],
  },
  {
    id: 'how-does-dynamic-fx-routing-work',
    category: 'Routing Basics',
    question: 'How does dynamic FX routing work?',
    shortAnswer:
      'Dynamic FX routing scores every active payment rail in real time according to a selected treasury priority—Lowest Cost, Fastest Delivery, Maximum Reliability, or Balanced—and surfaces the highest-ranked route along with full fee transparency.',
    details: [
      'Lowest Cost sorts rails by highest net landed currency delivered to the supplier after all fees and spreads. Fastest Delivery ranks by shortest estimated settlement SLA.',
      'Maximum Reliability prioritizes historical rail reliability scores, while Balanced computes a weighted composite of net landed value, delivery speed, and reliability.',
    ],
  },
  {
    id: 'how-can-businesses-reduce-international-payment-costs',
    category: 'FX Pricing & Spreads',
    question: 'How can businesses reduce international payment costs?',
    shortAnswer:
      'Businesses can reduce international payment costs by benchmarking every cross-border quote against the mid-market rate, avoiding unnecessary multi-hop SWIFT wires where local clearing is available, and matching each supplier invoice to the lowest total-cost rail.',
    details: [
      'Auditing total effective cost (Direct Fixed Fee + Percentage Fee + FX Spread Cost) reveals markups that flat-fee comparisons miss.',
      'Recording supplier settlement currencies and banking identifiers (IBAN, SWIFT/BIC, or local account routing) in a centralized directory also prevents currency mismatch conversions.',
    ],
  },
  {
    id: 'how-can-treasury-teams-optimize-international-supplier-payments',
    category: 'Routing Basics',
    question: 'How can treasury teams optimize international supplier payments?',
    shortAnswer:
      'Treasury teams optimize international supplier payments by standardizing beneficiary banking profiles, setting explicit routing policies per urgency level, locking quotes briefly before approval, and auditing every settled transfer against a bank benchmark.',
    details: [
      'Cross-Border FX pairs a Commercial Suppliers directory with invoice-referenced routing decisions so every payment record preserves the selected rail, mid-market rate, effective rate, and benchmark comparison.',
      'Separating routine supplier settlements (Cost priority) from urgent shipment releases (Instant Rails priority) aligns payment execution with working-capital goals.',
    ],
  },
  {
    id: 'platform-capabilities-and-external-apis',
    category: 'Platform & Scope',
    question: 'Does Cross-Border FX execute bank wires directly or work with external payout partners?',
    shortAnswer:
      'Cross-Border FX is a treasury routing decision, spread modeling, supplier management, and transfer audit software platform. Live banking execution requires connecting an external licensed payment partner or corporate banking API.',
    details: [
      'Out of the box, the platform tracks corridor rate benchmarks, runs the multi-rail routing algorithm, manages supplier IBAN/SWIFT details, and logs transfer audit records in MongoDB Atlas.',
      'Organizations intending to move live commercial fiat funds connect licensed B2B payout providers or bank APIs to the backend execution layer rather than using Cross-Border FX as a standalone licensed bank or money transmitter.',
    ],
  },
];
