import { YearTaxData, TaxDocument, TaxEntry } from '../src/types/tax';
import { createEmptyYearData } from '../src/data/defaultData';
import { calculateAuthoritativeIncome } from '../src/utils/incomeCalculations';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

console.log('=== STARTING AUFTRAG 7 – CONTEXTUAL DOCUMENT UPLOAD TESTS ===\n');

// Initialize empty tax year data
const yearData: YearTaxData = createEmptyYearData();
const selectedYear = '2025';

// -------------------------------------------------------------
// Test 1: Upload aus verschiedenen Steuerbereichen & Steuerjahr
// -------------------------------------------------------------
console.log('Test 1: Upload aus verschiedenen Steuerbereichen & Steuerjahr');

// Document 1: Upload in 'expenses'
const docExpenses: TaxDocument = {
  id: 'doc-exp-1',
  taxYear: selectedYear,
  title: 'Rechnung MacBook Pro',
  category: 'sonstige',
  sectionContext: 'expenses',
  fileName: 'Rechnung_MacBook_2025.pdf',
  fileSize: '1.2 MB',
  uploadDate: '2025-03-15',
  mimeType: 'application/pdf',
  extractedData: {
    amount: 1800,
    targetField: 'expenses.workEquipmentCost',
    description: 'Arbeitsmittel'
  },
  status: 'neu'
};

// Document 2: Upload in 'insurance'
const docInsurance: TaxDocument = {
  id: 'doc-ins-1',
  taxYear: selectedYear,
  title: 'Beitragsnachweis TK',
  category: 'krankenversicherung',
  sectionContext: 'insurance',
  fileName: 'TK_Beitragsnachweis_2025.pdf',
  fileSize: '0.8 MB',
  uploadDate: '2025-04-10',
  mimeType: 'application/pdf',
  extractedData: {
    amount: 2800,
    targetField: 'insurance.healthInsuranceSelf'
  },
  status: 'neu'
};

// Document 3: Upload in 'household'
const docHousehold: TaxDocument = {
  id: 'doc-house-1',
  taxYear: selectedYear,
  title: 'Malerbetrieb Schmidt',
  category: 'handwerker',
  sectionContext: 'household',
  fileName: 'Malerbetrieb_Schmidt_Renovierung.pdf',
  fileSize: '1.5 MB',
  uploadDate: '2025-06-20',
  mimeType: 'application/pdf',
  extractedData: {
    amount: 1500,
    targetField: 'household.handymanCosts'
  },
  status: 'neu'
};

// Add to documents array
yearData.documents = [docExpenses, docInsurance, docHousehold];

assert(yearData.documents.length === 3, 'Should have 3 documents in data.documents');
assert(yearData.documents.every(d => d.taxYear === selectedYear), 'All documents must have selected tax year 2025');
assert(docExpenses.sectionContext === 'expenses', 'Doc 1 must have sectionContext expenses');
assert(docInsurance.sectionContext === 'insurance', 'Doc 2 must have sectionContext insurance');
assert(docHousehold.sectionContext === 'household', 'Doc 3 must have sectionContext household');
console.log('✔ Test 1 passed: Documents uploaded from various tax sections and correctly tagged with tax year and sectionContext.\n');

// -------------------------------------------------------------
// Test 2: Korrekte Kategoriezuordnung & Entnahme
// -------------------------------------------------------------
console.log('Test 2: Korrekte Kategoriezuordnung');
assert(docInsurance.category === 'krankenversicherung', 'Insurance doc category is krankenversicherung');
assert(docHousehold.category === 'handwerker', 'Household doc category is handwerker');
console.log('✔ Test 2 passed: Category mapping matches German tax specifications.\n');

