"use client";

import { useEffect, useState } from "react";

type Achievement = {
  id: string;
  title: string;
  detail: string;
  skills: string;
  metric: string;
  createdAt: string;
};

const STORAGE_KEY = "aligncv.achievement-bank.v1";

export default function AchievementBank() {
  const [items, setItems] = useState<Achievement[]>([]);
  const [ready, setReady] = useState(false);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [skills, setSkills] = useState("");
  const [metric, setMetric] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) setItems(parsed as Achievement[]);
      }
    } catch {
      setMessage("Saved entries could not be read from this browser.");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (ready) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      } catch {
        setMessage("Your browser storage is full. Export your entries before adding more.");
      }
    }
  }, [items, ready]);

  function addAchievement() {
    if (title.trim().length < 2 || detail.trim().length < 12) {
      setMessage("Add a name and a little detail about what you personally did.");
      return;
    }
    setItems((current) => [{
      id: crypto.randomUUID(),
      title: title.trim(),
      detail: detail.trim(),
      skills: skills.trim(),
      metric: metric.trim(),
      createdAt: new Date().toISOString(),
    }, ...current]);
    setTitle(""); setDetail(""); setSkills(""); setMetric("");
    setMessage("Saved in this browser.");
  }

  function exportBank() {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "aligncv-achievement-bank.json"; anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 md:p-7" aria-labelledby="achievement-bank-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-violet-600">Your work history, in your own words</p>
          <h2 id="achievement-bank-title" className="mt-1 text-2xl font-black">My Career Achievements</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Save useful details about projects and work you have done. You can refer to these notes when preparing a resume for another job.</p>
          <details className="mt-3 max-w-2xl rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600">
            <summary className="cursor-pointer font-semibold text-slate-800">What is this and when should I use it?</summary>
            <div className="mt-3 space-y-2 leading-6">
              <p>This is a private collection of your work examples. Add them here so you do not have to remember every detail when updating your resume.</p>
              <p><strong>For example:</strong> a project you worked on, a problem you helped solve, tools you used, or a result you can support with evidence.</p>
              <p>You choose what to save. These notes are <strong>not added to your resume</strong> and are <strong>not sent to the AI automatically</strong>.</p>
            </div>
          </details>
        </div>
        <button type="button" onClick={exportBank} disabled={!items.length} className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40">Download my backup</button>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <label className="text-xs font-semibold text-slate-600">Project or achievement name<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Improved monitoring API performance" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
        <label className="text-xs font-semibold text-slate-600">What was the result? (optional)<input value={metric} onChange={(e) => setMetric(e.target.value)} placeholder="e.g. Reduced repeated API calls by about 70%" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-2">What did you do?<textarea value={detail} onChange={(e) => setDetail(e.target.value)} rows={3} placeholder="Describe your part of the work. What were you responsible for?" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-2">What tools or skills did you use? (optional)<input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="e.g. Prometheus, SNMP, working with other teams" className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" /></label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" onClick={addAchievement} className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white">Save achievement</button><span role="status" className="text-xs text-slate-500">{message}</span></div>
      <div className="mt-6 space-y-3">
        {!items.length ? <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">You have not saved anything yet. Add a project or piece of work you may want to mention on a future resume.</p> : items.map((item) => (
          <article key={item.id} className="rounded-2xl border border-slate-200 p-4">
            <div className="flex items-start justify-between gap-3"><h3 className="font-bold text-slate-900">{item.title}</h3><button type="button" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))} className="text-xs font-semibold text-rose-700">Delete</button></div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.detail}</p>
            {item.metric && <p className="mt-2 text-sm font-semibold text-slate-800">Result: {item.metric}</p>}
            {item.skills && <p className="mt-1 text-xs text-slate-500">Tools and skills: {item.skills}</p>}
          </article>
        ))}
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500">Your notes are saved only in this browser. They are not uploaded or shared with the AI. If you clear browser data or change devices, you may lose them. Download a backup to keep a copy.</p>
    </section>
  );
}
