import React from 'react';
import { TaxYear, YearTaxData } from '../types/tax';
import { NavTab } from './Navbar';
import { 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  TrendingUp, 
  ArrowRight, 
  Sparkles, 
  ShieldAlert,
  Clock,
  PieChart
} from 'lucide-react';

import { calculateWerbungskosten } from '../utils/taxCalculations';

interface Props {
  selectedYear: TaxYear;
  yearData: YearTaxData;
  onNavigate: (tab: NavTab) => void;
}

export default function Dashboard({ selectedYear, yearData, onNavigate }: Props) {
  // Calculate completion percentage
  let filledCount = 0;
  let totalSections = 6;

  if (yearData.personalInfo.taxId) filledCount++;
  if (yearData.income.grossSalary > 0) filledCount++;
  if (yearData.expenses.commuteKilometers > 0 || yearData.expenses.workEquipmentCost > 0 || yearData.expenses.homeOfficeDays > 0) filledCount++;
  if (yearData.insurance.healthInsuranceSelf > 0) filledCount++;
  if (yearData.household.handymanCosts > 0 || yearData.household.householdServicesCosts > 0) filledCount++;
  if (yearData.documents.length > 0) filledCount++;

  const progressPercent = Math.round((filledCount / totalSections) * 100);

  // Approximate tax estimate (using correct Werbungskosten rules without double deductions)
  const income = yearData.income.grossSalary + yearData.income.otherIncome;
  const wk = calculateWerbungskosten(yearData.expenses, selectedYear, yearData.income.grossSalary, yearData.entries);

  const totalDeductions = 
    wk.effectiveDeduction +
    yearData.insurance.healthInsuranceSelf +
    yearData.insurance.careInsuranceSelf +
    yearData.insurance.pensionInsurance +
    (yearData.household.handymanCosts * 0.2);

  const taxableIncome = Math.max(0, income - totalDeductions);
  // Basic progressive estimation
  const estimatedTaxBeforeDeductions = income > 11604 ? (income - 11604) * 0.22 : 0;
  const estimatedTaxAfterDeductions = taxableIncome > 11604 ? (taxableIncome - 11604) * 0.2 : 0;
  const estimatedRefund = Math.max(0, Math.round(yearData.income.wageTax - estimatedTaxAfterDeductions));

  return (
    <div className="p-8 space-y-8 animate-fadeIn">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 rounded-3xl p-8 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
        <div className="space-y-2 max-w-2xl z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white/10 rounded-full backdrop-blur-md text-xs font-medium text-blue-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Steuerjahr {selectedYear} • Einkommensteuererklärung</span>
          </div>
          <h2 className="text-3xl font-black tracking-tight">Willkommen zurück, {yearData.personalInfo.firstName}!</h2>
          <p className="text-blue-100/90 text-sm leading-relaxed">
            Ihre Steuerdaten für das Jahr {selectedYear} werden lokal verwaltet. Vervollständigen Sie Ihre Angaben und optimieren Sie Ihre Steuererstattung.
          </p>
        </div>

        {/* Quick Refund Estimate Card */}
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 min-w-[240px] z-10 text-center shadow-lg">
          <span className="text-xs uppercase tracking-wider text-blue-200 font-semibold block mb-1">
            Geschätzte Erstattung
          </span>
          <div className="text-3xl font-black text-emerald-300">
            +{estimatedRefund.toLocaleString('de-DE')} €
          </div>
          <span className="text-[11px] text-blue-100/80 mt-1 block">
            Vorläufige Berechnung nach EStG
          </span>
        </div>
      </div>

      {/* Progress & Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Progress Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Bearbeitungsstand</span>
              <span className="text-xs font-bold px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg">
                {progressPercent}% Erledigt
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-800">Fortschritt der Erklärung</h3>
            <p className="text-xs text-slate-500 mt-1">Ausgefüllte Hauptbereiche: {filledCount} von {totalSections}</p>
          </div>
          <div className="mt-6">
            <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
              <div 
                className="bg-blue-600 h-full rounded-full transition-all duration-500" 
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Documents Summary Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Dokumentenarchiv</span>
              <FileText className="w-5 h-5 text-indigo-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">{yearData.documents.length} Belege hinterlegt</h3>
            <p className="text-xs text-slate-500 mt-1">
              {yearData.documents.filter(d => d.status === 'übernommen').length} Belege erfolgreich übernommen.
            </p>
          </div>
          <button
            onClick={() => onNavigate('documents')}
            className="mt-6 flex items-center justify-between text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100/70 p-2.5 rounded-xl transition"
          >
            <span>Belege verwalten & OCR starten</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Open Tasks Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Offene Aufgaben</span>
              <Clock className="w-5 h-5 text-amber-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">2 Empfehlungen</h3>
            <p className="text-xs text-slate-500 mt-1">Handwerkerleistungen und Werbungskosten vervollständigen.</p>
          </div>
          <button
            onClick={() => onNavigate('expenses')}
            className="mt-6 flex items-center justify-between text-xs font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100/70 p-2.5 rounded-xl transition"
          >
            <span>Jetzt optimieren</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sections Status List & Quick Navigation */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Steuerbereiche im Überblick</h3>
            <p className="text-xs text-slate-500">Klicken Sie auf einen Bereich, um Ihre Daten einzugeben oder zu prüfen.</p>
          </div>
          <button
            onClick={() => onNavigate('overview')}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-xl shadow-sm transition"
          >
            <PieChart className="w-4 h-4" />
            <span>Zur Steuerberechnung</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { id: 'personal', title: '1. Persönliche Angaben', desc: 'Name, Steuer-ID, Bankverbindung & Familienstand', filled: !!yearData.personalInfo.taxId },
            { id: 'income', title: '2. Einkommen', desc: 'Bruttoarbeitslohn, Lohnsteuer & Nebenverdienste', filled: yearData.income.grossSalary > 0 },
            { id: 'expenses', title: '3. Beruf & Werbungskosten', desc: 'Fahrtkosten, Homeoffice, Arbeitsmittel & Fortbildung', filled: yearData.expenses.commuteKilometers > 0 },
            { id: 'insurance', title: '4. Versicherungen & Vorsorge', desc: 'Krankenversicherung, Renten & Vorsorgeaufwendungen', filled: yearData.insurance.healthInsuranceSelf > 0 },
            { id: 'household', title: '5. Haushalt & Dienstleistungen', desc: 'Handwerkerleistungen (§ 35a EStG) & Putzfee', filled: yearData.household.handymanCosts > 0 },
            { id: 'extraordinary', title: '6. Außergewöhnliche Belastungen', desc: 'Krankheitskosten, Zahnarzt & Pflege', filled: yearData.extraordinary.medicalExpenses > 0 },
          ].map((sec) => (
            <div
              key={sec.id}
              onClick={() => onNavigate(sec.id as NavTab)}
              className="p-5 rounded-2xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-start space-x-3.5">
                <div className={`p-2.5 rounded-xl ${sec.filled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {sec.filled ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm group-hover:text-blue-600 transition">{sec.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{sec.desc}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
