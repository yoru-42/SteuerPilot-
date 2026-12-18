import React from 'react';
import { YearTaxData, FieldExplanation, TaxYear, TaxEntry } from '../../types/tax';
import InfoButton from '../InfoButton';
import { calculateWerbungskosten } from '../../utils/taxCalculations';
import EntriesListManager from '../common/EntriesListManager';
import ContextualDocumentUpload from '../common/ContextualDocumentUpload';
import { Briefcase, Euro, Car, Home, BookOpen, Sparkles, Laptop } from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
  selectedYear?: TaxYear;
}

export default function ExpensesSection({ data, onChange, onShowExplanation, selectedYear = '2024' }: Props) {
  const exp = data.expenses;
  const entries = data.entries || [];

  const updateField = (field: string, val: any) => {
    const safeVal = typeof val === 'number' ? Math.max(0, val) : val;
    onChange({
      ...data,
      expenses: { ...exp, [field]: safeVal },
      lastModified: new Date().toISOString()
    });
  };

  const syncEntriesToExpenses = (updatedEntries: TaxEntry[]) => {
    const equipmentSum = updatedEntries.filter(e => e.category === 'workEquipment' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);
    const trainingSum = updatedEntries.filter(e => e.category === 'training' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);
    const applicationSum = updatedEntries.filter(e => e.category === 'application' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);

    onChange({
      ...data,
      entries: updatedEntries,
      expenses: {
        ...exp,
        workEquipmentCost: equipmentSum > 0 ? equipmentSum : exp.workEquipmentCost,
        trainingCosts: trainingSum > 0 ? trainingSum : exp.trainingCosts,
        applicationCosts: applicationSum > 0 ? applicationSum : exp.applicationCosts
      },
      lastModified: new Date().toISOString()
    });
  };

  const handleAddEntry = (newEntry: Omit<TaxEntry, 'id' | 'createdAt'>) => {
    const entry: TaxEntry = {
      ...newEntry,
      id: `entry-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString()
    };
    syncEntriesToExpenses([...entries, entry]);
  };

  const handleUpdateEntry = (id: string, updated: Partial<TaxEntry>) => {
    const updatedEntries = entries.map(e => e.id === id ? { ...e, ...updated, updatedAt: new Date().toISOString() } : e);
    syncEntriesToExpenses(updatedEntries);
  };

  const handleDeleteEntry = (id: string) => {
    const updatedEntries = entries.filter(e => e.id !== id);
    syncEntriesToExpenses(updatedEntries);
  };

  // Live calculation of all Werbungskosten positions including entries
  const wk = calculateWerbungskosten(exp, selectedYear, data.income.grossSalary, entries);

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Briefcase className="w-3.5 h-3.5" />
          <span>Berufsbezogene Ausgaben</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Beruf & Werbungskosten ({selectedYear})</h2>
        <p className="text-xs text-slate-500 mt-1">
          Erfassen Sie beliebig viele einzelne Posten (Arbeitsmittel, Fortbildungen, etc.). Alle Beträge werden automatisch summiert und der Günstigerprüfung unterzogen.
        </p>
      </div>

      {/* Live Werbungskosten Günstigerprüfung Summary Box */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/20 pb-3">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-blue-200" />
            <h3 className="font-bold text-base">Aktuelle Berechnung der Werbungskosten</h3>
          </div>
          <span className={`text-xs px-3 py-1 rounded-full font-bold self-start sm:self-auto ${
            wk.usedPauschbetrag ? 'bg-white/20 text-white' : 'bg-emerald-400 text-slate-900'
          }`}>
            {wk.usedPauschbetrag ? 'Pauschbetrag greift' : 'Tatsächliche Kosten greifen'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white/10 backdrop-blur-xs p-4 rounded-2xl border border-white/15">
            <span className="text-xs text-blue-200 block">Tatsächliche Kosten (Summe)</span>
            <span className="text-2xl font-black text-white">
              +{wk.totalActual.toLocaleString('de-DE')} €
            </span>
          </div>

          <div className="bg-white/10 backdrop-blur-xs p-4 rounded-2xl border border-white/15">
            <span className="text-xs text-blue-200 block">Gesetzlicher Pauschbetrag ({selectedYear})</span>
            <span className="text-2xl font-black text-white">
              {wk.pauschbetrag.toLocaleString('de-DE')} €
            </span>
          </div>

          <div className="bg-white/15 backdrop-blur-xs p-4 rounded-2xl border border-emerald-400/40">
            <span className="text-xs text-emerald-200 font-semibold block">Steuerlich wirksamer Abzug</span>
            <span className="text-2xl font-black text-emerald-300">
              -{wk.effectiveDeduction.toLocaleString('de-DE')} €
            </span>
          </div>
        </div>

        <p className="text-xs text-blue-100/90 leading-relaxed">
          {wk.usedPauschbetrag
            ? `Ihre tatsächlichen Ausgaben (${wk.totalActual.toLocaleString('de-DE')} €) liegen unter dem gesetzlichen Pauschbetrag (${wk.pauschbetrag.toLocaleString('de-DE')} €). Es wird automatisch der volle Pauschbetrag von ${wk.pauschbetrag.toLocaleString('de-DE')} € abgezogen.`
            : `Ihre tatsächlichen Ausgaben (${wk.totalActual.toLocaleString('de-DE')} €) übersteigen den Pauschbetrag von ${wk.pauschbetrag.toLocaleString('de-DE')} € und werden in voller Höhe steuermindernd berücksichtigt.`}
        </p>
      </div>

      {/* Direct Contextual Document Upload for Werbungskosten */}
      <ContextualDocumentUpload
        sectionContext="expenses"
        sectionTitle="Werbungskosten & Beruf"
        selectedYear={selectedYear}
        data={data}
        onChange={onChange}
        allowedFields={[
          { key: 'expenses.workEquipmentCost', label: 'Arbeitsmittel (PC, Bücher, Software)', defaultCategory: 'workEquipment' },
          { key: 'expenses.trainingCosts', label: 'Fortbildungskosten & Seminare', defaultCategory: 'training' },
          { key: 'expenses.applicationCosts', label: 'Bewerbungskosten', defaultCategory: 'application' },
          { key: 'expenses.commuteKilometers', label: 'Fahrtkosten & ÖPNV-Tickets', defaultCategory: 'commute' }
        ]}
      />

      {/* 1. Weg zur Arbeit (Pendlerpauschale) */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Car className="w-5 h-5 text-blue-600" />
            <span>Entfernungspauschale (Pendlerpauschale)</span>
          </h3>
          <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-xl">
            Berechnet: +{wk.commuteCost.toLocaleString('de-DE')} €
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Einfache Entfernung (km)</span>
              <InfoButton fieldKey="commuteKilometers" onShowExplanation={onShowExplanation} />
            </label>
            <input
              type="number"
              min="0"
              value={exp.commuteKilometers || ''}
              onChange={(e) => updateField('commuteKilometers', parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">0,30 € für die ersten 20 km, 0,38 € ab dem 21. km.</span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Arbeitstage im Jahr vor Ort
            </label>
            <input
              type="number"
              min="0"
              value={exp.commuteDays || ''}
              onChange={(e) => updateField('commuteDays', parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Regulär ca. 220 bis 230 Tage bei Vollzeitbeschäftigung.</span>
          </div>
        </div>
      </div>

      {/* 2. Homeoffice */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Home className="w-5 h-5 text-indigo-600" />
            <span>Tagespauschale Homeoffice</span>
          </h3>
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-xl">
            Homeoffice: +{wk.homeOfficeCost.toLocaleString('de-DE')} €
          </span>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
            <span>Homeoffice-Tage (max. 210 Tage)</span>
            <InfoButton fieldKey="homeOfficeDays" onShowExplanation={onShowExplanation} />
          </label>
          <input
            type="number"
            min="0"
            max="210"
            value={exp.homeOfficeDays || ''}
            onChange={(e) => updateField('homeOfficeDays', parseFloat(e.target.value) || 0)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-sm"
          />
          <span className="text-[11px] text-slate-400 mt-1 block">Pauschale von 6,00 € pro Tag (maximal 1.260 € im Jahr).</span>
        </div>
      </div>

      {/* 3. Einzelne Arbeitsmittel erfassen (Mehrfachpositionen) */}
      <EntriesListManager
        title="Arbeitsmittel (PC, Fachliteratur, Software, Büromöbel)"
        category="workEquipment"
        categoryLabel="Arbeitsmittel"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Gesamtsumme Arbeitsmittel"
        infoText="Erfassen Sie alle beruflich angeschafften Geräte und Materialien einzeln mit Belegverknüpfung."
      />

      {/* 4. Fortbildung & Seminare (Mehrfachpositionen) */}
      <EntriesListManager
        title="Fortbildungskosten & Seminare"
        category="training"
        categoryLabel="Fortbildung"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Gesamtsumme Fortbildung"
        infoText="Lehrgänge, Tagungsgebühren, Fachzertifikate und Prüfungsgebühren."
      />

      {/* 5. Bewerbungskosten (Mehrfachpositionen) */}
      <EntriesListManager
        title="Bewerbungskosten"
        category="application"
        categoryLabel="Bewerbungen"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Gesamtsumme Bewerbungen"
        infoText="Bewerbungsmappen, Fotos, Fahrtkosten zu Vorstellungsgesprächen."
      />

      {/* 6. Gewerkschaft & Berufsverbände */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <BookOpen className="w-5 h-5 text-emerald-600" />
          <span>Gewerkschaft & Berufsverbände</span>
        </h3>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            Mitgliedsbeiträge im Steuerjahr (€)
          </label>
          <div className="relative max-w-sm">
            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
              <Euro className="w-4 h-4" />
            </span>
            <input
              type="number"
              min="0"
              value={exp.professionalAssociationDues || ''}
              onChange={(e) => updateField('professionalAssociationDues', parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
