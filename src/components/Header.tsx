import React, { useState } from 'react';
import { TaxYear, AllTaxData } from '../types/tax';
import { Shield, Calendar, Download, Upload, RefreshCw, Plus, ChevronDown } from 'lucide-react';

interface Props {
  selectedYear: TaxYear;
  onSelectYear: (year: TaxYear) => void;
  taxData: AllTaxData;
  onExportData: () => void;
  onImportData: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetData: () => void;
  onAddYear: (year: TaxYear) => void;
}

export default function Header({
  selectedYear,
  onSelectYear,
  taxData,
  onExportData,
  onImportData,
  onResetData,
  onAddYear
}: Props) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newYearInput, setNewYearInput] = useState('');

  const years = Object.keys(taxData) as TaxYear[];

  const handleCreateYear = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newYearInput.trim() as TaxYear;
    if (!trimmed) return;
    if (taxData[trimmed]) {
      alert('Dieses Steuerjahr existiert bereits.');
      return;
    }
    onAddYear(trimmed);
    onSelectYear(trimmed);
    setNewYearInput('');
    setShowAddModal(false);
  };

  return (
    <header className="bg-slate-900 text-white select-none border-b border-slate-800">
      {/* Windows Style Title Bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 text-xs text-slate-400">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-red-500/80 inline-block"></div>
          <div className="w-3 h-3 rounded-full bg-amber-500/80 inline-block"></div>
          <div className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block"></div>
          <span className="font-medium text-slate-300 ml-2">SteuerPilot DE – Einkommensteuer-Manager (Lokal & Sicher)</span>
        </div>
        <div className="flex items-center space-x-3">
          <span className="inline-flex items-center text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/50">
            <Shield className="w-3 h-3 mr-1 text-emerald-400" /> Lokale Verschlüsselung aktiv
          </span>
        </div>
      </div>

      {/* Main Header Toolbar */}
      <div className="px-6 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-900/30">
            <span className="text-xl font-black text-white">SP</span>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              SteuerPilot DE
              <span className="text-xs font-normal px-2 py-0.5 rounded-md bg-blue-900/60 text-blue-300 border border-blue-700/50">
                Deutschland (EStG)
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Steuererklärung <span>{selectedYear || 'Kein Jahr ausgewählt'}</span> für Arbeitnehmer & Privatpersonen
            </p>
          </div>
        </div>

        {/* Center: Tax Year Selector & Add Year */}
        <div className="flex items-center space-x-2 bg-slate-800 p-1.5 rounded-xl border border-slate-700/60 shadow-inner">
          <Calendar className="w-4 h-4 text-blue-400 ml-2" />
          <span className="text-xs font-semibold text-slate-300">Steuerjahr:</span>
          
          <div className="flex items-center space-x-1 overflow-x-auto">
            {years.length === 0 ? (
              <span className="text-xs text-amber-400 px-2 py-1">Kein Jahr angelegt</span>
            ) : (
              years.map((year) => (
                <button
                  key={year}
                  onClick={() => onSelectYear(year)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    selectedYear === year
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  {year}
                </button>
              ))
            )}
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-1 px-2.5 py-1.5 bg-blue-700/60 hover:bg-blue-600 text-white rounded-lg text-xs font-bold transition ml-1"
            title="Neues Steuerjahr hinzufügen"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Neu</span>
          </button>
        </div>

        {/* Right Actions: Backup & Sync */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onExportData}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl border border-slate-700 transition shadow-sm"
            title="Alle Steuerdaten als Backup exportieren (JSON)"
          >
            <Download className="w-4 h-4 text-blue-400" />
            <span>Backup exportieren</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl border border-slate-700 transition shadow-sm"
            title="Steuerdaten aus Backup wiederherstellen"
          >
            <Upload className="w-4 h-4 text-emerald-400" />
            <span>Wiederherstellen</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={onImportData}
            accept=".json"
            className="hidden"
          />

          <button
            onClick={() => {
              if (window.confirm('Möchten Sie die Angaben für das ausgewählte Steuerjahr zurücksetzen?')) {
                onResetData();
              }
            }}
            className="p-2 bg-slate-800 hover:bg-rose-900/50 text-slate-300 hover:text-rose-200 rounded-xl border border-slate-700 transition"
            title="Daten zurücksetzen"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Add Year Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 text-slate-800 space-y-4">
            <h3 className="text-lg font-bold">Neues Steuerjahr anlegen</h3>
            <p className="text-xs text-slate-500">Geben Sie das gewünschte Kalenderjahr für die neue Steuererklärung ein (z. B. 2024, 2025, 2027):</p>
            <form onSubmit={handleCreateYear} className="space-y-4">
              <input
                type="text"
                value={newYearInput}
                onChange={(e) => setNewYearInput(e.target.value)}
                placeholder="z. B. 2025"
                maxLength={4}
                autoFocus
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow transition"
                >
                  Jahr anlegen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
