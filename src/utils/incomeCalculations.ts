import { MonthlyPayslip, AnnualWageTaxCertificate, IncomeData, InsuranceData, TaxYear } from '../types/tax';

export interface EmployerMonthlySummary {
  month: number;
  monthName: string;
  slips: MonthlyPayslip[];
  effectiveSlip?: MonthlyPayslip;
  grossSalary: number;
  wageTax: number;
  solidaritySurcharge: number;
  churchTax: number;
  socialSecurityPension: number;
  socialSecurityHealth: number;
  socialSecurityCare: number;
  socialSecurityUnemployment: number;
  hasCorrection: boolean;
  isMissing: boolean;
}

export interface EmployerReconciliation {
  employer: string;
  certificate?: AnnualWageTaxCertificate;
  monthlySlips: MonthlyPayslip[];
  monthlyTotal: {
    grossSalary: number;
    wageTax: number;
    solidaritySurcharge: number;
    churchTax: number;
    socialSecurityPension: number;
    socialSecurityHealth: number;
    socialSecurityCare: number;
    socialSecurityUnemployment: number;
    totalSocialSecurity: number;
  };
  certificateTotal: {
    grossSalary: number;
    wageTax: number;
    solidaritySurcharge: number;
    churchTax: number;
    socialSecurityPension: number;
    socialSecurityHealth: number;
    socialSecurityCare: number;
    socialSecurityUnemployment: number;
    totalSocialSecurity: number;
  };
  difference: {
    grossSalary: number;
    wageTax: number;
    solidaritySurcharge: number;
    churchTax: number;
    socialSecurityPension: number;
    socialSecurityHealth: number;
    socialSecurityCare: number;
    socialSecurityUnemployment: number;
  };
  hasDiscrepancy: boolean;
  hasCertificate: boolean;
  recordedMonths: number[];
  missingMonths: number[];
  discrepancyNote?: string;
  monthlySummaries: EmployerMonthlySummary[];
}

export interface AuthoritativeIncomeResult {
  grossSalary: number;
  wageTax: number;
  solidaritySurcharge: number;
  churchTax: number;
  socialSecurityPension: number;
  socialSecurityHealth: number;
  socialSecurityCare: number;
  socialSecurityUnemployment: number;
  totalSocialSecurity: number;
  sourceType: 'certificate' | 'monthly' | 'manual' | 'mixed';
  sourceDescription: string;
  reconciliations: EmployerReconciliation[];
  employers: string[];
}

export const MONTH_NAMES_DE = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
];

/**
 * Calculates the effective monthly sum for a specific month and employer,
 * taking into account replacement corrections vs. addition corrections.
 */
export function calculateEffectiveMonth(slips: MonthlyPayslip[]): {
  grossSalary: number;
  wageTax: number;
  solidaritySurcharge: number;
  churchTax: number;
  socialSecurityPension: number;
  socialSecurityHealth: number;
  socialSecurityCare: number;
  socialSecurityUnemployment: number;
  hasCorrection: boolean;
} {
  if (!slips || slips.length === 0) {
    return {
      grossSalary: 0,
      wageTax: 0,
      solidaritySurcharge: 0,
      churchTax: 0,
      socialSecurityPension: 0,
      socialSecurityHealth: 0,
      socialSecurityCare: 0,
      socialSecurityUnemployment: 0,
      hasCorrection: false
    };
  }

  // Check if there is a replacement slip
  const replacementSlip = [...slips].reverse().find(s => s.isCorrection && s.correctionType === 'replacement');

  let activeSlips: MonthlyPayslip[] = [];
  if (replacementSlip) {
    // Replacement slip replaces prior slips; any additions AFTER it are added
    const repIndex = slips.indexOf(replacementSlip);
    const subsequentAdditions = slips.slice(repIndex + 1).filter(s => s.isCorrection && s.correctionType === 'addition');
    activeSlips = [replacementSlip, ...subsequentAdditions];
  } else {
    // All slips (base + addition corrections) count
    activeSlips = slips;
  }

  const hasCorrection = slips.some(s => s.isCorrection);

  return {
    grossSalary: activeSlips.reduce((sum, s) => sum + (s.grossSalary || 0), 0),
    wageTax: activeSlips.reduce((sum, s) => sum + (s.wageTax || 0), 0),
    solidaritySurcharge: activeSlips.reduce((sum, s) => sum + (s.solidaritySurcharge || 0), 0),
    churchTax: activeSlips.reduce((sum, s) => sum + (s.churchTax || 0), 0),
    socialSecurityPension: activeSlips.reduce((sum, s) => sum + (s.socialSecurityPension || 0), 0),
    socialSecurityHealth: activeSlips.reduce((sum, s) => sum + (s.socialSecurityHealth || 0), 0),
    socialSecurityCare: activeSlips.reduce((sum, s) => sum + (s.socialSecurityCare || 0), 0),
    socialSecurityUnemployment: activeSlips.reduce((sum, s) => sum + (s.socialSecurityUnemployment || 0), 0),
    hasCorrection
  };
}