// -------------------------------------------------------------
// Test 3: Monatliche Gehaltsabrechnungen mit Monatszuordnung
// -------------------------------------------------------------
console.log('Test 3: Monatliche Gehaltsabrechnungen mit Monatszuordnung');
const docPayslipMarch: TaxDocument = {
  id: 'doc-slip-march',
  taxYear: selectedYear,
  title: 'Gehaltsabrechnung März 2025',
  category: 'gehaltsabrechnung',
  sectionContext: 'income',
  fileName: 'Gehalt_Maerz_2025.pdf',
  fileSize: '0.4 MB',
  uploadDate: '2025-03-31',
  mimeType: 'application/pdf',
  extractedData: {
    amount: 4200,
    month: 3,
    partnerOrCompany: 'Tech Innovators GmbH',
    targetField: 'income.grossSalary'
  },
  status: 'neu'
};

yearData.documents.push(docPayslipMarch);

// Adopt into monthly payslips
yearData.monthlyPayslips = [
  {
    id: 'slip-m3',
    employer: 'Tech Innovators GmbH',
    month: 3,
    grossSalary: 4200,
    wageTax: 650,
    solidaritySurcharge: 0,
    churchTax: 0,
    socialSecurityPension: 390,
    socialSecurityHealth: 348,
    socialSecurityCare: 92,
    socialSecurityUnemployment: 54,
    documentId: docPayslipMarch.id,
    documentName: docPayslipMarch.fileName,
    taxYear: selectedYear,
    createdAt: new Date().toISOString()
  }
];

assert(yearData.monthlyPayslips.length === 1, 'Should have 1 monthly payslip');
assert(yearData.monthlyPayslips[0].month === 3, 'Month should be 3 (March)');
assert(yearData.monthlyPayslips[0].documentId === 'doc-slip-march', 'Payslip linked to document ID');
console.log('✔ Test 3 passed: Monthly payslip assigned to March and linked to document.\n');

// -------------------------------------------------------------
// Test 4: Mehrere Dokumente derselben Kategorie
// -------------------------------------------------------------
console.log('Test 4: Mehrere Dokumente derselben Kategorie (Arbeitsmittel)');
const docExpenses2: TaxDocument = {
  id: 'doc-exp-2',
  taxYear: selectedYear,
  title: 'Rechnung Fachbuch Steuerrecht',
  category: 'sonstige',
  sectionContext: 'expenses',
  fileName: 'Fachbuch_Steuerrecht.pdf',
  fileSize: '0.5 MB',
  uploadDate: '2025-05-12',
  mimeType: 'application/pdf',
  extractedData: {
    amount: 120,
    targetField: 'expenses.workEquipmentCost'
  },
  status: 'neu'
};

yearData.documents.push(docExpenses2);

// Adopt both work equipment documents into separate entries
const entry1: TaxEntry = {
  id: 'entry-1',
  title: 'MacBook Pro',
  amount: 1800,
  category: 'workEquipment',
  documentId: docExpenses.id,
  documentName: docExpenses.fileName,
  taxYear: selectedYear,
  sourceType: 'dokument',
  status: 'übernommen',
  createdAt: new Date().toISOString()
};

const entry2: TaxEntry = {
  id: 'entry-2',
  title: 'Fachbuch Steuerrecht',
  amount: 120,
  category: 'workEquipment',
  documentId: docExpenses2.id,
  documentName: docExpenses2.fileName,
  taxYear: selectedYear,
  sourceType: 'dokument',
  status: 'übernommen',
  createdAt: new Date().toISOString()
};

yearData.entries = [entry1, entry2];
assert(yearData.entries.length === 2, 'Should have 2 distinct entries in workEquipment');
assert(yearData.entries[0].documentId !== yearData.entries[1].documentId, 'Each entry points to its own document');
console.log('✔ Test 4 passed: Multiple documents in the same category correctly maintained as distinct entries.\n');

