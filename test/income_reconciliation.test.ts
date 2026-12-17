import { 
  calculateEffectiveMonth, 
  buildEmployerMonthlySummaries, 
  reconcileAllEmployers, 
  calculateAuthoritativeIncome 
} from '../src/utils/incomeCalculations';
import { MonthlyPayslip, AnnualWageTaxCertificate, IncomeData } from '../src/types/tax';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

console.log('=== STARTING INCOME RECONCILIATION & PAYSLIP TESTS ===\n');

// 1. Test: Zwölf Monatsabrechnungen (Matching 12 months)
console.log('Test 1: Zwölf Monatsabrechnungen');
const slips12: MonthlyPayslip[] = [];
for (let m = 1; m <= 12; m++) {
  slips12.push({
    id: `slip-m${m}`,
    employer: 'Firma Musterbau GmbH',
    month: m,
    grossSalary: 4000,
    wageTax: 600,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 372,
    socialSecurityHealth: 332,
    socialSecurityCare: 88,
    socialSecurityUnemployment: 52,
    taxYear: '2025',
    createdAt: new Date().toISOString()
  });
}

const cert12: AnnualWageTaxCertificate = {
  id: 'cert-1',
  employer: 'Firma Musterbau GmbH',
  taxYear: '2025',
  employmentPeriodStart: '01.01.2025',
  employmentPeriodEnd: '31.12.2025',
  taxClass: '1',
  grossSalary: 48000, // 12 * 4000
  wageTax: 7200,      // 12 * 600
  solidaritySurcharge: 0,
  churchTax: 0,
  socialSecurityPension: 4464, // 12 * 372
  socialSecurityHealth: 3984,  // 12 * 332
  socialSecurityCare: 1056,    // 12 * 88
  socialSecurityUnemployment: 624, // 12 * 52
  createdAt: new Date().toISOString()
};

const rec12 = reconcileAllEmployers([cert12], slips12);
assert(rec12.length === 1, 'Should reconcile 1 employer');
assert(rec12[0].monthlyTotal.grossSalary === 48000, 'Monthly gross salary sum should be 48,000 €');
assert(rec12[0].certificateTotal.grossSalary === 48000, 'Certificate gross salary should be 48,000 €');
assert(rec12[0].difference.grossSalary === 0, 'Gross difference should be 0 €');
assert(rec12[0].hasDiscrepancy === false, 'Should have no discrepancy');
assert(rec12[0].recordedMonths.length === 12, 'All 12 months should be recorded');
assert(rec12[0].missingMonths.length === 0, 'No months should be missing');
console.log('✔ Test 1 passed: 12 months perfectly match annual certificate.\n');

// 2. Test: Nur einzelne vorhandene Monate
console.log('Test 2: Nur einzelne vorhandene Monate');
const partialSlips: MonthlyPayslip[] = [
  {
    id: 'p-1',
    employer: 'Firma Nord GmbH',
    month: 1,
    grossSalary: 3500,
    wageTax: 500,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 325,
    socialSecurityHealth: 290,
    socialSecurityCare: 77,
    socialSecurityUnemployment: 45,
    taxYear: '2025',
    createdAt: new Date().toISOString()
  },
  {
    id: 'p-2',
    employer: 'Firma Nord GmbH',
    month: 2,
    grossSalary: 3500,
    wageTax: 500,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 325,
    socialSecurityHealth: 290,
    socialSecurityCare: 77,
    socialSecurityUnemployment: 45,
    taxYear: '2025',
    createdAt: new Date().toISOString()
  }
];

const recPartial = reconcileAllEmployers([], partialSlips);
assert(recPartial.length === 1, 'Should have 1 employer');
assert(recPartial[0].recordedMonths.length === 2, 'Should have 2 recorded months');
assert(recPartial[0].missingMonths.length === 10, 'Should identify 10 missing months');
assert(recPartial[0].missingMonths.includes(3), 'Month 3 (March) should be missing');
console.log('✔ Test 2 passed: Partial months identified correctly (10 missing months detected).\n');

// 3. Test: Arbeitgeberwechsel (Job switch mid-year)
console.log('Test 3: Arbeitgeberwechsel (Jan-Jun Employer 1, Jul-Dec Employer 2)');
const switchSlips: MonthlyPayslip[] = [];
// Employer 1: Months 1 to 6
for (let m = 1; m <= 6; m++) {
  switchSlips.push({
    id: `sw1-${m}`,
    employer: 'Alter Arbeitgeber AG',
    month: m,
    grossSalary: 3000,
    wageTax: 400,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 279,
    socialSecurityHealth: 249,
    socialSecurityCare: 66,
    socialSecurityUnemployment: 39,
    taxYear: '2025',
    createdAt: new Date().toISOString()
  });
}
// Employer 2: Months 7 to 12
for (let m = 7; m <= 12; m++) {
  switchSlips.push({
    id: `sw2-${m}`,
    employer: 'Neuer Arbeitgeber SE',
    month: m,
    grossSalary: 4500,
    wageTax: 750,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 418,
    socialSecurityHealth: 373,
    socialSecurityCare: 99,
    socialSecurityUnemployment: 58,
    taxYear: '2025',
    createdAt: new Date().toISOString()
  });
}

