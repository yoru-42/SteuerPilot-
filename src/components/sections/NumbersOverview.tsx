import React, { useState } from 'react';
import { TaxYear, YearTaxData } from '../../types/tax';
import { NavTab } from '../Navbar';
import { calculateWerbungskosten } from '../../utils/taxCalculations';
import { 
  Calculator, 
  FileText, 
  Filter, 
  Search, 
  ArrowRight,
  Sparkles,
  HelpCircle,
  Tag
} from 'lucide-react';

interface Props {
  selectedYear: TaxYear;
  yearData: YearTaxData;
  onNavigate: (tab: NavTab) => void;
}

interface TaxItemDef {
  fieldKey: string;
  label: string;
  category: string;
  categoryKey: string;
  amount: number;
  sectionTab: NavTab;
  detailNote?: string;
}

export default function NumbersOverviewSection({ selectedYear, yearData, onNavigate }: Props) {
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterOrigin, setFilterOrigin] = useState<string>('all'); // 'all' | 'manuell' | 'dokument' | 'unverified'
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Calculate detailed Werbungskosten
  const wk = calculateWerbungskosten(yearData.expenses, selectedYear, yearData.income.grossSalary);

  // Gather all tax items across categories
  const certCount = (yearData.annualTaxCertificates || []).length;
  const slipCount = (yearData.monthlyPayslips || []).length;
  let grossSalaryNote = undefined;
  if (certCount > 0) {
    grossSalaryNote = `${certCount} Lohnsteuerbescheinigung${certCount > 1 ? 'en' : ''} hinterlegt (maßgebliche Jahreswerte – keine Doppelzählung mit Monatsabrechnungen)`;
  } else if (slipCount > 0) {
    grossSalaryNote = `Vorläufige Summe aus ${slipCount} Monatsabrechnung${slipCount > 1 ? 'en' : ''}`;
  }

  const items: TaxItemDef[] = [
    // Einkünfte
    { 
      fieldKey: 'income.grossSalary', 
      label: 'Bruttoarbeitslohn', 
      category: 'Einkünfte', 
      categoryKey: 'income', 
      amount: yearData.income.grossSalary, 
      sectionTab: 'income',
      detailNote: grossSalaryNote
    },
    { fieldKey: 'income.otherIncome', label: 'Sonstige Einnahmen / Nebeneinkünfte', category: 'Einkünfte', categoryKey: 'income', amount: yearData.income.otherIncome, sectionTab: 'income' },
    { fieldKey: 'income.capitalGains', label: 'Kapitalerträge', category: 'Einkünfte', categoryKey: 'income', amount: yearData.income.capitalGains, sectionTab: 'income' },

    // Einbehaltene Steuern
    { fieldKey: 'income.wageTax', label: 'Einbehaltene Lohnsteuer', category: 'Einbehaltene Steuern', categoryKey: 'taxes', amount: yearData.income.wageTax, sectionTab: 'income' },
    { fieldKey: 'income.solidaritySurcharge', label: 'Solidaritätszuschlag', category: 'Einbehaltene Steuern', categoryKey: 'taxes', amount: yearData.income.solidaritySurcharge, sectionTab: 'income' },
    { fieldKey: 'income.churchTax', label: 'Kirchensteuer', category: 'Einbehaltene Steuern', categoryKey: 'taxes', amount: yearData.income.churchTax, sectionTab: 'income' },

    // Werbungskosten (Tatsächliche Einzelpositionen in Euro)
    { 
      fieldKey: 'expenses.commuteKilometers', 
      label: 'Entfernungspauschale (Weg zur Arbeit)', 
      category: 'Werbungskosten', 
      categoryKey: 'expenses', 
      amount: wk.commuteCost, 
      sectionTab: 'expenses',
      detailNote: `${yearData.expenses.commuteKilometers || 0} km einfache Fahrt × ${yearData.expenses.commuteDays || 0} Arbeitstage`
    },
    { 
      fieldKey: 'expenses.homeOfficeDays', 
      label: 'Homeoffice-Pauschale', 
      category: 'Werbungskosten', 
      categoryKey: 'expenses', 
      amount: wk.homeOfficeCost, 
      sectionTab: 'expenses',
      detailNote: `${yearData.expenses.homeOfficeDays || 0} Tage × 6,00 € (max. 1.260 €)`
    },
    { 
      fieldKey: 'expenses.workEquipmentCost', 
      label: 'Arbeitsmittel (PC, Software, Bücher)', 
      category: 'Werbungskosten', 
      categoryKey: 'expenses', 
      amount: wk.workEquipmentCost, 
      sectionTab: 'expenses' 
    },
    { 
      fieldKey: 'expenses.trainingCosts', 
      label: 'Fortbildungskosten & Seminare', 
      category: 'Werbungskosten', 
      categoryKey: 'expenses', 
      amount: wk.trainingCosts, 
      sectionTab: 'expenses' 
    },
    { 
      fieldKey: 'expenses.professionalAssociationDues', 
      label: 'Gewerkschaftsbeiträge / Berufsverbände', 
      category: 'Werbungskosten', 
      categoryKey: 'expenses', 
      amount: wk.professionalAssociationDues, 
      sectionTab: 'expenses' 
    },
    { 
      fieldKey: 'expenses.applicationCosts', 
      label: 'Bewerbungskosten', 
      category: 'Werbungskosten', 
      categoryKey: 'expenses', 
      amount: wk.applicationCosts, 
      sectionTab: 'expenses' 
    },

    // Versicherungen und Vorsorgeaufwendungen
    { fieldKey: 'insurance.healthInsuranceSelf', label: 'Krankenversicherung (Basisabsicherung)', category: 'Versicherungen & Vorsorge', categoryKey: 'insurance', amount: yearData.insurance.healthInsuranceSelf, sectionTab: 'insurance' },
    { fieldKey: 'insurance.careInsuranceSelf', label: 'Pflegeversicherung', category: 'Versicherungen & Vorsorge', categoryKey: 'insurance', amount: yearData.insurance.careInsuranceSelf, sectionTab: 'insurance' },
    { fieldKey: 'insurance.pensionInsurance', label: 'Gesetzliche Rentenversicherung / Rürup', category: 'Versicherungen & Vorsorge', categoryKey: 'insurance', amount: yearData.insurance.pensionInsurance, sectionTab: 'insurance' },
    { fieldKey: 'insurance.liabilityInsurance', label: 'Haftpflicht & Berufsunfähigkeit (BU)', category: 'Versicherungen & Vorsorge', categoryKey: 'insurance', amount: yearData.insurance.liabilityInsurance, sectionTab: 'insurance' },

    // Haushaltsnahe Dienstleistungen und Handwerkerleistungen
    { fieldKey: 'household.handymanCosts', label: 'Handwerkerleistungen (§ 35a EStG)', category: 'Haushalt & Handwerker', categoryKey: 'household', amount: yearData.household.handymanCosts, sectionTab: 'household' },
    { fieldKey: 'household.householdServicesCosts', label: 'Haushaltsnahe Dienstleistungen (Putzfee, Garten)', category: 'Haushalt & Handwerker', categoryKey: 'household', amount: yearData.household.householdServicesCosts, sectionTab: 'household' },

    // Außergewöhnliche Belastungen
    { fieldKey: 'extraordinary.medicalExpenses', label: 'Krankheitskosten (Zuzahlungen, Brille, Arzt)', category: 'Außergewöhnliche Belastungen', categoryKey: 'extraordinary', amount: yearData.extraordinary.medicalExpenses, sectionTab: 'extraordinary' },
  ];

  // Map sources
  const sourcesMap = yearData.sources || {};

  // Filter items
  const filteredItems = items.filter(item => {
    const src = sourcesMap[item.fieldKey];
    const sourceType = src ? src.sourceType : (item.amount > 0 ? 'manuell' : 'unbekannt');
    const status = src ? src.status : 'neu';

    if (filterCategory !== 'all' && item.categoryKey !== filterCategory) return false;
    if (filterOrigin === 'manuell' && sourceType !== 'manuell') return false;
    if (filterOrigin === 'dokument' && sourceType !== 'dokument') return false;
    if (filterOrigin === 'unverified' && status === 'übernommen') return false;

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    }

    return true;
  });

  // Group by category
  const categoriesMap = filteredItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, TaxItemDef[]>);

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-6xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Calculator className="w-3.5 h-3.5" />
          <span>Audit-Trail & Herkunftsnachweise</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Zentrale Zahlen- und Quellenübersicht ({selectedYear})</h2>
        <p className="text-xs text-slate-500 mt-1">
          Transparente Nachverfolgung aller Steuerzahlen, Herkunftsquellen (Dokument oder manuelle Eingabe) und Änderungshistorien für das Steuerjahr {selectedYear}.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Steuerfeld suchen..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="all">Alle Kategorien</option>
              <option value="income">Einkünfte</option>
              <option value="taxes">Einbehaltene Steuern</option>
              <option value="expenses">Werbungskosten</option>
              <option value="insurance">Versicherungen & Vorsorge</option>
              <option value="household">Haushalt & Handwerker</option>
              <option value="extraordinary">Außergewöhnliche Belastungen</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <Tag className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={filterOrigin}
              onChange={(e) => setFilterOrigin(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="all">Alle Quellen</option>
              <option value="manuell">Manuelle Eingabe</option>
              <option value="dokument">Aus Dokument erkannt</option>
              <option value="unverified">Nur ungeprüfte Werte</option>
            </select>
          </div>
        </div>
      </div>

      {/* Categories & Tax Numbers List */}
      <div className="space-y-6">
        {Object.keys(categoriesMap).length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center text-slate-400 border border-slate-100">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-semibold text-slate-600">Keine Steuerzahlen für die gewählten Filter gefunden</p>
          </div>
        ) : (
          Object.entries(categoriesMap).map(([categoryName, catItems]) => {
            const isWerbungskosten = categoryName === 'Werbungskosten';
            const categorySubtotal = isWerbungskosten 
              ? wk.totalActual 
              : catItems.reduce((sum, item) => sum + item.amount, 0);

            return (
              <div key={categoryName} className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
                  <h3 className="text-base font-bold text-slate-900">{categoryName}</h3>
                  <span className="text-xs font-bold px-3 py-1 bg-blue-50 text-blue-700 rounded-xl">
                    {isWerbungskosten ? 'Tatsächliche Kosten (Summe):' : 'Zwischensumme:'} {categorySubtotal.toLocaleString('de-DE')} €
                  </span>
                </div>

                {/* Requirement 7: Dedicated Werbungskosten Calculation Box in Numbers Overview */}
                {isWerbungskosten && (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100/80 rounded-2xl p-4 text-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-blue-900 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-blue-600" />
                        Günstigerprüfung & Gesetzlicher Pauschbetrag ({selectedYear})
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                        wk.usedPauschbetrag ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {wk.usedPauschbetrag ? 'Pauschbetrag wird angesetzt' : 'Tatsächliche Kosten greifen'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                      <div className="bg-white/80 p-3 rounded-xl border border-blue-100/60">
                        <span className="text-slate-500 block text-[11px]">Tatsächliche Kosten</span>
                        <span className="text-base font-bold text-slate-800">
                          +{wk.totalActual.toLocaleString('de-DE')} €
                        </span>
                      </div>
                      <div className="bg-white/80 p-3 rounded-xl border border-blue-100/60">
                        <span className="text-slate-500 block text-[11px]">Gesetzlicher Pauschbetrag</span>
                        <span className="text-base font-bold text-slate-800">
                          {wk.pauschbetrag.toLocaleString('de-DE')} €
                        </span>
                      </div>
                      <div className="bg-white/90 p-3 rounded-xl border border-indigo-200">
                        <span className="text-indigo-700 font-semibold block text-[11px]">Berücksichtigter Abzug</span>
                        <span className="text-base font-black text-rose-600">
                          -{wk.effectiveDeduction.toLocaleString('de-DE')} €
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600">
                      {wk.usedPauschbetrag
                        ? `Ihre tatsächlichen Kosten (${wk.totalActual.toLocaleString('de-DE')} €) liegen unter dem gesetzlichen Pauschbetrag (${wk.pauschbetrag.toLocaleString('de-DE')} €). Das Finanzamt zieht automatisch den vollen Pauschbetrag ab.`
                        : `Ihre tatsächlichen Kosten (${wk.totalActual.toLocaleString('de-DE')} €) übersteigen den Pauschbetrag (${wk.pauschbetrag.toLocaleString('de-DE')} €) und werden in voller Höhe als Werbungskosten berücksichtigt.`}
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  {catItems.map((item) => {
                    const src = sourcesMap[item.fieldKey];
                    const sourceType = src ? src.sourceType : 'manuell';
                    const docName = src?.documentName || (item.amount > 0 ? 'Direkteingabe' : 'Noch nicht ausgefüllt');
                    const status = src?.status || (item.amount > 0 ? 'geprüft' : 'neu');
                    const captureDate = src?.captureDate || new Date().toISOString().split('T')[0];

                    return (
                      <div
                        key={item.fieldKey}
                        className="p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition bg-slate-50/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                            <span className="font-bold text-slate-800 text-sm">{item.label}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${
                              sourceType === 'dokument' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-slate-200 text-slate-700'
                            }`}>
                              {sourceType === 'dokument' ? `📄 ${docName}` : '✍️ Manuelle Eingabe'}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              status === 'übernommen' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {status === 'übernommen' ? 'geprüft & übernommen' : item.amount > 0 ? 'erfasst' : 'offen'}
                            </span>
                          </div>
                          {item.detailNote && (
                            <p className="text-xs text-blue-700 font-medium">
                              ℹ️ {item.detailNote}
                            </p>
                          )}
                          <p className="text-xs text-slate-500">
                            Steuerjahr: <strong>{selectedYear}</strong> • Erfasst am: {captureDate} • Feld-ID: <code>{item.fieldKey}</code>
                          </p>
                        </div>

                        <div className="flex items-center space-x-4 w-full md:w-auto justify-between md:justify-end">
                          <div className="text-right">
                            <span className="text-lg font-black text-slate-900">
                              {item.amount.toLocaleString('de-DE')} €
                            </span>
                          </div>

                          <button
                            onClick={() => onNavigate(item.sectionTab)}
                            className="flex items-center space-x-1 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-semibold transition"
                            title="Zum Eingabebereich springen"
                          >
                            <span>Bearbeiten</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
