import { useState, useEffect, useRef } from 'react';
import { 
  CpuIcon, 
  RobotIcon, 
  ListChecksIcon, 
  CheckIcon,
  PlayIcon,
  StopIcon,
  TerminalIcon,
  TrashIcon,
  DownloadIcon,
  PlusIcon,
  MinusIcon,
  CornersOutIcon,
  GearIcon,
  CopyIcon
} from '@phosphor-icons/react';
import type { Agent, Task, Crew, ProviderSettings, RunHistoryItem, Tool } from '../types/studio';
import { LLM_MODELS } from '../utils/defaults';

function CostBreakdownCard({ tokens, cost }: { tokens?: { prompt: number; completion: number; total: number }; cost?: number }) {
  if (!tokens) return null;
  return (
    <div className="p-3 bg-zinc-900/40 border border-zinc-850 rounded-xl space-y-2 font-sans select-none">
      <div className="flex items-center justify-between border-b border-zinc-800/60 pb-1.5">
        <span className="text-[10px] text-zinc-550 font-bold uppercase tracking-wider">Estimated Run Cost</span>
        <span className="text-xs font-bold text-emerald-450 font-mono">${cost?.toFixed(5) || '0.00000'}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center text-[9px] font-mono">
        <div className="bg-zinc-950/40 p-1.5 rounded border border-zinc-900/60">
          <div className="text-zinc-500">Prompt</div>
          <div className="text-zinc-300 font-bold mt-0.5">{tokens.prompt.toLocaleString()}</div>
        </div>
        <div className="bg-zinc-950/40 p-1.5 rounded border border-zinc-900/60">
          <div className="text-zinc-500">Completion</div>
          <div className="text-zinc-300 font-bold mt-0.5">{tokens.completion.toLocaleString()}</div>
        </div>
        <div className="bg-zinc-950/40 p-1.5 rounded border border-zinc-900/60">
          <div className="text-zinc-500">Total</div>
          <div className="text-zinc-300 font-bold mt-0.5">{tokens.total.toLocaleString()}</div>
        </div>
      </div>
    </div>
  );
}

