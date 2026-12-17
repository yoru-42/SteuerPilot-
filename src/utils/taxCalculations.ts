import { ExpensesData, TaxYear, TaxEntry, TaxEntryCategory, YearTaxData } from '../types/tax';

/**
 * Returns the sum of tax deductible amounts for a specific category from entries list.
 */
export function getEntriesCategorySum(entries: TaxEntry[] | undefined, category: TaxEntryCategory): number {
  if (!entries || entries.length === 0) return 0;
  return entries
    .filter(e => e.category === category && e.isTaxDeductible !== false)
    .reduce((sum, e) => sum + (e.amount || 0), 0);
}

/**
 * Returns the statutory Arbeitnehmer-Pauschbetrag (§ 9a Satz 1 Nr. 1 Buchst. a EStG)
 * based on the selected tax year.
 */
export function getArbeitnehmerPauschbetrag(taxYear: string | TaxYear): number {
  const year = parseInt(taxYear, 10);
  if (isNaN(year)) return 1230;
  if (year <= 2021) return 1000;
  if (year === 2022) return 1200;
  return 1230; // 2023, 2024, 2025, 2026+
}

/**
 * Calculates the Entfernungspauschale (commute cost) according to German tax law:
 * 0.30 € for first 20 km, 0.38 € from 21st km onwards, multiplied by commute days.
 * If public transit was used and costs were higher, public transit costs are recognized.
 */
export function calculateCommuteExpenses(
  km: number,
  days: number,
  usePublicTransit = false,
  publicTransitCost = 0
): number {
  const cleanKm = Math.max(0, km || 0);
  const cleanDays = Math.max(0, days || 0);

  if (cleanKm === 0 || cleanDays === 0) {
    return usePublicTransit ? Math.max(0, publicTransitCost || 0) : 0;
  }

  let ratePerDay = 0;
  if (cleanKm <= 20) {
    ratePerDay = cleanKm * 0.30;
  } else {
    ratePerDay = (20 * 0.30) + ((cleanKm - 20) * 0.38);
  }

  const flatCommute = Math.round(cleanDays * ratePerDay);
  if (usePublicTransit && publicTransitCost > flatCommute) {
    return Math.round(publicTransitCost);
  }
  return flatCommute;
}

/**
 * Calculates the Homeoffice-Pauschale (§ 4 Abs. 5 Satz 1 Nr. 6b EStG):
 * 6 € per day, capped at 210 days (max. 1.260 €).
 */
export function calculateHomeOfficeExpenses(homeOfficeDays: number): number {
  const days = Math.max(0, homeOfficeDays || 0);
  const cappedDays = Math.min(days, 210);
  return cappedDays * 6;
}

export interface DetailedWerbungskosten {
  commuteCost: number;
  homeOfficeCost: number;
  workEquipmentCost: number;
  applicationCosts: number;
  trainingCosts: number;
  professionalAssociationDues: number;
  totalActual: number;
  pauschbetrag: number;
  effectiveDeduction: number;
  usedPauschbetrag: boolean;
}

/**
 * Computes all Werbungskosten positions as positive amounts,
 * sums them to total actual expenses, determines the statutory Pauschbetrag for the year,
 * and chooses the higher value without double-counting.
 * If entries are present, entries sums are seamlessly combined.
 */
export function calculateWerbungskosten(
  exp: ExpensesData,
  taxYear: string | TaxYear,
  grossSalary = 0,
  entries?: TaxEntry[]
): DetailedWerbungskosten {
  const commuteCost = calculateCommuteExpenses(
    exp.commuteKilometers,
    exp.commuteDays,
    exp.usePublicTransit,
    exp.publicTransitCost
  );

  const homeOfficeCost = calculateHomeOfficeExpenses(exp.homeOfficeDays);

  // If entries exist for the specific category, use the entries sum (or max with scalar field)
  const workEquipmentEntries = getEntriesCategorySum(entries, 'workEquipment');
  const workEquipmentCost = workEquipmentEntries > 0 ? workEquipmentEntries : Math.max(0, exp.workEquipmentCost || 0);

  const applicationEntries = getEntriesCategorySum(entries, 'application');
  const applicationCosts = applicationEntries > 0 ? applicationEntries : Math.max(0, exp.applicationCosts || 0);

  const trainingEntries = getEntriesCategorySum(entries, 'training');
  const trainingCosts = trainingEntries > 0 ? trainingEntries : Math.max(0, exp.trainingCosts || 0);

  const associationEntries = getEntriesCategorySum(entries, 'professionalAssociation');
  const professionalAssociationDues = associationEntries > 0 ? associationEntries : Math.max(0, exp.professionalAssociationDues || 0);

  // Sum of individual actual costs (always positive)
  const totalActual = commuteCost + homeOfficeCost + workEquipmentCost + applicationCosts + trainingCosts + professionalAssociationDues;

  const statutoryPauschbetrag = getArbeitnehmerPauschbetrag(taxYear);

  // According to § 9a EStG, the Pauschbetrag applies if the user has employment income.
  // If actual costs exceed the Pauschbetrag, actual costs are used.
  // They are NEVER subtracted from each other or doubled.
  let pauschbetrag = statutoryPauschbetrag;
  if (grossSalary <= 0 && totalActual === 0) {
    // If there is no income and no expenses, no deduction is applied
    pauschbetrag = 0;
  } else if (grossSalary > 0 && grossSalary < statutoryPauschbetrag) {
    // Pauschbetrag cannot exceed gross salary if actual costs are 0
    pauschbetrag = Math.min(grossSalary, statutoryPauschbetrag);
  }

  const usedPauschbetrag = totalActual < pauschbetrag;
  const effectiveDeduction = usedPauschbetrag ? pauschbetrag : totalActual;

  return {
    commuteCost,
    homeOfficeCost,
    workEquipmentCost,
    applicationCosts,
    trainingCosts,
    professionalAssociationDues,
    totalActual,
    pauschbetrag: statutoryPauschbetrag,
    effectiveDeduction,
    usedPauschbetrag
  };
}
