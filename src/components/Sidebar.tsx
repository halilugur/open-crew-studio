import { useState, useEffect } from 'react';
import { 
  HouseIcon, 
  RobotIcon, 
  ListChecksIcon, 
  FileArrowDownIcon,
  GearIcon,
  ShareNetworkIcon,
  TerminalIcon,
  ChatCircleDotsIcon,
  CaretLeftIcon,
  CaretRightIcon,
  WrenchIcon,
  BookOpenIcon
} from '@phosphor-icons/react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  crewName: string;
  agentsCount: number;
  tasksCount: number;
}

export default function Sidebar({ activeTab, setActiveTab, crewName, agentsCount, tasksCount }: SidebarProps) {
  // Collapsed state synced with localStorage
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('crew_sidebar_collapsed') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('crew_sidebar_collapsed', String(isCollapsed));
    // Trigger window resize event so the visual canvas and other relative charts recalculate their bounds
    window.dispatchEvent(new Event('resize'));
  }, [isCollapsed]);

  const sections = [
    {
      title: 'Workspace',
      items: [
        { id: 'landing', label: 'Home', icon: HouseIcon },
        { id: 'templates', label: 'Templates', icon: BookOpenIcon },
        { id: 'studio', label: 'Crew Canvas', icon: ShareNetworkIcon },
      ]
    },
    {
      title: 'Constituents',
      items: [
        { id: 'agents', label: 'Agents', icon: RobotIcon },
        { id: 'tasks', label: 'Tasks', icon: ListChecksIcon },
        { id: 'tools', label: 'Tool Studio', icon: WrenchIcon },
      ]
    },
    {
      title: 'Execution & Code',
      items: [
        { id: 'runner', label: 'Run Console', icon: TerminalIcon },
        { id: 'chat', label: 'Agent Chat', icon: ChatCircleDotsIcon },
        { id: 'exporter', label: 'Export Code', icon: FileArrowDownIcon },
      ]
    },
    {
      title: 'Settings',
      items: [
        { id: 'settings', label: 'LLM Settings', icon: GearIcon },
      ]
    }
  ];

  return (
    <aside 
      className={`h-screen bg-zinc-950/60 backdrop-blur-md border-r border-zinc-900/80 flex flex-col shrink-0 select-none transition-all duration-300 relative ${
        isCollapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Brand Header */}
      <div className={`h-16 flex items-center border-b border-zinc-900/60 gap-3 relative transition-all duration-300 ${
        isCollapsed ? 'justify-center px-0' : 'justify-between px-5'
      }`}>
        <div className="flex items-center gap-3">
          <img 
            src="/logo.png" 
            alt="OpenCrewStudio Logo" 
            className="w-7 h-7 rounded-lg object-cover border border-zinc-800/80 glow-emerald shrink-0" 
          />
          {!isCollapsed && (
            <div>
              <h1 className="text-xs font-bold text-zinc-150 tracking-tight leading-none uppercase">
                OpenCrew
              </h1>
              <span className="text-[9px] font-mono text-zinc-550 tracking-widest uppercase mt-1 block">
                Studio
              </span>
            </div>
          )}
        </div>

        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-1 rounded-md bg-zinc-900/80 border border-zinc-850 hover:border-zinc-700 text-zinc-500 hover:text-zinc-350 transition-all cursor-pointer"
            title="Collapse Sidebar"
          >
            <CaretLeftIcon size={12} weight="bold" />
          </button>
        )}

        {isCollapsed && (
          <button
            onClick={() => setIsCollapsed(false)}
            className="absolute -right-3 top-5 w-6 h-6 rounded-full bg-zinc-900 border border-zinc-850 hover:border-emerald-500/40 text-zinc-450 hover:text-emerald-450 flex items-center justify-center shadow-lg transition-all cursor-pointer z-50 hover:scale-105"
            title="Expand Sidebar"
          >
            <CaretRightIcon size={11} weight="bold" />
          </button>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className={`flex-1 overflow-y-auto py-5 space-y-4 ${isCollapsed ? 'px-2' : 'px-3'}`}>
        {sections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!isCollapsed && (
              <h3 className="px-3 text-[9px] font-bold text-zinc-600 uppercase tracking-widest mb-1.5 select-none">
                {section.title}
              </h3>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 group relative ${
                      isCollapsed ? 'justify-center' : 'justify-start'
                    } ${
                      isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 shadow-sm shadow-emerald-500/5'
                        : 'text-zinc-450 hover:text-zinc-200 hover:bg-zinc-900/35 border border-transparent'
                    }`}
                  >
                    {/* Active Left Indicator Pin */}
                    {isActive && (
                      <span className="absolute left-1.5 top-2 bottom-2 w-0.5 rounded-full bg-emerald-500 glow-emerald" />
                    )}

                    <Icon 
                      size={16} 
                      weight={isActive ? 'fill' : 'regular'} 
                      className={`transition-colors duration-200 shrink-0 ${
                        isActive ? 'text-emerald-400' : 'text-zinc-550 group-hover:text-zinc-350'
                      }`}
                    />
                    
                    {!isCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}

                    {/* CSS Hover Tooltip in Collapsed Mode */}
                    {isCollapsed && (
                      <div className="absolute left-full ml-3.5 px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-200 text-[10px] font-medium rounded-lg shadow-2xl opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-150 transform translate-x-1 group-hover:translate-x-0 whitespace-nowrap z-50 font-sans tracking-wide">
                        {item.label}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Workspace Stats & Pulse Status */}
      <div className={`p-4 border-t border-zinc-900/60 bg-zinc-900/10 flex flex-col gap-2.5 transition-all duration-300 ${
        isCollapsed ? 'items-center px-0' : 'px-4'
      }`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 shrink-0 rounded-lg bg-zinc-900/60 border border-zinc-850 flex items-center justify-center relative">
            <RobotIcon size={14} className="text-zinc-400" />
          </div>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-zinc-300 truncate">
                AI Core Online
              </p>
              <p className="text-[9px] text-zinc-550 font-mono truncate uppercase tracking-wider mt-0.5">
                {crewName || 'Untitled Workspace'}
              </p>
            </div>
          )}
        </div>

        {!isCollapsed && (
          <div className="grid grid-cols-2 gap-2 text-[10px] bg-zinc-950/60 border border-zinc-900/80 p-2 rounded-lg font-mono text-center select-none">
            <div className="border-r border-zinc-900/80">
              <div className="text-zinc-600 text-[8px] font-bold uppercase tracking-wider">Agents</div>
              <div className="text-zinc-350 font-extrabold mt-0.5">{agentsCount}</div>
            </div>
            <div>
              <div className="text-zinc-600 text-[8px] font-bold uppercase tracking-wider">Tasks</div>
              <div className="text-zinc-350 font-extrabold mt-0.5">{tasksCount}</div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
