/**
 * ============================================================================
 *  POLICEYE RISK MODEL - all risk rules and parameters in one place
 * ============================================================================
 *
 *  The pitch says: "AI reads documents; fixed rules price each gap in CHF."
 *  These are the fixed rules. Change a number here and every screen updates
 *  (dashboard, risk detail, insurance comparison, report).
 *
 *  Core formulas (used for every risk):
 *    Expected annual loss  = frequency (events per year) x average loss per event
 *    Severe case           = the loss in a bad year, roughly a 1-in-20-year event
 *    Uncovered             = the part no existing policy pays
 *
 *  Comparing treatment options (mitigate, internal control, transfer, accept):
 *    Total annual cost of risk = cost of the measure
 *                              + remaining expected annual loss (uncovered)
 *                              + riskChargeRate x (remaining severe case above riskToleranceCHF)
 *    The option with the lowest total is recommended.
 *
 *  All values are illustrative placeholders for the prototype, not actuarial data.
 *  Shares and rates are decimals: 0.25 = 25 %.
 * ============================================================================
 */

export const riskModel = {
  general: {
    /** Working days per year, to turn annual figures into daily figures. */
    workingDaysPerYear: 250,
    /** Largest loss the company can pay from its own cash without trouble (CHF). */
    riskToleranceCHF: 25_000,
    /** Cost of carrying a severe loss above the tolerance, per year (10 % of the excess). */
    riskChargeRate: 0.1,
  },

  /** Used only in "Get to know" mode, when a value is not in the uploaded documents. */
  estimates: {
    /** Revenue per employee for carpentry firms (NOGA 43), CHF. */
    revenuePerEmployee: 200_000,
    /** Gross margin (revenue minus materials and subcontractors) for carpentry firms. */
    grossMarginRate: 0.6,
    /** Average annual salary per employee, CHF. */
    averageAnnualSalary: 76_000,
    /** Average monthly salary of a new employee, CHF (paid 13 times a year). */
    newHireMonthlySalary: 5_500,
  },

  /** Risk matrix: turns frequency and uncovered severe case into levels 1-5. */
  matrix: {
    /** Likelihood level by frequency (events per year). Upper bounds, inclusive. */
    likelihoodBands: [
      { level: 1, label: 'Rare', max: 0.01 },
      { level: 2, label: 'Unlikely', max: 0.03 },
      { level: 3, label: 'Possible', max: 0.06 },
      { level: 4, label: 'Likely', max: 0.1 },
      { level: 5, label: 'Very likely', max: Infinity },
    ],
    /** Impact level by uncovered severe-case loss (CHF). Upper bounds, inclusive. */
    impactBands: [
      { level: 1, label: 'Minor', max: 10_000 },
      { level: 2, label: 'Moderate', max: 30_000 },
      { level: 3, label: 'Significant', max: 75_000 },
      { level: 4, label: 'Major', max: 150_000 },
      { level: 5, label: 'Critical', max: Infinity },
    ],
    /** Severity by score = likelihood x impact. */
    highFromScore: 12,
    mediumFromScore: 6,
  },

  /** 1. UNDERINSURANCE of stock (proportional rule, Art. 69 para. 2 VVG). */
  underinsurance: {
    /** Chance per year of damage to the stock (fire, water, theft). */
    frequency: 0.08,
    /** Average event destroys this share of the stock. */
    averageDamageShare: 0.25,
    /** Severe case (1-in-20): a fire destroys the whole stock. */
    severeDamageShare: 1,
    /** Worked example shown on screen: a fire destroys half the stock. */
    exampleDamageShare: 0.5,
    /** Many Swiss policies waive the reduction if the gap is 10 % or less. */
    waiverThreshold: 0.1,
    /** New sum insured = inventory x (1 + buffer), rounded up to CHF 10'000. */
    recommendedBuffer: 0.15,
    options: {
      fireCompartment: {
        /** Fire detection and a separate fire compartment for timber: CHF 4'500 over 5 years. */
        annualCost: 900,
        frequencyFactor: 0.7,
        severeDamageShare: 0.5,
      },
    },
  },

  /** 2. CYBER: loss = revenue per day x share affected x outage days + recovery costs. */
  cyber: {
    /** About 6 % of small Swiss firms had a serious incident in 3 years (deck, Die Mobiliar 2025): ~2 % a year. */
    baseFrequency: 0.02,
    /** Frequency multipliers for what we find in the IT data. */
    factors: {
      noMfa: 1.6,
      webshop: 1.3,
      unsupportedSystems: 1.2,
      /** "Get to know": IT security unknown, assume worse than average. */
      unknownControls: 1.4,
    },
    /** Share of daily revenue lost while IT is down (production partly continues). */
    revenueAffectedShare: 0.6,
    outageDaysAverage: 4,
    outageDaysSevere: 10,
    /** Outage lasts this many times longer if backups were never tested. */
    untestedBackupMultiplier: 2,
    /** "Get to know": backup status unknown. */
    unknownBackupMultiplier: 1.5,
    /** IT forensics, restore, data re-entry (CHF). */
    recoveryCostAverage: 20_000,
    recoveryCostSevere: 45_000,
    /** Share of incidents that are ransomware (matters if a quote excludes ransomware). */
    ransomwareShare: 0.5,
    /** Sum insured we ask insurers to quote (CHF). */
    recommendedSumInsured: 250_000,
    options: {
      securityBasics: {
        /** MFA, tested off-site backups, replace the unsupported CNC PC: CHF 3'600 over 3 years. */
        annualCost: 1_200,
      },
    },
  },

  /** 3. BUSINESS INTERRUPTION: loss = gross profit per day x share on the CNC x downtime days. */
  businessInterruption: {
    /** Chance per year of a stop longer than one week (breakdown, fire, water). */
    frequency: 0.06,
    /** Share of these events caused by machinery breakdown (not by fire or water). */
    machineryBreakdownShare: 0.6,
    downtimeDaysAverage: 20,
    /** Severe case: fire or total loss of the CNC, replacement takes about 12 weeks. */
    downtimeDaysSevere: 60,
    options: {
      maintenanceAndPartner: {
        /** Maintenance contract plus a backup agreement with a partner workshop. */
        annualCost: 2_400,
        downtimeFactor: 0.5,
      },
    },
  },

  /** 4. PAYROLL GROWTH: accident (UVG) and sickness (KTG) insurance declared on the old payroll. */
  payroll: {
    /** Suva UVG premium, occupational + non-occupational, share of payroll (illustrative for carpentry). */
    uvgPremiumRate: 0.042,
    /** KTG daily sickness benefit premium, share of payroll. */
    ktgPremiumRate: 0.016,
    /** Chance per employee and year of sickness longer than 30 days. */
    longSicknessProbability: 0.05,
    /** KTG pays 80 % of salary; without cover the employer owes it (collective labour agreement). */
    benefitRate: 0.8,
    averageSicknessMonths: 4,
    /** Severe case: one employee sick for the maximum 730 days. */
    severeSicknessMonths: 24,
  },

  /** 5. INTERNAL CONTROL: one person approves and pays supplier invoices. */
  internalControl: {
    /** Chance per year of fraud (e.g. fake bank details) or a costly payment error. */
    frequency: 0.05,
    /** Average loss as a share of annual supplier payments. */
    averageLossShare: 0.012,
    /** Severe case as a share of annual supplier payments. */
    severeLossShare: 0.06,
    options: {
      fourEyes: {
        /** Owner releases payments above CHF 5'000 in bexio: ~15 min a week at CHF 80/h. */
        annualCost: 1_040,
        lossFactor: 0.2,
      },
      crimeInsurance: {
        /** Crime / fidelity insurance, estimated premium. */
        annualCost: 1_150,
        deductible: 5_000,
      },
    },
  },

  /** 6. KEY PERSON: the owner holds all key customer and supplier relationships. */
  keyPerson: {
    /** Chance per year that the owner cannot work for 3 months or more. */
    frequency: 0.02,
    /** Share of key-account gross profit lost while the owner is away. */
    keyAccountLossShare: 0.4,
    absenceMonthsAverage: 4,
    absenceMonthsSevere: 9,
    options: {
      deputy: {
        /** Deputy for key accounts, contacts documented in bexio (time cost). */
        annualCost: 1_200,
        lossFactor: 0.25,
      },
      keyPersonInsurance: {
        annualCost: 2_900,
        lumpSum: 150_000,
      },
    },
  },

  /** 7. DATA PROTECTION: webshop collects customer data, no privacy notice (nDSG). */
  dataProtection: {
    /** Chance per year of a complaint, a data breach or an inquiry by the FDPIC. */
    frequency: 0.04,
    /** Legal advice, notifying customers (CHF). */
    averageCost: 6_000,
    /** Severe case: breach of all customer records, notifications, legal costs (CHF). */
    severeCost: 40_000,
    options: {
      privacyNotice: {
        /** Privacy notice and record of processing: template plus lawyer review, CHF 1'200 every 3 years. */
        annualCost: 400,
        frequencyFactor: 0.5,
        severeCost: 15_000,
      },
    },
  },

  /**
   * FAIR-PRICE BENCHMARK for insurance premiums.
   * Benchmark premium = (basePremium + ratePerMille x sum insured / 1'000) x industry factor x size factor.
   * Fair band = benchmark +/- bandWidth. Quotes above the band are flagged.
   */
  premiumBenchmark: {
    bandWidth: 0.15,
    /** By NOGA division. Construction trades (43) pay more than average. */
    industryFactors: { '43': 1.15, default: 1 } as Record<string, number>,
    /** By number of employees. Upper bounds, inclusive. */
    sizeFactors: [
      { maxEmployees: 9, factor: 1 },
      { maxEmployees: 49, factor: 0.95 },
      { maxEmployees: Infinity, factor: 0.9 },
    ],
    lines: {
      property: { basePremium: 250, ratePerMille: 3.4 },
      cyber: { basePremium: 400, ratePerMille: 5.2 },
      bi: { basePremium: 300, ratePerMille: 1.1 },
    },
    /** Recommended quote: the cheapest one not above the band with at least this coverage score. */
    minCoverageScore: 80,
  },

  /**
   * CHECKS that warn the client. None of them requires an advisor review
   * (only insurance placements through Policeye are always reviewed by an advisor).
   */
  checks: {
    /**
     * HIGH UNCOVERED EXPOSURE warning, as a share of annual revenue.
     * A risk whose uncovered severe-case loss (severe-case loss minus what existing insurance pays, after the
     * proportional reduction for underinsurance) is above this share gets a "High uncovered exposure" warning
     * on the dashboard, the risk page and in the report, plus a calm hint about advisor-reviewed reports.
     * 0.09 = 9 %: CHF 162'000 for the demo company (revenue CHF 1.8m), so key person dependency
     * (CHF 187'920) and business interruption (CHF 181'440) are flagged, cyber and payroll are not.
     */
    highExposureShareOfRevenue: 0.09,
    /**
     * The high-exposure line is never lower than this amount (CHF), so very small firms are not warned about small losses.
     * Line = max(highExposureShareOfRevenue x annual revenue, this minimum).
     */
    highExposureMinimumCHF: 50_000,
    /**
     * A value the AI read from the documents with less confidence than this (0 to 1) is highlighted and the client
     * must confirm it ("Please confirm this value") before the report can be final. No advisor review.
     * Values the client typed in or corrected are not counted. Only for reports built from documents.
     */
    extractionConfidenceThreshold: 0.8,
  },
}

export type RiskModel = typeof riskModel
