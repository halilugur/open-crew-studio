import type { Agent, Task, Crew, Tool, ProviderSettings } from '../types/studio';

export const DEFAULT_TOOLS: Tool[] = [
  {
    id: 'duckduckgo_search',
    name: 'DuckDuckGo Web Search',
    description: 'Search the web for news, articles, and general information. (Free, no API key required)',
    category: 'Search'
  },
  {
    id: 'web_search',
    name: 'Serper Web Search',
    description: 'Search Google for live information, news, and search results. (Requires Serper API key)',
    category: 'Search'
  },
  {
    id: 'web_scrape',
    name: 'Free Web Scraper',
    description: 'Scrape and extract clean markdown content from any URL. (Free, no API key required)',
    category: 'Scrape'
  },
  {
    id: 'calculator',
    name: 'Math Calculator',
    description: 'Perform advanced mathematical evaluations and computations.',
    category: 'Utility'
  },
  {
    id: 'file_read',
    name: 'Local File Reader',
    description: 'Read the contents of local text or markdown files safely.',
    category: 'Files'
  },
  {
    id: 'file_write',
    name: 'Local File Writer',
    description: 'Write outputs or data directly to text files in the workspace.',
    category: 'Files'
  },
  {
    id: 'yahoo_finance_stock_search',
    name: 'Yahoo Finance Stock Search',
    description: 'Retrieve real-time stock price, 1d/1w/1m changes, YTD min/max prices and basic financials from Yahoo Finance. (No API key required)',
    category: 'Finance'
  }
];