const certSwitch1: AnnualWageTaxCertificate = {
  id: 'c-sw1',
  employer: 'Alter Arbeitgeber AG',
  taxYear: '2025',
  employmentPeriodStart: '01.01.2025',
  employmentPeriodEnd: '30.06.2025',
  grossSalary: 18000,
  wageTax: 2400,
  solidaritySurcharge: 0,
  churchTax: 0,
  socialSecurityPension: 1674,
  socialSecurityHealth: 1494,
  socialSecurityCare: 396,
  socialSecurityUnemployment: 234,
  createdAt: new Date().toISOString()
};

const certSwitch2: AnnualWageTaxCertificate = {
  id: 'c-sw2',
  employer: 'Neuer Arbeitgeber SE',
  taxYear: '2025',
  employmentPeriodStart: '01.07.2025',
  employmentPeriodEnd: '31.12.2025',
  grossSalary: 27000,
  wageTax: 4500,
  solidaritySurcharge: 0,
  churchTax: 0,
  socialSecurityPension: 2508,
  socialSecurityHealth: 2238,
  socialSecurityCare: 594,
  socialSecurityUnemployment: 348,
  createdAt: new Date().toISOString()
};

const recSwitch = reconcileAllEmployers([certSwitch1, certSwitch2], switchSlips);
assert(recSwitch.length === 2, 'Should have 2 distinct employers for job change');
const emp1 = recSwitch.find(r => r.employer === 'Alter Arbeitgeber AG');
const emp2 = recSwitch.find(r => r.employer === 'Neuer Arbeitgeber SE');
assert(emp1?.difference.grossSalary === 0, 'Employer 1 has 0 diff');
assert(emp2?.difference.grossSalary === 0, 'Employer 2 has 0 diff');

const authSwitch = calculateAuthoritativeIncome([certSwitch1, certSwitch2], switchSlips);
assert(authSwitch.grossSalary === 45000, 'Total gross should be 18,000 + 27,000 = 45,000 €');
assert(authSwitch.wageTax === 6900, 'Total wage tax should be 2,400 + 4,500 = 6,900 €');
console.log('✔ Test 3 passed: Job change handled cleanly with distinct employment relationships.\n');

// 4. Test: Mehrere parallele Arbeitgeber (Full time + Part time)
console.log('Test 4: Mehrere parallele Arbeitgeber');
const parallelSlips: MonthlyPayslip[] = [
  {
    id: 'par-1',
    employer: 'Hauptarbeitgeber',
    month: 1,
    grossSalary: 4000,
    wageTax: 600,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 372,
    socialSecurityHealth: 332,
    socialSecurityCare: 88,
    socialSecurityUnemployment: 52,
    taxYear: '2025',
    createdAt: new Date().toISOString()
  },
  {
    id: 'par-2',
    employer: 'Zweitjob GmbH',
    month: 1,
    grossSalary: 1200,
    wageTax: 180,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 111,
    socialSecurityHealth: 99,
    socialSecurityCare: 26,
    socialSecurityUnemployment: 15,
    taxYear: '2025',
    createdAt: new Date().toISOString()
  }
];

const authParallel = calculateAuthoritativeIncome([], parallelSlips);
assert(authParallel.employers.length === 2, 'Should recognize 2 parallel employers');
assert(authParallel.grossSalary === 5200, 'Total gross for Month 1 across both should be 4000 + 1200 = 5200 €');
assert(authParallel.wageTax === 780, 'Total wage tax should be 600 + 180 = 780 €');
console.log('✔ Test 4 passed: Parallel employers recognized and correctly combined in year totals.\n');

// 5. Test: Korrekturabrechnung (Replacement vs Addition)
console.log('Test 5: Korrekturabrechnung');
// Case A: Replacement correction
const replacementSlips: MonthlyPayslip[] = [
  {
    id: 'rep-orig',
    employer: 'Firma Alpha',
    month: 3,
    grossSalary: 3000,
    wageTax: 450,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 279,
    socialSecurityHealth: 249,
    socialSecurityCare: 66,
    socialSecurityUnemployment: 39,
    taxYear: '2025',
    createdAt: '2025-03-31T10:00:00Z'
  },
  {
    id: 'rep-corr',
    employer: 'Firma Alpha',
    month: 3,
    grossSalary: 3200, // Corrected by +200 €
    wageTax: 490,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 297,
    socialSecurityHealth: 265,
    socialSecurityCare: 70,
    socialSecurityUnemployment: 41,
    isCorrection: true,
    correctionType: 'replacement',
    correctionNote: 'Ersetzt Vorabrechnung wegen rückwirkender Gehaltserhöhung',
    taxYear: '2025',
    createdAt: '2025-04-05T10:00:00Z'
  }
];

