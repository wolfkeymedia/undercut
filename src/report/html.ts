import { describeItem } from "../brief/write.js";
import { BASE, CONTROLS, FONT_IMPORTS, STAMP, TOKENS } from "../web/design.js";
import type { Config } from "../config.js";
import type { ProductPosition } from "../insights/position.js";
import { describePattern } from "../insights/promos.js";
import type { PriceGapAlert, TrackedPromo } from "../insights/reports.js";
import { formatCents } from "../money.js";
import type { Insights } from "../pipeline.js";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const KIND_LABEL: Record<string, string> = {
  price_drop: "Price cut",
  price_increase: "Price rise",
  out_of_stock: "Out of stock",
  back_in_stock: "Restocked",
  new_product: "New product",
  removed_product: "Removed",
  promo_started: "Promo",
  promo_ended: "Promo ended",
};

const POSITION_LABEL: Record<ProductPosition["position"], string> = {
  cheapest: "Cheapest",
  matched: "Level",
  undercut: "Undercut",
  no_rival_in_stock: "Rivals out of stock",
};

/**
 * The manager's weekly report as one self-contained HTML file: money at stake,
 * what to do, what changed, and where every product stands. Opens offline and
 * can be emailed or shared as is.
 */
export function renderReport(insights: Insights, config: Config, options: { weekOf: Date; generatedAt?: Date; sample?: boolean }): string {
  const money = (c: number) => formatCents(c, insights.currency);
  // The currency sign on its own, for headings: "€", "$", or the code when there is no sign.
  const cur = money(0).replace(/[\d.,\s]/g, "") || (insights.currency ?? "");
  const t = insights.scorecard.totals;
  const raises = insights.recommendations.filter((r) => r.action === "raise");
  const headroom = raises.reduce((s, r) => s + (r.weeklyMarginImpactCents ?? 0), 0);
  const week = options.weekOf.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const generated = (options.generatedAt ?? new Date()).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });

  const tiles = [
    tile("Sales at risk", t.revenueAtRiskCents > 0 ? money(t.revenueAtRiskCents) : "None", "per week, from cheaper rivals", t.revenueAtRiskCents > 0 ? "bad" : "good"),
    tile("Margin you could add", headroom > 0 ? money(headroom) : "None", `per week, ${raises.length} price ${raises.length === 1 ? "rise" : "rises"} where you're cheapest`, headroom > 0 ? "good" : ""),
    tile("Undercut products", String(t.undercut), `of ${t.matchedProducts} you sell against competitors`, t.undercut > 0 ? "bad" : "good"),
    tile("Changes spotted", String(insights.items.length), "at your competitors this week", ""),
  ].join("");

  const positionBar =
    t.matchedProducts > 0
      ? `<div class="bar" role="img" aria-label="Cheapest on ${t.cheapest}, level on ${t.matched}, undercut on ${t.undercut}, rivals out of stock on ${t.noRivalInStock}">
          ${seg(t.cheapest, t.matchedProducts, "good", "Cheapest")}${seg(t.matched, t.matchedProducts, "neutral", "Level")}${seg(t.undercut, t.matchedProducts, "bad", "Undercut")}${seg(t.noRivalInStock, t.matchedProducts, "muted", "Rivals out of stock")}
        </div>
        <div class="legend">${[
          legend("good", "Cheapest", t.cheapest),
          legend("neutral", "Level", t.matched),
          legend("bad", "Undercut", t.undercut),
          legend("muted", "Rivals out of stock", t.noRivalInStock),
        ].join("")}</div>`
      : `<p class="empty">Confirm product matches to see where you stand.</p>`;

  const indexes = insights.scorecard.indexes
    .map((ix) => {
      const diff = Math.round((ix.index - 100) * 10) / 10;
      const cls = diff > 0.5 ? "bad" : diff < -0.5 ? "good" : "neutral";
      const label = diff === 0 ? "level" : diff > 0 ? `${diff}% pricier` : `${-diff}% cheaper`;
      return `<tr><td>${esc(ix.storeName)}<div class="sub">${ix.comparedProducts} shared products</div></td><td class="num">${ix.index.toFixed(1)}</td><td><span class="pill ${cls}">You are ${label}</span></td></tr>`;
    })
    .join("");

  const actions = insights.recommendations
    .slice(0, 10)
    .map((r) => {
      const v = r.weeklyMarginImpactCents;
      // For a hold, the money is what holding saves compared with the rejected cut.
      const impact =
        v === undefined ? "n/a" : r.action === "hold" ? `saves ${money(-v)}` : `${v >= 0 ? "+" : "−"}${money(Math.abs(v))}`;
      const recommended =
        r.action === "hold"
          ? `<span class="pill neutral">Hold</span>`
          : `${r.action === "raise" ? "▲" : "▼"} ${money(r.recommendedCents)}`;
      return `<tr>
        <td><a href="${esc(r.url)}">${esc(r.title)}</a><div class="sub">${esc(r.reason)}</div></td>
        <td class="num">${money(r.currentCents)}</td>
        <td class="num strong">${recommended}</td>
        <td class="num">${r.marginPercent !== undefined ? `${r.marginPercent.toFixed(0)}%` : "n/a"}</td>
        <td class="num ${v !== undefined && (v > 0 || r.action === "hold") ? "good-t" : ""}">${impact}</td>
      </tr>`;
    })
    .join("");

  const changes = insights.items
    .slice(0, 12)
    .map(
      (i) => `<li><span class="chip ${chipClass(i.event.kind)}">${KIND_LABEL[i.event.kind]}</span>
        <div><p>${esc(describeItem(i, insights.currency))}</p>${i.suggestion ? `<p class="sub"><b>Suggested:</b> ${esc(i.suggestion)}</p>` : ""}</div></li>`,
    )
    .join("");

  const rows = insights.scorecard.positions
    .slice(0, 50)
    .map((p) => {
      const r = p.cheapestRival;
      const gap = r ? `${r.gapPercent > 0 ? "+" : ""}${r.gapPercent.toFixed(1)}%` : "n/a";
      return `<tr>
        <td>${esc(p.product.title)}</td>
        <td class="num">${money(p.product.priceCents)}</td>
        <td>${r ? `${esc(r.storeName)} <span class="num">${money(r.priceCents)}</span>` : "n/a"}</td>
        <td class="num">${gap}</td>
        <td><span class="pill ${p.position === "undercut" ? "bad" : p.position === "cheapest" ? "good" : p.position === "matched" ? "neutral" : "muted"}">${POSITION_LABEL[p.position]}</span></td>
        <td class="num">${p.revenueAtRiskCents ? money(p.revenueAtRiskCents) : "n/a"}</td>
      </tr>`;
    })
    .join("");

  const promos = insights.patterns
    .map((p) => describePattern(p, options.generatedAt ?? new Date()))
    .filter((s): s is string => Boolean(s))
    .map((s) => `<li>${esc(s)}</li>`)
    .join("");

  const moveRows = insights.priceMoves
    .map((m) => {
      const pct = `${m.changePercent > 0 ? "+" : ""}${m.changePercent.toFixed(1)}%`;
      const value = m.valueCents !== undefined ? `<span class="bad-t">${money(m.valueCents)}</span><div class="sub">sales at risk / wk</div>` : `<span class="sub">No ${cur} figure</span><div class="sub">${esc(m.noValueReason ?? "")}</div>`;
      return `<tr>
        <td>${m.url ? `<a href="${esc(m.url)}">${esc(m.title)}</a>` : esc(m.title)}<div class="sub">${esc(m.competitor)}: ${esc(m.reason)}</div></td>
        <td class="num">${money(m.beforeCents)} → <b>${money(m.afterCents)}</b><div class="sub"><span class="pill ${m.direction === "down" ? "bad" : "good"}">${m.direction === "down" ? "▼" : "▲"} ${money(Math.abs(m.changeCents))}, ${pct}</span></div></td>
        <td class="num value">${value}</td>
      </tr>`;
    })
    .join("");

  const gapRows = (list: PriceGapAlert[]) =>
    list
      .slice(0, 25)
      .map(
        (g) => `<tr>
        <td><a href="${esc(g.url)}">${esc(g.title)}</a><div class="sub">${g.rivalsCompared} ${g.rivalsCompared === 1 ? "rival" : "rivals"} in stock</div></td>
        <td class="num">${money(g.yourPriceCents)}</td>
        <td>${esc(g.rivalName)} <span class="num">${money(g.rivalPriceCents)}</span></td>
        <td class="num strong bad-t">+${money(g.gapCents)}</td>
        <td class="num"><span class="pill bad">+${g.gapPercent.toFixed(1)}%</span></td>
      </tr>`,
      )
      .join("");
  const gapTable = (rows: string, against: string) =>
    `<div class="scroll"><table class="wide"><thead><tr><th>Your product</th><th class="num">Your price</th><th>${against}</th><th class="num">Gap (${cur})</th><th class="num">Gap (%)</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const cheaperRows = gapRows(insights.gaps.cheaperRivals);
  const aboveRows = gapRows(insights.gaps.pricedAbove);

  const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const promoRows = insights.promoTracker
    .slice(0, 30)
    .map((p: TrackedPromo) => {
      const offer = [p.percentOff ? `${p.percentOff}% off` : "", p.code ? `code ${p.code}` : ""].filter(Boolean).join(", ");
      const started = p.startedAt ? day(p.startedAt) : `<span class="sub">Before we started watching</span>`;
      const ended = p.running ? `<span class="pill bad">Running</span>` : p.endedAt ? day(p.endedAt) : `<span class="sub">Over, date not recorded</span>`;
      const length = p.days !== undefined ? `${p.days} ${p.days === 1 ? "day" : "days"}${p.running ? " so far" : ""}` : "n/a";
      return `<tr>
        <td><b>${esc(p.storeName)}</b><div>${esc(p.text)}</div>${offer ? `<div class="sub">${esc(offer)}</div>` : ""}</td>
        <td class="num">${started}</td>
        <td class="num">${ended}</td>
        <td class="num">${length}</td>
        <td><span class="sub">${esc(p.advice)}</span></td>
      </tr>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="The full weekly competitor report, from Undercut.">
