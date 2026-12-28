import { useState, useRef, useEffect } from 'react';
import { ActiveTab, UnitWorkspace } from '../types';
import {
  Bot,
  Cpu,
  BarChart3,
  BookOpen,
  Settings,
  Terminal,
  Plus,
  X,
  ChevronDown,
  Layers,
  Check,
  Radar,
} from 'lucide-react';

interface SideNavBarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  units: UnitWorkspace[];
  activeUnit: UnitWorkspace;
  onSelectUnit: (unitId: string) => void;
  onQuickAddUnit: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function SideNavBar({
  activeTab,
  setActiveTab,
  units,
  activeUnit,
  onSelectUnit,
  onQuickAddUnit,
  mobileOpen,
  onCloseMobile,
}: SideNavBarProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!switcherOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(event.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [switcherOpen]);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSwitcherOpen(false);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <nav
        className={`fixed left-0 top-0 h-full flex flex-col pt-24 pb-8 z-40 bg-[#0b0e14]/95 backdrop-blur-2xl w-64 border-r border-[#3b494b]/30 transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <button
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden absolute top-20 right-4 p-1 text-[#b9cacb] hover:text-[#00f0ff]"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Active Unit Switcher Block */}
        <div className="px-4 mb-6 relative" ref={switcherRef}>
          <button
            type="button"
            onClick={() => setSwitcherOpen((prev) => !prev)}
            className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg border border-[#3b494b]/40 bg-[#1d2026]/40 hover:border-[#00dbe9]/60 hover:bg-[#1d2026]/80 transition-all text-left"
            title="Switch active unit"
          >
            <div
              className="w-9 h-9 rounded-full bg-[#32353c] flex items-center justify-center overflow-hidden border shrink-0"
              style={{ borderColor: `${activeUnit.accentColor}99` }}
            >
              <Bot className="w-5 h-5" style={{ color: activeUnit.accentColor }} />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="font-sans font-semibold text-white text-sm leading-tight truncate">
                [{activeUnit.name}]
              </h1>
              <p className="font-mono text-[9px] tracking-wider text-[#b9cacb]/70 uppercase truncate mt-0.5">
                {activeUnit.role}
              </p>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#849495] shrink-0 transition-transform ${
                switcherOpen ? 'rotate-180 text-[#00dbe9]' : ''
              }`}
            />
          </button>

          {switcherOpen && (
            <div className="absolute left-4 right-4 top-full mt-2 bg-[#141820] border border-[#3b494b]/70 rounded-lg shadow-[0_12px_30px_rgba(0,0,0,0.65)] z-50 overflow-hidden">
              <div className="px-3 py-1.5 border-b border-[#3b494b]/30 font-mono text-[9px] text-[#849495] uppercase tracking-wider flex justify-between">
                <span>Switch Unit</span>
                <span>{units.length} total</span>
              </div>

              <div className="max-h-52 overflow-y-auto py-1">
                {units.map((unit) => {
                  const isCurrent = unit.id === activeUnit.id;
                  return (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => {
                        onSelectUnit(unit.id);
                        setSwitcherOpen(false);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                        isCurrent ? 'bg-[#00f0ff]/10' : 'hover:bg-[#32353c]/50'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: unit.accentColor }}
                      />
                      <div className="min-w-0 flex-1">
                        <span className="block font-mono text-[11px] font-bold text-white truncate">
                          {unit.name}
                        </span>
                        <span className="block font-mono text-[9px] text-[#849495] truncate">
                          {unit.gridDensity}×{unit.gridDensity} • {unit.selectedAlgorithm.toUpperCase()}
                        </span>
                      </div>
                      {isCurrent && (
                        <Check className="w-3.5 h-3.5 shrink-0" style={{ color: unit.accentColor }} />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-[#3b494b]/30 p-1.5 grid grid-cols-2 gap-1.5 bg-[#0b0e14]/70">
                <button
                  type="button"
                  onClick={() => {
                    onQuickAddUnit();
                    setSwitcherOpen(false);
                    onCloseMobile();
                  }}
                  className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-sm font-mono text-[9px] font-bold uppercase text-[#002022] bg-[#00dbe9] hover:bg-[#00f0ff] transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('units')}
                  className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-sm font-mono text-[9px] font-bold uppercase text-[#b9cacb] border border-[#3b494b] hover:border-[#00dbe9] hover:text-white transition-colors"
                >
                  <Layers className="w-3 h-3" />
                  Manage
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <ul className="flex-1 flex flex-col gap-2 px-3">
          <li>
            <button
              onClick={() => handleSelectTab('simulator')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-mono text-xs font-bold tracking-wider uppercase transition-all duration-200 text-left ${
                activeTab === 'simulator'
                  ? 'bg-[#00f0ff]/15 text-[#00dbe9] border-r-4 border-[#00dbe9]'
                  : 'text-[#b9cacb]/70 hover:bg-[#32353c]/30 hover:text-white'
              }`}
            >
              <Cpu className="w-4 h-4" />
              Simulator
            </button>
          </li>
          <li>
            <button
              onClick={() => handleSelectTab('fleet')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-mono text-xs font-bold tracking-wider uppercase transition-all duration-200 text-left ${
                activeTab === 'fleet'
                  ? 'bg-[#00f0ff]/15 text-[#00dbe9] border-r-4 border-[#00dbe9]'
                  : 'text-[#b9cacb]/70 hover:bg-[#32353c]/30 hover:text-white'
              }`}
            >
              <Radar className="w-4 h-4" />
              Fleet View
            </button>
          </li>
          <li>
            <button
              onClick={() => handleSelectTab('units')}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg font-mono text-xs font-bold tracking-wider uppercase transition-all duration-200 text-left ${
                activeTab === 'units'
                  ? 'bg-[#00f0ff]/15 text-[#00dbe9] border-r-4 border-[#00dbe9]'
                  : 'text-[#b9cacb]/70 hover:bg-[#32353c]/30 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Layers className="w-4 h-4" />
                Units
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#1d2026] border border-[#3b494b]/60 text-[9px] text-[#00dbe9]">
                {units.length}
              </span>
            </button>
          </li>
          <li>
            <button
              onClick={() => handleSelectTab('comparison')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-mono text-xs font-bold tracking-wider uppercase transition-all duration-200 text-left ${
                activeTab === 'comparison'
                  ? 'bg-[#00f0ff]/15 text-[#00dbe9] border-r-4 border-[#00dbe9]'
                  : 'text-[#b9cacb]/70 hover:bg-[#32353c]/30 hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Comparison
            </button>
          </li>
          <li>
            <button
              onClick={() => handleSelectTab('guides')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-mono text-xs font-bold tracking-wider uppercase transition-all duration-200 text-left ${
                activeTab === 'guides'
                  ? 'bg-[#00f0ff]/15 text-[#00dbe9] border-r-4 border-[#00dbe9]'
                  : 'text-[#b9cacb]/70 hover:bg-[#32353c]/30 hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Guides
            </button>
          </li>
        </ul>

        {/* Footer Settings & Terminal Actions */}
        <div className="px-3 mt-auto flex flex-col gap-2 border-t border-[#3b494b]/20 pt-4">
          <button
            onClick={() => {
              onQuickAddUnit();
              setSwitcherOpen(false);
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 bg-[#00dbe9] text-[#002022] font-mono font-bold text-xs uppercase tracking-wider py-2.5 rounded-lg hover:bg-[#00f0ff] transition-all shadow-[0_0_15px_rgba(0,219,233,0.3)]"
          >
            <Plus className="w-4 h-4" />
            New Unit
          </button>

          <div className="flex flex-col gap-1 mt-4">
            <button
              onClick={() => handleSelectTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg font-mono text-xs tracking-wider uppercase transition-all duration-200 text-left ${
                activeTab === 'settings'
                  ? 'bg-[#00f0ff]/15 text-[#00dbe9] border-r-4 border-[#00dbe9]'
                  : 'text-[#b9cacb]/70 hover:bg-[#32353c]/30 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>

            <div className="flex items-center gap-3 px-4 py-2 text-[#b9cacb]/40 font-mono text-[10px] tracking-wider uppercase select-none cursor-not-allowed">
              <Terminal className="w-4 h-4" />
              Terminal [SECURE]
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
