import React, { useState, useEffect } from 'react';
import { 
  PlusIcon, 
  TrashIcon, 
  CheckIcon, 
  WrenchIcon, 
  CodeIcon, 
  InfoIcon 
} from '@phosphor-icons/react';
import type { Tool } from '../types/studio';

interface ToolStudioProps {
  customTools: Tool[];
  setCustomTools: React.Dispatch<React.SetStateAction<Tool[]>>;
}

const TOOL_TEMPLATE = (name: string, desc: string, id: string) => {
  const safeFuncName = id.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
  return `@tool("${name}")
def ${safeFuncName}() -> str:
    """${desc}"""
    # Write your custom python tool logic here
    # Remember to return a string result
    return "Custom tool executed successfully!"
`;
};

export default function ToolStudio({ customTools, setCustomTools }: ToolStudioProps) {
  const [selectedToolId, setSelectedToolId] = useState<string | null>(
    customTools.length > 0 ? customTools[0].id : null
  );

  // Form states
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCategory, setFormCategory] = useState('Utility');
  const [formCode, setFormCode] = useState('');

  const loadTool = (tool: Tool) => {
    setSelectedToolId(tool.id);
    setFormName(tool.name);
    setFormDesc(tool.description);
    setFormCategory(tool.category);
    setFormCode(tool.code || TOOL_TEMPLATE(tool.name, tool.description, tool.id));
  };

  const handleNewTool = () => {
    const nextId = `custom-tool-${Date.now()}`;
    setSelectedToolId('new');
    setFormName('HN Reader');
    setFormDesc('Fetches top stories from Hacker News website.');
    setFormCategory('Scrape');
    setFormCode(TOOL_TEMPLATE('HN Reader', 'Fetches top stories from Hacker News website.', nextId));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formDesc) return;

    const isNew = selectedToolId === 'new';
    const id = isNew ? `custom_tool_${Date.now()}` : (selectedToolId as string);

    const updatedTool: Tool = {
      id,
      name: formName,
      description: formDesc,
      category: formCategory,
      type: 'custom',
      code: formCode
    };

    setCustomTools(prev => {
      const exists = prev.some(t => t.id === id);
      if (exists) {
        return prev.map(t => t.id === id ? updatedTool : t);
      } else {
        return [...prev, updatedTool];
      }
    });

    setSelectedToolId(id);
  };

  const handleDelete = (id: string) => {
    setCustomTools(prev => prev.filter(t => t.id !== id));
    setSelectedToolId(customTools.length > 1 ? customTools[0].id : null);
  };

  const activeTool = customTools.find(t => t.id === selectedToolId);
  const isEditing = selectedToolId !== null && selectedToolId !== 'new';

  useEffect(() => {
    if (activeTool) {
      loadTool(activeTool);
    } else if (selectedToolId === 'new') {
      // Form values are pre-filled by handleNewTool
    } else if (customTools.length > 0) {
      loadTool(customTools[0]);
    } else {
      handleNewTool();
    }
  }, [selectedToolId, customTools.length]);

  return (
    <div className="flex-1 flex overflow-hidden h-full">
      {/* Left List Pane */}
      <div className="w-80 border-r border-zinc-850 flex flex-col bg-zinc-900/10 select-none">
        <div className="p-4 border-b border-zinc-800/80 flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Custom Tools</h2>
          <button
            onClick={handleNewTool}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold transition-all cursor-pointer"
          >
            <PlusIcon size={14} weight="bold" /> New Tool
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {customTools.map((tool) => {
            const isSelected = tool.id === selectedToolId;
            return (
              <div
                key={tool.id}
                onClick={() => loadTool(tool)}
                className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-zinc-800/40 border-emerald-500/30 glow-emerald'
                    : 'bg-zinc-900/20 border-zinc-800/50 hover:border-zinc-800 hover:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-md ${isSelected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                    <WrenchIcon size={16} />
                  </div>
                  <h3 className="text-xs font-bold text-zinc-200 truncate">{tool.name}</h3>
                  <span className="ml-auto text-[8px] font-mono bg-emerald-500/10 text-emerald-400 px-1 py-0.5 rounded uppercase">
                    {tool.category}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-2 line-clamp-2 italic font-medium leading-relaxed">
                  {tool.description}
                </p>
              </div>
            );
          })}

          {customTools.length === 0 && (
            <div className="h-48 flex flex-col items-center justify-center text-center text-zinc-500 p-4">
              <WrenchIcon size={32} className="mb-2 text-zinc-650" />
              <p className="text-xs">No custom tools created yet</p>
              <button
                onClick={handleNewTool}
                className="mt-3 text-xs text-emerald-400 font-semibold hover:underline"
              >
                Create your first custom tool
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Code Workspace & Config Form */}
      <form onSubmit={handleSave} className="flex-1 flex flex-col bg-zinc-950 overflow-hidden">
        <div className="p-4 border-b border-zinc-850 flex items-center justify-between select-none shrink-0 bg-zinc-900/10">
          <div>
            <h2 className="text-sm font-bold text-zinc-100">
              {selectedToolId === 'new' ? 'New Custom Tool' : `Edit Tool: ${formName}`}
            </h2>
            <p className="text-[10px] text-zinc-550 mt-0.5 font-mono">
              {selectedToolId === 'new' ? 'CREATE_TOOL_STATE' : `TOOL_ID: ${selectedToolId}`}
            </p>
          </div>
          
          <div className="flex gap-3">
            {isEditing && (
              <button
                type="button"
                onClick={() => handleDelete(selectedToolId as string)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-rose-500/30 hover:bg-rose-500/5 text-zinc-400 hover:text-rose-400 text-xs font-semibold transition-all cursor-pointer"
              >
                <TrashIcon size={14} /> Delete
              </button>
            )}
            <button
              type="submit"
              disabled={!formName || !formDesc}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 text-xs font-bold transition-all cursor-pointer"
            >
              <CheckIcon size={14} weight="bold" /> Save Tool
            </button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Form parameters */}
          <div className="w-80 border-r border-zinc-850/70 p-6 space-y-5 overflow-y-auto shrink-0 select-none">
            <h3 className="text-xs font-mono font-bold text-zinc-550 uppercase tracking-wider">Tool Metadata</h3>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-400 block">Tool Name</label>
              <input
                type="text"
                placeholder="e.g. My Custom Tool"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/50 font-sans"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-400 block">Category</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full text-sm bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500/50"
              >
                <option value="Search">Search</option>
                <option value="Scrape">Scrape</option>
                <option value="Utility">Utility</option>
                <option value="Files">Files</option>
                <option value="Finance">Finance</option>
                <option value="Custom">Custom / Other</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-400 flex items-center gap-1">
                Description / Docstring
                <span className="group relative text-zinc-600 hover:text-zinc-400 cursor-pointer">
                  <InfoIcon size={12} />
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block w-56 p-2 bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 rounded shadow-xl leading-normal z-20">
                    Important: CrewAI models read this description to choose when and how to execute this tool. Be detailed!
                  </span>
                </span>
              </label>
              <textarea
                placeholder="E.g., Scrapes HN titles..."
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                rows={3}
                className="w-full text-xs bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 resize-none leading-relaxed"
                required
              />
            </div>
          </div>

          {/* Code Editor Panel */}
          <div className="flex-1 flex flex-col bg-[#070708] overflow-hidden relative">
            <div className="h-10 border-b border-zinc-850 px-4 flex items-center gap-2 select-none">
              <CodeIcon size={14} className="text-emerald-400" />
              <span className="text-[10px] font-mono text-zinc-450 uppercase tracking-wider">python_tool_executor.py</span>
            </div>
            
            <textarea
              value={formCode}
              onChange={(e) => setFormCode(e.target.value)}
              className="flex-1 w-full bg-transparent p-6 text-zinc-300 font-mono text-xs focus:outline-none resize-none leading-relaxed select-text tab-size-4"
              placeholder="# Write python function here..."
              spellCheck={false}
            />
          </div>
        </div>
      </form>
    </div>
  );
}