<title>${esc(insights.merchant.name)} · Undercut weekly report</title>
<style>
${REPORT_CSS}</style>
</head>
<body>
<div class="wrap">
  <header>
    <div><div class="brand">Undercut</div><h1>${esc(insights.merchant.name)}: week of ${esc(week)}</h1></div>
    <div class="meta">${options.sample ? `<span class="pill neutral">Sample data</span> ` : ""}<span>Watching ${insights.competitors.length} competitors</span><span>Generated ${esc(generated)}</span></div>
  </header>

  <div class="tiles">${tiles}</div>

  <section id="brief">
    <h2>This week's brief</h2>
    <p class="explain">The biggest price moves your competitors made this week, most important first. A ${cur} figure is shown only where we can work it out from your data: it is the weekly sales a cheaper rival puts at risk, and needs the product paired and your weekly sales. Where we can't, you still see the move and why there is no figure.</p>
    ${
      moveRows
        ? `<div class="scroll"><table class="wide"><thead><tr><th>Product and why it matters</th><th class="num">Price move</th><th class="num">${cur} at stake</th></tr></thead><tbody>${moveRows}</tbody></table></div>`
        : `<p class="empty">No competitor changed a price this week.</p>`
    }
  </section>

  <section id="prices">
    <h2>Prices to change this week</h2>
    ${
      actions
        ? `<div class="scroll"><table class="wide"><thead><tr><th>Product</th><th class="num">Now</th><th class="num">Recommended</th><th class="num">Margin</th><th class="num">Margin / week</th></tr></thead><tbody>${actions}</tbody></table></div>`
        : `<p class="empty">No price changes recommended. Your prices sit where your rules want them.</p>`
    }
  </section>

  <section id="gaps">
    <h2>Price gap alerts</h2>
    <p class="explain">Products where you cost more than the competition, using only products you have paired and rivals that have them in stock. The gap is how much more you charge, in euros and as a percent of their price. A small gap is often fine if your brand, shipping or service is stronger; a large one is where shoppers are most likely to go elsewhere.</p>
    <h3>Priced well above the market</h3>
    <p class="sub">You are at least ${insights.gaps.abovePercent}% above the average price of every rival in stock. These are the first to review.</p>
    ${aboveRows ? gapTable(aboveRows, "Rival average") : `<p class="empty">None. No paired product is ${insights.gaps.abovePercent}% or more above the market average.</p>`}
    <h3>A rival is cheaper</h3>
    <p class="sub">At least one rival in stock sells it for less than you, but you are within ${insights.gaps.abovePercent}% of the market average.</p>
    ${cheaperRows ? gapTable(cheaperRows, "Cheapest rival") : `<p class="empty">None. No rival in stock is cheaper than you on a paired product.</p>`}
  </section>

  <div class="two">
    <section>
      <h2>Where you stand</h2>
      ${positionBar}
      ${indexes ? `<div class="scroll" style="margin-top:16px"><table><thead><tr><th>Competitor</th><th class="num">Price index</th><th></th></tr></thead><tbody>${indexes}</tbody></table></div>` : ""}
    </section>
    <section>
      <h2>Promotion forecast</h2>
      ${promos ? `<ul class="plain">${promos}</ul>` : `<p class="empty">Not enough promotion history yet. Forecasts appear once a competitor has run two campaigns.</p>`}
    </section>
  </div>

  <section id="promos">
    <h2>Promo tracker</h2>
    <p class="explain">Every sale, discount code and free-shipping offer we have seen on your competitors' sites in the last six months, with the day it started and ended. Dates are the first check that saw it start or stop, so they can be a day out. Use it to decide whether to match an offer or let it pass; most sales end within a week or two.</p>
    ${
      promoRows
        ? `<div class="scroll"><table class="wide"><thead><tr><th>Competitor and offer</th><th class="num">Started</th><th class="num">Ended</th><th class="num">Length</th><th>Match or skip?</th></tr></thead><tbody>${promoRows}</tbody></table></div>`
        : `<p class="empty">No competitor promotions seen yet. Offers appear here as soon as one shows on a competitor's homepage.</p>`
    }
  </section>

  <section>
    <h2>What changed</h2>
    ${changes ? `<ul class="changes">${changes}</ul>` : `<p class="empty">Nothing changed at your competitors this week.</p>`}
  </section>

  <section>
    <h2>Product scorecard</h2>
    ${
      rows
        ? `<div class="scroll"><table class="wide"><thead><tr><th>Your product</th><th class="num">Your price</th><th>Cheapest rival in stock</th><th class="num">Gap</th><th>Position</th><th class="num">Sales at risk / wk</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<p class="empty">Confirm product matches with <code>undercut matches</code> to fill this in.</p>`
    }
  </section>

  <footer>
    Sales at risk is an estimate: each 1% a cheaper rival undercuts you is assumed to put ${config.priceSensitivity}% of that product's weekly sales at risk, up to ${Math.round(config.maxShareAtRisk * 100)}%.
    Margin figures assume unit sales hold. Recommendations follow your pricing rules: ${esc(rulesSummary(config))}.
  </footer>