const effReplacement = calculateEffectiveMonth(replacementSlips);
assert(effReplacement.grossSalary === 3200, 'Replacement correction should replace previous value with 3200 €');
assert(effReplacement.hasCorrection === true, 'Should flag hasCorrection');

// Case B: Addition correction (e.g. Nachberechnung / Bonus)
const additionSlips: MonthlyPayslip[] = [
  {
    id: 'add-orig',
    employer: 'Firma Alpha',
    month: 11,
    grossSalary: 3500,
    wageTax: 520,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 325,
    socialSecurityHealth: 290,
    socialSecurityCare: 77,
    socialSecurityUnemployment: 45,
    taxYear: '2025',
    createdAt: '2025-11-30T10:00:00Z'
  },
  {
    id: 'add-bonus',
    employer: 'Firma Alpha',
    month: 11,
    grossSalary: 1500, // Holiday bonus addition
    wageTax: 300,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 139,
    socialSecurityHealth: 124,
    socialSecurityCare: 33,
    socialSecurityUnemployment: 19,
    isCorrection: true,
    correctionType: 'addition',
    correctionNote: 'Weihnachtsgeld Nachberechnung',
    taxYear: '2025',
    createdAt: '2025-12-05T10:00:00Z'
  }
];

const effAddition = calculateEffectiveMonth(additionSlips);
assert(effAddition.grossSalary === 5000, 'Addition correction should add 3500 + 1500 = 5000 €');
console.log('✔ Test 5 passed: Both replacement and addition correction slips work as specified.\n');

// 6. Test: Abweichung zwischen Monatssummen und Jahresbescheinigung
console.log('Test 6: Abweichung zwischen Monatssummen und Jahresbescheinigung');
const devSlips: MonthlyPayslip[] = [
  {
    id: 'd-1',
    employer: 'Firma Beta',
    month: 1,
    grossSalary: 4000,
    wageTax: 600,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 372,
    socialSecurityHealth: 332,
    socialSecurityCare: 88,
    socialSecurityUnemployment: 52,
    taxYear: '2025',
    createdAt: new Date().toISOString()
  }
];

const devCert: AnnualWageTaxCertificate = {
  id: 'c-dev',
  employer: 'Firma Beta',
  taxYear: '2025',
  grossSalary: 50000, // Annual certificate says 50,000 €
  wageTax: 8000,
  solidaritySurcharge: 0,
  churchTax: 0,
  socialSecurityPension: 4650,
  socialSecurityHealth: 4150,
  socialSecurityCare: 1100,
  socialSecurityUnemployment: 650,
  discrepancyNote: 'Monate 2 bis 12 fehlen noch in den Monatsabrechnungen',
  createdAt: new Date().toISOString()
};

const recDev = reconcileAllEmployers([devCert], devSlips);
assert(recDev[0].hasDiscrepancy === true, 'Discrepancy should be flagged');
assert(recDev[0].difference.grossSalary === -46000, 'Diff should be 4,000 - 50,000 = -46,000 €');
assert(recDev[0].discrepancyNote === 'Monate 2 bis 12 fehlen noch in den Monatsabrechnungen', 'Discrepancy explanation attached');
console.log('✔ Test 6 passed: Discrepancy accurately detected with difference and note.\n');

// 7. Test: Keine doppelte Berücksichtigung der Einkünfte
console.log('Test 7: Keine doppelte Berücksichtigung der Einkünfte (Authoritative Rule)');
// In this test, user has BOTH a certificate (48,000 €) AND 12 monthly slips (48,000 €).
// Under no circumstances should income be 96,000 €!
const authNoDouble = calculateAuthoritativeIncome([cert12], slips12);
assert(authNoDouble.grossSalary === 48000, `Income must be exactly 48,000 € from certificate, not doubled. Got: ${authNoDouble.grossSalary}`);
assert(authNoDouble.wageTax === 7200, `Wage tax must be exactly 7,200 €, got: ${authNoDouble.wageTax}`);
assert(authNoDouble.sourceType === 'certificate', 'Source must be certificate');

// If certificate is removed, it seamlessly falls back to the monthly payslip sum
const authFallback = calculateAuthoritativeIncome([], slips12);
assert(authFallback.grossSalary === 48000, 'Provisional monthly sum used when certificate absent');
assert(authFallback.sourceType === 'monthly', 'Source must be monthly');

console.log('✔ Test 7 passed: Absolutely zero double-counting; authoritative rules strictly enforced.\n');

console.log('==================================================');
console.log('ALL 7 INCOME RECONCILIATION TESTS PASSED SUCCESSFULLY!');
console.log('==================================================');
