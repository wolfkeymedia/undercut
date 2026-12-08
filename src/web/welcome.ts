import { DEFAULT_CONFIG } from "../config.js";
import { buildDemo } from "../demo.js";
import { buildSummary, type SuggestedMove } from "../insights/summary.js";
import { buildBrief, type Insights } from "../pipeline.js";
import { renderReport } from "../report/html.js";
import { renderSummary } from "../report/summary.js";
import { FONT_LINKS, SYSTEM, WORDMARK } from "./design.js";
import { esc } from "./http.js";

/**
 * The public pages: /welcome, a one-page introduction for store managers, and /sample, the real
 * report rendered from the built-in sample store (the same data as `npm run demo`). No database needed.
 */

async function sampleInsights(now = new Date()): Promise<{ insights: Insights; weekOf: Date }> {
  const { repo, lastWeek } = await buildDemo(now);
  const { insights } = await buildBrief(repo, lastWeek, now, DEFAULT_CONFIG);
  return { insights, weekOf: lastWeek };
}

const SAMPLE_BAR = `<style>
.uc-nav { background: var(--color-paper); border-bottom: 1px solid var(--color-rule-2); position: sticky; top: 0; z-index: 5; }
.uc-nav .in { max-width: 1080px; margin: 0 auto; padding: 0 var(--space-lg); min-height: 60px; display: flex; gap: var(--space-xs) var(--space-lg); align-items: center; flex-wrap: wrap; }
.uc-nav .wordmark { margin-right: auto; }
.uc-nav nav { display: flex; gap: var(--space-2xs); overflow-x: auto; }
.uc-nav nav a { display: inline-flex; align-items: center; min-height: 36px; padding: 0 var(--space-sm); border-radius: var(--radius-input); color: var(--color-ink-2); font-weight: 500; font-size: var(--text-sm); text-decoration: none; white-space: nowrap; }
.uc-nav nav a:hover { background: var(--color-paper-2); color: var(--color-ink); }
.uc-nav nav a.on { background: var(--color-cotton); color: var(--color-ink); box-shadow: var(--edge-stock); }
</style>`;

const sampleNav = (current: "summary" | "details") =>
  `<div class="uc-nav"><div class="in"><a class="wordmark" href="/welcome" aria-label="About Undercut">${WORDMARK}</a><nav aria-label="Sample report"><a href="/sample"${current === "summary" ? ' class="on"' : ""}>This week</a><a href="/sample/details"${current === "details" ? ' class="on"' : ""}>Full details</a><a href="/welcome">About Undercut</a></nav></div></div>`;

/** The sample report, first page or details. */
export async function samplePage(which: "summary" | "details"): Promise<string> {
  const { insights, weekOf } = await sampleInsights();
  const doc =
    which === "summary"
      ? renderSummary(insights, { weekOf, detailsHref: "/sample/details", sample: true })
      : renderReport(insights, DEFAULT_CONFIG, { weekOf, sample: true });
  return doc
    .replace("<head>", `<head>\n<meta name="description" content="A sample Undercut report for a coffee store and three rivals: this week's price moves, gaps and promotions.">`)
    .replace("</head>", `${SAMPLE_BAR}</head>`)
    .replace("<body>", `<body>${sampleNav(which)}`);
}

const KIND: Record<SuggestedMove["kind"], string> = { raise: "Raise price", cut: "Cut price", hold: "Hold price", promo: "Rival promotion" };

/** One suggested move, as the index card it is in the report. */
function moveCard(m: SuggestedMove, i: number): string {
  const figure = m.impact.total ?? m.impact.perUnit;
  return `<article class="card-move stock m${i}">
  <span class="kind">${KIND[m.kind]}</span>
  <h3>${esc(m.title)}</h3>
  <p class="fig ${m.impact.totalCents !== undefined && m.impact.totalCents < 0 ? "down" : ""}">${esc(figure)}</p>
</article>`;
}

