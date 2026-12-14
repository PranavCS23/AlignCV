"use client";

import { useMemo, useState } from "react";

type CoachResult = { revised: string; rationale: string; evidenceUsed: string[]; questions: string[] };

export default function BulletCoach({ resume, jd }: { resume: string; jd: string }) {
  const bullets = useMemo(() => resume.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 20), [resume]);
  const [selected, setSelected] = useState("");
  const [goal, setGoal] = useState("Make this clearer and easier to understand");
  const [result, setResult] = useState<CoachResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function coach() {
    if (!selected.trim()) { setError("Choose a line from your resume first."); return; }
    setLoading(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bullet: selected, resume, jd, goal }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We could not improve this line. Please try again.");
      setResult(data);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong. Please try again."); }
    finally { setLoading(false); }
  }

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 md:p-7" aria-labelledby="bullet-coach-title">
      <p className="text-xs font-bold uppercase tracking-widest text-violet-600">Improve one sentence at a time</p>
      <h3 id="bullet-coach-title" className="mt-1 text-xl font-black">Improve a Resume Bullet</h3>
      <p className="mt-2 text-sm leading-6 text-slate-500">Choose one line from your resume and tell us what you want to improve. AlignCV will suggest a revised version for you to review.</p>
      <details className="mt-3 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600">
        <summary className="cursor-pointer font-semibold text-slate-800">What does this tool do?</summary>
        <div className="mt-3 space-y-2 leading-6">
          <p>It helps improve one resume sentence at a time. For example, it can make a sentence clearer, shorter, or more relevant to the job you are applying for.</p>
          <p>It uses the resume text you provided as its source. It should not invent projects, responsibilities, skills, or results.</p>
          <p><strong>You stay in control:</strong> the suggested wording is not added to your resume automatically. Review it first, then copy it if you want to use it.</p>
        </div>
      </details>

      <label className="mt-4 block text-xs font-semibold text-slate-600">Choose a sentence from your resume<select value={selected} onChange={(e) => setSelected(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"><option value="">Choose a sentence…</option>{bullets.map((line, index) => <option key={`${index}-${line}`} value={line}>{line.slice(0, 150)}</option>)}</select></label>
      <label className="mt-3 block text-xs font-semibold text-slate-600">What would you like to improve?<input value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={180} placeholder="e.g. Make it shorter and clearer" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
      <p className="mt-1 text-xs text-slate-500">Examples: make it shorter, explain the impact more clearly, or make it more relevant to this job.</p>
      <button type="button" onClick={coach} disabled={loading || !selected} className="mt-3 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{loading ? "Improving your sentence…" : "Suggest an improvement"}</button>
      {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
      {result && <div className="mt-5 rounded-2xl border border-slate-200 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Suggested version · review before using</p><p className="mt-2 text-sm font-semibold leading-6 text-slate-900">{result.revised}</p><p className="mt-3 text-sm leading-6 text-slate-600">{result.rationale}</p>{result.evidenceUsed.length > 0 && <div className="mt-3"><p className="text-xs font-bold text-slate-700">Details used from your resume</p><ul className="mt-1 list-disc pl-5 text-xs leading-5 text-slate-600">{result.evidenceUsed.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}{result.questions.length > 0 && <div className="mt-3 rounded-xl bg-amber-50 p-3"><p className="text-xs font-bold text-amber-900">A few questions that could make this stronger</p><ul className="mt-1 list-disc pl-5 text-xs leading-5 text-amber-900">{result.questions.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}<button type="button" onClick={() => navigator.clipboard.writeText(result.revised)} className="mt-3 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700">Copy suggested version</button></div>}
    </section>
  );
}
