import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathFormula({
  latex,
  displayMode = true,
  className = '',
}: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
      });
    } catch {
      return null;
    }
  }, [latex, displayMode]);

  if (!html) {
    return <code className={`formula-fallback ${className}`}>{latex}</code>;
  }

  return (
    <div
      className={`math-formula ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
