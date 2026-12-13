import { buildReport } from "@/lib/report";

export const revalidate = 300;
export const metadata = { title: "Research report — SolScope" };

export default async function Report() {
  const { title, lines } = await buildReport();
  return (
    <section className="section" style={{ borderTop: "none" }}>
      <div className="section-head">
        <h2>{title}</h2>
        <span className="hint">verified facts and estimated signals labelled apart</span>
      </div>
      <p><a href="/api/report" className="btn primary">Download this report (.md) ↓</a></p>
      <article className="card report-card">
        {lines.map((l, i) =>
          l.startsWith("### ") ? <h3 key={i}>{l.slice(4)}</h3>
          : l.startsWith("## ") ? <h2 key={i} className="report-h">{l.slice(3)}</h2>
          : l.startsWith("- ") ? <p key={i} className="report-li">• {l.slice(2)}</p>
          : l === "" ? <div key={i} style={{ height: 8 }} />
          : <p key={i}>{l}</p>
        )}
      </article>
    </section>
  );
}
