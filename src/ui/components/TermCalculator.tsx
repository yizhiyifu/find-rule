import { useEffect, useMemo, useState } from 'react';
import { Calculator, Copy, Check, AlertTriangle } from 'lucide-react';
import { evaluatePatternTerm } from '../../engine';
import type { PatternResult } from '../../shared/types';

interface TermCalculatorProps {
  inputTokens: string[];
  pattern: PatternResult;
}

const QUICK_N = [10, 20, 50, 100];

export function TermCalculator({ inputTokens, pattern }: TermCalculatorProps) {
  const defaultN = inputTokens.length + 1;
  const [nText, setNText] = useState(String(defaultN));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setNText(String(inputTokens.length + 1));
  }, [pattern.id, inputTokens.join(',')]);

  const parsedN = useMemo(() => {
    const trimmed = nText.trim();
    if (!trimmed) return null;
    if (!/^\d+$/.test(trimmed)) return NaN;
    return Number(trimmed);
  }, [nText]);

  const evalResult = useMemo(() => {
    if (parsedN === null) return null;
    return evaluatePatternTerm(inputTokens, pattern.id, parsedN, {
      includeFunPatterns: true,
    });
  }, [inputTokens, pattern.id, parsedN]);

  const handleCopyValue = async () => {
    if (!evalResult?.ok || !evalResult.value) return;
    try {
      await navigator.clipboard.writeText(evalResult.value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="term-calc-card" aria-label="数列第 n 项计算器">
      <div className="term-calc-head">
        <div className="term-calc-title-wrap">
          <Calculator size={16} />
          <span className="term-calc-title">数列计算器</span>
          <span className="term-calc-sub">
            按当前规律「{pattern.title}」求任意第 n 项
          </span>
        </div>

        <div className="term-quick-pills">
          {QUICK_N.map((q) => (
            <button
              key={q}
              type="button"
              className={`quick-n-btn ${nText === String(q) ? 'active' : ''}`}
              onClick={() => setNText(String(q))}
            >
              第 {q} 项
            </button>
          ))}
        </div>
      </div>

      <div className="term-calc-body">
        <label className="term-input-group">
          <span className="term-input-prefix">求第</span>
          <input
            type="text"
            inputMode="numeric"
            className="term-n-input"
            value={nText}
            onChange={(e) => setNText(e.target.value)}
            placeholder="例如 10"
            aria-label="输入项数 n"
          />
          <span className="term-input-suffix">项</span>
        </label>

        <span className="term-equals">=</span>

        <div className="term-output-wrap">
          {evalResult === null ? (
            <span className="term-placeholder">输入正整数 n（1 ~ 1000）即可计算</span>
          ) : evalResult.ok ? (
            <div className="term-ok-row">
              <div className="term-value-scroll" title={evalResult.value}>
                <span className="term-sub-label">a{evalResult.n} =</span>
                <span className="term-value-text">{evalResult.value}</span>
              </div>
              <button
                type="button"
                className="term-copy-btn"
                onClick={handleCopyValue}
                title="复制计算结果"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? '已复制' : '复制'}</span>
              </button>
            </div>
          ) : (
            <div className="term-error-row">
              <AlertTriangle size={15} />
              <span>{evalResult.error}</span>
            </div>
          )}
          {evalResult?.ok && evalResult.note && (
            <div className="term-ok-note">{evalResult.note}</div>
          )}
        </div>
      </div>
    </section>
  );
}
