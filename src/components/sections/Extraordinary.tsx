import React from 'react';
import { YearTaxData, FieldExplanation, TaxYear, TaxEntry } from '../../types/tax';
import InfoButton from '../InfoButton';
import EntriesListManager from '../common/EntriesListManager';
import ContextualDocumentUpload from '../common/ContextualDocumentUpload';
import { HeartPulse, Euro } from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
  selectedYear?: TaxYear;
}

export default function ExtraordinarySection({ data, onChange, onShowExplanation, selectedYear = '2024' }: Props) {
  const ext = data.extraordinary;
  const entries = data.entries || [];

  const syncEntriesToExtraordinary = (updatedEntries: TaxEntry[]) => {
    const medicalSum = updatedEntries.filter(e => e.category === 'medical' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);

    onChange({
      ...data,
      entries: updatedEntries,
      extraordinary: {
        ...ext,
        medicalExpenses: medicalSum > 0 ? medicalSum : ext.medicalExpenses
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
    syncEntriesToExtraordinary([...entries, entry]);
  };

  const handleUpdateEntry = (id: string, updated: Partial<TaxEntry>) => {
    const updatedEntries = entries.map(e => e.id === id ? { ...e, ...updated, updatedAt: new Date().toISOString() } : e);
    syncEntriesToExtraordinary(updatedEntries);
  };

  const handleDeleteEntry = (id: string) => {
    const updatedEntries = entries.filter(e => e.id !== id);
    syncEntriesToExtraordinary(updatedEntries);
  };

  const medicalEntriesSum = entries.filter(e => e.category === 'medical' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);
  const effectiveMedical = medicalEntriesSum > 0 ? medicalEntriesSum : ext.medicalExpenses;

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <HeartPulse className="w-3.5 h-3.5" />
          <span>Außergewöhnliche Belastungen</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Außergewöhnliche Belastungen ({selectedYear})</h2>
        <p className="text-xs text-slate-500 mt-1">
          Krankheitskosten, Medikamente, Brillen, Zahnarztrechnungen und Zuzahlungen, die Ihre zumutbare Belastung übersteigen.
        </p>
      </div>

      {/* Summary Banner */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Gesamte erfasste Krankheitskosten</span>
          <p className="text-xs text-slate-400 mt-0.5">Summe aller selbst getragenen Aufwendungen</p>
        </div>
        <span className="text-2xl font-black text-blue-700">
          +{effectiveMedical.toLocaleString('de-DE')} €
        </span>
      </div>

      {/* Direct Contextual Document Upload for Außergewöhnliche Belastungen */}
      <ContextualDocumentUpload
        sectionContext="extraordinary"
        sectionTitle="Außergewöhnliche Belastungen & Krankheitskosten"
        selectedYear={selectedYear}
        data={data}
        onChange={onChange}
        allowedFields={[
          { key: 'extraordinary.medicalExpenses', label: 'Krankheitskosten (Arzt, Zahnarzt, Medikamente, Brille)', defaultCategory: 'medical' }
        ]}
      />

      {/* Mehrfacherfassung Krankheitskosten */}
      <EntriesListManager
        title="Krankheitskosten & Heilbehandlungen"
        category="medical"
        categoryLabel="Krankheitskosten"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Summe Krankheitskosten"
        infoText="Zahnarztrechnungen, Sehhilfen (Brille/Kontaktlinsen), rezeptpflichtige Medikamente, Heilpraktiker, Fahrtkosten zum Arzt."
      />
    </div>
  );
}
