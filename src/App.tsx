import React, { useState, useEffect } from 'react';
import { TaxYear, AllTaxData, FieldExplanation } from './types/tax';
import { createEmptyYearData } from './data/defaultData';
import Header from './components/Header';
import Navbar, { NavTab } from './components/Navbar';
import Dashboard from './components/Dashboard';
import PersonalInfoSection from './components/sections/PersonalInfo';
import IncomeSection from './components/sections/Income';
import ExpensesSection from './components/sections/Expenses';
import InsuranceSection from './components/sections/Insurance';
import HouseholdSection from './components/sections/Household';
import ExtraordinarySection from './components/sections/Extraordinary';
import DocumentsSection from './components/sections/Documents';
import TaxOverviewSection from './components/sections/TaxOverview';
import NumbersOverviewSection from './components/sections/NumbersOverview';
import SettingsSection from './components/sections/Settings';
import ExplanationModal from './components/ExplanationModal';
import { Plus, Calendar } from 'lucide-react';

const STORAGE_KEY = 'steuerpilot_de_clean_data_v1';

export default function App() {
  const [taxData, setTaxData] = useState<AllTaxData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Check if it has sample data "Max Mustermann" and clear if so, to ensure 100% clean start
        let hasSample = false;
        Object.values(parsed).forEach((yd: any) => {
          if (yd?.personalInfo?.firstName === 'Max' && yd?.personalInfo?.lastName === 'Mustermann') {
            hasSample = true;
          }
        });
        if (!hasSample && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load local tax data', e);
    }
    // Default: empty object, user creates their own tax years
    return {};
  });

  const [selectedYear, setSelectedYear] = useState<TaxYear>(() => {
    const keys = Object.keys(taxData) as TaxYear[];
    return keys.length > 0 ? keys[0] : ('' as TaxYear);
  });

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [currentExplanation, setCurrentExplanation] = useState<FieldExplanation | null>(null);
  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(() => {
    return Object.keys(taxData).length === 0;
  });
  const [newYearInput, setNewYearInput] = useState<string>('2025');

  // Save to localStorage whenever taxData changes (excluding heavy base64 images to prevent QuotaExceededError)
  useEffect(() => {
    try {
      const lightData = JSON.parse(JSON.stringify(taxData));
      Object.keys(lightData).forEach(year => {
        if (lightData[year]?.documents) {
          lightData[year].documents = lightData[year].documents.map((doc: any) => {
            const { imageBase64, ...rest } = doc;
            return rest;
          });
        }
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lightData));
    } catch (e) {
      console.error('Failed to save local tax data', e);
    }
  }, [taxData]);

  const handleAddYear = (year: TaxYear) => {
    setTaxData(prev => ({
      ...prev,
      [year]: createEmptyYearData()
    }));
    setSelectedYear(year);
  };

  const handleUpdateYearData = (updatedYearData: any) => {
    if (!selectedYear) return;
    setTaxData(prev => ({
      ...prev,
      [selectedYear]: updatedYearData
    }));
  };

  const handleExportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(taxData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `SteuerPilot_DE_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (parsed && typeof parsed === 'object') {
            setTaxData(parsed);
            const keys = Object.keys(parsed) as TaxYear[];
            if (keys.length > 0) setSelectedYear(keys[0]);
            alert('Steuerdaten erfolgreich aus Backup wiederhergestellt.');
          } else {
            alert('Ungültiges Backup-Format.');
          }
        } catch (error) {
          alert('Fehler beim Lesen der JSON-Datei.');
        }
      };
    }
  };

  const handleResetData = () => {
    if (!selectedYear) return;
    setTaxData(prev => ({
      ...prev,
      [selectedYear]: createEmptyYearData()
    }));
  };

  const years = Object.keys(taxData) as TaxYear[];
  const yearData = selectedYear ? taxData[selectedYear] : null;
  const documentCount = yearData ? yearData.documents.length : 0;

  // If no tax year is selected or created yet, show welcome / year creation screen
  if (years.length === 0 || !selectedYear || !yearData) {
    return (
      <div className="flex flex-col h-screen w-screen bg-slate-950 text-white items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-blue-900/50">
            <Calendar className="w-8 h-8 text-white" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black">Willkommen bei SteuerPilot DE</h1>
            <p className="text-xs text-slate-400">
              Ihre persönliche, lokale Steuersoftware. Es sind noch keine Steuerjahre angelegt. Legen Sie jetzt Ihr erstes Steuerjahr an, um zu beginnen.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={newYearInput}
                onChange={(e) => setNewYearInput(e.target.value)}
                placeholder="z.B. 2025"
                maxLength={4}
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
              />
              <button
                onClick={() => {
                  if (newYearInput.trim()) {
                    handleAddYear(newYearInput.trim() as TaxYear);
                  }
                }}
                className="px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow transition flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Starten</span>
              </button>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-center">
              <label className="text-xs text-slate-400 hover:text-white cursor-pointer underline">
                <span>Backup wiederherstellen</span>
                <input
                  type="file"
                  onChange={handleImportData}
                  accept=".json"
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 font-sans">
      {/* Windows Style App Header */}
      <Header
        selectedYear={selectedYear}
        onSelectYear={setSelectedYear}
        taxData={taxData}
        onExportData={handleExportData}
        onImportData={handleImportData}
        onResetData={handleResetData}
        onAddYear={handleAddYear}
      />

      {/* Main Layout Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Navigation */}
        <Navbar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          documentCount={documentCount}
        />

        {/* Content Area */}
        <main className="flex-1 bg-slate-50 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <Dashboard
              selectedYear={selectedYear}
              yearData={yearData}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'personal' && (
            <PersonalInfoSection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
            />
          )}

          {activeTab === 'income' && (
            <IncomeSection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
              selectedYear={selectedYear}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesSection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
              selectedYear={selectedYear}
            />
          )}

          {activeTab === 'insurance' && (
            <InsuranceSection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
              selectedYear={selectedYear}
            />
          )}

          {activeTab === 'household' && (
            <HouseholdSection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
              selectedYear={selectedYear}
            />
          )}

          {activeTab === 'extraordinary' && (
            <ExtraordinarySection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
              selectedYear={selectedYear}
            />
          )}

          {activeTab === 'documents' && (
            <DocumentsSection
              selectedYear={selectedYear}
              data={yearData}
              onChange={handleUpdateYearData}
            />
          )}

          {activeTab === 'overview' && (
            <TaxOverviewSection
              selectedYear={selectedYear}
              yearData={yearData}
            />
          )}

          {activeTab === 'numbers-overview' && (
            <NumbersOverviewSection
              selectedYear={selectedYear}
              yearData={yearData}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsSection
              selectedYear={selectedYear}
              taxData={taxData}
              onExportData={handleExportData}
              onImportData={handleImportData}
              onResetData={handleResetData}
            />
          )}
        </main>
      </div>

      {/* Explanation Modal */}
      <ExplanationModal
        explanation={currentExplanation}
        isOpen={!!currentExplanation}
        onClose={() => setCurrentExplanation(null)}
      />
    </div>
  );
}