/**
 * Builds monthly summaries (1 to 12) for an employer.
 */
export function buildEmployerMonthlySummaries(
  allSlips: MonthlyPayslip[],
  employer: string
): EmployerMonthlySummary[] {
  const employerSlips = (allSlips || []).filter(
    s => s.employer.trim().toLowerCase() === employer.trim().toLowerCase()
  );

  const summaries: EmployerMonthlySummary[] = [];

  for (let m = 1; m <= 12; m++) {
    const monthSlips = employerSlips.filter(s => s.month === m);
    const eff = calculateEffectiveMonth(monthSlips);
    const isMissing = monthSlips.length === 0;

    summaries.push({
      month: m,
      monthName: MONTH_NAMES_DE[m - 1],
      slips: monthSlips,
      effectiveSlip: monthSlips.length > 0 ? monthSlips[monthSlips.length - 1] : undefined,
      grossSalary: Math.round(eff.grossSalary * 100) / 100,
      wageTax: Math.round(eff.wageTax * 100) / 100,
      solidaritySurcharge: Math.round(eff.solidaritySurcharge * 100) / 100,
      churchTax: Math.round(eff.churchTax * 100) / 100,
      socialSecurityPension: Math.round(eff.socialSecurityPension * 100) / 100,
      socialSecurityHealth: Math.round(eff.socialSecurityHealth * 100) / 100,
      socialSecurityCare: Math.round(eff.socialSecurityCare * 100) / 100,
      socialSecurityUnemployment: Math.round(eff.socialSecurityUnemployment * 100) / 100,
      hasCorrection: eff.hasCorrection,
      isMissing
    });
  }

  return summaries;
}

/**
 * Reconciles monthly payslips against the annual wage tax certificate for all employers.
 */
