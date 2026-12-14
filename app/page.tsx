"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { saveAnalysisSession, type AnalysisResult } from "@/lib/analysis-session";

export default function Home() {
  const router = useRouter();
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [mode, setMode] = useState<"humanize" | "align" | "both">("both");
  const [fileName, setFileName] = useState("");
  const [fileLoading, setFileLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fileError, setFileError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleResumeUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileError("");
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension !== "pdf" && extension !== "docx") {
      setFileError("Choose a PDF or DOCX file."); event.target.value = ""; return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError("The file is larger than 5 MB. Choose a smaller file."); event.target.value = ""; return;
    }
    setFileLoading(true);
    try {
      let extractedText = "";
      if (extension === "docx") {
        const mammothModule = await import("mammoth/mammoth.browser");
        const mammoth = mammothModule.default ?? mammothModule;
        const extracted = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        extractedText = extracted.value;
      } else {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
        const pdf = await loadingTask.promise;
        if (pdf.numPages > 40) { await loadingTask.destroy(); throw new Error("This PDF has more than 40 pages. Choose a shorter resume."); }
        const pageTexts: string[] = [];
        try {
          for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();
            const positioned = content.items.map((item) => ({
              text: "str" in item ? item.str.trim() : "",
              x: "transform" in item ? item.transform[4] : 0,
              y: "transform" in item ? item.transform[5] : 0,
            })).filter((item) => item.text).sort((a, b) => Math.abs(b.y - a.y) > 2.5 ? b.y - a.y : a.x - b.x);
            const rows: { y: number; items: typeof positioned }[] = [];
            for (const item of positioned) {
              let row = rows.find((candidate) => Math.abs(candidate.y - item.y) <= 2.5);
              if (!row) { row = { y: item.y, items: [] }; rows.push(row); }
              row.items.push(item);
            }
            pageTexts.push(rows.sort((a,b) => b.y-a.y).map((row) => row.items.sort((a,b)=>a.x-b.x).map((item)=>item.text).join("  ")).join("\n"));
          }
        } finally { await loadingTask.destroy(); }
        extractedText = pageTexts.join("\n\n");
      }
      if (extractedText.replace(/\s+/g, " ").trim().length < 40) throw new Error("We couldn't find enough selectable text. Try a text-based PDF or paste your resume instead.");
      setResume(extractedText.trim()); setFileName(file.name);
    } catch (caught) {
      setFileError(caught instanceof Error ? caught.message : "We couldn't read this file. Try another PDF or DOCX.");
    } finally { setFileLoading(false); event.target.value = ""; }
  }

  async function analyse() {
    setError("");
    if (resume.trim().length < 40 || (mode !== "humanize" && jd.trim().length < 30)) {
      setError("Add at least 40 characters of resume text and, unless you choose wording improvement only, a job description of at least 30 characters."); return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resume, jd, mode }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed. Check your details and try again.");
      saveAnalysisSession({ version: 1, createdAt: new Date().toISOString(), resume, jd, mode, fileName, result: data as AnalysisResult, decisions: {} });
      router.push("/results");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Analysis failed. Try again.");
    } finally { setLoading(false); }
  }

  return <main className="site-shell">
    {loading && <div className="processing-screen" role="status" aria-live="polite"><div className="processing-mark">A</div><h2>Reviewing the experience you shared.</h2><p>AlignCV is comparing your resume with the role and preparing suggestions. This can take a moment.</p></div>}
    <header className="site-header"><Link className="wordmark" href="/">Align<span>CV</span></Link><nav><a href="#how-it-works">How it works</a><a href="/career-vault">Career Vault</a><a href="/privacy">Privacy</a></nav><span className="header-note">Your experience stays yours.</span></header>
    <section className="upload-hero"><div className="hero-copy"><p className="eyebrow">A clearer way to work on your resume</p><h1>Make your experience<br/><em>easier to see.</em></h1><p className="hero-description">Bring your resume and a target role together. See what your experience supports, then decide what to improve.</p></div><div className="career-gallery" aria-label="Career evidence: experience, projects, skills and outcomes"><article className="career-tile tile-one"><span>EXPERIENCE</span><strong>What you<br/>have done</strong><p>Roles and responsibilities.</p></article><article className="career-tile tile-two"><span>PROJECTS</span><strong>What you<br/>have built</strong><p>Work you contributed to.</p></article><article className="career-tile tile-three"><span>SKILLS</span><strong>How you<br/>work</strong><p>Methods and tools in context.</p></article><article className="career-tile tile-four"><span>OUTCOMES</span><strong>What changed<br/>because of it</strong><p>Results you can support.</p></article></div></section>
    <section className="submission-section" aria-labelledby="submission-title"><div className="submission-heading"><p className="eyebrow">Start with the source material</p><h2 id="submission-title">Two things to get started.</h2><p>Your resume is the source of truth. The job description gives the review its context.</p></div>
      <div className="submission-grid"><div className="input-column"><div className="field-heading"><label htmlFor="resume-text">Your resume</label><span>PDF, DOCX or pasted text</span></div><button type="button" className={`dropzone ${resume ? "has-file" : ""}`} onClick={()=>fileInput.current?.click()} disabled={fileLoading}><span className="upload-symbol">↑</span><strong>{fileLoading ? "Reading your resume…" : fileName || "Choose a resume file"}</strong><span>{resume ? "Choose another file" : "Drop a PDF or DOCX, or browse files"}</span><input ref={fileInput} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={handleResumeUpload} hidden/></button>{fileError && <p className="field-error" role="alert">{fileError}</p>}<div className="or-divider"><span>or paste your resume</span></div><textarea id="resume-text" value={resume} onChange={(e)=>{setResume(e.target.value);setFileName("");}} placeholder="Paste your resume here. Keep your original facts, dates and metrics." rows={8}/><div className="field-foot"><span>Text is processed in your browser before analysis.</span><span>{resume.length.toLocaleString()} characters</span></div></div>
      <div className="input-column"><div className="field-heading"><label htmlFor="job-description">Target job description</label><span>Required for role alignment</span></div><textarea id="job-description" value={jd} onChange={(e)=>setJd(e.target.value)} placeholder="Paste the job description here. Include responsibilities and requirements." rows={13}/><div className="field-foot"><span>Used to identify relevant requirements.</span><span>{jd.length.toLocaleString()} characters</span></div></div></div>
      <div className="mode-row"><div><label className="mode-label">What should AlignCV focus on?</label><p>Choose the kind of review you need.</p></div><div className="mode-options">{([{value:"humanize",label:"Improve wording"},{value:"align",label:"Match a role"},{value:"both",label:"Both"}] as const).map((option)=><button key={option.value} type="button" aria-pressed={mode===option.value} className={mode===option.value?"mode-option selected":"mode-option"} onClick={()=>setMode(option.value)}>{option.label}</button>)}</div></div>
      {error && <p className="form-error" role="alert">{error}</p>}<button className="primary-action" type="button" onClick={analyse} disabled={loading||fileLoading}>{loading?"Reviewing…":"Review my resume"}<span aria-hidden="true">↗</span></button><p className="privacy-note">Your resume is sent to your configured AI provider for analysis. AlignCV does not save it to a server or account.</p>
    </section>
    <section className="principles-strip" id="how-it-works"><div><span>01</span><h3>Keep the facts.</h3><p>Suggestions must stay within the experience you provide.</p></div><div><span>02</span><h3>Understand the fit.</h3><p>See which role requirements have clear resume evidence.</p></div><div><span>03</span><h3>Choose what changes.</h3><p>Nothing is included in your final resume until you accept it.</p></div></section>
    <footer className="site-footer"><Link className="wordmark" href="/">Align<span>CV</span></Link><p>Clearer writing. Real experience. Your decision.</p></footer>
  </main>;
}
