import { useState, useEffect, useRef } from 'react';
import { 
  PlayIcon, 
  StopIcon, 
  TrashIcon, 
  DownloadIcon, 
  TerminalIcon, 
  RobotIcon,
  CpuIcon,
  HourglassIcon,
  CheckIcon,
  ClockAfternoonIcon,
  FileTextIcon
} from '@phosphor-icons/react';
import type { Agent, Task, Crew, ProviderSettings, RunHistoryItem, Tool } from '../types/studio';
import { getTaskPlaceholders } from './VisualCanvas';

function CostBreakdownCard({ tokens, cost }: { tokens?: { prompt: number; completion: number; total: number }; cost?: number }) {
  if (!tokens) return null;
  return (
    <div className="p-3 bg-zinc-900/40 border border-zinc-850 rounded-xl space-y-2 font-sans select-none">
      <div className="flex items-center justify-between border-b border-zinc-800/60 pb-1.5">
        <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Estimated Run Cost</span>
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
        <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Execution Timeline</span>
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
      <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Execution Timeline</span>
      <div className="space-y-2">
        {timeline.map((evt, idx) => {
          const startOffset = ((evt.start - minTime) / totalDuration) * 100;
          const endVal = evt.end || Date.now();
          const widthPercent = Math.max(4, ((endVal - evt.start) / totalDuration) * 100);
          const isRunning = evt.end === 0;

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

interface RunConsoleProps {
  agents: Agent[];
  tasks: Task[];
  crew: Crew;
  settings: ProviderSettings;
  runInputs: Record<string, string>;
  finalResult: string | null;
  setFinalResult: (res: string | null) => void;
  runHistory: RunHistoryItem[];
  setRunHistory: React.Dispatch<React.SetStateAction<RunHistoryItem[]>>;
  customTools?: Tool[];
}

interface LogLine {
  type: 'info' | 'stdout' | 'stderr' | 'exit';
  message: string;
}

export default function RunConsole({ 
  agents, 
  tasks, 
  crew, 
  settings, 
  runInputs, 
  finalResult, 
  setFinalResult,
  runHistory,
  setRunHistory,
  customTools = []
}: RunConsoleProps) {
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<'idle' | 'preparing' | 'syncing' | 'running' | 'completed' | 'cancelled' | 'failed'>('idle');
  
  // History UI States
  const [viewMode, setViewMode] = useState<'console' | 'history'>('console');
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const activeReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const isCancelledRef = useRef(false);

  // Auto scroll terminal to the bottom when new logs are added
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const [timeline, setTimeline] = useState<{ taskId: string; taskName: string; agentName: string; start: number; end: number; duration: number }[]>([]);

  const handleStartRun = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setLogs([]);
    setActiveAgent(null);
    setStatusText('preparing');
    setFinalResult(null);
    setSelectedHistoryId(null);
    setTimeline([]);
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
        else if (p === 'target_language') finalInputs[p] = 'Turkish';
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
        throw new Error('Failed to communicate with dev server execution backend.');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Response stream not readable.');
      }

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

              // Update statuses based on system messages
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

              // Dynamic Agent active highlighter parsing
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
            } catch (err) {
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
      
      const cancelLog: LogLine = { type: 'stderr', message: '[System] Execution terminated by user.' };
      setLogs(prev => [...prev, cancelLog]);
      setStatusText('cancelled');
    } catch (err: any) {
      setLogs(prev => [...prev, { type: 'stderr', message: `[Error cancelling] ${err.message}` }]);
    } finally {
      setIsRunning(false);
      activeReaderRef.current = null;
    }
  };

  const handleDownloadLogs = () => {
    const rawLogs = selectedHistory ? selectedHistory.logs : logs;
    const rawText = rawLogs.map(l => `${l.type.toUpperCase()}: ${l.message}`).join('\n');
    const blob = new Blob([rawText], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `crew_execution_logs_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const clearConsole = () => {
    setLogs([]);
    setActiveAgent(null);
  };

  const clearAllHistory = () => {
    setRunHistory([]);
    localStorage.removeItem('crew_run_history');
    setSelectedHistoryId(null);
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRunHistory(prev => prev.filter(item => item.id !== id));
    if (selectedHistoryId === id) {
      setSelectedHistoryId(null);
    }
  };

  const selectedHistory = runHistory.find(h => h.id === selectedHistoryId);

  return (
    <div className="flex-1 flex overflow-hidden h-full">
      {/* Left Pane: Terminal Emulator or History List */}
      <div className="flex-1 border-r border-zinc-850 flex flex-col bg-zinc-950 overflow-hidden">
        
        {/* Terminal / History Header */}
        <div className="p-4 border-b border-zinc-850 flex items-center justify-between select-none shrink-0 bg-zinc-900/10">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 pr-2 border-r border-zinc-800">
              <TerminalIcon size={16} className="text-emerald-400" />
              <h2 className="text-sm font-bold text-zinc-150 uppercase tracking-wider">Local Runner Console</h2>
            </div>
            
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => { setViewMode('console'); }}
                className={`text-xs px-3 py-1.5 rounded-lg border font-semibold transition-colors cursor-pointer ${
                  viewMode === 'console' && !selectedHistoryId
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 font-bold'
                    : 'text-zinc-400 border-transparent hover:text-zinc-200'
                }`}
              >
                Live Console
              </button>
              <button
                type="button"
                onClick={() => { setViewMode('history'); setSelectedHistoryId(null); }}
                className={`text-xs px-3 py-1.5 rounded-lg border font-semibold transition-colors cursor-pointer ${
                  viewMode === 'history'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 font-bold'
                    : 'text-zinc-400 border-transparent hover:text-zinc-200'
                }`}
              >
                Execution History ({runHistory.length})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {viewMode === 'console' && !selectedHistoryId && (
              <>
                {isRunning ? (
                  <button
                    onClick={handleStopRun}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/20 bg-rose-500/5 text-rose-400 text-xs font-semibold hover:bg-rose-500/10 cursor-pointer transition-colors"
                  >
                    <StopIcon size={14} weight="bold" /> Cancel Run
                  </button>
                ) : (
                  <button
                    onClick={handleStartRun}
                    disabled={agents.length === 0 || tasks.length === 0}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-650 text-zinc-950 text-xs font-bold cursor-pointer transition-all shadow-md shadow-emerald-500/5"
                  >
                    <PlayIcon size={14} weight="bold" /> Run Crew
                  </button>
                )}

                <button
                  onClick={clearConsole}
                  disabled={logs.length === 0}
                  className="p-1.5 text-zinc-500 hover:text-zinc-300 disabled:opacity-30 transition-colors cursor-pointer"
                  title="Clear Console"
                >
                  <TrashIcon size={16} />
                </button>
              </>
            )}

            {viewMode === 'history' && (
              <button
                onClick={clearAllHistory}
                disabled={runHistory.length === 0}
                className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-350 disabled:opacity-30 transition-colors cursor-pointer font-semibold border border-rose-500/10 bg-rose-500/5 px-3 py-1.5 rounded-lg"
              >
                <TrashIcon size={14} />
                Clear All Records
              </button>
            )}

            {(viewMode === 'console' || selectedHistoryId) && (
              <button
                onClick={handleDownloadLogs}
                disabled={selectedHistory ? selectedHistory.logs.length === 0 : logs.length === 0}
                className="p-1.5 text-zinc-500 hover:text-zinc-300 disabled:opacity-30 transition-colors cursor-pointer"
                title="Download Logs"
              >
                <DownloadIcon size={16} />
              </button>
            )}
          </div>
        </div>

        {/* View Mode Router render */}
        {viewMode === 'history' ? (
          /* HISTORY LIST VIEW CONTAINER */
          <div className="flex-1 p-6 overflow-y-auto space-y-4 select-none">
            {runHistory.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-600 text-center font-sans py-12">
                <ClockAfternoonIcon size={32} className="mb-2 text-zinc-700" />
                <p className="text-xs">No execution history found</p>
                <p className="text-[10px] mt-1">Runs completed in the Console or Visual Canvas will log here.</p>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-2">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-2">Saved Logs Archives</span>
                {runHistory.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedHistoryId(item.id);
                      setViewMode('console');
                    }}
                    className="p-4 bg-zinc-900/40 border border-zinc-850/80 hover:border-zinc-850 hover:bg-zinc-900/70 rounded-xl flex items-center justify-between transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-2.5 h-2.5 rounded-full ${
                        item.status === 'completed' ? 'bg-emerald-500' :
                        item.status === 'cancelled' ? 'bg-amber-500' : 'bg-rose-500'
                      }`} />
                      
                      <div>
                        <h4 className="text-xs font-bold text-zinc-200">{item.crewName}</h4>
                        <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{item.timestamp}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-[10px] font-mono text-zinc-400 bg-zinc-850 px-2 py-0.5 rounded">
                        {Object.keys(item.inputs).length} Inputs
                      </span>
                      <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                        item.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                        item.status === 'cancelled' ? 'bg-amber-500/10 text-amber-400' : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {item.status}
                      </span>
                      <button
                        onClick={(e) => deleteHistoryItem(item.id, e)}
                        className="text-zinc-650 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all p-1"
                        title="Delete record"
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* LIVE TERMINAL CONSOLE VIEW CONTAINER */
          <>
            {/* Status indicator / Past Run banner */}
            {selectedHistory ? (
              <div className="px-6 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between text-xs select-none">
                <div className="flex items-center gap-2 font-mono text-amber-400 font-bold">
                  Viewing Archives: {selectedHistory.crewName} ({selectedHistory.timestamp})
                </div>
                <button
                  onClick={() => setSelectedHistoryId(null)}
                  className="text-[9px] bg-zinc-900 border border-zinc-800 hover:border-zinc-750 text-zinc-350 px-2 py-1 rounded transition-colors cursor-pointer"
                >
                  Close Archive
                </button>
              </div>
            ) : (
              <div className="px-6 py-2.5 bg-zinc-900/40 border-b border-zinc-850/60 flex items-center justify-between text-xs select-none">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500 font-medium">Execution Status:</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                    statusText === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                    statusText === 'failed' || statusText === 'cancelled' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                    statusText === 'idle' ? 'bg-zinc-800 text-zinc-500' :
                    'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  }`}>
                    {statusText}
                  </span>
                </div>

                {isRunning && (
                  <div className="flex items-center gap-2 text-zinc-500 text-[11px]">
                    {statusText === 'preparing' && <><HourglassIcon size={12} className="animate-spin text-cyan-400" /> Compiling sandbox files...</>}
                    {statusText === 'syncing' && <><CpuIcon size={12} className="text-emerald-400" /> Installing modules via pip...</>}
                    {statusText === 'running' && <>Executing python main.py...</>}
                  </div>
                )}
              </div>
            )}

            {/* Live Terminal screen */}
            <div className="flex-1 p-6 overflow-y-auto font-mono text-xs text-zinc-350 bg-[#070708] select-text" style={{ userSelect: 'text', WebkitUserSelect: 'text' }}>
              {(() => {
                const activeLogs = selectedHistory ? selectedHistory.logs : logs;
                if (activeLogs.length === 0) {
                  return (
                    <div className="h-full flex flex-col items-center justify-center text-zinc-650 text-center font-sans select-none py-8">
                      <TerminalIcon size={32} className="mb-2 text-zinc-750" />
                      <p className="text-xs text-zinc-550">Console is clear.</p>
                      <p className="text-[10px] text-zinc-600 mt-1">Press <strong className="font-semibold text-zinc-400">Run Crew</strong> above to run the Python project locally on your machine.</p>
                    </div>
                  );
                }

                return (
                  <div className="space-y-1.5 select-text" style={{ userSelect: 'text', WebkitUserSelect: 'text' }}>
                    {activeLogs.map((log, index) => {
                      let textClass = 'text-zinc-300';
                      if (log.type === 'info') textClass = 'text-sky-400/95 font-semibold';
                      if (log.type === 'stderr') textClass = 'text-rose-400';
                      if (log.type === 'exit') textClass = 'text-amber-400 font-bold border-t border-zinc-800/40 pt-1.5 mt-1.5';

                      return (
                        <div key={index} className={`whitespace-pre-wrap leading-relaxed select-text ${textClass}`} style={{ userSelect: 'text', WebkitUserSelect: 'text' }}>
                          {log.message}
                        </div>
                      );
                    })}
                    {!selectedHistory && <div ref={terminalEndRef} />}
                  </div>
                );
              })()}
            </div>
          </>
        )}
      </div>

      {/* Right Pane: Agent Execution Highlights or Selected History Parameters */}
      <div className="w-80 flex flex-col bg-zinc-900/10 select-none overflow-y-auto p-4 space-y-4">
        {selectedHistory ? (
          /* ARCHIVE DETAILS PREVIEW */
          <>
            <h3 className="text-xs font-mono font-bold text-zinc-500 uppercase tracking-wider">Archive Details</h3>
            
            <div className="space-y-3 font-sans">
              {/* Cost & Token breakdown */}
              {selectedHistory.tokens && (
                <CostBreakdownCard tokens={selectedHistory.tokens} cost={selectedHistory.cost} />
              )}
              
              {/* Gantt Timeline */}
              {selectedHistory.timeline && (
                <GanttTimelineWidget timeline={selectedHistory.timeline} />
              )}

              <div className="p-3 bg-zinc-900/30 border border-zinc-850 rounded-xl space-y-2">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Parameters Used</span>
                <div className="space-y-1.5 font-mono text-[10px] text-zinc-400">
                  {Object.entries(selectedHistory.inputs).map(([k, v]) => (
                    <div key={k} className="flex justify-between items-start gap-2 border-b border-zinc-900 pb-1">
                      <span className="text-zinc-500 capitalize truncate max-w-[100px]">{k.replace('_', ' ')}:</span>
                      <span className="text-zinc-300 truncate max-w-[150px]" title={v}>{v}</span>
                    </div>
                  ))}
                  {Object.keys(selectedHistory.inputs).length === 0 && (
                    <span className="text-zinc-600 block">No parameters parsed</span>
                  )}
                </div>
              </div>

              {selectedHistory.finalResult ? (
                <div className="p-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 space-y-3 select-text">
                  <div className="flex items-center gap-2 select-none">
                    <CheckIcon size={16} className="text-emerald-450" />
                    <span className="text-xs font-bold text-zinc-200">Execution Outcome</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed max-h-48 overflow-y-auto select-text font-mono whitespace-pre-wrap" style={{ userSelect: 'text', WebkitUserSelect: 'text' }}>
                    {selectedHistory.finalResult}
                  </p>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(selectedHistory.finalResult || '');
                    }}
                    className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[10px] font-bold transition-all cursor-pointer select-none"
                  >
                    Copy Outcome
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-zinc-850 bg-zinc-900/35 flex flex-col items-center justify-center text-center text-zinc-500">
                  <FileTextIcon size={20} className="mb-1 text-zinc-650" />
                  <span className="text-[10px]">No outcome was generated</span>
                </div>
              )}
            </div>
          </>
        ) : (
          /* LIVE ACTIVE AGENT MONITOR */
          <>
            <h3 className="text-xs font-mono font-bold text-zinc-500 uppercase tracking-wider">Active Run Monitor</h3>

            {/* Cost & Timeline for live execution */}
            {(isRunning || logs.length > 0) && (
              <div className="space-y-3 my-2">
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

            {finalResult && (
              <div className="p-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 space-y-3 select-text">
                <div className="flex items-center gap-2 select-none">
                  <CheckIcon size={16} className="text-emerald-450" />
                  <span className="text-xs font-bold text-zinc-200">Execution Outcome</span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed line-clamp-6 select-text" style={{ userSelect: 'text', WebkitUserSelect: 'text' }}>
                  {finalResult}
                </p>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(finalResult);
                  }}
                  className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[10px] font-bold transition-all cursor-pointer select-none"
                >
                  Copy Final Outcome
                </button>
              </div>
            )}

            {/* Active agent highlights */}
            <div className="space-y-3">
              {agents.map((agent) => {
                const isThinking = activeAgent === agent.name && isRunning;
                return (
                  <div
                    key={agent.id}
                    className={`p-4 rounded-xl border transition-all duration-300 ${
                      isThinking
                        ? 'bg-emerald-500/5 border-emerald-500/45 glow-emerald scale-[1.01]'
                        : 'bg-zinc-900/20 border-zinc-850 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-md ${isThinking ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-850 text-zinc-500'}`}>
                        <RobotIcon size={16} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-200">{agent.name}</h4>
                        <p className="text-[9px] text-zinc-550 uppercase font-mono">{agent.llmProvider}</p>
                      </div>
                      {isThinking && (
                        <span className="ml-auto text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/10">
                          THINKING...
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 mt-2 line-clamp-2 italic leading-relaxed">
                      "{agent.role}"
                    </p>
                  </div>
                );
              })}

              {agents.length === 0 && (
                <div className="text-center text-xs text-zinc-600 py-12">
                  No agents loaded to monitor.
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
