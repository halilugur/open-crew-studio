import { useState, useEffect, useRef, useCallback } from 'react';
import {
  PaperPlaneRightIcon,
  CopyIcon,
  CheckIcon,
  TrashIcon,
  ChatCircleDotsIcon,
  StopIcon,
  RobotIcon
} from '@phosphor-icons/react';
import type { ProviderSettings, Agent, Tool } from '../types/studio';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  agentId?: string;
}

interface ChatSession {
  id: string;
  title: string;
  target: string;
  model: string;
  messages: Message[];
  timestamp: number;
  selectedLoungeAgentIds?: string[];
}

interface ChatViewProps {
  settings: ProviderSettings;
  agents: Agent[];
  customTools?: Tool[];
}

interface Block {
  type: 'paragraph' | 'heading' | 'list' | 'table' | 'code';
  content: string;
  level?: number;
  listType?: 'unordered' | 'ordered';
  items?: string[];
  headers?: string[];
  rows?: string[][];
  lang?: string;
}

const parseTextBlock = (text: string): Block[] => {
  const lines = text.split('\n');
  const result: Block[] = [];
  let i = 0;

  const isValidHeading = (l: string): boolean => /^(#{1,6})\s+(.*)$/.test(l.trim());
  const isValidListItem = (l: string): boolean => /^(\s*)([-*]|\d+\.)\s+(.*)$/.test(l);
  const isValidTableRow = (l: string): boolean => l.trim().startsWith('|');

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Empty line
    if (trimmed === '') {
      i++;
      continue;
    }

    // 2. Heading
    if (isValidHeading(line)) {
      const match = trimmed.match(/^(#{1,6})\s+(.*)$/);
      if (match) {
        result.push({
          type: 'heading',
          level: match[1].length,
          content: match[2]
        });
      }
      i++;
      continue;
    }

    // 3. Table
    if (isValidTableRow(line)) {
      const tableLines: string[] = [];
      while (i < lines.length && isValidTableRow(lines[i])) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length > 0) {
        const parsedRows = tableLines.map(row => 
          row.split('|')
             .map(cell => cell.trim())
             .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)
        );

        if (parsedRows.length > 0) {
          const hasSeparator = tableLines.length > 1 && tableLines[1].includes('-') && !tableLines[1].match(/[a-zA-Z0-9]/);
          let headers = parsedRows[0];
          let rows = parsedRows.slice(1);
          if (hasSeparator) {
            rows = parsedRows.slice(2);
          } else {
            headers = parsedRows[0];
            rows = parsedRows.slice(1);
          }
          
          result.push({
            type: 'table',
            content: '',
            headers,
            rows
          });
        }
      }
      continue;
    }

    // 4. List
    if (isValidListItem(line)) {
      const listItems: string[] = [];
      const bulletMatch = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
      const listType = bulletMatch && (bulletMatch[2] === '-' || bulletMatch[2] === '*') ? 'unordered' : 'ordered';
      
      while (i < lines.length && isValidListItem(lines[i])) {
        const itemMatch = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
        if (itemMatch) {
          listItems.push(itemMatch[3]);
        }
        i++;
      }

      if (listItems.length > 0) {
        result.push({
          type: 'list',
          content: '',
          listType,
          items: listItems
        });
      }
      continue;
    }

    // 5. Paragraph (consume normal lines)
    const paraLines: string[] = [];
    while (
      i < lines.length && 
      lines[i].trim() !== '' && 
      !isValidHeading(lines[i]) && 
      !isValidTableRow(lines[i]) && 
      !isValidListItem(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }

    if (paraLines.length > 0) {
      result.push({
        type: 'paragraph',
        content: paraLines.join('\n')
      });
    } else {
      i++;
    }
  }

  return result;
};

const parseBlocks = (text: string): Block[] => {
  const codeBlockRegex = /```(\w*)\n?([\s\S]*?)```/g;
  const blocks: Block[] = [];
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      blocks.push(...parseTextBlock(text.slice(lastIndex, match.index)));
    }
    blocks.push({
      type: 'code',
      content: match[2],
      lang: match[1] || ''
    });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    blocks.push(...parseTextBlock(text.slice(lastIndex)));
  }
  return blocks;
};

