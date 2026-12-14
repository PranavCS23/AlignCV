export type ResumeLineKind = "name" | "title" | "contact" | "section" | "role" | "bullet" | "body";

export type FormattedResumeLine = {
  kind: ResumeLineKind;
  text: string;
  date?: string;
};

const SECTION_NAMES = new Set([
  "PROFESSIONAL SUMMARY", "SUMMARY", "PROFILE", "PRODUCT EXPERIENCE",
  "PROFESSIONAL EXPERIENCE", "WORK EXPERIENCE", "EXPERIENCE",
  "PRODUCT CASE STUDIES", "PROJECTS", "EDUCATION", "EDUCATION, LEADERSHIP & CERTIFICATIONS",
  "LEADERSHIP & CERTIFICATIONS", "CERTIFICATIONS", "SKILLS", "TECHNICAL SKILLS",
]);
const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?";
const DATE_PATTERN = new RegExp(`(?:\\b(?:${MONTH}\\s+)?\\d{4}\\s*(?:to|–|-|—)\\s*(?:Present|Current|(?:${MONTH}\\s+)?\\d{4})\\b|\\b(?:About\\s+)?\\d+\\s+(?:months?|years?)\\b|\\bGraduated\\s+${MONTH}\\s+\\d{4}\\b)$`, "i");

export function parseResumeForLayout(input: string): FormattedResumeLine[] {
  const raw = input.replace(/\r/g, "").split("\n").map((line) => line.replace(/[\t ]+/g, " ").trim());
  const lines = raw.filter((line, index) => line || (index > 0 && raw[index - 1]));
  const compact = lines.filter(Boolean);
  if (!compact.length) return [];

  const parsed: FormattedResumeLine[] = compact.map((line, index) => {
    const normalized = line.replace(/:$/, "").toUpperCase();
    if (index === 0) return { kind: "name", text: line };
    if (index === 1) return { kind: "title", text: line };
    if (index === 2 && !/^[•●▪-]/.test(line)) return { kind: "contact", text: line };
    if (SECTION_NAMES.has(normalized) || (line.length < 54 && /^[A-Z0-9 &/,()-]+$/.test(line) && line === normalized && !/[.!?]$/.test(line))) {
      return { kind: "section", text: line };
    }
    if (/^[•●▪]\s*/.test(line) || /^[-–]\s+/.test(line)) {
      return { kind: "bullet", text: line.replace(/^[•●▪-]\s*/, "") };
    }
    const dateMatch = line.match(DATE_PATTERN);
    if (dateMatch && line.length > dateMatch[0].length + 5) {
      const date = dateMatch[0];
      return { kind: "role", text: line.slice(0, line.length - date.length).replace(/[|,;\s]+$/, "").trim(), date };
    }
    return { kind: "body", text: line };
  });

  // PDF/DOCX extraction often wraps a bullet onto a new physical line. Keep
  // that continuation with its bullet so exports retain a hanging indent.
  const merged: FormattedResumeLine[] = [];
  for (const item of parsed) {
    const previous = merged[merged.length - 1];
    if (item.kind === "body" && previous?.kind === "bullet") {
      previous.text = `${previous.text} ${item.text}`;
    } else {
      merged.push({ ...item });
    }
  }
  return merged;
}
