export type TaxYear = '2024' | '2025' | '2026';

export interface PersonalInfo {
  firstName: string;
  lastName: string;
  taxId: string; // Steuer-ID (11 Ziffern)
  birthDate: string;
  maritalStatus: 'single' | 'married' | 'divorced' | 'widowed';
  denomination: string; // z.B. katholisch, evangelisch, keine
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  iban: string;
  bic: string;
  bankName: string;
  hasChildren: boolean;
  childrenCount: number;
  children: Array<{
    id: string;
    firstName: string;
    lastName: string;
    birthDate: string;
    taxId: string;
  }>;
}

export interface IncomeData {
  grossSalary: number; // Bruttoarbeitslohn (Lohnsteuerbescheinigung Nr. 3)
  wageTax: number; // Einbehaltene Lohnsteuer (Nr. 4)
  solidaritySurcharge: number; // Solidaritätszuschlag (Nr. 5)
  churchTax: number; // Kirchensteuer (Nr. 6)
  otherIncome: number; // z.B. Nebeneinkünfte, Vermietung
  capitalGains: number; // Kapitalerträge
}

export interface ExpensesData {
  commuteKilometers: number; // Entfernung Wohnung - Arbeitsstätte (km)
  commuteDays: number; // Arbeitstage pro Jahr (z.B. 220)
  usePublicTransit: boolean; // Öffentliche Verkehrsmittel genutzt?
  publicTransitCost: number; // Kosten ÖPNV pro Jahr
  homeOfficeDays: number; // Tage im Homeoffice (max. 210 Tage * 6€ = 1260€)
  workEquipmentCost: number; // Arbeitsmittel (PC, Software, Fachliteratur)
  applicationCosts: number; // Bewerbungskosten
  trainingCosts: number; // Fortbildungskosten
  professionalAssociationDues: number; // Gewerkschaftsbeiträge / Berufsverbände
}

export interface InsuranceData {
  healthInsuranceSelf: number; // Gesetzliche oder private Krankenversicherung (Basisabsicherung)
  careInsuranceSelf: number; // Pflegeversicherung
  unemploymentInsurance: number; // Arbeitslosenversicherung
  pensionInsurance: number; // Gesetzliche Rentenversicherung / Rürup
  liabilityInsurance: number; // Haftpflichtversicherung
  disabilityInsurance: number; // Berufsunfähigkeitsversicherung (BU)
  riesterContributions: number; // Riester-Rente Sparbeiträge
}

export interface HouseholdData {
  handymanCosts: number; // Handwerkerleistungen (Lohnkosten nach § 35a EStG)
  handymanMaterialCosts: number; // Materialkosten (nicht absetzbar)
  householdServicesCosts: number; // Haushaltsnahe Dienstleistungen (z.B. Putzfee, Gartenpflege)
  childcareCosts: number; // Kinderbetreuungskosten (Kiga, Tagesmutter)
}

export interface ExtraordinaryData {
  medicalExpenses: number; // Krankheitskosten (Zuzahlungen, Brille, Zahnarzt)
  disabilityAllowances: number; // Behindertenpauschbetrag
  nursingCareCosts: number; // Pflegekosten für Angehörige
}

export type DocumentCategory = 
  | 'lohnsteuerbescheinigung'
  | 'gehaltsabrechnung'
  | 'rente'
  | 'krankenversicherung'
  | 'pflegeversicherung'
  | 'rentenversicherung'
  | 'haftpflicht'
  | 'spende'
  | 'handwerker'
  | 'haushaltsnahe'
  | 'fahrtkosten'
  | 'aussergewoehnlich'
  | 'sonstige';

export interface TaxDocument {
  id: string;
  taxYear: TaxYear;
  title: string;
  category: DocumentCategory;
  sectionContext?: 'income' | 'expenses' | 'insurance' | 'household' | 'extraordinary' | 'specialExpenses' | 'general';
  fileName: string;
  fileSize: string;
  uploadDate: string;
  mimeType: string;
  imageBase64?: string;
  extractedData?: {
    amount?: number;
    date?: string;
    partnerOrCompany?: string;
    description?: string;
    targetField?: string; // e.g. 'income.grossSalary', 'insurance.healthInsuranceSelf', etc.
    month?: number;        // Für Gehaltsabrechnungen (1-12)
    employer?: string;     // Für Abrechnungen und Bescheinigungen
    multipleValues?: Array<{
      label: string;
      targetField: string;
      amount: number;
    }>;
  };
  linkedFields?: string[]; // Felder, die mit diesem Dokument verknüpft sind
  confidence?: number;
  taxNotes?: string;
  status: 'neu' | 'geprüft' | 'übernommen';
}

export interface FieldSourceInfo {
  fieldKey: string; // e.g. 'income.grossSalary'
  category: string;
  label: string;
  amount: number;
  sourceType: 'manuell' | 'dokument';
  documentId?: string;
  documentName?: string;
  fundstelle?: string;
  captureDate: string;
  status: 'neu' | 'geprüft' | 'übernommen';
  lastModified: string;
  history?: Array<{
    oldAmount: number;
    newAmount: number;
    timestamp: string;
    changedBy: string;
  }>;
}

