"use client";
import { useMemo, useState, type ChangeEvent, type CSSProperties } from "react";
import AchievementBank from "@/components/achievement-bank";
import BulletCoach from "@/components/bullet-coach";
import ResumeIntelligence from "@/components/resume-intelligence";

type Suggestion = {
  id: string;
  section: string;
  original: string;
  revised: string;
  reason: string;
  evidence: string;
};
type Result = {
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
    requirements: {
      requirement: string;
      status: "matched" | "partial" | "missing";
      evidence: string;
    }[];
  } | null;
  writingAssessment?: {
    clarityBefore: number;
    clarityAfter: number;
    specificityBefore: number;
    specificityAfter: number;
    concisionBefore: number;
    concisionAfter: number;
    naturalnessBefore: number;
    naturalnessAfter: number;
    note: string;
  };
  writingPatterns?: {
    original: {
      genericPhrases: number;
      repeatedOpeners: number;
      buzzwords: number;
      words: number;
    };
    proposed: {
      genericPhrases: number;
      repeatedOpeners: number;
      buzzwords: number;
      words: number;
    };
    note: string;
  };
};

const sampleResume = `Software Engineer | NTT DATA
- Worked on API- and SNMP-based network monitoring solutions across Cisco, Juniper, Aruba and BlueCat environments.
- Helped improve monitoring for a large enterprise network environment.
- Collaborated with QA and SRE teams on CI/CD improvements.`;
const sampleJD = `Associate Product Manager
We are looking for someone who can translate customer and business needs into product requirements, collaborate with engineering and QA, prioritise improvements, understand APIs and enterprise software, and communicate across stakeholders. Experience with observability or network infrastructure is useful.`;

function PatternValue({
  label,
  before,
  after,
}: {
  label: string;
  before: number;
  after: number;
}) {
  const change = before - after;
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 last:border-0">
      <span className="text-sm text-slate-600">{label}</span>
      <span className="text-xs font-semibold text-slate-700">
        {before} → {after}{" "}
        <span
          className={
            change > 0
              ? "text-emerald-700"
              : change < 0
              ? "text-amber-700"
              : "text-slate-400"
          }
        >
          {change > 0
            ? `(-${change})`
            : change < 0
            ? `(+${Math.abs(change)})`
            : "(no change)"}
        </span>
      </span>
    </div>
  );
}

