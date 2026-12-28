import { GraduationCap, Route, GitMerge, Waves, GitBranch, ToyBrick } from 'lucide-react';

function RRTDiagramSVG() {
  return (
    <svg
      viewBox="0 0 220 150"
      className="w-full h-full bg-[#0b0e14]"
      role="img"
      aria-label="RRT rapidly exploring random tree schematic"
    >
      <defs>
        <pattern id="rrt-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e2a2e" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="220" height="150" fill="url(#rrt-grid)" />

      {/* Obstacle blocks */}
      <rect x="82" y="25" width="20" height="65" rx="2" fill="#32353c" stroke="#849495" strokeWidth="1" />
      <rect x="135" y="65" width="22" height="58" rx="2" fill="#32353c" stroke="#849495" strokeWidth="1" />

      {/* Explored tree branches */}
      <g stroke="#00dbe9" strokeOpacity="0.45" strokeWidth="1.2">
        <line x1="25" y1="120" x2="45" y2="95" />
        <line x1="45" y1="95" x2="32" y2="62" />
        <line x1="45" y1="95" x2="66" y2="75" />
        <line x1="32" y1="62" x2="50" y2="30" />
        <line x1="50" y1="30" x2="72" y2="18" />
        <line x1="45" y1="95" x2="65" y2="122" />
        <line x1="65" y1="122" x2="96" y2="115" />
        <line x1="96" y1="115" x2="118" y2="130" />
        <line x1="96" y1="115" x2="115" y2="85" />
        <line x1="115" y1="85" x2="120" y2="52" />
        <line x1="120" y1="52" x2="148" y2="34" />
        <line x1="120" y1="52" x2="118" y2="22" />
        <line x1="148" y1="34" x2="176" y2="48" />
        <line x1="176" y1="48" x2="194" y2="30" />
        <line x1="176" y1="48" x2="194" y2="76" />
        <line x1="194" y1="76" x2="192" y2="108" />
      </g>

      {/* Final path highlight */}
      <polyline
        points="25,120 45,95 65,122 96,115 115,85 120,52 148,34 176,48 194,30"
        fill="none"
        stroke="#00f0ff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Tree nodes */}
      <g fill="#00dbe9">
        <circle cx="45" cy="95" r="2.2" />
        <circle cx="32" cy="62" r="1.8" />
        <circle cx="66" cy="75" r="1.8" />
        <circle cx="50" cy="30" r="1.8" />
        <circle cx="65" cy="122" r="2.2" />
        <circle cx="96" cy="115" r="2.2" />
        <circle cx="115" cy="85" r="2.2" />
        <circle cx="120" cy="52" r="2.2" />
        <circle cx="148" cy="34" r="2.2" />
        <circle cx="176" cy="48" r="2.2" />
      </g>

      {/* Start and Goal */}
      <circle cx="25" cy="120" r="5" fill="#2ae500" stroke="#dbfcff" strokeWidth="1.2" />
      <circle cx="194" cy="30" r="5" fill="#ffb4ab" stroke="#dbfcff" strokeWidth="1.2" />

      <text x="12" y="138" fill="#849495" fontFamily="monospace" fontSize="8">
        START
      </text>
      <text x="180" y="18" fill="#849495" fontFamily="monospace" fontSize="8">
        GOAL
      </text>
    </svg>
  );
}

