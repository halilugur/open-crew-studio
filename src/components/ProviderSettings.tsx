import React, { useState, useEffect } from 'react';
import { 
  KeyIcon, 
  EyeIcon, 
  EyeSlashIcon, 
  CheckIcon, 
  GlobeIcon, 
  InfoIcon, 
  ShieldCheckIcon,
  RobotIcon,
  ArrowClockwiseIcon,
  GearIcon
} from '@phosphor-icons/react';
import type { ProviderSettings } from '../types/studio';

interface ProviderSettingsProps {
  settings: ProviderSettings;
  onSaveSettings: (settings: ProviderSettings) => void;
}

export default function ProviderSettingsView({ settings, onSaveSettings }: ProviderSettingsProps) {
  // Passwords visibility toggle
  const [showOpenAIKey, setShowOpenAIKey] = useState(false);
  const [showAnthropicKey, setShowAnthropicKey] = useState(false);
  const [showSerperKey, setShowSerperKey] = useState(false);
  const [showDeepseekKey, setShowDeepseekKey] = useState(false);
  const [showGrokKey, setShowGrokKey] = useState(false);
  const [showBedrockSecretKey, setShowBedrockSecretKey] = useState(false);

  // Form states
  const [openAIKey, setOpenAIKey] = useState(settings.openai.apiKey);
  const [anthropicKey, setAnthropicKey] = useState(settings.anthropic.apiKey);
  const [ollamaUrl, setOllamaUrl] = useState(settings.ollama.baseUrl);
  const [serperKey, setSerperKey] = useState(settings.serper?.apiKey || '');
  const [deepseekKey, setDeepseekKey] = useState(settings.deepseek?.apiKey || '');
  const [grokKey, setGrokKey] = useState(settings.grok?.apiKey || '');
  const [lmstudioUrl, setLmstudioUrl] = useState(settings.lmstudio?.baseUrl || 'http://localhost:1234');
  const [bedrockAccessKey, setBedrockAccessKey] = useState(settings.bedrock?.awsAccessKeyId || '');
  const [bedrockSecretKey, setBedrockSecretKey] = useState(settings.bedrock?.awsSecretAccessKey || '');
  const [bedrockRegion, setBedrockRegion] = useState(settings.bedrock?.awsRegion || 'us-east-1');

  // OpenAI Model selection state
  const openaiModels = [
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    { value: 'gpt-4o', label: 'GPT-4o' },
    { value: 'custom', label: 'Custom Model ID...' }
  ];
  const isPresetOpenAI = openaiModels.some(m => m.value === settings.openai.defaultModel && m.value !== 'custom');
  const [openaiSelect, setOpenaiSelect] = useState(isPresetOpenAI ? settings.openai.defaultModel : 'custom');
  const [openaiCustomModel, setOpenaiCustomModel] = useState(isPresetOpenAI ? '' : settings.openai.defaultModel);

  // Anthropic Model selection state
  const anthropicModels = [
    { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
    { value: 'claude-3-5-haiku', label: 'Claude 3.5 Haiku' },
    { value: 'custom', label: 'Custom Model ID...' }
  ];
  const isPresetAnthropic = anthropicModels.some(m => m.value === settings.anthropic.defaultModel && m.value !== 'custom');
  const [anthropicSelect, setAnthropicSelect] = useState(isPresetAnthropic ? settings.anthropic.defaultModel : 'custom');
  const [anthropicCustomModel, setAnthropicCustomModel] = useState(isPresetAnthropic ? '' : settings.anthropic.defaultModel);

  // Dynamic Ollama model options
  const [ollamaModels, setOllamaModels] = useState<{ value: string; label: string }[]>(() => {
    return [
      { value: 'placeholder', label: 'Test connection to load models...' },
      { value: 'custom', label: 'Custom Model ID...' }
    ];
  });
  const [ollamaSelect, setOllamaSelect] = useState('custom');
  const [ollamaCustomModel, setOllamaCustomModel] = useState(settings.ollama.defaultModel);

  // DeepSeek Model selection state
  const deepseekModels = [
    { value: 'deepseek-chat', label: 'DeepSeek V3' },
    { value: 'deepseek-reasoner', label: 'DeepSeek R1' },
    { value: 'custom', label: 'Custom Model ID...' }
  ];
  const isPresetDeepseek = deepseekModels.some(m => m.value === settings.deepseek?.defaultModel && m.value !== 'custom');
  const [deepseekSelect, setDeepseekSelect] = useState(isPresetDeepseek ? (settings.deepseek?.defaultModel || 'deepseek-chat') : 'custom');
  const [deepseekCustomModel, setDeepseekCustomModel] = useState(isPresetDeepseek ? '' : (settings.deepseek?.defaultModel || ''));

  // Grok Model selection state
  const grokModels = [
    { value: 'grok-2-1212', label: 'Grok 2' },
    { value: 'grok-beta', label: 'Grok Beta' },
    { value: 'custom', label: 'Custom Model ID...' }
  ];
  const isPresetGrok = grokModels.some(m => m.value === settings.grok?.defaultModel && m.value !== 'custom');
  const [grokSelect, setGrokSelect] = useState(isPresetGrok ? (settings.grok?.defaultModel || 'grok-2-1212') : 'custom');
  const [grokCustomModel, setGrokCustomModel] = useState(isPresetGrok ? '' : (settings.grok?.defaultModel || ''));

  // LM Studio Custom Model selection state
  const [lmstudioCustomModel, setLmstudioCustomModel] = useState(settings.lmstudio?.defaultModel || 'custom');

  // Amazon Bedrock selection state
  const bedrockModels = [
    { value: 'anthropic.claude-3-5-sonnet-20241022-v2:0', label: 'Bedrock Claude 3.5 Sonnet' },
    { value: 'meta.llama3-1-70b-instruct-v1:0', label: 'Bedrock Llama 3.1 70B' },
    { value: 'custom', label: 'Custom Model ID...' }
  ];
  const isPresetBedrock = bedrockModels.some(m => m.value === settings.bedrock?.defaultModel && m.value !== 'custom');
  const [bedrockSelect, setBedrockSelect] = useState(isPresetBedrock ? (settings.bedrock?.defaultModel || 'anthropic.claude-3-5-sonnet-20241022-v2:0') : 'custom');
  const [bedrockCustomModel, setBedrockCustomModel] = useState(isPresetBedrock ? '' : (settings.bedrock?.defaultModel || ''));

  // Success alert indicator
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Connection tag check state
  const [ollamaStatus, setOllamaStatus] = useState<'idle' | 'checking' | 'success' | 'error'>('idle');

  // Load latest settings if they change externally
  useEffect(() => {
    setOpenAIKey(settings.openai.apiKey);
    setAnthropicKey(settings.anthropic.apiKey);
    setOllamaUrl(settings.ollama.baseUrl);
    setSerperKey(settings.serper?.apiKey || '');
    setDeepseekKey(settings.deepseek?.apiKey || '');
    setGrokKey(settings.grok?.apiKey || '');
    setLmstudioUrl(settings.lmstudio?.baseUrl || 'http://localhost:1234');
    setBedrockAccessKey(settings.bedrock?.awsAccessKeyId || '');
    setBedrockSecretKey(settings.bedrock?.awsSecretAccessKey || '');
    setBedrockRegion(settings.bedrock?.awsRegion || 'us-east-1');

    const checkO = openaiModels.some(m => m.value === settings.openai.defaultModel && m.value !== 'custom');
    setOpenaiSelect(checkO ? settings.openai.defaultModel : 'custom');
    setOpenaiCustomModel(checkO ? '' : settings.openai.defaultModel);

    const checkA = anthropicModels.some(m => m.value === settings.anthropic.defaultModel && m.value !== 'custom');
    setAnthropicSelect(checkA ? settings.anthropic.defaultModel : 'custom');
    setAnthropicCustomModel(checkA ? '' : settings.anthropic.defaultModel);

    const checkDS = deepseekModels.some(m => m.value === settings.deepseek?.defaultModel && m.value !== 'custom');
    setDeepseekSelect(checkDS ? (settings.deepseek?.defaultModel || 'deepseek-chat') : 'custom');
    setDeepseekCustomModel(checkDS ? '' : (settings.deepseek?.defaultModel || ''));

    const checkGR = grokModels.some(m => m.value === settings.grok?.defaultModel && m.value !== 'custom');
    setGrokSelect(checkGR ? (settings.grok?.defaultModel || 'grok-2-1212') : 'custom');
    setGrokCustomModel(checkGR ? '' : (settings.grok?.defaultModel || ''));

    setLmstudioCustomModel(settings.lmstudio?.defaultModel || 'custom');

    const checkBR = bedrockModels.some(m => m.value === settings.bedrock?.defaultModel && m.value !== 'custom');
    setBedrockSelect(checkBR ? (settings.bedrock?.defaultModel || 'anthropic.claude-3-5-sonnet-20241022-v2:0') : 'custom');
    setBedrockCustomModel(checkBR ? '' : (settings.bedrock?.defaultModel || ''));

    if (ollamaStatus !== 'success') {
      setOllamaSelect('custom');
      setOllamaCustomModel(settings.ollama.defaultModel);
    }
  }, [settings]);

  const testOllamaConnection = async () => {
    setOllamaStatus('checking');
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch('/api/ollama/tags', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ url: ollamaUrl }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.models)) {
          const fetchedList: { value: string; label: string }[] = data.models.map((m: any) => ({
            value: m.name,
            label: m.name
          }));
          
          setOllamaModels([
            ...fetchedList,
            { value: 'custom', label: 'Custom Model ID...' }
          ]);
          setOllamaStatus('success');

          // Check if current text or model matches one of the fetched ones
          const currentVal = ollamaSelect === 'custom' ? ollamaCustomModel.trim() : ollamaSelect;
          const hasMatch = fetchedList.some(item => item.value === currentVal);
          if (hasMatch) {
            setOllamaSelect(currentVal);
          } else if (fetchedList.length > 0) {
            setOllamaSelect(fetchedList[0].value);
          }
        } else {
          setOllamaStatus('error');
        }
      } else {
        setOllamaStatus('error');
      }
    } catch (err) {
      setOllamaStatus('error');
    }
  };

  // Automatically fetch on mount if URL exists
  useEffect(() => {
    if (settings.ollama.baseUrl) {
      const autoFetch = async () => {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 2000);
          const res = await fetch('/api/ollama/tags', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ url: settings.ollama.baseUrl }),
            signal: controller.signal
          });
          clearTimeout(timeoutId);
          if (res.ok) {
            const data = await res.json();
            if (data && Array.isArray(data.models)) {
              const fetchedList: { value: string; label: string }[] = data.models.map((m: any) => ({
                value: m.name,
                label: m.name
              }));
              setOllamaModels([
                ...fetchedList,
                { value: 'custom', label: 'Custom Model ID...' }
              ]);
              setOllamaStatus('success');
              
              const isMatch = fetchedList.some(item => item.value === settings.ollama.defaultModel);
              if (isMatch) {
                setOllamaSelect(settings.ollama.defaultModel);
              } else {
                setOllamaSelect('custom');
                setOllamaCustomModel(settings.ollama.defaultModel);
              }
              return;
            }
          }
        } catch (e) {
          // silent error
        }
        setOllamaModels([
          { value: 'placeholder', label: 'Test connection to load models...' },
          { value: 'custom', label: 'Custom Model ID...' }
        ]);
        setOllamaSelect('custom');
        setOllamaCustomModel(settings.ollama.defaultModel);
      };
      autoFetch();
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const finalOpenAIModel = openaiSelect === 'custom' ? openaiCustomModel.trim() : openaiSelect;
    const finalAnthropicModel = anthropicSelect === 'custom' ? anthropicCustomModel.trim() : anthropicSelect;
    const finalOllamaModel = ollamaSelect === 'custom' ? ollamaCustomModel.trim() : ollamaSelect;
    const finalDeepseekModel = deepseekSelect === 'custom' ? deepseekCustomModel.trim() : deepseekSelect;
    const finalGrokModel = grokSelect === 'custom' ? grokCustomModel.trim() : grokSelect;
    const finalBedrockModel = bedrockSelect === 'custom' ? bedrockCustomModel.trim() : bedrockSelect;

    onSaveSettings({
      openai: {
        apiKey: openAIKey.trim(),
        defaultModel: finalOpenAIModel || 'gpt-4o-mini'
      },
      anthropic: {
        apiKey: anthropicKey.trim(),
        defaultModel: finalAnthropicModel || 'claude-3-5-sonnet'
      },
      ollama: {
        baseUrl: ollamaUrl.trim() || 'http://localhost:11434',
        defaultModel: finalOllamaModel || 'gemma4:26b-a4b-it-qat',
        models: ollamaModels.filter(m => m.value !== 'placeholder' && m.value !== 'custom').map(m => m.value)
      },
      deepseek: {
        apiKey: deepseekKey.trim(),
        defaultModel: finalDeepseekModel || 'deepseek-chat'
      },
      grok: {
        apiKey: grokKey.trim(),
        defaultModel: finalGrokModel || 'grok-2-1212'
      },
      lmstudio: {
        baseUrl: lmstudioUrl.trim() || 'http://localhost:1234',
        defaultModel: lmstudioCustomModel.trim() || 'custom'
      },
      bedrock: {
        awsAccessKeyId: bedrockAccessKey.trim(),
        awsSecretAccessKey: bedrockSecretKey.trim(),
        awsRegion: bedrockRegion.trim() || 'us-east-1',
        defaultModel: finalBedrockModel || 'anthropic.claude-3-5-sonnet-20241022-v2:0'
      },
      serper: {
        apiKey: serperKey.trim()
      }
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 overflow-y-auto">
      {/* Header section */}
      <div className="p-4 border-b border-zinc-850 flex items-center justify-between select-none">
        <div>
          <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <GearIcon size={16} className="text-emerald-400" />
            LLM Provider Settings
          </h2>
          <p className="text-[10px] text-zinc-500 mt-0.5 font-mono">
            MANAGE_LLM_CONFIG_PERSISTENCE
          </p>
        </div>

        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold transition-all cursor-pointer"
        >
          <CheckIcon size={14} weight="bold" /> Save Config
        </button>
      </div>

      {/* Main Settings Form */}
      <div className="p-8 max-w-4xl space-y-6">
        {savedSuccess && (
          <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-emerald-400 text-xs font-medium flex items-center gap-2 animate-fade-in select-none">
            <ShieldCheckIcon size={18} className="text-emerald-400" />
            Settings saved successfully to browser local storage.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* OpenAI Panel */}
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl flex flex-col space-y-4 hover:border-zinc-800 transition-colors">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-400">
                <RobotIcon size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-200">OpenAI</h3>
                <p className="text-[9px] text-zinc-500 font-mono">api.openai.com</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 flex items-center gap-1">
                  <KeyIcon size={11} /> API Key
                </label>
                <div className="relative">
                  <input
                    type={showOpenAIKey ? 'text' : 'password'}
                    placeholder="sk-..."
                    value={openAIKey}
                    onChange={(e) => setOpenAIKey(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg pl-3 pr-9 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOpenAIKey(!showOpenAIKey)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    {showOpenAIKey ? <EyeSlashIcon size={14} /> : <EyeIcon size={14} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400">Default Model</label>
                <select
                  value={openaiSelect}
                  onChange={(e) => setOpenaiSelect(e.target.value)}
                  className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-2.5 py-2 text-zinc-150 focus:outline-none focus:border-emerald-500/30"
                >
                  {openaiModels.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                {openaiSelect === 'custom' && (
                  <input
                    type="text"
                    placeholder="e.g. gpt-4-turbo"
                    value={openaiCustomModel}
                    onChange={(e) => setOpenaiCustomModel(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30 font-mono mt-1.5"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Anthropic Claude Panel */}
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl flex flex-col space-y-4 hover:border-zinc-800 transition-colors">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                <RobotIcon size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-200">Claude (Anthropic)</h3>
                <p className="text-[9px] text-zinc-500 font-mono">api.anthropic.com</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 flex items-center gap-1">
                  <KeyIcon size={11} /> API Key
                </label>
                <div className="relative">
                  <input
                    type={showAnthropicKey ? 'text' : 'password'}
                    placeholder="sk-ant-..."
                    value={anthropicKey}
                    onChange={(e) => setAnthropicKey(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg pl-3 pr-9 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAnthropicKey(!showAnthropicKey)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    {showAnthropicKey ? <EyeSlashIcon size={14} /> : <EyeIcon size={14} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400">Default Model</label>
                <select
                  value={anthropicSelect}
                  onChange={(e) => setAnthropicSelect(e.target.value)}
                  className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-2.5 py-2 text-zinc-150 focus:outline-none focus:border-emerald-500/30"
                >
                  {anthropicModels.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                {anthropicSelect === 'custom' && (
                  <input
                    type="text"
                    placeholder="e.g. claude-3-opus"
                    value={anthropicCustomModel}
                    onChange={(e) => setAnthropicCustomModel(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/30 font-mono mt-1.5"
                  />
                )}
              </div>
            </div>
          </div>

          {/* DeepSeek Panel */}
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl flex flex-col space-y-4 hover:border-zinc-800 transition-colors">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-550/10 flex items-center justify-center text-emerald-450">
                <RobotIcon size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-200">DeepSeek</h3>
                <p className="text-[9px] text-zinc-500 font-mono">api.deepseek.com</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 flex items-center gap-1">
                  <KeyIcon size={11} /> API Key
                </label>
                <div className="relative">
                  <input
                    type={showDeepseekKey ? 'text' : 'password'}
                    placeholder="sk-..."
                    value={deepseekKey}
                    onChange={(e) => setDeepseekKey(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg pl-3 pr-9 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeepseekKey(!showDeepseekKey)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    {showDeepseekKey ? <EyeSlashIcon size={14} /> : <EyeIcon size={14} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400">Default Model</label>
                <select
                  value={deepseekSelect}
                  onChange={(e) => setDeepseekSelect(e.target.value)}
                  className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-2.5 py-2 text-zinc-150 focus:outline-none focus:border-emerald-500/30"
                >
                  {deepseekModels.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                {deepseekSelect === 'custom' && (
                  <input
                    type="text"
                    placeholder="e.g. deepseek-chat"
                    value={deepseekCustomModel}
                    onChange={(e) => setDeepseekCustomModel(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/30 font-mono mt-1.5"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Grok (xAI) Panel */}
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl flex flex-col space-y-4 hover:border-zinc-800 transition-colors">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-zinc-850 border border-zinc-750 flex items-center justify-center text-zinc-100">
                <RobotIcon size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-200">Grok (xAI)</h3>
                <p className="text-[9px] text-zinc-500 font-mono">api.x.ai</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 flex items-center gap-1">
                  <KeyIcon size={11} /> API Key
                </label>
                <div className="relative">
                  <input
                    type={showGrokKey ? 'text' : 'password'}
                    placeholder="xai-..."
                    value={grokKey}
                    onChange={(e) => setGrokKey(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg pl-3 pr-9 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowGrokKey(!showGrokKey)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    {showGrokKey ? <EyeSlashIcon size={14} /> : <EyeIcon size={14} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400">Default Model</label>
                <select
                  value={grokSelect}
                  onChange={(e) => setGrokSelect(e.target.value)}
                  className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-2.5 py-2 text-zinc-150 focus:outline-none focus:border-emerald-500/30"
                >
                  {grokModels.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                {grokSelect === 'custom' && (
                  <input
                    type="text"
                    placeholder="e.g. grok-2"
                    value={grokCustomModel}
                    onChange={(e) => setGrokCustomModel(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/30 font-mono mt-1.5"
                  />
                )}
              </div>
            </div>
          </div>

          {/* LM Studio Local Panel */}
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl flex flex-col space-y-4 hover:border-zinc-800 transition-colors">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-500/10 flex items-center justify-center text-teal-400">
                <GlobeIcon size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-200">LM Studio (Local)</h3>
                <p className="text-[9px] text-zinc-500 font-mono">Self-Hosted / OpenAI Compatible</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400">Base URL Endpoint</label>
                <input
                  type="text"
                  placeholder="http://localhost:1234"
                  value={lmstudioUrl}
                  onChange={(e) => setLmstudioUrl(e.target.value)}
                  className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400">Custom Model ID</label>
                <input
                  type="text"
                  placeholder="e.g. meta-llama-3-8b-instruct"
                  value={lmstudioCustomModel}
                  onChange={(e) => setLmstudioCustomModel(e.target.value)}
                  className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/30 font-mono"
                />
                <p className="text-[9px] text-zinc-600 mt-1">
                  Ensure the model is loaded in LM Studio first.
                </p>
              </div>
            </div>
          </div>

          {/* Amazon Bedrock Panel */}
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl flex flex-col space-y-4 hover:border-zinc-800 transition-colors">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-400">
                <RobotIcon size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-200">Amazon Bedrock (AWS)</h3>
                <p className="text-[9px] text-zinc-500 font-mono">aws.amazon.com/bedrock</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400">AWS Access Key ID</label>
                <input
                  type="text"
                  placeholder="AKIA..."
                  value={bedrockAccessKey}
                  onChange={(e) => setBedrockAccessKey(e.target.value)}
                  className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400">AWS Secret Access Key</label>
                <div className="relative">
                  <input
                    type={showBedrockSecretKey ? 'text' : 'password'}
                    placeholder="Secret Key..."
                    value={bedrockSecretKey}
                    onChange={(e) => setBedrockSecretKey(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg pl-3 pr-9 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowBedrockSecretKey(!showBedrockSecretKey)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    {showBedrockSecretKey ? <EyeSlashIcon size={14} /> : <EyeIcon size={14} />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-zinc-400">AWS Region</label>
                  <input
                    type="text"
                    placeholder="us-east-1"
                    value={bedrockRegion}
                    onChange={(e) => setBedrockRegion(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 focus:outline-none focus:border-emerald-500/30 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-zinc-400">Default Model</label>
                  <select
                    value={bedrockSelect}
                    onChange={(e) => setBedrockSelect(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-2.5 py-2 text-zinc-150 focus:outline-none focus:border-emerald-500/30"
                  >
                    {bedrockModels.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              {bedrockSelect === 'custom' && (
                <input
                  type="text"
                  placeholder="e.g. anthropic.claude-3-5-sonnet-20241022-v2:0"
                  value={bedrockCustomModel}
                  onChange={(e) => setBedrockCustomModel(e.target.value)}
                  className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30 font-mono mt-1.5"
                />
              )}
            </div>
          </div>

          {/* Ollama Local Panel */}
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl flex flex-col space-y-4 hover:border-zinc-800 transition-colors">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <GlobeIcon size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-200">Ollama (Local)</h3>
                <p className="text-[9px] text-zinc-500 font-mono">Self-Hosted</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 flex items-center justify-between">
                  <span>Base URL Endpoint</span>
                  <button
                    type="button"
                    onClick={testOllamaConnection}
                    disabled={ollamaStatus === 'checking'}
                    className="text-[9px] text-emerald-400 hover:text-emerald-300 font-mono flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                  >
                    <ArrowClockwiseIcon size={8} className={ollamaStatus === 'checking' ? 'animate-spin' : ''} />
                    Test Url
                  </button>
                </label>
                <div>
                  <input
                    type="text"
                    placeholder="http://localhost:11434"
                    value={ollamaUrl}
                    onChange={(e) => {
                      setOllamaUrl(e.target.value);
                      setOllamaStatus('idle');
                      setOllamaModels([
                        { value: 'placeholder', label: 'Test connection to load models...' },
                        { value: 'custom', label: 'Custom Model ID...' }
                      ]);
                      setOllamaSelect('custom');
                    }}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30 font-mono"
                  />
                  {ollamaStatus === 'success' && (
                    <span className="text-[9px] text-emerald-400 font-mono mt-1 block">✓ Server is online & reachable</span>
                  )}
                  {ollamaStatus === 'error' && (
                    <span className="text-[9px] text-rose-400 font-mono mt-1 block">✗ Connection failed. Check CORS / service status</span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400">Default Model</label>
                <select
                  value={ollamaSelect}
                  onChange={(e) => setOllamaSelect(e.target.value)}
                  className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-2.5 py-2 text-zinc-150 focus:outline-none focus:border-emerald-500/30"
                >
                  {ollamaModels.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                {ollamaSelect === 'custom' && (
                  <input
                    type="text"
                    placeholder="e.g. gemma4:26b-a4b-it-qat"
                    value={ollamaCustomModel}
                    onChange={(e) => setOllamaCustomModel(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-150 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/30 font-mono mt-1.5"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Serper API Panel */}
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl flex flex-col space-y-4 hover:border-zinc-800 transition-colors">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400">
                <GlobeIcon size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-200">Serper API (Google Search)</h3>
                <p className="text-[9px] text-zinc-500 font-mono">google.serper.dev</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 flex items-center gap-1">
                  <KeyIcon size={11} /> API Key
                </label>
                <div className="relative">
                  <input
                    type={showSerperKey ? 'text' : 'password'}
                    placeholder="Serper API Key..."
                    value={serperKey}
                    onChange={(e) => setSerperKey(e.target.value)}
                    className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-lg pl-3 pr-9 py-2 text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSerperKey(!showSerperKey)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    {showSerperKey ? <EyeSlashIcon size={14} /> : <EyeIcon size={14} />}
                  </button>
                </div>
              </div>
              
              <div className="p-3 bg-zinc-900/40 border border-zinc-850 rounded-xl">
                <p className="text-[9px] text-zinc-400 leading-normal">
                  Used by the <strong className="font-semibold text-zinc-300">SerperDevTool</strong> for performing Google web searches. Register for a free account at <a href="https://serper.dev" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">serper.dev</a>.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Informative Hint Banner */}
        <div className="p-4 bg-zinc-900/30 border border-zinc-850 rounded-2xl flex items-start gap-3 select-none">
          <InfoIcon size={16} className="text-zinc-500 mt-0.5 shrink-0" />
          <div className="text-[11px] text-zinc-400 leading-relaxed space-y-1">
            <p className="font-bold text-zinc-300">How these settings are used:</p>
            <p>1. When building agents, the chosen defaults here will serve as templates when initializing models.</p>
            <p>2. During <strong className="font-semibold text-zinc-300">Export Code</strong>, the project `.env` file will be generated containing these API keys automatically.</p>
            <p>3. The generated Python files will refer to the custom Ollama/LM Studio local Base URLs configured above for offline workflows.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
