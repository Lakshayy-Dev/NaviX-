import { ActiveTab } from '../types';
import { Bot, Cpu, BarChart3, BookOpen, Settings, Terminal, Plus, X } from 'lucide-react';

interface SideNavBarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onNewSimulation: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function SideNavBar({
  activeTab,
  setActiveTab,
  onNewSimulation,
  mobileOpen,
  onCloseMobile,
}: SideNavBarProps) {
  const handleSelect = (tab: ActiveTab) => {
    setActiveTab(tab);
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

        {/* Header Profile Block */}
        <div className="px-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#32353c] flex items-center justify-center overflow-hidden border border-[#3b494b]/50">
              <Bot className="w-5 h-5 text-[#00dbe9]" />
            </div>
            <div>
              <h1 className="font-sans font-semibold text-white text-lg leading-tight">[UNIT_01]</h1>
              <p className="font-mono text-[10px] tracking-wider text-[#b9cacb]/70 uppercase">
                Precision Planning
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <ul className="flex-1 flex flex-col gap-2 px-3">
          <li>
            <button
              onClick={() => handleSelect('simulator')}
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
              onClick={() => handleSelect('comparison')}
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
              onClick={() => handleSelect('guides')}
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
            onClick={onNewSimulation}
            className="w-full flex items-center justify-center gap-2 bg-[#00dbe9] text-[#002022] font-mono font-bold text-xs uppercase tracking-wider py-2.5 rounded-lg hover:bg-[#00f0ff] transition-all shadow-[0_0_15px_rgba(0,219,233,0.3)]"
          >
            <Plus className="w-4 h-4" />
            New Simulation
          </button>

          <div className="flex flex-col gap-1 mt-4">
            <button
              onClick={() => handleSelect('settings')}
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
