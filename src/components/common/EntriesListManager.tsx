import React, { useState } from 'react';
import { TaxEntry, TaxEntryCategory, TaxDocument, TaxYear } from '../../types/tax';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  FileText, 
  Check, 
  X, 
  Calendar, 
  Euro, 
  Tag, 
  CheckCircle2, 
  Clock, 
  AlertCircle 
} from 'lucide-react';

interface Props {
  title: string;
  category: TaxEntryCategory;
  categoryLabel: string;
  entries: TaxEntry[];
  documents: TaxDocument[];
  taxYear: TaxYear;
  onAddEntry: (entry: Omit<TaxEntry, 'id' | 'createdAt'>) => void;
  onUpdateEntry: (id: string, updated: Partial<TaxEntry>) => void;
  onDeleteEntry: (id: string) => void;
  sumLabel?: string;
  infoText?: string;
}

export default function EntriesListManager({
  title,
  category,
  categoryLabel,
  entries,
  documents,
  taxYear,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  sumLabel = 'Kategoriesumme',
  infoText
}: Props) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formAmount, setFormAmount] = useState<number | ''>('');
  const [formDate, setFormDate] = useState('');
  const [formPeriod, setFormPeriod] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDocumentId, setFormDocumentId] = useState('');
  const [formStatus, setFormStatus] = useState<'neu' | 'geprüft' | 'übernommen'>('geprüft');

  // Filter entries belonging to this category
  const categoryEntries = entries.filter(e => e.category === category);
  const totalAmount = categoryEntries.reduce((sum, e) => sum + (e.isTaxDeductible !== false ? e.amount : 0), 0);

  const openAddForm = () => {
    setEditingId(null);
    setFormTitle('');
    setFormAmount('');
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormPeriod('');
    setFormDescription('');
    setFormDocumentId('');
    setFormStatus('geprüft');
    setShowForm(true);
  };

  const openEditForm = (entry: TaxEntry) => {
    setEditingId(entry.id);
    setFormTitle(entry.title);
    setFormAmount(entry.amount);
    setFormDate(entry.date || '');
    setFormPeriod(entry.period || '');
    setFormDescription(entry.description || '');
    setFormDocumentId(entry.documentId || '');
    setFormStatus(entry.status);
    setShowForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || formAmount === '' || formAmount < 0) {
      alert('Bitte geben Sie eine gültige Bezeichnung und einen positiven Betrag an.');
      return;
    }

    const selectedDoc = documents.find(d => d.id === formDocumentId);

    if (editingId) {
      onUpdateEntry(editingId, {
        title: formTitle.trim(),
        amount: Number(formAmount),
        date: formDate || undefined,
        period: formPeriod || undefined,
        description: formDescription.trim() || undefined,
        documentId: formDocumentId || undefined,
        documentName: selectedDoc?.fileName || undefined,
        status: formStatus,
        updatedAt: new Date().toISOString()
      });
    } else {
      onAddEntry({
        title: formTitle.trim(),
        amount: Number(formAmount),
        date: formDate || undefined,
        period: formPeriod || undefined,
        category,
        description: formDescription.trim() || undefined,
        documentId: formDocumentId || undefined,
        documentName: selectedDoc?.fileName || undefined,
        taxYear,
        sourceType: formDocumentId ? 'dokument' : 'manuell',
        status: formStatus,
        isTaxDeductible: true
      });
    }

    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4">
      {/* Header with Title and Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <span>{title}</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {categoryEntries.length} {categoryEntries.length === 1 ? 'Eintrag' : 'Einträge'}
            </span>
          </h3>
          {infoText && <p className="text-xs text-slate-500 mt-0.5">{infoText}</p>}
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100">
            {sumLabel}: +{totalAmount.toLocaleString('de-DE')} €
          </span>
          <button
            type="button"
            onClick={openAddForm}
            className="flex items-center space-x-1 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Eintrag hinzufügen</span>
          </button>
        </div>
      </div>

      {/* Entry Form Modal / Slide */}
      {showForm && (
        <form onSubmit={handleSave} className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              {editingId ? 'Eintrag bearbeiten' : 'Neuen Eintrag erfassen'}
            </h4>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Bezeichnung *
              </label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="z. B. Fachbuch, Laptop, Badsanierung"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Betrag (€) *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Euro className="w-3.5 h-3.5" />
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  placeholder="0.00"
                  className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Datum (Belegdatum)
              </label>
              <input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Zugehöriges Dokument verknüpfen
              </label>
              <select
                value={formDocumentId}
                onChange={(e) => setFormDocumentId(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Kein Dokument verknüpft (Manuelle Eingabe)</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    📄 {doc.title} ({doc.fileName})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Beschreibung oder Notiz
              </label>
              <input
                type="text"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Optionale Notiz für die Steuererklärung"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
            >
              {editingId ? 'Änderungen speichern' : 'Eintrag anlegen'}
            </button>
          </div>
        </form>
      )}

      {/* List of Entries */}
      {categoryEntries.length === 0 ? (
        <div className="text-center py-6 text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
          <p className="text-xs text-slate-500">Noch keine Einzeleinträge für {categoryLabel} erfasst.</p>
          <button
            type="button"
            onClick={openAddForm}
            className="text-xs text-blue-600 hover:text-blue-700 font-bold mt-1 inline-block"
          >
            + Ersten Eintrag hinzufügen
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {categoryEntries.map((entry) => (
            <div
              key={entry.id}
              className="p-3.5 rounded-2xl border border-slate-100 hover:border-blue-200 transition bg-slate-50/60 flex items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  <span className="font-bold text-slate-800 text-xs sm:text-sm">{entry.title}</span>
                  {entry.documentName ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      <span>{entry.documentName}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-600">
                      ✍️ Manuell
                    </span>
                  )}
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    entry.status === 'übernommen' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {entry.status}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500">
                  {entry.date ? `Datum: ${entry.date} • ` : ''}
                  {entry.description ? `${entry.description} • ` : ''}
                  Steuerjahr: {entry.taxYear}
                </p>
              </div>

              <div className="flex items-center space-x-3 shrink-0">
                <span className="text-sm font-black text-slate-900">
                  +{entry.amount.toLocaleString('de-DE')} €
                </span>

                <div className="flex items-center space-x-1">
                  <button
                    type="button"
                    onClick={() => openEditForm(entry)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                    title="Bearbeiten"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Eintrag "${entry.title}" wirklich löschen?`)) {
                        onDeleteEntry(entry.id);
                      }
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Löschen"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
