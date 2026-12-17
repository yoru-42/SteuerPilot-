import { YearTaxData, FieldExplanation } from '../types/tax';

export function createEmptyYearData(): YearTaxData {
  return {
    personalInfo: {
      firstName: '',
      lastName: '',
      taxId: '',
      birthDate: '',
      maritalStatus: 'single',
      denomination: 'none',
      street: '',
      houseNumber: '',
      postalCode: '',
      city: '',
      iban: '',
      bic: '',
      bankName: '',
      hasChildren: false,
      childrenCount: 0,
      children: []
    },
    income: {
      grossSalary: 0,
      wageTax: 0,
      solidaritySurcharge: 0,
      churchTax: 0,
      otherIncome: 0,
      capitalGains: 0
    },
    expenses: {
      commuteKilometers: 0,
      commuteDays: 0,
      usePublicTransit: false,
      publicTransitCost: 0,
      homeOfficeDays: 0,
      workEquipmentCost: 0,
      applicationCosts: 0,
      trainingCosts: 0,
      professionalAssociationDues: 0
    },
    insurance: {
      healthInsuranceSelf: 0,
      careInsuranceSelf: 0,
      unemploymentInsurance: 0,
      pensionInsurance: 0,
      liabilityInsurance: 0,
      disabilityInsurance: 0,
      riesterContributions: 0
    },
    household: {
      handymanCosts: 0,
      handymanMaterialCosts: 0,
      householdServicesCosts: 0,
      childcareCosts: 0
    },
    extraordinary: {
      medicalExpenses: 0,
      disabilityAllowances: 0,
      nursingCareCosts: 0
    },
    documents: [],
    sources: {},
    entries: [],
    monthlyPayslips: [],
    annualTaxCertificates: [],
    lastModified: new Date().toISOString(),
    status: 'in_bearbeitung'
  };
}

