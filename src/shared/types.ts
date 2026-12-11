export type ConfidenceLevel = 'verified' | 'plausible';

export type PatternCategory =
  | 'polynomial'
  | 'exponential'
  | 'recurrence'
  | 'alternating'
  | 'transform'
  | 'notable'
  | 'fun';

export interface DerivationTable {
  title: string;
  rows: Array<{
    label: string;
    values: string[];
    predictedValues?: string[];
  }>;
}

export interface PatternResult {
  id: string;
  title: string;
  category: PatternCategory;
  confidence: ConfidenceLevel;
  confidenceReason: string;
  mathExpressionLatex: string | null;
  mathExpressionText: string;
  plainExplanation: string;
  nextTerms: string[];
  nextTermsNote?: string;
  verificationCount: number;
  parameterCount: number;
  complexityScore: number;
  steps: string[];
  derivationTable?: DerivationTable;
}

export interface AnalysisOptions {
  predictCount?: number;
  includeFunPatterns?: boolean;
}

export interface ParseInputResult {
  ok: boolean;
  numbers: number[];
  rawTokens: string[];
  error?: string;
}

export interface AnalysisSummary {
  inputTokens: string[];
  inputLength: number;
  verifiedCount: number;
  plausibleCount: number;
  results: PatternResult[];
  noPatternMessage?: string;
  aiFallbackPrompt: string;
}

export interface TermEvaluationResult {
  ok: boolean;
  n: number;
  value?: string;
  note?: string;
  error?: string;
}