export async function welcomePage(): Promise<string> {
  const { insights, weekOf } = await sampleInsights();
  const summary = buildSummary(insights);
  // Lead with the price moves that carry a money figure; they are what the report is for.
  const moves = [...summary.moves].sort((a, b) => Number(Boolean(b.impact.total)) - Number(Boolean(a.impact.total))).slice(0, 2);
  const week = weekOf.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const attention = summary.needsAttention.slice(0, 3).map((l) => `<li>${esc(l)}</li>`).join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Undercut: your competitors' prices, every morning</title>
<meta name="description" content="Undercut reads your competitors' online stores every day and tells you which prices to change, where you're undercut and which sales to answer.">
${FONT_LINKS}<style>${SYSTEM}${CSS}</style></head><body>
<header class="top"><div class="container top-in"><a class="wordmark" href="/welcome" aria-label="Undercut home">${WORDMARK}</a>
<nav aria-label="Main"><a href="#morning">How it runs</a><a href="#report">The report</a><a href="/login">Sign in</a><a class="btn ghost small" href="/sample">Sample report</a></nav></div></header>

<main>
<section class="hero desk"><div class="container hero-in">
  <div class="hero-copy">
    <h1>See every rival price move by breakfast.</h1>
    <p class="lead">Undercut reads rival stores daily and tells you which prices to change.</p>
    <div class="cta"><a class="btn large" href="/sample">See a sample report</a><a class="btn ghost large" href="#morning">How it runs</a></div>
  </div>
  <div class="hero-desk" aria-label="This week's report for a sample coffee store">
    <div class="sheet stock">
      <p class="sheet-head"><span>${esc(insights.merchant.name)}</span><span class="fig">Week of ${esc(week)}</span></p>
      <h2>Needs attention</h2>
      <ul>${attention}</ul>
    </div>
    ${moves.map(moveCard).join("")}
  </div>
</div></section>

<section class="morning" id="morning"><div class="container split">
  <h2>Every morning, before you open the store.</h2>
  <ol class="timetable">
    <li><span class="fig">04:00</span><div><h3>Every rival store is read</h3><p>Prices, stock, offers and new launches, from each public website.</p></div></li>
    <li><span class="fig">06:00</span><div><h3>Your report updates</h3><p>One private link. No logins, nothing to install.</p></div></li>
    <li><span class="fig">Any time</span><div><h3>Urgent moves reach Slack</h3><p>When a rival makes a move worth acting on, you hear straight away.</p></div></li>
  </ol>
</div><p class="container tz">Times are UTC.</p></section>

<section class="report" id="report"><div class="container">
  <h2>What the report tells you</h2>
  <dl class="contents">
    <div><dt>This week's moves</dt><dd>Which prices to raise, cut or hold, with the money at stake.</dd></div>
    <div><dt>Price gap alerts</dt><dd>Where a rival is cheaper, and where you sit well above the market.</dd></div>
    <div><dt>Promo tracker</dt><dd>Every rival sale and code, when it started and ended, and whether to answer it.</dd></div>
    <div><dt>Market view</dt><dd>Price ranges, offers and range gaps across the brands you watch.</dd></div>
    <div><dt>Site health</dt><dd>Broken pages, tracking tags, speed and SEO on your own store.</dd></div>
  </dl>
</div></section>

<section class="board"><div class="container board-in">
  <h2>Money, not noise.</h2>
  <ul class="rules">
    <li><h3>Your sales, never a guess</h3><p>Totals use only your own weekly sales. We never estimate a rival's.</p></li>
    <li><h3>Your pricing rules</h3><p>Beat, match or stay premium, with a margin floor and a cap on any one change.</p></li>
    <li><h3>Read-only</h3><p>Undercut reads public pages and, if you connect Shopify, your costs and sales. It never changes your store.</p></li>
  </ul>
</div></section>

<section class="close"><div class="container close-in">
  <h2>See it on a real week of data.</h2>
  <p>A coffee store and three rivals, in the report a client receives.</p>
  <a class="btn large" href="/sample">Open the sample report</a>
</div></section>
</main>

<footer class="mast"><div class="container"><p class="wordmark big">${WORDMARK}</p><nav aria-label="Footer"><a href="/sample">Sample report</a><a href="/login">Sign in</a></nav></div></footer>
</body></html>`;
}

const CSS = `
.container { width: 100%; max-width: var(--container); margin-inline: auto; padding-inline: var(--gutter); }
.top { position: sticky; top: 0; z-index: 10; background: color-mix(in oklab, var(--color-paper) 92%, transparent); backdrop-filter: blur(8px); border-bottom: 1px solid var(--color-rule); }
.top-in { display: flex; align-items: center; justify-content: space-between; gap: var(--space-lg); min-height: 64px; }
.top nav { display: flex; align-items: center; gap: var(--space-lg); font-size: var(--text-sm); font-weight: 500; }
.top nav a:not(.btn) { text-decoration: none; color: var(--color-ink-2); }
.top nav a:not(.btn):hover { color: var(--color-ink); text-decoration: underline; text-decoration-color: var(--color-accent-2); }
.wordmark { font-size: 1.35rem; }
.hero { min-height: calc(100svh - 64px); display: flex; align-items: center; padding-block: var(--space-2xl); }
.hero-in { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-xl); align-items: center; }
.hero h1 { font-size: var(--text-5xl); line-height: 1.02; max-width: 11ch; letter-spacing: -0.045em; }
.hero .lead { font-size: var(--text-lg); color: var(--color-ink-2); max-width: 30ch; margin-top: var(--space-lg); line-height: 1.4; }
.cta { display: flex; flex-wrap: wrap; gap: var(--space-sm); margin-top: var(--space-xl); }
.hero-desk { position: relative; min-height: 600px; }
.sheet { position: absolute; left: 4%; top: 0; width: min(440px, 78%); padding: var(--space-xl) var(--space-lg); transform: rotate(-1.5deg); }
.sheet-head { display: flex; justify-content: space-between; gap: var(--space-sm); font-size: var(--text-sm); font-weight: 500; padding-bottom: var(--space-sm); border-bottom: 1px solid var(--color-print); margin-bottom: var(--space-lg); }
.sheet-head .fig { font-size: var(--text-xs); color: var(--color-muted); font-weight: 400; }
.sheet h2 { font-size: var(--text-lg); margin-bottom: var(--space-xs); }
.sheet ul { list-style: none; margin: 0; padding: 0; font-size: var(--text-sm); }
.sheet li { padding: var(--space-xs) 0 var(--space-xs) var(--space-md); border-top: 1px solid var(--color-rule); position: relative; }
.sheet li::before { content: "!"; position: absolute; left: 0; font-family: var(--font-outlier); color: var(--color-down); }
.card-move { position: absolute; width: min(300px, 58%); padding: var(--space-md) var(--space-lg) var(--space-lg); display: flex; flex-direction: column; gap: var(--space-xs); }
.card-move.m0 { right: 0; top: 40%; transform: rotate(2deg); }
.card-move.m1 { left: 10%; top: 70%; transform: rotate(-2.5deg); }
.card-move .kind { font-size: var(--text-xs); color: var(--color-muted); align-self: start; padding: 0 var(--space-xs); border: 1px solid var(--color-rule-2); border-radius: var(--radius-pill); }
.card-move h3 { font-size: var(--text-md); line-height: 1.25; letter-spacing: -0.015em; }
.card-move .fig { font-family: var(--font-body); font-weight: 600; font-size: var(--text-md); color: var(--color-up); border-top: 1px solid var(--color-rule-2); padding-top: var(--space-xs); letter-spacing: -0.02em; }
.card-move .fig.down { color: var(--color-down); }
main > section:not(.hero) { padding-block: var(--space-3xl); }
main h2 { font-size: var(--text-4xl); line-height: 1.02; letter-spacing: -0.04em; max-width: 16ch; }
.split { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-xl); align-items: start; }
.timetable { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--color-ink); }
.timetable li { display: grid; grid-template-columns: 9rem minmax(0, 1fr); gap: var(--space-lg); padding: var(--space-lg) 0; border-bottom: 1px solid var(--color-rule-2); align-items: baseline; }
.timetable .fig { font-size: var(--text-2xl); letter-spacing: -0.04em; line-height: 1; }
.timetable h3 { font-size: var(--text-lg); margin-bottom: var(--space-2xs); }
.timetable p, .tz { color: var(--color-muted); }
.tz { font-size: var(--text-sm); margin-top: var(--space-md); text-align: right; }
.report { background: var(--color-paper-2); border-block: 1px solid var(--color-rule); }
.contents { margin: var(--space-xl) 0 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: var(--space-lg); }
.contents div { border-top: 1px solid var(--color-ink); padding-top: var(--space-sm); }
.contents dt { font-weight: 600; letter-spacing: -0.01em; margin-bottom: var(--space-2xs); }
.contents dd { margin: 0; color: var(--color-muted); font-size: var(--text-sm); }
.board { background: var(--color-board); color: var(--color-board-type); }
.board-in { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-xl); }
.board h2 { color: var(--color-board-type); }
.rules { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-lg); }
.rules li { padding-top: var(--space-md); border-top: 1px solid color-mix(in oklab, var(--color-board-type) 25%, transparent); }
.rules h3 { font-size: var(--text-xl); color: var(--color-board-type); margin-bottom: var(--space-xs); }
.rules p { color: color-mix(in oklab, var(--color-board-type) 72%, var(--color-board)); max-width: 52ch; }
.close-in { display: grid; justify-items: start; gap: var(--space-md); }
.close p { color: var(--color-ink-2); font-size: var(--text-lg); }
.close .btn { margin-top: var(--space-sm); }
.mast { border-top: 1px solid var(--color-ink); padding-block: var(--space-xl) var(--space-2xl); }
.mast .container { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: var(--space-lg); }
.mast .big { font-size: clamp(3rem, 2rem + 6vw, 7rem); line-height: 0.9; letter-spacing: -0.06em; margin: 0; }
.mast nav { display: flex; gap: var(--space-lg); font-size: var(--text-sm); }
@media (max-width: 60rem) {
  :root { --gutter: 24px; }
  .hero { min-height: 0; }
  .hero-in, .split, .board-in { grid-template-columns: minmax(0, 1fr); }
  .hero-desk { min-height: 560px; }
  .top nav a:not(.btn) { display: none; }
  .timetable li { grid-template-columns: 6.5rem minmax(0, 1fr); }
  .contents { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tz { text-align: left; }
}
@media (max-width: 40rem) {
  :root { --gutter: 16px; }
  main h2 { font-size: var(--text-3xl); }
  .sheet { position: relative; left: 0; width: 100%; transform: none; }
  .card-move { position: relative; width: 92%; right: auto !important; top: auto !important; margin-top: calc(var(--space-lg) * -1); }
  .card-move.m0 { margin-left: auto; }
  .hero-desk { min-height: 0; }
  .contents { grid-template-columns: minmax(0, 1fr); }
  .card-move.m1 { left: auto; }
}
`;
