import React from 'react';
import { YearTaxData, FieldExplanation, TaxYear, TaxEntry } from '../../types/tax';
import InfoButton from '../InfoButton';
import EntriesListManager from '../common/EntriesListManager';
import ContextualDocumentUpload from '../common/ContextualDocumentUpload';
import { ShieldCheck, Euro, HeartPulse } from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
  selectedYear?: TaxYear;
}

export default function InsuranceSection({ data, onChange, onShowExplanation, selectedYear = '2024' }: Props) {
  const ins = data.insurance;
  const entries = data.entries || [];

  const syncEntriesToInsurance = (updatedEntries: TaxEntry[]) => {
    const healthSum = updatedEntries.filter(e => e.category === 'insuranceHealth' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);
    const careSum = updatedEntries.filter(e => e.category === 'insuranceCare' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);
    const pensionSum = updatedEntries.filter(e => e.category === 'insurancePension' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);
    const liabilitySum = updatedEntries.filter(e => e.category === 'insuranceLiability' && e.isTaxDeductible !== false).reduce((s, e) => s + e.amount, 0);

    onChange({
      ...data,
      entries: updatedEntries,
      insurance: {
        ...ins,
        healthInsuranceSelf: healthSum > 0 ? healthSum : ins.healthInsuranceSelf,
        careInsuranceSelf: careSum > 0 ? careSum : ins.careInsuranceSelf,
        pensionInsurance: pensionSum > 0 ? pensionSum : ins.pensionInsurance,
        liabilityInsurance: liabilitySum > 0 ? liabilitySum : ins.liabilityInsurance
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
    syncEntriesToInsurance([...entries, entry]);
  };

  const handleUpdateEntry = (id: string, updated: Partial<TaxEntry>) => {
    const updatedEntries = entries.map(e => e.id === id ? { ...e, ...updated, updatedAt: new Date().toISOString() } : e);
    syncEntriesToInsurance(updatedEntries);
  };

  const handleDeleteEntry = (id: string) => {
    const updatedEntries = entries.filter(e => e.id !== id);
    syncEntriesToInsurance(updatedEntries);
  };

  const totalVorsorge = ins.healthInsuranceSelf + ins.careInsuranceSelf + ins.pensionInsurance + ins.liabilityInsurance;

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Vorsorgeaufwendungen</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Versicherungen & Vorsorge ({selectedYear})</h2>
        <p className="text-xs text-slate-500 mt-1">
          Erfassen Sie alle einzelnen Versicherungsnachweise getrennt. Die Summen werden automatisch errechnet und steuerlich geltend gemacht.
        </p>
      </div>

      {/* Summary Banner */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Gesamte Vorsorgeaufwendungen</span>
          <p className="text-xs text-slate-400 mt-0.5">Kranken-, Pflege-, Renten- und Haftpflichtversicherungen</p>
        </div>
        <span className="text-2xl font-black text-blue-700">
          +{totalVorsorge.toLocaleString('de-DE')} €
        </span>
      </div>

      {/* Direct Contextual Document Upload for Versicherungen */}
      <ContextualDocumentUpload
        sectionContext="insurance"
        sectionTitle="Versicherungen & Vorsorge"
        selectedYear={selectedYear}
        data={data}
        onChange={onChange}
        allowedFields={[
          { key: 'insurance.healthInsuranceSelf', label: 'Krankenversicherung (Basisbeitrag)', defaultCategory: 'insuranceHealth' },
          { key: 'insurance.careInsuranceSelf', label: 'Pflegeversicherung', defaultCategory: 'insuranceCare' },
          { key: 'insurance.pensionInsurance', label: 'Gesetzliche / Rürup Rentenversicherung', defaultCategory: 'insurancePension' },
          { key: 'insurance.liabilityInsurance', label: 'Haftpflicht- & Unfallversicherung', defaultCategory: 'insuranceLiability' }
        ]}
      />

      {/* 1. Krankenversicherung */}
      <EntriesListManager
        title="Gesetzliche / Private Krankenversicherung (Basisabsicherung)"
        category="insuranceHealth"
        categoryLabel="Krankenversicherung"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Summe Krankenversicherung"
        infoText="Beiträge laut Jahresbescheinigung Ihrer Krankenkasse."
      />

      {/* 2. Pflegeversicherung */}
      <EntriesListManager
        title="Gesetzliche / Private Pflegeversicherung"
        category="insuranceCare"
        categoryLabel="Pflegeversicherung"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Summe Pflegeversicherung"
      />

      {/* 3. Rentenversicherung / Rürup */}
      <EntriesListManager
        title="Gesetzliche Rentenversicherung / Rürup-Rente"
        category="insurancePension"
        categoryLabel="Rentenversicherung"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Summe Rentenversicherung"
      />

      {/* 4. Haftpflicht & Berufsunfähigkeit */}
      <EntriesListManager
        title="Haftpflicht- & Berufsunfähigkeitsversicherung (BU)"
        category="insuranceLiability"
        categoryLabel="Haftpflicht / BU"
        entries={entries}
        documents={data.documents}
        taxYear={selectedYear}
        onAddEntry={handleAddEntry}
        onUpdateEntry={handleUpdateEntry}
        onDeleteEntry={handleDeleteEntry}
        sumLabel="Summe Haftpflicht & BU"
        infoText="Privathaftpflicht, Kfz-Haftpflicht (ohne Kasko) und private Berufsunfähigkeit."
      />
    </div>
  );
}
