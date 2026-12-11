import { useEffect, useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  KeyRound,
  Send,
  Loader2,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
} from 'lucide-react';

interface AiBrainstormPanelProps {
  prompt: string;
  hasLocalResults: boolean;
  sequenceText: string;
}

interface StoredAiConfig {
  baseUrl: string;
  model: string;
  apiKey: string;
}

interface ApiPreset {
  name: string;
  baseUrl: string;
  model: string;
}

const API_PRESETS: ApiPreset[] = [
  { name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
  { name: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { name: '硅基流动', baseUrl: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct' },
  { name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
];

const STORAGE_KEY = 'pattern_lab_ai_config_v1';

const DEFAULT_CONFIG: StoredAiConfig = {
  baseUrl: 'https://openrouter.ai/api/v1',
  model: 'openai/gpt-4o-mini',
  apiKey: '',
};

export function AiBrainstormPanel({
  prompt,
  hasLocalResults,
  sequenceText,
}: AiBrainstormPanelProps) {
  const [copied, setCopied] = useState(false);
  const [showPrompt, setShowPrompt] = useState(!hasLocalResults);
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [config, setConfig] = useState<StoredAiConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(false);
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StoredAiConfig>;
        setConfig({
          baseUrl: parsed.baseUrl || DEFAULT_CONFIG.baseUrl,
          model: parsed.model || DEFAULT_CONFIG.model,
          apiKey: parsed.apiKey || '',
        });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    setAiReply(null);
    setAiError(null);
    setShowPrompt(!hasLocalResults);
  }, [sequenceText, hasLocalResults]);

  const updateConfig = (patch: Partial<StoredAiConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCallAi = async () => {
    if (!config.apiKey.trim()) {
      setShowApiConfig(true);
      setAiError('请先填写你自己的 API Key，或直接点击上方免费复制提示词去网页版 AI 提问。');
      return;
    }

    setLoading(true);
    setAiError(null);
    setAiReply(null);

    try {
      const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: config.model.trim() || 'gpt-4o-mini',
          temperature: 0.7,
          messages: [
            {
              role: 'system',
              content:
                '你是一位严谨又幽默的数学找规律专家。优先给出数学表达式与清晰推导，绝不用拉格朗日硬凑伪规律；转不出数学公式的脑筋急转弯直接用自然语言说明；若确实像随机数列请直接坦诚说明。',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`接口返回 ${response.status}：${errText.slice(0, 180)}`);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content?.trim();
      if (!content) {
        throw new Error('接口未返回有效文本内容');
      }
      setAiReply(content);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('networkerror')) {
        setAiError(
          '浏览器无法直连该接口（常见原因：网络需代理，或该接口禁止网页前端跨域 CORS）。建议换用支持跨域的兼容接口，或直接点击上方「一键复制提示词」免费去网页版 AI 粘贴！'
        );
      } else {
        setAiError(`请求失败：${msg || '请检查 Base URL、模型名与 API Key 是否正确。'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className={`ai-panel ${hasLocalResults ? 'is-secondary' : 'is-featured'}`}>
      <div className="ai-panel-head">
        <div className="ai-panel-title-wrap">
          <span className="ai-icon-wrap">
            <Sparkles size={18} />
          </span>
          <div>
            <h3 className="ai-panel-title">
              {hasLocalResults
                ? '还想看更多奇思妙想？召唤 AI 开脑洞'
                : '本地数学引擎未命中 · 启动 AI 奇思妙想大法'}
            </h3>
            <p className="ai-panel-sub">
              {hasLocalResults
                ? '已自动整理好当前数列与已发现规律，可一键让大模型从冷门数论或脑筋急转弯继续挖。'
                : '如果这是组极偏门的脑洞题，可以零成本复制专属提示词问网页版 AI，或填写支持跨域的兼容 API 原地分析。'}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="ai-collapse-btn"
          onClick={() => setShowPrompt((prev) => !prev)}
        >
          {showPrompt ? '收起提示词' : '展开操作'}
          {showPrompt ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
      </div>

      {showPrompt && (
        <div className="ai-panel-body">
          <div className="ai-actions-row">
            <button
              type="button"
              className="btn-primary-soft"
              onClick={handleCopyPrompt}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? '已复制专属提示词！' : '一键复制提示词（免费）'}
            </button>

            <a
              className="btn-outline-link"
              href="https://chatgpt.com/"
              target="_blank"
              rel="noreferrer"
            >
              去 ChatGPT 粘贴
              <ExternalLink size={14} />
            </a>

            <a
              className="btn-outline-link"
              href="https://gemini.google.com/"
              target="_blank"
              rel="noreferrer"
            >
              去 Gemini 粘贴
              <ExternalLink size={14} />
            </a>

            <button
              type="button"
              className="btn-ghost-key"
              onClick={() => setShowApiConfig((prev) => !prev)}
            >
              <KeyRound size={14} />
              自带 API Key 原地运行
            </button>
          </div>

          <pre className="prompt-preview">{prompt}</pre>

          {showApiConfig && (
            <div className="api-config-box">
              <div className="api-security-note">
                <ShieldCheck size={15} />
                <span>
                  安全提示：仅保存在你自己的浏览器本地，绝不上传 GitHub。需填写允许浏览器跨域（CORS）的 OpenAI 兼容接口。
                </span>
              </div>

              <div className="api-presets-row">
                <span className="api-preset-label">快捷预设：</span>
                {API_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    className="api-preset-chip"
                    onClick={() =>
                      updateConfig({ baseUrl: preset.baseUrl, model: preset.model })
                    }
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <div className="api-fields-grid">
                <label className="api-field">
                  <span>API Base URL（OpenAI 兼容）</span>
                  <input
                    type="text"
                    value={config.baseUrl}
                    onChange={(e) => updateConfig({ baseUrl: e.target.value })}
                    placeholder="https://openrouter.ai/api/v1"
                  />
                </label>

                <label className="api-field">
                  <span>模型名称</span>
                  <input
                    type="text"
                    value={config.model}
                    onChange={(e) => updateConfig({ model: e.target.value })}
                    placeholder="openai/gpt-4o-mini"
                  />
                </label>

                <label className="api-field api-field-full">
                  <span>API Key</span>
                  <input
                    type="password"
                    value={config.apiKey}
                    onChange={(e) => updateConfig({ apiKey: e.target.value })}
                    placeholder="sk-..."
                  />
                </label>
              </div>

              <div className="api-submit-row">
                <button
                  type="button"
                  className="btn-ai-run"
                  onClick={handleCallAi}
                  disabled={loading}
                >
                  {loading ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                  {loading ? '正在施展注意力大法...' : '原地召唤 AI 奇思妙想'}
                </button>
              </div>

              {aiError && <div className="ai-error-box">{aiError}</div>}

              {aiReply && (
                <div className="ai-reply-box">
                  <div className="ai-reply-title">AI 奇思妙想补充分析</div>
                  <div className="ai-reply-content">{aiReply}</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
