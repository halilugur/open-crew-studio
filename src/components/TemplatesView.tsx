import { useState } from 'react';
import { 
  ArrowLeftIcon, 
  ArrowRightIcon, 
  RobotIcon, 
  ListChecksIcon, 
  WrenchIcon,
  RocketLaunchIcon,
  ChatCircleDotsIcon,
  TerminalIcon,
  CpuIcon,
  ShareNetworkIcon
} from '@phosphor-icons/react';
import type { Agent, Task, Crew } from '../types/studio';
import { BLUEPRINTS } from '../utils/defaults';

interface TemplatesViewProps {
  onLoadTemplate: (
    agents: Agent[], 
    tasks: Task[], 
    crew: Crew, 
    positions?: Record<string, { x: number; y: number }>,
    groups?: any[]
  ) => void;
  setActiveTab: (tab: string) => void;
}

export default function TemplatesView({ onLoadTemplate, setActiveTab }: TemplatesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<typeof BLUEPRINTS[0] | null>(null);

  const categories = [
    { id: 'all', label: 'All Templates', icon: ShareNetworkIcon },
    { id: 'research', label: 'Research & Finance', icon: RocketLaunchIcon },
    { id: 'social', label: 'Social & Blogging', icon: ChatCircleDotsIcon },
    { id: 'dev', label: 'Software Engineering', icon: TerminalIcon },
    { id: 'support', label: 'Support & Audit', icon: ListChecksIcon },
  ];

  const getCategoryFromBadge = (badge: string): string => {
    const l = badge.toLowerCase();
    if (l.includes('blog') || l.includes('social')) return 'social';
    if (l.includes('research') || l.includes('finance')) return 'research';
    if (l.includes('dev') || l.includes('company')) return 'dev';
    if (l.includes('audit')) return 'support';
    return 'all';
  };

  const getThemeColors = (badge: string) => {
    const l = badge.toLowerCase();
    if (l.includes('blog') || l.includes('social')) {
      return {
        badgeText: 'text-pink-400 border-pink-500/25 bg-pink-500/5',
        glow: 'hover:border-pink-500/30 glow-pink/5'
      };
    }
    if (l.includes('research') || l.includes('finance')) {
      return {
        badgeText: 'text-cyan-400 border-cyan-500/25 bg-cyan-500/5',
        glow: 'hover:border-cyan-500/30 glow-cyan/5'
      };
    }
    if (l.includes('dev')) {
      return {
        badgeText: 'text-violet-400 border-violet-500/25 bg-violet-500/5',
        glow: 'hover:border-violet-500/30 glow-violet/5'
      };
    }
    if (l.includes('company')) {
      return {
        badgeText: 'text-indigo-400 border-indigo-500/25 bg-indigo-500/5',
        glow: 'hover:border-indigo-500/30 glow-indigo/5'
      };
    }
    return {
      badgeText: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/5',
      glow: 'hover:border-emerald-500/30 glow-emerald/5'
    };
  };

  const filteredTemplates = BLUEPRINTS.filter(bp => {
    if (selectedCategory === 'all') return true;
    return getCategoryFromBadge(bp.badge) === selectedCategory;
  });

  const handleUseTemplate = (template: typeof BLUEPRINTS[0]) => {
    onLoadTemplate(
      template.agents,
      template.tasks,
      template.crew,
      template.positions,
      template.groups
    );
    setActiveTab('studio');
  };

  if (selectedTemplate) {
    const colors = getThemeColors(selectedTemplate.badge);
    return (
      <div className="flex-1 overflow-y-auto px-10 py-12 max-w-7xl mx-auto w-full space-y-8 select-text">
        {/* Detail Header / Nav */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-850 pb-6">
          <div className="space-y-2">
            <button
              onClick={() => setSelectedTemplate(null)}
              className="flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors font-semibold cursor-pointer mb-2"
            >
              <ArrowLeftIcon size={12} weight="bold" /> Back to Templates Catalog
            </button>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">{selectedTemplate.title}</h1>
              <span className={`text-[9px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded border ${colors.badgeText}`}>
                {selectedTemplate.badge}
              </span>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-[80ch]">{selectedTemplate.description}</p>
          </div>

          <button
            onClick={() => handleUseTemplate(selectedTemplate)}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold transition-all hover:scale-[1.02] shadow-lg shadow-emerald-500/10 cursor-pointer self-start sm:self-center shrink-0"
          >
            Use This Template <ArrowRightIcon size={14} weight="bold" />
          </button>
        </div>

        {/* Blueprint Specs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Column 1: Ajanlar (Agents) */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-850/60 pb-2 mb-4 select-none">
              <RobotIcon size={18} className="text-emerald-400" />
              <h2 className="text-base font-bold text-zinc-200">Configured Agents ({selectedTemplate.agents.length})</h2>
            </div>

            <div className="space-y-4">
              {selectedTemplate.agents.map((agent) => (
                <div 
                  key={agent.id} 
                  className="p-5 rounded-xl border border-zinc-850/80 bg-zinc-900/30 space-y-3.5 hover:bg-zinc-900/40 transition-colors"
                >
                  <div className="flex items-center justify-between border-b border-zinc-900/60 pb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-zinc-200">{agent.name}</h3>
                    </div>
                    <span className="text-[9px] font-mono text-zinc-500 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-900 uppercase">
                      {agent.llmProvider} / {agent.llmModel}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-[9px] font-mono text-zinc-550 block uppercase tracking-wider font-bold">Role Description</span>
                      <p className="text-zinc-350 italic mt-0.5">{agent.role}</p>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono text-zinc-550 block uppercase tracking-wider font-bold">Core Objective (Goal)</span>
                      <p className="text-zinc-300 mt-0.5">{agent.goal}</p>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono text-zinc-550 block uppercase tracking-wider font-bold">Backstory Context</span>
                      <p className="text-zinc-400 mt-0.5 leading-relaxed text-[11px]">{agent.backstory}</p>
                    </div>

                    {agent.tools && agent.tools.length > 0 && (
                      <div className="pt-1">
                        <span className="text-[9px] font-mono text-zinc-550 block uppercase tracking-wider font-bold mb-1">Assigned Capabilities (Tools)</span>
                        <div className="flex flex-wrap gap-1.5">
                          {agent.tools.map((t, tIdx) => (
                            <span 
                              key={tIdx} 
                              className="inline-flex items-center gap-1 text-[9px] font-mono text-cyan-400 border border-cyan-500/15 bg-cyan-500/5 px-2 py-0.5 rounded"
                            >
                              <WrenchIcon size={10} />
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Column 2: Görevler (Tasks) */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-850/60 pb-2 mb-4 select-none">
              <ListChecksIcon size={18} className="text-cyan-400" />
              <h2 className="text-base font-bold text-zinc-200">Execution Task Pipeline ({selectedTemplate.tasks.length})</h2>
            </div>

            <div className="space-y-4">
              {selectedTemplate.tasks.map((task, idx) => {
                const assignedAgent = selectedTemplate.agents.find(a => a.id === task.agentId);
                return (
                  <div 
                    key={task.id} 
                    className="p-5 rounded-xl border border-zinc-850/80 bg-zinc-900/30 space-y-3.5 hover:bg-zinc-900/40 transition-colors"
                  >
                    <div className="flex items-center justify-between border-b border-zinc-900/60 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-zinc-950 border border-zinc-850 text-[10px] font-bold font-mono text-zinc-400 flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <h3 className="text-xs font-bold text-zinc-200">Task Objective</h3>
                      </div>
                      {assignedAgent && (
                        <div className="flex items-center gap-1.5 text-[9px] text-emerald-450 bg-emerald-500/5 px-2.5 py-0.5 rounded border border-emerald-500/10 font-bold">
                          <RobotIcon size={11} />
                          Assigned: {assignedAgent.name}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-[9px] font-mono text-zinc-550 block uppercase tracking-wider font-bold">Goal Description</span>
                        <p className="text-zinc-300 mt-0.5 leading-relaxed">{task.description}</p>
                      </div>
                      <div>
                        <span className="text-[9px] font-mono text-zinc-550 block uppercase tracking-wider font-bold">Expected Output Format</span>
                        <p className="text-zinc-400 mt-0.5 leading-relaxed text-[11px] font-mono bg-zinc-950/40 p-2 rounded border border-zinc-900">{task.expectedOutput}</p>
                      </div>

                      {task.contextTaskIds && task.contextTaskIds.length > 0 && (
                        <div className="pt-1">
                          <span className="text-[9px] font-mono text-zinc-550 block uppercase tracking-wider font-bold mb-1">Waits for Context from</span>
                          <div className="flex flex-wrap gap-1.5">
                            {task.contextTaskIds.map((ctxId, cIdx) => {
                              const depIdx = selectedTemplate.tasks.findIndex(t => t.id === ctxId) + 1;
                              return (
                                <span 
                                  key={cIdx} 
                                  className="inline-flex items-center gap-1 text-[9px] font-mono text-violet-400 border border-violet-500/15 bg-violet-500/5 px-2 py-0.5 rounded"
                                >
                                  <CpuIcon size={10} />
                                  Task {depIdx || ctxId}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-10 py-12 max-w-7xl mx-auto w-full select-none">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 border-b border-zinc-850 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">OpenCrew Templates Catalog</h1>
          <p className="text-xs text-zinc-400 mt-1">Browse and inspect ready-to-use multi-agent templates. Load them to your canvas with a single click.</p>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 font-bold shadow-md shadow-emerald-950/20'
                    : 'bg-zinc-900/40 border-zinc-850/70 text-zinc-450 hover:text-zinc-200 hover:border-zinc-800'
                }`}
              >
                <Icon size={12} />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTemplates.map((blueprint) => {
          const colors = getThemeColors(blueprint.badge);
          return (
            <div
              key={blueprint.title}
              onClick={() => setSelectedTemplate(blueprint)}
              className={`p-6 rounded-2xl border border-zinc-850/80 bg-[#0c0d10]/40 hover:bg-[#0f1115]/60 cursor-pointer transition-all duration-300 flex flex-col justify-between space-y-5 group ${colors.glow}`}
            >
              <div className="space-y-4">
                {/* Badge & Meta */}
                <div className="flex items-center justify-between">
                  <span className={`text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border ${colors.badgeText}`}>
                    {blueprint.badge}
                  </span>
                  <div className="flex items-center gap-1 text-[9px] text-zinc-500 font-mono font-bold">
                    <span>{blueprint.agents.length} AGENTS</span>
                    <span>•</span>
                    <span>{blueprint.tasks.length} TASKS</span>
                  </div>
                </div>

                {/* Title & Description */}
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-zinc-150 group-hover:text-emerald-400 transition-colors">
                    {blueprint.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                    {blueprint.description}
                  </p>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="flex items-center justify-between border-t border-zinc-850/60 pt-3.5">
                <span className="text-[9px] font-mono text-zinc-550 uppercase tracking-wider">
                  Flow: {blueprint.process}
                </span>
                <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                  View Details & Load <ArrowRightIcon size={11} weight="bold" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
