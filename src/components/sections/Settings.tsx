import React, { useState, useEffect } from 'react';
import { TaxYear, AllTaxData } from '../../types/tax';
import { Settings, Download, Upload, RefreshCw, Shield, Database, Folder, HardDrive } from 'lucide-react';

interface Props {
  selectedYear: TaxYear;
  taxData: AllTaxData;
  onExportData: () => void;
  onImportData: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetData: () => void;
}

export default function SettingsSection({
  selectedYear,
  taxData,
  onExportData,
  onImportData,
  onResetData
}: Props) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [storageInfo, setStorageInfo] = useState<{
    appDataPath?: string;
    databasePath?: string;
    documentsPath?: string;
    backupsPath?: string;
    status?: string;
  }>({});

  useEffect(() => {
    fetch('/api/storage/info')
      .then(res => res.json())
      .then(data => setStorageInfo(data))
      .catch(err => console.error('Failed to fetch storage info', err));
  }, []);

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Settings className="w-3.5 h-3.5" />
          <span>System & Lokaler Speicher</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Einstellungen & Speicherort</h2>
        <p className="text-xs text-slate-500 mt-1">
          Steuerdaten und Belege werden standardmäßig sicher lokal auf Ihrem Computer im Windows-Benutzerprofil gespeichert.
        </p>
      </div>

      {/* Local AppData Windows Storage Info */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-blue-600" />
          <span>Lokaler Windows-Speicherort (%LOCALAPPDATA%\SteuerPilot\)</span>
        </h3>

        <div className="space-y-4 text-xs text-slate-600">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-700">Hauptverzeichnis (AppData):</span>
              <code className="bg-slate-200/70 px-2 py-1 rounded text-slate-800 font-mono text-[11px]">
                {storageInfo.appDataPath || 'local_appdata\\SteuerPilot'}
              </code>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-700">Datenbank (SQLite / JSON):</span>
              <code className="bg-slate-200/70 px-2 py-1 rounded text-slate-800 font-mono text-[11px]">
                {storageInfo.databasePath || 'Database\\steuerpilot_data.json'}
              </code>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-700">Dokumentenordner:</span>
              <code className="bg-slate-200/70 px-2 py-1 rounded text-slate-800 font-mono text-[11px]">
                {storageInfo.documentsPath || 'Documents\\'}
              </code>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-700">Sicherungen (Backups):</span>
              <code className="bg-slate-200/70 px-2 py-1 rounded text-slate-800 font-mono text-[11px]">
                {storageInfo.backupsPath || 'Backups\\'}
              </code>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Diese Ordnerstruktur ist für die native Windows-Desktop-Version (Electron / Tauri / C# WPF) vorbereitet. Keine Cloud-Übertragung ohne Ihr Einverständnis.
          </p>
        </div>
      </div>

      {/* Datensicherheit Info */}
      <div className="bg-emerald-50 rounded-3xl p-6 border border-emerald-100 flex items-start space-x-4">
        <div className="p-3 bg-emerald-100 text-emerald-800 rounded-2xl shrink-0">
          <Shield className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="font-bold text-emerald-900 text-base">Vollständiger Datenschutz</h3>
          <p className="text-xs text-emerald-700 leading-relaxed">
            Ihre Steuerdaten verbleiben auf Ihrem Rechner. Externe KI-Analysen (Gemini OCR) werden nur dann durchgeführt, wenn Sie dem vorher ausdrücklich zustimmen.
          </p>
        </div>
      </div>

      {/* Backup & Wiederherstellung */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
          <Database className="w-5 h-5 text-blue-600" />
          <span>Datensicherung & Export</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl border border-slate-200/60 bg-slate-50/50 flex flex-col justify-between space-y-4">
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Backup als JSON exportieren</h4>
              <p className="text-xs text-slate-500 mt-1">Sichern Sie alle Steuerjahre und Belege in einer verschlüsselten Sicherungsdatei.</p>
            </div>
            <button
              onClick={onExportData}
              className="flex items-center justify-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition w-full"
            >
              <Download className="w-4 h-4" />
              <span>Backup herunterladen</span>
            </button>
          </div>

          <div className="p-5 rounded-2xl border border-slate-200/60 bg-slate-50/50 flex flex-col justify-between space-y-4">
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Backup wiederherstellen</h4>
              <p className="text-xs text-slate-500 mt-1">Importieren Sie eine zuvor gesicherte SteuerPilot-Sicherungsdatei.</p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-sm transition w-full"
            >
              <Upload className="w-4 h-4" />
              <span>Backup auswählen</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={onImportData}
              accept=".json"
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* Zurücksetzen */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-rose-800 border-b border-slate-100 pb-3 flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-rose-600" />
          <span>Daten zurücksetzen</span>
        </h3>

        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-slate-800 text-sm">Steuerdaten für das laufende Jahr zurücksetzen</h4>
            <p className="text-xs text-slate-500 mt-0.5">Setzt alle Eingaben des aktuellen Steuerjahrs ({selectedYear}) auf die Standardwerte zurück.</p>
          </div>
          <button
            onClick={() => {
              if (window.confirm('Möchten Sie wirklich alle Daten für das Jahr ' + selectedYear + ' zurücksetzen?')) {
                onResetData();
              }
            }}
            className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition border border-rose-200"
          >
            Jahr zurücksetzen
          </button>
        </div>
      </div>
    </div>
  );
}
