import type { ViteDevServer } from 'vite';
import fs from 'fs';
import path from 'path';
import { spawn, execSync, exec } from 'child_process';

const YFINANCE_CODE = `import sys
import yfinance as yf

def yahoo_finance_stock_search(ticker: str) -> str:
    try:
        symbol = ticker.strip().upper()
        if len(symbol) <= 5 and not symbol.endswith('.IS') and not '.' in symbol:
            symbol = f"{symbol}.IS"
        stock = yf.Ticker(symbol)
        info = stock.info
        hist = stock.history(period="1mo")
        if hist.empty:
            stock = yf.Ticker(ticker.strip().upper())
            info = stock.info
            hist = stock.history(period="1mo")
        ytd_hist = stock.history(period="ytd")
        if ytd_hist.empty:
            ytd_hist = stock.history(period="1y")
        current_price = info.get('regularMarketPrice') or info.get('currentPrice')
        if not current_price and not hist.empty:
            current_price = hist['Close'].iloc[-1]
        currency = info.get('currency', 'TRY')
        summary = f"Stock Symbol: {symbol}\\n"
        if current_price:
            summary += f"Current Price: {current_price:.2f} {currency}\\n"
        else:
            summary += "Current Price: Data Not Available\\n"
        if not hist.empty:
            closes = hist['Close']
            last_price = closes.iloc[-1]
            if len(closes) > 1:
                prev_day = closes.iloc[-2]
                change_1d = last_price - prev_day
                pct_1d = (change_1d / prev_day) * 100
                summary += f"1-Day Change: {change_1d:+.2f} {currency} ({pct_1d:+.2f}%)\\n"
            if len(closes) > 5:
                prev_week = closes.iloc[-5]
                change_1w = last_price - prev_week
                pct_1w = (change_1w / prev_week) * 100
                summary += f"1-Week Change: {change_1w:+.2f} {currency} ({pct_1w:+.2f}%)\\n"
            if len(closes) > 20:
                prev_month = closes.iloc[0]
                change_1m = last_price - prev_month
                pct_1m = (change_1m / prev_month) * 100
                summary += f"1-Month Change: {change_1m:+.2f} {currency} ({pct_1m:+.2f}%)\\n"
            else:
                prev_month = closes.iloc[0]
                change_1m = last_price - prev_month
                pct_1m = (change_1m / prev_month) * 100
                summary += f"1-Month Change: {change_1m:+.2f} {currency} ({pct_1m:+.2f}%)\\n"
        if not ytd_hist.empty:
            ytd_max = ytd_hist['High'].max()
            ytd_min = ytd_hist['Low'].min()
            summary += f"Current Year Max Price: {ytd_max:.2f} {currency}\\n"
            summary += f"Current Year Min Price: {ytd_min:.2f} {currency}\\n"
        elif info.get('fiftyTwoWeekHigh'):
            summary += f"52-Week Max Price: {info.get('fiftyTwoWeekHigh'):.2f} {currency}\\n"
            summary += f"52-Week Min Price: {info.get('fiftyTwoWeekLow'):.2f} {currency}\\n"
        summary += f"Company Name: {info.get('longName', 'N/A')}\\n"
        summary += f"Market Cap: {info.get('marketCap', 'N/A')}\\n"
        summary += f"PE Ratio: {info.get('trailingPE', 'N/A')}\\n"
        summary += f"Volume: {info.get('volume', 'N/A')}\\n"
        return summary
    except Exception as e:
        return f"Error retrieving Yahoo Finance data for ticker '{ticker}': {str(e)}"

if __name__ == '__main__':
    ticker_arg = sys.argv[1]
    res = yahoo_finance_stock_search(ticker_arg)
    print(res)
`;

const DDG_CODE = `import sys
from duckduckgo_search import DDGS

def search_ddg(query: str):
    try:
        with DDGS() as ddgs:
            results = list(ddgs.text(query, max_results=5))
            if not results:
                return "No search results found."
            output = []
            for r in results:
                output.append(f"Title: {r.get('title')}\\nURL: {r.get('href')}\\nSnippet: {r.get('body')}\\n---")
            return "\\n".join(output)
    except Exception as e:
        return f"Search error: {str(e)}"

if __name__ == '__main__':
    query_arg = sys.argv[1]
    print(search_ddg(query_arg))
`;

