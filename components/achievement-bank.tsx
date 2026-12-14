"use client";

import { useEffect, useMemo, useRef, useState } from "react";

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
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const visibleItems = useMemo(() => items.filter((item) => `${item.title} ${item.detail} ${item.skills} ${item.metric}`.toLowerCase().includes(search.toLowerCase())), [items, search]);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) setItems(parsed as Achievement[]);
      }
    } catch {
      setMessage(
        "Saved notes could not be opened. You can still add new ones."
      );
      setMessageType("error");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      setMessage(
        "Browser storage is full. Download a backup before adding more notes."
      );
      setMessageType("error");
    }
  }, [items, ready]);

  function addAchievement() {
    if (title.trim().length < 2 || detail.trim().length < 12) {
      setMessage("Add a name and at least a sentence about what you did.");
      setMessageType("error");
      return;
    }

    setItems((current) => [
      {
        id: crypto.randomUUID(),
        title: title.trim(),
        detail: detail.trim(),
        skills: skills.trim(),
        metric: metric.trim(),
        createdAt: new Date().toISOString(),
      },
      ...current,
    ]);
    setTitle("");
    setDetail("");
    setSkills("");
    setMetric("");
    setMessage("Saved in this browser.");
    setMessageType("success");
    setFormOpen(false);
  }

  function exportBank() {
    if (!items.length) return;
    const blob = new Blob([JSON.stringify(items, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "aligncv-career-achievements.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setMessage("Backup downloaded.");
    setMessageType("success");
  }

  function importBank(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result || ""));
        if (!Array.isArray(parsed) || parsed.some((item) => !item || typeof item !== "object" || typeof item.id !== "string" || typeof item.title !== "string" || typeof item.detail !== "string")) {
          throw new Error("The file does not look like an AlignCV career backup.");
        }
        const merged = [...parsed as Achievement[], ...items];
        const unique = Array.from(new Map(merged.map((item) => [item.id, item])).values());
        setItems(unique);
        setMessage(`Restored ${parsed.length} saved ${parsed.length === 1 ? "entry" : "entries"}.`);
        setMessageType("success");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "We couldn't restore this backup.");
        setMessageType("error");
      }
    };
    reader.onerror = () => { setMessage("We couldn't read that backup file."); setMessageType("error"); };
    reader.readAsText(file);
    event.target.value = "";
  }

  function removeAchievement(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
    setMessage("Achievement deleted.");
    setMessageType("success");
  }

  return (
    <section
      className="aligncv-feature aligncv-achievement"
      aria-labelledby="achievement-bank-title"
    >
      <div className="aligncv-feature-heading">
        <div className="aligncv-feature-copy">
          <p className="aligncv-section-label">Your work, saved for later</p>
          <h2 id="achievement-bank-title">My career achievements</h2>
          <p className="aligncv-feature-description">
            Keep useful details about projects, contributions, and results in
            one place. You can refer to these notes when preparing a resume for
            another role.
          </p>
        </div>
        <div className="aligncv-vault-actions">
          <button type="button" onClick={() => importRef.current?.click()} className="aligncv-button aligncv-button-secondary">Import backup</button>
          <input ref={importRef} type="file" accept="application/json,.json" onChange={importBank} hidden />
          <button type="button" onClick={exportBank} disabled={!items.length} className="aligncv-button aligncv-button-secondary">Download backup{items.length ? ` (${items.length})` : ""}</button>
        </div>
      </div>

      <details className="aligncv-explainer">
        <summary>How does this help me?</summary>
        <div className="aligncv-explainer-content">
          <p>
            It is easy to forget the details of work you did months or years
            ago. Save those details while they are fresh, then use them as a
            reminder when you update your resume.
          </p>
          <p>
            Add a project, the part you worked on, tools you used, and a result
            only when you can support it.
          </p>
          <p className="aligncv-privacy-note">
            These notes stay in this browser. They are not added to your resume
            or sent to the AI automatically. Download a backup before clearing
            browser data or moving to another device.
          </p>
        </div>
      </details>

      <div className="aligncv-vault-add-row">
        <div><strong>{items.length} saved {items.length === 1 ? "achievement" : "achievements"}</strong><p>Keep the details here. They are not added to a resume automatically.</p></div>
        <button type="button" className="aligncv-button aligncv-button-primary" onClick={() => setFormOpen((open) => !open)}>{formOpen ? "Close form" : "Add achievement"}</button>
      </div>
      {formOpen && <div className="aligncv-achievement-form">
        <div className="aligncv-field-grid">
          <label className="aligncv-field">
            <span>Project or achievement name</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Improved monitoring API performance"
              maxLength={120}
            />
          </label>
          <label className="aligncv-field">
            <span>
              What was the result? <em>Optional</em>
            </span>
            <input
              value={metric}
              onChange={(event) => setMetric(event.target.value)}
              placeholder="e.g. Reduced repeated API calls by about 70%"
              maxLength={240}
            />
          </label>
          <label className="aligncv-field aligncv-field-wide">
            <span>What did you do?</span>
            <textarea
              value={detail}
              onChange={(event) => setDetail(event.target.value)}
              rows={4}
              placeholder="Describe your part of the work. What were you responsible for?"
              maxLength={1600}
            />
            <small>
              Write in your own words. It does not need to sound like a resume
              yet.
            </small>
          </label>
          <label className="aligncv-field aligncv-field-wide">
            <span>
              Tools or skills you used <em>Optional</em>
            </span>
            <input
              value={skills}
              onChange={(event) => setSkills(event.target.value)}
              placeholder="e.g. Prometheus, SNMP, working with other teams"
              maxLength={300}
            />
          </label>
        </div>
        <div className="aligncv-form-actions">
          <button
            type="button"
            onClick={addAchievement}
            className="aligncv-button aligncv-button-primary"
          >
            Save achievement
          </button>
          <p
            className={`aligncv-inline-message ${
              messageType ? `is-${messageType}` : ""
            }`}
            role="status"
            aria-live="polite"
          >
            {message ||
              (ready
                ? "Only fields marked optional can be left blank."
                : "Loading your saved notes…")}
          </p>
        </div>
      </div>}

      <div className="aligncv-saved-list" aria-live="polite">
        <div className="aligncv-list-heading">
          <h3>Saved achievements</h3>
          <div className="aligncv-list-tools"><input aria-label="Search saved achievements" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your work" /><span>{visibleItems.length} {visibleItems.length === 1 ? "entry" : "entries"}</span></div>
        </div>
        {!items.length ? (
          <div className="aligncv-empty-state">
            <span className="aligncv-empty-mark" aria-hidden="true">
              +
            </span>
            <div>
              <h4>No achievements saved yet</h4>
              <p>
                Add a project or piece of work you may want to mention on a
                future resume.
              </p>
            </div>
          </div>
        ) : (
          <ul className="aligncv-achievement-list">
            {visibleItems.map((item) => (
              <li key={item.id} className="aligncv-achievement-item">
                <div className="aligncv-achievement-item-main">
                  <h4>{item.title}</h4>
                  <p>{item.detail}</p>
                  {item.metric && (
                    <p className="aligncv-achievement-result">
                      Result: {item.metric}
                    </p>
                  )}
                  {item.skills && (
                    <p className="aligncv-achievement-skills">
                      Tools and skills: {item.skills}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeAchievement(item.id)}
                  className="aligncv-text-button aligncv-delete-button"
                  aria-label={`Delete ${item.title}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
        {items.length > 0 && visibleItems.length === 0 && <p className="aligncv-no-results">No saved work matches that search.</p>}
      </div>
    </section>
  );
}
