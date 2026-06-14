export interface Agent {
  id: string;
  name: string;
  role: string;
  goal: string;
  backstory: string;
  llmProvider: 'openai' | 'anthropic' | 'gemini' | 'ollama' | 'groq' | 'deepseek' | 'grok' | 'lmstudio' | 'bedrock';
  llmModel: string;
  temperature: number;
  verbose: boolean;
  memory: boolean;
  allowDelegation: boolean;
  tools: string[];
  managerId?: string; // References another Agent.id (for org hierarchy)
}

export interface Task {
  id: string;
  description: string;
  expectedOutput: string;
  agentId: string; // References Agent.id
  asyncExecution: boolean;
  tools: string[];
  contextTaskIds?: string[]; // References other Task.id[] — makes this task wait for those tasks via CrewAI context
}

export interface Crew {
  name: string;
  process: 'sequential' | 'hierarchical';
  managerAgentId?: string; // References Agent.id (if process is hierarchical)
  agentIds: string[];
  taskIds: string[];
  verbose: boolean;
  memory: boolean;
  tracing?: boolean;
}

export interface TraceStep {
  id: string;
  timestamp: string;
  agentId?: string;
  agentName?: string;
  type: 'system' | 'thought' | 'action' | 'observation' | 'result' | 'error';
  message: string;
  toolUsed?: string;
}

export interface Tool {
  id: string;
  name: string;
  description: string;
  category: string;
  type?: 'system' | 'custom';
  code?: string;
}

export interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'gemini' | 'ollama' | 'groq' | 'deepseek' | 'grok' | 'lmstudio' | 'bedrock';
  model: string;
  temperature: number;
}

export interface ProviderSettings {
  openai: {
    apiKey: string;
    defaultModel: string;
  };
  anthropic: {
    apiKey: string;
    defaultModel: string;
  };
  ollama: {
    baseUrl: string;
    defaultModel: string;
    models: string[];
  };
  deepseek: {
    apiKey: string;
    defaultModel: string;
  };
  grok: {
    apiKey: string;
    defaultModel: string;
  };
  lmstudio: {
    baseUrl: string;
    defaultModel: string;
  };
  bedrock: {
    awsAccessKeyId: string;
    awsSecretAccessKey: string;
    awsRegion: string;
    defaultModel: string;
  };
  serper?: {
    apiKey: string;
  };
}

export interface RunHistoryItem {
  id: string;
  timestamp: string;
  crewName: string;
  status: 'completed' | 'failed' | 'cancelled';
  inputs: Record<string, string>;
  finalResult: string | null;
  logs: { type: 'info' | 'stdout' | 'stderr' | 'exit'; message: string }[];
  tokens?: { prompt: number; completion: number; total: number };
  cost?: number;
  timeline?: { taskId: string; taskName: string; agentName: string; start: number; end: number; duration: number }[];
}