export function reconcileAllEmployers(
  certificates: AnnualWageTaxCertificate[] = [],
  payslips: MonthlyPayslip[] = []
): EmployerReconciliation[] {
  // Collect all distinct employer names
  const employerSet = new Set<string>();

  certificates.forEach(c => {
    if (c.employer && c.employer.trim()) {
      employerSet.add(c.employer.trim());
    }
  });

  payslips.forEach(p => {
    if (p.employer && p.employer.trim()) {
      employerSet.add(p.employer.trim());
    }
  });

  const reconciliations: EmployerReconciliation[] = [];

  employerSet.forEach(empName => {
    const cert = certificates.find(
      c => c.employer.trim().toLowerCase() === empName.toLowerCase()
    );
    const empPayslips = payslips.filter(
      p => p.employer.trim().toLowerCase() === empName.toLowerCase()
    );

    const summaries = buildEmployerMonthlySummaries(empPayslips, empName);

    // Sum up monthly effective values
    const monthlyGross = summaries.reduce((s, m) => s + m.grossSalary, 0);
    const monthlyWageTax = summaries.reduce((s, m) => s + m.wageTax, 0);
    const monthlySoli = summaries.reduce((s, m) => s + m.solidaritySurcharge, 0);
    const monthlyChurch = summaries.reduce((s, m) => s + m.churchTax, 0);
    const monthlyPension = summaries.reduce((s, m) => s + m.socialSecurityPension, 0);
    const monthlyHealth = summaries.reduce((s, m) => s + m.socialSecurityHealth, 0);
    const monthlyCare = summaries.reduce((s, m) => s + m.socialSecurityCare, 0);
    const monthlyUnemployment = summaries.reduce((s, m) => s + m.socialSecurityUnemployment, 0);

    const certGross = cert?.grossSalary || 0;
    const certWageTax = cert?.wageTax || 0;
    const certSoli = cert?.solidaritySurcharge || 0;
    const certChurch = cert?.churchTax || 0;
    const certPension = cert?.socialSecurityPension || 0;
    const certHealth = cert?.socialSecurityHealth || 0;
    const certCare = cert?.socialSecurityCare || 0;
    const certUnemployment = cert?.socialSecurityUnemployment || 0;

    const diffGross = Math.round((monthlyGross - certGross) * 100) / 100;
    const diffWageTax = Math.round((monthlyWageTax - certWageTax) * 100) / 100;
    const diffSoli = Math.round((monthlySoli - certSoli) * 100) / 100;
    const diffChurch = Math.round((monthlyChurch - certChurch) * 100) / 100;
    const diffPension = Math.round((monthlyPension - certPension) * 100) / 100;
    const diffHealth = Math.round((monthlyHealth - certHealth) * 100) / 100;
    const diffCare = Math.round((monthlyCare - certCare) * 100) / 100;
    const diffUnemployment = Math.round((monthlyUnemployment - certUnemployment) * 100) / 100;

    const recordedMonths = summaries.filter(s => !s.isMissing).map(s => s.month);
    const missingMonths = summaries.filter(s => s.isMissing).map(s => s.month);

    // If certificate is present, check whether differences exceed 5 cents
    const hasDiscrepancy = !!cert && (
      Math.abs(diffGross) > 0.05 ||
      Math.abs(diffWageTax) > 0.05 ||
      Math.abs(diffSoli) > 0.05 ||
      Math.abs(diffChurch) > 0.05 ||
      Math.abs(diffPension) > 0.05 ||
      Math.abs(diffHealth) > 0.05 ||
      Math.abs(diffCare) > 0.05 ||
      Math.abs(diffUnemployment) > 0.05
    );

    reconciliations.push({
      employer: empName,
      certificate: cert,
      monthlySlips: empPayslips,
      monthlyTotal: {
        grossSalary: Math.round(monthlyGross * 100) / 100,
        wageTax: Math.round(monthlyWageTax * 100) / 100,
        solidaritySurcharge: Math.round(monthlySoli * 100) / 100,
        churchTax: Math.round(monthlyChurch * 100) / 100,
        socialSecurityPension: Math.round(monthlyPension * 100) / 100,
        socialSecurityHealth: Math.round(monthlyHealth * 100) / 100,
        socialSecurityCare: Math.round(monthlyCare * 100) / 100,
        socialSecurityUnemployment: Math.round(monthlyUnemployment * 100) / 100,
        totalSocialSecurity: Math.round((monthlyPension + monthlyHealth + monthlyCare + monthlyUnemployment) * 100) / 100
      },
      certificateTotal: {
        grossSalary: certGross,
        wageTax: certWageTax,
        solidaritySurcharge: certSoli,
        churchTax: certChurch,
        socialSecurityPension: certPension,
        socialSecurityHealth: certHealth,
        socialSecurityCare: certCare,
        socialSecurityUnemployment: certUnemployment,
        totalSocialSecurity: Math.round((certPension + certHealth + certCare + certUnemployment) * 100) / 100
      },
      difference: {
        grossSalary: diffGross,
        wageTax: diffWageTax,
        solidaritySurcharge: diffSoli,
        churchTax: diffChurch,
        socialSecurityPension: diffPension,
        socialSecurityHealth: diffHealth,
        socialSecurityCare: diffCare,
        socialSecurityUnemployment: diffUnemployment
      },
      hasDiscrepancy,
      hasCertificate: !!cert,
      recordedMonths,
      missingMonths,
      discrepancyNote: cert?.discrepancyNote,
      monthlySummaries: summaries
    });
  });

  return reconciliations;
}

/**
 * Determines the authoritative income according to requirement 4:
 * - The annual wage tax certificate (Lohnsteuerbescheinigung) is the primary authoritative source.
 * - Monthly payslips are for control and supplement; they are NEVER added additionally to the certificate.
 * - If an employer has a certificate, ONLY the certificate is used for that employer.
 * - If an employer has no certificate yet, their monthly sum is used provisionally.
 * - If neither certificates nor payslips exist, falls back to direct manual income inputs.
 */
