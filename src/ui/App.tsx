import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Search,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import { analyzeSequence, parseSequenceInput } from '../engine';
import { PatternCard } from './components/PatternCard';
import { TermCalculator } from './components/TermCalculator';
import { AiBrainstormPanel } from './components/AiBrainstormPanel';

const PREDICT_OPTIONS = [3, 5, 10, 20];
const INITIAL_EXAMPLE = '1, 3, 7, 15';

export function App() {
  const [inputText, setInputText] = useState(INITIAL_EXAMPLE);
  const [submittedText, setSubmittedText] = useState(INITIAL_EXAMPLE);
  const [predictCount, setPredictCount] = useState<number>(5);
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);
  const [copiedPredicted, setCopiedPredicted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseSequenceInput(submittedText), [submittedText]);

  const summary = useMemo(() => {
    if (!parsed.ok) return null;
    const rawSummary = analyzeSequence(parsed.rawTokens, {
      predictCount,
      includeFunPatterns: true,
    });
    const verifiedOnly = rawSummary.results.filter(
      (item) => item.confidence === 'verified'
    );
    return {
      ...rawSummary,
      results: verifiedOnly,
      verifiedCount: verifiedOnly.length,
      plausibleCount: 0,
      noPatternMessage:
        verifiedOnly.length === 0
          ? rawSummary.noPatternMessage ||
            '在严格实锤标准下暂未找到简洁可靠的自然规律，可能样本偏短或更接近随机。可多补充 1~2 个数字再试。'
          : undefined,
    };
  }, [parsed, predictCount]);

  useEffect(() => {
    if (!summary || summary.results.length === 0) {
      setSelectedPatternId(null);
      return;
    }
    const stillExists = summary.results.some((r) => r.id === selectedPatternId);
    if (!stillExists) {
      setSelectedPatternId(summary.results[0].id);
    }
  }, [summary, selectedPatternId]);

  const activePattern = useMemo(() => {
    if (!summary || summary.results.length === 0) return null;
    return (
      summary.results.find((r) => r.id === selectedPatternId) ??
      summary.results[0]
    );
  }, [summary, selectedPatternId]);

  const activeRank = useMemo(() => {
    if (!summary || !activePattern) return 1;
    return Math.max(1, summary.results.findIndex((r) => r.id === activePattern.id) + 1);
  }, [summary, activePattern]);

  const isDirty = inputText.trim() !== submittedText.trim();
  const hasInlinePrediction = Boolean(
    activePattern && activePattern.nextTerms.length > 0 && !isDirty
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmittedText(inputText);
  };

  const handleClear = () => {
    setInputText('');
    inputRef.current?.focus();
  };

  const handleCopyPredicted = async () => {
    if (!activePattern || activePattern.nextTerms.length === 0) return;
    try {
      await navigator.clipboard.writeText(activePattern.nextTerms.join(', '));
      setCopiedPredicted(true);
      setTimeout(() => setCopiedPredicted(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="page-shell">
      <header className="hero-header">
        <h1 className="hero-title">数列规律实验室</h1>
        <p className="hero-subtitle">
          输入任意 <strong>3 个及以上</strong>数字。优先用严谨数学公式表达，再附通俗大白话注释；转不出公式的趣味规律直接自然语言呈现。
        </p>
      </header>

      <main className="lab-main">
        <section className="input-card">
          <form onSubmit={handleSubmit} className="input-form">
            <label htmlFor="sequence-input" className="input-label">
              输入你的数列（支持空格、逗号、负数、小数或分数如 <code>1/2</code>）
            </label>

            <div className="input-row">
              <div
                className={`inline-predict-box ${
                  hasInlinePrediction ? 'has-prediction' : ''
                }`}
                onClick={() => inputRef.current?.focus()}
              >
                <div className="inline-input-sizer">
                  {hasInlinePrediction && (
                    <span className="inline-sizer-mirror" aria-hidden="true">
                      {inputText || ' '}
                    </span>
                  )}
                  <input
                    ref={inputRef}
                    id="sequence-input"
                    type="text"
                    size={1}
                    className="inline-sequence-input"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="例如：1, 3, 7, 15  或  1/2, 1, 3/2, 2"
                    autoComplete="off"
                  />
                </div>

                {hasInlinePrediction && activePattern && (
                  <div
                    className="inline-prediction-rail"
                    onClick={(e) => e.stopPropagation()}
                    title="按当前选中规律续写的后续数字（拖动底部滚动条可查看更多）"
                  >
                    <span className="inline-pred-content">
                      <span className="inline-pred-sep">, </span>
                      <span className="inline-pred-terms">
                        {activePattern.nextTerms.join(', ')}
                      </span>
                    </span>
                  </div>
                )}

                <div
                  className="inline-box-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  {hasInlinePrediction && (
                    <button
                      type="button"
                      className="inline-copy-btn"
                      onClick={handleCopyPredicted}
                      title="复制续写数字"
                    >
                      {copiedPredicted ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  )}

                  {inputText && (
                    <button
                      type="button"
                      className="clear-input-btn"
                      onClick={handleClear}
                      aria-label="清空输入"
                      title="清空输入"
                    >
                      <RotateCcw size={15} />
                    </button>
                  )}
                </div>
              </div>

              <button type="submit" className="analyze-btn">
                <Search size={17} />
                <span>开始找规律</span>
              </button>
            </div>

            <div className="options-bar">
              <div className="option-group">
                <span className="option-label">往后续写：</span>
                {PREDICT_OPTIONS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    className={`pill-choice ${predictCount === cnt ? 'active' : ''}`}
                    onClick={() => setPredictCount(cnt)}
                  >
                    {cnt} 项
                  </button>
                ))}
              </div>

              {parsed.ok && summary && (
                <div className="summary-pill">
                  <CheckCircle2 size={14} />
                  <span>
                    {summary.verifiedCount > 0
                      ? `发现 ${summary.verifiedCount} 种规律`
                      : '暂未命中规律'}
                  </span>
                </div>
              )}
            </div>
          </form>

          {parsed.ok && summary && summary.results.length > 0 && (
            <div className="pattern-switcher-section">
              <span className="switcher-label">
                切换规律（点哪条，上面搜索栏就按哪条续写）：
              </span>
              <div className="switcher-grid">
                {summary.results.map((item, idx) => {
                  const isSelected = activePattern?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`pattern-switch-chip ${
                        isSelected ? 'active' : ''
                      } ${item.category === 'fun' ? 'is-fun' : ''}`}
                      onClick={() => setSelectedPatternId(item.id)}
                    >
                      <span className="switch-rank">#{idx + 1}</span>
                      {item.category === 'fun' && <Sparkles size={13} />}
                      <span className="switch-title">{item.title}</span>
                      {item.nextTerms[0] && (
                        <span className="switch-next">→ {item.nextTerms[0]}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {!parsed.ok && (
          <section className="error-banner" role="alert">
            <AlertCircle size={18} />
            <span>{parsed.error}</span>
          </section>
        )}

        {parsed.ok && summary && (
          <>
            {activePattern ? (
              <div className="active-analysis-stack">
                <section className="results-list" aria-label="当前选中规律详情">
                  <PatternCard pattern={activePattern} rank={activeRank} />
                </section>

                <TermCalculator
                  inputTokens={summary.inputTokens}
                  pattern={activePattern}
                />
              </div>
            ) : (
              <section className="empty-result-card">
                <div className="empty-badge">宁缺毋滥 · 绝不硬凑</div>
                <h2 className="empty-title">暂未发现可靠的自然规律</h2>
                <p className="empty-desc">
                  {summary.noPatternMessage ||
                    '这组数字暂未命中可靠的自然规律，可能是样本偏短或更接近随机数列。'}
                </p>
                <p className="empty-tip">
                  小贴士：任何有限个数字都能硬凑出“过拟合曲线”，本实验室已屏蔽样本不足的猜测与硬凑公式。你可以多补充 1~2 个数再测，或者直接启动下方的 AI 奇思妙想大法！
                </p>
              </section>
            )}

            <AiBrainstormPanel
              prompt={summary.aiFallbackPrompt}
              hasLocalResults={summary.results.length > 0}
              sequenceText={summary.inputTokens.join(', ')}
            />
          </>
        )}
      </main>

      <footer className="page-footer">
        <span>纯本地数学演算 · 免费开源可部署于 GitHub Pages</span>
        <span>原则：奥卡姆剃刀 · 拒绝强行过拟合</span>
      </footer>
    </div>
  );
}

export default App;
