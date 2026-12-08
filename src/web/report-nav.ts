import { WORDMARK } from "./design.js";
import { esc } from "./http.js";

/** The bar across the top of a client's report pages: brand, the report views and the CSV download. */
export const reportNav = {
  css: `<style>
.uc-nav { background: var(--color-paper); border-bottom: 1px solid var(--color-rule-2); position: sticky; top: 0; z-index: 5; }
.uc-nav .in { max-width: 1080px; margin: 0 auto; padding: 0 var(--space-lg); min-height: 60px; display: flex; gap: var(--space-xs) var(--space-lg); align-items: center; flex-wrap: wrap; }
.uc-nav .wordmark { margin-right: auto; }
.uc-nav .wordmark span { color: var(--color-muted); font-weight: 500; letter-spacing: -0.01em; font-size: var(--text-sm); margin-left: var(--space-sm); }
.uc-nav nav { display: flex; gap: var(--space-2xs); overflow-x: auto; }
.uc-nav nav a { display: inline-flex; align-items: center; min-height: 36px; padding: 0 var(--space-sm); border-radius: var(--radius-input); color: var(--color-ink-2); font-weight: 500; font-size: var(--text-sm); text-decoration: none; white-space: nowrap; transition: background-color var(--dur-micro) var(--ease-out); }
.uc-nav nav a:hover { background: var(--color-paper-2); color: var(--color-ink); }
.uc-nav nav a.on { background: var(--color-cotton); color: var(--color-ink); box-shadow: var(--edge-stock); }
@media (max-width: 40rem) { .uc-nav .in { padding: var(--space-xs) var(--space-md); } }
@media print { .uc-nav { display: none; } }
</style>`,
  html({ base, current, hasStore, clientName }: { base: string; current: "summary" | "details" | "market" | "health"; hasStore: boolean; clientName: string }): string {
    const link = (href: string, label: string, on: boolean) => `<a href="${href}"${on ? ' class="on"' : ""}>${label}</a>`;
    return `<div class="uc-nav"><div class="in"><span class="wordmark">${WORDMARK}<span>for ${esc(clientName)}</span></span><nav aria-label="Report">${
      (hasStore ? link(base, "This week", current === "summary") + link(`${base}/details`, "Full details", current === "details") : "") +
      link(`${base}/market`, "Market view", current === "market") +
      (hasStore ? link(`${base}/health`, "Site health", current === "health") : "") +
      (hasStore ? link(`${base}/prices.csv`, "Price changes (CSV)", false) : "")
    }</nav></div></div>`;
  },
};
