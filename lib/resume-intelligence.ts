export type ResumeInsight = {
  label: string;
  detail: string;
  severity: "info" | "warning";
};

const ACTION_VERBS = /\b(led|built|designed|implemented|improved|reduced|increased|automated|launched|managed|created|delivered|integrated|optimized|analysed|analyzed|configured|developed)\b/i;
const EVIDENCE = /(\b\d+(?:\.\d+)?\s*%|\b\d+[kKmM]?\+?\b|\b(?:INR|USD|EUR|GBP)\s?[\d,]+\b)/i;

export function inspectResume(resume: string): ResumeInsight[] {
  const text = resume.trim();
  if (!text) return [];
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const bullets = lines.filter((line) => /^[-•*▪●]/.test(line));
  const experienceBullets = bullets.length ? bullets : lines.filter((line) => line.length > 45);
  const quantified = experienceBullets.filter((line) => EVIDENCE.test(line));
  const actionLed = experienceBullets.filter((line) => ACTION_VERBS.test(line));
  const repeatedStarts = new Map<string, number>();
  for (const line of experienceBullets) {
    const clean = line.replace(/^[-•*▪●\s]+/, "");
    const first = clean.split(/\s+/).slice(0, 2).join(" ").toLowerCase();
    if (first) repeatedStarts.set(first, (repeatedStarts.get(first) ?? 0) + 1);
  }
  const repeated = [...repeatedStarts.entries()].filter(([, count]) => count > 1);
  const insights: ResumeInsight[] = [
    {
      label: "Quantified evidence",
      detail: `${quantified.length} of ${experienceBullets.length} likely achievement lines contain a number or measurable value. Add metrics only where you can verify them.`,
      severity: quantified.length === 0 ? "warning" : "info",
    },
    {
      label: "Action-led writing",
      detail: `${actionLed.length} of ${experienceBullets.length} likely achievement lines begin with or contain a clear action verb.`,
      severity: actionLed.length < Math.ceil(experienceBullets.length / 2) ? "warning" : "info",
    },
    {
      label: "Repeated openings",
      detail: repeated.length ? `Repeated opening phrases detected: ${repeated.map(([phrase]) => `“${phrase}”`).join(", ")}.` : "No repeated two-word openings were detected by this simple check.",
      severity: repeated.length ? "warning" : "info",
    },
    {
      label: "Content structure",
      detail: `${lines.length} non-empty lines and ${bullets.length} bullet-style lines were found in the extracted text.`,
      severity: bullets.length === 0 ? "warning" : "info",
    },
  ];
  return insights;
}