function GanttTimelineWidget({ timeline }: { timeline?: any[] }) {
  if (!timeline || timeline.length === 0) {
    return (
      <div className="p-3 bg-zinc-900/40 border border-zinc-850 rounded-xl font-sans select-none space-y-1.5">
        <span className="text-[10px] text-zinc-550 font-bold uppercase tracking-wider">Execution Timeline</span>
        <div className="text-[10px] text-zinc-655 italic">Timeline will populate dynamically during execution.</div>
      </div>
    );
  }

  const startTimes = timeline.map(t => t.start);
  const endTimes = timeline.map(t => t.end || Date.now());
  const minTime = Math.min(...startTimes);
  const maxTime = Math.max(...endTimes);
  const totalDuration = Math.max(1, maxTime - minTime);

  return (
    <div className="p-3 bg-zinc-900/40 border border-zinc-850 rounded-xl font-sans select-none space-y-2.5">
      <span className="text-[10px] text-zinc-550 font-bold uppercase tracking-wider block">Execution Timeline</span>
      <div className="space-y-2">
        {timeline.map((evt, idx) => {
          const startOffset = ((evt.start - minTime) / totalDuration) * 100;
          const endVal = evt.end || Date.now();
          const isRunning = !evt.end;
          const widthPercent = ((endVal - evt.start) / totalDuration) * 100;
          return (
            <div key={idx} className="space-y-1">
              <div className="flex justify-between items-center text-[9px]">
                <span className="text-zinc-350 font-semibold truncate max-w-[140px] font-mono">{evt.taskName} ({evt.agentName})</span>
                <span className="text-zinc-500 font-mono">
                  {isRunning ? (
                    <span className="text-emerald-450">Running...</span>
                  ) : (
                    `${evt.duration}s`
                  )}
                </span>
              </div>
              <div className="h-2.5 w-full bg-zinc-950/60 rounded-full overflow-hidden relative border border-zinc-900">
                <div
                  style={{
                    left: `${startOffset}%`,
                    width: `${widthPercent}%`,
                    position: 'absolute'
                  }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    isRunning
                      ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 shadow-md shadow-emerald-500/20'
                      : 'bg-emerald-500/85'
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const getTaskPlaceholders = (tasks: Task[], agents: Agent[] = []): string[] => {
  const regex = /\{([a-zA-Z0-9_-]+)\}/g;
  const placeholders = new Set<string>();
  
  tasks.forEach(t => {
    let match;
    regex.lastIndex = 0;
    while ((match = regex.exec(t.description)) !== null) {
      placeholders.add(match[1]);
    }
    regex.lastIndex = 0;
    while ((match = regex.exec(t.expectedOutput || '')) !== null) {
      placeholders.add(match[1]);
    }
  });

  agents.forEach(a => {
    let match;
    regex.lastIndex = 0;
    while ((match = regex.exec(a.role || '')) !== null) {
      placeholders.add(match[1]);
    }
    regex.lastIndex = 0;
    while ((match = regex.exec(a.goal || '')) !== null) {
      placeholders.add(match[1]);
    }
    regex.lastIndex = 0;
    while ((match = regex.exec(a.backstory || '')) !== null) {
      placeholders.add(match[1]);
    }
  });

  return Array.from(placeholders);
};

export const getAgentPlaceholders = (agent: Agent): string[] => {
  const regex = /\{([a-zA-Z0-9_-]+)\}/g;
  const placeholders = new Set<string>();
  let match;
  
  regex.lastIndex = 0;
  while ((match = regex.exec(agent.role || '')) !== null) {
    placeholders.add(match[1]);
  }
  regex.lastIndex = 0;
  while ((match = regex.exec(agent.goal || '')) !== null) {
    placeholders.add(match[1]);
  }
  regex.lastIndex = 0;
  while ((match = regex.exec(agent.backstory || '')) !== null) {
    placeholders.add(match[1]);
  }
  
  return Array.from(placeholders);
};

export const getTaskNodePlaceholders = (task: Task): string[] => {
  const regex = /\{([a-zA-Z0-9_-]+)\}/g;
  const placeholders = new Set<string>();
  let match;
  
  regex.lastIndex = 0;
  while ((match = regex.exec(task.description || '')) !== null) {
    placeholders.add(match[1]);
  }
  regex.lastIndex = 0;
  while ((match = regex.exec(task.expectedOutput || '')) !== null) {
    placeholders.add(match[1]);
  }
  
  return Array.from(placeholders);
};

function renderInlineStyles(text: string) {
  // Simple regex for bold: **text**
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-bold text-zinc-100 select-text">{part.slice(2, -2)}</strong>;
    }

    // Simple inline code: `code`
    const codeParts = part.split(/(`.*?`)/g);
    return codeParts.map((subPart, sIndex) => {
      if (subPart.startsWith('`') && subPart.endsWith('`')) {
        return <code key={sIndex} className="bg-zinc-950 px-1.5 py-0.5 rounded font-mono text-[10px] text-emerald-400 border border-zinc-900 select-text">{subPart.slice(1, -1)}</code>;
      }
      return subPart;
    });
  });
}

function MarkdownRenderer({ content }: { content: string }) {
  // Split content by paragraphs/blocks
  const blocks = content.split('\n\n');

  return (
    <div className="space-y-3 font-sans text-xs text-zinc-350 select-text leading-relaxed">
      {blocks.map((block, bIdx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        // Code block
        if (trimmed.startsWith('```')) {
          const lines = trimmed.split('\n');
          const code = lines.slice(1, lines.length - (lines[lines.length - 1] === '```' ? 1 : 0)).join('\n');
          return (
            <pre key={bIdx} className="bg-zinc-950 p-3 rounded-lg border border-zinc-850 font-mono text-[11px] overflow-x-auto text-emerald-400 select-text">
              <code>{code}</code>
            </pre>
          );
        }

        // Headers
        if (trimmed.startsWith('### ')) {
          return <h5 key={bIdx} className="text-xs font-bold text-zinc-150 mt-2 select-text">{trimmed.substring(4)}</h5>;
        }
        if (trimmed.startsWith('## ')) {
          return <h4 key={bIdx} className="text-sm font-bold text-zinc-200 mt-3 select-text">{trimmed.substring(3)}</h4>;
        }
        if (trimmed.startsWith('# ')) {
          return <h3 key={bIdx} className="text-base font-bold text-zinc-100 mt-4 select-text">{trimmed.substring(2)}</h3>;
        }

        // Bullet lists
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const items = trimmed.split('\n').map(line => line.replace(/^[-*]\s+/, ''));
          return (
            <ul key={bIdx} className="list-disc pl-4 space-y-1 select-text">
              {items.map((item, iIdx) => (
                <li key={iIdx} className="select-text">{renderInlineStyles(item)}</li>
              ))}
            </ul>
          );
        }

        // Standard paragraph
        return <p key={bIdx} className="select-text">{renderInlineStyles(trimmed)}</p>;
      })}
    </div>
  );
}

interface VisualCanvasProps {
  agents: Agent[];
  tasks: Task[];
  crew: Crew;
  onUpdateCrew: (crew: Crew) => void;
  settings: ProviderSettings;
  runInputs: Record<string, string>;
  setRunInputs: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  finalResult: string | null;
  setFinalResult: (res: string | null) => void;
  onUpdateAgents?: (agents: Agent[]) => void;
  onUpdateTasks?: (tasks: Task[]) => void;
  runHistory: RunHistoryItem[];
  setRunHistory: React.Dispatch<React.SetStateAction<RunHistoryItem[]>>;
  customTools: Tool[];
}

interface PathData {
  d: string;
  color: string;
  flowColor: string;
  markerEnd: string;
  isDashed?: boolean;
}

interface LogLine {
  type: 'info' | 'stdout' | 'stderr' | 'exit';
  message: string;
}

interface CanvasGroup {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: 'zinc' | 'cyan' | 'emerald' | 'rose';
}

export default function VisualCanvas({ 
  agents, 
  tasks, 
  crew, 
  onUpdateCrew,
  settings,
  runInputs,
  setRunInputs,
  finalResult,
  setFinalResult,
  onUpdateAgents,
  onUpdateTasks,
  setRunHistory,
  customTools
}: VisualCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState<{ type: 'agent' | 'task' | 'model' | 'group' | 'output'; id: string } | null>(null);
  const [activeInspector, setActiveInspector] = useState<{ type: 'agent' | 'task' | 'model' | 'group' | 'output'; id: string } | null>(null);

  // States for interactive link drawing and task duration parsing
  const [drawingLink, setDrawingLink] = useState<{ sourceTaskId: string; startX: number; startY: number } | null>(null);
  const [drawingMousePos, setDrawingMousePos] = useState<{ x: number; y: number } | null>(null);
  const [timeline, setTimeline] = useState<{ taskId: string; taskName: string; agentName: string; start: number; end: number; duration: number }[]>([]);

  const handlePortMouseDown = (e: React.MouseEvent, taskId: string, type: 'input' | 'output') => {
    e.stopPropagation();
    e.preventDefault();
    if (type === 'output') {
      const taskPos = positions[`task-${taskId}`] || getDefaultPosition('task', taskId);
      const startX = taskPos.x + 256;
      const startY = taskPos.y + 48;
      setDrawingLink({ sourceTaskId: taskId, startX, startY });
      setDrawingMousePos({ x: startX, y: startY });
    }
  };

  const handlePortMouseUp = (e: React.MouseEvent, targetTaskId: string, type: 'input' | 'output') => {
    e.stopPropagation();
    if (drawingLink && type === 'input') {
      const sourceTaskId = drawingLink.sourceTaskId;
      if (sourceTaskId !== targetTaskId) {
        const updated = tasks.map(t => {
          if (t.id === targetTaskId) {
            const existing = t.contextTaskIds || [];
            if (!existing.includes(sourceTaskId)) {
              return { ...t, contextTaskIds: [...existing, sourceTaskId] };
            }
          }
          return t;
        });
        onUpdateTasks?.(updated);
      }
    }
    setDrawingLink(null);
    setDrawingMousePos(null);
  };

  const handleRemoveDependency = (sourceId: string, targetId: string) => {
    const updated = tasks.map(t => {
      if (t.id === targetId) {
        const newCtx = (t.contextTaskIds || []).filter(id => id !== sourceId);
        return {
          ...t,
          contextTaskIds: newCtx.length > 0 ? newCtx : undefined
        };
      }
      return t;
    });
    onUpdateTasks?.(updated);
  };

  // Node positions states & persistence
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>(() => {
    const saved = localStorage.getItem('crew_canvas_node_positions');
    return saved ? JSON.parse(saved) : {};
  });

  // Debounced node positions save
  useEffect(() => {
    const handler = setTimeout(() => {
      localStorage.setItem('crew_canvas_node_positions', JSON.stringify(positions));
    }, 500);
    return () => clearTimeout(handler);
  }, [positions]);

  // Infinite canvas pan/zoom states
  const [pan, setPan] = useState(() => {
    const saved = localStorage.getItem('crew_canvas_pan');
    return saved ? JSON.parse(saved) : { x: 0, y: 0 };
  });
  const [zoom, setZoom] = useState(() => {
    const saved = localStorage.getItem('crew_canvas_zoom');
    return saved ? JSON.parse(saved) : 1.0;
  });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Debounced pan save
  useEffect(() => {
    const handler = setTimeout(() => {
      localStorage.setItem('crew_canvas_pan', JSON.stringify(pan));
    }, 500);
    return () => clearTimeout(handler);
  }, [pan]);

  // Debounced zoom save
  useEffect(() => {
    const handler = setTimeout(() => {
      localStorage.setItem('crew_canvas_zoom', JSON.stringify(zoom));
    }, 500);
    return () => clearTimeout(handler);
  }, [zoom]);

  // Dragging state
  const [draggedNode, setDraggedNode] = useState<{ id: string; startX: number; startY: number; nodeX: number; nodeY: number } | null>(null);

  // Canvas Groups State & Persistence
  const [groups, setGroups] = useState<CanvasGroup[]>(() => {
    const saved = localStorage.getItem('crew_canvas_groups');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(g => g.id !== 'group-llm');
        }
      } catch (e) {}
    }
    return [
      { id: 'group-agent', name: 'Agents (Performers)', x: 50, y: 50, width: 320, height: 600, color: 'emerald' },
      { id: 'group-task', name: 'Tasks (Execution Queue)', x: 390, y: 50, width: 320, height: 600, color: 'zinc' },
      { id: 'group-output', name: 'Consensus Output', x: 730, y: 50, width: 340, height: 600, color: 'rose' }
    ];
  });

  // Debounced groups save
  useEffect(() => {
    const handler = setTimeout(() => {
      localStorage.setItem('crew_canvas_groups', JSON.stringify(groups));
    }, 500);
    return () => clearTimeout(handler);
  }, [groups]);

  // Group dragging & resizing states
  const [draggedGroup, setDraggedGroup] = useState<{ 
    id: string; 
    startX: number; 
    startY: number; 
    groupX: number; 
    groupY: number;
    containedNodeIds: string[];
    initialNodePositions: Record<string, { x: number; y: number }>;
  } | null>(null);
  const [resizingGroup, setResizingGroup] = useState<{ id: string; startX: number; startY: number; startWidth: number; startHeight: number } | null>(null);

  // Custom confirmation modal state
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null>(null);

  // Default coordinate generator mapping nodes to standard layout grids
  const getDefaultPosition = (type: 'llm' | 'agent' | 'task' | 'output', id: string) => {
    let x = 50;
    let index = 0;
    let total = 1;

    if (type === 'llm') {
      x = 50;
      const providers = Array.from(new Set(agents.map(a => a.llmProvider)));
      index = (providers as string[]).indexOf(id);
      total = providers.length;
    } else if (type === 'agent') {
      x = 80;
      index = agents.findIndex(a => a.id === id);
      total = agents.length;
    } else if (type === 'task') {
      x = 420;
      index = tasks.findIndex(t => t.id === id);
      total = tasks.length;
    } else if (type === 'output') {
      x = 760;
      index = 0;
      total = 1;
    }

    if (index < 0) index = 0;

    const itemHeight = 110;
    const gap = 24;
    const totalHeight = total * itemHeight + (total - 1) * gap;
    const centerY = 320;
    const startY = centerY - totalHeight / 2;
    const y = Math.max(80, startY + index * (itemHeight + gap));

    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent, nodeId: string, initialPos: { x: number; y: number }) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setDraggedNode({
      id: nodeId,
      startX: e.clientX,
      startY: e.clientY,
      nodeX: initialPos.x,
      nodeY: initialPos.y
    });
  };

  const handleGroupMouseDown = (e: React.MouseEvent, groupId: string, initialPos: { x: number; y: number }) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('.group-resize-handle') || target.closest('input') || target.closest('button') || target.closest('.canvas-node')) {
      return;
    }
    e.stopPropagation();

    const group = groups.find(g => g.id === groupId);
    if (!group) return;

    const containedNodeIds: string[] = [];
    const initialNodePositions: Record<string, { x: number; y: number }> = {};

    // Find all nodes that are currently within the bounds of this group

    agents.forEach((agent) => {
      const nodeId = `agent-${agent.id}`;
      const pos = positions[nodeId] || getDefaultPosition('agent', agent.id);
      if (
        pos.x >= group.x && 
        pos.x <= group.x + group.width && 
        pos.y >= group.y && 
        pos.y <= group.y + group.height
      ) {
        containedNodeIds.push(nodeId);
        initialNodePositions[nodeId] = pos;
      }
    });

    tasks.forEach((task) => {
      const nodeId = `task-${task.id}`;
      const pos = positions[nodeId] || getDefaultPosition('task', task.id);
      if (
        pos.x >= group.x && 
        pos.x <= group.x + group.width && 
        pos.y >= group.y && 
        pos.y <= group.y + group.height
      ) {
        containedNodeIds.push(nodeId);
        initialNodePositions[nodeId] = pos;
      }
    });

    const outputNodeId = 'output';
    const outputPos = positions[outputNodeId] || getDefaultPosition('output', 'output');
    if (
      outputPos.x >= group.x && 
      outputPos.x <= group.x + group.width && 
      outputPos.y >= group.y && 
      outputPos.y <= group.y + group.height
    ) {
      containedNodeIds.push(outputNodeId);
      initialNodePositions[outputNodeId] = outputPos;
    }

    setDraggedGroup({
      id: groupId,
      startX: e.clientX,
      startY: e.clientY,
      groupX: initialPos.x,
      groupY: initialPos.y,
      containedNodeIds,
      initialNodePositions
    });
  };

  const handleResizeMouseDown = (e: React.MouseEvent, groupId: string, startWidth: number, startHeight: number) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setResizingGroup({
      id: groupId,
      startX: e.clientX,
      startY: e.clientY,
      startWidth,
      startHeight
    });
  };

  const handleAddGroup = () => {
    const id = `group-${Date.now()}`;
    const canvasCenterX = Math.max(50, -pan.x / zoom + 300);
    const canvasCenterY = Math.max(50, -pan.y / zoom + 200);
    const newGroup: CanvasGroup = {
      id,
      name: 'New Custom Group',
      x: canvasCenterX,
      y: canvasCenterY,
      width: 300,
      height: 400,
      color: 'zinc'
    };
    setGroups(prev => [...prev, newGroup]);
    setSelectedNode({ type: 'group', id });
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (
      target.closest('.canvas-node') || 
      target.closest('button') || 
      target.closest('select') || 
      target.closest('input') || 
      target.closest('.group-resize-handle') ||
      target.closest('.properties-inspector') ||
      target.closest('.console-drawer')
    ) {
      return;
    }
    setSelectedNode(null);
    setActiveInspector(null);
    setIsPanning(true);
    setPanStart({
      x: e.clientX - pan.x,
      y: e.clientY - pan.y
    });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
    } else if (draggedNode) {
      const dx = (e.clientX - draggedNode.startX) / zoom;
      const dy = (e.clientY - draggedNode.startY) / zoom;

      const newX = Math.max(-9500, Math.min(9500, draggedNode.nodeX + dx));
      const newY = Math.max(-9500, Math.min(9500, draggedNode.nodeY + dy));

      setPositions(prev => ({
        ...prev,
        [draggedNode.id]: { x: newX, y: newY }
      }));
    } else if (draggedGroup) {
      const dx = (e.clientX - draggedGroup.startX) / zoom;
      const dy = (e.clientY - draggedGroup.startY) / zoom;

      const newX = Math.max(-9500, Math.min(9500, draggedGroup.groupX + dx));
      const newY = Math.max(-9500, Math.min(9500, draggedGroup.groupY + dy));

      const actualDx = newX - draggedGroup.groupX;
      const actualDy = newY - draggedGroup.groupY;

      setGroups(prev => prev.map(g => g.id === draggedGroup.id ? { ...g, x: newX, y: newY } : g));

      // Also update contained nodes' positions
      setPositions(prev => {
        const nextPositions = { ...prev };
        draggedGroup.containedNodeIds.forEach(nodeId => {
          const initPos = draggedGroup.initialNodePositions[nodeId];
          if (initPos) {
            nextPositions[nodeId] = {
              x: Math.max(-9500, Math.min(9500, initPos.x + actualDx)),
              y: Math.max(-9500, Math.min(9500, initPos.y + actualDy))
            };
          }
        });
        return nextPositions;
      });
    } else if (resizingGroup) {
      const dx = (e.clientX - resizingGroup.startX) / zoom;
      const dy = (e.clientY - resizingGroup.startY) / zoom;
      const newWidth = Math.max(100, Math.min(5000, resizingGroup.startWidth + dx));
      const newHeight = Math.max(100, Math.min(5000, resizingGroup.startHeight + dy));

      setGroups(prev => prev.map(g => g.id === resizingGroup.id ? { ...g, width: newWidth, height: newHeight } : g));
    } else if (drawingLink) {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const clientX = e.clientX - rect.left;
        const clientY = e.clientY - rect.top;
        const canvasX = (clientX - pan.x) / zoom;
        const canvasY = (clientY - pan.y) / zoom;
        setDrawingMousePos({ x: canvasX, y: canvasY });
      }
    }
  };

  const handleCanvasMouseUp = () => {
    setIsPanning(false);
    setDraggedNode(null);
    setDraggedGroup(null);
    setResizingGroup(null);
    setDrawingLink(null);
    setDrawingMousePos(null);
  };

  const handleCanvasWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = 1.06;
    let newZoom = zoom;
    if (e.deltaY < 0) {
      newZoom = Math.min(3.0, zoom * zoomFactor);
    } else {
      newZoom = Math.max(0.2, zoom / zoomFactor);
    }

    if (newZoom === zoom) return;

    // Zoom relative to pointer math:
    const newPanX = mouseX - (mouseX - pan.x) * (newZoom / zoom);
    const newPanY = mouseY - (mouseY - pan.y) * (newZoom / zoom);

    setZoom(parseFloat(newZoom.toFixed(3)));
    setPan({ x: newPanX, y: newPanY });
  };

  // Execution states
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<'idle' | 'preparing' | 'syncing' | 'running' | 'completed' | 'cancelled' | 'failed'>('idle');
  const [showConsole, setShowConsole] = useState(false);
  const [copied, setCopied] = useState(false);
  const [consoleHeight, setConsoleHeight] = useState<number>(() => {
    const saved = localStorage.getItem('crew_canvas_console_height');
    return saved ? parseInt(saved, 10) : 256;
  });
  const [isResizingConsole, setIsResizingConsole] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      localStorage.setItem('crew_canvas_console_height', consoleHeight.toString());
    }, 500);
    return () => clearTimeout(handler);
  }, [consoleHeight]);

  useEffect(() => {
    if (!isResizingConsole) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newHeight = window.innerHeight - e.clientY;
      setConsoleHeight(Math.max(120, Math.min(600, newHeight)));
    };

    const handleMouseUp = () => {
      setIsResizingConsole(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingConsole]);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const activeReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const isCancelledRef = useRef(false);

  // Scroll terminal logs
  useEffect(() => {
    if (showConsole) {
      terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, showConsole]);





  const handleProcessChange = (process: Crew['process']) => {
    onUpdateCrew({
      ...crew,
      process,
      managerAgentId: process === 'hierarchical' && agents.length > 0 
        ? (crew.managerAgentId || agents[0].id) 
        : undefined
    });
  };

  const handleManagerChange = (managerAgentId: string) => {
    onUpdateCrew({
      ...crew,
      managerAgentId
    });
  };

  const handleStartRun = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setShowConsole(true);
    setLogs([]);
    setActiveAgent(null);
    setStatusText('preparing');
    setFinalResult(null);
    setTimeline([]); // Reset timeline
    isCancelledRef.current = false;

    const localLogs: LogLine[] = [{ type: 'info', message: '[System] Initializing crew local execution context...' }];
    setLogs(localLogs);

    const placeholders = getTaskPlaceholders(tasks, agents);
    const finalInputs: Record<string, string> = {};
    placeholders.forEach(p => {
      if (runInputs[p] && runInputs[p].trim() !== '') {
        finalInputs[p] = runInputs[p].trim();
      } else {
        if (p === 'topic') finalInputs[p] = 'AI agent frameworks development';
        else finalInputs[p] = `Default ${p.replace('_', ' ')}`;
      }
    });

    let currentStatus: 'completed' | 'failed' | 'cancelled' = 'failed';
    let localResult = '';
    const activeTimeline: typeof timeline = [];

    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ agents, tasks, crew, settings, inputs: finalInputs, customTools })
      });

      if (!response.ok) {
        throw new Error('Failed to start run execution.');
      }

      const reader = response.body?.getReader();
      if (!reader) return;
      activeReaderRef.current = reader;

      const decoder = new TextDecoder();
      let partialLine = '';
      let isCapturingResult = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = (partialLine + chunk).split('\n');
        partialLine = lines.pop() || '';

        for (const line of lines) {
          if (line.trim().startsWith('data: ')) {
            try {
              const dataStr = line.substring(6).trim();
              const logData = JSON.parse(dataStr) as LogLine;
              setLogs(prev => [...prev, logData]);
              localLogs.push(logData);

              if (logData.message.includes('Creating python virtual environment')) {
                setStatusText('preparing');
              } else if (logData.message.includes('Synchronizing packages')) {
                setStatusText('syncing');
              } else if (logData.message.includes('Running CrewAI agents local execution')) {
                setStatusText('running');
              } else if (logData.message.includes('completed with exit code 0')) {
                setStatusText('completed');
                currentStatus = 'completed';
              } else if (logData.message.includes('completed with exit code')) {
                setStatusText('failed');
                currentStatus = 'failed';
              }

              if (logData.type === 'stdout') {
                const text = logData.message.toLowerCase();
                for (const agent of agents) {
                  if (text.includes(agent.name.toLowerCase()) || text.includes(agent.role.toLowerCase())) {
                    setActiveAgent(agent.name);
                  }
                }

                // Parse Task timeline start/end sequences from logs
                const workingAgentMatch = logData.message.match(/Working\s+Agent:\s*([^\r\n]+)/i);
                if (workingAgentMatch) {
                  const parsedAgentName = workingAgentMatch[1].trim();
                  const currentIdx = activeTimeline.length;
                  if (currentIdx < tasks.length) {
                    const taskObj = tasks[currentIdx];
                    const performer = agents.find(a => a.id === taskObj.agentId);
                    const newEvent = {
                      taskId: taskObj.id,
                      taskName: `Task ${currentIdx + 1}`,
                      agentName: performer ? performer.name : parsedAgentName,
                      start: Date.now(),
                      end: 0,
                      duration: 0
                    };
                    activeTimeline.push(newEvent);
                    setTimeline([...activeTimeline]);
                  }
                }

                if (logData.message.includes('Task output:') || logData.message.includes('== Task Output ==')) {
                  if (activeTimeline.length > 0) {
                    const lastEvt = activeTimeline[activeTimeline.length - 1];
                    if (lastEvt.end === 0) {
                      lastEvt.end = Date.now();
                      lastEvt.duration = Math.max(1, Math.round((lastEvt.end - lastEvt.start) / 1000));
                      setTimeline([...activeTimeline]);
                    }
                  }
                }

                // Detect and capture execution result
                const marker = '--- Execution Result ---';
                if (logData.message.includes(marker)) {
                  isCapturingResult = true;
                  const idx = logData.message.indexOf(marker);
                  const afterMarker = logData.message.substring(idx + marker.length);
                  const cleaned = afterMarker.startsWith('\n') ? afterMarker.substring(1) : afterMarker;
                  localResult += cleaned;
                  setFinalResult(localResult);
                } else if (isCapturingResult) {
                  localResult += logData.message;
                  setFinalResult(localResult);
                }
              }
            } catch (e) {
              // Ignore parse errors
            }
          }
        }
      }
    } catch (err: any) {
      const errLog: LogLine = { type: 'stderr', message: `[System Error] ${err.message}` };
      setLogs(prev => [...prev, errLog]);
      localLogs.push(errLog);
      setStatusText('failed');
      currentStatus = 'failed';
    } finally {
      setIsRunning(false);
      activeReaderRef.current = null;

      const finalStatus = isCancelledRef.current ? 'cancelled' : currentStatus;

      // Token count parsing & heuristics
      let promptTokens = 0;
      let completionTokens = 0;
      let totalTokens = 0;
      let cost = 0;

      localLogs.forEach(log => {
        if (log.type === 'stdout' || log.type === 'stderr') {
          const promptMatch = log.message.match(/Prompt\s+Tokens:\s*(\d+)/i);
          if (promptMatch) promptTokens += parseInt(promptMatch[1], 10);

          const compMatch = log.message.match(/(?:Completion|Response)\s+Tokens:\s*(\d+)/i);
          if (compMatch) completionTokens += parseInt(compMatch[1], 10);

          const totalMatch = log.message.match(/Total\s+Tokens:\s*(\d+)/i);
          if (totalMatch) totalTokens += parseInt(totalMatch[1], 10);
        }
      });

      if (totalTokens === 0) {
        let totalWords = 0;
        agents.forEach(a => {
          totalWords += (a.role?.split(/\s+/).length || 0) + (a.goal?.split(/\s+/).length || 0) + (a.backstory?.split(/\s+/).length || 0);
        });
        tasks.forEach(t => {
          totalWords += (t.description?.split(/\s+/).length || 0) + (t.expectedOutput?.split(/\s+/).length || 0);
        });
        promptTokens = Math.round(totalWords * 1.35) + 350;

        const outputWords = localResult ? localResult.split(/\s+/).length : 0;
        completionTokens = Math.round(outputWords * 1.35);
        totalTokens = promptTokens + completionTokens;
      }

      let inputRate = 0.0001; // defaults per 1K
      let outputRate = 0.0003;
      const primaryAgent = agents[0];
      if (primaryAgent) {
        const provider = primaryAgent.llmProvider;
        const model = primaryAgent.llmModel;
        if (provider === 'openai') {
          if (model.includes('gpt-4o-mini') || model.includes('o3-mini')) {
            inputRate = 0.00015; outputRate = 0.0006;
          } else {
            inputRate = 0.005; outputRate = 0.015;
          }
        } else if (provider === 'anthropic') {
          inputRate = 0.003; outputRate = 0.015;
        } else if (provider === 'gemini') {
          inputRate = 0.000075; outputRate = 0.0003;
        } else if (provider === 'ollama' || provider === 'lmstudio') {
          inputRate = 0; outputRate = 0;
        }
      }
      cost = (promptTokens / 1000) * inputRate + (completionTokens / 1000) * outputRate;

      // Close open active timeline events
      const finalizedTimeline = activeTimeline.map(evt => {
        if (evt.end === 0) {
          const endTs = Date.now();
          return {
            ...evt,
            end: endTs,
            duration: Math.max(1, Math.round((endTs - evt.start) / 1000))
          };
        }
        return evt;
      });

      // Save Run to History
      const runItem: RunHistoryItem = {
        id: `run-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', ' + new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }),
        crewName: crew.name,
        status: finalStatus,
        inputs: finalInputs,
        finalResult: localResult || null,
        logs: localLogs,
        tokens: { prompt: promptTokens, completion: completionTokens, total: totalTokens },
        cost: parseFloat(cost.toFixed(6)),
        timeline: finalizedTimeline
      };
      setRunHistory(prev => [runItem, ...prev]);
    }
  };

  const handleStopRun = async () => {
    if (!isRunning) return;
    isCancelledRef.current = true;
    try {
      if (activeReaderRef.current) {
        await activeReaderRef.current.cancel();
      }
      await fetch('/api/run/stop', { method: 'POST' });
      const cancelLog: LogLine = { type: 'stderr', message: '[System] Execution cancelled by user.' };
      setLogs(prev => [...prev, cancelLog]);
      setStatusText('cancelled');
    } catch (err: any) {
      setLogs(prev => [...prev, { type: 'stderr', message: `[Error cancelling] ${err.message}` }]);
    } finally {
      setIsRunning(false);
      activeReaderRef.current = null;
    }
  };

  const selectedAgentDetails = activeInspector?.type === 'agent' 
    ? agents.find(a => a.id === activeInspector.id) 
    : null;

  const selectedTaskDetails = activeInspector?.type === 'task' 
    ? tasks.find(t => t.id === activeInspector.id) 
    : null;

  const getSelectedNodeRect = () => {
    if (!activeInspector) return null;
    const { type, id } = activeInspector;
    
    let x = 0;
    let y = 0;
    let width = 256;
    let height = 96;

    if (type === 'model') {
      const pos = positions[`llm-${id}`] || getDefaultPosition('llm', id);
      x = pos.x;
      y = pos.y;
      width = 208;
      height = 64;
    } else if (type === 'agent') {
      const pos = positions[`agent-${id}`] || getDefaultPosition('agent', id);
      x = pos.x;
      y = pos.y;
      width = 256;
      height = 96;
    } else if (type === 'task') {
      const pos = positions[`task-${id}`] || getDefaultPosition('task', id);
      x = pos.x;
      y = pos.y;
      width = 256;
      height = 96;
    } else if (type === 'group') {
      const group = groups.find(g => g.id === id);
      if (group) {
        x = group.x;
        y = group.y;
        width = group.width;
        height = group.height;
      }
    } else if (type === 'output') {
      const pos = positions['output'] || getDefaultPosition('output', 'output');
      x = pos.x;
      y = pos.y;
      width = 208;
      height = 112;
    }

    return { x, y, width, height };
  };

  const rect = getSelectedNodeRect();
  let inspectorStyle: React.CSSProperties = {};
  
  if (rect) {
    const nodeLeft = pan.x + rect.x * zoom;
    const nodeTop = pan.y + rect.y * zoom;
    const nodeWidthScaled = rect.width * zoom;

    const isOutput = activeInspector?.type === 'output';
    const inspectorWidth = isOutput ? 480 : 384;
    const spacing = 16;

    // Default to the right of the node
    let left = nodeLeft + nodeWidthScaled + spacing;
    
    // If it overflows the screen on the right, flip to the left of the node:
    if (containerRef.current) {
      const containerWidth = containerRef.current.clientWidth;
      if (left + inspectorWidth > containerWidth - 24) {
        left = nodeLeft - inspectorWidth - spacing;
      }
    }

    // Keep it bounded horizontally inside viewport
    left = Math.max(16, left);

    // Align Y with top of the node, bounded vertically
    let top = nodeTop;
    if (containerRef.current) {
      const containerHeight = containerRef.current.clientHeight;
      const inspectorHeight = isOutput ? 400 : 320;
      top = Math.max(16, Math.min(containerHeight - inspectorHeight - 16, top));
    }

    inspectorStyle = {
      position: 'absolute',
      left: `${left}px`,
      top: `${top}px`,
      width: `${inspectorWidth}px`,
      userSelect: 'text',
      WebkitUserSelect: 'text',
    };
  }

  // Compute SVG connections dynamically in render (zero-latency, zero-reflow layout)
  const computedPaths: PathData[] = [];

  // 1. Connections: Agent -> Task
  tasks.forEach((task) => {
    const posFrom = positions[`agent-${task.agentId}`] || getDefaultPosition('agent', task.agentId);
    const posTo = positions[`task-${task.id}`] || getDefaultPosition('task', task.id);

    const x1 = posFrom.x + 256; // width of Agent card (w-64 = 256px)
    const y1 = posFrom.y + 48;  // center Y of Agent card (height ~96px)
    const x2 = posTo.x;
    const y2 = posTo.y + 48;    // center Y of Task card (height ~96px)

    const cp1x = x1 + (x2 - x1) / 2;
    const cp1y = y1;
    const cp2x = x1 + (x2 - x1) / 2;
    const cp2y = y2;

    computedPaths.push({
      d: `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`,
      color: 'rgba(16, 185, 129, 0.2)',
      flowColor: 'rgba(52, 211, 153, 0.85)',
      markerEnd: 'url(#arrow-emerald)'
    });
  });

  // 3. Connections: Task Sequence (1 -> 2 -> 3)
  for (let i = 0; i < tasks.length - 1; i++) {
    const posFrom = positions[`task-${tasks[i].id}`] || getDefaultPosition('task', tasks[i].id);
    const posTo = positions[`task-${tasks[i + 1].id}`] || getDefaultPosition('task', tasks[i + 1].id);

    const x1 = posFrom.x + 256; // width of Task card (w-64 = 256px)
    const y1 = posFrom.y + 48;  // center Y of Task card
    const x2 = posTo.x;
    const y2 = posTo.y + 48;    // center Y of next Task card

    const cp1x = x1 + (x2 - x1) / 2;
    const cp1y = y1;
    const cp2x = x1 + (x2 - x1) / 2;
    const cp2y = y2;

    computedPaths.push({
      d: `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`,
      color: 'rgba(113, 113, 122, 0.15)',
      flowColor: 'rgba(161, 161, 170, 0.7)',
      markerEnd: 'url(#arrow-zinc)'
    });
  }

  // 4. Connection: Last Task -> Output
  if (tasks.length > 0) {
    const posFrom = positions[`task-${tasks[tasks.length - 1].id}`] || getDefaultPosition('task', tasks[tasks.length - 1].id);
    const posTo = positions['output'] || getDefaultPosition('output', 'output');

    const x1 = posFrom.x + 256; // width of Task card (w-64 = 256px)
    const y1 = posFrom.y + 48;  // center Y of Task card
    const x2 = posTo.x;
    const y2 = posTo.y + 55;    // center Y of Output card (height ~110px)

    const cp1x = x1 + (x2 - x1) / 2;
    const cp1y = y1;
    const cp2x = x1 + (x2 - x1) / 2;
    const cp2y = y2;

    computedPaths.push({
      d: `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`,
      color: 'rgba(16, 185, 129, 0.25)',
      flowColor: 'rgba(52, 211, 153, 0.9)',
      markerEnd: 'url(#arrow-emerald)'
    });
  }

  // 5. Connections: Organizational Hierarchy (Agent -> Manager/Supervisor Agent)
  agents.forEach((agent) => {
    if (agent.managerId) {
      const posFrom = positions[`agent-${agent.managerId}`] || getDefaultPosition('agent', agent.managerId);
      const posTo = positions[`agent-${agent.id}`] || getDefaultPosition('agent', agent.id);

      // CEO -> CTO (from manager bottom center to child top center)
      const x1 = posFrom.x + 128; // center X of manager agent (w-64 = 256px)
      const y1 = posFrom.y + 96;  // bottom Y of manager agent (h = 96px)
      const x2 = posTo.x + 128; // center X of child agent
      const y2 = posTo.y;       // top Y of child agent

      const cp1x = x1;
      const cp1y = y1 + (y2 - y1) / 2;
      const cp2x = x2;
      const cp2y = y1 + (y2 - y1) / 2;

      computedPaths.push({
        d: `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`,
        color: 'rgba(249, 115, 22, 0.25)', // Orange color for reporting lines
        flowColor: 'rgba(251, 146, 60, 0.85)',
        markerEnd: 'url(#arrow-orange)',
        isDashed: true
      });
    }
  });

  // 6. Custom Context Task Dependencies
  const customLinkMidpoints: {
    sourceId: string;
    targetId: string;
    x: number;
    y: number;
  }[] = [];

  tasks.forEach((task) => {
    if (task.contextTaskIds && task.contextTaskIds.length > 0) {
      task.contextTaskIds.forEach((sourceTaskId) => {
        const sourceTask = tasks.find(t => t.id === sourceTaskId);
        if (!sourceTask) return;

        const posFrom = positions[`task-${sourceTaskId}`] || getDefaultPosition('task', sourceTaskId);
        const posTo = positions[`task-${task.id}`] || getDefaultPosition('task', task.id);

        const x1 = posFrom.x + 256;
        const y1 = posFrom.y + 48;
        const x2 = posTo.x;
        const y2 = posTo.y + 48;

        const cp1x = x1 + (x2 - x1) / 2;
        const cp1y = y1;
        const cp2x = x1 + (x2 - x1) / 2;
        const cp2y = y2;

        computedPaths.push({
          d: `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`,
          color: 'rgba(139, 92, 246, 0.45)', // Violet/Purple dependency color
          flowColor: 'rgba(167, 139, 250, 0.85)',
          markerEnd: 'url(#arrow-violet)',
          isDashed: true
        });

        // Compute midpoint
        const midX = 0.125 * x1 + 0.375 * cp1x + 0.375 * cp2x + 0.125 * x2;
        const midY = 0.125 * y1 + 0.375 * cp1y + 0.375 * cp2y + 0.125 * y2;
        customLinkMidpoints.push({
          sourceId: sourceTaskId,
          targetId: task.id,
          x: midX,
          y: midY
        });
      });
    }
  });

  // 7. Preview of Drawing Link
  if (drawingLink && drawingMousePos) {
    const x1 = drawingLink.startX;
    const y1 = drawingLink.startY;
    const x2 = drawingMousePos.x;
    const y2 = drawingMousePos.y;
    
    const cp1x = x1 + (x2 - x1) / 2;
    const cp1y = y1;
    const cp2x = x1 + (x2 - x1) / 2;
    const cp2y = y2;

    computedPaths.push({
      d: `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`,
      color: 'rgba(139, 92, 246, 0.75)',
      flowColor: 'rgba(167, 139, 250, 0.95)',
      markerEnd: 'url(#arrow-violet)',
      isDashed: true
    });
  }

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 overflow-hidden relative">
      {/* Top Banner Settings */}
      <header className="h-16 shrink-0 bg-zinc-900/40 border-b border-zinc-850 px-6 flex items-center justify-between z-10 glass-effect">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-400">Process Flow:</span>
            <select
              value={crew.process}
              onChange={(e) => handleProcessChange(e.target.value as Crew['process'])}
              className="bg-zinc-800 border border-zinc-700 text-xs font-semibold px-2 py-1 rounded text-zinc-200 focus:outline-none focus:border-emerald-500/50"
            >
              <option value="sequential">Sequential</option>
              <option value="hierarchical">Hierarchical (Consensus)</option>
            </select>
          </div>

          {crew.process === 'hierarchical' && agents.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-400">Manager Agent:</span>
              <select
                value={crew.managerAgentId || ''}
                onChange={(e) => handleManagerChange(e.target.value)}
                className="bg-zinc-800 border border-zinc-700 text-xs font-semibold px-2 py-1 rounded text-zinc-200 focus:outline-none focus:border-emerald-500/50"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-4 border-l border-zinc-800 pl-6 text-xs text-zinc-400">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={crew.memory}
                onChange={(e) => onUpdateCrew({ ...crew, memory: e.target.checked })}
                className="accent-emerald-500"
              />
              Shared Memory
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={crew.verbose}
                onChange={(e) => onUpdateCrew({ ...crew, verbose: e.target.checked })}
                className="accent-emerald-500"
              />
              Orchestrator Logs
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={crew.tracing || false}
                onChange={(e) => onUpdateCrew({ ...crew, tracing: e.target.checked })}
                className="accent-emerald-500"
              />
              Enable Tracing
            </label>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => {
              setConfirmDialog({
                title: 'Reset Canvas Layout',
                message: 'Are you sure you want to reset all node coordinates and group boundaries back to the default columns? This action cannot be undone.',
                confirmText: 'Reset Layout',
                onConfirm: () => {
                  setPositions({});
                  localStorage.removeItem('crew_canvas_groups');
                  setGroups([
                    { id: 'group-agent', name: 'Agents (Performers)', x: 50, y: 50, width: 320, height: 600, color: 'emerald' },
                    { id: 'group-task', name: 'Tasks (Execution Queue)', x: 390, y: 50, width: 320, height: 600, color: 'zinc' },
                    { id: 'group-output', name: 'Consensus Output', x: 730, y: 50, width: 340, height: 600, color: 'rose' }
                  ]);
                }
              });
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-750 text-zinc-400 hover:text-zinc-200 text-xs font-semibold cursor-pointer transition-colors"
            title="Reset node positions to default columns"
          >
            Reset Layout
          </button>

          <button
            onClick={handleAddGroup}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-750 text-zinc-400 hover:text-zinc-200 text-xs font-semibold cursor-pointer transition-colors"
            title="Create a new visual group boundary"
          >
            Add Group
          </button>

          {isRunning ? (
            <button
              onClick={handleStopRun}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg border border-rose-500/20 bg-rose-500/5 text-rose-400 text-xs font-bold cursor-pointer transition-all shrink-0"
            >
              <StopIcon size={14} weight="bold" /> Stop Crew
            </button>
          ) : (
            <button
              onClick={handleStartRun}
              disabled={agents.length === 0 || tasks.length === 0}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-650 text-zinc-950 text-xs font-bold cursor-pointer transition-all shadow-md shadow-emerald-500/10 shrink-0"
            >
              <PlayIcon size={14} weight="bold" /> Run Crew
            </button>
          )}

          <button
            onClick={() => setShowConsole(!showConsole)}
            className={`flex items-center justify-center p-2 rounded-lg border border-zinc-800 hover:border-zinc-750 text-zinc-400 hover:text-zinc-200 cursor-pointer transition-colors ${
              showConsole ? 'bg-zinc-850 text-zinc-100 border-zinc-700' : ''
            }`}
            title="Toggle Bottom Console Panel"
          >
            <TerminalIcon size={14} />
          </button>
        </div>
      </header>

      {/* Main Canvas Workspace */}
      <div 
        ref={containerRef} 
        className="flex-1 overflow-hidden relative min-h-0 select-none cursor-grab active:cursor-grabbing grid-bg"
        style={{
          backgroundPosition: `${pan.x}px ${pan.y}px`,
          backgroundSize: `${40 * zoom}px ${40 * zoom}px`
        }}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onMouseLeave={handleCanvasMouseUp}
        onWheel={handleCanvasWheel}
      >
        {/* Transforming Infinite Canvas Workspace */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            position: 'absolute',
            left: 0,
            top: 0,
            width: 0,
            height: 0,
            transition: (isPanning || draggedNode || draggedGroup || resizingGroup) ? 'none' : 'transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)',
            willChange: 'transform'
          }}
          className="relative"
        >
          {/* SVG Bezier overlay with dynamic animation flow direction */}
          <svg 
            style={{
              position: 'absolute',
              left: -10000,
              top: -10000,
              width: 20000,
              height: 20000
            }}
            viewBox="-10000 -10000 20000 20000"
            className="pointer-events-none z-0"
          >
            <style>{`
              @keyframes flow-dash {
                to {
                  stroke-dashoffset: -80;
                }
              }
              .animate-flow-dash {
                animation: flow-dash 3s linear infinite;
              }
            `}</style>
            
            <defs>
              <marker
                id="arrow-cyan"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="rgba(6, 182, 212, 0.75)" />
              </marker>
              <marker
                id="arrow-emerald"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="rgba(16, 185, 129, 0.75)" />
              </marker>
              <marker
                id="arrow-zinc"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="rgba(113, 113, 122, 0.5)" />
              </marker>
              <marker
                id="arrow-orange"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="rgba(249, 115, 22, 0.75)" />
              </marker>
              <marker
                id="arrow-violet"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="rgba(139, 92, 246, 0.75)" />
              </marker>
            </defs>

            {computedPaths.map((path, index) => (
              <g key={index}>
                {/* Connector static line with directional arrow */}
                <path
                  d={path.d}
                  fill="none"
                  stroke={path.color}
                  strokeWidth="2"
                  strokeDasharray={path.isDashed ? "5 5" : undefined}
                  markerEnd={path.markerEnd}
                  className="transition-colors duration-300"
                />
                {/* Connector glowing flowing directional particle line */}
                <path
                  d={path.d}
                  fill="none"
                  stroke={path.flowColor}
                  strokeWidth="1.5"
                  strokeDasharray="6 30"
                  className="animate-flow-dash opacity-30"
                />
                {/* Flowing directional chevron arrows */}
                {[...Array(3)].map((_, i) => {
                  const durSeconds = isRunning ? 2.5 : 5;
                  const beginTime = `${(i * durSeconds) / 3}s`;
                  return (
                    <path
                      key={i}
                      d="M -5 -3 L 3 0 L -5 3 L -3 0 Z"
                      fill={path.flowColor}
                      className="transition-opacity duration-300"
                      opacity={isRunning ? "0.95" : "0.55"}
                    >
                      <animateMotion
                        path={path.d}
                        dur={`${durSeconds}s`}
                        begin={beginTime}
                        repeatCount="indefinite"
                        rotate="auto"
                      />
                    </path>
                  );
                })}
              </g>
            ))}

            {/* Remove connection buttons rendered as GPU-accelerated SVG elements to eliminate styling/absolute position recalculation lag */}
            {customLinkMidpoints.map((mid) => (
              <g
                key={`remove-link-${mid.sourceId}-${mid.targetId}`}
                style={{ pointerEvents: 'auto' }}
                className="cursor-pointer group"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                onMouseUp={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleRemoveDependency(mid.sourceId, mid.targetId);
                }}
              >
                <circle
                  cx={mid.x}
                  cy={mid.y}
                  r={9}
                  fill="#09090b"
                  stroke="rgba(239, 68, 68, 0.65)"
                  strokeWidth="1.5"
                  className="hover:stroke-red-400 hover:fill-red-950/60 transition-colors duration-150"
                />
                <text
                  x={mid.x}
                  y={mid.y}
                  textAnchor="middle"
                  dy="3.5"
                  fill="#ef4444"
                  fontSize="11px"
                  fontWeight="bold"
                  className="select-none pointer-events-none font-mono group-hover:fill-red-400"
                >
                  ×
                </text>
                <title>Remove task dependency connection</title>
              </g>
            ))}
          </svg>

          {/* Canvas Groups */}
          {groups.map((group) => {
            const isSelected = selectedNode?.type === 'group' && selectedNode.id === group.id;
            let groupColorClass = 'border-zinc-800 bg-zinc-900/10 hover:border-zinc-750';
            let nameBadgeClass = 'bg-zinc-800 text-zinc-400';
            
            if (group.color === 'cyan') {
              groupColorClass = isSelected ? 'border-cyan-500/50 bg-cyan-500/5 glow-cyan' : 'border-cyan-500/20 bg-cyan-500/5 hover:border-cyan-500/30';
              nameBadgeClass = 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
            } else if (group.color === 'emerald') {
              groupColorClass = isSelected ? 'border-emerald-500/50 bg-emerald-500/5 glow-emerald' : 'border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/30';
              nameBadgeClass = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
            } else if (group.color === 'rose') {
              groupColorClass = isSelected ? 'border-rose-500 bg-rose-500/5 hover:border-rose-500/30' : 'border-rose-500/20 bg-rose-500/5 hover:border-rose-500/30';
              nameBadgeClass = 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
            } else if (group.color === 'zinc') {
              groupColorClass = isSelected ? 'border-zinc-500 bg-zinc-800/10 hover:border-zinc-450' : 'border-zinc-800 bg-zinc-900/10 hover:border-zinc-750';
              nameBadgeClass = 'bg-zinc-800 text-zinc-400 border border-zinc-750';
            }

            return (
              <div
                key={group.id}
                id={`group-${group.id}`}
                onMouseDown={(e) => handleGroupMouseDown(e, group.id, { x: group.x, y: group.y })}
                onClick={(e) => {
                  if (draggedGroup && (Math.abs(e.clientX - draggedGroup.startX) > 3 || Math.abs(e.clientY - draggedGroup.startY) > 3)) {
                    return;
                  }
                  setSelectedNode({ type: 'group', id: group.id });
                }}
                style={{
                  position: 'absolute',
                  left: `${group.x}px`,
                  top: `${group.y}px`,
                  width: `${group.width}px`,
                  height: `${group.height}px`,
                  cursor: draggedGroup?.id === group.id ? 'grabbing' : 'grab',
                  touchAction: 'none',
                  willChange: 'left, top, width, height'
                }}
                className={`rounded-2xl border border-dashed p-4 flex flex-col justify-between select-none relative z-1 transition-colors ${groupColorClass}`}
              >
                {/* Group Label / Header */}
                <div className="absolute -top-3 left-4 flex items-center gap-1.5 pointer-events-auto select-text">
                  <span className={`px-2.5 py-0.5 rounded font-mono text-[9px] uppercase tracking-wider font-bold ${nameBadgeClass}`}>
                    {group.name}
                  </span>
                  
                  {isSelected && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveInspector({ type: 'group', id: group.id });
                        }}
                        className="p-1 rounded bg-zinc-850 border border-zinc-750 text-zinc-400 hover:text-zinc-200 cursor-pointer flex items-center justify-center"
                        title="Configure Group Settings"
                      >
                        <GearIcon size={10} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDialog({
                            title: 'Delete Group',
                            message: `Are you sure you want to delete the group boundary "${group.name}"? Child elements inside this boundary will not be deleted.`,
                            confirmText: 'Delete',
                            onConfirm: () => {
                              setGroups(prev => prev.filter(g => g.id !== group.id));
                              if (activeInspector?.type === 'group' && activeInspector.id === group.id) {
                                setActiveInspector(null);
                              }
                              setSelectedNode(null);
                            }
                          });
                        }}
                        className="p-1 rounded bg-zinc-850 border border-zinc-750 text-rose-400 hover:text-rose-350 cursor-pointer flex items-center justify-center"
                        title="Delete Group"
                      >
                        <TrashIcon size={10} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Resize Handle in Bottom-Right Corner */}
                <div
                  onMouseDown={(e) => handleResizeMouseDown(e, group.id, group.width, group.height)}
                  className="group-resize-handle absolute bottom-1.5 right-1.5 w-4 h-4 cursor-se-resize flex items-end justify-end pointer-events-auto"
                  title="Drag to Resize"
                >
                  <svg width="8" height="8" viewBox="0 0 8 8" className="text-zinc-500 hover:text-zinc-300 transition-colors">
                    <line x1="6" y1="0" x2="6" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="0" y1="6" x2="8" y2="6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
            );
          })}



          {/* Agent Nodes */}
          {agents.map((agent) => {
            const nodeId = `agent-${agent.id}`;
            const pos = positions[nodeId] || getDefaultPosition('agent', agent.id);
            const isSelected = selectedNode?.type === 'agent' && selectedNode.id === agent.id;
            const isManager = crew.process === 'hierarchical' && crew.managerAgentId === agent.id;
            const isThinking = activeAgent === agent.name && isRunning;

            const presets = agent.llmProvider === 'ollama'
              ? (settings.ollama.models || [])
              : LLM_MODELS.filter(m => m.provider === agent.llmProvider).map(m => m.model);

            const defaultModel = agent.llmProvider === 'ollama'
              ? (settings.ollama.defaultModel || 'gemma4:26b-a4b-it-qat')
              : (agent.llmProvider === 'openai' 
                  ? 'gpt-4o-mini' 
                  : agent.llmProvider === 'anthropic' 
                    ? 'claude-3-5-sonnet' 
                    : agent.llmProvider === 'groq' 
                      ? 'llama-3.3-70b-versatile' 
                      : 'gemini-2.5-flash');

            const isPreset = presets.includes(agent.llmModel);

            return (
              <div
                key={agent.id}
                id={`agent-${agent.id}`}
                onMouseDown={(e) => handleMouseDown(e, nodeId, pos)}
                onClick={(e) => {
                  if (draggedNode && (Math.abs(e.clientX - draggedNode.startX) > 3 || Math.abs(e.clientY - draggedNode.startY) > 3)) {
                    return;
                  }
                  setSelectedNode({ type: 'agent', id: agent.id });
                  setActiveInspector({ type: 'agent', id: agent.id });
                }}
                style={{
                  position: 'absolute',
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  cursor: draggedNode?.id === nodeId ? 'grabbing' : 'grab',
                  touchAction: 'none',
                  willChange: 'left, top'
                }}
                className={`canvas-node p-4 rounded-xl border bg-zinc-900/90 border-zinc-800 space-y-2.5 hover:bg-zinc-900 relative w-64 z-10 ${
                  isThinking 
                    ? 'border-emerald-500/60 glow-emerald scale-[1.01]' 
                    : isSelected 
                      ? 'border-emerald-500/40 glow-emerald' 
                      : 'hover:border-emerald-500/20'
                }`}
              >
                {isManager && (
                  <span className="absolute -top-2 right-4 bg-emerald-500 text-zinc-950 font-bold text-[8px] font-mono px-1.5 py-0.5 rounded border border-zinc-900 select-none pointer-events-none">
                    MANAGER
                  </span>
                )}
                <div className="flex items-center gap-2.5 pointer-events-none">
                  <div className={`p-1.5 rounded-lg ${isThinking ? 'bg-emerald-500/10 text-emerald-400' : isSelected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-850 text-zinc-500'}`}>
                    <RobotIcon size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-zinc-200">{agent.name}</h4>
                    <p className="text-[9px] text-zinc-500 font-mono uppercase tracking-wider">{agent.llmProvider}</p>
                  </div>
                  {isThinking && (
                    <span className="ml-auto text-[8px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/10">
                      THINKING
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-zinc-400 italic line-clamp-1 border-t border-zinc-850 pt-2 pointer-events-none">
                  {agent.role}
                </p>
                <div className="mt-2.5 pt-2 border-t border-zinc-850/60 flex flex-col gap-2">
                  <div className="flex items-center gap-1.5">
                    <select
                      value={agent.llmProvider}
                      onChange={(e) => {
                        const newProvider = e.target.value as Agent['llmProvider'];
                        let defaultModel = 'gemini-2.5-flash';
                        if (newProvider === 'openai') defaultModel = 'gpt-4o-mini';
                        if (newProvider === 'anthropic') defaultModel = 'claude-3-5-sonnet';
                        if (newProvider === 'groq') defaultModel = 'llama-3.3-70b-versatile';
                        if (newProvider === 'ollama') defaultModel = settings.ollama.defaultModel || 'gemma4:26b-a4b-it-qat';
                        
                        const updated = agents.map(a => a.id === agent.id ? { ...a, llmProvider: newProvider, llmModel: defaultModel } : a);
                        onUpdateAgents?.(updated);
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onWheel={(e) => e.stopPropagation()}
                      className="w-[82px] max-w-[82px] text-[9px] bg-zinc-950/80 border border-zinc-850 text-zinc-300 rounded-md px-1.5 py-1 focus:outline-none focus:border-emerald-500/30 cursor-pointer"
                    >
                      <option value="gemini">Gemini</option>
                      <option value="openai">OpenAI</option>
                      <option value="anthropic">Anthropic</option>
                      <option value="groq">Groq</option>
                      <option value="ollama">Ollama</option>
                    </select>

                    <select
                      value={isPreset ? agent.llmModel : 'custom'}
                      onChange={(e) => {
                        const val = e.target.value;
                        const finalModel = val === 'custom' ? defaultModel : val;
                        const updated = agents.map(a => a.id === agent.id ? { ...a, llmModel: finalModel } : a);
                        onUpdateAgents?.(updated);
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onWheel={(e) => e.stopPropagation()}
                      className="w-[133px] max-w-[133px] text-[9px] bg-zinc-950/80 border border-zinc-850 text-zinc-300 rounded-md px-1.5 py-1 focus:outline-none focus:border-emerald-500/30 cursor-pointer font-mono truncate"
                    >
                      {agent.llmProvider === 'ollama' ? (
                        <>
                          {presets.map(m => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                          {presets.length === 0 && (
                            <option value={defaultModel}>{defaultModel}</option>
                          )}
                        </>
                      ) : (
                        LLM_MODELS.filter(m => m.provider === agent.llmProvider).map(m => (
                          <option key={m.model} value={m.model}>{m.label}</option>
                        ))
                      )}
                      <option value="custom">Custom ID...</option>
                    </select>
                  </div>

                  {!isPreset && (
                    <input
                      type="text"
                      placeholder={`Enter custom ${agent.llmProvider} model ID...`}
                      value={agent.llmModel}
                      onChange={(e) => {
                        const updated = agents.map(a => a.id === agent.id ? { ...a, llmModel: e.target.value } : a);
                        onUpdateAgents?.(updated);
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onWheel={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                      className="w-full text-[9px] bg-zinc-950/80 border border-zinc-850 text-zinc-300 rounded-md px-1.5 py-1 focus:outline-none focus:border-emerald-500/30 font-mono"
                    />
                  )}
                </div>

                {(() => {
                  const placeholders = getAgentPlaceholders(agent);
                  if (placeholders.length === 0) return null;
                  return (
                    <div className="mt-2 pt-2 border-t border-zinc-800/60 space-y-2 select-none" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                      <div className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-sans">Agent Parameters</div>
                      {placeholders.map(p => (
                        <div key={p} className="flex flex-col gap-1">
                          <label className="text-[8px] text-zinc-450 font-medium capitalize font-sans">{p.replace('_', ' ')}</label>
                          <input
                            type="text"
                            value={runInputs[p] || ''}
                            onChange={(e) => setRunInputs(prev => ({ ...prev, [p]: e.target.value }))}
                            className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-[10px] text-zinc-200 focus:outline-none focus:border-emerald-500/45 font-mono w-full cursor-text"
                            placeholder={`Value for {${p}}...`}
                          />
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            );
          })}
          {agents.length === 0 && (
            <div 
              style={{
                position: 'absolute',
                left: '360px',
                top: '265px',
              }}
              className="p-4 rounded-xl border border-dashed border-zinc-800 text-center text-xs text-zinc-650 w-64 select-none pointer-events-none"
            >
              Please create an agent first.
            </div>
          )}

          {/* Task Nodes */}
          {tasks.map((task, index) => {
            const nodeId = `task-${task.id}`;
            const pos = positions[nodeId] || getDefaultPosition('task', task.id);
            const isSelected = selectedNode?.type === 'task' && selectedNode.id === task.id;

            return (
              <div
                key={task.id}
                id={`node-task-${task.id}`}
                onMouseDown={(e) => handleMouseDown(e, nodeId, pos)}
                onClick={(e) => {
                  if (draggedNode && (Math.abs(e.clientX - draggedNode.startX) > 3 || Math.abs(e.clientY - draggedNode.startY) > 3)) {
                    return;
                  }
                  setSelectedNode({ type: 'task', id: task.id });
                  setActiveInspector({ type: 'task', id: task.id });
                }}
                style={{
                  position: 'absolute',
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  cursor: draggedNode?.id === nodeId ? 'grabbing' : 'grab',
                  touchAction: 'none',
                  willChange: 'left, top'
                }}
                className={`canvas-node p-4 rounded-xl border bg-zinc-900/90 border-zinc-800 space-y-2.5 hover:bg-zinc-900 w-64 z-10 ${
                  isSelected ? 'border-emerald-500/50 glow-emerald' : 'hover:border-emerald-500/20'
                }`}
              >
                <div className="flex items-center gap-2 pointer-events-none">
                  <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                    <ListChecksIcon size={16} />
                  </div>
                  <h4 className="text-xs font-bold text-zinc-200">Task {index + 1}</h4>
                  {task.asyncExecution && (
                    <span className="ml-auto text-[8px] font-mono bg-cyan-500/10 text-cyan-400 px-1 rounded border border-cyan-500/10">ASYNC</span>
                  )}
                  {task.contextTaskIds && task.contextTaskIds.length > 0 && (
                    <span className={`${task.asyncExecution ? '' : 'ml-auto'} text-[8px] font-mono bg-amber-500/10 text-amber-400 px-1 rounded border border-amber-500/10`}>WAITS</span>
                  )}
                </div>
                <p className="text-[10px] text-zinc-400 line-clamp-2 leading-relaxed border-t border-zinc-850 pt-2 pointer-events-none">
                  {task.description}
                </p>

                {(() => {
                  const placeholders = getTaskNodePlaceholders(task);
                  if (placeholders.length === 0) return null;
                  return (
                    <div className="mt-2 pt-2 border-t border-zinc-800/60 space-y-2 select-none" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                      <div className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-sans">Task Parameters</div>
                      {placeholders.map(p => (
                        <div key={p} className="flex flex-col gap-1">
                          <label className="text-[8px] text-zinc-455 font-medium capitalize font-sans">{p.replace('_', ' ')}</label>
                          <input
                            type="text"
                            value={runInputs[p] || ''}
                            onChange={(e) => setRunInputs(prev => ({ ...prev, [p]: e.target.value }))}
                            className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-[10px] text-zinc-200 focus:outline-none focus:border-emerald-500/45 font-mono w-full cursor-text"
                            placeholder={`Value for {${p}}...`}
                          />
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {/* Input Port (Target dependency anchor) */}
                <div
                  onMouseUp={(e) => handlePortMouseUp(e, task.id, 'input')}
                  style={{ top: '48px' }}
                  className="absolute -left-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-zinc-900 border-2 border-zinc-700 hover:border-violet-500 hover:scale-125 transition-all flex items-center justify-center cursor-crosshair z-25"
                  title="Drag another task's output port here to create a dependency link"
                >
                  <div className="w-1 h-1 rounded-full bg-zinc-500 hover:bg-violet-450" />
                </div>
                
                {/* Output Port (Source dependency anchor) */}
                <div
                  onMouseDown={(e) => handlePortMouseDown(e, task.id, 'output')}
                  style={{ top: '48px' }}
                  className="absolute -right-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-zinc-900 border-2 border-zinc-700 hover:border-violet-500 hover:scale-125 transition-all flex items-center justify-center cursor-crosshair z-25"
                  title="Drag from here to another task's input port to set dependency"
                >
                  <div className="w-1 h-1 rounded-full bg-zinc-500 hover:bg-violet-450" />
                </div>
              </div>
            );
          })}
          {tasks.length === 0 && (
            <div 
              style={{
                position: 'absolute',
                left: '700px',
                top: '265px',
              }}
              className="p-4 rounded-xl border border-dashed border-zinc-800 text-center text-xs text-zinc-650 w-64 select-none pointer-events-none"
            >
              No tasks configured.
            </div>
          )}

          {/* Final Output Node */}
          {(() => {
            const nodeId = 'output';
            const pos = positions[nodeId] || getDefaultPosition('output', 'output');
            const isSelected = selectedNode?.type === 'output';

            return (
              <div
                id="node-output"
                onMouseDown={(e) => handleMouseDown(e, nodeId, pos)}
                onClick={(e) => {
                  if (draggedNode && (Math.abs(e.clientX - draggedNode.startX) > 3 || Math.abs(e.clientY - draggedNode.startY) > 3)) {
                    return;
                  }
                  setSelectedNode({ type: 'output', id: 'output' });
                  setActiveInspector({ type: 'output', id: 'output' });
                }}
                style={{
                  position: 'absolute',
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  cursor: draggedNode?.id === nodeId ? 'grabbing' : 'grab',
                  touchAction: 'none',
                  willChange: 'left, top'
                }}
                className={`canvas-node p-5 rounded-xl border transition-colors duration-300 select-none flex flex-col items-center gap-3 w-52 z-10 cursor-pointer ${
                  isSelected
                    ? 'border-emerald-400 bg-zinc-900 glow-emerald scale-[1.01]'
                    : finalResult
                      ? 'border-emerald-500/40 bg-zinc-900/90 hover:bg-zinc-900 hover:border-emerald-400 glow-emerald/20'
                      : 'border-zinc-800/80 bg-zinc-900/60 hover:bg-zinc-900 hover:border-zinc-700'
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center pointer-events-none transition-all duration-300 border ${
                  finalResult
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-400'
                    : 'bg-zinc-800/40 border-zinc-800 text-zinc-500'
                }`}>
                  <CheckIcon size={20} weight="bold" />
                </div>
                <div className="text-center pointer-events-none">
                  <h4 className="text-xs font-bold text-zinc-100">Final Outcome</h4>
                  {finalResult ? (
                    <p className="text-[9px] text-emerald-400 font-mono mt-1 font-bold">● Ready to View</p>
                  ) : (
                    <p className="text-[9px] text-zinc-550 font-mono mt-1">Markdown Report</p>
                  )}
                </div>
              </div>
            );
          })()}

        </div>

      {/* Floating Canvas Controls (Bottom Left) */}
      <div className="absolute bottom-6 left-6 flex items-center gap-1.5 bg-zinc-900/90 border border-zinc-800 rounded-xl p-2 shadow-2xl glass-effect z-20 select-none">
        <button
          onClick={() => setZoom((z: number) => Math.max(0.2, parseFloat((z - 0.1).toFixed(2))))}
          className="w-8 h-8 rounded-lg border border-zinc-800 hover:border-zinc-750 text-zinc-400 hover:text-zinc-200 flex items-center justify-center cursor-pointer transition-colors"
          title="Zoom Out"
        >
          <MinusIcon size={14} weight="bold" />
        </button>
        <span className="text-[10px] font-mono text-zinc-350 min-w-[48px] text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom((z: number) => Math.min(3.0, parseFloat((z + 0.1).toFixed(2))))}
          className="w-8 h-8 rounded-lg border border-zinc-800 hover:border-zinc-750 text-zinc-400 hover:text-zinc-200 flex items-center justify-center cursor-pointer transition-colors"
          title="Zoom In"
        >
          <PlusIcon size={14} weight="bold" />
        </button>
        <div className="h-4 w-px bg-zinc-800 mx-1" />
        <button
          onClick={() => {
            setZoom(1.0);
            setPan({ x: 0, y: 0 });
          }}
          className="w-8 h-8 rounded-lg border border-zinc-800 hover:border-zinc-750 text-zinc-400 hover:text-zinc-200 flex items-center justify-center cursor-pointer transition-colors"
          title="Recenter & Fit View"
        >
          <CornersOutIcon size={14} weight="bold" />
        </button>
      </div>

      {/* Floating Property Inspector (Contextual Node Attachment) */}
      {!draggedNode && !draggedGroup && (selectedAgentDetails || selectedTaskDetails || activeInspector?.type === 'model' || activeInspector?.type === 'group' || activeInspector?.type === 'output') && (
        <div 
          style={{
            ...inspectorStyle,
            transition: (isPanning || draggedNode || draggedGroup || resizingGroup) 
              ? 'none' 
              : 'left 0.15s cubic-bezier(0.2, 0.8, 0.2, 1), top 0.15s cubic-bezier(0.2, 0.8, 0.2, 1), width 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)'
          }}
          className={`${activeInspector?.type === 'output' ? 'h-[360px]' : 'max-h-[450px]'} bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-2xl glass-effect z-20 flex flex-col select-text properties-inspector`}
          onWheel={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center border-b border-zinc-800 pb-3 mb-3">
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              Properties Inspector
            </span>
            <button
              onClick={() => {
                setActiveInspector(null);
                setSelectedNode(null);
              }}
              className="text-xs text-zinc-500 hover:text-zinc-300 font-bold uppercase cursor-pointer"
            >
              Close
            </button>
          </div>
          
          <div className="overflow-y-auto flex-1 space-y-3 pr-1">
            {selectedAgentDetails && (
              <>
                <div className="flex items-center gap-2">
                  <RobotIcon size={16} className="text-emerald-400" />
                  <h3 className="text-sm font-bold text-zinc-200">{selectedAgentDetails.name}</h3>
                  <span className="text-[10px] font-mono text-zinc-500 bg-zinc-800/80 px-1.5 py-0.5 rounded ml-auto uppercase">
                    {selectedAgentDetails.llmProvider}
                  </span>
                </div>
                {(() => {
                  const presets = selectedAgentDetails.llmProvider === 'ollama'
                    ? (settings.ollama.models || [])
                    : LLM_MODELS.filter(m => m.provider === selectedAgentDetails.llmProvider).map(m => m.model);

                  const defaultModel = selectedAgentDetails.llmProvider === 'ollama'
                    ? (settings.ollama.defaultModel || 'gemma4:26b-a4b-it-qat')
                    : (selectedAgentDetails.llmProvider === 'openai' 
                        ? 'gpt-4o-mini' 
                        : selectedAgentDetails.llmProvider === 'anthropic' 
                          ? 'claude-3-5-sonnet' 
                          : selectedAgentDetails.llmProvider === 'groq' 
                            ? 'llama-3.3-70b-versatile' 
                            : 'gemini-2.5-flash');

                  const isPreset = presets.includes(selectedAgentDetails.llmModel);

                  return (
                    <div className="space-y-2 p-2.5 bg-zinc-950/80 rounded-lg border border-zinc-850">
                      <p className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider font-semibold">LLM Configuration</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[8px] text-zinc-500 block mb-0.5 font-bold uppercase">Provider</label>
                          <select
                            value={selectedAgentDetails.llmProvider}
                            onChange={(e) => {
                              const newProvider = e.target.value as Agent['llmProvider'];
                              let dModel = 'gemini-2.5-flash';
                              if (newProvider === 'openai') dModel = 'gpt-4o-mini';
                              if (newProvider === 'anthropic') dModel = 'claude-3-5-sonnet';
                              if (newProvider === 'groq') dModel = 'llama-3.3-70b-versatile';
                              if (newProvider === 'ollama') dModel = settings.ollama.defaultModel || 'gemma4:26b-a4b-it-qat';
                              
                              if (onUpdateAgents) {
                                const updated = agents.map(a => a.id === selectedAgentDetails.id ? { ...a, llmProvider: newProvider, llmModel: dModel } : a);
                                onUpdateAgents(updated);
                              }
                            }}
                            className="w-full text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-md px-1.5 py-1 focus:outline-none focus:border-emerald-500/30 cursor-pointer"
                          >
                            <option value="gemini">Gemini</option>
                            <option value="openai">OpenAI</option>
                            <option value="anthropic">Anthropic</option>
                            <option value="groq">Groq</option>
                            <option value="ollama">Ollama</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[8px] text-zinc-500 block mb-0.5 font-bold uppercase">Model</label>
                          <select
                            value={isPreset ? selectedAgentDetails.llmModel : 'custom'}
                            onChange={(e) => {
                              const val = e.target.value;
                              const finalModel = val === 'custom' ? defaultModel : val;
                              if (onUpdateAgents) {
                                const updated = agents.map(a => a.id === selectedAgentDetails.id ? { ...a, llmModel: finalModel } : a);
                                onUpdateAgents(updated);
                              }
                            }}
                            className="w-full text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-md px-1.5 py-1 focus:outline-none focus:border-emerald-500/30 cursor-pointer font-mono truncate"
                          >
                            {selectedAgentDetails.llmProvider === 'ollama' ? (
                              <>
                                {presets.map(m => (
                                  <option key={m} value={m}>{m}</option>
                                ))}
                                {presets.length === 0 && (
                                  <option value={defaultModel}>{defaultModel}</option>
                                )}
                              </>
                            ) : (
                              LLM_MODELS.filter(m => m.provider === selectedAgentDetails.llmProvider).map(m => (
                                <option key={m.model} value={m.model}>{m.label}</option>
                              ))
                            )}
                            <option value="custom">Custom ID...</option>
                          </select>
                        </div>
                      </div>

                      {!isPreset && (
                        <input
                          type="text"
                          placeholder="Custom Model ID..."
                          value={selectedAgentDetails.llmModel}
                          onChange={(e) => {
                            if (onUpdateAgents) {
                              const updated = agents.map(a => a.id === selectedAgentDetails.id ? { ...a, llmModel: e.target.value } : a);
                              onUpdateAgents(updated);
                            }
                          }}
                          className="w-full text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-md px-2 py-1.5 focus:outline-none focus:border-emerald-500/30 font-mono"
                        />
                      )}
                    </div>
                  );
                })()}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Goal</p>
                  <p className="text-xs text-zinc-300 leading-normal bg-zinc-950 p-2.5 rounded border border-zinc-850 italic">
                    "{selectedAgentDetails.goal}"
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Backstory</p>
                  <p className="text-xs text-zinc-400 leading-relaxed bg-zinc-950 p-2.5 rounded border border-zinc-850">
                    {selectedAgentDetails.backstory}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Reports to (Manager)</p>
                  <select
                    value={selectedAgentDetails.managerId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (onUpdateAgents) {
                        const updated = agents.map(a => a.id === selectedAgentDetails.id ? { ...a, managerId: val || undefined } : a);
                        onUpdateAgents(updated);
                      }
                    }}
                    className="w-full text-xs bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-300 focus:outline-none focus:border-emerald-500/30"
                  >
                    <option value="">No Manager (Top Level)</option>
                    {agents.filter(a => a.id !== selectedAgentDetails.id).map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.role})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-zinc-500">
                  <div>Temperature: <span className="text-zinc-300">{selectedAgentDetails.temperature}</span></div>
                  <div>Delegation: <span className="text-zinc-300">{selectedAgentDetails.allowDelegation ? 'Yes' : 'No'}</span></div>
                </div>

                {(() => {
                  const placeholders = getAgentPlaceholders(selectedAgentDetails);
                  if (placeholders.length === 0) return null;
                  return (
                    <div className="space-y-2.5 p-3 bg-zinc-950/60 rounded-xl border border-zinc-850">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider font-semibold font-sans">Agent Parameters</p>
                      <div className="space-y-2">
                        {placeholders.map(p => (
                          <div key={p} className="flex flex-col gap-1">
                            <label className="text-[9px] text-zinc-400 capitalize font-sans">{p.replace('_', ' ')}</label>
                            <input
                              type="text"
                              value={runInputs[p] || ''}
                              onChange={(e) => setRunInputs(prev => ({ ...prev, [p]: e.target.value }))}
                              className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-250 focus:outline-none focus:border-emerald-500/40 font-mono w-full"
                              placeholder={`Value for {${p}}...`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

            {selectedTaskDetails && (
              <>
                <div className="flex items-center gap-2">
                  <ListChecksIcon size={16} className="text-emerald-400" />
                  <h3 className="text-sm font-bold text-zinc-200">Task details</h3>
                  <span className="text-[10px] font-mono text-zinc-500 bg-zinc-800/80 px-1.5 py-0.5 rounded ml-auto">
                    Assigned: {agents.find(a => a.id === selectedTaskDetails.agentId)?.name || 'None'}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Description</p>
                  <p className="text-xs text-zinc-300 leading-normal bg-zinc-950 p-2.5 rounded border border-zinc-850">
                    {selectedTaskDetails.description}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Expected Output</p>
                  <p className="text-xs text-zinc-400 leading-relaxed bg-zinc-950 p-2.5 rounded border border-zinc-850">
                    {selectedTaskDetails.expectedOutput}
                  </p>
                </div>

                {(() => {
                  const placeholders = getTaskNodePlaceholders(selectedTaskDetails);
                  if (placeholders.length === 0) return null;
                  return (
                    <div className="space-y-2.5 p-3 bg-zinc-950/60 rounded-xl border border-zinc-850">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider font-semibold font-sans">Task Parameters</p>
                      <div className="space-y-2">
                        {placeholders.map(p => (
                          <div key={p} className="flex flex-col gap-1">
                            <label className="text-[9px] text-zinc-400 capitalize font-sans">{p.replace('_', ' ')}</label>
                            <input
                              type="text"
                              value={runInputs[p] || ''}
                              onChange={(e) => setRunInputs(prev => ({ ...prev, [p]: e.target.value }))}
                              className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-250 focus:outline-none focus:border-emerald-500/40 font-mono w-full"
                              placeholder={`Value for {${p}}...`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Context Dependencies — select which tasks this task waits for */}
                {tasks.length > 1 && (
                  <div className="space-y-2.5 p-3 bg-zinc-950/60 rounded-xl border border-zinc-850">
                    <p className="text-[10px] font-mono text-amber-400/80 uppercase tracking-wider font-semibold">Context Dependencies</p>
                    <p className="text-[9px] text-zinc-500 leading-relaxed">Select tasks that must complete before this task starts. Enables parallel execution patterns.</p>
                    <div className="space-y-1.5">
                      {tasks.filter(t => t.id !== selectedTaskDetails.id).map((t) => {
                        const isCtx = selectedTaskDetails.contextTaskIds?.includes(t.id) || false;
                        return (
                          <label key={t.id} className="flex items-center gap-2 cursor-pointer group">
                            <input
                              type="checkbox"
                              checked={isCtx}
                              onChange={(e) => {
                                if (!onUpdateTasks) return;
                                const updated = tasks.map(task => {
                                  if (task.id !== selectedTaskDetails.id) return task;
                                  const currentCtx = task.contextTaskIds || [];
                                  const newCtx = e.target.checked
                                    ? [...currentCtx, t.id]
                                    : currentCtx.filter(id => id !== t.id);
                                  return { ...task, contextTaskIds: newCtx.length > 0 ? newCtx : undefined };
                                });
                                onUpdateTasks(updated);
                              }}
                              className="accent-amber-500 w-3 h-3 rounded cursor-pointer"
                            />
                            <span className={`text-[10px] font-mono ${isCtx ? 'text-amber-300' : 'text-zinc-400 group-hover:text-zinc-300'} transition-colors`}>
                              Task {tasks.findIndex(x => x.id === t.id) + 1}
                            </span>
                            <span className="text-[9px] text-zinc-600 truncate max-w-[140px]">
                              {t.description.slice(0, 40)}...
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {activeInspector?.type === 'model' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <CpuIcon size={16} className="text-cyan-400" />
                  <h3 className="text-sm font-bold text-zinc-200 capitalize">{activeInspector.id} Provider</h3>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Agents mapped to {activeInspector.id} will execute queries using this vendor's endpoints. Local models rely on Ollama connection interfaces.
                </p>
                <div className="space-y-2">
                  <p className="text-[10px] font-mono text-zinc-500 uppercase">Configured Models for Provider</p>
                  <div className="flex flex-col gap-1.5">
                    {LLM_MODELS.filter(m => m.provider === activeInspector.id).map(m => (
                      <span key={m.model} className="text-[10px] font-mono bg-zinc-950 px-2 py-1 rounded text-zinc-300 border border-zinc-850">
                        {m.model}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeInspector?.type === 'group' && (() => {
              const group = groups.find(g => g.id === activeInspector.id);
              if (!group) return null;
              return (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${
                      group.color === 'cyan' ? 'bg-cyan-500/10 text-cyan-400' :
                      group.color === 'emerald' ? 'bg-emerald-500/10 text-emerald-400' :
                      group.color === 'rose' ? 'bg-rose-500/10 text-rose-400' :
                      'bg-zinc-800 text-zinc-400'
                    }`}>
                      {group.color || 'zinc'}
                    </span>
                    <h3 className="text-sm font-bold text-zinc-200">Edit Group Boundary</h3>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Group Name</label>
                    <input
                      type="text"
                      value={group.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGroups(prev => prev.map(g => g.id === group.id ? { ...g, name: val } : g));
                      }}
                      className="w-full bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs px-3 py-2 rounded focus:outline-none focus:border-emerald-500/50"
                      placeholder="e.g. Content Generation Division"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Accent Theme</label>
                    <div className="flex gap-2">
                      {(['zinc', 'cyan', 'emerald', 'rose'] as const).map((color) => (
                        <button
                          key={color}
                          onClick={() => setGroups(prev => prev.map(g => g.id === group.id ? { ...g, color } : g))}
                          className={`flex-1 py-1 rounded text-[10px] font-mono font-bold uppercase transition-all border ${
                            group.color === color
                              ? color === 'cyan' ? 'border-cyan-500 bg-cyan-500/10 text-cyan-400 border-cyan-500/30' :
                                color === 'emerald' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                                color === 'rose' ? 'border-rose-500 bg-rose-500/10 text-rose-400 border-rose-500/30' :
                                'border-zinc-500 bg-zinc-800 text-zinc-200'
                              : 'border-zinc-800 bg-zinc-950 text-zinc-500 hover:text-zinc-350'
                          }`}
                        >
                          {color}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-zinc-500 uppercase">Width (px)</label>
                      <input
                        type="number"
                        value={group.width}
                        onChange={(e) => {
                          const val = Math.max(100, parseInt(e.target.value) || 100);
                          setGroups(prev => prev.map(g => g.id === group.id ? { ...g, width: val } : g));
                        }}
                        className="w-full bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs px-2 py-1 rounded focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-zinc-500 uppercase">Height (px)</label>
                      <input
                        type="number"
                        value={group.height}
                        onChange={(e) => {
                          const val = Math.max(100, parseInt(e.target.value) || 100);
                          setGroups(prev => prev.map(g => g.id === group.id ? { ...g, height: val } : g));
                        }}
                        className="w-full bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs px-2 py-1 rounded focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setConfirmDialog({
                        title: 'Delete Group',
                        message: `Are you sure you want to delete the group boundary "${group.name}"? Child elements inside this boundary will not be deleted.`,
                        confirmText: 'Delete',
                        onConfirm: () => {
                          setGroups(prev => prev.filter(g => g.id !== group.id));
                          setActiveInspector(null);
                          setSelectedNode(null);
                        }
                      });
                    }}
                    className="w-full mt-2 py-2 rounded bg-rose-950/20 border border-rose-500/10 hover:border-rose-500/20 text-rose-400 text-xs font-bold transition-colors"
                  >
                    Delete Group Boundary
                  </button>
                </div>
              );
            })()}

            {activeInspector?.type === 'output' && (
              <div className="flex flex-col h-full space-y-3 min-h-0">
                <div className="flex items-center gap-2 select-none">
                  <CheckIcon size={16} className="text-emerald-400" />
                  <h3 className="text-xs font-mono font-bold text-zinc-300 uppercase tracking-wide">Crew Output Report</h3>
                  {finalResult && (
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(finalResult);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-zinc-800 bg-zinc-950/60 hover:bg-zinc-900 text-[10px] font-semibold text-zinc-300 hover:text-zinc-100 transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <CheckIcon size={12} className="text-emerald-450" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon size={12} />
                          <span>Copy Result</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto mt-2 p-3 bg-zinc-950 rounded-xl border border-zinc-850/80 select-text" style={{ userSelect: 'text', WebkitUserSelect: 'text' }}>
                  {finalResult ? (
                    <MarkdownRenderer content={finalResult} />
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center select-none text-zinc-500 h-full">
                      <TerminalIcon size={28} className="mb-2 text-zinc-700" />
                      <h4 className="text-xs font-bold text-zinc-400">No Outcome Report Yet</h4>
                      <p className="text-[10px] text-zinc-550 max-w-[260px] mt-1.5 leading-relaxed">
                        Run the crew from the bottom drawer or console tab first. Once execution finishes, your formatted Markdown report will be loaded here.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      </div>

      {/* Embedded Sliding Console Drawer at bottom */}
      {showConsole && (
        <div 
          style={{ height: `${consoleHeight}px` }}
          className="console-drawer border-t border-zinc-850 bg-[#070708] flex flex-col shrink-0 z-10 font-mono text-xs select-text relative"
          onWheel={(e) => e.stopPropagation()}
        >
          {/* Resize Handle at the top border */}
          <div 
            onMouseDown={(e) => {
              e.preventDefault();
              setIsResizingConsole(true);
            }}
            className="absolute top-0 left-0 right-0 h-1.5 cursor-ns-resize hover:bg-emerald-500/40 bg-zinc-850/50 transition-colors z-20"
            title="Drag to resize console"
          />
          {/* Console Drawer Header */}
          <div className="px-6 py-2 border-b border-zinc-850 flex items-center justify-between bg-zinc-950 text-zinc-400 select-none shrink-0 pt-3">
            <div className="flex items-center gap-2">
              <TerminalIcon size={14} className="text-emerald-400" />
              <span className="font-bold text-[10px] tracking-wider uppercase text-zinc-300">Local Execution Console</span>
              <span className={`ml-2 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${
                statusText === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                statusText === 'failed' || statusText === 'cancelled' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                statusText === 'idle' ? 'bg-zinc-850 text-zinc-500' :
                'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
              }`}>
                {statusText}
              </span>
            </div>
            
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  const rawText = logs.map(l => `${l.type.toUpperCase()}: ${l.message}`).join('\n');
                  const blob = new Blob([rawText], { type: 'text/plain' });
                  const link = document.createElement('a');
                  link.href = URL.createObjectURL(blob);
                  link.download = `canvas_run_logs_${Date.now()}.txt`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                disabled={logs.length === 0}
                className="text-[10px] text-zinc-500 hover:text-zinc-300 disabled:opacity-40 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <DownloadIcon size={12} /> Download
              </button>
              <button
                onClick={() => setLogs([])}
                disabled={logs.length === 0}
                className="text-[10px] text-zinc-500 hover:text-zinc-300 disabled:opacity-40 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <TrashIcon size={12} /> Clear
              </button>
              <button
                onClick={() => setShowConsole(false)}
                className="text-xs text-zinc-500 hover:text-zinc-300 font-bold uppercase cursor-pointer"
              >
                Hide
              </button>
            </div>
          </div>

          {/* Console Drawer content */}
          <div className="flex-1 flex min-h-0 overflow-hidden bg-[#050506]">
            {/* Left pane: Logs */}
            <div className="flex-1 p-4 overflow-y-auto space-y-1 font-mono text-xs select-text">
              {logs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-655 font-sans text-xs select-none py-12 text-center">
                  <TerminalIcon size={24} className="mb-2 text-zinc-800" />
                  <p>No console data available.</p>
                  <p className="text-[10px] text-zinc-700 mt-1">Click <strong className="font-semibold text-zinc-400">Run Crew</strong> in header to execute locally.</p>
                </div>
              ) : (
                logs.map((log, index) => {
                  let textClass = 'text-zinc-350';
                  if (log.type === 'info') textClass = 'text-sky-400 font-semibold';
                  if (log.type === 'stderr') textClass = 'text-rose-400';
                  if (log.type === 'exit') textClass = 'text-amber-400 font-bold border-t border-zinc-800/30 pt-1 mt-1';
                  
                  return (
                    <div key={index} className={`whitespace-pre-wrap leading-relaxed select-text ${textClass}`} style={{ userSelect: 'text', WebkitUserSelect: 'text' }}>
                      {log.message}
                    </div>
                  );
                })
              )}
              <div ref={terminalEndRef} />
            </div>

            {/* Right pane: Cost & Timeline */}
            {logs.length > 0 && (
              <div className="w-80 shrink-0 border-l border-zinc-850 p-4 overflow-y-auto space-y-4 bg-zinc-900/10 font-sans">
                {(() => {
                  let promptTokens = 0;
                  let completionTokens = 0;
                  let totalTokens = 0;
                  let cost = 0;

                  logs.forEach(log => {
                    if (log.type === 'stdout' || log.type === 'stderr') {
                      const promptMatch = log.message.match(/Prompt\s+Tokens:\s*(\d+)/i);
                      if (promptMatch) promptTokens += parseInt(promptMatch[1], 10);

                      const compMatch = log.message.match(/(?:Completion|Response)\s+Tokens:\s*(\d+)/i);
                      if (compMatch) completionTokens += parseInt(compMatch[1], 10);

                      const totalMatch = log.message.match(/Total\s+Tokens:\s*(\d+)/i);
                      if (totalMatch) totalTokens += parseInt(totalMatch[1], 10);
                    }
                  });

                  if (totalTokens === 0 && logs.length > 0) {
                    let totalWords = 0;
                    agents.forEach(a => {
                      totalWords += (a.role?.split(/\s+/).length || 0) + (a.goal?.split(/\s+/).length || 0) + (a.backstory?.split(/\s+/).length || 0);
                    });
                    tasks.forEach(t => {
                      totalWords += (t.description?.split(/\s+/).length || 0) + (t.expectedOutput?.split(/\s+/).length || 0);
                    });
                    promptTokens = Math.round(totalWords * 1.35) + 350;

                    const outputWords = finalResult ? finalResult.split(/\s+/).length : 0;
                    completionTokens = Math.round(outputWords * 1.35);
                    totalTokens = promptTokens + completionTokens;
                  }

                  let inputRate = 0.0001;
                  let outputRate = 0.0003;
                  const primaryAgent = agents[0];
                  if (primaryAgent) {
                    const provider = primaryAgent.llmProvider;
                    const model = primaryAgent.llmModel;
                    if (provider === 'openai') {
                      if (model.includes('gpt-4o-mini') || model.includes('o3-mini')) {
                        inputRate = 0.00015; outputRate = 0.0006;
                      } else {
                        inputRate = 0.005; outputRate = 0.015;
                      }
                    } else if (provider === 'anthropic') {
                      inputRate = 0.003; outputRate = 0.015;
                    } else if (provider === 'gemini') {
                      inputRate = 0.000075; outputRate = 0.0003;
                    } else if (provider === 'ollama' || provider === 'lmstudio') {
                      inputRate = 0; outputRate = 0;
                    }
                  }
                  cost = (promptTokens / 1000) * inputRate + (completionTokens / 1000) * outputRate;

                  return (
                    <>
                      {totalTokens > 0 && (
                        <CostBreakdownCard tokens={{ prompt: promptTokens, completion: completionTokens, total: totalTokens }} cost={cost} />
                      )}
                      {timeline.length > 0 && (
                        <GanttTimelineWidget timeline={timeline} />
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {confirmDialog && (
        <div className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none animate-fade-in">
          <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-4 glow-rose/10">
            <h3 className="text-sm font-bold text-zinc-100">{confirmDialog.title}</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">{confirmDialog.message}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-3.5 py-1.5 rounded-lg border border-zinc-850 hover:border-zinc-750 text-zinc-400 hover:text-zinc-200 text-xs font-semibold cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-450 text-zinc-950 text-xs font-bold cursor-pointer transition-colors"
              >
                {confirmDialog.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
