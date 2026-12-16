import React, { useState, useEffect } from 'react';
import { TaxYear, AllTaxData, FieldExplanation } from './types/tax';
import { initialTaxData } from './data/defaultData';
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
import SettingsSection from './components/sections/Settings';
import ExplanationModal from './components/ExplanationModal';

const STORAGE_KEY = 'steuerpilot_de_data_v2';

export default function App() {
  const [selectedYear, setSelectedYear] = useState<TaxYear>('2024');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [taxData, setTaxData] = useState<AllTaxData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load local tax data', e);
    }
    return initialTaxData;
  });

  const [currentExplanation, setCurrentExplanation] = useState<FieldExplanation | null>(null);

  // Save to localStorage whenever taxData changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(taxData));
    } catch (e) {
      console.error('Failed to save local tax data', e);
    }
  }, [taxData]);

  const handleUpdateYearData = (updatedYearData: any) => {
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
          if (parsed && parsed['2024']) {
            setTaxData(parsed);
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
    setTaxData(prev => ({
      ...prev,
      [selectedYear]: initialTaxData[selectedYear]
    }));
  };

  const yearData = taxData[selectedYear];
  const documentCount = yearData.documents.length;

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
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesSection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
            />
          )}

          {activeTab === 'insurance' && (
            <InsuranceSection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
            />
          )}

          {activeTab === 'household' && (
            <HouseholdSection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
            />
          )}

          {activeTab === 'extraordinary' && (
            <ExtraordinarySection
              data={yearData}
              onChange={handleUpdateYearData}
              onShowExplanation={setCurrentExplanation}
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
