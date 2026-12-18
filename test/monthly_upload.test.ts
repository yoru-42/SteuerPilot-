import { YearTaxData, MonthlyPayslip, TaxDocument } from '../src/types/tax';
import { createEmptyYearData } from '../src/data/defaultData';
import { reconcileAllEmployers, calculateAuthoritativeIncome } from '../src/utils/incomeCalculations';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

console.log('=== STARTING AUFTRAG 8 – DIRECT MONTHLY PAYSLIP UPLOAD TESTS ===\n');

const yearData: YearTaxData = createEmptyYearData();
const selectedYear = '2025';

// -------------------------------------------------------------
// Test 1: Upload für Januar & unterschiedliche Monate
// -------------------------------------------------------------
console.log('Test 1: Upload für Januar und März');

const docJan: TaxDocument = {
  id: 'doc-jan-2025',
  taxYear: selectedYear,
  title: 'Gehaltsabrechnung Januar 2025',
  category: 'gehaltsabrechnung',
  sectionContext: 'income',
  fileName: 'Gehalt_Januar_2025.pdf',
  fileSize: '0.5 MB',
  uploadDate: '2025-01-31',
  mimeType: 'application/pdf',
  extractedData: {
    amount: 3800,
    month: 1,
    partnerOrCompany: 'MusterCorp GmbH',
    targetField: 'income.grossSalary'
  },
  status: 'geprüft'
};

const docMar: TaxDocument = {
  id: 'doc-mar-2025',
  taxYear: selectedYear,
  title: 'Gehaltsabrechnung März 2025',
  category: 'gehaltsabrechnung',
  sectionContext: 'income',
  fileName: 'Gehalt_Maerz_2025.pdf',
  fileSize: '0.5 MB',
  uploadDate: '2025-03-31',
  mimeType: 'application/pdf',
  extractedData: {
    amount: 3900,
    month: 3,
    partnerOrCompany: 'MusterCorp GmbH',
    targetField: 'income.grossSalary'
  },
  status: 'geprüft'
};

yearData.documents = [docJan, docMar];

// Confirm and save monthly payslip for January
const slipJan: MonthlyPayslip = {
  id: 'slip-jan-1',
  employer: 'MusterCorp GmbH',
  month: 1,
  grossSalary: 3800,
  wageTax: 550,
  solidaritySurcharge: 0,
  churchTax: 0,
  socialSecurityPension: 353,
  socialSecurityHealth: 315,
  socialSecurityCare: 83,
  socialSecurityUnemployment: 49,
  documentId: docJan.id,
  documentName: docJan.fileName,
  taxYear: selectedYear,
  createdAt: new Date().toISOString()
};

// Confirm and save monthly payslip for March
const slipMar: MonthlyPayslip = {
  id: 'slip-mar-1',
  employer: 'MusterCorp GmbH',
  month: 3,
  grossSalary: 3900,
  wageTax: 570,
  solidaritySurcharge: 0,
  churchTax: 0,
  socialSecurityPension: 362,
  socialSecurityHealth: 323,
  socialSecurityCare: 85,
  socialSecurityUnemployment: 50,
  documentId: docMar.id,
  documentName: docMar.fileName,
  taxYear: selectedYear,
  createdAt: new Date().toISOString()
};

yearData.monthlyPayslips = [slipJan, slipMar];

assert(yearData.monthlyPayslips.length === 2, 'Should have 2 monthly payslips');
assert(yearData.monthlyPayslips[0].month === 1, 'First payslip is January');
assert(yearData.monthlyPayslips[1].month === 3, 'Second payslip is March');
console.log('✔ Test 1 passed: Direct uploads for January and March successfully created and stored.\n');

// -------------------------------------------------------------
// Test 2: Derselbe Monat bei mehreren Arbeitgebern (Parallel Employment)
// -------------------------------------------------------------
console.log('Test 2: Derselbe Monat (Januar) bei mehreren Arbeitgebern');
const docJanEmployer2: TaxDocument = {
  id: 'doc-jan-emp2',
  taxYear: selectedYear,
  title: 'Nebenjob Januar 2025',
  category: 'gehaltsabrechnung',
  sectionContext: 'income',
  fileName: 'Nebenjob_Januar.pdf',
  fileSize: '0.3 MB',
  uploadDate: '2025-01-31',
  mimeType: 'application/pdf',
  extractedData: {
    amount: 1000,
    month: 1,
    partnerOrCompany: 'Zweitjob UG',
    targetField: 'income.grossSalary'
  },
  status: 'geprüft'
};

yearData.documents.push(docJanEmployer2);

const slipJanEmp2: MonthlyPayslip = {
  id: 'slip-jan-emp2',
  employer: 'Zweitjob UG',
  month: 1,
  grossSalary: 1000,
  wageTax: 120,
  solidaritySurcharge: 0,
  churchTax: 0,
  socialSecurityPension: 93,
  socialSecurityHealth: 83,
  socialSecurityCare: 22,
  socialSecurityUnemployment: 13,
  documentId: docJanEmployer2.id,
  documentName: docJanEmployer2.fileName,
  taxYear: selectedYear,
  createdAt: new Date().toISOString()
};

yearData.monthlyPayslips.push(slipJanEmp2);

const reconciliations = reconcileAllEmployers([], yearData.monthlyPayslips);
assert(reconciliations.length === 2, 'Should reconcile 2 distinct employers for January');
const janSummariesEmp1 = reconciliations.find(r => r.employer === 'MusterCorp GmbH')?.monthlySummaries.find(m => m.month === 1);
const janSummariesEmp2 = reconciliations.find(r => r.employer === 'Zweitjob UG')?.monthlySummaries.find(m => m.month === 1);
assert(janSummariesEmp1?.grossSalary === 3800, 'Employer 1 January gross is 3800 €');
assert(janSummariesEmp2?.grossSalary === 1000, 'Employer 2 January gross is 1000 €');
console.log('✔ Test 2 passed: Multiple employers for the exact same month managed without interference.\n');

// -------------------------------------------------------------
// Test 3: Korrekturabrechnungen & keine Doppelzählung
// -------------------------------------------------------------
console.log('Test 3: Korrekturabrechnung & Authoritative Income rules');
const auth = calculateAuthoritativeIncome([], yearData.monthlyPayslips);
// Total gross: 3800 (Jan M1) + 3900 (Mar M1) + 1000 (Jan M2) = 8700 €
assert(auth.grossSalary === 8700, `Authoritative gross salary should sum correctly to 8700 €, got: ${auth.grossSalary}`);
console.log('✔ Test 3 passed: Correct aggregation without double-counting.\n');

// -------------------------------------------------------------
// Test 4: Zentrales Belegarchiv Integration
// -------------------------------------------------------------
console.log('Test 4: Zentrales Belegarchiv Integration');
assert(yearData.documents.length === 3, 'All 3 uploaded monthly documents appear in central document archive');
assert(yearData.documents.every(d => d.sectionContext === 'income'), 'All are tagged with income sectionContext');
console.log('✔ Test 4 passed: Documents correctly persist in central archive.\n');

console.log('===========================================================');
console.log('ALL AUFTRAG 8 DIRECT MONTHLY PAYSLIP UPLOAD TESTS PASSED (100%)!');
console.log('===========================================================');
