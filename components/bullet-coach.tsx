"use client";

import { useMemo, useState } from "react";

type CoachResult = {
  revised: string;
  rationale: string;
  evidenceUsed: string[];
  questions: string[];
};

const editingGoals = [
  "Make it clearer and easier to understand",
  "Make it shorter without losing meaning",
  "Make my contribution clearer",
  "Make it more relevant to this job",
  "Use a stronger opening verb",
];

export default function BulletCoach({
  resume,
  jd,
}: {
  resume: string;
  jd: string;
}) {
  const bullets = useMemo(
    () =>
      resume
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 20),
    [resume]
  );
  const [selected, setSelected] = useState("");
  const [goal, setGoal] = useState(editingGoals[0]);
  const [customGoal, setCustomGoal] = useState("");
  const [result, setResult] = useState<CoachResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function coach() {
    if (!selected.trim()) {
      setError("Choose a sentence from your resume first.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setCopied(false);
    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bullet: selected,
          resume,
          jd,
          goal: customGoal.trim() || goal,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "We could not improve this sentence. Try again.");
      }
      setResult(data);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function copySuggestion() {
    if (!result?.revised) return;
    try {
      await navigator.clipboard.writeText(result.revised);
      setCopied(true);
    } catch {
      setError("Your browser blocked clipboard access. Select the suggested text and copy it instead.");
    }
  }

  return (
    <section className="aligncv-feature aligncv-bullet-coach" aria-labelledby="bullet-coach-title">
      <div className="aligncv-feature-heading">
        <div className="aligncv-feature-copy">
          <p className="aligncv-section-label">A focused edit, one sentence at a time</p>
          <h2 id="bullet-coach-title">Improve a resume sentence</h2>
          <p className="aligncv-feature-description">
            Pick a line from your resume and tell AlignCV what you want to improve.
            You will get a draft to review, not an automatic change.
          </p>
        </div>
      </div>

      <details className="aligncv-explainer">
        <summary>What will this tool change?</summary>
        <div className="aligncv-explainer-content">
          <p>
            It can make a sentence clearer, shorter, or more relevant to the job you
            are applying for. It uses your resume as its source and should not add
            skills, responsibilities, projects, or results that you did not provide.
          </p>
          <p>
            After the suggestion appears, read it and check that it still describes
            your work accurately. Copy it only if you want to use it.
          </p>
        </div>
      </details>

      {!resume.trim() ? (
        <div className="aligncv-empty-state aligncv-coach-empty">
          <span className="aligncv-empty-mark" aria-hidden="true">↗</span>
          <div>
            <h3>Add your resume first</h3>
            <p>Once your resume has been reviewed, you can choose a sentence here.</p>
          </div>
        </div>
      ) : bullets.length === 0 ? (
        <div className="aligncv-empty-state aligncv-coach-empty">
          <span className="aligncv-empty-mark" aria-hidden="true">↗</span>
          <div>
            <h3>No suitable lines found</h3>
            <p>Use a text-based resume with each experience point on its own line.</p>
          </div>
        </div>
      ) : (
        <div className="aligncv-coach-form">
          <label className="aligncv-field">
            <span>Choose a sentence from your resume</span>
            <select value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">Select a sentence</option>
              {bullets.map((line, index) => (
                <option key={`${index}-${line}`} value={line}>
                  {line.length > 160 ? `${line.slice(0, 157)}…` : line}
                </option>
              ))}
            </select>
          </label>

          {selected && (
            <div className="aligncv-selected-source">
              <span>Selected sentence</span>
              <p>{selected}</p>
            </div>
          )}

          <div className="aligncv-field-grid aligncv-coach-goals">
            <label className="aligncv-field">
              <span>What would you like to improve?</span>
              <select value={goal} onChange={(event) => setGoal(event.target.value)}>
                {editingGoals.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="aligncv-field">
              <span>Or give your own instruction <em>Optional</em></span>
              <input
                value={customGoal}
                onChange={(event) => setCustomGoal(event.target.value)}
                maxLength={180}
                placeholder="e.g. Make my role in the project clearer"
              />
            </label>
          </div>

          <div className="aligncv-form-actions">
            <button
              type="button"
              onClick={coach}
              disabled={loading || !selected}
              className="aligncv-button aligncv-button-primary"
            >
              {loading ? "Working on your sentence…" : "Suggest an improvement"}
            </button>
            <span className="aligncv-helper-text">Your resume will not be changed automatically.</span>
          </div>

          {error && <p role="alert" className="aligncv-inline-message is-error">{error}</p>}

          {result && (
            <div className="aligncv-coach-result" aria-live="polite">
              <div className="aligncv-result-heading">
                <div>
                  <span className="aligncv-section-label">Suggested wording</span>
                  <h3>Review this version</h3>
                </div>
                <button type="button" onClick={copySuggestion} className="aligncv-button aligncv-button-secondary">
                  {copied ? "Copied" : "Copy suggestion"}
                </button>
              </div>
              <p className="aligncv-result-text">{result.revised}</p>
              <div className="aligncv-result-explanation">
                <h4>Why this may read better</h4>
                <p>{result.rationale}</p>
              </div>
              {result.evidenceUsed.length > 0 && (
                <div className="aligncv-result-explanation">
                  <h4>Details used from your resume</h4>
                  <ul>{result.evidenceUsed.map((item, index) => <li key={index}>{item}</li>)}</ul>
                </div>
              )}
              {result.questions.length > 0 && (
                <div className="aligncv-coach-questions">
                  <h4>Could you add more detail?</h4>
                  <p>Answering these questions may help you write a stronger bullet.</p>
                  <ul>{result.questions.map((item, index) => <li key={index}>{item}</li>)}</ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