export const fieldExplanations: Record<string, FieldExplanation> = {
  grossSalary: {
    title: 'Bruttoarbeitslohn',
    needed: 'Gesamter steuerpflichtiger Bruttoarbeitslohn des Kalenderjahres.',
    whereToFind: 'Auf Ihrer elektronischen Lohnsteuerbescheinigung unter Nummer 3.',
    whyNeeded: 'Grundlage für die Berechnung Ihres individuellen Einkommensteuersatzes.',
    taxImpact: 'Bestimmt die Ausgangsgröße für Ihr zu versteuerndes Einkommen.',
    docRecommendation: 'Elektronische Lohnsteuerbescheinigung Ihres Arbeitgebers.'
  },
  wageTax: {
    title: 'Einbehaltene Lohnsteuer',
    needed: 'Die im Laufe des Jahres bereits vom Arbeitgeber abgeführte Lohnsteuer.',
    whereToFind: 'Auf der Lohnsteuerbescheinigung unter Nummer 4.',
    whyNeeded: 'Wird direkt von Ihrer ermittelten Jahreseinkommensteuer abgezogen.',
    taxImpact: 'Bereits gezahlte Steuern mindern Ihre Nachzahlung oder erhöhen die Erstattung.',
    docRecommendation: 'Lohnsteuerbescheinigung (Zeile 4).'
  },
  commuteKilometers: {
    title: 'Entfernung zur Arbeit (Entfernungspauschale)',
    needed: 'Einfache Entfernung in Kilometern zwischen Wohnung und erster Tätigkeitsstätte.',
    whereToFind: 'Routenplaner oder Straßenkarte (kürzester Weg zählt i.d.R.).',
    whyNeeded: 'Fahrtkosten werden pauschal mit 0,30 € (bzw. ab 21 km mit 0,38 €) pro Entfernungskilometer berücksichtigt.',
    taxImpact: 'Wirkt als Werbungskosten und senkt Ihr zu versteuerndes Einkommen.',
    docRecommendation: 'Google Maps Routenplaner oder Arbeitsvertrag.'
  },
  homeOfficeDays: {
    title: 'Homeoffice-Tage',
    needed: 'Anzahl der Tage, an denen Sie ausschließlich von zu Hause aus gearbeitet haben.',
    whereToFind: 'Ihre persönlichen Aufzeichnungen, Kalender oder Arbeitgeberbestätigung.',
    whyNeeded: 'Es gilt eine Homeoffice-Pauschale von 6,00 € pro Tag (maximal 1.260 € bzw. 210 Tage pro Jahr).',
    taxImpact: 'Reduziert als Werbungskosten direkt Ihre Steuerlast.',
    docRecommendation: 'Arbeitgeberbescheinigung oder Homeoffice-Nachweis.'
  },
  workEquipmentCost: {
    title: 'Arbeitsmittel (PC, Fachliteratur, Software)',
    needed: 'Kosten für beruflich genutzte Gegenstände.',
    whereToFind: 'Kaufbelege, Rechnungen oder Online-Bestellbestätigungen.',
    whyNeeded: 'Nachweis von Aufwendungen, die zur Ausübung des Berufs notwendig sind.',
    taxImpact: 'Voller Abzug als Werbungskosten im Jahr der Anschaffung (oder Abschreibung bei teuren Geräten).',
    docRecommendation: 'Rechnungen oder Kassenbons mit ausgewiesener MwSt.'
  },
  healthInsuranceSelf: {
    title: 'Kranken- und Pflegeversicherung',
    needed: 'Beiträge zur gesetzlichen oder privaten Basis-Krankenversicherung.',
    whereToFind: 'Jahresbescheinigung Ihrer Krankenkasse oder Versicherung.',
    whyNeeded: 'Vorsorgeaufwendungen sind im Rahmen von Höchstbeträgen steuerlich absetzbar.',
    taxImpact: 'Senkt die Steuerlast oft erheblich, da Basisabsicherung voll berücksichtigt wird.',
    docRecommendation: 'Jahresbescheinigung der Krankenversicherung nach § 10 EStG.'
  },
  handymanCosts: {
    title: 'Handwerkerleistungen (§ 35a EStG)',
    needed: 'Kosten für Renovierungs-, Erhaltungs- und Modernisierungsarbeiten in Ihrem Haushalt.',
    whereToFind: 'Rechnung des Handwerkerbetriebs (Lohnkosten und Fahrtkosten separat ausgewiesen).',
    whyNeeded: 'Der Staat fördert Handwerkerleistungen direkt.',
    taxImpact: '20 % der Arbeitskosten (maximal 1.200 € pro Jahr) werden direkt von Ihrer Steuerschuld abgezogen!',
    docRecommendation: 'Handwerkerrechnung UND Überweisungsbeleg (Barzahlung ist ausgeschlossen!).'
  },
  householdServicesCosts: {
    title: 'Haushaltsnahe Dienstleistungen',
    needed: 'Kosten für Reinigung, Gartenpflege oder Winterdienst im eigenen Haushalt.',
    whereToFind: 'Rechnungen von Dienstleistern oder Nebenkostenabrechnung des Vermieters.',
    whyNeeded: 'Begünstigt haushaltsnahe Beschäftigungen und Dienstleistungen.',
    taxImpact: '20 % der Kosten (maximal 4.000 € pro Jahr) werden direkt von der Steuerschuld abgezogen.',
    docRecommendation: 'Dienstleisterrechnung und Zahlungsbeleg.'
  },
  medicalExpenses: {
    title: 'Krankheitskosten (Außergewöhnliche Belastungen)',
    needed: 'Selbst getragene Kosten für Arzt, Medikamente, Brille oder Heilpraktiker.',
    whereToFind: 'Rechnungen, Apothekenbelege, Zuzahlungsquittungen der Krankenkasse.',
    whyNeeded: 'Berücksichtigung von Belastungen, die über der zumutbaren Belastungsgrenze liegen.',
    taxImpact: 'Wirkt steuermindernd, sofern die individuelle zumutbare Belastung überschritten wird.',
    docRecommendation: 'Gesammelte Rechnungen und Rezepte mit Nachweis der Eigenleistung.'
  }
};
