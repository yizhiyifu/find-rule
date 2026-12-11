import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Sparkles,
  Table2,
} from 'lucide-react';
import type { PatternCategory, PatternResult } from '../../shared/types';
import { MathFormula } from './MathFormula';

const CATEGORY_LABELS: Record<PatternCategory, string> = {
  polynomial: '多项式 / 差分',
  exponential: '指数 / 等比',
  recurrence: '线性递推',
  alternating: '交替运算',
  transform: '变换推导',
  notable: '知名数列',
  fun: '趣味彩蛋',
};

interface PatternCardProps {
  pattern: PatternResult;
  rank: number;
}

export function PatternCard({ pattern, rank }: PatternCardProps) {
  const [expanded, setExpanded] = useState(rank === 1 && Boolean(pattern.derivationTable));
  const [copied, setCopied] = useState(false);

  const isVerified = pattern.confidence === 'verified';
  const isFun = pattern.category === 'fun';
  const hasDistinctMathText =
    Boolean(pattern.mathExpressionText) &&
    pattern.mathExpressionText.trim() !== pattern.plainExplanation.trim();

  const isPureLatexStep = (step: string) =>
    !/[\u4e00-\u9fa5]/.test(step) && /[=_^\\]/.test(step);

  const handleCopyFormula = async () => {
    const text = pattern.mathExpressionLatex
      ? `${pattern.mathExpressionLatex}\n${pattern.plainExplanation}`
      : `${pattern.mathExpressionText}\n${pattern.plainExplanation}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <article
      className={`pattern-card ${isVerified ? 'is-verified' : 'is-plausible'} ${
        isFun ? 'is-fun' : ''
      }`}
    >
      <header className="pattern-card-header">
        <div className="pattern-card-badges">
          <span className="rank-badge">#{rank}</span>
          <span className={`category-badge ${pattern.category}`}>
            {isFun && <Sparkles size={13} />}
            {CATEGORY_LABELS[pattern.category]}
          </span>
        </div>

        <div className="pattern-card-title-row">
          <h3 className="pattern-title">{pattern.title}</h3>
          <button
            type="button"
            className="icon-copy-btn"
            onClick={handleCopyFormula}
            title="复制公式与解释"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? '已复制' : '复制'}</span>
          </button>
        </div>
      </header>

      <div className="prediction-strip">
        <span className="prediction-label">
          后续 {pattern.nextTerms.length} 项
        </span>
        <div className="prediction-chips-rail">
          {pattern.nextTerms.length > 0 ? (
            pattern.nextTerms.map((term, idx) => (
              <span
                key={`${pattern.id}-next-${idx}`}
                className={`prediction-chip ${idx === 0 ? 'primary' : ''}`}
              >
                {term}
              </span>
            ))
          ) : (
            <span className="prediction-empty">无后续有限项</span>
          )}
        </div>
        {pattern.nextTermsNote && (
          <p className="prediction-note">{pattern.nextTermsNote}</p>
        )}
      </div>

      <section className="math-stage">
        <div className="stage-label">
          {pattern.mathExpressionLatex ? '数学公式表达' : '规律描述'}
        </div>
        {pattern.mathExpressionLatex ? (
          <>
            <div className="latex-box">
              <MathFormula latex={pattern.mathExpressionLatex} />
            </div>
            {hasDistinctMathText && (
              <p className="math-text-sub">{pattern.mathExpressionText}</p>
            )}
          </>
        ) : (
          <div className="math-text-primary">{pattern.mathExpressionText}</div>
        )}
      </section>

      {(pattern.mathExpressionLatex || hasDistinctMathText) && (
        <section className="plain-note-box">
          <div className="plain-note-title">大白话注释</div>
          <p className="plain-note-text">{pattern.plainExplanation}</p>
        </section>
      )}

      {(pattern.steps.length > 0 || pattern.derivationTable) && (
        <div className="derivation-section">
          <button
            type="button"
            className="derivation-toggle"
            onClick={() => setExpanded((prev) => !prev)}
          >
            <span className="derivation-toggle-left">
              <Table2 size={15} />
              {expanded ? '收起推导细节' : '查看推导步骤与过程表'}
            </span>
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {expanded && (
            <div className="derivation-body">
              {pattern.derivationTable && (
                <div className="derivation-table-wrap">
                  <div className="derivation-table-title">
                    {pattern.derivationTable.title}
                  </div>
                  <div className="table-scroll">
                    <table className="derivation-table">
                      <tbody>
                        {pattern.derivationTable.rows.map((row, rIdx) => (
                          <tr key={`${pattern.id}-row-${rIdx}`}>
                            <th>{row.label}</th>
                            {row.values.map((val, cIdx) => (
                              <td key={`${pattern.id}-v-${rIdx}-${cIdx}`}>{val}</td>
                            ))}
                            {row.predictedValues?.map((val, pIdx) => (
                              <td
                                key={`${pattern.id}-p-${rIdx}-${pIdx}`}
                                className="predicted-cell"
                              >
                                {val}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {pattern.steps.length > 0 && (
                <ol className="steps-list">
                  {pattern.steps.map((step, sIdx) => (
                    <li key={`${pattern.id}-step-${sIdx}`}>
                      {isPureLatexStep(step) ? (
                        <span className="inline-latex-step">
                          等价递推视角：
                          <MathFormula latex={step} displayMode={false} />
                        </span>
                      ) : (
                        step
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
