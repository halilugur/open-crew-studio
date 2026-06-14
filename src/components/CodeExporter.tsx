import { useState } from 'react';
import { 
  FileCodeIcon, 
  FileTextIcon, 
  DownloadIcon, 
  CopyIcon, 
  CheckIcon, 
  FolderOpenIcon 
} from '@phosphor-icons/react';
import type { Agent, Task, Crew, ProviderSettings, Tool } from '../types/studio';
import JSZip from 'jszip';

interface CodeExporterProps {
  agents: Agent[];
  tasks: Task[];
  crew: Crew;
  settings: ProviderSettings;
  customTools: Tool[];
}

export default function CodeExporter({ agents: rawAgents, tasks, crew, settings, customTools = [] }: CodeExporterProps) {
  const [selectedFile, setSelectedFile] = useState('src/config/agents.yaml');
  const [copied, setCopied] = useState(false);

  // If crew process is hierarchical, the manager agent must not have tools
  const agents = rawAgents.map(a => {
    const isManager = crew.process === 'hierarchical' && crew.managerAgentId === a.id;
    return isManager ? { ...a, tools: [] } : a;
  });

  // Utility to make string safe as python identifiers/yaml keys
  const safeKey = (str: string) => {
    return str.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
  };

  const indentYamlValue = (value: string, spaces: number): string => {
    if (!value) return '';
    const normalized = value.replace(/\r\n/g, '\n');
    const indent = ' '.repeat(spaces);
    return normalized.split('\n').map((line, idx) => {
      if (idx === 0) return line;
      return indent + line;
    }).join('\n');
  };

  // Generate agents.yaml
  const generateAgentsYaml = () => {
    if (agents.length === 0) return '# No agents configured.\n';
    
    return agents.map(a => {
      const agentMemory = crew.memory ? a.memory : false;
      return `${safeKey(a.name)}:
  role: >
    ${indentYamlValue(a.role, 4)}
  goal: >
    ${indentYamlValue(a.goal, 4)}
  backstory: >
    ${indentYamlValue(a.backstory, 4)}
  verbose: ${a.verbose}
  memory: ${agentMemory}`;
    }).join('\n\n');
  };

  // Generate tasks.yaml
  const generateTasksYaml = () => {
    if (tasks.length === 0) return '# No tasks configured.\n';

    return tasks.map((t, index) => {
      const performer = agents.find(a => a.id === t.agentId);
      const agentKey = performer ? safeKey(performer.name) : `agent_${index}`;
      let contextStr = '';
      if (t.contextTaskIds && t.contextTaskIds.length > 0) {
        const contextRefs = t.contextTaskIds.map((ctxId: string) => {
          const ctxIndex = tasks.findIndex((ct: any) => ct.id === ctxId);
          return ctxIndex >= 0 ? `task_${ctxIndex + 1}` : null;
        }).filter((r: string | null): r is string => r !== null);
        if (contextRefs.length > 0) {
          contextStr = `\n  context:\n${contextRefs.map((r: string) => `    - ${r}`).join('\n')}`;
        }
      }
      return `task_${index + 1}:
  description: >
    ${indentYamlValue(t.description, 4)}
  expected_output: >
    ${indentYamlValue(t.expectedOutput, 4)}
  agent: ${agentKey}
  async_execution: ${t.asyncExecution}${contextStr}`;
    }).join('\n\n');
  };

  // Generate crew.py
  const generateCrewPy = () => {
    const className = crew.name.replace(/[^a-zA-Z0-9]/g, '') + 'Crew';
    
    // Tools import statements
    const allToolsUsed = Array.from(new Set([
      ...agents.flatMap(a => a.tools),
      ...tasks.flatMap(t => t.tools)
    ]));

    let toolsImport = '';
    const hasWebSearch = allToolsUsed.includes('web_search');
    const hasWebScrape = allToolsUsed.includes('web_scrape');
    const hasDDGSearch = allToolsUsed.includes('duckduckgo_search');
    const hasYahooFinance = allToolsUsed.includes('yahoo_finance_stock_search');

    if (hasWebSearch || hasWebScrape) {
      const imports = [];
      if (hasWebSearch) imports.push('SerperDevTool');
      if (hasWebScrape) imports.push('ScrapeWebsiteTool');
      toolsImport += `from crewai_tools import ${imports.join(', ')}\n`;
    }
    if (hasDDGSearch || hasYahooFinance) {
      toolsImport += 'from crewai.tools import tool\n';
    }
    if (hasDDGSearch) {
      toolsImport += 'from langchain_community.tools import DuckDuckGoSearchRun\n\n';
      toolsImport += `@tool("DuckDuckGoSearch")\ndef duckduckgo_search(query: str) -> str:\n\t"""Search the web using DuckDuckGo to find information on a given topic."""\n\treturn DuckDuckGoSearchRun().run(query)\n\n`;
    }
    if (hasYahooFinance) {
      toolsImport += `
@tool("YahooFinanceStockSearch")
def yahoo_finance_stock_search(ticker: str) -> str:
\t"""Retrieve detailed stock market data from Yahoo Finance for a given ticker symbol (e.g. AAPL, MSFT, or BIST stock tickers like THYAO, ASELS). 
\tProvides current price, 1-day, 1-week, and 1-month changes, and year-to-date maximum and minimum prices.
\t"""
\timport yfinance as yf
\ttry:
\t\tsymbol = ticker.strip().upper()
\t\tif len(symbol) <= 5 and not symbol.endswith('.IS') and not '.' in symbol:
\t\t\tsymbol = f"{symbol}.IS"
\t\tstock = yf.Ticker(symbol)
\t\tinfo = stock.info
\t\thist = stock.history(period="1mo")
\t\tif hist.empty:
\t\t\tstock = yf.Ticker(ticker.strip().upper())
\t\t\tinfo = stock.info
\t\t\thist = stock.history(period="1mo")
\t\tytd_hist = stock.history(period="ytd")
\t\tif ytd_hist.empty:
\t\t\tytd_hist = stock.history(period="1y")
\t\tcurrent_price = info.get('regularMarketPrice') or info.get('currentPrice')
\t\tif not current_price and not hist.empty:
\t\t\tcurrent_price = hist['Close'].iloc[-1]
\t\tcurrency = info.get('currency', 'TRY')
\t\tsummary = f"Stock Symbol: {symbol}\\n"
\t\tif current_price:
\t\t\tsummary += f"Current Price: {current_price:.2f} {currency}\\n"
\t\telse:
\t\t\tsummary += "Current Price: Data Not Available\\n"
\t\tif not hist.empty:
\t\t\tcloses = hist['Close']
\t\t\tlast_price = closes.iloc[-1]
\t\t\tif len(closes) > 1:
\t\t\t\tprev_day = closes.iloc[-2]
\t\t\t\tchange_1d = last_price - prev_day
\t\t\t\tpct_1d = (change_1d / prev_day) * 100
\t\t\t\tsummary += f"1-Day Change: {change_1d:+.2f} {currency} ({pct_1d:+.2f}%)\\n"
\t\t\tif len(closes) > 5:
\t\t\t\tprev_week = closes.iloc[-5]
\t\t\t\tchange_1w = last_price - prev_week
\t\t\t\tpct_1w = (change_1w / prev_week) * 100
\t\t\t\tsummary += f"1-Week Change: {change_1w:+.2f} {currency} ({pct_1w:+.2f}%)\\n"
\t\t\tif len(closes) > 20:
\t\t\t\tprev_month = closes.iloc[0]
\t\t\t\tchange_1m = last_price - prev_month
\t\t\t\tpct_1m = (change_1m / prev_month) * 100
\t\t\t\tsummary += f"1-Month Change: {change_1m:+.2f} {currency} ({pct_1m:+.2f}%)\\n"
\t\t\telse:
\t\t\t\tprev_month = closes.iloc[0]
\t\t\t\tchange_1m = last_price - prev_month
\t\t\t\tpct_1m = (change_1m / prev_month) * 100
\t\t\t\tsummary += f"1-Month Change: {change_1m:+.2f} {currency} ({pct_1m:+.2f}%)\\n"
\t\tif not ytd_hist.empty:
\t\t\tytd_max = ytd_hist['High'].max()
\t\t\tytd_min = ytd_hist['Low'].min()
\t\t\tsummary += f"Current Year Max Price: {ytd_max:.2f} {currency}\\n"
\t\t\tsummary += f"Current Year Min Price: {ytd_min:.2f} {currency}\\n"
\t\telif info.get('fiftyTwoWeekHigh'):
\t\t\tsummary += f"52-Week Max Price: {info.get('fiftyTwoWeekHigh'):.2f} {currency}\\n"
\t\t\tsummary += f"52-Week Min Price: {info.get('fiftyTwoWeekLow'):.2f} {currency}\\n"
\t\tsummary += f"Company Name: {info.get('longName', 'N/A')}\\n"
\t\tsummary += f"Market Cap: {info.get('marketCap', 'N/A')}\\n"
\t\tsummary += f"PE Ratio: {info.get('trailingPE', 'N/A')}\\n"
\t\tsummary += f"Volume: {info.get('volume', 'N/A')}\\n"
\t\treturn summary
\texcept Exception as e:
\t\treturn f"Error retrieving Yahoo Finance data for ticker '{ticker}': {str(e)}"

`;
    }

    const parseCustomToolFuncName = (toolId: string) => {
      const custom = customTools.find(ct => ct.id === toolId);
      if (custom) {
        const match = custom.code?.match(/def\s+([a-zA-Z0-9_]+)\s*\(/);
        return match ? match[1] : custom.id;
      }
      return null;
    };

    // Agent definition functions
    const agentMethods = agents.map(a => {
      const key = safeKey(a.name);
      
      // Map tools list in python
      let pyTools = '';
      if (a.tools.length > 0) {
        const toolInstances = a.tools.map(t => {
          if (t === 'web_search') return 'SerperDevTool()';
          if (t === 'web_scrape') return 'ScrapeWebsiteTool()';
          if (t === 'duckduckgo_search') return 'duckduckgo_search';
          if (t === 'yahoo_finance_stock_search') return 'yahoo_finance_stock_search';
          const customName = parseCustomToolFuncName(t);
          if (customName) return customName;
          if (t === 'calculator') return 'None  # Custom math tool';
          return 'None';
        }).filter(t => t !== 'None').join(', ');
        if (toolInstances) {
          pyTools = `,\n\t\t\ttools=[${toolInstances}]`;
        }
      }

      // Map custom LLM bindings in python
      let pyLlm = '';
      if (a.llmProvider === 'openai') {
        pyLlm = `,\n\t\t\tllm="openai/${a.llmModel}"`;
      } else if (a.llmProvider === 'anthropic') {
        pyLlm = `,\n\t\t\tllm="anthropic/${a.llmModel}"`;
      } else if (a.llmProvider === 'gemini') {
        pyLlm = `,\n\t\t\tllm="gemini/${a.llmModel}"`;
      } else if (a.llmProvider === 'groq') {
        pyLlm = `,\n\t\t\tllm="groq/${a.llmModel}"`;
      } else if (a.llmProvider === 'deepseek') {
        pyLlm = `,\n\t\t\tllm="deepseek/${a.llmModel}"`;
      } else if (a.llmProvider === 'grok') {
        pyLlm = `,\n\t\t\tllm="xai/${a.llmModel}"`;
      } else if (a.llmProvider === 'bedrock') {
        pyLlm = `,\n\t\t\tllm="bedrock/${a.llmModel}"`;
      } else if (a.llmProvider === 'lmstudio') {
        const url = settings.lmstudio?.baseUrl || 'http://localhost:1234';
        pyLlm = `,\n\t\t\tllm=LLM(model="openai/${a.llmModel}", base_url="${url}/v1", api_key="lm-studio")`;
      } else if (a.llmProvider === 'ollama') {
        const url = settings.ollama.baseUrl || 'http://localhost:11434';
        pyLlm = `,\n\t\t\tllm=LLM(model="ollama/${a.llmModel}", base_url="${url}")`;
      }

      return `\t@agent
\tdef ${key}(self) -> Agent:
\t\treturn Agent(
\t\t\tconfig=self.agents_config['${key}']${pyTools}${pyLlm}
\t\t)`;
    }).join('\n\n');

    // Task definition functions
    const taskMethods = tasks.map((t, index) => {
      const key = `task_${index + 1}`;
      
      let pyTools = '';
      if (t.tools.length > 0) {
        const toolInstances = t.tools.map(tool => {
          if (tool === 'web_search') return 'SerperDevTool()';
          if (tool === 'web_scrape') return 'ScrapeWebsiteTool()';
          if (tool === 'duckduckgo_search') return 'duckduckgo_search';
          if (tool === 'yahoo_finance_stock_search') return 'yahoo_finance_stock_search';
          const customName = parseCustomToolFuncName(tool);
          if (customName) return customName;
          return 'None';
        }).filter(tool => tool !== 'None').join(', ');
        if (toolInstances) {
          pyTools = `,\n\t\t\ttools=[${toolInstances}]`;
        }
      }

      let pyContext = '';
      if (t.contextTaskIds && t.contextTaskIds.length > 0) {
        const contextRefs = t.contextTaskIds.map((ctxId: string) => {
          const ctxIndex = tasks.findIndex(ct => ct.id === ctxId);
          return ctxIndex >= 0 ? `self.task_${ctxIndex + 1}()` : null;
        }).filter(Boolean).join(', ');
        if (contextRefs) {
          pyContext = `,\n\t\t\tcontext=[${contextRefs}]`;
        }
      }

      return `\t@task
\tdef ${key}(self) -> Task:
\t\treturn Task(
\t\t\tconfig=self.tasks_config['${key}']${pyTools}${pyContext}
\t\t)`;
    }).join('\n\n');

    let embedderConfig = '';
    const hasLocalAgent = agents.some(a => a.llmProvider === 'ollama' || a.llmProvider === 'lmstudio');
    const crewaiImports = hasLocalAgent ? 'Agent, Crew, Process, Task, LLM' : 'Agent, Crew, Process, Task';
    
    const managerMapping = crew.process === 'hierarchical' && crew.managerAgentId
      ? `,\n\t\t\tmanager_agent=self.${safeKey(agents.find(a => a.id === crew.managerAgentId)?.name || 'manager')}()`
      : '';

    const workerAgents = agents.filter(a => crew.process !== 'hierarchical' || a.id !== crew.managerAgentId);
    const pyAgentList = workerAgents.map(a => `self.${safeKey(a.name)}()`).join(', ');

    if (crew.memory) {
      const hasOllama = agents.some(a => a.llmProvider === 'ollama');
      const hasGemini = agents.some(a => a.llmProvider === 'gemini');
      if (hasOllama) {
        const url = settings.ollama.baseUrl || 'http://localhost:11434';
        embedderConfig = `,\n\t\t\tmemory=True,\n\t\t\tembedder={\n\t\t\t\t"provider": "ollama",\n\t\t\t\t"config": {\n\t\t\t\t\t"model": "nomic-embed-text",\n\t\t\t\t\t"base_url": "${url}"\n\t\t\t\t}\n\t\t\t}`;
      } else if (hasGemini) {
        embedderConfig = `,\n\t\t\tmemory=True,\n\t\t\tembedder={\n\t\t\t\t"provider": "google",\n\t\t\t\t"config": {\n\t\t\t\t\t"model": "models/embedding-001"\n\t\t\t\t}\n\t\t\t}`;
      } else {
        embedderConfig = `,\n\t\t\tmemory=True`;
      }
    } else {
      embedderConfig = `,\n\t\t\tmemory=False`;
    }

    let customToolsCode = '';
    allToolsUsed.forEach((toolId: string) => {
      const custom = customTools.find(ct => ct.id === toolId);
      if (custom && custom.code) {
        customToolsCode += `\n\n${custom.code}\n`;
      }
    });

    if (customToolsCode && !toolsImport.includes('from crewai.tools import tool')) {
      toolsImport += 'from crewai.tools import tool\n';
    }
    toolsImport += customToolsCode;

    return `from crewai import ${crewaiImports}
from crewai.project import CrewBase, agent, crew, task
${toolsImport}
@CrewBase
class ${className}():
\t"""${crew.name} Configured via OpenCrewStudio"""
\tagents_config = 'config/agents.yaml'
\ttasks_config = 'config/tasks.yaml'

${agentMethods}

${taskMethods}

\t@crew
\tdef crew(self) -> Crew:
\t\t"""Creates the ${crew.name} crew"""
\t\treturn Crew(
\t\t\tagents=[${pyAgentList}],
\t\t\ttasks=self.tasks,
\t\t\tprocess=Process.${crew.process}${managerMapping},
\t\t\tverbose=True${embedderConfig}${crew.tracing ? ',\n\t\t\ttracing=True' : ''}
\t\t)
`;
  };

  // Generate main.py
  const generateMainPy = () => {
    const className = crew.name.replace(/[^a-zA-Z0-9]/g, '') + 'Crew';
    return `#!/usr/bin/env python
import sys
from dotenv import load_dotenv
from crew import ${className}

load_dotenv()

def run():
    """
    Kickoff the crew execution.
    """
    inputs = {
        'topic': 'AI agent frameworks development',
        'target_language': 'Turkish'
    }
    print(f"Starting execution of crew: '${crew.name}'...")
    result = ${className}().crew().kickoff(inputs=inputs)
    print("\\n--- Execution Result ---")
    print(result)

if __name__ == "__main__":
    run()
`;
  };

  // Generate requirements.txt
  const generateRequirementsTxt = () => {
    const allToolsUsed = Array.from(new Set([
      ...agents.flatMap(a => a.tools),
      ...tasks.flatMap(t => t.tools)
    ]));

    let packages = '';
    if (allToolsUsed.includes('web_search') || allToolsUsed.includes('web_scrape')) {
      packages += 'crewai-tools>=0.14.0\n';
    }
    if (allToolsUsed.includes('duckduckgo_search')) {
      packages += 'langchain-community>=0.0.30\nduckduckgo-search>=6.0.0\nddgs>=9.14.0\n';
    }
    if (allToolsUsed.includes('yahoo_finance_stock_search')) {
      packages += 'yfinance>=0.2.40\n';
    }

    customTools.forEach(ct => {
      if (allToolsUsed.includes(ct.id) && ct.code) {
        if (ct.code.includes('requests')) {
          packages += 'requests>=2.31.0\n';
        }
        if (ct.code.includes('bs4') || ct.code.includes('BeautifulSoup')) {
          packages += 'beautifulsoup4>=4.12.0\n';
        }
      }
    });

    return `crewai>=0.80.0
${packages}python-dotenv>=1.0.0
`;
  };

  // Generate .env file contents
  const generateEnvContent = (useValues: boolean) => {
    const allProviders = Array.from(new Set(agents.map(a => a.llmProvider)));
    let content = '';

    if (allProviders.includes('openai')) {
      const val = useValues ? settings.openai.apiKey : '';
      content += `OPENAI_API_KEY=${val}\n`;
    }
    if (allProviders.includes('anthropic')) {
      const val = useValues ? settings.anthropic.apiKey : '';
      content += `ANTHROPIC_API_KEY=${val}\n`;
    }
    if (allProviders.includes('gemini')) {
      content += 'GEMINI_API_KEY=\n';
    }
    if (allProviders.includes('groq')) {
      content += 'GROQ_API_KEY=\n';
    }
    if (allProviders.includes('deepseek')) {
      const val = useValues ? settings.deepseek?.apiKey || '' : '';
      content += `DEEPSEEK_API_KEY=${val}\n`;
    }
    if (allProviders.includes('grok')) {
      const val = useValues ? settings.grok?.apiKey || '' : '';
      content += `XAI_API_KEY=${val}\n`;
    }
    if (allProviders.includes('bedrock')) {
      const accessVal = useValues ? settings.bedrock?.awsAccessKeyId || '' : '';
      const secretVal = useValues ? settings.bedrock?.awsSecretAccessKey || '' : '';
      const regionVal = settings.bedrock?.awsRegion || 'us-east-1';
      content += `AWS_ACCESS_KEY_ID=${accessVal}\nAWS_SECRET_ACCESS_KEY=${secretVal}\nAWS_REGION_NAME=${regionVal}\n`;
    }

    const allTools = Array.from(new Set([...agents.flatMap(a => a.tools), ...tasks.flatMap(t => t.tools)]));
    if (allTools.includes('web_search')) {
      const val = useValues ? (settings.serper?.apiKey || '') : '';
      content += `SERPER_API_KEY=${val}\n`;
    }

    if (crew.tracing) {
      content += 'CREWAI_TRACING_ENABLED=true\n';
    } else {
      content += 'CREWAI_TRACING_ENABLED=false\nOTEL_SDK_DISABLED=true\n';
    }

    return content || '# No provider keys required\n';
  };

  // Generate README.md
  const generateReadme = () => {
    const allProviders = Array.from(new Set(agents.map(a => a.llmProvider)));
    
    let keySetup = '';
    if (allProviders.includes('openai')) {
      const key = settings.openai.apiKey ? '[CONFIGURED]' : 'your_openai_key_here';
      keySetup += `OPENAI_API_KEY=${key}\n`;
    }
    if (allProviders.includes('anthropic')) {
      const key = settings.anthropic.apiKey ? '[CONFIGURED]' : 'your_anthropic_key_here';
      keySetup += `ANTHROPIC_API_KEY=${key}\n`;
    }
    if (allProviders.includes('gemini')) keySetup += 'GEMINI_API_KEY=your_gemini_key_here\n';
    if (allProviders.includes('groq')) keySetup += 'GROQ_API_KEY=your_groq_key_here\n';
    if (allProviders.includes('deepseek')) {
      const key = settings.deepseek?.apiKey ? '[CONFIGURED]' : 'your_deepseek_key_here';
      keySetup += `DEEPSEEK_API_KEY=${key}\n`;
    }
    if (allProviders.includes('grok')) {
      const key = settings.grok?.apiKey ? '[CONFIGURED]' : 'your_grok_key_here';
      keySetup += `XAI_API_KEY=${key}\n`;
    }
    if (allProviders.includes('bedrock')) {
      const key = settings.bedrock?.awsAccessKeyId ? '[CONFIGURED]' : 'your_aws_access_key_here';
      keySetup += `AWS_ACCESS_KEY_ID=${key}\nAWS_SECRET_ACCESS_KEY=your_aws_secret_key_here\nAWS_REGION_NAME=${settings.bedrock?.awsRegion || 'us-east-1'}\n`;
    }
    
    const allTools = Array.from(new Set([...agents.flatMap(a => a.tools), ...tasks.flatMap(t => t.tools)]));
    if (allTools.includes('web_search')) {
      const key = settings.serper?.apiKey ? '[CONFIGURED]' : 'your_serper_key_here';
      keySetup += `SERPER_API_KEY=${key}\n`;
    }

    return `# CrewAI Project: ${crew.name}

This project was visually composed and exported using **OpenCrewStudio**.

## Project Layout
- \`src/config/agents.yaml\`: Declarative agent attributes.
- \`src/config/tasks.yaml\`: Declarative task objectives.
- \`src/crew.py\`: Python module stitching agents and tasks together.
- \`src/main.py\`: Runner file passing inputs and kicking off execution.
- \`requirements.txt\`: Project python dependencies list.
- \`.env\`: Configured environment keys.
- \`.env.example\`: Template environment keys.

## Quick Start Setup

1. **Create and Activate Python Virtual Environment**:
   \`\`\`bash
   python -m venv .venv
   source .venv/activate  # On Windows: .venv\\Scripts\\activate
   \`\`\`

2. **Install Dependencies**:
   \`\`\`bash
   pip install -r requirements.txt
   \`\`\`

3. **Configure Environment Keys**:
   A \`.env\` file has been created for you with your settings:
   \`\`\`env
   ${keySetup || '# No provider API keys required.'}
   \`\`\`

4. **Kickoff Crew Run**:
   \`\`\`bash
   python src/main.py
   \`\`\`
`;
  };

  // Map selection to file contents
  const getFileContent = () => {
    switch (selectedFile) {
      case 'src/config/agents.yaml': return generateAgentsYaml();
      case 'src/config/tasks.yaml': return generateTasksYaml();
      case 'src/crew.py': return generateCrewPy();
      case 'src/main.py': return generateMainPy();
      case 'requirements.txt': return generateRequirementsTxt();
      case 'README.md': return generateReadme();
      case '.env': return generateEnvContent(true);
      case '.env.example': return generateEnvContent(false);
      default: return '';
    }
  };

  const handleCopyContent = () => {
    navigator.clipboard.writeText(getFileContent());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Trigger ZIP download using JSZip
  const handleDownloadZip = async () => {
    const zip = new JSZip();

    // Construct folder layout
    zip.file('requirements.txt', generateRequirementsTxt());
    zip.file('README.md', generateReadme());
    zip.file('.env', generateEnvContent(true));
    zip.file('.env.example', generateEnvContent(false));

    // Create src directory files
    const srcDir = zip.folder('src');
    if (srcDir) {
      srcDir.file('crew.py', generateCrewPy());
      srcDir.file('main.py', generateMainPy());

      const configDir = srcDir.folder('config');
      if (configDir) {
        configDir.file('agents.yaml', generateAgentsYaml());
        configDir.file('tasks.yaml', generateTasksYaml());
      }
    }

    // Generate zip binary stream
    const content = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(content);
    link.download = `${crew.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_project.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Directory visual rendering structures
  const fileTree = [
    {
      name: 'src',
      isDir: true,
      children: [
        {
          name: 'config',
          isDir: true,
          children: [
            { name: 'agents.yaml', path: 'src/config/agents.yaml', isCode: false },
            { name: 'tasks.yaml', path: 'src/config/tasks.yaml', isCode: false },
          ]
        },
        { name: 'crew.py', path: 'src/crew.py', isCode: true },
        { name: 'main.py', path: 'src/main.py', isCode: true }
      ]
    },
    { name: 'requirements.txt', path: 'requirements.txt', isCode: false },
    { name: 'README.md', path: 'README.md', isCode: false },
    { name: '.env', path: '.env', isCode: false },
    { name: '.env.example', path: '.env.example', isCode: false }
  ];

  const renderTree = (nodes: any[], depth = 0) => {
    return nodes.map((node) => {
      const paddingLeft = `${depth * 14}px`;
      if (node.isDir) {
        return (
          <div key={node.name} className="space-y-1">
            <div 
              style={{ paddingLeft }}
              className="flex items-center gap-1.5 py-1 text-xs font-semibold text-zinc-300"
            >
              <FolderOpenIcon size={14} className="text-zinc-500" />
              <span>{node.name}</span>
            </div>
            <div className="space-y-0.5">
              {renderTree(node.children, depth + 1)}
            </div>
          </div>
        );
      } else {
        const isSelected = selectedFile === node.path;
        return (
          <button
            key={node.path}
            onClick={() => setSelectedFile(node.path)}
            style={{ paddingLeft: `${depth * 14 + 16}px` }}
            className={`w-full flex items-center gap-1.5 py-1 text-left text-xs font-mono transition-colors ${
              isSelected 
                ? 'bg-emerald-500/10 text-emerald-400 border-r-2 border-r-emerald-500' 
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40'
            }`}
          >
            {node.isCode ? (
              <FileCodeIcon size={13} className={isSelected ? 'text-emerald-400' : 'text-zinc-500'} />
            ) : (
              <FileTextIcon size={13} className={isSelected ? 'text-emerald-400' : 'text-zinc-500'} />
            )}
            <span>{node.name}</span>
          </button>
        );
      }
    });
  };

  return (
    <div className="flex-1 flex overflow-hidden h-full">
      {/* File Tree Left Pane */}
      <div className="w-80 border-r border-zinc-850 flex flex-col bg-zinc-900/10 select-none">
        <div className="p-4 border-b border-zinc-800/80 flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">File Explorer</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {renderTree(fileTree)}
        </div>
      </div>

      {/* Code Viewer Panel */}
      <div className="flex-1 flex flex-col bg-zinc-950 overflow-hidden">
        {/* Editor Title Bar */}
        <div className="p-4 border-b border-zinc-850 flex items-center justify-between select-none">
          <div>
            <h2 className="text-sm font-mono text-zinc-200">{selectedFile}</h2>
            <p className="text-[9px] text-zinc-650 mt-0.5 font-mono">CODE_EXPORT_BUFFER</p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleCopyContent}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-350 text-xs font-semibold transition-all cursor-pointer"
            >
              {copied ? (
                <>
                  <CheckIcon size={14} className="text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <CopyIcon size={14} /> Copy file
                </>
              )}
            </button>
            <button
              onClick={handleDownloadZip}
              disabled={agents.length === 0 || tasks.length === 0}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 text-xs font-bold transition-all cursor-pointer"
            >
              <DownloadIcon size={14} weight="bold" /> Download ZIP Project
            </button>
          </div>
        </div>

        {/* Code Content Editor */}
        <div className="flex-1 p-6 overflow-auto font-mono text-xs text-zinc-300 bg-[#070708] select-text">
          <pre className="leading-relaxed whitespace-pre font-mono tab-size-4">
            {getFileContent()}
          </pre>
        </div>
      </div>
    </div>
  );
}