export default function GuidesTab() {
  return (
    <div className="flex-1 p-6 md:p-8 bg-[#10131a] relative text-white">
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#00dbe9 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="max-w-7xl mx-auto relative z-10">
        <header className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <GraduationCap className="w-5 h-5 text-[#00dbe9]" />
            <h2 className="font-mono text-xs font-bold tracking-wider text-[#00dbe9] uppercase">
              Knowledge Base
            </h2>
          </div>
          <h3 className="font-sans text-2xl font-bold text-white mb-2">Pathfinding Algorithms</h3>
          <p className="font-sans text-xs text-[#b9cacb]/80 max-w-2xl leading-relaxed">
            Theoretical foundations, space/time complexities, and operational characteristics of core navigation algorithms deployed in automated robotic systems.
          </p>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* A* Search */}
          <article className="glass-panel hover:border-[#00dbe9] rounded-lg p-5 flex flex-col gap-4 transition-all duration-300">
            <div className="flex justify-between items-start border-b border-[#3b494b]/30 pb-2">
              <div className="flex items-center gap-2">
                <Route className="w-5 h-5 text-[#2ff801]" />
                <h4 className="font-sans text-base font-bold text-white">A* Search</h4>
              </div>
              <span className="bg-[#363940]/50 px-2 py-0.5 rounded font-mono text-[9px] text-[#b9cacb] uppercase">
                [ALG_01]
              </span>
            </div>

            <p className="font-mono text-[11px] leading-relaxed text-[#b9cacb]">
              Employs a heuristic to estimate remaining cost to the goal, combining Dijkstra&apos;s cost tracking with goal-directed search. Optimal and complete when the heuristic is admissible (Weight W = 1.0).
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Time Complexity</span>
                <code className="font-mono text-xs text-[#00dbe9] font-bold">O(b^d)</code>
              </div>
              <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Space Complexity</span>
                <code className="font-mono text-xs text-[#00dbe9] font-bold">O(b^d)</code>
              </div>
            </div>

            <div className="mt-auto pt-3 border-t border-[#3b494b]/30">
              <span className="block font-mono text-[9px] text-[#00dbe9] uppercase tracking-wider mb-1">Application</span>
              <p className="font-sans text-xs text-[#b9cacb]/80 leading-relaxed">
                Global path planning in known, static industrial environments. Primary driver for warehouse AGV route generation.
              </p>
            </div>
          </article>

          {/* Dijkstra */}
          <article className="glass-panel hover:border-[#00dbe9] rounded-lg p-5 flex flex-col gap-4 transition-all duration-300">
            <div className="flex justify-between items-start border-b border-[#3b494b]/30 pb-2">
              <div className="flex items-center gap-2">
                <GitMerge className="w-5 h-5 text-[#00dbe9]" />
                <h4 className="font-sans text-base font-bold text-white">Dijkstra&apos;s Algorithm</h4>
              </div>
              <span className="bg-[#363940]/50 px-2 py-0.5 rounded font-mono text-[9px] text-[#b9cacb] uppercase">
                [ALG_02]
              </span>
            </div>

            <p className="font-mono text-[11px] leading-relaxed text-[#b9cacb]">
              Explores nodes in order of lowest accumulated distance cost from the start. Guarantees the exact shortest path in graphs with non-negative edge weights, including diagonal step costs.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Time Complexity</span>
                <code className="font-mono text-xs text-[#00dbe9] font-bold">O((V + E) log V)</code>
              </div>
              <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Space Complexity</span>
                <code className="font-mono text-xs text-[#00dbe9] font-bold">O(V)</code>
              </div>
            </div>

            <div className="mt-auto pt-3 border-t border-[#3b494b]/30">
              <span className="block font-mono text-[9px] text-[#00dbe9] uppercase tracking-wider mb-1">Application</span>
              <p className="font-sans text-xs text-[#b9cacb]/80 leading-relaxed">
                Weighted routing networks and multi-goal distance maps where reliable heuristics are unavailable.
              </p>
            </div>
          </article>

          {/* BFS */}
          <article className="glass-panel hover:border-[#00dbe9] rounded-lg p-5 flex flex-col gap-4 transition-all duration-300">
            <div className="flex justify-between items-start border-b border-[#3b494b]/30 pb-2">
              <div className="flex items-center gap-2">
                <Waves className="w-5 h-5 text-[#38bdf8]" />
                <h4 className="font-sans text-base font-bold text-white">Breadth-First Search (BFS)</h4>
              </div>
              <span className="bg-[#363940]/50 px-2 py-0.5 rounded font-mono text-[9px] text-[#b9cacb] uppercase">
                [ALG_03]
              </span>
            </div>

            <p className="font-mono text-[11px] leading-relaxed text-[#b9cacb]">
              Expands uniformly outward in concentric waves using a FIFO queue. Guarantees the fewest-hop path on unweighted grids, though it may treat diagonal moves equal to orthogonal ones.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Time Complexity</span>
                <code className="font-mono text-xs text-[#00dbe9] font-bold">O(V + E)</code>
              </div>
              <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Space Complexity</span>
                <code className="font-mono text-xs text-[#00dbe9] font-bold">O(V)</code>
              </div>
            </div>

            <div className="mt-auto pt-3 border-t border-[#3b494b]/30">
              <span className="block font-mono text-[9px] text-[#00dbe9] uppercase tracking-wider mb-1">Application</span>
              <p className="font-sans text-xs text-[#b9cacb]/80 leading-relaxed">
                Unweighted reachability checks, flood-fill diagnostics, and uniform grid corridor discovery.
              </p>
            </div>
          </article>

          {/* DFS */}
          <article className="glass-panel hover:border-[#00dbe9] rounded-lg p-5 flex flex-col gap-4 transition-all duration-300">
            <div className="flex justify-between items-start border-b border-[#3b494b]/30 pb-2">
              <div className="flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-amber-300" />
                <h4 className="font-sans text-base font-bold text-white">Depth-First Search (DFS)</h4>
              </div>
              <span className="bg-[#363940]/50 px-2 py-0.5 rounded font-mono text-[9px] text-[#b9cacb] uppercase">
                [ALG_04]
              </span>
            </div>

            <p className="font-mono text-[11px] leading-relaxed text-[#b9cacb]">
              Explores as far down one branch as possible using a LIFO stack before backtracking. Fast in memory, but produces winding routes with no shortest-path guarantee.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Time Complexity</span>
                <code className="font-mono text-xs text-[#00dbe9] font-bold">O(V + E)</code>
              </div>
              <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Space Complexity</span>
                <code className="font-mono text-xs text-[#00dbe9] font-bold">O(V)</code>
              </div>
            </div>

            <div className="mt-auto pt-3 border-t border-[#3b494b]/30">
              <span className="block font-mono text-[9px] text-[#00dbe9] uppercase tracking-wider mb-1">Application</span>
              <p className="font-sans text-xs text-[#b9cacb]/80 leading-relaxed">
                Maze generation, connected-component verification, and state-space exploration when any valid path suffices.
              </p>
            </div>
          </article>

          {/* RRT */}
          <article className="glass-panel hover:border-[#00dbe9] rounded-lg p-5 flex flex-col gap-4 transition-all duration-300 xl:col-span-2">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-1 flex flex-col gap-4">
                <div className="flex justify-between items-start border-b border-[#3b494b]/30 pb-2">
                  <div className="flex items-center gap-2">
                    <ToyBrick className="w-5 h-5 text-[#ffb4ab]" />
                    <h4 className="font-sans text-base font-bold text-white">
                      RRT (Rapidly-exploring Random Tree)
                    </h4>
                  </div>
                  <span className="bg-[#363940]/50 px-2 py-0.5 rounded font-mono text-[9px] text-[#b9cacb] uppercase">
                    [ALG_05]
                  </span>
                </div>

                <p className="font-mono text-[11px] leading-relaxed text-[#b9cacb]">
                  A sampling-based planner that efficiently explores nonconvex and high-dimensional spaces by incrementally growing a space-filling tree toward randomly sampled states. Probabilistically complete and fast in open regions, though paths are typically non-optimal without post-smoothing.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                    <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Time Complexity</span>
                    <code className="font-mono text-xs text-[#00dbe9] font-bold">Probabilistic</code>
                  </div>
                  <div className="bg-[#191c22]/60 p-2.5 rounded border border-[#3b494b]/20">
                    <span className="block font-mono text-[9px] text-[#849495] uppercase mb-1">Space Complexity</span>
                    <code className="font-mono text-xs text-[#00dbe9] font-bold">O(N) nodes</code>
                  </div>
                </div>

                <div className="mt-auto pt-3 border-t border-[#3b494b]/30">
                  <span className="block font-mono text-[9px] text-[#00dbe9] uppercase tracking-wider mb-1">Application</span>
                  <p className="font-sans text-xs text-[#b9cacb]/80 leading-relaxed">
                    Multi-DOF robotic arm motion planning, drone flight routing in cluttered airspaces, and continuous-space obstacle avoidance.
                  </p>
                </div>
              </div>

              <div className="w-full md:w-72 h-48 md:h-auto bg-[#0b0e14] border border-[#3b494b]/30 rounded overflow-hidden shrink-0">
                <RRTDiagramSVG />
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