export function calculateAuthoritativeIncome(
  certificates: AnnualWageTaxCertificate[] = [],
  payslips: MonthlyPayslip[] = [],
  fallbackIncome?: IncomeData
): AuthoritativeIncomeResult {
  const reconciliations = reconcileAllEmployers(certificates, payslips);
  const employers = reconciliations.map(r => r.employer);

  if (reconciliations.length === 0) {
    // No employers recorded through certificates or monthly slips
    const gross = fallbackIncome?.grossSalary || 0;
    const wageTax = fallbackIncome?.wageTax || 0;
    const soliz = fallbackIncome?.solidaritySurcharge || 0;
    const churchTax = fallbackIncome?.churchTax || 0;

    return {
      grossSalary: gross,
      wageTax,
      solidaritySurcharge: soliz,
      churchTax,
      socialSecurityPension: 0,
      socialSecurityHealth: 0,
      socialSecurityCare: 0,
      socialSecurityUnemployment: 0,
      totalSocialSecurity: 0,
      sourceType: 'manual',
      sourceDescription: 'Manuelle Direkteingabe (keine Bescheinigungen oder Abrechnungen)',
      reconciliations: [],
      employers: []
    };
  }

  let totalGross = 0;
  let totalWageTax = 0;
  let totalSoliz = 0;
  let totalChurchTax = 0;
  let totalPension = 0;
  let totalHealth = 0;
  let totalCare = 0;
  let totalUnemployment = 0;

  let hasAnyCertificate = false;
  let hasAnyMonthlyOnly = false;

  reconciliations.forEach(rec => {
    if (rec.hasCertificate && rec.certificate) {
      hasAnyCertificate = true;
      // Authoritative source: Annual Certificate (Zeile 3, 4, 5, 6, 22a, 25, 26, 27)
      totalGross += rec.certificate.grossSalary || 0;
      totalWageTax += rec.certificate.wageTax || 0;
      totalSoliz += rec.certificate.solidaritySurcharge || 0;
      totalChurchTax += rec.certificate.churchTax || 0;
      totalPension += rec.certificate.socialSecurityPension || 0;
      totalHealth += rec.certificate.socialSecurityHealth || 0;
      totalCare += rec.certificate.socialSecurityCare || 0;
      totalUnemployment += rec.certificate.socialSecurityUnemployment || 0;
    } else {
      hasAnyMonthlyOnly = true;
      // Provisional source: Sum of monthly payslips
      totalGross += rec.monthlyTotal.grossSalary;
      totalWageTax += rec.monthlyTotal.wageTax;
      totalSoliz += rec.monthlyTotal.solidaritySurcharge;
      totalChurchTax += rec.monthlyTotal.churchTax;
      totalPension += rec.monthlyTotal.socialSecurityPension;
      totalHealth += rec.monthlyTotal.socialSecurityHealth;
      totalCare += rec.monthlyTotal.socialSecurityCare;
      totalUnemployment += rec.monthlyTotal.socialSecurityUnemployment;
    }
  });

  let sourceType: 'certificate' | 'monthly' | 'manual' | 'mixed' = 'certificate';
  let sourceDescription = '';

  if (hasAnyCertificate && !hasAnyMonthlyOnly) {
    sourceType = 'certificate';
    sourceDescription = `Maßgebliche Lohnsteuerbescheinigung (${certificates.length} ${certificates.length === 1 ? 'Arbeitgeber' : 'Arbeitgeber'})`;
  } else if (!hasAnyCertificate && hasAnyMonthlyOnly) {
    sourceType = 'monthly';
    sourceDescription = `Vorläufige Berechnung aus Monatsabrechnungen (${payslips.length} ${payslips.length === 1 ? 'Abrechnung' : 'Abrechnungen'})`;
  } else {
    sourceType = 'mixed';
    sourceDescription = 'Kombiniert: Lohnsteuerbescheinigung(en) & vorläufige Monatsabrechnungen';
  }

  const totalSocial = Math.round((totalPension + totalHealth + totalCare + totalUnemployment) * 100) / 100;

  return {
    grossSalary: Math.round(totalGross * 100) / 100,
    wageTax: Math.round(totalWageTax * 100) / 100,
    solidaritySurcharge: Math.round(totalSoliz * 100) / 100,
    churchTax: Math.round(totalChurchTax * 100) / 100,
    socialSecurityPension: Math.round(totalPension * 100) / 100,
    socialSecurityHealth: Math.round(totalHealth * 100) / 100,
    socialSecurityCare: Math.round(totalCare * 100) / 100,
    socialSecurityUnemployment: Math.round(totalUnemployment * 100) / 100,
    totalSocialSecurity: totalSocial,
    sourceType,
    sourceDescription,
    reconciliations,
    employers
  };
}
