import { AllTaxData, FieldExplanation } from '../types/tax';

export const initialTaxData: AllTaxData = {
  '2024': {
    personalInfo: {
      firstName: 'Max',
      lastName: 'Mustermann',
      taxId: '11 223 344 556',
      birthDate: '1985-06-15',
      maritalStatus: 'single',
      denomination: 'ev',
      street: 'Musterstraße',
      houseNumber: '42',
      postalCode: '10115',
      city: 'Berlin',
      iban: 'DE89 3704 0044 0532 0130 00',
      bic: 'BYLADEM1001',
      bankName: 'Deutsche Bank Berlin',
      hasChildren: false,
      childrenCount: 0,
      children: []
    },
    income: {
      grossSalary: 48500,
      wageTax: 8400,
      solidaritySurcharge: 0,
      churchTax: 0,
      otherIncome: 500,
      capitalGains: 0
    },
    expenses: {
      commuteKilometers: 18,
      commuteDays: 220,
      usePublicTransit: false,
      publicTransitCost: 0,
      homeOfficeDays: 120,
      workEquipmentCost: 450,
      applicationCosts: 0,
      trainingCosts: 250,
      professionalAssociationDues: 120
    },
    insurance: {
      healthInsuranceSelf: 4200,
      careInsuranceSelf: 950,
      unemploymentInsurance: 600,
      pensionInsurance: 5200,
      liabilityInsurance: 150,
      disabilityInsurance: 480,
      riesterContributions: 0
    },
    household: {
      handymanCosts: 1200,
      handymanMaterialCosts: 400,
      householdServicesCosts: 600,
      childcareCosts: 0
    },
    extraordinary: {
      medicalExpenses: 350,
      disabilityAllowances: 0,
      nursingCareCosts: 0
    },
    documents: [
      {
        id: 'doc-1',
        taxYear: '2024',
        title: 'Lohnsteuerbescheinigung 2024',
        category: 'bruttoLohn',
        fileName: 'lohnsteuerbescheinigung_2024.pdf',
        fileSize: '1.2 MB',
        uploadDate: '2025-01-15',
        mimeType: 'application/pdf',
        status: 'geprüft',
        extractedData: {
          amount: 48500,
          date: '2024-12-31',
          partnerOrCompany: 'Tech Solutions GmbH',
          description: 'Bruttoarbeitslohn laut Nummer 3'
        },
        taxNotes: 'Grundlage für die Besteuerung des Arbeitseinkommens.'
      },
      {
        id: 'doc-2',
        taxYear: '2024',
        title: 'Handwerkerrechnung Badsanierung',
        category: 'handwerker',
        fileName: 'rechnung_handwerker_bad.pdf',
        fileSize: '2.4 MB',
        uploadDate: '2025-02-10',
        mimeType: 'application/pdf',
        status: 'übernommen',
        extractedData: {
          amount: 1200,
          date: '2024-09-14',
          partnerOrCompany: 'Müller Sanitär GmbH',
          description: 'Lohnkosten für Handwerkerleistung (20% absetzbar)'
        },
        taxNotes: '20% von 1.200 € = 240 € direkte Steuerermäßigung nach § 35a EStG.'
      }
    ],
    lastModified: '2025-02-15T10:30:00Z',
    status: 'in_bearbeitung'
  },
  '2025': {
    personalInfo: {
      firstName: 'Max',
      lastName: 'Mustermann',
      taxId: '11 223 344 556',
      birthDate: '1985-06-15',
      maritalStatus: 'single',
      denomination: 'ev',
      street: 'Musterstraße',
      houseNumber: '42',
      postalCode: '10115',
      city: 'Berlin',
      iban: 'DE89 3704 0044 0532 0130 00',
      bic: 'BYLADEM1001',
      bankName: 'Deutsche Bank Berlin',
      hasChildren: false,
      childrenCount: 0,
      children: []
    },
    income: {
      grossSalary: 51000,
      wageTax: 9200,
      solidaritySurcharge: 0,
      churchTax: 0,
      otherIncome: 0,
      capitalGains: 0
    },
    expenses: {
      commuteKilometers: 18,
      commuteDays: 220,
      usePublicTransit: false,
      publicTransitCost: 0,
      homeOfficeDays: 100,
      workEquipmentCost: 300,
      applicationCosts: 0,
      trainingCosts: 0,
      professionalAssociationDues: 120
    },
    insurance: {
      healthInsuranceSelf: 4500,
      careInsuranceSelf: 1020,
      unemploymentInsurance: 630,
      pensionInsurance: 5500,
      liabilityInsurance: 150,
      disabilityInsurance: 480,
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
    lastModified: '2026-01-10T14:20:00Z',
    status: 'in_bearbeitung'
  },
  '2026': {
    personalInfo: {
      firstName: 'Max',
      lastName: 'Mustermann',
      taxId: '11 223 344 556',
      birthDate: '1985-06-15',
      maritalStatus: 'single',
      denomination: 'ev',
      street: 'Musterstraße',
      houseNumber: '42',
      postalCode: '10115',
      city: 'Berlin',
      iban: 'DE89 3704 0044 0532 0130 00',
      bic: 'BYLADEM1001',
      bankName: 'Deutsche Bank Berlin',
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
      commuteKilometers: 18,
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
    lastModified: '2026-03-01T08:00:00Z',
    status: 'in_bearbeitung'
  }
};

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
