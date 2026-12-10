/**
 * ============================================================================
 *  POLICEYE BUSINESS MODEL - all pricing and revenue parameters in one place
 * ============================================================================
 *
 *  We combine a paid monitoring subscription with insurance commission.
 *  The exact mix is not fixed yet, so every screen reads these values:
 *  plans & pricing, insurance quotes ("Full transparency" line), risk report.
 *  Change a value here and the whole app updates. Nothing is hard-coded elsewhere.
 *
 *  Quick switches:
 *    Subscription only:  commissionEnabled: false
 *    Commission only:    subscriptionEnabled: false   (matches deck slide "Commission, not subscription")
 *    Both:               both true (current setting)
 * ============================================================================
 */

export interface Plan {
  id: string
  name: string
  /** Monthly price in CHF before size pricing. 0 = free. */
  monthlyPriceCHF: number
  /** Short description under the plan name. */
  tagline: string
  /** One-off check (no monthly fee, no monitoring) instead of a subscription. */
  oneOff: boolean
  /** Connected systems and continuous early warning. */
  includesMonitoring: boolean
  features: string[]
  targetCompanySize: string
}

/** A feature that only some plans include. Listed on the plans screen under the plans that include it. */
export interface PlanFeature {
  id: string
  /** Shown in the plan's feature list. */
  label: string
  /** Plan ids that include the feature. Other plans get the basic version. */
  includedInPlans: string[]
}

export interface SizeBand {
  label: string
  minEmployees: number
  maxEmployees: number
  /** Monthly price is multiplied by this factor for companies in the band. */
  multiplier: number
}

export const businessModel = {
  plans: [
    {
      id: 'getToKnow',
      name: 'Get to know',
      monthlyPriceCHF: 0,
      tagline: 'One-off risk check from the documents you choose',
      oneOff: true,
      includesMonitoring: false,
      features: [
        'Upload only the documents you choose',
        'First risk check in CHF',
        'Recommendations signed off by a licensed advisor',
        'No system access',
      ],
      targetCompanySize: 'any size, privacy-first start',
    },
    {
      id: 'monitor',
      name: 'Monitor',
      monthlyPriceCHF: 49,
      tagline: 'Connected systems and continuous early warning',
      oneOff: false,
      includesMonitoring: true,
      features: [
        'Connect bexio, payroll, Microsoft 365 and policies',
        'Every risk in CHF, always up to date',
        'Continuous early warning',
        'Insurance comparison with fair-price benchmark',
        'Yearly risk report',
      ],
      targetCompanySize: '2–9 employees',
    },
    {
      id: 'monitorAdvisor',
      name: 'Monitor + Advisor',
      monthlyPriceCHF: 99,
      tagline: 'Everything in Monitor, plus a licensed advisor on call',
      oneOff: false,
      includesMonitoring: true,
      features: [
        'Everything in Monitor',
        'Advisor calls on demand',
        'Advisor sign-off on demand',
        'Risk report whenever you need it',
      ],
      targetCompanySize: '10–49 employees',
    },
  ] satisfies Plan[],

  /**
   * Features that only some plans include.
   * "Branded & signed report": the client's logo, colours and font on the risk report, plus advisor review,
   * company signature, report ID, fingerprint and QR code. In other plans the report uses the Policeye design
   * and shows an upgrade hint. The Demo mode menu can unlock all features for presentations.
   */
  planFeatures: [
    {
      id: 'brandedSignedReport',
      label: 'Branded & signed report',
      includedInPlans: ['monitorAdvisor'],
    },
  ] satisfies PlanFeature[],

  /** Optional price by company size. If enabled, monthly prices are multiplied by the band's multiplier. */
  sizePricing: {
    enabled: false,
    bands: [
      { label: '2–9 employees', minEmployees: 2, maxEmployees: 9, multiplier: 1 },
      { label: '10–49 employees', minEmployees: 10, maxEmployees: 49, multiplier: 1.5 },
    ] satisfies SizeBand[],
  },

  /** false = commission-only model: plans are free for the client. */
  subscriptionEnabled: true,

  /** false = subscription-only model: no commission, quotes are net of commission. */
  commissionEnabled: true,

  /** Commission Policeye receives from the insurer, as a share of the annual premium. Shown on every quote. */
  commissionRate: 0.08,

  /** If true, the commission earned is credited against the client's subscription fee. */
  commissionOffsetsSubscription: false,

  /** Free months at the start of a subscription (year 1). */
  freeTrialMonths: 0,
}

export type BusinessModel = typeof businessModel
