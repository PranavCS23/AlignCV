import { inspectResume } from "@/lib/resume-intelligence";

export default function ResumeIntelligence({ resume }: { resume: string }) {
  const insights = inspectResume(resume);
  if (!resume.trim()) return null;
  return (
    <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 md:p-7" aria-labelledby="resume-intelligence-title">
      <p className="text-xs font-bold uppercase tracking-widest text-violet-600">A quick text-based check</p>
      <h2 id="resume-intelligence-title" className="mt-1 text-2xl font-black">Resume Intelligence</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">A few transparent checks on the extracted text. These are prompts for review, not a resume score or a judgment about your experience.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {insights.map((insight) => <article key={insight.label} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${insight.severity === "warning" ? "bg-amber-500" : "bg-emerald-500"}`} /><h3 className="text-sm font-bold text-slate-900">{insight.label}</h3></div><p className="mt-2 text-sm leading-6 text-slate-600">{insight.detail}</p></article>)}
      </div>
      <p className="mt-4 text-xs text-slate-500">Checks use simple text patterns. They may miss context and should never be used to invent metrics or rewrite your work without review.</p>
    </section>
  );
}
