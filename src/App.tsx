import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import LandingView from './components/LandingView';
import AgentStudio from './components/AgentStudio';
import TaskStudio from './components/TaskStudio';
import VisualCanvas from './components/VisualCanvas';
import CodeExporter from './components/CodeExporter';
import ProviderSettingsView from './components/ProviderSettings';
import RunConsole from './components/RunConsole';
import ChatView from './components/ChatView';
import ToolStudio from './components/ToolStudio';
import TemplatesView from './components/TemplatesView';
import type { Agent, Task, Crew, ProviderSettings, RunHistoryItem, Tool } from './types/studio';
import { INITIAL_AGENTS, INITIAL_TASKS, INITIAL_CREW, INITIAL_SETTINGS } from './utils/defaults';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('landing');
  
  // State initialization with localStorage sync
  const [agents, setAgents] = useState<Agent[]>(() => {
    const saved = localStorage.getItem('crew_studio_agents');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Agent[];
        let migrated = false;
        const result = parsed.map(a => {
          if (a.llmProvider === 'ollama' && (a.llmModel === 'llama3' || a.llmModel === 'rafw007/gemma4-26b-claude-coder:latest')) {
            migrated = true;
            return { ...a, llmModel: 'gemma4:26b-a4b-it-qat' };
          }
          return a;
        });
        if (migrated) {
          localStorage.setItem('crew_studio_agents', JSON.stringify(result));
        }
        return result;
      } catch (e) {}
    }
    return INITIAL_AGENTS;
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('crew_studio_tasks');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Task[];
        let migrated = false;
        const result = parsed.map(t => {
          if (t.description.includes('regarding the target topic. Synthesize three key talking points.')) {
            migrated = true;
            return {
              ...t,
              description: t.description.replace('regarding the target topic. Synthesize three key talking points.', 'regarding {topic}. Synthesize three key talking points.')
            };
          }
          return t;
        });
        if (migrated) {
          localStorage.setItem('crew_studio_tasks', JSON.stringify(result));
        }
        return result;
      } catch (e) {}
    }
    return INITIAL_TASKS;
  });

  const [crew, setCrew] = useState<Crew>(() => {
    const saved = localStorage.getItem('crew_studio_crew');
    return saved ? JSON.parse(saved) : INITIAL_CREW;
  });

  const [settings, setSettings] = useState<ProviderSettings>(() => {
    const saved = localStorage.getItem('crew_studio_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as ProviderSettings;
        let migrated = false;
        if (parsed.ollama && (parsed.ollama.defaultModel === 'llama3' || parsed.ollama.defaultModel === 'rafw007/gemma4-26b-claude-coder:latest' || !parsed.ollama.defaultModel)) {
          parsed.ollama.defaultModel = 'gemma4:26b-a4b-it-qat';
          migrated = true;
        }
        if (!parsed.serper) {
          parsed.serper = { apiKey: '' };
          migrated = true;
        }
        if (migrated) {
          localStorage.setItem('crew_studio_settings', JSON.stringify(parsed));
        }
        return parsed;
      } catch (e) {}
    }
    return INITIAL_SETTINGS;
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [customTools, setCustomTools] = useState<Tool[]>(() => {
    const saved = localStorage.getItem('crew_studio_custom_tools');
    return saved ? JSON.parse(saved) : [];
  });

  const [runHistory, setRunHistory] = useState<RunHistoryItem[]>(() => {
    const saved = localStorage.getItem('crew_run_history');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('crew_studio_custom_tools', JSON.stringify(customTools));
  }, [customTools]);

  const [runInputs, setRunInputs] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('crew_run_inputs');
    return saved ? JSON.parse(saved) : {};
  });

  const [finalResult, setFinalResult] = useState<string | null>(() => {
    return localStorage.getItem('crew_final_result') || null;
  });

  useEffect(() => {
    localStorage.setItem('crew_run_inputs', JSON.stringify(runInputs));
  }, [runInputs]);

  useEffect(() => {
    if (finalResult) {
      localStorage.setItem('crew_final_result', finalResult);
    } else {
      localStorage.removeItem('crew_final_result');
    }
  }, [finalResult]);

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Persist states
  useEffect(() => {
    localStorage.setItem('crew_studio_agents', JSON.stringify(agents));
  }, [agents]);

  useEffect(() => {
    localStorage.setItem('crew_studio_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('crew_studio_crew', JSON.stringify(crew));
  }, [crew]);

  useEffect(() => {
    localStorage.setItem('crew_studio_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('crew_run_history', JSON.stringify(runHistory));
  }, [runHistory]);

  // Automatically fetch and sync local Ollama models list on startup
  useEffect(() => {
    const fetchOllamaModels = async () => {
      const url = settings.ollama.baseUrl || 'http://localhost:11434';
      try {
        const res = await fetch('/api/ollama/tags', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ url })
        });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.models)) {
            const modelNames = data.models.map((m: any) => m.name);
            setSettings(prev => ({
              ...prev,
              ollama: {
                ...prev.ollama,
                models: modelNames
              }
            }));
          }
        }
      } catch (e) {
        // silent fallback
      }
    };
    fetchOllamaModels();
  }, [settings.ollama.baseUrl]);

  // Callbacks
  const handleSaveAgent = (savedAgent: Agent) => {
    setAgents(prev => {
      const exists = prev.some(a => a.id === savedAgent.id);
      if (exists) {
        return prev.map(a => a.id === savedAgent.id ? savedAgent : a);
      } else {
        return [...prev, savedAgent];
      }
    });

    // Automatically add agent to crew list if new
    setCrew(prev => {
      if (!prev.agentIds.includes(savedAgent.id)) {
        return {
          ...prev,
          agentIds: [...prev.agentIds, savedAgent.id]
        };
      }
      return prev;
    });
  };

  const handleDeleteAgent = (id: string) => {
    setAgents(prev => prev.filter(a => a.id !== id));
    // Remove references in tasks
    setTasks(prev => prev.filter(t => t.agentId !== id));
    // Remove references in crew
    setCrew(prev => ({
      ...prev,
      agentIds: prev.agentIds.filter(aid => aid !== id),
      managerAgentId: prev.managerAgentId === id ? undefined : prev.managerAgentId
    }));
  };

  const handleSaveTask = (savedTask: Task) => {
    setTasks(prev => {
      const exists = prev.some(t => t.id === savedTask.id);
      if (exists) {
        return prev.map(t => t.id === savedTask.id ? savedTask : t);
      } else {
        return [...prev, savedTask];
      }
    });

    // Automatically add task to crew list if new
    setCrew(prev => {
      if (!prev.taskIds.includes(savedTask.id)) {
        return {
          ...prev,
          taskIds: [...prev.taskIds, savedTask.id]
        };
      }
      return prev;
    });
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    // Remove references in crew
    setCrew(prev => ({
      ...prev,
      taskIds: prev.taskIds.filter(tid => tid !== id)
    }));
  };

  const handleUpdateCrew = (updatedCrew: Crew) => {
    setCrew(updatedCrew);
  };

  const handleLoadTemplate = (
    tAgents: Agent[], 
    tTasks: Task[], 
    tCrew: Crew, 
    tPositions?: Record<string, { x: number; y: number }>,
    tGroups?: any[]
  ) => {
    setAgents(tAgents);
    setTasks(tTasks);
    setCrew(tCrew);
    if (tPositions) {
      localStorage.setItem('crew_canvas_node_positions', JSON.stringify(tPositions));
    }
    if (tGroups) {
      localStorage.setItem('crew_canvas_groups', JSON.stringify(tGroups));
    } else {
      localStorage.removeItem('crew_canvas_groups');
    }
    setActiveTab('studio'); // Jump straight to Visual Canvas
  };

  const handleStartFresh = () => {
    setAgents([]);
    setTasks([]);
    setCrew({
      name: 'Custom Agent Crew',
      process: 'sequential',
      agentIds: [],
      taskIds: [],
      verbose: true,
      memory: false
    });
    setActiveTab('agents'); // Navigate to Agent Builder
  };

  const handleImportConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.agents && data.tasks && data.crew) {
          setAgents(data.agents);
          setTasks(data.tasks);
          setCrew(data.crew);
          setActiveTab('studio');
          setToast({ message: 'Configuration imported successfully!', type: 'success' });
        } else {
          setToast({ message: 'Invalid file format. Make sure the JSON contains agents, tasks, and crew fields.', type: 'error' });
        }
      } catch (err) {
        setToast({ message: 'Failed to parse JSON file.', type: 'error' });
      }
    };
    reader.readAsText(file);
  };

  const handleExportWorkspace = () => {
    const workspaceData = {
      agents,
      tasks,
      crew
    };
    const blob = new Blob([JSON.stringify(workspaceData, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `crewai_workspace_${safeName(crew.name)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const safeName = (str: string) => {
    return str.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
  };

  // Rendering Views
  const renderActiveView = () => {
    switch (activeTab) {
      case 'landing':
        return (
          <LandingView
            onStartFresh={handleStartFresh}
            onImportConfig={handleImportConfig}
            setActiveTab={setActiveTab}
          />
        );
      case 'templates':
        return (
          <TemplatesView
            onLoadTemplate={handleLoadTemplate}
            setActiveTab={setActiveTab}
          />
        );
      case 'agents':
        return (
          <AgentStudio
            agents={agents}
            onSaveAgent={handleSaveAgent}
            onDeleteAgent={handleDeleteAgent}
            settings={settings}
            customTools={customTools}
          />
        );
      case 'tasks':
        return (
          <TaskStudio
            tasks={tasks}
            agents={agents}
            onSaveTask={handleSaveTask}
            onDeleteTask={handleDeleteTask}
            onNavigateToAgents={() => setActiveTab('agents')}
            customTools={customTools}
          />
        );
      case 'tools':
        return (
          <ToolStudio
            customTools={customTools}
            setCustomTools={setCustomTools}
          />
        );
      case 'studio':
        return (
          <VisualCanvas
            agents={agents}
            tasks={tasks}
            crew={crew}
            onUpdateCrew={handleUpdateCrew}
            settings={settings}
            runInputs={runInputs}
            setRunInputs={setRunInputs}
            finalResult={finalResult}
            setFinalResult={setFinalResult}
            onUpdateAgents={setAgents}
            onUpdateTasks={setTasks}
            runHistory={runHistory}
            setRunHistory={setRunHistory}
            customTools={customTools}
          />
        );
      case 'exporter':
        return (
          <CodeExporter
            agents={agents}
            tasks={tasks}
            crew={crew}
            settings={settings}
            customTools={customTools}
          />
        );
      case 'runner':
        return (
          <RunConsole
            agents={agents}
            tasks={tasks}
            crew={crew}
            settings={settings}
            runInputs={runInputs}
            finalResult={finalResult}
            setFinalResult={setFinalResult}
            runHistory={runHistory}
            setRunHistory={setRunHistory}
            customTools={customTools}
          />
        );
      case 'chat':
        return (
          <ChatView
            settings={settings}
            agents={agents}
            customTools={customTools}
          />
        );
      case 'settings':
        return (
          <ProviderSettingsView
            settings={settings}
            onSaveSettings={setSettings}
          />
        );
      default:
        return <div className="p-8 text-center text-zinc-500 text-xs">Unknown View tab.</div>;
    }
  };

  return (
    <div className="flex w-screen h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        crewName={crew.name} 
        agentsCount={agents.length}
        tasksCount={tasks.length}
      />

      {/* Main Panel Surface */}
      <main className="flex-1 flex flex-col overflow-hidden bg-zinc-950 relative">
        {/* Workspace Quick Toolbar (Header except for canvas/exporter tabs which have their own headers) */}
        {activeTab !== 'studio' && activeTab !== 'runner' && activeTab !== 'exporter' && activeTab !== 'chat' && (
          <header className="h-16 shrink-0 bg-zinc-900/10 border-b border-zinc-850 px-8 flex items-center justify-between z-10 select-none">
            <span className="text-xs font-mono tracking-wider text-zinc-500 uppercase">
              Workspace Scope: {crew.name}
            </span>
            <div className="flex gap-4">
              <button
                onClick={handleExportWorkspace}
                className="text-xs text-zinc-400 hover:text-zinc-200 font-semibold cursor-pointer"
              >
                Export Workspace JSON
              </button>
            </div>
          </header>
        )}

        <div className="flex-1 min-h-0 relative flex flex-col">
          {renderActiveView()}
        </div>
      </main>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md text-xs font-semibold select-none">
          <div className={`w-1.5 h-1.5 rounded-full ${
            toast.type === 'success' ? 'bg-emerald-400' : 'bg-rose-400'
          }`} />
          <span className={toast.type === 'success' ? 'text-emerald-400' : 'text-rose-400'}>
            {toast.message}
          </span>
        </div>
      )}
    </div>
  );
}