export type TaxEntryCategory = 
  | 'workEquipment'           // Arbeitsmittel
  | 'commute'                 // Fahrtkosten / Pendler
  | 'training'                // Fortbildung
  | 'application'             // Bewerbung
  | 'professionalAssociation' // Gewerkschaft / Verbände
  | 'insuranceHealth'         // Krankenversicherung
  | 'insuranceCare'           // Pflegeversicherung
  | 'insurancePension'        // Rentenversicherung
  | 'insuranceLiability'      // Haftpflicht & sonst. Versicherungen
  | 'handyman'                // Handwerkerleistungen (§ 35a)
  | 'householdServices'       // Haushaltsnahe Dienstleistungen
  | 'medical'                 // Außergewöhnliche Belastungen / Krankheitskosten
  | 'donation'                // Spenden & Zuwendungen
  | 'otherIncome'             // Sonstige Einnahmen
  | 'other';                  // Sonstiges

export interface TaxEntry {
  id: string;
  title: string;              // Bezeichnung
  amount: number;             // Betrag in Euro (immer positiv)
  date?: string;              // Belegdatum
  period?: string;            // Zeitraum
  category: TaxEntryCategory; // Steuerkategorie
  description?: string;       // Beschreibung / Notiz
  documentId?: string;        // Verknüpftes Dokument
  documentName?: string;      // Dateiname
  taxYear: TaxYear;           // Steuerjahr
  sourceType: 'manuell' | 'dokument'; // Erfassungsart
  status: 'neu' | 'geprüft' | 'übernommen'; // Prüfstatus
  isTaxDeductible?: boolean;  // Steuerlich abzugsfähig (default: true)
  createdAt: string;
  updatedAt?: string;
}

export interface MonthlyPayslip {
  id: string;
  employer: string;               // Arbeitgeber (z.B. Firma Muster GmbH)
  month: number;                  // 1 = Januar bis 12 = Dezember
  grossSalary: number;            // Bruttoarbeitslohn (€)
  wageTax: number;                // Einbehaltene Lohnsteuer (€)
  solidaritySurcharge: number;    // Solidaritätszuschlag (€)
  churchTax: number;              // Kirchensteuer (€)
  socialSecurityPension: number;  // Rentenversicherung AN-Anteil (€)
  socialSecurityHealth: number;   // Krankenversicherung AN-Anteil (€)
  socialSecurityCare: number;     // Pflegeversicherung AN-Anteil (€)
  socialSecurityUnemployment: number; // Arbeitslosenversicherung AN-Anteil (€)
  isCorrection?: boolean;         // Korrekturabrechnung?
  correctionType?: 'replacement' | 'addition'; // Ersetzt Vormonat oder ist Nachberechnung
  correctionNote?: string;        // Begründung der Korrektur
  notes?: string;                 // Notizen
  documentId?: string;            // Zugehöriges Dokument
  documentName?: string;
  taxYear: TaxYear;
  createdAt: string;
  updatedAt?: string;
}

export interface AnnualWageTaxCertificate {
  id: string;
  employer: string;               // Arbeitgeber
  taxYear: TaxYear;               // Steuerjahr
  employmentPeriodStart?: string; // Zeitraum von (z.B. 01.01.2025)
  employmentPeriodEnd?: string;   // Zeitraum bis (z.B. 31.12.2025)
  taxClass?: string;              // Steuerklasse (1 bis 6)
  grossSalary: number;            // Zeile 3: Bruttoarbeitslohn (€)
  wageTax: number;                // Zeile 4: Einbehaltene Lohnsteuer (€)
  solidaritySurcharge: number;    // Zeile 5: Solidaritätszuschlag (€)
  churchTax: number;              // Zeile 6: Kirchensteuer (€)
  socialSecurityPension: number;  // Zeile 22a: Rentenversicherung AN (€)
  socialSecurityHealth: number;   // Zeile 25: Krankenversicherung AN (€)
  socialSecurityCare: number;     // Zeile 26: Soziale Pflegeversicherung AN (€)
  socialSecurityUnemployment: number; // Zeile 27: Arbeitslosenversicherung AN (€)
  notes?: string;
  discrepancyNote?: string;       // Erklärung für eventuelle Abweichungen zu Monatsabrechnungen
  documentId?: string;
  documentName?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface YearTaxData {
  personalInfo: PersonalInfo;
  income: IncomeData;
  expenses: ExpensesData;
  insurance: InsuranceData;
  household: HouseholdData;
  extraordinary: ExtraordinaryData;
  documents: TaxDocument[];
  sources?: Record<string, FieldSourceInfo>;
  entries?: TaxEntry[];
  monthlyPayslips?: MonthlyPayslip[];
  annualTaxCertificates?: AnnualWageTaxCertificate[];
  lastModified: string;
  status: 'in_bearbeitung' | 'fertiggestellt' | 'eingereicht';
}

export type AllTaxData = Record<TaxYear, YearTaxData>;

export interface FieldExplanation {
  title: string;
  needed: string;
  whereToFind: string;
  whyNeeded: string;
  taxImpact: string;
  docRecommendation: string;
}
