export type Suggestion = {
  id: string;
  section: string;
  original: string;
  revised: string;
  reason: string;
  evidence: string;
};

export type AnalysisResult = {
  summary: string;
  suggestions: Suggestion[];
  matchedKeywords: string[];
  missingKeywords: string[];
  atsNotes: string[];
  guardrails: string[];
  jdMatch?: {
    score: number;
    matched: number;
    partial: number;
    missing: number;
    requirements: { requirement: string; status: "matched" | "partial" | "missing"; evidence: string }[];
  } | null;
  writingAssessment?: {
    clarityBefore: number; clarityAfter: number;
    specificityBefore: number; specificityAfter: number;
    concisionBefore: number; concisionAfter: number;
    naturalnessBefore: number; naturalnessAfter: number;
    note: string;
  };
  writingPatterns?: {
    original: { genericPhrases: number; repeatedOpeners: number; buzzwords: number; words: number };
    proposed: { genericPhrases: number; repeatedOpeners: number; buzzwords: number; words: number };
    note: string;
  };
};

export type AnalysisSession = {
  version: 1;
  createdAt: string;
  resume: string;
  jd: string;
  mode: "humanize" | "align" | "both";
  fileName?: string;
  result: AnalysisResult;
  decisions: Record<string, boolean>;
};

export const ANALYSIS_SESSION_KEY = "aligncv.analysis-session.v1";

export function saveAnalysisSession(session: AnalysisSession) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(ANALYSIS_SESSION_KEY, JSON.stringify(session));
}

export function readAnalysisSession(): AnalysisSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ANALYSIS_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AnalysisSession;
    if (parsed.version !== 1 || typeof parsed.resume !== "string" || !parsed.result || !Array.isArray(parsed.result.suggestions)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearAnalysisSession() {
  if (typeof window !== "undefined") window.sessionStorage.removeItem(ANALYSIS_SESSION_KEY);
}
