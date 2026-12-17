import React from 'react';
import { 
  LayoutDashboard, 
  User, 
  Wallet, 
  Briefcase, 
  ShieldCheck, 
  Home, 
  HeartPulse, 
  FolderOpen, 
  Calculator, 
  Settings,
  ChevronRight
} from 'lucide-react';

export type NavTab = 
  | 'dashboard' 
  | 'personal' 
  | 'income' 
  | 'expenses' 
  | 'insurance' 
  | 'household' 
  | 'extraordinary' 
  | 'documents' 
  | 'overview' 
  | 'numbers-overview'
  | 'settings';

interface Props {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  documentCount: number;
}

export default function Navbar({ activeTab, onSelectTab, documentCount }: Props) {
  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'personal', label: 'Persönliche Angaben', icon: <User className="w-5 h-5" /> },
    { id: 'income', label: 'Einkommen', icon: <Wallet className="w-5 h-5" /> },
    { id: 'expenses', label: 'Beruf & Werbungskosten', icon: <Briefcase className="w-5 h-5" /> },
    { id: 'insurance', label: 'Versicherungen & Vorsorge', icon: <ShieldCheck className="w-5 h-5" /> },
    { id: 'household', label: 'Haushalt & Dienstleistungen', icon: <Home className="w-5 h-5" /> },
    { id: 'extraordinary', label: 'Außergewöhnliche Belastungen', icon: <HeartPulse className="w-5 h-5" /> },
    { id: 'documents', label: 'Dokumentenverwaltung', icon: <FolderOpen className="w-5 h-5" />, badge: documentCount },
    { id: 'overview', label: 'Steuerübersicht', icon: <Calculator className="w-5 h-5" /> },
    { id: 'numbers-overview', label: 'Zahlenübersicht', icon: <Calculator className="w-5 h-5" /> },
    { id: 'settings', label: 'Einstellungen', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <nav className="w-72 bg-slate-900/95 text-slate-300 flex flex-col border-r border-slate-800 shrink-0">
      <div className="p-4 border-b border-slate-800/80">
        <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400 px-3">
          Navigation & Bereiche
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition group ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-3">
                <span className={`${isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'} transition`}>
                  {item.icon}
                </span>
                <span className="text-left leading-snug">{item.label}</span>
              </div>

              <div className="flex items-center space-x-1.5">
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                    isActive ? 'bg-blue-700 text-white' : 'bg-slate-800 text-blue-400 border border-slate-700'
                  }`}>
                    {item.badge}
                  </span>
                )}
                <ChevronRight className={`w-4 h-4 opacity-0 group-hover:opacity-100 transition-transform ${
                  isActive ? 'opacity-150 text-white' : 'text-slate-500'
                }`} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer hint */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-xs text-slate-400">
        <div className="font-semibold text-slate-300">Lokale Datenspeicherung</div>
        <p className="mt-0.5 text-[11px]">Ihre Daten verbleiben sicher auf Ihrem Computer.</p>
      </div>
    </nav>
  );
}