</div>
</body>
</html>
`;
}

function tile(label: string, value: string, note: string, tone: string): string {
  return `<div class="tile ${tone}"><span class="label">${esc(label)}</span><span class="value">${esc(value)}</span><span class="note">${esc(note)}</span></div>`;
}

function legend(cls: string, label: string, n: number): string {
  return n > 0 ? `<span><span class="k ${cls}"></span>${label} ${n}</span>` : "";
}

function seg(n: number, total: number, cls: string, label: string): string {
  return n > 0 ? `<span class="${cls}" style="width:${((n / total) * 100).toFixed(2)}%" title="${label}: ${n}"></span>` : "";
}

function chipClass(kind: string): string {
  if (kind === "price_drop" || kind === "promo_started" || kind === "new_product") return "bad";
  if (kind === "out_of_stock" || kind === "removed_product" || kind === "price_increase") return "good";
  return "muted";
}

function rulesSummary(config: Config): string {
  const p = config.pricing;
  const strategy =
    p.strategy === "beat" ? `${p.beatByPercent}% under the cheapest rival` : p.strategy === "match" ? "match the cheapest rival" : `${p.premiumPercent}% above the cheapest rival`;
  return `${strategy}, never below a ${p.minMarginPercent}% margin, at most a ${p.maxChangePercent}% change at a time`;
}

/** Shared by every Undercut report page. */
export const REPORT_CSS = `${STAMP}
${FONT_IMPORTS}
${TOKENS}
${BASE}
${CONTROLS}
/* ---- client report pages: a report on cotton sheets laid on the desk ---- */
body { background-color: var(--color-desk); background-image: radial-gradient(70% 60% at 0% 0%, var(--color-cotton), transparent 70%), var(--tex-desk); background-repeat: no-repeat, repeat; }
a { color: var(--color-ink); }
.wrap { max-width: 1080px; margin: 0 auto; padding: var(--space-2xl) var(--space-lg) var(--space-3xl); display: flex; flex-direction: column; gap: var(--space-xl); }
.wrap > header { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: var(--space-sm) var(--space-xl); padding-bottom: var(--space-lg); border-bottom: 1px solid var(--color-ink); }
h1 { margin: var(--space-xs) 0 0; font-size: var(--text-4xl); line-height: 1.02; max-width: 28ch; text-wrap: balance; }
.uc-nav ~ .wrap .brand { display: none; }
h2 { margin: 0 0 var(--space-md); font-size: var(--text-xl); }
h3 { margin: var(--space-lg) 0 var(--space-2xs); font-size: var(--text-md); letter-spacing: -0.01em; }
.meta { color: var(--color-muted); font-size: var(--text-sm); text-align: right; display: flex; flex-direction: column; gap: var(--space-2xs); align-items: flex-end; }
.brand { font-weight: 600; letter-spacing: -0.03em; font-size: var(--text-md); color: var(--color-ink); }
.brand::after { content: "."; color: var(--color-accent-2); }
.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); border-top: 1px solid var(--color-rule-2); border-bottom: 1px solid var(--color-rule-2); }
.tile { padding: var(--space-md) var(--space-md) var(--space-md) 0; display: flex; flex-direction: column; gap: var(--space-2xs); min-width: 0; }
.tile + .tile { padding-left: var(--space-md); border-left: 1px solid var(--color-rule-2); }
.tile .label { font-size: var(--text-sm); color: var(--color-muted); }
.tile .value { font-family: var(--font-outlier); font-size: var(--text-2xl); letter-spacing: -0.03em; font-variant-numeric: tabular-nums; line-height: 1.1; }
.tile.good, .tile.bad, .tile.neutral { background: none; }
.tile.bad .value { color: var(--color-down); } .tile.good .value { color: var(--color-up); }
.tile .note { font-size: var(--text-sm); color: var(--color-muted); }
section { background-color: var(--color-cotton); background-image: linear-gradient(100deg, var(--color-cotton), transparent 45%), var(--tex-cotton); border-radius: var(--radius-stock); padding: var(--space-xl); min-width: 0; box-shadow: var(--edge-stock), var(--cast-stock); }
.two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: var(--space-lg); }
.bar { display: flex; height: 12px; border-radius: 3px; overflow: hidden; background: var(--color-paper-2); }
.bar span { display: block; height: 100%; }
.legend { display: flex; flex-wrap: wrap; gap: var(--space-2xs) var(--space-md); margin-top: var(--space-sm); font-size: var(--text-sm); color: var(--color-muted); align-items: center; }
.k { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: var(--space-2xs); }
.good { background: var(--color-up-soft); color: var(--color-up); } .bad { background: var(--color-down-soft); color: var(--color-down); }
.neutral { background: var(--color-wait-soft); color: var(--color-wait); } .muted { background: var(--color-paper-2); color: var(--color-muted); }
.bar .good, .k.good { background: var(--color-up); } .bar .bad, .k.bad { background: var(--color-down); }
.bar .neutral, .k.neutral { background: var(--color-wait); } .bar .muted, .k.muted { background: var(--color-rule-2); }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: var(--text-sm); }
th { text-align: left; font-size: var(--text-xs); color: var(--color-muted); font-weight: 500; padding: var(--space-xs) var(--space-sm); border-bottom: 1px solid var(--color-ink); white-space: nowrap; }
td { padding: var(--space-sm); border-bottom: 1px solid var(--color-rule); vertical-align: top; }
th:first-child, td:first-child { padding-left: 0; } th:last-child, td:last-child { padding-right: 0; }
tr:last-child td { border-bottom: 0; }
.num { font-variant-numeric: tabular-nums; white-space: nowrap; }
td.num { font-family: var(--font-outlier); font-size: 0.82rem; }
td.num, th.num { text-align: right; }
td.num .sub, td.num .pill { font-family: var(--font-body); }
.strong { font-weight: 600; }
.good-t { color: var(--color-up); font-weight: 500; }
.bad-t { color: var(--color-down); font-weight: 500; }
.explain { margin: calc(var(--space-xs) * -1) 0 var(--space-lg); color: var(--color-muted); font-size: var(--text-sm); max-width: 70ch; }
td.value { min-width: 150px; white-space: normal; }
td.value .sub { max-width: 220px; margin-left: auto; }
.sub { color: var(--color-muted); font-size: var(--text-sm); margin: var(--space-3xs) 0 0; }
.pill { display: inline-block; padding: var(--space-3xs) var(--space-xs); border-radius: var(--radius-pill); font-size: var(--text-xs); font-weight: 500; white-space: nowrap; border: 0; }
ul.changes { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
ul.changes li { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: var(--space-md); align-items: start; padding: var(--space-sm) 0; border-bottom: 1px solid var(--color-rule); }
ul.changes li:last-child { border-bottom: 0; }
ul.changes p { margin: 0; }
.chip { font-size: var(--text-xs); font-weight: 500; padding: var(--space-3xs) var(--space-xs); border-radius: var(--radius-input); text-align: center; }
ul.plain { margin: 0; padding-left: var(--space-md); display: flex; flex-direction: column; gap: var(--space-xs); }
.empty { color: var(--color-muted); margin: 0; }
.wrap > footer { color: var(--color-muted); font-size: var(--text-sm); max-width: 80ch; }
table.wide td:first-child { min-width: 240px; }
@media (max-width: 60rem) {
  .wrap { padding: var(--space-xl) var(--space-md) var(--space-2xl); gap: var(--space-lg); }
  .wrap > header { grid-template-columns: minmax(0, 1fr); }
  .meta { text-align: left; align-items: flex-start; }
  h1 { font-size: var(--text-3xl); }
  section { padding: var(--space-lg) var(--space-md); }
  .tile + .tile { border-left: 0; padding-left: 0; }
  .tile { border-bottom: 1px solid var(--color-rule); }
}
@media (max-width: 520px) { ul.changes li { grid-template-columns: minmax(0, 1fr); gap: var(--space-2xs); } .chip { justify-self: start; } }
@media print { body { background: var(--color-cotton); } section { box-shadow: none; border: 1px solid var(--color-rule); break-inside: avoid; } }
`;
