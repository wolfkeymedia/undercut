import { buildSummary, type SuggestedMove } from "../insights/summary.js";
import type { Insights } from "../pipeline.js";
import { REPORT_CSS } from "./html.js";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const KIND: Record<SuggestedMove["kind"], { label: string; tone: string }> = {
  raise: { label: "Raise price", tone: "good" },
  cut: { label: "Cut price", tone: "bad" },
  hold: { label: "Hold price", tone: "neutral" },
  promo: { label: "Rival promotion", tone: "accent" },
};

/**
 * The first page of a client's report: a plain summary of what's going well
 * and what isn't, then one card per suggested move with its likely impact.
 * Everything else lives on the details page that `detailsHref` points to.
 */
export function renderSummary(insights: Insights, options: { weekOf: Date; detailsHref: string; generatedAt?: Date; sample?: boolean; /** The site health line, already rendered. */ healthHtml?: string }): string {
  const s = buildSummary(insights, { now: options.generatedAt });
  const week = options.weekOf.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const details = (anchor?: string) => `${esc(options.detailsHref)}${anchor ? `#${anchor}` : ""}`;
  const items = (list: string[]) => list.map((l) => `<li>${esc(l)}</li>`).join("");

  const cards = s.moves
    .map((m) => {
      const k = KIND[m.kind];
      const total = m.impact.total
        ? `<div class="big ${m.impact.totalCents !== undefined && m.impact.totalCents < 0 ? "bad-t" : "good-t"}">${esc(m.impact.total)}</div><div class="sub">${esc(m.impact.perUnit)}</div>`
        : `<div class="big">${esc(m.impact.perUnit)}</div>${m.impact.note ? `<div class="note">${esc(m.impact.note)}</div>` : ""}`;
      return `<article class="move">
        <span class="pill ${k.tone}">${k.label}</span>
        <h3>${m.url ? `<a href="${esc(m.url)}">${esc(m.title)}</a>` : esc(m.title)}</h3>
        <p class="why">${esc(m.why)}</p>
        <div class="impact"><span class="label">Potential impact</span>${total}</div>
        <a class="more" href="${details(m.detailsAnchor)}">See details</a>
      </article>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="This week&#39;s suggested price moves, from Undercut.">
<title>${esc(insights.merchant.name)} · This week's moves</title>
<style>
${REPORT_CSS}${SUMMARY_CSS}</style>
</head>
<body>
<div class="wrap">
  <header>
    <div><div class="brand">Undercut</div><h1>${esc(insights.merchant.name)}: week of ${esc(week)}</h1></div>
    <div class="meta">${options.sample ? `<span class="pill neutral">Sample data</span> ` : ""}<span>Watching ${insights.competitors.length} competitors</span><a href="${details()}">See full details</a></div>
  </header>

  <div class="summary">
    <section class="well"><h2>Doing well</h2><ul>${items(s.doingWell)}</ul></section>
    <section class="attn"><h2>Needs attention</h2><ul>${items(s.needsAttention)}</ul></section>
  </div>

  ${options.healthHtml ?? ""}

  <div>
    <h2 class="moves-h">Suggested moves</h2>
    ${cards ? `<div class="moves">${cards}</div>` : `<section><p class="empty">No moves to make this week. Your prices sit where your rules want them.</p></section>`}
    ${s.totalMoves > s.moves.length ? `<p class="sub" style="margin-top:12px">Showing the top ${s.moves.length} of ${s.totalMoves}. <a href="${details("prices")}">See them all</a></p>` : ""}
  </div>

  <footer>Totals use only your own weekly sales. We never guess a rival's sales, so where yours aren't connected you see the effect on each sale instead. <a href="${details()}">See details</a> for every price, gap and promotion behind these cards.</footer>
</div>
</body>
</html>
`;
}

export const SUMMARY_CSS = `
.summary { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: var(--space-lg); }
.summary .attn { order: -1; }
.summary h2 { font-size: var(--text-lg); }
.summary ul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; }
.summary li { padding: var(--space-sm) 0 var(--space-sm) var(--space-lg); position: relative; border-top: 1px solid var(--color-rule); }
.summary li::before { position: absolute; left: 0; top: var(--space-sm); font-family: var(--font-outlier); font-size: var(--text-sm); line-height: 1.55; }
.summary .well li::before { content: "+"; color: var(--color-up); }
.summary .attn li::before { content: "!"; color: var(--color-down); }
.summary .attn { box-shadow: var(--edge-stock), var(--cast-stock), inset 3px 0 0 var(--color-down); }
.moves-h { display: flex; align-items: baseline; gap: var(--space-sm); margin-bottom: var(--space-lg); font-size: var(--text-2xl); }
.moves { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-lg); }
.move { background-color: var(--color-cotton); background-image: linear-gradient(100deg, var(--color-cotton), transparent 45%), var(--tex-cotton); border-radius: var(--radius-stock); padding: var(--space-lg); display: flex; flex-direction: column; gap: var(--space-sm); box-shadow: var(--edge-stock), var(--cast-stock); min-width: 0; }
.move .pill { align-self: start; }
.move h3 { margin: 0; font-size: var(--text-lg); line-height: 1.2; }
.move h3 a { color: var(--color-ink); text-decoration: none; } .move h3 a:hover { text-decoration: underline; text-decoration-color: var(--color-accent-2); }
.move .why { margin: 0; color: var(--color-muted); font-size: var(--text-sm); max-width: 52ch; }
.move .impact { border-top: 1px solid var(--color-rule-2); padding-top: var(--space-sm); margin-top: auto; }
.move .impact .label { display: block; font-size: var(--text-xs); color: var(--color-muted); margin-bottom: var(--space-2xs); }
.move .big { font-weight: 600; font-size: var(--text-lg); letter-spacing: -0.02em; line-height: 1.25; font-variant-numeric: tabular-nums; }
.move .big.good-t, .move .big.bad-t { font-weight: 600; }
.move .impact > .sub { font-size: var(--text-sm); }
.move .note { font-size: var(--text-sm); color: var(--color-ink-2); margin-top: var(--space-2xs); }
.move .more { font-size: var(--text-sm); font-weight: 500; }
.pill.accent { background: var(--color-paper-3); color: var(--color-ink); }
.health-teaser { display: flex; gap: var(--space-md); align-items: center; flex-wrap: wrap; padding: var(--space-md) 0; color: var(--color-ink); text-decoration: none; border-top: 1px solid var(--color-rule-2); border-bottom: 1px solid var(--color-rule-2); }
.health-teaser:hover .go { text-decoration-color: var(--color-accent-2); }
.health-teaser .go { margin-left: auto; font-weight: 500; font-size: var(--text-sm); text-decoration: underline; text-decoration-color: var(--color-rule-2); text-underline-offset: 0.16em; }
@media (max-width: 60rem) { .summary { grid-template-columns: minmax(0, 1fr); } .moves { grid-template-columns: minmax(0, 1fr); } }
@media (min-width: 60rem) and (max-width: 75rem) { .moves { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;
