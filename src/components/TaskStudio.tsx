import React, { useState } from 'react';
import { 
  PlusIcon, 
  TrashIcon, 
  CheckIcon, 
  ListChecksIcon, 
  InfoIcon, 
  WarningIcon 
} from '@phosphor-icons/react';
import type { Task, Agent, Tool } from '../types/studio';
import { DEFAULT_TOOLS } from '../utils/defaults';

interface TaskStudioProps {
  tasks: Task[];
  agents: Agent[];
  onSaveTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onNavigateToAgents: () => void;
  customTools: Tool[];
}

export default function TaskStudio({ 
  tasks, 
  agents, 
  onSaveTask, 
  onDeleteTask,
  onNavigateToAgents,
  customTools
}: TaskStudioProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    tasks.length > 0 ? tasks[0].id : null
  );

  // Local form state
  const [formDesc, setFormDesc] = useState('');
  const [formExpected, setFormExpected] = useState('');
  const [formAgentId, setFormAgentId] = useState('');
  const [formAsync, setFormAsync] = useState(false);
  const [formTools, setFormTools] = useState<string[]>([]);

  // Load task data into form
  const loadTask = (task: Task) => {
    setSelectedTaskId(task.id);
    setFormDesc(task.description);
    setFormExpected(task.expectedOutput);
    setFormAgentId(task.agentId);
    setFormAsync(task.asyncExecution);
    setFormTools(task.tools);
  };

  // Prepare form for a new task
  const handleNewTask = () => {
    setSelectedTaskId('new');
    setFormDesc('');
    setFormExpected('');
    setFormAgentId(agents.length > 0 ? agents[0].id : '');
    setFormAsync(false);
    setFormTools([]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDesc || !formExpected || !formAgentId) return;

    const id = selectedTaskId === 'new' ? `task-${Date.now()}` : (selectedTaskId as string);
    const savedTask: Task = {
      id,
      description: formDesc,
      expectedOutput: formExpected,
      agentId: formAgentId,
      asyncExecution: formAsync,
      tools: formTools
    };

    onSaveTask(savedTask);
    setSelectedTaskId(id);
  };

  // Handle Tool toggles
  const handleToolToggle = (toolId: string) => {
    if (formTools.includes(toolId)) {
      setFormTools(formTools.filter(t => t !== toolId));
    } else {
      setFormTools([...formTools, toolId]);
    }
  };

  const activeTask = tasks.find(t => t.id === selectedTaskId);
  const isEditing = selectedTaskId !== null && selectedTaskId !== 'new';

  React.useEffect(() => {
    if (activeTask) {
      loadTask(activeTask);
    } else if (selectedTaskId === 'new') {
      // Keep empty except for default agent
      if (agents.length > 0 && !formAgentId) {
        setFormAgentId(agents[0].id);
      }
    } else if (tasks.length > 0) {
      loadTask(tasks[0]);
    } else {
      handleNewTask();
    }
  }, [selectedTaskId, tasks.length, agents.length]);

  return (
    <div className="flex-1 flex overflow-hidden h-full">
      {/* Left List Pane */}
      <div className="w-80 border-r border-zinc-850 flex flex-col bg-zinc-900/10 select-none">
        <div className="p-4 border-b border-zinc-800/80 flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Tasks</h2>
          <button
            onClick={handleNewTask}
            disabled={agents.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 text-xs font-bold transition-all cursor-pointer"
          >
            <PlusIcon size={14} weight="bold" /> New Task
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {tasks.map((task, index) => {
            const isSelected = task.id === selectedTaskId;
            const assignedAgent = agents.find(a => a.id === task.agentId);
            return (
              <div
                key={task.id}
                onClick={() => loadTask(task)}
                className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-zinc-800/40 border-emerald-500/30 glow-emerald'
                    : 'bg-zinc-900/20 border-zinc-800/50 hover:border-zinc-800 hover:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-md ${isSelected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                    <ListChecksIcon size={16} />
                  </div>
                  <h3 className="text-xs font-bold text-zinc-200 truncate">Task {index + 1}</h3>
                  {task.asyncExecution && (
                    <span className="ml-auto text-[8px] font-mono bg-cyan-500/15 text-cyan-400 px-1.5 py-0.5 rounded border border-cyan-500/10">
                      ASYNC
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mt-2 line-clamp-2 leading-relaxed">
                  {task.description}
                </p>
                <div className="flex items-center justify-between border-t border-zinc-850 mt-3 pt-2">
                  <span className="text-[10px] text-zinc-500">Performer:</span>
                  <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/5 px-1.5 py-0.5 rounded border border-emerald-500/10">
                    {assignedAgent ? assignedAgent.name : 'Unassigned'}
                  </span>
                </div>
              </div>
            );
          })}

          {tasks.length === 0 && (
            <div className="h-48 flex flex-col items-center justify-center text-center text-zinc-500 p-4">
              <ListChecksIcon size={32} className="mb-2 text-zinc-600" />
              <p className="text-xs">No tasks configured yet</p>
              {agents.length > 0 ? (
                <button
                  onClick={handleNewTask}
                  className="mt-3 text-xs text-emerald-400 font-semibold hover:underline"
                >
                  Create your first task
                </button>
              ) : (
                <p className="text-[10px] text-zinc-600 mt-2">Create an agent first to assign tasks.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Configuration Form */}
      <form onSubmit={handleSave} className="flex-1 flex flex-col bg-zinc-950 overflow-y-auto">
        {agents.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 max-w-xl mx-auto text-center space-y-4 select-none">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <WarningIcon size={24} />
            </div>
            <h3 className="text-base font-bold text-zinc-200">No Agents Configured</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              CrewAI tasks require an assigned agent to run. Please configure at least one agent profile in the Agent Studio before designing tasks.
            </p>
            <button
              type="button"
              onClick={onNavigateToAgents}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold transition-all cursor-pointer"
            >
              Go to Agent Studio
            </button>
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-zinc-850 flex items-center justify-between select-none">
              <div>
                <h2 className="text-sm font-bold text-zinc-100">
                  {selectedTaskId === 'new' ? 'New Task Definition' : 'Configure Task'}
                </h2>
                <p className="text-[10px] text-zinc-500 mt-0.5 font-mono">
                  {selectedTaskId === 'new' ? 'CREATE_TASK_STATE' : `TASK_ID: ${selectedTaskId}`}
                </p>
              </div>
              
              <div className="flex gap-3">
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteTask(selectedTaskId as string);
                      setSelectedTaskId(tasks.length > 0 ? tasks[0].id : null);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-rose-500/30 hover:bg-rose-500/5 text-zinc-400 hover:text-rose-400 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <TrashIcon size={14} /> Delete
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!formDesc || !formExpected || !formAgentId}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 text-xs font-bold transition-all cursor-pointer"
                >
                  <CheckIcon size={14} weight="bold" /> Save Task
                </button>
              </div>
            </div>

            <div className="p-8 space-y-6 max-w-3xl">
              {/* Description */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
                  Detailed Task Description
                  <span className="group relative text-zinc-600 hover:text-zinc-400 cursor-pointer">
                    <InfoIcon size={12} />
                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block w-64 p-2 bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 rounded shadow-xl leading-normal z-20">
                      Define the exact instructions. What needs to be searched, compiled, or written? E.g., "Analyze the tech blog text and extract key architectural diagrams."
                    </span>
                  </span>
                </label>
                <textarea
                  placeholder="e.g. Investigate the rise of open-source agent frameworks in 2026. Focus specifically on..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  rows={4}
                  className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 resize-none leading-relaxed"
                  required
                />
              </div>

              {/* Expected Output */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
                  Expected Output Definition
                  <span className="group relative text-zinc-600 hover:text-zinc-400 cursor-pointer">
                    <InfoIcon size={12} />
                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block w-64 p-2 bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 rounded shadow-xl leading-normal z-20">
                      Specify the format. E.g., "A bulleted list of 5 items," or "A markdown table containing company name and URL."
                    </span>
                  </span>
                </label>
                <textarea
                  placeholder="e.g. A 4-bullet point synthesis containing: current landscape, key architectural advantages..."
                  value={formExpected}
                  onChange={(e) => setFormExpected(e.target.value)}
                  rows={3}
                  className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 resize-none leading-relaxed"
                  required
                />
              </div>

              {/* Assigned Agent */}
              <div className="grid grid-cols-2 gap-6 items-end">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-400 block">Assigned Performer Agent</label>
                  <select
                    value={formAgentId}
                    onChange={(e) => setFormAgentId(e.target.value)}
                    className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                  >
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name} ({agent.role})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Async Execution Toggle Card */}
                <div 
                  onClick={() => setFormAsync(!formAsync)}
                  className={`p-3 rounded-lg border transition-all cursor-pointer select-none flex gap-2 items-center ${
                    formAsync 
                      ? 'bg-cyan-500/5 border-cyan-500/20 text-zinc-200' 
                      : 'bg-zinc-900/10 border-zinc-850 text-zinc-400 hover:border-zinc-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={formAsync}
                    readOnly
                    className="accent-cyan-500 pointer-events-none"
                  />
                  <div>
                    <h4 className="text-xs font-bold">Asynchronous Execution</h4>
                    <p className="text-[9px] text-zinc-500 leading-none mt-0.5">Run concurrently with other tasks.</p>
                  </div>
                </div>
              </div>

              {/* Task specific Tools override */}
              <div className="border-t border-zinc-900 pt-6 space-y-4">
                <div>
                  <h3 className="text-xs font-mono font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                    Task Tool Overrides
                    <span className="group relative text-zinc-600 hover:text-zinc-400 cursor-pointer normal-case font-sans">
                      <InfoIcon size={12} />
                      <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block w-64 p-2 bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 rounded shadow-xl leading-normal z-20">
                        Select tools specifically for this task execution. If none are selected, the agent will use its default assigned tools.
                      </span>
                    </span>
                  </h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[...DEFAULT_TOOLS, ...customTools].map((tool) => {
                    const isSelected = formTools.includes(tool.id);
                    return (
                      <div
                        key={tool.id}
                        onClick={() => handleToolToggle(tool.id)}
                        className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer select-none flex gap-3 items-start ${
                          isSelected
                            ? 'bg-emerald-500/5 border-emerald-500/20 text-zinc-100'
                            : 'bg-zinc-900/15 border-zinc-850 text-zinc-400 hover:border-zinc-800'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          readOnly
                          className="mt-0.5 accent-emerald-500 shrink-0 pointer-events-none"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-xs font-bold text-zinc-200">{tool.name}</h4>
                            <span className="text-[8px] font-mono uppercase bg-zinc-800/80 px-1 py-0.5 rounded text-zinc-500">
                              {tool.category}
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-500 mt-1 leading-normal">
                            {tool.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
