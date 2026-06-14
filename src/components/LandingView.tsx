import { useRef } from 'react';
import {
  RocketLaunchIcon,
  FileArrowUpIcon,
  ListChecksIcon,
  ShareNetworkIcon,
  CpuIcon,
  ArrowRightIcon
} from '@phosphor-icons/react';

interface LandingViewProps {
  onStartFresh: () => void;
  onImportConfig: (e: React.ChangeEvent<HTMLInputElement>) => void;
  setActiveTab: (tab: string) => void;
}

export default function LandingView({ onStartFresh, onImportConfig, setActiveTab }: LandingViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex-1 overflow-y-auto px-10 py-16 max-w-6xl mx-auto w-full select-text space-y-28">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center gap-3 select-none">
            <img
              src="/logo.png"
              alt="OpenCrewStudio logo"
              className="w-10 h-10 rounded-lg border border-zinc-800 shrink-0"
            />
            <div>
              <h2 className="text-[10px] font-bold text-zinc-500 font-mono tracking-widest uppercase">
                OpenCrew Studio
              </h2>
              <span className="text-[9px] font-mono text-zinc-600 block mt-0.5">Local-first workbench</span>
            </div>
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold text-zinc-100 tracking-tighter leading-[1.05]">
            Visual workspace for <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 font-extrabold">
              multi-agent system design
            </span>.
          </h1>

          <p className="text-sm text-zinc-400 leading-relaxed max-w-[48ch]">
            Architect, execute, and package autonomous CrewAI pipelines locally without writing configuration files.
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            <button
              onClick={onStartFresh}
              className="flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold transition-all active:scale-[0.98] cursor-pointer text-xs"
            >
              <RocketLaunchIcon size={14} weight="bold" />
              Open Canvas Workbench
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-5 py-3 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 font-semibold transition-all active:scale-[0.98] cursor-pointer text-xs"
            >
              <FileArrowUpIcon size={14} />
              Import Project JSON
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={onImportConfig}
              accept=".json"
              className="hidden"
            />
          </div>
        </div>

        {/* Hero Visual Mockup */}
        <div className="lg:col-span-5 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-cyan-500/5 rounded-full blur-3xl" />
          <div className="relative rounded-xl border border-zinc-850 bg-zinc-900/40 p-1.5 shadow-2xl glass-effect">
            <img
              src="/landing_hero_preview.png"
              alt="Visual canvas editor preview"
              className="w-full h-auto object-cover rounded-lg border border-zinc-900"
            />
          </div>
        </div>
      </section>


      {/* Asymmetric Zig-Zag Capabilities Showcase */}
      <section className="space-y-24">

        {/* Row 1: Visual connection */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 space-y-4">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShareNetworkIcon size={16} />
            </div>
            <h3 className="text-xl font-bold text-zinc-200 tracking-tight">Visual Node Connections</h3>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-[45ch]">
              Map dependency lines between agents and tasks directly on the canvas. Connected tasks automatically transfer execution contexts, output parameters, and memory values.
            </p>
          </div>

          <div className="md:col-span-6 p-5 bg-[#0c0d10]/40 border border-zinc-850 rounded-xl space-y-3 font-mono text-[10px] select-none shadow-lg">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-2 text-zinc-500">
              <span>canvas_connections.ts</span>
            </div>
            <div className="flex items-center justify-between gap-2.5 pt-2">
              <div className="px-3 py-1.5 bg-zinc-900 border border-zinc-850 rounded text-zinc-350">
                Task: competitor_analysis
              </div>
              <ShareNetworkIcon size={14} className="text-emerald-400 shrink-0" />
              <div className="px-3 py-1.5 bg-zinc-900 border border-zinc-850 rounded text-zinc-350">
                Agent: research_scout
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Gantt Timelines */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 md:order-2 space-y-4">
            <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
              <ListChecksIcon size={16} />
            </div>
            <h3 className="text-xl font-bold text-zinc-200 tracking-tight">Gantt Execution Charts</h3>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-[45ch]">
              Inspect execution durations and agent pipeline processes. The run log parser automatically tracks start/finish stamps, rendering Gantt charts during console executions.
            </p>
          </div>

          <div className="md:col-span-6 md:order-1 p-5 bg-[#0c0d10]/40 border border-zinc-850 rounded-xl space-y-4 select-none font-mono text-[10px] shadow-lg">
            <div className="space-y-2">
              <div className="flex justify-between text-[8px] text-zinc-500">
                <span>scout_run</span>
                <span>3.5s</span>
              </div>
              <div className="h-1 bg-zinc-900 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full w-[70%]" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-[8px] text-zinc-550">
                <span>synthesis_run</span>
                <span>1.5s</span>
              </div>
              <div className="h-1 bg-zinc-900 rounded-full overflow-hidden">
                <div className="h-full bg-cyan-400 rounded-full w-[30%] ml-[70%]" />
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: Live cost pricing */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 space-y-4">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <CpuIcon size={16} />
            </div>
            <h3 className="text-xl font-bold text-zinc-200 tracking-tight">Granular Expense Tracking</h3>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-[45ch]">
              Track token limits, inputs, and outputs across OpenAI, Anthropic, and local endpoints. Review estimated costs for each individual agent completion step.
            </p>
          </div>

          <div className="md:col-span-6 p-5 bg-[#0c0d10]/40 border border-zinc-850 rounded-xl space-y-3 select-none font-mono text-[10px] shadow-lg">
            <div className="flex justify-between border-b border-zinc-900 pb-1.5 text-zinc-550">
              <span>METRIC TRACKER</span>
              <span className="text-emerald-450 font-bold">$0.00314</span>
            </div>
            <div className="flex justify-between text-[8px] text-zinc-400">
              <span>Output Tokens</span>
              <span>1,240</span>
            </div>
            <div className="flex justify-between text-[8px] text-zinc-400">
              <span>Input Tokens</span>
              <span>2,580</span>
            </div>
          </div>
        </div>

      </section>

      {/* Developer Quickstart / Setup Guide */}
      <section className="mb-20 border-t border-zinc-900/60 pt-16 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-5 space-y-4 select-none">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
            Quickstart
          </div>
          <h2 className="text-2xl font-extrabold text-zinc-100 tracking-tight">Run local workbench</h2>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-[38ch]">
            OpenCrewStudio operates directly on your local system, persisting workspace layouts in localStorage.
          </p>
          <button
            onClick={() => setActiveTab('templates')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-350 cursor-pointer pt-2 group"
          >
            Browse Starter Templates <ArrowRightIcon size={12} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        <div className="md:col-span-7 p-6 rounded-xl border border-zinc-850 bg-zinc-950/40 font-mono text-xs text-zinc-350 space-y-3 select-text shadow-xl">
          <div className="flex items-center justify-between border-b border-zinc-900 pb-2 text-zinc-600 text-[9px]">
            <span>bash_installation_guide.sh</span>
            <span>CLI</span>
          </div>
          <div className="space-y-1.5 text-[11px] leading-relaxed">
            <p className="text-zinc-550"># Clone the studio project codebase</p>
            <p><span className="text-emerald-400">git clone</span> https://github.com/halilugur/open-crew-studio</p>
            <p><span className="text-emerald-400">cd</span> open-crew-studio</p>
            <p className="text-zinc-550"># Install modules and launch workspace</p>
            <p><span className="text-emerald-400">npm install</span></p>
            <p><span className="text-emerald-400">npm run dev</span></p>
          </div>
        </div>
      </section>

      {/* Professional Multi-Column Footer */}
      <footer className="border-t border-zinc-900 bg-zinc-950/10 pt-16 pb-10 select-none font-sans mt-20 px-4 md:px-8 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-900/60">
          {/* Brand Info */}
          <div className="md:col-span-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="OpenCrew logo"
                className="w-7 h-7 rounded-lg border border-zinc-850 shrink-0 bg-zinc-900"
              />
              <span className="text-sm font-semibold tracking-wider text-zinc-200 uppercase font-mono">
                OpenCrew Studio
              </span>
            </div>
            <p className="text-xs text-zinc-550 leading-relaxed max-w-sm">
              An open-source visual orchestrator for multi-agent systems. Build, execute, and package local CrewAI pipelines inside an interactive node-graph workbench.
            </p>
          </div>

          {/* Platform Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-650">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="#canvas"
                  onClick={(e) => { e.preventDefault(); onStartFresh(); }}
                  className="text-zinc-450 hover:text-zinc-200 transition-colors"
                >
                  Workspace Canvas
                </a>
              </li>
              <li>
                <a
                  href="#templates"
                  onClick={(e) => { e.preventDefault(); setActiveTab('templates'); }}
                  className="text-zinc-450 hover:text-zinc-200 transition-colors"
                >
                  Browse Templates
                </a>
              </li>
            </ul>
          </div>

          {/* Resources Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-650">Resources</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="https://github.com/halilugur/open-crew-studio"
                  target="_blank"
                  rel="noreferrer"
                  className="text-zinc-450 hover:text-zinc-200 transition-colors"
                >
                  GitHub Codebase
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/halilugur/open-crew-studio/issues"
                  target="_blank"
                  rel="noreferrer"
                  className="text-zinc-450 hover:text-zinc-200 transition-colors"
                >
                  Issue Tracker
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright row */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-6 text-[10px] text-zinc-600 gap-4">
          <span>Released under the Apache 2.0 License · Copyright © 2026 OpenCrewStudio. All rights reserved.</span>
          <span className="font-mono text-zinc-650">Built for developers who value performance and accessibility.</span>
        </div>
      </footer>
    </div>
  );
}