export const LLM_MODELS = [
  // Gemini (Google)
  { provider: 'gemini', model: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
  { provider: 'gemini', model: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
  { provider: 'gemini', model: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  { provider: 'gemini', model: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash Lite' },
  { provider: 'gemini', model: 'gemini-2.0-pro-exp-02-05', label: 'Gemini 2.0 Pro (Exp)' },
  { provider: 'gemini', model: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash' },
  { provider: 'gemini', model: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' },

  // OpenAI
  { provider: 'openai', model: 'gpt-4o-mini', label: 'GPT-4o Mini' },
  { provider: 'openai', model: 'gpt-4o', label: 'GPT-4o' },
  { provider: 'openai', model: 'o1', label: 'o1' },
  { provider: 'openai', model: 'o1-mini', label: 'o1-mini' },
  { provider: 'openai', model: 'o1-preview', label: 'o1-preview' },
  { provider: 'openai', model: 'o3-mini', label: 'o3-mini' },
  { provider: 'openai', model: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
  { provider: 'openai', model: 'gpt-4', label: 'GPT-4' },
  { provider: 'openai', model: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },

  // Anthropic
  { provider: 'anthropic', model: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
  { provider: 'anthropic', model: 'claude-3-5-haiku', label: 'Claude 3.5 Haiku' },
  { provider: 'anthropic', model: 'claude-3-opus', label: 'Claude 3 Opus' },
  { provider: 'anthropic', model: 'claude-3-sonnet', label: 'Claude 3 Sonnet' },
  { provider: 'anthropic', model: 'claude-3-haiku', label: 'Claude 3 Haiku' },

  // Groq
  { provider: 'groq', model: 'llama-3.3-70b-specdec', label: 'Llama 3.3 70B SpecDec' },
  { provider: 'groq', model: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile' },
  { provider: 'groq', model: 'llama-3.1-70b-versatile', label: 'Llama 3.1 70B Versatile' },
  { provider: 'groq', model: 'llama3-8b-8192', label: 'Llama 3 8B' },
  { provider: 'groq', model: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
  { provider: 'groq', model: 'gemma2-9b-it', label: 'Gemma 2 9B' },

  // DeepSeek
  { provider: 'deepseek', model: 'deepseek-chat', label: 'DeepSeek V3' },
  { provider: 'deepseek', model: 'deepseek-reasoner', label: 'DeepSeek R1 (Reasoner)' },

  // Grok (xAI)
  { provider: 'grok', model: 'grok-2-1212', label: 'Grok 2' },
  { provider: 'grok', model: 'grok-beta', label: 'Grok Beta' },

  // LM Studio
  { provider: 'lmstudio', model: 'custom', label: 'Local Custom Model' },

  // Bedrock (AWS)
  { provider: 'bedrock', model: 'anthropic.claude-3-5-sonnet-20241022-v2:0', label: 'Bedrock Claude 3.5 Sonnet' },
  { provider: 'bedrock', model: 'meta.llama3-1-70b-instruct-v1:0', label: 'Bedrock Llama 3.1 70B' }
] as const;

export const INITIAL_AGENTS: Agent[] = [
  {
    id: 'agent-1',
    name: 'Aiden',
    role: 'Senior Market Research Analyst',
    goal: 'Uncover deep insights, statistics, and industry trends on any given topic.',
    backstory: 'Equipped with analytical precision, Aiden excels at scouring database sources, analyzing competitor content, and synthesizing dense findings into highly readable briefs.',
    llmProvider: 'gemini',
    llmModel: 'gemini-2.5-flash',
    temperature: 0.2,
    verbose: true,
    memory: false,
    allowDelegation: false,
    tools: ['duckduckgo_search', 'web_scrape']
  },
  {
    id: 'agent-2',
    name: 'Elena',
    role: 'Technical Copywriter & Storyteller',
    goal: 'Create engaging, clear, and SEO-optimized technical content from research inputs.',
    backstory: 'Elena is a wordsmith specialized in breaking down complex developer-focused architectures into engaging narratives. She focuses on clean layout, helpful analogies, and reader retention.',
    llmProvider: 'gemini',
    llmModel: 'gemini-2.5-flash',
    temperature: 0.7,
    verbose: true,
    memory: false,
    allowDelegation: true,
    tools: ['calculator']
  }
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    description: 'Investigate the rise of open-source agent frameworks in 2026. Focus specifically on what developer pain points are solved compared to closed platforms.',
    expectedOutput: 'A 4-bullet point synthesis containing: current landscape, key architectural advantages of open systems, typical developer challenges, and references.',
    agentId: 'agent-1',
    asyncExecution: false,
    tools: []
  },
  {
    id: 'task-2',
    description: 'Using Aiden\'s research synthesis, compile an editorial post explaining why open-source agent frameworks (like this CrewAI studio) are gaining momentum. Frame it for an engineering blog.',
    expectedOutput: 'A complete markdown formatted blog post under 600 words with headings, an introductory hooks, bulleted comparisons, and a call-to-action.',
    agentId: 'agent-2',
    asyncExecution: false,
    tools: []
  }
];

export const INITIAL_CREW: Crew = {
  name: 'Open Tech Blog Publisher',
  process: 'sequential',
  agentIds: ['agent-1', 'agent-2'],
  taskIds: ['task-1', 'task-2'],
  verbose: true,
  memory: false,
  tracing: false
};

export const INITIAL_SETTINGS: ProviderSettings = {
  openai: {
    apiKey: '',
    defaultModel: 'gpt-4o-mini'
  },
  anthropic: {
    apiKey: '',
    defaultModel: 'claude-3-5-sonnet'
  },
  ollama: {
    baseUrl: 'http://localhost:11434',
    defaultModel: 'gemma4:26b-a4b-it-qat',
    models: ['gemma4:26b-a4b-it-qat', 'gemma4:12b-it-qat']
  },
  deepseek: {
    apiKey: '',
    defaultModel: 'deepseek-chat'
  },
  grok: {
    apiKey: '',
    defaultModel: 'grok-2-1212'
  },
  lmstudio: {
    baseUrl: 'http://localhost:1234',
    defaultModel: 'custom'
  },
  bedrock: {
    awsAccessKeyId: '',
    awsSecretAccessKey: '',
    awsRegion: 'us-east-1',
    defaultModel: 'anthropic.claude-3-5-sonnet-20241022-v2:0'
  },
  serper: {
    apiKey: ''
  }
};

export const BLUEPRINTS: Array<{
  title: string;
  description: string;
  agentsCount: number;
  tasksCount: number;
  process: string;
  agents: Agent[];
  tasks: Task[];
  crew: Crew;
  badge: string;
  positions?: Record<string, { x: number; y: number }>;
  groups?: any[];
}> = [
  {
    title: 'SEO Content Writer Crew',
    description: 'A two-agent sequential crew designed to research topics and write professional technical drafts in markdown.',
    agentsCount: 2,
    tasksCount: 2,
    process: 'Sequential',
    agents: INITIAL_AGENTS,
    tasks: INITIAL_TASKS,
    crew: INITIAL_CREW,
    badge: 'Blogger Kit'
  },
  {
    title: 'Market Analyst & Aggregator',
    description: 'Finds competitor developments, summarizes findings, and formats them into clean executive bulletins.',
    agentsCount: 2,
    tasksCount: 2,
    process: 'Sequential',
    badge: 'Research Kit',
    agents: [
      {
        id: 'ma-1',
        name: 'Scout',
        role: 'Aggregator Scout',
        goal: 'Gather raw search queries and scrape competitor news channels.',
        backstory: 'An agent tailored for broad coverage of web results with query parsing capabilities.',
        llmProvider: 'openai',
        llmModel: 'gpt-4o-mini',
        temperature: 0.1,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: ['duckduckgo_search']
      },
      {
        id: 'ma-2',
        name: 'Summarizer',
        role: 'Corporate Bulletin Editor',
        goal: 'Condense logs of news findings into high-impact executive summaries.',
        backstory: 'Excellent at reading large texts and formatting key metrics for C-level briefings.',
        llmProvider: 'openai',
        llmModel: 'gpt-4o',
        temperature: 0.3,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: []
      }
    ],
    tasks: [
      {
        id: 'mat-1',
        description: 'Search for recent competitor product updates in the developer tools industry.',
        expectedOutput: 'List of raw headlines, links, and key claims from the search results.',
        agentId: 'ma-1',
        asyncExecution: false,
        tools: []
      },
      {
        id: 'mat-2',
        description: 'Rewrite the Aggregator output into a three-bullet point dashboard summary.',
        expectedOutput: 'An executive summary with bullet items containing competitor name, new feature, and threat level.',
        agentId: 'ma-2',
        asyncExecution: false,
        tools: []
      }
    ],
    crew: {
      name: 'Competitor Intelligence Agent',
      process: 'sequential',
      agentIds: ['ma-1', 'ma-2'],
      taskIds: ['mat-1', 'mat-2'],
      verbose: true,
      memory: false
    }
  },
  {
    title: 'Support Automator & Auditor',
    description: 'Checks customer issue descriptions, queries standard guidelines, and drafts responsive solutions.',
    agentsCount: 2,
    tasksCount: 2,
    process: 'Sequential',
    badge: 'Auditor Kit',
    agents: [
      {
        id: 'sa-1',
        name: 'Auditor',
        role: 'Quality Assurance Supervisor',
        goal: 'Inspect incoming feedback files for technical logs and issue descriptions.',
        backstory: 'Details-obsessed support auditor skilled in reading stack traces and error codes.',
        llmProvider: 'anthropic',
        llmModel: 'claude-3-5-sonnet',
        temperature: 0.1,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: ['file_read']
      },
      {
        id: 'sa-2',
        name: 'Draftsman',
        role: 'Solutions Architect Reply Draftsman',
        goal: 'Synthesize auditor logs into helpful, professional support communications.',
        backstory: 'Empathetic and precise communicator trained to provide steps to resolution.',
        llmProvider: 'anthropic',
        llmModel: 'claude-3-5-haiku',
        temperature: 0.5,
        verbose: true,
        memory: false,
        allowDelegation: true,
        tools: []
      }
    ],
    tasks: [
      {
        id: 'sat-1',
        description: 'Read the support ticket file logs and extract the root cause stack trace.',
        expectedOutput: 'Clean summary of the failing function name, error code, and context parameters.',
        agentId: 'sa-1',
        asyncExecution: false,
        tools: []
      },
      {
        id: 'sat-2',
        description: 'Create a helpful customer reply draft outlining the steps to debug the stack trace.',
        expectedOutput: 'Markdown formatted draft reply containing troubleshooting guide and estimated resolution path.',
        agentId: 'sa-2',
        asyncExecution: false,
        tools: []
      }
    ],
    crew: {
      name: 'Customer Solutions Engine',
      process: 'sequential',
      agentIds: ['sa-1', 'sa-2'],
      taskIds: ['sat-1', 'sat-2'],
      verbose: true,
      memory: false
    }
  },
  {
    title: 'Local Privacy Software Engineering Crew',
    description: 'Design, code, and verify software systems locally using a 3-agent offline crew. Showcases complex local multi-agent software engineering orchestration.',
    agentsCount: 3,
    tasksCount: 3,
    process: 'Sequential',
    badge: 'Local Dev Kit',
    agents: [
      {
        id: 'ol-1',
        name: 'Architect',
        role: 'Senior Systems Architect',
        goal: 'Analyze software requirements and design modular class hierarchies and APIs.',
        backstory: 'An offline agent designed for software architecture blueprints. Expert in system boundaries, class design, and clean API modeling.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.1,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: []
      },
      {
        id: 'ol-2',
        name: 'Coder',
        role: 'Lead Python Developer',
        goal: 'Implement fully documented and clean modular Python code matching the design blueprint.',
        backstory: 'A localized developer agent expert in writing clean, PEP-8 compliant Python. Skilled in static type-hinting and design patterns.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.3,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: []
      },
      {
        id: 'ol-3',
        name: 'QA_Bot',
        role: 'Test Suite Automation Engineer',
        goal: 'Write comprehensive pytest unit tests verifying boundary values and edge cases for the coded module.',
        backstory: 'A detail-oriented QA agent focused on automated verification. Ensures code is reliable and handles edge conditions gracefully.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.1,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: []
      }
    ],
    tasks: [
      {
        id: 'olt-1',
        description: 'Design a local key-value store database backend class module with safe lock files. Document the class methods and structure.',
        expectedOutput: 'Markdown system specification with database API design and class relationship mappings.',
        agentId: 'ol-1',
        asyncExecution: false,
        tools: []
      },
      {
        id: 'olt-2',
        description: 'Implement the database design document from the Architect into a single python class module named `local_db.py`.',
        expectedOutput: 'Fully implemented, type-hinted python class script with docstrings and clean code layout.',
        agentId: 'ol-2',
        asyncExecution: false,
        tools: []
      },
      {
        id: 'olt-3',
        description: 'Analyze `local_db.py` and write a pytest suite named `test_local_db.py` covering normal, boundary, and error cases.',
        expectedOutput: 'A complete Python test suite ready to run under pytest.',
        agentId: 'ol-3',
        asyncExecution: false,
        tools: []
      }
    ],
    crew: {
      name: 'Local Software Factory Engine',
      process: 'sequential',
      agentIds: ['ol-1', 'ol-2', 'ol-3'],
      taskIds: ['olt-1', 'olt-2', 'olt-3'],
      verbose: true,
      memory: false
    }
  },
  {
    title: 'LinkedIn Post Creator Crew',
    description: 'A three-agent sequential crew that researches trends, crafts scroll-stopping LinkedIn posts, and translates them into any target language with native-quality fluency.',
    agentsCount: 3,
    tasksCount: 3,
    process: 'Sequential',
    badge: 'Social Kit',
    agents: [
      {
        id: 'li-1',
        name: 'Trends_Scout',
        role: 'Tech Trend & Topic Researcher',
        goal: 'Extract core bullet points, key facts, and trending themes about a target topic.',
        backstory: 'A researcher who analyzes public news and developer releases to gather context for professional social media posts.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.15,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: ['duckduckgo_search']
      },
      {
        id: 'li-2',
        name: 'Post_Copywriter',
        role: 'LinkedIn Copywriting Specialist',
        goal: 'Draft highly engaging social media posts tailored specifically for professional audiences.',
        backstory: 'A marketing copywriter expert in writing strong hooks, utilizing whitespace for readability, using emoji markers, and prompting engagement via calls-to-action.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.7,
        verbose: true,
        memory: false,
        allowDelegation: true,
        tools: []
      },
      {
        id: 'li-3',
        name: 'Translation_Expert',
        role: 'Professional Localization & Translation Specialist',
        goal: 'You are a professional English (en) to Turkish (tr) translator. Your goal is to accurately convey the meaning and nuances of the original English text while adhering to Turkish grammar, vocabulary, and cultural sensitivities. Produce only the Turkish translation, without any additional explanations or commentary.',
        backstory: 'A specialized translation model powered by TranslateGemma, built on Gemma 3 architecture. Purpose-built for high-quality translations across 55 languages with deep understanding of cultural nuances, regional idioms, and platform-specific conventions. Trained specifically for translation tasks to deliver native-quality output that preserves tone, formatting, and engagement hooks.',
        llmProvider: 'ollama',
        llmModel: 'translategemma:latest',
        temperature: 0.3,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: []
      }
    ],
    tasks: [
      {
        id: 'lit-1',
        description: 'Search for recent breakthroughs and developer sentiments regarding {topic}. Synthesize three key talking points.',
        expectedOutput: 'Three bulleted facts or insights about the topic with sources/details.',
        agentId: 'li-1',
        asyncExecution: false,
        tools: []
      },
      {
        id: 'lit-2',
        description: 'Take the research insights and draft a scroll-stopping LinkedIn post under 200 words. Format with spaced paragraphs, emoji bullet points, 3 hashtags, and an engaging question as a call-to-action.',
        expectedOutput: 'A complete LinkedIn post draft ready for publishing.',
        agentId: 'li-2',
        asyncExecution: false,
        tools: []
      },
      {
        id: 'lit-3',
        description: 'You are a professional English (en) to Turkish (tr) translator. Your goal is to accurately convey the meaning and nuances of the original English text while adhering to Turkish grammar, vocabulary, and cultural sensitivities. Produce only the Turkish translation, without any additional explanations or commentary. Please translate the following English text into Turkish. Translate the LinkedIn post provided above. Preserve emoji bullet points, hashtag symbols, spaced paragraph formatting, and the call-to-action question structure. Do NOT translate brand names, technical product names, or acronyms.',
        expectedOutput: 'A fully translated LinkedIn post in Turkish that is ready to publish, maintains the same visual formatting and engagement quality as the English original, and reads naturally to a native Turkish speaker.',
        agentId: 'li-3',
        asyncExecution: false,
        tools: []
      }
    ],
    crew: {
      name: 'LinkedIn Content Factory',
      process: 'sequential',
      agentIds: ['li-1', 'li-2', 'li-3'],
      taskIds: ['lit-1', 'lit-2', 'lit-3'],
      verbose: true,
      memory: false
    }
  },
  {
    title: 'Autonomous SaaS Startup Factory',
    description: 'A 5-agent hierarchical crew representing a startup company org chart. CEO, CTO, and TechLead recruit and delegate to build a full SaaS platform.',
    agentsCount: 5,
    tasksCount: 3,
    process: 'Hierarchical',
    badge: 'Company Kit',
    agents: [
      {
        id: 'comp-ceo',
        name: 'Aria_CEO',
        role: 'Chief Executive Officer',
        goal: 'Formulate the company strategy for target {topic}, hire needed executives, and allocate resource focus.',
        backstory: 'An elite serial tech entrepreneur. Aria is excellent at corporate goal setting and delegation of modules to CTO.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.2,
        verbose: true,
        memory: false,
        allowDelegation: true,
        tools: []
      },
      {
        id: 'comp-cto',
        name: 'Marcus_CTO',
        role: 'Chief Technology Officer',
        goal: 'Translate Aria_CEO\'s SaaS roadmap into a technical stack and system architecture design.',
        backstory: 'A veteran enterprise architect. Marcus designs scalable microservices, backend APIs, and details tasks for TechLead.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.15,
        verbose: true,
        memory: false,
        allowDelegation: true,
        tools: ['duckduckgo_search'],
        managerId: 'comp-ceo'
      },
      {
        id: 'comp-tl',
        name: 'Devon_TechLead',
        role: 'Software Technical Lead',
        goal: 'Coordinate implementation pipelines, write test blueprints, and lead developers to code features.',
        backstory: 'An agile team leader specialized in system boundaries, test-driven methodologies, and code reviews.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.3,
        verbose: true,
        memory: false,
        allowDelegation: true,
        tools: ['web_scrape'],
        managerId: 'comp-cto'
      },
      {
        id: 'comp-fs',
        name: 'Lina_FullStack',
        role: 'Full-Stack Developer',
        goal: 'Implement backend database schemas, REST server endpoints, and React web frontends.',
        backstory: 'A fast-paced developer skilled in TypeScript, Python, Node.js, and modern UI engineering.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.5,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: [],
        managerId: 'comp-tl'
      },
      {
        id: 'comp-mbl',
        name: 'Kai_Mobile',
        role: 'Mobile Engineer',
        goal: 'Build cross-platform Flutter mobile applications connecting cleanly to platform APIs.',
        backstory: 'A client-focused mobile developer expert in Dart, Flutter state management, and high-fidelity native layouts.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:26b-a4b-it-qat',
        temperature: 0.4,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: [],
        managerId: 'comp-tl'
      }
    ],
    tasks: [
      {
        id: 'compt-1',
        description: 'Establish SaaS platform goals, pricing tiers, and organizational targets for developing {topic}.',
        expectedOutput: 'Markdown formatted company strategy roadmap document.',
        agentId: 'comp-ceo',
        asyncExecution: false,
        tools: []
      },
      {
        id: 'compt-2',
        description: 'Draft the database schemas, API specs, and technical system guidelines matching the SaaS roadmap.',
        expectedOutput: 'Detailed technical system design document.',
        agentId: 'comp-cto',
        asyncExecution: false,
        tools: []
      },
      {
        id: 'compt-3',
        description: 'Outline code modules, repository setups, and unit testing guidelines for web and mobile components.',
        expectedOutput: 'Sprint engineering design document ready for developers.',
        agentId: 'comp-tl',
        asyncExecution: false,
        tools: []
      }
    ],
    crew: {
      name: 'SaaS Startup Factory',
      process: 'hierarchical',
      managerAgentId: 'comp-ceo',
      agentIds: ['comp-ceo', 'comp-cto', 'comp-tl', 'comp-fs', 'comp-mbl'],
      taskIds: ['compt-1', 'compt-2', 'compt-3'],
      verbose: true,
      memory: false
    },
    positions: {
      'agent-comp-ceo': { x: 220, y: 80 },
      'agent-comp-cto': { x: 220, y: 220 },
      'agent-comp-tl': { x: 220, y: 360 },
      'agent-comp-fs': { x: 80, y: 500 },
      'agent-comp-mbl': { x: 360, y: 500 },
      'task-compt-1': { x: 720, y: 100 },
      'task-compt-2': { x: 720, y: 240 },
      'task-compt-3': { x: 720, y: 380 },
      'output': { x: 1090, y: 240 }
    },
    groups: [
      { id: 'group-agent', name: 'Agents (Performers)', x: 50, y: 50, width: 600, height: 620, color: 'emerald' },
      { id: 'group-task', name: 'Tasks (Execution Queue)', x: 690, y: 50, width: 320, height: 620, color: 'zinc' },
      { id: 'group-output', name: 'Consensus Output', x: 1050, y: 50, width: 340, height: 620, color: 'rose' }
    ]
  },
  {
    title: 'Turkish BIST Stock Analyst Crew',
    description: 'BIST 100 hisselerinin ({hisse_kodu}) gerçek zamanlı fiyat verilerini ve güncel haberlerini iki paralel uzmandan eş zamanlı toplayıp, üçüncü bir yatırım danışmanının AL/SAT/TUT kararı verdiği hiyerarşik finans analiz ekibi.',
    agentsCount: 3,
    tasksCount: 3,
    process: 'Sequential',
    badge: 'Finance Kit',
    agents: [
      {
        id: 'bist-news',
        name: 'Haber_Arastirmaci',
        role: 'Şirket Haberleri ve KAP Araştırma Uzmanı',
        goal: 'Belirtilen hisse senedinin ({hisse_kodu}) şirketine ait en güncel haberleri, KAP bildirimlerini, yönetim kurulu kararlarını, bilanço açıklamalarını ve sektörel gelişmeleri DuckDuckGo ile derinlemesine araştırmak.',
        backstory: 'Türkiye finans medyasını ve düzenleyici kurum duyurularını 7/24 takip eden kıdemli bir araştırmacı gazetecisiniz. KAP bildirimleri, SPK duyuruları ve sektörel analizleri tarayarak şirketin mevcut durumunu etkileyen tüm nitel bilgileri ortaya çıkarma konusunda benzersiz bir uzmanlığa sahipsiniz.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:12b-it-qat',
        temperature: 0.1,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: ['duckduckgo_search']
      },
      {
        id: 'bist-data',
        name: 'Finansal_Veri_Uzmani',
        role: 'Nicel Finansal Veri Analisti',
        goal: 'Hisse senedinin ({hisse_kodu}) güncel anlık fiyatını, 1g/1h/1a fiyat değişimlerini, yıl içi max/min fiyatlarını, piyasa değerini, F/K oranını, EPS, işlem hacmini Yahoo Finance üzerinden çekmek.',
        backstory: 'Borsa İstanbul ve uluslararası piyasalarda uzmanlaşmış nicel bir finans analistisiniz. Yahoo Finance verilerini detaylı bir şekilde çekerek hisse senedinin anlık performansını ve temel rasyolarını eksiksiz bir şekilde raporlama yetkinliğine sahipsiniz.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:12b-it-qat',
        temperature: 0.1,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: ['yahoo_finance_stock_search']
      },
      {
        id: 'bist-advisor',
        name: 'Yatirim_Danismani',
        role: 'Kıdemli Yatırım Danışmanı ve Portföy Stratejisti',
        goal: 'Haber araştırmacısının nitel bulgularıyla finansal veri uzmanının nicel verilerini birleştirerek {hisse_kodu} hissesi için net bir AL/SAT/TUT kararı ve risk uyarıları içeren profesyonel Türkçe analiz bülteni hazırlamak.',
        backstory: 'SPK lisanslı, 15 yılı aşkın deneyime sahip kıdemli bir portföy yöneticisi ve yatırım danışmanısınız. Nicel piyasa verilerini nitel haberlerle sentezleyerek yatırımcılara net yönlendirmeler sunma konusunda sektörde referans olarak kabul ediliyorsunuz.',
        llmProvider: 'ollama',
        llmModel: 'gemma4:12b-it-qat',
        temperature: 0.3,
        verbose: true,
        memory: false,
        allowDelegation: false,
        tools: []
      }
    ],
    tasks: [
      {
        id: 'bist-task-1',
        description: 'Belirtilen şirket ({hisse_kodu}) hakkında en güncel haberleri, KAP (Kamuyu Aydınlatma Platformu) açıklamalarını, son 1 aydaki önemli yönetim kurulu kararlarını ve sektörel gelişmeleri DuckDuckGo arama motorunu kullanarak araştırın. Şirketin faaliyetlerini ve hisse performansını etkileyebilecek tüm nitel gelişmeleri özetleyin.',
        expectedOutput: 'Şirketle ilgili en güncel haberler, KAP açıklamaları ve nitel gelişmelerin kronolojik özeti.',
        agentId: 'bist-news',
        asyncExecution: true,
        tools: []
      },
      {
        id: 'bist-task-2',
        description: 'Yahoo Finance aracını kullanarak {hisse_kodu} hissesine ait güncel sayısal verileri çekin. Şu verileri kesinlikle elde edin:\n1. Anlık güncel hisse fiyatı.\n2. Son 1 günlük fiyat değişimi ve yüzdesi.\n3. Son 1 haftalık fiyat değişimi ve trendi.\n4. Son 1 aylık fiyat değişimi ve trendi.\n5. Bu yılki en yüksek (max) ve en düşük (min) fiyat seviyeleri.\n6. Piyasa değeri, F/K (P/E) oranı, EPS, günlük işlem hacmi ve temettü verimi.',
        expectedOutput: 'Hissenin güncel fiyatını, kısa-orta vadeli trendlerini, yıl içi en yüksek/en düşük değerlerini ve temel finansal rasyolarını içeren sayısal veri tablosu.',
        agentId: 'bist-data',
        asyncExecution: true,
        tools: []
      },
      {
        id: 'bist-task-3',
        description: 'Haber araştırmacısının derlediği nitel haber ve KAP bulguları ile finansal veri uzmanının çektiği nicel finansal rasyoları sentezleyin. {hisse_kodu} hissesi için profesyonel bir yatırım raporu hazırlayın. Rapor şunları içermelidir:\n1. Hisse Özet Bilgileri ve Güncel Durum.\n2. Teknik ve Temel Verilerin Değerlendirilmesi.\n3. Son Haberler ve KAP Duyurularının Etki Analizi.\n4. Net bir AL / SAT / TUT tavsiyesi (gerekçeleriyle).\n5. Yatırımcılar için risk uyarıları.\n\nRaporun en altına büyük harflerle "YATIRIM TAVSİYESİ DEĞİLDİR (YTD)" yasal uyarısını ekleyin.',
        expectedOutput: 'Net bir AL/SAT/TUT tavsiyesi, gerekçeler, rasyolar, KAP özetleri ve yasal uyarı içeren Türkçe markdown yatırım bülteni.',
        agentId: 'bist-advisor',
        asyncExecution: false,
        tools: [],
        contextTaskIds: ['bist-task-1', 'bist-task-2']
      }
    ],
    crew: {
      name: 'BIST Hisse Analiz Fabrikası',
      process: 'sequential',
      agentIds: ['bist-news', 'bist-data', 'bist-advisor'],
      taskIds: ['bist-task-1', 'bist-task-2', 'bist-task-3'],
      verbose: true,
      memory: false
    },
    positions: {
      'agent-bist-news': { x: 80, y: 100 },
      'agent-bist-data': { x: 80, y: 260 },
      'agent-bist-advisor': { x: 80, y: 420 },
      'task-bist-task-1': { x: 420, y: 100 },
      'task-bist-task-2': { x: 420, y: 260 },
      'task-bist-task-3': { x: 420, y: 420 },
      'output': { x: 760, y: 260 }
    },
    groups: [
      { id: 'group-agent', name: 'Agents (Performers)', x: 50, y: 50, width: 320, height: 500, color: 'emerald' },
      { id: 'group-task', name: 'Tasks (Execution Queue)', x: 390, y: 50, width: 320, height: 500, color: 'zinc' },
      { id: 'group-output', name: 'Consensus Output', x: 730, y: 50, width: 340, height: 500, color: 'rose' }
    ]
  }
];