const renderInline = (text: string): React.ReactNode => {
  if (!text) return null;
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-semibold text-zinc-100">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="bg-zinc-800 text-emerald-300 px-1.5 py-0.5 rounded text-[13px] font-mono">{part.slice(1, -1)}</code>;
    }
    return part;
  });
};

export default function ChatView({ settings, agents, customTools: _customTools = [] }: ChatViewProps) {
  // Load session history from localStorage
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem('crew_chat_sessions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (_) {}
    }
    return [];
  });

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const [selectedModel, setSelectedModel] = useState<string>(() => {
    return localStorage.getItem('crew_chat_model') || settings.ollama?.models?.[0] || 'translategemma:latest';
  });

  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chatTarget, setChatTarget] = useState<string>('llm');
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedLoungeAgentIds, setSelectedLoungeAgentIds] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Initialize a fresh empty session on mount
  useEffect(() => {
    const initialSessionId = `session-${Date.now()}`;
    const initialSession: ChatSession = {
      id: initialSessionId,
      title: 'New Conversation',
      target: 'llm',
      model: selectedModel,
      messages: [],
      timestamp: Date.now(),
      selectedLoungeAgentIds: []
    };

    setSessions(prev => {
      // Clean up any other empty sessions from history to keep it tidy
      const cleanPrev = prev.filter(s => s.messages.length > 0);
      const updated = [initialSession, ...cleanPrev];
      localStorage.setItem('crew_chat_sessions', JSON.stringify(updated));
      return updated;
    });
    
    setActiveSessionId(initialSessionId);
    setChatTarget('llm');
    setMessages([]);
    setSelectedLoungeAgentIds([]);
  }, []);

  const updateSessionMessages = (sessId: string | null, newMsgs: Message[]) => {
    if (!sessId) return;
    setSessions(prev => {
      const updated = prev.map(s => {
        if (s.id === sessId) {
          let title = s.title;
          const userMsgs = newMsgs.filter(m => m.role === 'user');
          if ((s.title === 'New Conversation' || !s.title) && userMsgs.length > 0) {
            const firstText = userMsgs[0].content;
            title = firstText.length > 28 ? `${firstText.slice(0, 26)}...` : firstText;
          }
          return {
            ...s,
            title,
            messages: newMsgs,
            timestamp: Date.now()
          };
        }
        return s;
      });
      localStorage.setItem('crew_chat_sessions', JSON.stringify(updated));
      return updated;
    });
  };

  const handleModelChange = (modelName: string) => {
    setSelectedModel(modelName);
    if (activeSessionId) {
      setSessions(prev => {
        const updated = prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              model: modelName
            };
          }
          return s;
        });
        localStorage.setItem('crew_chat_sessions', JSON.stringify(updated));
        return updated;
      });
    }
  };

  // Persist model selection separately
  useEffect(() => {
    localStorage.setItem('crew_chat_model', selectedModel);
  }, [selectedModel]);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Auto-resize textarea
  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 180) + 'px';
    }
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [inputValue]);

  const ollamaModels = settings.ollama?.models || [];

  const handleSend = async () => {
    const text = inputValue.trim();
    if (!text || isStreaming) return;

    const userMessage: Message = {
      id: `msg-${Date.now()}-user`,
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    if (chatTarget === 'lounge') {
      if (selectedLoungeAgentIds.length === 0) {
        const warningMessage: Message = {
          id: `msg-${Date.now()}-warning`,
          role: 'assistant',
          content: '⚠️ No agents selected. Please select one or more agents from the Lounge panel to start a collaborative debate.',
          timestamp: Date.now()
        };
        const updatedMessages = [...messages, userMessage, warningMessage];
        setMessages(updatedMessages);
        setInputValue('');
        updateSessionMessages(activeSessionId, updatedMessages);
        return;
      }

      setIsStreaming(true);
      const updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);
      setInputValue('');
      updateSessionMessages(activeSessionId, updatedMessages);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        let currentMessages = [...updatedMessages];

        for (let idx = 0; idx < selectedLoungeAgentIds.length; idx++) {
          if (controller.signal.aborted) break;

          const agentId = selectedLoungeAgentIds[idx];
          const agent = agents.find(a => a.id === agentId);
          if (!agent) continue;

          // Insert a new assistant message bubble for this agent
          const agentMsgId = `msg-${Date.now()}-${agent.id}-assistant`;
          const agentMessage: Message = {
            id: agentMsgId,
            role: 'assistant',
            content: '',
            timestamp: Date.now(),
            agentId: agent.id
          };

          currentMessages = [...currentMessages, agentMessage];
          setMessages(currentMessages);

          // Build a system prompt roleplaying as this agent in the group chat context
          const systemPrompt = `You are roleplaying as the following agent:\n` +
            `Name: ${agent.name}\n` +
            `Role: ${agent.role}\n` +
            `Goal: ${agent.goal}\n` +
            `Backstory: ${agent.backstory || ''}\n\n` +
            `You are participating in a group chat discussion with other agents and a user.\n` +
            `Address the user's prompt, review/discuss what prior agents said (if anything), and respond in character as ${agent.name}.\n` +
            `Adhere strictly to your persona. Keep your reply concise (1-2 paragraphs max) and natural.`;

          const chatHistory = [{ role: 'system', content: systemPrompt }];

          // Convert all prior messages to chatHistory
          currentMessages.slice(0, currentMessages.length - 1).forEach(m => {
            if (m.role === 'user') {
              chatHistory.push({ role: 'user', content: m.content });
            } else {
              const otherAgent = agents.find(a => a.id === m.agentId);
              const nameLabel = otherAgent ? otherAgent.name : 'Model';
              chatHistory.push({ role: 'user', content: `[Response from ${nameLabel}]: ${m.content}` });
            }
          });

          // Fetch the stream for this agent
          const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: selectedModel,
              messages: chatHistory,
              baseUrl: settings.ollama?.baseUrl || 'http://localhost:11434',
              agentTools: agent.tools
            }),
            signal: controller.signal
          });

          if (!response.ok || !response.body) {
            const errorContent = `⚠️ Failed to get response from ${agent.name}. Check your connection.`;
            currentMessages = currentMessages.map(m =>
              m.id === agentMsgId ? { ...m, content: errorContent } : m
            );
            setMessages(currentMessages);
            updateSessionMessages(activeSessionId, currentMessages);
            continue;
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let agentContent = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const parsed = JSON.parse(line.slice(6));
                  if (parsed.token) {
                    agentContent += parsed.token;
                    setMessages(prev => prev.map(m =>
                      m.id === agentMsgId
                        ? { ...m, content: m.content + parsed.token }
                        : m
                    ));
                  }
                  if (parsed.done) break;
                } catch (_) {}
              }
            }
          }

          // Update this agent's response in current messages
          currentMessages = currentMessages.map(m =>
            m.id === agentMsgId ? { ...m, content: agentContent } : m
          );
          setMessages(currentMessages);
          updateSessionMessages(activeSessionId, currentMessages);
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.error(err);
        }
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
      return;
    }

    const assistantMessage: Message = {
      id: `msg-${Date.now()}-assistant`,
      role: 'assistant',
      content: '',
      timestamp: Date.now()
    };

    const updatedMessages = [...messages, userMessage, assistantMessage];
    setMessages(updatedMessages);
    setInputValue('');
    setIsStreaming(true);
    updateSessionMessages(activeSessionId, updatedMessages);

    const activeAgent = chatTarget !== 'llm' ? agents.find(a => a.id === chatTarget) : null;
    const chatHistory = [];
    if (activeAgent) {
      chatHistory.push({
        role: 'system',
        content: `You are roleplaying as the following agent:\nName: ${activeAgent.name}\nRole: ${activeAgent.role}\nGoal: ${activeAgent.goal}\nBackstory: ${activeAgent.backstory || ''}\n\nRespond in character, strictly adhering to your role, goal, and backstory. Keep your responses concise, focused, and aligned with your persona.`
      });
    }
    chatHistory.push(...updatedMessages
      .filter(m => m.role === 'user' || (m.role === 'assistant' && m.content))
      .map(m => ({ role: m.role, content: m.content }))
    );

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let assistantContent = '';
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          messages: chatHistory,
          baseUrl: settings.ollama?.baseUrl || 'http://localhost:11434',
          agentTools: activeAgent ? activeAgent.tools : []
        }),
        signal: controller.signal
      });

      if (!response.ok || !response.body) {
        const errorContent = '⚠️ Failed to connect to Ollama. Check if the service is running.';
        setMessages(prev => prev.map(m =>
          m.id === assistantMessage.id
            ? { ...m, content: errorContent }
            : m
        ));
        setIsStreaming(false);
        const errorMessages = [...messages, userMessage, { ...assistantMessage, content: errorContent }];
        updateSessionMessages(activeSessionId, errorMessages);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const parsed = JSON.parse(line.slice(6));
              if (parsed.token) {
                assistantContent += parsed.token;
                setMessages(prev => prev.map(m =>
                  m.id === assistantMessage.id
                    ? { ...m, content: m.content + parsed.token }
                    : m
                ));
              }
              if (parsed.done) break;
            } catch (_) {}
          }
        }
      }
      const finalMessages = [...messages, userMessage, { ...assistantMessage, content: assistantContent }];
      updateSessionMessages(activeSessionId, finalMessages);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        const errorContent = assistantContent || '⚠️ Connection error. Please try again.';
        setMessages(prev => prev.map(m =>
          m.id === assistantMessage.id
            ? { ...m, content: errorContent }
            : m
        ));
        const finalMessages = [...messages, userMessage, { ...assistantMessage, content: errorContent }];
        updateSessionMessages(activeSessionId, finalMessages);
      } else {
        const finalMessages = [...messages, userMessage, { ...assistantMessage, content: assistantContent }];
        updateSessionMessages(activeSessionId, finalMessages);
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsStreaming(false);
    }
  };

  const handleNewChat = () => {
    if (isStreaming) handleStop();
    const newSessionId = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id: newSessionId,
      title: 'New Conversation',
      target: 'llm',
      model: selectedModel,
      messages: [],
      timestamp: Date.now()
    };
    setSessions(prev => {
      const cleanPrev = prev.filter(s => s.messages.length > 0);
      return [newSession, ...cleanPrev];
    });
    setActiveSessionId(newSessionId);
    setMessages([]);
    setChatTarget('llm');
  };



  const handleSelectSession = (sessionId: string) => {
    if (isStreaming) handleStop();
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setActiveSessionId(sessionId);
      setChatTarget(session.target);
      setSelectedModel(session.model);
      setMessages(session.messages);
      setSelectedLoungeAgentIds(session.selectedLoungeAgentIds || []);
    }
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessions(prev => {
      const updated = prev.filter(s => s.id !== sessionId);
      localStorage.setItem('crew_chat_sessions', JSON.stringify(updated));
      return updated;
    });

    if (activeSessionId === sessionId) {
      const newSessionId = `session-${Date.now()}`;
      const newSession: ChatSession = {
        id: newSessionId,
        title: 'New Conversation',
        target: 'llm',
        model: selectedModel,
        messages: [],
        timestamp: Date.now(),
        selectedLoungeAgentIds: []
      };
      setSessions(prev => [newSession, ...prev.filter(s => s.id !== sessionId)]);
      setActiveSessionId(newSessionId);
      setMessages([]);
      setChatTarget('llm');
      setSelectedLoungeAgentIds([]);
    }
  };

  const handleTargetChange = (targetId: string) => {
    setChatTarget(targetId);
    setMessages([]);
    if (activeSessionId) {
      setSessions(prev => {
        const updated = prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              target: targetId,
              messages: [],
              selectedLoungeAgentIds: targetId === 'lounge' ? selectedLoungeAgentIds : []
            };
          }
          return s;
        });
        localStorage.setItem('crew_chat_sessions', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const handleToggleLoungeAgent = (agentId: string) => {
    const isSelected = selectedLoungeAgentIds.includes(agentId);
    const updatedIds = isSelected
      ? selectedLoungeAgentIds.filter(id => id !== agentId)
      : [...selectedLoungeAgentIds, agentId];
    
    setSelectedLoungeAgentIds(updatedIds);

    if (activeSessionId) {
      setSessions(prev => {
        const updated = prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              selectedLoungeAgentIds: updatedIds
            };
          }
          return s;
        });
        localStorage.setItem('crew_chat_sessions', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const handleCopy = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const renderMarkdown = (text: string) => {
    const blocks = parseBlocks(text);
    return blocks.map((block, index) => {
      switch (block.type) {
        case 'code':
          return (
            <div key={index} className="my-3 rounded-lg overflow-hidden border border-zinc-800 animate-fade-in">
              {block.lang && (
                <div className="bg-zinc-850 px-3 py-1.5 text-[10px] font-mono text-zinc-400 uppercase tracking-wider border-b border-zinc-800 flex justify-between items-center">
                  <span>{block.lang}</span>
                </div>
              )}
              <pre className="bg-zinc-900/95 px-4 py-3 overflow-x-auto text-[13px] leading-relaxed">
                <code className="text-emerald-300 font-mono">{block.content}</code>
              </pre>
            </div>
          );
          
        case 'heading': {
          const Level = `h${Math.min(block.level || 1, 6)}` as React.ElementType;
          const sizeClass = 
            block.level === 1 ? 'text-lg font-bold text-zinc-100 mt-4 mb-2' :
            block.level === 2 ? 'text-base font-semibold text-zinc-200 mt-3 mb-1.5' :
            'text-sm font-medium text-zinc-350 mt-2.5 mb-1';
          return (
            <Level key={index} className={sizeClass}>
              {renderInline(block.content)}
            </Level>
          );
        }
        
        case 'list': {
          const ListTag = block.listType === 'ordered' ? 'ol' : 'ul';
          const listClass = block.listType === 'ordered' ? 'list-decimal pl-5 space-y-1 my-2 text-zinc-300' : 'list-disc pl-5 space-y-1 my-2 text-zinc-300';
          return (
            <ListTag key={index} className={listClass}>
              {(block.items || []).map((item, itemIdx) => (
                <li key={itemIdx} className="text-xs leading-relaxed">
                  {renderInline(item)}
                </li>
              ))}
            </ListTag>
          );
        }
        
        case 'table': {
          return (
            <div key={index} className="overflow-x-auto my-3 border border-zinc-850 rounded-lg">
              <table className="min-w-full divide-y divide-zinc-800 text-xs">
                {block.headers && block.headers.length > 0 && (
                  <thead className="bg-zinc-900/80">
                    <tr>
                      {block.headers.map((header, headIdx) => (
                        <th key={headIdx} className="px-4 py-2.5 text-left font-semibold text-zinc-300 border-r border-zinc-855 last:border-r-0">
                          {renderInline(header)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody className="divide-y divide-zinc-850/50 bg-zinc-950/20">
                  {(block.rows || []).map((row, rowIdx) => (
                    <tr key={rowIdx} className={rowIdx % 2 === 0 ? 'bg-zinc-900/10' : 'bg-zinc-900/30'}>
                      {row.map((cell, cellIdx) => (
                        <td key={cellIdx} className="px-4 py-2 text-zinc-300 border-r border-zinc-850 last:border-r-0">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        
        case 'paragraph':
        default:
          return (
            <p key={index} className="text-xs text-zinc-350 leading-relaxed my-2 whitespace-pre-wrap">
              {renderInline(block.content)}
            </p>
          );
      }
    });
  };

  return (
    <div className="flex-1 flex overflow-hidden h-full bg-zinc-950">
      {/* Sidebar - Sessions History */}
      <div className="w-64 shrink-0 border-r border-zinc-900 bg-zinc-950 flex flex-col overflow-hidden select-none">
        <div className="p-4 border-b border-zinc-900/60 flex flex-col gap-3">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold transition-all shadow-lg shadow-emerald-500/10 cursor-pointer"
          >
            <ChatCircleDotsIcon size={16} weight="bold" />
            New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          <h3 className="px-3 text-[10px] font-bold text-zinc-550 uppercase tracking-wider mb-2">History</h3>
          {sessions.filter(s => s.messages.length > 0).length === 0 ? (
            <p className="text-[11px] text-zinc-650 px-3 italic py-4">No recent conversations.</p>
          ) : (
            sessions
              .filter(s => s.messages.length > 0)
              .sort((a, b) => b.timestamp - a.timestamp)
              .map((session) => {
                const isActive = activeSessionId === session.id;
                return (
                  <div
                    key={session.id}
                    className={`group relative flex items-center rounded-xl transition-all ${
                      isActive 
                        ? 'bg-zinc-900 text-zinc-200 border border-zinc-800' 
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/30 border border-transparent'
                    }`}
                  >
                    <button
                      onClick={() => handleSelectSession(session.id)}
                      className="flex-1 text-left px-3.5 py-2.5 text-xs truncate font-medium cursor-pointer pr-10"
                    >
                      {session.title}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSession(session.id);
                      }}
                      className="absolute right-2.5 opacity-0 group-hover:opacity-100 hover:text-rose-400 text-zinc-500 p-1 rounded transition-all cursor-pointer"
                      title="Delete conversation"
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>
                );
              })
          )}
        </div>
      </div>

      {/* Main Conversation Pane */}
      <div className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
        <header className="h-14 shrink-0 border-b border-zinc-900 px-6 flex items-center justify-between bg-zinc-950/80 backdrop-blur-sm z-10">
          <div className="flex items-center gap-3">
            <ChatCircleDotsIcon size={20} className="text-emerald-400" weight="fill" />
            <h2 className="text-sm font-semibold text-zinc-200">Chat</h2>
            <span className="text-[10px] text-zinc-500 font-mono bg-zinc-900 border border-zinc-850 px-2 py-0.5 rounded-full">
              {chatTarget === 'llm' ? 'Ollama Model' : chatTarget === 'lounge' ? 'Agent Lounge' : 'Designed Agent'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={chatTarget}
              onChange={(e) => handleTargetChange(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/40 cursor-pointer max-w-[180px]"
            >
              <option value="llm">Direct Model</option>
              <option value="lounge">Collaborative Lounge</option>
              {agents.length > 0 && (
                <optgroup label="Designed Agents">
                  {agents.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </optgroup>
              )}
            </select>

            <select
              value={selectedModel}
              onChange={(e) => handleModelChange(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500/40 cursor-pointer max-w-[220px]"
            >
              {ollamaModels.length > 0 ? (
                ollamaModels.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))
              ) : (
                <option value={selectedModel}>{selectedModel}</option>
              )}
            </select>
          </div>
        </header>

        {chatTarget === 'lounge' && (
          <div className="px-6 py-2.5 bg-zinc-900/20 border-b border-zinc-900 flex flex-wrap items-center gap-2 select-none shrink-0">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Lounge Members:</span>
            {agents.map(agent => {
              const isSelected = selectedLoungeAgentIds.includes(agent.id);
              return (
                <button
                  key={agent.id}
                  onClick={() => handleToggleLoungeAgent(agent.id)}
                  className={`text-[10px] px-2.5 py-1 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-violet-500/15 text-violet-400 border-violet-500/35 font-bold'
                      : 'bg-zinc-900/60 text-zinc-400 border-zinc-800 hover:text-zinc-350 hover:border-zinc-750'
                  }`}
                >
                  <RobotIcon size={10} />
                  {agent.name}
                </button>
              );
            })}
            {agents.length === 0 && (
              <span className="text-[10px] text-zinc-650 italic">Create agents in the Agent Studio first.</span>
            )}
          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto flex flex-col">
          {messages.length === 0 ? (
            (() => {
              if (chatTarget === 'lounge') {
                return (
                  <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
                    <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-6 glow-violet">
                      <RobotIcon size={32} className="text-violet-400" weight="duotone" />
                    </div>
                    <h3 className="text-xl font-semibold text-zinc-200 mb-1">Multi-Agent Chat Lounge</h3>
                    <p className="text-xs text-violet-400 font-mono mb-4 uppercase tracking-wider">Turn-based collaborative dialogue</p>
                    
                    <div className="max-w-md w-full bg-zinc-900/30 border border-zinc-850 rounded-xl p-4 mb-6 text-center text-xs text-zinc-400 space-y-2">
                      <p>Select multiple agents from the Lounge Members bar above, type a topic, and they will take turns discussing, reviewing, or collaborating in character.</p>
                      <div className="text-[10px] text-zinc-550">Currently configured agents: {agents.length}</div>
                    </div>
                    
                    <p className="text-xs text-zinc-550 mb-4">
                      Choose a sample debate topic:
                    </p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full animate-fade-in">
                      {[
                        `Debate the future of artificial superintelligence.`,
                        `Review a proposal to rewrite a web framework in Rust.`,
                        `Formulate a roadmap to improve application accessibility.`,
                        `Analyze the stock market trends for tech industry.`
                      ].map((suggestion, i) => (
                        <button
                          key={i}
                          onClick={() => { setInputValue(suggestion); textareaRef.current?.focus(); }}
                          className="text-left px-4 py-3 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900/40 hover:bg-zinc-900/80 text-xs text-zinc-450 hover:text-zinc-200 transition-all cursor-pointer leading-relaxed"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
              const activeAgent = chatTarget !== 'llm' ? agents.find(a => a.id === chatTarget) : null;
              if (activeAgent) {
                return (
                  <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6 glow-emerald">
                      <RobotIcon size={32} className="text-emerald-400" weight="duotone" />
                    </div>
                    <h3 className="text-xl font-semibold text-zinc-200 mb-1">{activeAgent.name}</h3>
                    <p className="text-xs text-emerald-400 font-mono mb-4 uppercase tracking-wider">{activeAgent.role}</p>
                    
                    <div className="max-w-md w-full bg-zinc-900/30 border border-zinc-850 rounded-xl p-4 mb-6 space-y-3">
                      <div>
                        <span className="text-[10px] text-zinc-550 font-bold uppercase tracking-wider block mb-1">Goal</span>
                        <p className="text-xs text-zinc-300 leading-relaxed">{activeAgent.goal}</p>
                      </div>
                      {activeAgent.backstory && (
                        <div>
                          <span className="text-[10px] text-zinc-550 font-bold uppercase tracking-wider block mb-1">Backstory</span>
                          <p className="text-xs text-zinc-400 leading-relaxed italic">"{activeAgent.backstory}"</p>
                        </div>
                      )}
                      <div className="flex gap-4 pt-1 text-[10px] text-zinc-500 font-mono border-t border-zinc-850/60 mt-1">
                        <div>Provider: <span className="text-zinc-400 capitalize">{activeAgent.llmProvider}</span></div>
                        <div>Model: <span className="text-zinc-400">{activeAgent.llmModel || 'Default'}</span></div>
                      </div>
                    </div>
                    
                    <p className="text-xs text-zinc-550 mb-4">
                      Ask a question to begin chatting with this agent:
                    </p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full animate-fade-in">
                      {[
                        `Introduce yourself and tell me about your role.`,
                        `How can you help me achieve your goal?`,
                        `What are your background experiences?`,
                        `Give me a professional recommendation on how you tackle tasks.`
                      ].map((suggestion, i) => (
                        <button
                          key={i}
                          onClick={() => { setInputValue(suggestion); textareaRef.current?.focus(); }}
                          className="text-left px-4 py-3 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900/40 hover:bg-zinc-900/80 text-xs text-zinc-450 hover:text-zinc-200 transition-all cursor-pointer leading-relaxed"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6">
                    <ChatCircleDotsIcon size={32} className="text-emerald-400" weight="duotone" />
                  </div>
                  <h3 className="text-xl font-semibold text-zinc-200 mb-2">Start a conversation</h3>
                  <p className="text-sm text-zinc-550 max-w-md text-center mb-8">
                    Chat with your local Ollama models. Currently using <span className="text-emerald-400 font-medium">{selectedModel}</span>.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full animate-fade-in">
                    {[
                      'Explain how multi-agent systems work',
                      'Write a Python function for binary search',
                      'What are the benefits of CrewAI?',
                      'Help me draft a professional email'
                    ].map((suggestion, i) => (
                      <button
                        key={i}
                        onClick={() => { setInputValue(suggestion); textareaRef.current?.focus(); }}
                        className="text-left px-4 py-3 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900/40 hover:bg-zinc-900/80 text-xs text-zinc-450 hover:text-zinc-200 transition-all cursor-pointer leading-relaxed"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="max-w-3xl mx-auto px-6 py-6 space-y-6 w-full">
              {(() => {
                return messages.map((msg) => {
                  const msgAgent = msg.agentId
                    ? agents.find(a => a.id === msg.agentId)
                    : (chatTarget !== 'llm' ? agents.find(a => a.id === chatTarget) : null);
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col w-full ${isUser ? 'items-end' : 'items-start'} animate-fade-in`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed border ${
                          isUser
                            ? 'bg-emerald-500/10 border-emerald-500/15 text-zinc-250'
                            : msgAgent
                              ? 'bg-zinc-900/80 border-violet-500/20 text-zinc-300 shadow-md shadow-violet-950/5'
                              : 'bg-zinc-900/60 border-zinc-800/50 text-zinc-300'
                        }`}
                      >
                        <div className={`text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${
                          isUser ? 'text-emerald-400/60' : 'text-zinc-500'
                        }`}>
                          {isUser ? 'You' : (msgAgent ? msgAgent.name : selectedModel.split(':')[0])}
                        </div>

                      {msg.content ? (
                        <div className="select-text">{renderMarkdown(msg.content)}</div>
                      ) : (
                        isStreaming && msg.role === 'assistant' && (
                          <div className="flex items-center gap-1.5 py-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        )
                      )}
                    </div>

                    {msg.role === 'assistant' && msg.content && (
                      <div className="flex items-center gap-2 mt-1.5 ml-2 select-none">
                        <button
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-2.5 py-1 rounded-md cursor-pointer transition-colors"
                          title="Copy response"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <CheckIcon size={12} className="text-emerald-400" />
                              <span className="text-emerald-400 font-medium">Copied!</span>
                            </>
                          ) : (
                            <>
                              <CopyIcon size={12} />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
                });
              })()}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="shrink-0 border-t border-zinc-900 bg-zinc-950 px-6 py-4">
          <div className="max-w-3xl mx-auto">
            <div 
              onClick={(e) => {
                if (e.target === e.currentTarget || (e.target as HTMLElement).tagName === 'DIV') {
                  textareaRef.current?.focus();
                }
              }}
              className="flex items-center gap-3 bg-zinc-900/85 border border-zinc-800/80 rounded-2xl px-4 py-2.5 focus-within:border-emerald-500/40 focus-within:ring-1 focus-within:ring-emerald-500/10 transition-all cursor-text"
            >
              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Send a message..."
                rows={1}
                disabled={isStreaming}
                className="flex-1 bg-transparent text-sm text-zinc-200 placeholder:text-zinc-550 resize-none focus:outline-none disabled:opacity-50 leading-relaxed py-1 max-h-[180px] cursor-text animate-fade-in"
              />
              {isStreaming ? (
                <button
                  onClick={(e) => { e.stopPropagation(); handleStop(); }}
                  className="shrink-0 w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center hover:bg-rose-500/35 transition-colors cursor-pointer"
                  title="Stop generating"
                >
                  <StopIcon size={16} className="text-rose-400" weight="fill" />
                </button>
              ) : (
                <button
                  onClick={(e) => { e.stopPropagation(); handleSend(); }}
                  disabled={!inputValue.trim()}
                  className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                    inputValue.trim()
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-bold shadow-lg shadow-emerald-500/20'
                      : 'bg-zinc-800 border border-zinc-700/50 text-zinc-500 cursor-not-allowed opacity-40'
                  }`}
                  title="Send message"
                >
                  <PaperPlaneRightIcon size={16} className={inputValue.trim() ? "text-zinc-950" : "text-zinc-500"} weight="fill" />
                </button>
              )}
            </div>
            <p className="text-[10px] text-zinc-650 text-center mt-2">
              Press <kbd className="px-1 py-0.5 rounded bg-zinc-900 text-zinc-450 text-[10px] font-mono">Enter</kbd> to send · <kbd className="px-1 py-0.5 rounded bg-zinc-900 text-zinc-450 text-[10px] font-mono">Shift + Enter</kbd> for new line
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