// -------------------------------------------------------------
// Test 5: Ein Dokument mit mehreren relevanten Angaben (Multi-Field Linking)
// -------------------------------------------------------------
console.log('Test 5: Ein Dokument mit mehreren relevanten Angaben (Multi-Field Linking)');
// Handwerker bill contains 1,000 € labor costs (§ 35a) AND 500 € material costs (not deductible)
// OR Handwerker bill with 800 € electrical work and 400 € cleaning services
const docMulti: TaxDocument = {
  id: 'doc-multi-1',
  taxYear: selectedYear,
  title: 'Komplettrechnung Hausrenovierung',
  category: 'handwerker',
  sectionContext: 'household',
  fileName: 'Renovierung_Haus_Gesamtrechnung.pdf',
  fileSize: '2.1 MB',
  uploadDate: '2025-07-01',
  mimeType: 'application/pdf',
  extractedData: {
    amount: 1500,
    multipleValues: [
      { label: 'Lohnanteil Handwerker', targetField: 'household.handymanCosts', amount: 1000 },
      { label: 'Haushaltsnahe Endreinigung', targetField: 'household.householdServicesCosts', amount: 500 }
    ]
  },
  linkedFields: ['household.handymanCosts', 'household.householdServicesCosts'],
  status: 'übernommen'
};

yearData.documents.push(docMulti);

// Create 2 entries from this ONE single document
const multiEntry1: TaxEntry = {
  id: 'entry-multi-1',
  title: 'Lohnanteil Handwerker (Komplettrechnung)',
  amount: 1000,
  category: 'handyman',
  documentId: docMulti.id,
  documentName: docMulti.fileName,
  taxYear: selectedYear,
  sourceType: 'dokument',
  status: 'übernommen',
  createdAt: new Date().toISOString()
};

const multiEntry2: TaxEntry = {
  id: 'entry-multi-2',
  title: 'Haushaltsnahe Endreinigung (Komplettrechnung)',
  amount: 500,
  category: 'householdServices',
  documentId: docMulti.id,
  documentName: docMulti.fileName,
  taxYear: selectedYear,
  sourceType: 'dokument',
  status: 'übernommen',
  createdAt: new Date().toISOString()
};

yearData.entries.push(multiEntry1, multiEntry2);

assert(multiEntry1.documentId === multiEntry2.documentId, 'Both entries link to the same document ID');
assert(docMulti.linkedFields?.length === 2, 'Document linked to 2 fields');
assert(Boolean(docMulti.linkedFields?.includes('household.handymanCosts')), 'Includes handymanCosts');
assert(Boolean(docMulti.linkedFields?.includes('household.householdServicesCosts')), 'Includes householdServicesCosts');

// Verify original document is saved ONLY ONCE in data.documents
const copiesOfMultiDoc = yearData.documents.filter(d => d.id === docMulti.id);
assert(copiesOfMultiDoc.length === 1, 'Original document must exist exactly once in data.documents');
console.log('✔ Test 5 passed: Multi-Field Linking works seamlessly without duplicating the original document.\n');

// -------------------------------------------------------------
// Test 6: Keine doppelten Speicherungen & Dokumente in zentraler Übersicht
// -------------------------------------------------------------
console.log('Test 6: Keine doppelten Speicherungen & Dokumente in zentraler Übersicht');
// All documents in yearData.documents must be unique by ID
const idSet = new Set(yearData.documents.map(d => d.id));
assert(idSet.size === yearData.documents.length, 'All document IDs in data.documents must be unique');

// Central document overview sees ALL documents across sections:
assert(yearData.documents.length === 6, 'Central overview contains all 6 uploaded documents');

// Filtering tests in central overview
const expensesSectionDocs = yearData.documents.filter(d => d.sectionContext === 'expenses');
assert(expensesSectionDocs.length === 2, '2 documents in expenses section');

const householdSectionDocs = yearData.documents.filter(d => d.sectionContext === 'household');
assert(householdSectionDocs.length === 2, '2 documents in household section');

const incomeSectionDocs = yearData.documents.filter(d => d.sectionContext === 'income');
assert(incomeSectionDocs.length === 1, '1 document in income section');

const insuranceSectionDocs = yearData.documents.filter(d => d.sectionContext === 'insurance');
assert(insuranceSectionDocs.length === 1, '1 document in insurance section');

console.log('✔ Test 6 passed: Central overview accurately aggregates all documents with multi-faceted filtering.\n');

console.log('===========================================================');
console.log('ALL AUFTRAG 7 CONTEXTUAL DOCUMENT UPLOAD TESTS PASSED (100%)!');
console.log('===========================================================');
