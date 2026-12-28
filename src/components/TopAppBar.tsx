import { RotateCcw, AlertCircle, Info, X, Menu, PanelLeftOpen } from 'lucide-react';
import { useState } from 'react';
import { SidebarMode } from '../types';

interface TopAppBarProps {
  onReset: () => void;
  onRandomMaze: () => void;
  onToggleMenu: () => void;
  navSidebarMode: SidebarMode;
  onToggleNavDesktop: () => void;
}

export default function TopAppBar({
  onReset,
  onRandomMaze,
  onToggleMenu,
  navSidebarMode,
  onToggleNavDesktop,
}: TopAppBarProps) {
  const [showAbout, setShowAbout] = useState(false);

  return (
    <>
      <header className="bg-[#10131a]/85 backdrop-blur-xl flex justify-between items-center px-4 sm:px-6 py-3 w-full z-50 border-b border-[#3b494b]/30 fixed top-0 h-16">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMenu}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-1.5 rounded-sm text-[#b9cacb] hover:text-[#00f0ff] hover:bg-[#363940]/30 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            onClick={onToggleNavDesktop}
            aria-label={navSidebarMode === 'hidden' ? 'Show navigation sidebar' : 'Hide navigation sidebar'}
            title={
              navSidebarMode === 'hidden'
                ? 'Show navigation sidebar'
                : navSidebarMode === 'autohide'
                  ? 'Pin navigation sidebar open'
                  : 'Hide navigation sidebar'
            }
            className={`hidden lg:inline-flex p-1.5 rounded-sm transition-colors ${
              navSidebarMode !== 'open'
                ? 'text-[#00f0ff] bg-[#00f0ff]/10 hover:bg-[#00f0ff]/20'
                : 'text-[#b9cacb] hover:text-[#00f0ff] hover:bg-[#363940]/30'
            }`}
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-sm bg-[#00dbe9]/20 border border-[#00dbe9] flex items-center justify-center font-mono font-bold text-lg text-[#00f0ff] animate-pulse">
              X
            </div>
            <span className="font-sans text-xl sm:text-2xl font-bold text-[#dbfcff] tracking-tighter">
              Navi<span className="text-[#00f0ff]">X</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onRandomMaze}
            title="Generate Random Maze"
            className="py-1.5 px-2.5 rounded-sm text-[#b9cacb] hover:text-[#00f0ff] hover:bg-[#363940]/20 transition-all font-mono text-[11px] font-bold border border-[#3b494b]/30 flex items-center gap-1.5"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Random Grid</span>
          </button>

          <div className="hidden sm:block h-4 w-[1px] bg-[#3b494b]/50 mx-0.5" />

          <button
            onClick={onReset}
            title="Reset Board"
            className="text-[#b9cacb] font-mono text-xs hover:text-[#00f0ff] transition-all px-2.5 sm:px-3 py-1.5 border border-[#3b494b]/30 rounded-sm hover:border-[#00dbe9] flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            onClick={() => setShowAbout(true)}
            className="bg-[#00f0ff] text-[#00363a] font-mono text-xs px-3 sm:px-4 py-1.5 rounded-sm hover:bg-[#dbfcff] transition-all font-bold"
          >
            About
          </button>
        </div>
      </header>

      {showAbout && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
          onClick={() => setShowAbout(false)}
        >
          <div
            className="bg-[#1d2026] border border-[#00dbe9]/50 rounded-lg p-6 max-w-lg w-full relative shadow-[0_0_30px_rgba(0,240,255,0.2)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowAbout(false)}
              aria-label="Close about modal"
              className="absolute top-4 right-4 text-[#b9cacb] hover:text-[#00f0ff] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-4 border-b border-[#3b494b]/50 pb-2">
              <Info className="w-6 h-6 text-[#00f0ff]" />
              <h3 className="text-lg font-bold text-white font-sans uppercase">
                NaviX Pathfinding Orchestrator
              </h3>
            </div>

            <div className="space-y-4 text-xs font-mono text-[#b9cacb] leading-relaxed">
              <p>
                Welcome to <strong className="text-[#00f0ff]">NaviX</strong>, an interactive robotic pathfinding simulator for Autonomous Guided Vehicle (AGV) routing, obstacle topology testing, and algorithm benchmarking.
              </p>

              <div className="bg-[#0b0e14] p-3 rounded border border-[#3b494b]/30">
                <span className="text-[#2ff801] block mb-1">=== PLATFORM MODULES ===</span>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong className="text-white">Simulator:</strong> Draw walls, place start/goal nodes, and run step-by-step animations with pause/resume and single-step controls.</li>
                  <li><strong className="text-white">Comparison:</strong> Run live benchmarks across A*, Dijkstra, BFS, DFS, and sampling-based RRT.</li>
                  <li><strong className="text-white">Settings:</strong> Resize grid density, adjust playback speed, load topology presets, save slots locally, and export JSON or PNG.</li>
                  <li><strong className="text-white">Guides:</strong> Reference cards covering complexity and robotics use cases for all five algorithms.</li>
                </ul>
              </div>

              <div className="space-y-1">
                <span className="text-[#ffb4ab] block">=== CONTROLS ===</span>
                <p>• Select Wall or Erase mode and click/drag on the grid to edit obstacles.</p>
                <p>• Adjust Weight (W) to scale A* heuristic greediness (1.0 = optimal).</p>
                <p>• Use the playback slider (1x–100x) to tune visualization step speed.</p>
              </div>

              <p className="text-[10px] text-center text-[#849495] pt-2 border-t border-[#3b494b]/20">
                NaviX Build v2.4.0 • Local Client Simulation
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
