import React, { useState } from 'react';
import { 
  PlusIcon, 
  TrashIcon, 
  CheckIcon, 
  RobotIcon, 
  InfoIcon 
} from '@phosphor-icons/react';
import type { Agent, ProviderSettings, Tool } from '../types/studio';
import { LLM_MODELS, DEFAULT_TOOLS } from '../utils/defaults';

interface AgentStudioProps {
  agents: Agent[];
  onSaveAgent: (agent: Agent) => void;
  onDeleteAgent: (id: string) => void;
  settings: ProviderSettings;
  customTools: Tool[];
}

export default function AgentStudio({ agents, onSaveAgent, onDeleteAgent, settings, customTools }: AgentStudioProps) {
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(
    agents.length > 0 ? agents[0].id : null
  );
  
  // Local form state
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formGoal, setFormGoal] = useState('');
  const [formBackstory, setFormBackstory] = useState('');
  const [formProvider, setFormProvider] = useState<Agent['llmProvider']>('gemini');
  const [formModel, setFormModel] = useState('gemini-2.5-flash');
  const [formTemp, setFormTemp] = useState(0.5);
  const [formVerbose, setFormVerbose] = useState(true);
  const [formMemory, setFormMemory] = useState(false);
  const [formDelegation, setFormDelegation] = useState(false);
  const [formTools, setFormTools] = useState<string[]>([]);
  const [formManagerId, setFormManagerId] = useState('');

  // Load agent data into form
  const loadAgent = (agent: Agent) => {
    setSelectedAgentId(agent.id);
    setFormName(agent.name);
    setFormRole(agent.role);
    setFormGoal(agent.goal);
    setFormBackstory(agent.backstory);
    setFormProvider(agent.llmProvider);
    setFormModel(agent.llmModel);
    setFormTemp(agent.temperature);
    setFormVerbose(agent.verbose);
    setFormMemory(agent.memory);
    setFormDelegation(agent.allowDelegation);
    setFormTools(agent.tools);
    setFormManagerId(agent.managerId || '');
  };

  // Prepare form for a new agent
  const handleNewAgent = () => {
    setSelectedAgentId('new');
    setFormName('');
    setFormRole('');
    setFormGoal('');
    setFormBackstory('');
    setFormProvider('gemini');
    setFormModel('gemini-2.5-flash');
    setFormTemp(0.5);
    setFormVerbose(true);
    setFormMemory(false);
    setFormDelegation(false);
    setFormTools([]);
    setFormManagerId('');
  };

  // Handle provider change and update to default model for that provider
  const handleProviderChange = (provider: Agent['llmProvider']) => {
    setFormProvider(provider);
    if (provider === 'ollama') {
      setFormModel(settings.ollama.defaultModel || 'gemma4:26b-a4b-it-qat');
    } else if (provider === 'deepseek') {
      setFormModel(settings.deepseek?.defaultModel || 'deepseek-chat');
    } else if (provider === 'grok') {
      setFormModel(settings.grok?.defaultModel || 'grok-2-1212');
    } else if (provider === 'lmstudio') {
      setFormModel(settings.lmstudio?.defaultModel || 'custom');
    } else if (provider === 'bedrock') {
      setFormModel(settings.bedrock?.defaultModel || 'anthropic.claude-3-5-sonnet-20241022-v2:0');
    } else {
      const models = LLM_MODELS.filter(m => m.provider === provider);
      if (models.length > 0) {
        setFormModel(models[0].model);
      }
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formRole) return;

    const id = selectedAgentId === 'new' ? `agent-${Date.now()}` : (selectedAgentId as string);
    const savedAgent: Agent = {
      id,
      name: formName,
      role: formRole,
      goal: formGoal,
      backstory: formBackstory,
      llmProvider: formProvider,
      llmModel: formModel,
      temperature: formTemp,
      verbose: formVerbose,
      memory: formMemory,
      allowDelegation: formDelegation,
      tools: formTools,
      managerId: formManagerId || undefined
    };

    onSaveAgent(savedAgent);
    setSelectedAgentId(id);
  };

  // Handle Tool toggles
  const handleToolToggle = (toolId: string) => {
    if (formTools.includes(toolId)) {
      setFormTools(formTools.filter(t => t !== toolId));
    } else {
      setFormTools([...formTools, toolId]);
    }
  };

  // Load the first agent in form on initial render if selectedAgentId is null
  const activeAgent = agents.find(a => a.id === selectedAgentId);
  const isEditing = selectedAgentId !== null && selectedAgentId !== 'new';

  React.useEffect(() => {
    if (activeAgent) {
      loadAgent(activeAgent);
    } else if (selectedAgentId === 'new') {
      // Keep form empty
    } else if (agents.length > 0) {
      loadAgent(agents[0]);
    } else {
      handleNewAgent();
    }
  }, [selectedAgentId, agents.length]);

  return (
    <div className="flex-1 flex overflow-hidden h-full">
      {/* Left List Pane */}
      <div className="w-80 border-r border-zinc-850 flex flex-col bg-zinc-900/10 select-none">
        <div className="p-4 border-b border-zinc-800/80 flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Agents</h2>
          <button
            onClick={handleNewAgent}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold transition-all cursor-pointer"
          >
            <PlusIcon size={14} weight="bold" /> New Agent
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {agents.map((agent) => {
            const isSelected = agent.id === selectedAgentId;
            return (
              <div
                key={agent.id}
                onClick={() => loadAgent(agent)}
                className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-zinc-800/40 border-emerald-500/30 glow-emerald'
                    : 'bg-zinc-900/20 border-zinc-800/50 hover:border-zinc-800 hover:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-md ${isSelected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                    <RobotIcon size={16} />
                  </div>
                  <h3 className="text-xs font-bold text-zinc-200 truncate">{agent.name}</h3>
                  <span className="ml-auto text-[9px] font-mono text-zinc-500 uppercase">
                    {agent.llmProvider}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-2 line-clamp-1 italic font-medium">
                  {agent.role}
                </p>
                <div className="flex gap-1.5 flex-wrap mt-3">
                  {agent.tools.map((t) => (
                    <span key={t} className="text-[9px] font-mono bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">
                      {t}
                    </span>
                  ))}
                  {agent.tools.length === 0 && (
                    <span className="text-[9px] font-mono text-zinc-600">No tools</span>
                  )}
                </div>
              </div>
            );
          })}

          {agents.length === 0 && (
            <div className="h-48 flex flex-col items-center justify-center text-center text-zinc-500 p-4">
              <RobotIcon size={32} className="mb-2 text-zinc-600" />
              <p className="text-xs">No agents configured yet</p>
              <button
                onClick={handleNewAgent}
                className="mt-3 text-xs text-emerald-400 font-semibold hover:underline"
              >
                Create your first agent
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Configuration Form */}
      <form onSubmit={handleSave} className="flex-1 flex flex-col bg-zinc-950 overflow-y-auto">
        <div className="p-4 border-b border-zinc-850 flex items-center justify-between select-none">
          <div>
            <h2 className="text-sm font-bold text-zinc-100">
              {selectedAgentId === 'new' ? 'New Agent Profile' : `Configure: ${formName || 'Agent'}`}
            </h2>
            <p className="text-[10px] text-zinc-500 mt-0.5 font-mono">
              {selectedAgentId === 'new' ? 'CREATE_AGENT_STATE' : `AGENT_ID: ${selectedAgentId}`}
            </p>
          </div>
          
          <div className="flex gap-3">
            {isEditing && (
              <button
                type="button"
                onClick={() => {
                  onDeleteAgent(selectedAgentId as string);
                  setSelectedAgentId(agents.length > 0 ? agents[0].id : null);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-rose-500/30 hover:bg-rose-500/5 text-zinc-400 hover:text-rose-400 text-xs font-semibold transition-all cursor-pointer"
              >
                <TrashIcon size={14} /> Delete
              </button>
            )}
            <button
              type="submit"
              disabled={!formName || !formRole}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 text-xs font-bold transition-all cursor-pointer"
            >
              <CheckIcon size={14} weight="bold" /> Save Agent
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6 max-w-3xl">
          {/* Section: Identity */}
          <div className="space-y-4">
            <h3 className="text-xs font-mono font-bold text-zinc-500 uppercase tracking-wider">Identity & Role</h3>
            
            <div className="grid grid-cols-3 gap-6">
              <div className="col-span-1 space-y-2">
                <label className="text-xs font-semibold text-zinc-400 block">Agent Name</label>
                <input
                  type="text"
                  placeholder="e.g. Aiden"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/50"
                  required
                />
              </div>
              <div className="col-span-1 space-y-2">
                <label className="text-xs font-semibold text-zinc-400 block">Role / Specialty</label>
                <input
                  type="text"
                  placeholder="e.g. Senior Market Research Analyst"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/50"
                  required
                />
              </div>
              <div className="col-span-1 space-y-2">
                <label className="text-xs font-semibold text-zinc-400 block">Reporting Manager</label>
                <select
                  value={formManagerId}
                  onChange={(e) => setFormManagerId(e.target.value)}
                  className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-105 focus:outline-none focus:border-emerald-500/50"
                >
                  <option value="">No Manager (Top Level)</option>
                  {agents.filter(a => a.id !== selectedAgentId).map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.role})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
                Goal / Core Objective
                <span className="group relative text-zinc-600 hover:text-zinc-400 cursor-pointer">
                  <InfoIcon size={12} />
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block w-64 p-2 bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 rounded shadow-xl leading-normal z-20">
                    What does this agent try to achieve? E.g., "Analyze stock prices and identify anomalies."
                  </span>
                </span>
              </label>
              <textarea
                placeholder="e.g. Uncover deep insights, statistics, and industry trends on any given topic..."
                value={formGoal}
                onChange={(e) => setFormGoal(e.target.value)}
                rows={2}
                className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 resize-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
                Backstory / Context Profile
                <span className="group relative text-zinc-600 hover:text-zinc-400 cursor-pointer">
                  <InfoIcon size={12} />
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block w-64 p-2 bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 rounded shadow-xl leading-normal z-20">
                    Provide character, skills, and context. E.g., "A seasoned quantitative expert who notices minor discrepancies in data streams."
                  </span>
                </span>
              </label>
              <textarea
                placeholder="e.g. Equipped with analytical precision, Aiden excels at scouring database sources..."
                value={formBackstory}
                onChange={(e) => setFormBackstory(e.target.value)}
                rows={3}
                className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 resize-none"
              />
            </div>
          </div>

          {/* Section: LLM Model Configurations */}
          <div className="border-t border-zinc-900 pt-6 space-y-4">
            <h3 className="text-xs font-mono font-bold text-zinc-500 uppercase tracking-wider">LLM & Temperature</h3>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 block">LLM Provider</label>
                <select
                  value={formProvider}
                  onChange={(e) => handleProviderChange(e.target.value as Agent['llmProvider'])}
                  className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                >
                  <option value="gemini">Gemini (Google)</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                  <option value="deepseek">DeepSeek</option>
                  <option value="grok">Grok (xAI)</option>
                  <option value="groq">Groq</option>
                  <option value="ollama">Ollama (Local)</option>
                  <option value="lmstudio">LM Studio (Local)</option>
                  <option value="bedrock">Amazon Bedrock</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 block">Model</label>
                {(() => {
                  const presets = formProvider === 'ollama'
                    ? (settings.ollama.models || [])
                    : (formProvider === 'lmstudio' 
                        ? [settings.lmstudio?.defaultModel || 'custom']
                        : LLM_MODELS.filter(m => m.provider === formProvider).map(m => m.model));

                  const defaultModel = formProvider === 'ollama'
                    ? (settings.ollama.defaultModel || 'gemma4:26b-a4b-it-qat')
                    : (formProvider === 'deepseek'
                        ? (settings.deepseek?.defaultModel || 'deepseek-chat')
                        : formProvider === 'grok'
                          ? (settings.grok?.defaultModel || 'grok-2-1212')
                          : formProvider === 'lmstudio'
                            ? (settings.lmstudio?.defaultModel || 'custom')
                            : formProvider === 'bedrock'
                              ? (settings.bedrock?.defaultModel || 'anthropic.claude-3-5-sonnet-20241022-v2:0')
                              : (formProvider === 'openai' 
                                  ? 'gpt-4o-mini' 
                                  : formProvider === 'anthropic' 
                                    ? 'claude-3-5-sonnet' 
                                    : formProvider === 'groq' 
                                      ? 'llama-3.3-70b-versatile' 
                                      : 'gemini-2.5-flash'));

                  const isPreset = presets.includes(formModel);

                  return (
                    <div className="space-y-2">
                      <select
                        value={isPreset ? formModel : 'custom'}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val !== 'custom') {
                            setFormModel(val);
                          } else {
                            setFormModel(defaultModel);
                          }
                        }}
                        className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50 font-mono cursor-pointer"
                      >
                        {formProvider === 'ollama' ? (
                          <>
                            {presets.map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                            {presets.length === 0 && (
                              <option value={defaultModel}>{defaultModel}</option>
                            )}
                          </>
                        ) : (
                          LLM_MODELS.filter(m => m.provider === formProvider).map(m => (
                            <option key={m.model} value={m.model}>{m.label}</option>
                          ))
                        )}
                        <option value="custom">Custom Model ID...</option>
                      </select>

                      {!isPreset && (
                        <input
                          type="text"
                          placeholder={`Enter custom ${formProvider} model ID...`}
                          value={formModel}
                          onChange={(e) => setFormModel(e.target.value)}
                          className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/50 font-mono mt-1.5"
                        />
                      )}

                      {formProvider === 'ollama' && presets.length === 0 && (
                        <span className="text-[10px] text-amber-500/80 block mt-1">
                          ⚠ No loaded models. Test connection in <strong className="font-semibold text-amber-400">LLM Settings</strong> to load your local models automatically.
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-zinc-400">Temperature</label>
                <span className="text-xs font-mono text-emerald-400 font-bold bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10">
                  {formTemp.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={formTemp}
                onChange={(e) => setFormTemp(parseFloat(e.target.value))}
                className="w-full accent-emerald-500"
              />
              <div className="flex justify-between text-[10px] text-zinc-600 font-mono select-none">
                <span>0.0 (Strict / Analytical)</span>
                <span>1.0 (Creative / Imaginative)</span>
              </div>
            </div>
          </div>

          {/* Section: Agent Capabilities & Toggles */}
          <div className="border-t border-zinc-900 pt-6 space-y-4">
            <h3 className="text-xs font-mono font-bold text-zinc-500 uppercase tracking-wider">Behaviors & Features</h3>

            <div className="grid grid-cols-3 gap-6">
              {/* Verbose Toggle */}
              <div 
                onClick={() => setFormVerbose(!formVerbose)}
                className={`p-4 rounded-xl border transition-all cursor-pointer select-none ${
                  formVerbose 
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-zinc-200' 
                    : 'bg-zinc-900/10 border-zinc-850 text-zinc-400 hover:border-zinc-800'
                }`}
              >
                <h4 className="text-xs font-bold">Verbose Logs</h4>
                <p className="text-[10px] text-zinc-500 mt-1.5 leading-relaxed">
                  Stream step-by-step thinking processes during simulator execution.
                </p>
              </div>

              {/* Memory Toggle */}
              <div 
                onClick={() => setFormMemory(!formMemory)}
                className={`p-4 rounded-xl border transition-all cursor-pointer select-none ${
                  formMemory 
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-zinc-200' 
                    : 'bg-zinc-900/10 border-zinc-850 text-zinc-400 hover:border-zinc-800'
                }`}
              >
                <h4 className="text-xs font-bold">Long-Term Memory</h4>
                <p className="text-[10px] text-zinc-500 mt-1.5 leading-relaxed">
                  Allows storing thoughts & context for retrieval in later task iterations.
                </p>
              </div>

              {/* Delegation Toggle */}
              <div 
                onClick={() => setFormDelegation(!formDelegation)}
                className={`p-4 rounded-xl border transition-all cursor-pointer select-none ${
                  formDelegation 
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-zinc-200' 
                    : 'bg-zinc-900/10 border-zinc-850 text-zinc-400 hover:border-zinc-800'
                }`}
              >
                <h4 className="text-xs font-bold">Task Delegation</h4>
                <p className="text-[10px] text-zinc-500 mt-1.5 leading-relaxed">
                  Allows delegating questions or subtasks dynamically to peer agents.
                </p>
              </div>
            </div>
          </div>

          {/* Section: Custom Tools */}
          <div className="border-t border-zinc-900 pt-6 space-y-4">
            <h3 className="text-xs font-mono font-bold text-zinc-500 uppercase tracking-wider">Assigned Search & Utility Tools</h3>
            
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
      </form>
    </div>
  );
}