function runPythonCode(scriptName: string, scriptContent: string, arg: string): Promise<string> {
  return new Promise((resolve) => {
    const runDir = path.join(process.cwd(), 'temp_run');
    if (!fs.existsSync(runDir)) {
      fs.mkdirSync(runDir, { recursive: true });
    }
    const scriptPath = path.join(runDir, scriptName);
    fs.writeFileSync(scriptPath, scriptContent);

    const isWin = process.platform === 'win32';
    const pythonExe = isWin
      ? path.join(runDir, '.venv', 'Scripts', 'python.exe')
      : path.join(runDir, '.venv', 'bin', 'python');

    const escapedArg = arg.replace(/"/g, '\\"');
    exec(`"${pythonExe}" "${scriptPath}" "${escapedArg}"`, (error, stdout, stderr) => {
      if (error) {
        console.error(`[Search Tool Error]`, error, stderr);
        resolve('');
      } else {
        resolve(stdout.trim());
      }
    });
  });
}

const safeKey = (str: string) => {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
};

const getSupportedPythonCommand = (): string => {
  const candidates = ['python3.13', 'python3.12', 'python3.11', 'python3.10', 'python3', 'python'];
  for (const cmd of candidates) {
    try {
      const versionOutput = execSync(`${cmd} -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"`, { stdio: ['pipe', 'pipe', 'ignore'] }).toString().trim();
      const [major, minor] = versionOutput.split('.').map(Number);
      if (major === 3 && minor >= 10 && minor < 14) {
        return cmd;
      }
    } catch (e) {
      // try next
    }
  }
  return 'python3';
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

const generateAgentsYaml = (agents: any[], crewMemory?: boolean) => {
  if (agents.length === 0) return '# No agents configured.\n';
  return agents.map(a => {
    const agentMemory = crewMemory !== false ? a.memory : false;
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

const generateTasksYaml = (agents: any[], tasks: any[]) => {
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

const generateCrewPy = (agents: any[], tasks: any[], crew: any, settings: any, customTools: any[] = []) => {
  const className = crew.name.replace(/[^a-zA-Z0-9]/g, '') + 'Crew';
  const allToolsUsed = Array.from(new Set([
    ...agents.flatMap((a: any) => a.tools),
    ...tasks.flatMap((t: any) => t.tools)
  ]));

  const parseCustomToolFuncName = (toolId: string) => {
    const custom = customTools.find((ct: any) => ct.id === toolId);
    if (custom) {
      const match = custom.code?.match(/def\s+([a-zA-Z0-9_]+)\s*\(/);
      return match ? match[1] : custom.id;
    }
    return null;
  };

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

  const agentMethods = agents.map((a: any) => {
    const key = safeKey(a.name);
    let pyTools = '';
    if (a.tools.length > 0) {
      const toolInstances = a.tools.map((t: any) => {
        if (t === 'web_search') return 'SerperDevTool()';
        if (t === 'web_scrape') return 'ScrapeWebsiteTool()';
        if (t === 'duckduckgo_search') return 'duckduckgo_search';
        if (t === 'yahoo_finance_stock_search') return 'yahoo_finance_stock_search';
        const customName = parseCustomToolFuncName(t);
        if (customName) return customName;
        return 'None';
      }).filter((t: any) => t !== 'None').join(', ');
      if (toolInstances) {
        pyTools = `,\n\t\t\ttools=[${toolInstances}]`;
      }
    }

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

  const taskMethods = tasks.map((t: any, index: number) => {
    const key = `task_${index + 1}`;
    let pyTools = '';
    if (t.tools.length > 0) {
      const toolInstances = t.tools.map((tool: any) => {
        if (tool === 'web_search') return 'SerperDevTool()';
        if (tool === 'web_scrape') return 'ScrapeWebsiteTool()';
        if (tool === 'duckduckgo_search') return 'duckduckgo_search';
        if (tool === 'yahoo_finance_stock_search') return 'yahoo_finance_stock_search';
        const customName = parseCustomToolFuncName(tool);
        if (customName) return customName;
        return 'None';
      }).filter((tool: any) => tool !== 'None').join(', ');
      if (toolInstances) {
        pyTools = `,\n\t\t\ttools=[${toolInstances}]`;
      }
    }

    let pyContext = '';
    if (t.contextTaskIds && t.contextTaskIds.length > 0) {
      const contextRefs = t.contextTaskIds.map((ctxId: string) => {
        const ctxIndex = tasks.findIndex((ct: any) => ct.id === ctxId);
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

  const managerMapping = crew.process === 'hierarchical' && crew.managerAgentId
    ? `,\n\t\t\tmanager_agent=self.${safeKey(agents.find((a: any) => a.id === crew.managerAgentId)?.name || 'manager')}()`
    : '';

  const workerAgents = agents.filter((a: any) => crew.process !== 'hierarchical' || a.id !== crew.managerAgentId);
  const pyAgentList = workerAgents.map((a: any) => `self.${safeKey(a.name)}()`).join(', ');

  const hasLocalAgent = agents.some((a: any) => a.llmProvider === 'ollama' || a.llmProvider === 'lmstudio');
  const crewaiImports = hasLocalAgent ? 'Agent, Crew, Process, Task, LLM' : 'Agent, Crew, Process, Task';

  let embedderConfig = '';
  if (crew.memory) {
    const hasOllama = agents.some((a: any) => a.llmProvider === 'ollama');
    const hasGemini = agents.some((a: any) => a.llmProvider === 'gemini');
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
    const custom = customTools.find((ct: any) => ct.id === toolId);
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
\t"""${crew.name} Configured via Visual Open Studio"""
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

const generateMainPy = (crew: any, inputs?: any) => {
  const className = crew.name.replace(/[^a-zA-Z0-9]/g, '') + 'Crew';
  const pyInputs = inputs ? JSON.stringify(inputs, null, 8) : `{\n        'topic': 'AI agent frameworks development',\n        'target_language': 'Turkish'\n    }`;
  return `#!/usr/bin/env python
import sys
from dotenv import load_dotenv
from crew import ${className}

load_dotenv()

def run():
    """
    Kickoff the crew execution.
    """
    inputs = ${pyInputs}
    print(f"Starting execution of crew: '${crew.name}'...")
    result = ${className}().crew().kickoff(inputs=inputs)
    print("\\n--- Execution Result ---")
    print(result)

if __name__ == "__main__":
    run()
`;
};

const generateRequirementsTxt = (agents: any[], tasks: any[], customTools: any[] = []) => {
  const allToolsUsed = Array.from(new Set([
    ...agents.flatMap((a: any) => a.tools),
    ...tasks.flatMap((t: any) => t.tools)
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

  customTools.forEach((ct: any) => {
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

const generateEnvContent = (agents: any[], tasks: any[], settings: any, crew?: any) => {
  const allProviders = Array.from(new Set(agents.map((a: any) => a.llmProvider)));
  let content = '';

  if (allProviders.includes('openai')) {
    content += `OPENAI_API_KEY=${settings.openai.apiKey}\n`;
  }
  if (allProviders.includes('anthropic')) {
    content += `ANTHROPIC_API_KEY=${settings.anthropic.apiKey}\n`;
  }
  if (allProviders.includes('gemini')) {
    content += 'GEMINI_API_KEY=\n';
  }
  if (allProviders.includes('groq')) {
    content += 'GROQ_API_KEY=\n';
  }
  if (allProviders.includes('deepseek')) {
    content += `DEEPSEEK_API_KEY=${settings.deepseek?.apiKey || ''}\n`;
  }
  if (allProviders.includes('grok')) {
    content += `XAI_API_KEY=${settings.grok?.apiKey || ''}\n`;
  }
  if (allProviders.includes('bedrock')) {
    content += `AWS_ACCESS_KEY_ID=${settings.bedrock?.awsAccessKeyId || ''}\nAWS_SECRET_ACCESS_KEY=${settings.bedrock?.awsSecretAccessKey || ''}\nAWS_REGION_NAME=${settings.bedrock?.awsRegion || 'us-east-1'}\n`;
  }

  const allTools = Array.from(new Set([...agents.flatMap((a: any) => a.tools), ...tasks.flatMap((t: any) => t.tools)]));
  if (allTools.includes('web_search')) {
    content += `SERPER_API_KEY=${settings.serper?.apiKey || ''}\n`;
  }

  if (crew && crew.tracing) {
    content += 'CREWAI_TRACING_ENABLED=true\n';
  } else {
    content += 'CREWAI_TRACING_ENABLED=false\nOTEL_SDK_DISABLED=true\n';
  }

  return content || '# No keys required\n';
};

function runCommand(command: string, args: string[], cwd: string, sendLog: (type: any, msg: string) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, shell: true });
    
    child.stdout.on('data', (data) => {
      sendLog('stdout', data.toString());
    });
    
    child.stderr.on('data', (data) => {
      sendLog('stderr', data.toString());
    });

    child.on('error', (err) => {
      reject(err);
    });
    
    child.on('close', (code) => {
      if (code === 0 || code === null) {
        resolve();
      } else {
        reject(new Error(`Command ${command} failed with exit code ${code}`));
      }
    });
  });
}

let activeProcess: any = null;

export function agentRunnerPlugin() {
  return {
    name: 'vite-plugin-agent-runner',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url === '/api/ollama/tags' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => {
            body += chunk;
          });
          req.on('end', async () => {
            try {
              const data = JSON.parse(body);
              const ollamaUrl = data.url || 'http://localhost:11434';
              
              const fetchRes = await fetch(`${ollamaUrl}/api/tags`);
              if (fetchRes.ok) {
                const tagData = await fetchRes.json();
                res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
                res.end(JSON.stringify(tagData));
              } else {
                res.writeHead(fetchRes.status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
                res.end(JSON.stringify({ error: `Ollama returned status ${fetchRes.status}` }));
              }
            } catch (err: any) {
              res.writeHead(500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
              res.end(JSON.stringify({ error: err.message || 'Failed to reach Ollama' }));
            }
          });
          return;
        }

        if (req.url === '/api/chat' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => {
            body += chunk;
          });
          req.on('end', async () => {
            try {
              const data = JSON.parse(body);
              const ollamaUrl = data.baseUrl || 'http://localhost:11434';
              const messages = data.messages || [];
              const model = data.model || 'translategemma:latest';
              const agentTools = data.agentTools || [];

              let contextInfo = '';

              const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop();
              if (lastUserMessage && lastUserMessage.content) {
                const queryText = lastUserMessage.content;

                if (agentTools.includes('yahoo_finance_stock_search')) {
                  const stopWords = new Set([
                    'USD', 'TRY', 'EUR', 'BIST', 'NYSE', 'NASDAQ', 'BORS', 'BORSA', 'HİSSE', 'HISSE', 'HISSESI', 'HİSSESİ',
                    'FİYAT', 'FIYAT', 'NEDİR', 'NEDIR', 'ANALIZ', 'ANALİZ', 'STOCK', 'PRICE', 'YEAR', 'WEEK', 'MONTH', 'DAY',
                    'INFO', 'SHOW', 'GET', 'FIND', 'THE', 'AND', 'FOR', 'HOW', 'WHAT', 'WHO', 'WHY', 'WHEN', 'WHICH', 'WHERE',
                    'BU', 'SU', 'O', 'NE', 'NEDIR', 'NASIL', 'NEDEN', 'KIM', 'NERE', 'HANGI', 'MI', 'MU', 'MISIN', 'MUSUN',
                    'BIZ', 'SIZ', 'ONLAR', 'BEN', 'SEN', 'ILE', 'VE', 'VEYA', 'YAHUT', 'DE', 'DA', 'KI', 'ISE', 'MIYIZ', 'MUYUZ',
                    'GUN', 'GUNLUK', 'HAFTA', 'HAFTALIK', 'AY', 'AYLIK', 'YIL', 'YILLIK', 'MIN', 'MAX', 'EN', 'AZ', 'COK', 'FAZLA',
                    'DUSUK', 'YUKSEK', 'STOCK', 'STOCKS', 'CHART', 'GRAPH', 'PRICE', 'PRICES', 'QUOTE', 'QUOTES', 'TICKER',
                    'BIST100', 'BIST30', 'XU100', 'VERI', 'VERİ', 'BILGI', 'BİLGİ', 'DETAY', 'DETAYI', 'SON', 'DURUM', 'DURUMU',
                    'ALINIR', 'SATILIR', 'AL', 'SAT', 'YAZ', 'KOD', 'KODU', 'GRAFIK', 'GRAFİK', 'YORUM', 'YORUMU', 'GÜNCEL', 'GUNCEL',
                    'RAPOR', 'RAPORU', 'TL', 'DOLAR', 'EURO'
                  ]);

                  const words = queryText.split(/[^a-zA-Z0-9İıŞşÇçĞğÜüÖö.]+/);
                  const potentialTickers = words
                    .map((w: string) => w.trim().toUpperCase())
                    .filter((w: string) => {
                      if (w.length < 3 || w.length > 6) return false;
                      if (!/^[A-Z0-9.]+$/.test(w)) return false;
                      if (/^\d+$/.test(w)) return false;
                      return !stopWords.has(w);
                    });

                  const uniqueTickers: string[] = Array.from(new Set(potentialTickers)) as string[];
                  if (uniqueTickers.length > 0) {
                    for (const ticker of uniqueTickers) {
                      const stockData = await runPythonCode('yahoo_finance_search.py', YFINANCE_CODE, ticker);
                      if (stockData && !stockData.includes('Error retrieving')) {
                        contextInfo += `\n[Real-time Stock Data for ${ticker}]:\n${stockData}\n`;
                      }
                    }
                  }
                }

                if (agentTools.includes('duckduckgo_search') && !contextInfo) {
                  const ddgData = await runPythonCode('duckduckgo_search.py', DDG_CODE, queryText);
                  if (ddgData && !ddgData.includes('Search error')) {
                    contextInfo += `\n[Real-time Search Results for query "${queryText}"]:\n${ddgData}\n`;
                  }
                }
              }

              if (contextInfo) {
                const systemMsg = messages.find((m: any) => m.role === 'system');
                if (systemMsg) {
                  systemMsg.content += `\n\nUse the following real-time data to answer the user's query:\n${contextInfo}`;
                } else {
                  messages.unshift({
                    role: 'system',
                    content: `Use the following real-time data to answer the user's query:\n${contextInfo}`
                  });
                }
              }

              const fetchRes = await fetch(`${ollamaUrl}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ model, messages, stream: true })
              });

              if (!fetchRes.ok || !fetchRes.body) {
                res.writeHead(fetchRes.status || 500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
                res.end(JSON.stringify({ error: `Ollama returned status ${fetchRes.status}` }));
                return;
              }

              res.writeHead(200, {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'Access-Control-Allow-Origin': '*'
              });

              const reader = fetchRes.body.getReader();
              const decoder = new TextDecoder();
              let buffer = '';

              const processStream = async () => {
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) {
                    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
                    res.end();
                    break;
                  }
                  buffer += decoder.decode(value, { stream: true });
                  const lines = buffer.split('\n');
                  buffer = lines.pop() || '';
                  for (const line of lines) {
                    if (line.trim()) {
                      try {
                        const parsed = JSON.parse(line);
                        const token = parsed.message?.content || '';
                        const isDone = parsed.done || false;
                        res.write(`data: ${JSON.stringify({ token, done: isDone })}\n\n`);
                      } catch (e) {
                        // Skip malformed JSON lines
                      }
                    }
                  }
                }
              };

              processStream().catch(() => {
                try { res.end(); } catch (_) {}
              });

              req.on('close', () => {
                try { reader.cancel(); } catch (_) {}
              });
            } catch (err: any) {
              res.writeHead(500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
              res.end(JSON.stringify({ error: err.message || 'Chat proxy failed' }));
            }
          });
          return;
        }
        if (req.url === '/api/run' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => {
            body += chunk;
          });
          req.on('end', async () => {
            try {
              const data = JSON.parse(body);
              res.writeHead(200, {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'Access-Control-Allow-Origin': '*'
              });

              const sendLog = (type: 'info' | 'stdout' | 'stderr' | 'exit', message: string) => {
                res.write(`data: ${JSON.stringify({ type, message })}\n\n`);
              };

              sendLog('info', '[System] Preparing local execution workspace...');
              
              const runDir = path.join(process.cwd(), 'temp_run');
              if (!fs.existsSync(runDir)) {
                fs.mkdirSync(runDir, { recursive: true });
              }
              
              const srcDir = path.join(runDir, 'src');
              const configDir = path.join(srcDir, 'config');
              fs.mkdirSync(configDir, { recursive: true });

              const { agents: rawAgents, tasks, crew, settings, inputs, customTools = [] } = data;
              
              // If crew process is hierarchical, the manager agent must not have tools
              const agents = rawAgents.map((a: any) => {
                const isManager = crew.process === 'hierarchical' && crew.managerAgentId === a.id;
                return isManager ? { ...a, tools: [] } : a;
              });
              
              // Check if requirements changed
              const newRequirements = generateRequirementsTxt(agents, tasks, customTools);
              const requirementsPath = path.join(runDir, 'requirements.txt');
              let requirementsChanged = true;
              if (fs.existsSync(requirementsPath)) {
                const existingReqs = fs.readFileSync(requirementsPath, 'utf-8');
                if (existingReqs.trim() === newRequirements.trim()) {
                  requirementsChanged = false;
                }
              }
              
              fs.writeFileSync(requirementsPath, newRequirements);
              fs.writeFileSync(path.join(runDir, 'README.md'), 'Automated Local Workspace');
              fs.writeFileSync(path.join(runDir, '.env'), generateEnvContent(agents, tasks, settings, crew));
              fs.writeFileSync(path.join(srcDir, 'crew.py'), generateCrewPy(agents, tasks, crew, settings, customTools));
              fs.writeFileSync(path.join(srcDir, 'main.py'), generateMainPy(crew, inputs));
              fs.writeFileSync(path.join(configDir, 'agents.yaml'), generateAgentsYaml(agents, crew.memory));
              fs.writeFileSync(path.join(configDir, 'tasks.yaml'), generateTasksYaml(agents, tasks));

              sendLog('info', '[System] Temporary project files generated successfully.');

              const isWin = process.platform === 'win32';
              const venvPath = path.join(runDir, '.venv');
              const pythonExe = isWin ? path.join(venvPath, 'Scripts', 'python.exe') : path.join(venvPath, 'bin', 'python');
              const pipExe = isWin ? path.join(venvPath, 'Scripts', 'pip.exe') : path.join(venvPath, 'bin', 'pip');

              const pythonCmd = getSupportedPythonCommand();
              sendLog('info', `[System] Using Python executable: ${pythonCmd}`);

              let needsNewVenv = false;
              if (fs.existsSync(venvPath)) {
                try {
                  const currentVenvVersion = execSync(`"${pythonExe}" -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"`, { stdio: ['pipe', 'pipe', 'ignore'] }).toString().trim();
                  const [major, minor] = currentVenvVersion.split('.').map(Number);
                  if (major !== 3 || minor < 10 || minor >= 14) {
                    needsNewVenv = true;
                  }
                } catch (e) {
                  needsNewVenv = true;
                }
              }

              if (needsNewVenv) {
                sendLog('info', '[System] Re-creating virtual environment to resolve Python version mismatch...');
                fs.rmSync(venvPath, { recursive: true, force: true });
              }

              if (!fs.existsSync(venvPath)) {
                sendLog('info', `[System] Creating python virtual environment (.venv) using ${pythonCmd}...`);
                await runCommand(pythonCmd, ['-m', 'venv', '.venv'], runDir, sendLog);
                // If venv is new, make sure we force pip install
                requirementsChanged = true;
              }

              if (requirementsChanged) {
                sendLog('info', '[System] Synchronizing packages in virtual environment. This may take a moment...');
                await runCommand(pipExe, ['install', '-r', 'requirements.txt'], runDir, sendLog);
              } else {
                sendLog('info', '[System] Dependencies up to date. Skipping package synchronization.');
              }

              sendLog('info', '[System] Running CrewAI agents local execution...');

              activeProcess = spawn(pythonExe, ['src/main.py'], { cwd: runDir });
              
              activeProcess.stdout.on('data', (chunk: any) => {
                sendLog('stdout', chunk.toString());
              });

              activeProcess.stderr.on('data', (chunk: any) => {
                sendLog('stderr', chunk.toString());
              });

              activeProcess.on('error', (err: any) => {
                sendLog('stderr', `[Error] Failed to start execution process: ${err.message}`);
              });

              activeProcess.on('close', (code: any) => {
                sendLog('exit', `[System] Crew execution completed with exit code ${code}.`);
                activeProcess = null;
                res.end();
              });

            } catch (err: any) {
              res.write(`data: ${JSON.stringify({ type: 'stderr', message: `[System Error] ${err.message}` })}\n\n`);
              res.write(`data: ${JSON.stringify({ type: 'exit', message: '[System] Stopped due to startup error.' })}\n\n`);
              res.end();
            }
          });
          return;
        }

        if (req.url === '/api/run/stop' && req.method === 'POST') {
          if (activeProcess) {
            activeProcess.kill('SIGTERM');
            activeProcess = null;
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ message: 'Execution cancelled.' }));
          } else {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ message: 'No active process running.' }));
          }
          return;
        }

        next();
      });
    }
  };
}