export default function Home() {
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [mode, setMode] = useState("both");
  const [result, setResult] = useState<Result | null>(null);
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showSample, setShowSample] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [exporting, setExporting] = useState<"pdf" | "docx" | "">("");
  const [exportError, setExportError] = useState("");

  const pendingSuggestions = useMemo(
    () =>
      result?.suggestions.filter(
        (suggestion) => accepted[suggestion.id] === undefined
      ) ?? [],
    [result, accepted]
  );
  const reviewedSuggestions = useMemo(
    () =>
      result?.suggestions.filter(
        (suggestion) => accepted[suggestion.id] !== undefined
      ) ?? [],
    [result, accepted]
  );

  function setSuggestionDecision(id: string, decision: boolean) {
    setAccepted((current) => ({ ...current, [id]: decision }));
  }

  function undoSuggestionDecision(id: string) {
    setAccepted((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  const approvedText = useMemo(() => {
    if (!result) return "";
    let output = resume.trim();
    for (const s of result.suggestions) {
      if (accepted[s.id] === true && s.original.trim())
        output = output.replace(s.original, s.revised);
    }
    return output;
  }, [result, resume, accepted]);

  async function analyse() {
    setError("");
    setResult(null);
    if (
      resume.trim().length < 40 ||
      (mode !== "humanize" && jd.trim().length < 30)
    ) {
      setError(
        "Add a fuller resume (at least 40 characters) and, unless you selected humanization only, a job description."
      );
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jd, mode }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Analysis failed. Please try again.");
      setResult(data);
      setAccepted({});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResumeUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileError("");
    setUploadedFileName("");

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension !== "pdf" && extension !== "docx") {
      setFileError("Please choose a PDF or DOCX file.");
      event.target.value = "";
      return;
    }

    const maxFileSize = 5 * 1024 * 1024;
    if (file.size > maxFileSize) {
      setFileError(
        "The file is too large. Please choose a file smaller than 5 MB."
      );
      event.target.value = "";
      return;
    }

    setFileLoading(true);
    try {
      let extractedText = "";

      if (extension === "docx") {
        const mammothModule = await import("mammoth/mammoth.browser");
        const mammoth = mammothModule.default ?? mammothModule;
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        extractedText = result.value;
      } else {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url
        ).toString();

        const data = new Uint8Array(await file.arrayBuffer());
        const loadingTask = pdfjs.getDocument({ data });
        const pdf = await loadingTask.promise;

        if (pdf.numPages > 40) {
          await loadingTask.destroy();
          throw new Error(
            "This PDF has more than 40 pages. Please upload a shorter resume."
          );
        }

        const pageTexts: string[] = [];
        try {
          for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();
            // Preserve visual line breaks and column order from the source PDF.
            const positioned = content.items
              .map((item) => ({
                text: "str" in item ? item.str.trim() : "",
                x: "transform" in item ? item.transform[4] : 0,
                y: "transform" in item ? item.transform[5] : 0,
              }))
              .filter((item) => item.text.length > 0)
              .sort((a, b) =>
                Math.abs(b.y - a.y) > 2.5 ? b.y - a.y : a.x - b.x
              );
            const rows: { y: number; items: typeof positioned }[] = [];
            for (const item of positioned) {
              let row = rows.find(
                (candidate) => Math.abs(candidate.y - item.y) <= 2.5
              );
              if (!row) {
                row = { y: item.y, items: [] };
                rows.push(row);
              }
              row.items.push(item);
            }
            const pageText = rows
              .sort((a, b) => b.y - a.y)
              .map((row) =>
                row.items
                  .sort((a, b) => a.x - b.x)
                  .map((item) => item.text)
                  .join("  ")
              )
              .join("\n");
            pageTexts.push(pageText);
          }
        } finally {
          await loadingTask.destroy();
        }
        extractedText = pageTexts.join("\n\n");
      }

      const cleanedText = extractedText.replace(/\s+/g, " ").trim();
      if (cleanedText.length < 40) {
        throw new Error(
          "We couldn't find enough selectable text in this file. If it's a scanned PDF, use a text-based PDF or paste the resume text manually."
        );
      }

      setResume(extractedText.trim());
      setResult(null);
      setAccepted({});
      setShowSample(false);
      setUploadedFileName(file.name);
    } catch (e) {
      console.error("Resume extraction failed:", e);
      setFileError(
        e instanceof Error
          ? e.message
          : "We couldn't read this file. Please try another PDF or DOCX."
      );
    } finally {
      setFileLoading(false);
      event.target.value = "";
    }
  }

  function getExportText() {
    return (approvedText || resume).trim();
  }

  function saveBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function getFormattedResumeLines(text: string) {
    const sourceLines = text
      .replace(/\r/g, "")
      .split("\n")
      .map((line) => line.replace(/[\t ]+/g, " ").trim())
      .filter(Boolean);
    const lines: string[] = [];
    for (const line of sourceLines) {
      // PDF text extraction may put a bullet glyph or a right-aligned date on its own line.
      if (/^[•●▪◦*-]$/.test(line) && sourceLines.length) {
        lines.push("• ");
        continue;
      }
      if (
        /^(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}.*|\d{4}\s*(?:to|–|-|—)\s*(?:Present|\d{4})|About\s+\d+\s+months?)$/i.test(
          line
        ) &&
        lines.length
      ) {
        lines[lines.length - 1] = `${lines[lines.length - 1]}  ${line}`;
        continue;
      }
      if (line.startsWith("|  ") && lines.length) {
        lines[lines.length - 1] = `${lines[lines.length - 1]} ${line.replace(
          /^\|\s*/,
          ""
        )}`;
        continue;
      }
      lines.push(line);
    }
    // Join standalone bullet markers with the following text line.
    for (let i = 0; i < lines.length - 1; i++) {
      if (lines[i] === "• ") {
        lines[i] = `• ${lines[i + 1]}`;
        lines.splice(i + 1, 1);
      }
    }
    return lines;
  }

  function isSectionHeading(line: string) {
    return /^(PROFESSIONAL SUMMARY|SUMMARY|PROFILE|PRODUCT EXPERIENCE|PROFESSIONAL EXPERIENCE|WORK EXPERIENCE|EXPERIENCE|PRODUCT CASE STUDIES|PROJECTS|EDUCATION(?:, LEADERSHIP & CERTIFICATIONS)?|EDUCATION|CERTIFICATIONS|SKILLS)$/i.test(
      line
    );
  }

  function splitRoleAndDate(line: string) {
    const match = line.match(
      /^(.*?)(?:\s{2,}|\s+)(((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}.*|\d{4}\s*(?:to|–|-|—)\s*(?:Present|\d{4})|About\s+\d+\s+months?))$/i
    );
    if (!match) return { title: line, date: "" };
    return { title: match[1].trim(), date: match[2].trim() };
  }

  function classifyResumeLine(line: string, index: number) {
    if (index === 0) return "name";
    if (index === 1) return "role";
    if (index === 2 && !isSectionHeading(line)) return "contact";
    if (isSectionHeading(line)) return "section";
    if (/^[•●▪◦*-]\s*/.test(line)) return "bullet";
    if (
      /(?:\b(?:Present|20\d{2}|19\d{2})\b|About\s+\d+\s+months?)\s*$/i.test(
        line
      ) &&
      (line.includes("|") || line.length < 150)
    )
      return "job";
    if (/^(Product:|Observability\s*&\s*Networking:|Tools:)/i.test(line))
      return "skill";
    return "body";
  }

  async function exportPdf() {
    const text = getExportText();
    if (!text) return;
    setExportError("");
    setExporting("pdf");
    try {
      const { default: jsPDF } = await import("jspdf");
      const lines = getFormattedResumeLines(text);
      const pageWidth = 210;
      const pageHeight = 297;
      const marginX = 15;
      const top = 12;
      const bottom = 12;
      const width = pageWidth - marginX * 2;

      // Measure the complete layout first, then choose a readable compact scale.
      const candidates = [9.1, 8.8, 8.5, 8.2, 7.9, 7.6, 7.3];
      let chosen: {
        pdf: InstanceType<typeof jsPDF>;
        pages: number;
        size: number;
      } | null = null;
      for (const size of candidates) {
        const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
        let y = top;
        const lh = size * 0.48;
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const kind = classifyResumeLine(line, i);
          const { title, date } = splitRoleAndDate(line);
          const fontSize =
            kind === "name"
              ? size + 7
              : kind === "role"
              ? size + 1.2
              : kind === "section"
              ? size + 0.2
              : size;
          const indent = kind === "bullet" ? 4 : 0;
          const content =
            kind === "bullet" ? line.replace(/^[•●▪◦*-]\s*/, "") : title;
          pdf.setFont(
            "helvetica",
            kind === "name" ||
              kind === "section" ||
              kind === "job" ||
              kind === "role"
              ? "bold"
              : "normal"
          );
          pdf.setFontSize(fontSize);
          const maxWidth = width - indent - (date ? 34 : 0);
          const wrapped = pdf.splitTextToSize(content, maxWidth) as string[];
          if (kind === "name") y += 1;
          else if (kind === "section") y += 2.4;
          else if (kind === "job") y += 0.4;
          else if (kind === "bullet") y += 0.1;
          else y += kind === "body" ? 0.15 : 0.2;
          y +=
            Math.max(1, wrapped.length) *
            (kind === "name" ? lh * 1.55 : kind === "section" ? lh * 1.25 : lh);
          if (kind === "section") y += 0.6;
          if (kind === "name") y += 0.3;
          if (kind === "contact") y += 0.7;
          if (kind === "bullet") y += 0.15;
          if (date) y += 0;
        }
        const pages = Math.ceil((y + bottom) / pageHeight);
        // Prefer one page, allow two, and never silently export three or more.
        if (pages <= 2) {
          chosen = { pdf, pages, size };
          break;
        }
      }
      if (!chosen) {
        throw new Error(
          "This resume exceeds the two-page PDF limit at the supported readable font sizes. Please shorten or simplify the content; AlignCV will not remove experience automatically."
        );
      }

      const pdf = chosen.pdf;
      let y = top;
      const size = chosen.size;
      const lineHeight = size * 0.48;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const kind = classifyResumeLine(line, i);
        const { title, date } = splitRoleAndDate(line);
        const isBullet = kind === "bullet";
        const content = isBullet ? line.replace(/^[•●▪◦*-]\s*/, "") : title;
        const fontSize =
          kind === "name"
            ? size + 7
            : kind === "role"
            ? size + 1.2
            : kind === "section"
            ? size + 0.2
            : size;
        if (kind === "name") y += 1;
        else if (kind === "section") y += 2.4;
        else if (kind === "job") y += 0.4;
        else y += 0.15;

        const bold =
          kind === "name" ||
          kind === "section" ||
          kind === "job" ||
          kind === "role" ||
          kind === "skill";
        pdf.setFont("helvetica", bold ? "bold" : "normal");
        pdf.setFontSize(fontSize);
        const indent = isBullet ? 4 : 0;
        const maxWidth = width - indent - (date ? 34 : 0);
        const wrapped = pdf.splitTextToSize(content, maxWidth) as string[];
        const estimatedHeight =
          Math.max(1, wrapped.length) *
            (kind === "name"
              ? lineHeight * 1.55
              : kind === "section"
              ? lineHeight * 1.25
              : lineHeight) +
          4;
        if (y + estimatedHeight > pageHeight - bottom) {
          if (pdf.getNumberOfPages() >= 2) {
            throw new Error(
              "This resume exceeds the two-page PDF limit. Please shorten or simplify the content; AlignCV will not remove experience automatically."
            );
          }
          pdf.addPage();
          y = top;
        }

        if (kind === "name" || kind === "role" || kind === "contact") {
          pdf.setTextColor(kind === "contact" ? 75 : 25);
          pdf.text(wrapped, pageWidth / 2, y, { align: "center" });
        } else if (kind === "section") {
          pdf.setTextColor(25);
          pdf.text(line.toUpperCase(), marginX, y);
          pdf.setDrawColor(45);
          pdf.setLineWidth(0.22);
          pdf.line(marginX, y + 1.1, pageWidth - marginX, y + 1.1);
        } else if (kind === "job" && date) {
          pdf.setTextColor(25);
          pdf.text(wrapped, marginX, y);
          pdf.setFont("helvetica", "normal");
          pdf.text(date, pageWidth - marginX, y, { align: "right" });
        } else if (isBullet) {
          pdf.setTextColor(25);
          pdf.text("•", marginX + 0.3, y);
          pdf.setFont("helvetica", "normal");
          pdf.text(wrapped, marginX + indent, y);
        } else {
          pdf.setTextColor(25);
          pdf.text(wrapped, marginX, y);
        }

        y +=
          Math.max(1, wrapped.length) *
          (kind === "name"
            ? lineHeight * 1.55
            : kind === "section"
            ? lineHeight * 1.25
            : lineHeight);
        if (kind === "section") y += 0.6;
        if (kind === "name") y += 0.3;
        if (kind === "contact") y += 0.7;
        if (isBullet) y += 0.15;
      }
      if (pdf.getNumberOfPages() > 2) {
        throw new Error(
          "The PDF exceeds the two-page maximum. Please shorten the resume and try again."
        );
      }
      saveBlob(pdf.output("blob"), "aligncv-approved-resume.pdf");
    } catch (error) {
      console.error("PDF export failed:", error);
      setExportError(
        error instanceof Error
          ? error.message
          : "PDF export failed. Please try again."
      );
    } finally {
      setExporting("");
    }
  }

  async function exportDocx() {
    const text = getExportText();
    if (!text) return;
    setExportError("");
    setExporting("docx");
    try {
      const {
        Document,
        Packer,
        Paragraph,
        TextRun,
        AlignmentType,
        BorderStyle,
        TabStopType,
      } = await import("docx");
      const lines = getFormattedResumeLines(text);
      const children = lines.map((line, index) => {
        const kind = classifyResumeLine(line, index);
        const { title, date } = splitRoleAndDate(line);
        const isBullet = kind === "bullet";
        const content = isBullet ? line.replace(/^[•●▪◦*-]\s*/, "") : title;
        const runs: InstanceType<typeof TextRun>[] = [];
        if (kind === "job" && date) {
          runs.push(new TextRun({ text: content, bold: true }));
          runs.push(new TextRun({ text: `\t${date}` }));
        } else {
          runs.push(
            new TextRun({
              text: isBullet ? content : line,
              bold:
                kind === "name" ||
                kind === "section" ||
                kind === "job" ||
                kind === "role" ||
                kind === "skill",
              size:
                kind === "name"
                  ? 30
                  : kind === "role"
                  ? 22
                  : kind === "section"
                  ? 19
                  : 18,
            })
          );
        }
        const paragraphOptions: Exclude<
          ConstructorParameters<typeof Paragraph>[0],
          string
        > = {
          children: runs,
          spacing: {
            before: kind === "section" ? 110 : kind === "job" ? 45 : 0,
            after: kind === "bullet" ? 12 : kind === "section" ? 55 : 18,
          },
          alignment:
            kind === "name" || kind === "role" || kind === "contact"
              ? AlignmentType.CENTER
              : AlignmentType.LEFT,
          tabStops:
            kind === "job"
              ? [{ type: TabStopType.RIGHT, position: 10000 }]
              : undefined,
          ...(kind === "section"
            ? {
                border: {
                  bottom: {
                    color: "333333",
                    space: 3,
                    style: BorderStyle.SINGLE,
                    size: 4,
                  },
                },
              }
            : {}),
          ...(isBullet
            ? {
                bullet: { level: 0 },
                indent: { left: 260, hanging: 150 },
              }
            : {}),
        };
        return new Paragraph(paragraphOptions);
      });
      const documentFile = new Document({
        styles: {
          default: {
            document: {
              run: { font: "Arial", size: 18 },
              paragraph: { spacing: { line: 220 } },
            },
          },
        },
        sections: [
          {
            properties: {
              page: {
                size: { width: 11906, height: 16838 },
                margin: { top: 500, right: 650, bottom: 500, left: 650 },
              },
            },
            children,
          },
        ],
      });
      const blob = await Packer.toBlob(documentFile);
      saveBlob(blob, "aligncv-approved-resume.docx");
    } catch (error) {
      console.error("DOCX export failed:", error);
      setExportError("DOCX export failed. Please try again or export as PDF.");
    } finally {
      setExporting("");
    }
  }

  return (
    <main className="carbon-app min-h-screen">
      {loading && (
        <div className="analysis-overlay" role="status" aria-live="polite">
          <div className="analysis-orbit" aria-hidden="true">
            <span className="orbit-ring orbit-ring-one" />
            <span className="orbit-ring orbit-ring-two" />
            <span className="orbit-core">A</span>
          </div>
          <p className="analysis-kicker">ALIGNCV · REVIEW IN PROGRESS</p>
          <h2>Making your experience easier to see.</h2>
          <p className="analysis-copy">
            Reading the resume and preparing evidence-backed suggestions. This
            can take a moment.
          </p>
          <span className="analysis-live-dot" />
        </div>
      )}
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <a href="#" className="text-2xl font-black tracking-tight">
          align<span className="text-violet-600">cv</span>
          <span className="brand-orbit" aria-hidden="true">
            <span />
          </span>
          <span className="ml-2 rounded-full bg-violet-100 px-2 py-1 align-middle text-[10px] font-bold uppercase tracking-wider text-violet-700">
            POC
          </span>
        </a>
        <div className="hidden text-sm text-slate-500 sm:block">
          Evidence-first resume optimisation
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-800">
            Open-source POC
          </span>
          <a
            href="#how-it-works"
            className="hidden text-sm font-semibold text-slate-600 hover:text-violet-700 sm:inline"
          >
            How it works ↗
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 pb-10 pt-12 md:pt-20">
        <div className="max-w-3xl">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[.16em] text-violet-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Your
            experience. Better expressed.
          </p>
          <h1 className="text-5xl font-black leading-[1.04] tracking-[-.055em] text-slate-950 md:text-7xl">
            A stronger resume.
            <br />
            <span className="text-violet-600">Still your story.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Make your resume sound like you, bring relevant experience forward,
            and understand how it lines up with a role — without making things
            up.
          </p>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_18px_60px_-45px_rgba(15,23,42,.35)] md:p-7">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                Start with your master resume
              </h2>
              <span className="text-xs text-slate-400">Step 01</span>
            </div>

            <div className="mb-5 rounded-2xl border border-dashed border-violet-300 bg-violet-50/60 p-4">
              <label
                htmlFor="resume-file"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Upload your resume
              </label>
              <input
                id="resume-file"
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleResumeUpload}
                disabled={fileLoading}
                className="block w-full cursor-pointer text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-violet-700 disabled:cursor-wait disabled:opacity-60"
              />
              <p className="mt-2 text-xs text-slate-500">
                PDF or DOCX · Maximum 5 MB · Text is extracted in your browser
              </p>
              {fileLoading && (
                <p
                  className="mt-3 text-sm font-medium text-violet-700"
                  role="status"
                >
                  Reading your resume…
                </p>
              )}
              {uploadedFileName && !fileLoading && (
                <p className="mt-3 text-sm text-emerald-700" role="status">
                  Imported: {uploadedFileName}. Review the extracted text below.
                </p>
              )}
              {fileError && (
                <p className="mt-3 text-sm text-rose-700" role="alert">
                  {fileError}
                </p>
              )}
            </div>

            <label
              htmlFor="resume"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Resume text
            </label>
            <textarea
              id="resume"
              value={resume}
              onChange={(e) => setResume(e.target.value)}
              placeholder="Paste your existing resume here. Keep your original facts, dates and metrics..."
              className="min-h-64 w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
            <div className="mt-2 flex justify-between text-xs text-slate-400">
              <span>Paste or edit the extracted text</span>
              <span>{resume.length.toLocaleString()} characters</span>
            </div>
            <div className="mt-7 mb-3 flex items-center justify-between">
              <label
                htmlFor="jd"
                className="text-sm font-semibold text-slate-700"
              >
                Target job description
              </label>
              <span className="text-xs text-slate-400">
                Step 02 · Optional for humanization
              </span>
            </div>
            <textarea
              id="jd"
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste the job description you want to target..."
              className="min-h-48 w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
            <div className="mt-6">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                What would you like AlignCV to do?
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  ["humanize", "Humanize only"],
                  ["align", "Align to JD"],
                  ["both", "Do both"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    onClick={() => setMode(value)}
                    className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                      mode === value
                        ? "border-violet-600 bg-violet-50 text-violet-800"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700"
              >
                {error}
              </p>
            )}
            <button
              onClick={analyse}
              disabled={loading}
              className="mt-6 w-full rounded-xl bg-violet-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700 disabled:cursor-wait disabled:opacity-60"
            >
              {loading ? "Reviewing your experience…" : "Review my resume  →"}
            </button>
            <div className="mt-3 text-center text-xs text-slate-400">
              Your API key stays on the server. Resume text is not stored by
              this app, but is sent to your configured AI provider for analysis.
            </div>
            <button
              onClick={() => {
                setShowSample(!showSample);
                if (!showSample) {
                  setResume(sampleResume);
                  setJd(sampleJD);
                  setUploadedFileName("");
                  setFileError("");
                }
              }}
              className="mt-4 w-full text-xs font-semibold text-slate-500 underline decoration-slate-300 underline-offset-4"
            >
              {showSample
                ? "Hide sample"
                : "Try with sample resume + job description"}
            </button>
          </section>

          <aside className="space-y-5">
            <div className="rounded-3xl bg-[#17152c] p-6 text-white md:p-7">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-violet-300">
                The AlignCV promise
              </p>
              <h2 className="mt-4 text-3xl font-bold leading-tight">
                Make the real work easier to see.
              </h2>
              <p className="mt-4 text-sm leading-7 text-slate-300">
                We improve how your experience is communicated. We don&apos;t
                create experience you never had.
              </p>
              <div className="mt-8 space-y-4">
                {[
                  "Natural, specific writing",
                  "Relevant experience brought forward",
                  "Every suggestion explained",
                  "You approve what changes",
                ].map((item, i) => (
                  <div key={item} className="flex items-center gap-3 text-sm">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-violet-200">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {item}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold">Built around candidate control</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Nothing becomes part of your final resume until you review and
                accept it.
              </p>
              <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />{" "}
                Evidence-first · Human-reviewed · ATS-aware
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-2">
        <ResumeIntelligence resume={resume} />
        <AchievementBank />
      </section>

      {result && (
        <section className="review-workspace mx-auto max-w-7xl px-6 pb-20">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
                Your review workspace
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-tight">
                Suggestions, not surprises.
              </h2>
              <p className="mt-2 text-sm text-slate-500">{result.summary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={exportPdf}
                disabled={!!exporting}
                className="rounded-xl bg-violet-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exporting === "pdf" ? "Preparing PDF…" : "Export PDF ↓"}
              </button>
              <button
                onClick={exportDocx}
                disabled={!!exporting}
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exporting === "docx" ? "Preparing DOCX…" : "Export DOCX ↓"}
              </button>
            </div>
          </div>
          {exportError && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {exportError}
            </p>
          )}
          <p className="mb-2 text-xs text-slate-500">
            Exports include your original resume plus only the suggestions you
            have accepted. PDF export prefers one page and enforces a two-page
            maximum.
          </p>
          <p className="mb-5 text-xs text-slate-500">
            DOCX pagination can change between Word versions and devices. Open
            the file in Word or LibreOffice and confirm it stays within two
            pages before sending.
          </p>
          <BulletCoach resume={resume} jd={mode === "humanize" ? "" : jd} />
          <div className="mb-5 mt-5 grid gap-5 md:grid-cols-2">
            {mode !== "humanize" && result.jdMatch && (
              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-violet-600">
                      JD compatibility
                    </p>
                    <h3 className="mt-1 text-3xl font-black text-slate-950">
                      {result.jdMatch.score}%
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Model-estimated evidence coverage across identified
                      requirements; not independently verified
                    </p>
                  </div>
                  <div className="relative h-24 w-24 shrink-0">
                    <svg
                      viewBox="0 0 100 100"
                      className="h-full w-full -rotate-90"
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke="#e2e8f0"
                        strokeWidth="9"
                        fill="none"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke="#c8ff52"
                        strokeWidth="9"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={`${2 * Math.PI * 40}`}
                        strokeDashoffset={`${
                          2 * Math.PI * 40 * (1 - result.jdMatch.score / 100)
                        }`}
                        className="score-ring-progress"
                        style={
                          {
                            "--target-offset": `${
                              2 *
                              Math.PI *
                              40 *
                              (1 - result.jdMatch.score / 100)
                            }`,
                          } as CSSProperties
                        }
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-slate-900">
                      {result.jdMatch.score}%
                    </span>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-emerald-50 p-2">
                    <div className="text-lg font-bold text-emerald-800">
                      {result.jdMatch.matched}
                    </div>
                    <div className="text-[10px] text-emerald-700">Matched</div>
                  </div>
                  <div className="rounded-xl bg-amber-50 p-2">
                    <div className="text-lg font-bold text-amber-800">
                      {result.jdMatch.partial}
                    </div>
                    <div className="text-[10px] text-amber-700">Partial</div>
                  </div>
                  <div className="rounded-xl bg-slate-100 p-2">
                    <div className="text-lg font-bold text-slate-700">
                      {result.jdMatch.missing}
                    </div>
                    <div className="text-[10px] text-slate-600">
                      Evidence gaps
                    </div>
                  </div>
                </div>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-slate-700">
                      Requirement breakdown
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {result.jdMatch.matched +
                        result.jdMatch.partial +
                        result.jdMatch.missing}{" "}
                      requirements
                    </span>
                  </div>
                  <div
                    className="requirement-chart-track"
                    role="img"
                    aria-label={`${result.jdMatch.matched} matched, ${result.jdMatch.partial} partial, ${result.jdMatch.missing} missing requirements`}
                  >
                    <span
                      className="requirement-chart-segment requirement-chart-matched"
                      style={{
                        width: `${
                          (result.jdMatch.matched /
                            Math.max(
                              1,
                              result.jdMatch.matched +
                                result.jdMatch.partial +
                                result.jdMatch.missing
                            )) *
                          100
                        }%`,
                      }}
                    />
                    <span
                      className="requirement-chart-segment requirement-chart-partial"
                      style={{
                        width: `${
                          (result.jdMatch.partial /
                            Math.max(
                              1,
                              result.jdMatch.matched +
                                result.jdMatch.partial +
                                result.jdMatch.missing
                            )) *
                          100
                        }%`,
                      }}
                    />
                    <span
                      className="requirement-chart-segment requirement-chart-missing"
                      style={{
                        width: `${
                          (result.jdMatch.missing /
                            Math.max(
                              1,
                              result.jdMatch.matched +
                                result.jdMatch.partial +
                                result.jdMatch.missing
                            )) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-600">
                    <span>
                      <i className="chart-legend-dot requirement-chart-matched" />
                      Matched {result.jdMatch.matched}
                    </span>
                    <span>
                      <i className="chart-legend-dot requirement-chart-partial" />
                      Partial {result.jdMatch.partial}
                    </span>
                    <span>
                      <i className="chart-legend-dot requirement-chart-missing" />
                      Missing {result.jdMatch.missing}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  Calculated as matched requirements = 1 point, partial = 0.5,
                  and missing = 0. This is an evidence-coverage estimate, not an
                  ATS score. The categories are model-assigned and should be
                  reviewed against the evidence below.
                </p>
              </div>
            )}

            {result.writingAssessment && (
              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-violet-600">
                  Humanizer quality review
                </p>
                <h3 className="mt-1 text-lg font-bold">
                  Before vs. proposed wording
                </h3>
                <p className="mb-4 mt-1 text-xs text-slate-500">
                  Editorial assessment on a 1–5 scale. Proposed means all
                  suggestions applied for comparison.
                </p>
                <div className="space-y-3">
                  {(
                    [
                      [
                        "Clarity",
                        result.writingAssessment.clarityBefore,
                        result.writingAssessment.clarityAfter,
                      ],
                      [
                        "Specificity",
                        result.writingAssessment.specificityBefore,
                        result.writingAssessment.specificityAfter,
                      ],
                      [
                        "Concision",
                        result.writingAssessment.concisionBefore,
                        result.writingAssessment.concisionAfter,
                      ],
                      [
                        "Naturalness",
                        result.writingAssessment.naturalnessBefore,
                        result.writingAssessment.naturalnessAfter,
                      ],
                    ] as [string, number, number][]
                  ).map(([label, before, after], index) => (
                    <div
                      key={label}
                      className="quality-bar-row"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="font-medium text-slate-600">
                          {label}
                        </span>
                        <span className="font-semibold text-slate-800">
                          {before}/5 → {after}/5
                        </span>
                      </div>
                      <div className="flex h-2 gap-1">
                        <div className="quality-track">
                          <span
                            className="quality-fill quality-before"
                            style={{ width: `${before * 20}%` }}
                          />
                        </div>
                        <div className="quality-track">
                          <span
                            className="quality-fill quality-after"
                            style={{ width: `${after * 20}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-5 text-slate-500">
                  {result.writingAssessment.note}
                </p>
              </div>
            )}
          </div>

          {result.writingPatterns && (
            <div className="mb-5 rounded-3xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-violet-600">
                    Writing authenticity signals
                  </p>
                  <h3 className="mt-1 text-lg font-bold">
                    Patterns worth reviewing
                  </h3>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800">
                  Not an AI detector
                </span>
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Counts of selected generic phrases and style patterns in the
                original resume versus the proposed version. These signals
                cannot establish whether text was written by AI.
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-1 text-xs font-bold text-slate-700">
                    Original → proposed
                  </p>
                  <PatternValue
                    label="Generic phrases"
                    before={result.writingPatterns.original.genericPhrases}
                    after={result.writingPatterns.proposed.genericPhrases}
                  />
                  <PatternValue
                    label="Repeated sentence openers"
                    before={result.writingPatterns.original.repeatedOpeners}
                    after={result.writingPatterns.proposed.repeatedOpeners}
                  />
                  <PatternValue
                    label="Corporate buzzwords"
                    before={result.writingPatterns.original.buzzwords}
                    after={result.writingPatterns.proposed.buzzwords}
                  />
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-bold text-slate-700">
                    How to read this
                  </p>
                  <p className="mt-2 text-xs leading-5 text-slate-600">
                    {result.writingPatterns.note}
                  </p>
                  <p className="mt-3 text-[11px] leading-5 text-slate-500">
                    This compares wording patterns only. It does not estimate an
                    AI-generated percentage or predict the result of third-party
                    detectors.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="review-columns grid gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold">Suggested changes</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Review each suggestion. Accepted wording is included in your
                    export; rejected wording is not.
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                  {pendingSuggestions.length} pending
                </span>
              </div>
              {pendingSuggestions.map((s) => (
                <article
                  key={s.id}
                  className="mb-4 rounded-2xl border border-slate-200 p-4 suggestion-enter"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
                      {s.section}
                    </span>
                    <span className="text-[11px] text-amber-700">
                      Needs review
                    </span>
                  </div>
                  <p className="mt-3 text-xs font-semibold text-slate-400">
                    CURRENT
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {s.original || "(No original sentence — proposed addition)"}
                  </p>
                  <p className="mt-3 text-xs font-semibold text-emerald-700">
                    SUGGESTED
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-900">
                    {s.revised}
                  </p>
                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    <b>Why:</b> {s.reason}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    <b>Evidence:</b> {s.evidence}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => setSuggestionDecision(s.id, true)}
                      className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => setSuggestionDecision(s.id, false)}
                      className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600"
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))}
              {pendingSuggestions.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
                  {reviewedSuggestions.length
                    ? "All suggestions have been reviewed."
                    : "No changes suggested. Your current wording may already be suitable."}
                </p>
              )}
              {reviewedSuggestions.length > 0 && (
                <div className="mt-6 border-t border-slate-200 pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-sm font-bold">Reviewed decisions</h4>
                    <span className="text-xs text-slate-500">
                      {reviewedSuggestions.length} reviewed
                    </span>
                  </div>
                  <div className="space-y-2">
                    {reviewedSuggestions.map((s) => {
                      const wasAccepted = accepted[s.id] === true;
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">
                              {s.section}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {s.original}
                            </p>
                            <span
                              className={`mt-2 inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase ${
                                wasAccepted
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {wasAccepted
                                ? "Accepted · included in export"
                                : "Rejected · excluded from export"}
                            </span>
                          </div>
                          <button
                            onClick={() => undoSuggestionDecision(s.id)}
                            className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-white"
                          >
                            Undo
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-5">
              {mode !== "humanize" && (
                <div className="rounded-3xl border border-slate-200 bg-white p-5">
                  <h3 className="font-bold">Job description overlap</h3>
                  <div className="mt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Supported matches
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {result.matchedKeywords.map((x) => (
                        <span
                          key={x}
                          className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                        >
                          {x}
                        </span>
                      ))}
                    </div>
                  </div>
                  {result.jdMatch?.requirements?.some(
                    (item) => item.status === "missing"
                  ) ? (
                    <div className="mt-5 rounded-2xl border border-rose-300 bg-rose-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-rose-800">
                          Requirements with no clear resume evidence
                        </p>
                        <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                          {
                            result.jdMatch.requirements.filter(
                              (item) => item.status === "missing"
                            ).length
                          }{" "}
                          missing
                        </span>
                      </div>
                      <ul className="mt-3 space-y-2">
                        {result.jdMatch.requirements
                          .filter((item) => item.status === "missing")
                          .map((item, index) => (
                            <li
                              key={`${item.requirement}-missing-${index}`}
                              className="text-sm font-semibold text-rose-950"
                            >
                              {item.requirement}
                              {item.evidence && (
                                <p className="mt-1 text-xs font-normal leading-5 text-rose-800">
                                  {item.evidence}
                                </p>
                              )}
                            </li>
                          ))}
                      </ul>
                      <p className="mt-3 text-xs leading-5 text-rose-800">
                        “Missing” means the supplied resume does not show clear
                        evidence. It does not mean you lack the experience.
                      </p>
                    </div>
                  ) : null}
                  {result.jdMatch?.requirements?.length ? (
                    <div className="mt-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Requirement-by-requirement evidence
                      </p>
                      <div className="mt-2 space-y-2">
                        {result.jdMatch.requirements.map((item, index) => (
                          <div
                            key={`${item.requirement}-${index}`}
                            className="rounded-xl bg-slate-50 p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-slate-800">
                                {item.requirement}
                              </span>
                              <span
                                className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase ${
                                  item.status === "matched"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : item.status === "partial"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-rose-100 text-rose-800 ring-1 ring-rose-300"
                                }`}
                              >
                                {item.status}
                              </span>
                            </div>
                            {item.evidence && (
                              <p className="mt-1 text-xs leading-5 text-slate-500">
                                {item.evidence}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <div className="mt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                      Evidence gaps · not found in supplied resume
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {result.missingKeywords.map((x) => (
                        <span
                          key={x}
                          className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"
                        >
                          {x}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <h3 className="font-bold">ATS & document notes</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">
                  {result.atsNotes.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
                <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                  ATS limitation: AlignCV analyses extracted text, not the full
                  visual structure of your original file. It cannot reliably
                  verify columns, text boxes, headers, reading order, or how a
                  specific ATS will parse the document.
                </p>
              </div>
              <div className="rounded-3xl border border-violet-200 bg-violet-50 p-5">
                <h3 className="font-bold text-violet-950">Integrity checks</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-violet-900">
                  {result.guardrails.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
                <p className="mt-4 text-xs leading-5 text-violet-800">
                  An alignment analysis is not an ATS pass guarantee or a
                  prediction of hiring success. Verify every suggested change
                  before using it.
                </p>
              </div>
            </div>
          </div>
          <div className="resume-preview-card mt-6 rounded-3xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Accepted resume text preview</h3>
              <span className="text-xs text-slate-400">
                {Object.values(accepted).filter(Boolean).length} accepted
              </span>
            </div>
            <pre className="resume-paper mt-4 whitespace-pre-wrap font-sans text-sm leading-7 text-slate-700">
              {approvedText || resume}
            </pre>
          </div>
        </section>
      )}

      <section
        id="how-it-works"
        className="border-t border-slate-200 bg-white px-6 py-12"
      >
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
              01 · Humanize
            </p>
            <h3 className="mt-2 text-xl font-bold">Keep your voice.</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Replace generic or robotic phrasing with clear, specific language.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
              02 · Align
            </p>
            <h3 className="mt-2 text-xl font-bold">
              Bring relevant work forward.
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Connect real experience to the role without adding unsupported
              claims.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
              03 · Approve
            </p>
            <h3 className="mt-2 text-xl font-bold">Stay in control.</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Review every suggestion before including it in your final
              document.
            </p>
          </div>
        </div>
      </section>
      <footer className="px-6 py-7 text-center text-xs text-slate-400">
        AlignCV · Free testing build · Your experience remains yours.
      </footer>
    </main>
  );
}
