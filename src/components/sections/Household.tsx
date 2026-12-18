import React from 'react';
import { YearTaxData, FieldExplanation, TaxYear, TaxEntry } from '../../types/tax';
import InfoButton from '../InfoButton';
import EntriesListManager from '../common/EntriesListManager';
import ContextualDocumentUpload from '../common/ContextualDocumentUpload';
import { Home, Euro, Sparkles } from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
  selectedYear?: TaxYear;
}

export default function HouseholdSection({ data, onChange, onShowExplanation, selectedYear = '2024' }: Props) {
  const h = data.household;
  const entries = data.entries || [];

  const syncEntriesToHousehold = (updatedEntries: TaxEntry[]) => {
    const handymanSum = updatedEntries.filter(e => e.category === 'handyman' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);
    const servicesSum = updatedEntries.filter(e => e.category === 'householdServices' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);

    onChange({
      ...data,
      entries: updatedEntries,
      household: {
        ...h,
        handymanCosts: handymanSum > 0 ? handymanSum : h.handymanCosts,
        householdServicesCosts: servicesSum > 0 ? servicesSum : h.householdServicesCosts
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
    syncEntriesToHousehold([...entries, entry]);
  };

  const handleUpdateEntry = (id: string, updated: Partial<TaxEntry>) => {
    const updatedEntries = entries.map(e => e.id === id ? { ...e, ...updated, updatedAt: new Date().toISOString() } : e);
    syncEntriesToHousehold(updatedEntries);
  };

  const handleDeleteEntry = (id: string) => {
    const updatedEntries = entries.filter(e => e.id !== id);
    syncEntriesToHousehold(updatedEntries);
  };

  const handymanEntriesSum = entries.filter(e => e.category === 'handyman' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);
  const effectiveHandyman = handymanEntriesSum > 0 ? handymanEntriesSum : h.handymanCosts;

  const servicesEntriesSum = entries.filter(e => e.category === 'householdServices' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);
  const effectiveServices = servicesEntriesSum > 0 ? servicesEntriesSum : h.householdServicesCosts;

  // § 35a EStG: 20% of labor costs, max 1.200 € for handyman and max 4.000 € for household services
  const handymanTaxBonus = Math.min(1200, Math.round(effectiveHandyman * 0.2));
  const servicesTaxBonus = Math.min(4000, Math.round(effectiveServices * 0.2));

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Home className="w-3.5 h-3.5" />
          <span>Handwerker & haushaltsnahe Dienste</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Haushalt und Dienstleistungen (§ 35a EStG) ({selectedYear})</h2>
        <p className="text-xs text-slate-500 mt-1">
          Erfassen Sie alle einzelnen Handwerkerrechnungen und Dienstleistungen separat. 20% der reinen Arbeitskosten werden direkt von Ihrer Steuerschuld abgezogen!
        </p>
      </div>

      {/* Bonus Summary Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-100 flex items-center justify-between">
          <div>
            <span className="text-xs uppercase tracking-wider text-emerald-800 font-semibold flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-emerald-600" /> Handwerker-Bonus (20%)
            </span>
            <p className="text-xs text-emerald-600 mt-0.5">Lohnkosten: {effectiveHandyman.toLocaleString('de-DE')} €</p>
          </div>
          <div className="text-2xl font-black text-emerald-700">
            +{handymanTaxBonus} €
          </div>
        </div>

        <div className="bg-indigo-50 rounded-2xl p-5 border border-indigo-100 flex items-center justify-between">
          <div>
            <span className="text-xs uppercase tracking-wider text-indigo-800 font-semibold flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-indigo-600" /> Dienstleistungen-Bonus (20%)
            </span>
            <p className="text-xs text-indigo-600 mt-0.5">Gesamtkosten: {effectiveServices.toLocaleString('de-DE')} €</p>
          </div>
          <div className="text-2xl font-black text-indigo-700">
            +{servicesTaxBonus} €
          </div>
        </div>
      </div>

      {/* Direct Contextual Document Upload for Handwerker & Haushalt */}
      <ContextualDocumentUpload
        sectionContext="household"
        sectionTitle="Handwerker & haushaltsnahe Dienste"
        selectedYear={selectedYear}
        data={data}
        onChange={onChange}
        allowedFields={[
          { key: 'household.handymanCosts', label: 'Handwerker Lohnkosten (§ 35a Abs. 3)', defaultCategory: 'handyman' },
          { key: 'household.householdServicesCosts', label: 'Haushaltsnahe Dienstleistungen (§ 35a Abs. 2)', defaultCategory: 'householdServices' }
        ]}
      />

      {/* 1. Handwerkerrechnungen (Mehrfacherfassung) */}
      <EntriesListManager
        title="Handwerkerleistungen (§ 35a Abs. 3 EStG)"
        category="handyman"
        categoryLabel="Handwerkerleistung"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Gesamte Lohnkosten Handwerker"
        infoText="Erfassen Sie Maler-, Sanitär-, Dachdecker- oder Reparaturrechnungen (nur Arbeits- und Fahrtkosten ohne Material)."
      />

      {/* 2. Haushaltsnahe Dienstleistungen (Mehrfacherfassung) */}
      <EntriesListManager
        title="Haushaltsnahe Dienstleistungen (§ 35a Abs. 2 EStG)"
        category="householdServices"
        categoryLabel="Haushaltsnahe Dienstleistung"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Gesamtsumme Dienstleistungen"
        infoText="Reinigungskraft, Gartenpflege, Fensterputzer oder Winterdienst im eigenen Haushalt."
      />
    </div>
  );
}
