import { inspectResume } from "@/lib/resume-intelligence";

export default function ResumeIntelligence({ resume }: { resume: string }) {
  if (!resume.trim()) return null;
  const insights = inspectResume(resume);

  return (
    <section
      className="aligncv-feature aligncv-resume-check"
      aria-labelledby="resume-intelligence-title"
    >
      <div className="aligncv-feature-heading">
        <div className="aligncv-feature-copy">
          <p className="aligncv-section-label">
            A quick check of your resume text
          </p>
          <h2 id="resume-intelligence-title">Resume check</h2>
          <p className="aligncv-feature-description">
            These simple checks can point out things worth reviewing. They do
            not score your experience or decide whether your resume is good.
          </p>
        </div>
      </div>
      <div className="aligncv-insight-list">
        {insights.map((insight) => (
          <article key={insight.label} className="aligncv-insight-row">
            <span
              className={`aligncv-insight-indicator ${
                insight.severity === "warning" ? "is-warning" : "is-clear"
              }`}
              aria-hidden="true"
            />
            <div>
              <h3>{insight.label}</h3>
              <p>{insight.detail}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="aligncv-footnote">
        This is a text-pattern check. It can miss context, so use the results as
        prompts for your own review—not as instructions to add information that
        is not true.
      </p>
    </section>
  );
}
