/**
 * Undercut's design system, shared by the admin app, the client report pages and the public pages.
 * One set of tokens (the Coral theme from Hallmark: warm grey paper, cotton stock, ink, one coral),
 * one base, one set of controls. Every colour and font in the app goes through a token declared here.
 */

/** Hallmark stamp: the first lines of every stylesheet the app serves. */
export const STAMP = `/* Hallmark · shape: app screen (admin, reports), Desk (/welcome) · genre: modern-minimal · theme: Coral (deal: manual, the three dealt were dark or mono and the owner asked for professional, trustworthy, pastel) · redesign: full
 * nav: kept shells (admin sidebar, report tab bar), edge nav on /welcome · footer: a mast, the wordmark over two links · hero: Desk (/welcome) · job: try (see a sample report)
 * signature: the week's suggested moves as cotton index cards, each with its money figure in mono · states: empty, running, failed, full
 * axes: light/grotesk-sans/warm · posture: restrained · contrast: pass · v2.0.0 */
/* Hallmark · pre-emit critique: P4 H4 E4 S4 R4 V4 · weakest: R, the admin keeps its sidebar shell; tables lead, cards only for the moves */
/* Hallmark · answered F4 · one ink primary per screen; the second action is a cotton card, Coral's pressed secondary, never a second fill */
/* Hallmark · answered 46a, 69, F1 · the figures, repeats and quotes on report pages are the report's own data */
/* Hallmark · dropped dark mode · Coral is a daylight material with one light from the left; reports are read on paper and screens alike */`;

/** Fonts as link tags (admin and public pages). */
export const FONT_LINKS = `<link rel="preconnect" href="https://api.fontshare.com" crossorigin><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&display=swap">`;

/** The same fonts as CSS imports, for the standalone report pages. Must sit at the top of a stylesheet. */
export const FONT_IMPORTS = `@import url("https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap");
@import url("https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&display=swap");`;

// Generated paper textures: two stitched turbulence layers, warm and faint. Inline so nothing extra is served.
const svgTex = (cloud: number, alpha: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${cloud}' numOctaves='2' stitchTiles='stitch' result='a'/><feTurbulence type='fractalNoise' baseFrequency='0.92' numOctaves='1' stitchTiles='stitch' result='b'/><feBlend in='a' in2='b' mode='multiply'/><feColorMatrix values='0 0 0 0 0.42 0 0 0 0 0.33 0 0 0 0 0.27 0 0 0 ${alpha} 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
  )}")`;

export const TOKENS = `:root {
  color-scheme: light;
  --space-3xs: 2px; --space-2xs: 4px; --space-xs: 8px; --space-sm: 12px; --space-md: 16px; --space-lg: 24px; --space-xl: 40px; --space-2xl: 64px; --space-3xl: 96px; --space-4xl: 144px;
  --text-xs: 0.75rem; --text-sm: 0.875rem; --text-md: 1rem; --text-lg: 1.2rem; --text-xl: 1.44rem; --text-2xl: 1.728rem; --text-3xl: 2.074rem; --text-4xl: 2.986rem; --text-5xl: clamp(2.6rem, 1.6rem + 3.2vw, 4.3rem);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1); --dur-micro: 120ms; --dur-short: 220ms; --dur-long: 420ms;
  --container: 1200px; --container-app: 1160px; --gutter: 64px;
  --color-paper: oklch(97% 0.006 55); --color-paper-2: oklch(94.5% 0.007 55); --color-paper-3: oklch(91.5% 0.009 55);
  --color-ink: oklch(21% 0.012 38); --color-ink-2: oklch(29% 0.013 40); --color-muted: oklch(47% 0.013 45);
  --color-rule: oklch(87% 0.009 55); --color-rule-2: oklch(81% 0.011 55);
  --color-accent: oklch(74% 0.125 30); --color-accent-ink: oklch(21% 0.012 38); --color-accent-2: oklch(52% 0.165 29); --color-focus: oklch(54% 0.17 30);
  --color-cotton: oklch(98.8% 0.0045 80); --color-desk: oklch(94.3% 0.008 64); --color-print: oklch(23% 0.012 38);
  --color-board: oklch(22% 0.011 40); --color-board-type: oklch(96.5% 0.006 70); --color-paid: oklch(55.5% 0.15 33);
  --color-up: oklch(44% 0.09 152); --color-up-soft: oklch(94.5% 0.028 152);
  --color-down: oklch(49% 0.15 27); --color-down-soft: oklch(94.5% 0.026 32);
  --color-wait: oklch(47% 0.09 70); --color-wait-soft: oklch(95% 0.03 80);
  --tex-cotton: ${svgTex(0.011, 0.05)}; --tex-desk: ${svgTex(0.018, 0.07)};
  --shade: 32% 0.03 50; --lit: 100% 0.005 80; --deep: 7% 0.01 40;
  --font-display: "General Sans", ui-sans-serif, system-ui, sans-serif; --font-body: var(--font-display);
  --font-outlier: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --radius-card: 8px; --radius-input: 6px; --radius-pill: 999px; --radius-stock: 8px;
  --edge-stock: inset 0 1px 0 oklch(var(--lit) / 0.9), inset 0 -1px 0 oklch(var(--shade) / 0.07), 0 0 0 0.5px oklch(var(--shade) / 0.22), 0 1px 0 oklch(var(--shade) / 0.12);
  --cast-stock: 6px 5px 10px -6px oklch(var(--shade) / 0.3); --cast-stock-lift: 12px 10px 18px -8px oklch(var(--shade) / 0.3);
  --press-groove: inset 1px 1.5px 2px oklch(var(--shade) / 0.16), inset -1px -1px 0 oklch(var(--lit) / 0.9), 0 0 0 0.5px oklch(var(--shade) / 0.2);
  --tracking-display: -0.03em; --display-weight: 600;

  /* Names the pages already use, mapped onto the system. */
  --bg: var(--color-paper); --card: var(--color-cotton); --surface: var(--color-cotton); --ink: var(--color-ink); --fg: var(--color-ink);
  --muted: var(--color-muted); --line: var(--color-rule); --soft: var(--color-paper-2); --muted-bg: var(--color-paper-2);
  --accent: var(--color-accent-2); --accent-ink: var(--color-board-type); --accent-soft: var(--color-paper-3); --accent-bg: var(--color-paper-3); --accent-line: var(--color-rule-2);
  --good: var(--color-up); --good-soft: var(--color-up-soft); --good-bg: var(--color-up-soft);
  --bad: var(--color-down); --bad-soft: var(--color-down-soft); --bad-bg: var(--color-down-soft);
  --warn: var(--color-wait); --warn-soft: var(--color-wait-soft); --neutral: var(--color-wait); --neutral-bg: var(--color-wait-soft);
  --sky-soft: var(--color-paper-2); --peach-soft: var(--color-paper-2); --mint-soft: var(--color-paper-2); --lilac-soft: var(--color-paper-2);
  --t1: var(--color-paper-2); --t2: var(--color-paper-2); --t3: var(--color-paper-2); --t4: var(--color-paper-2);
  --shadow: var(--edge-stock);
}`;

export const BASE = `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
html { scrollbar-color: var(--color-muted) var(--color-paper); scroll-padding-top: var(--space-3xl); }
body { margin: 0; background: var(--color-paper); color: var(--color-ink); font-family: var(--font-body); font-size: var(--text-md); line-height: 1.55; -webkit-font-smoothing: antialiased; caret-color: var(--color-accent-2); }
::selection { background: color-mix(in oklab, var(--color-accent) 30%, transparent); color: var(--color-ink); }
:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
a { color: inherit; text-decoration-thickness: 1px; text-underline-offset: 0.16em; text-decoration-color: var(--color-rule-2); }
a:hover { text-decoration-color: var(--color-accent-2); }
h1, h2 { text-wrap: balance; }
h1, h2, h3 { margin: 0; font-family: var(--font-display); font-weight: var(--display-weight); font-synthesis: none; letter-spacing: var(--tracking-display); line-height: 1.1; overflow-wrap: break-word; min-width: 0; }
p { margin: 0; text-wrap: pretty; }
img, video { max-width: 100%; height: auto; display: block; }
[hidden] { display: none !important; }
button, input, select, textarea { font: inherit; }
.num, .fig, td.num, th.num { font-variant-numeric: tabular-nums; }
.fig { font-family: var(--font-outlier); }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; } }`;

/** Paper objects and the two button recipes: ink (primary) and cotton card (secondary). */
export const CONTROLS = `.stock { background-color: var(--color-cotton); background-image: linear-gradient(100deg, var(--color-cotton), transparent 45%), var(--tex-cotton); color: var(--color-print); box-shadow: var(--edge-stock), var(--cast-stock); border-radius: var(--radius-stock); }
.desk { background-color: var(--color-desk); background-image: radial-gradient(90% 120% at 0% 30%, var(--color-cotton), transparent 62%), var(--tex-desk); }
.btn, button { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-xs); min-height: 40px; padding: 0 var(--space-md); border: 0; border-radius: var(--radius-stock); font-family: var(--font-body); font-size: var(--text-sm); font-weight: 500; line-height: 1.2; white-space: nowrap; text-decoration: none; cursor: pointer;
  background: var(--color-board); color: var(--color-board-type); text-shadow: 0 -0.75px 0 var(--color-ink); box-shadow: var(--cast-stock);
  transition: transform var(--dur-micro) var(--ease-out), box-shadow var(--dur-short) var(--ease-out), background-color var(--dur-short) var(--ease-out); }
.btn:hover, button:hover { transform: translateY(-1px); box-shadow: var(--cast-stock-lift); text-decoration: none; }
.btn:active, button:active { transform: translateY(1px); box-shadow: none; }
.btn:focus-visible, button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
button:disabled, .btn[aria-disabled="true"] { opacity: 0.55; cursor: not-allowed; transform: none; }
.btn.ghost, button.ghost { background-color: var(--color-cotton); background-image: var(--tex-cotton); color: var(--color-print); text-shadow: 0.5px 0.75px 0 var(--color-cotton); box-shadow: var(--edge-stock), var(--cast-stock); }
.btn.ghost:hover, button.ghost:hover { box-shadow: var(--edge-stock), var(--cast-stock-lift); }
button.quiet, .btn.quiet { background: transparent; color: var(--color-muted); box-shadow: none; text-shadow: none; padding: 0 var(--space-sm); }
button.quiet:hover, .btn.quiet:hover { color: var(--color-ink); background: var(--color-paper-2); transform: none; box-shadow: none; }
.btn.small, button.small { min-height: 32px; padding: 0 var(--space-sm); font-size: var(--text-sm); }
.btn.large { min-height: 48px; padding: 0 var(--space-lg); font-size: var(--text-md); }
button.danger { background: var(--color-down); }
.pill { display: inline-flex; align-items: center; gap: var(--space-2xs); padding: var(--space-3xs) var(--space-xs); border-radius: var(--radius-pill); font-size: var(--text-xs); font-weight: 500; white-space: nowrap; border: 1px solid var(--color-rule-2); background: transparent; color: var(--color-ink-2); }
.pill.good { border-color: color-mix(in oklab, var(--color-up) 40%, transparent); background: var(--color-up-soft); color: var(--color-up); }
.pill.warn, .pill.neutral { border-color: color-mix(in oklab, var(--color-wait) 40%, transparent); background: var(--color-wait-soft); color: var(--color-wait); }
.pill.bad { border-color: color-mix(in oklab, var(--color-down) 40%, transparent); background: var(--color-down-soft); color: var(--color-down); }
.pill.grey, .pill.muted { color: var(--color-muted); }
.pill.accent { color: var(--color-ink); }
.wordmark { font-family: var(--font-display); font-weight: 600; letter-spacing: -0.035em; font-size: 1.2rem; color: var(--color-ink); text-decoration: none; display: inline-flex; align-items: baseline; gap: 1px; }
.wordmark:hover { text-decoration: none; }
.wordmark b { font-weight: 600; color: var(--color-accent-2); }`;

/** Everything a stylesheet needs before its own rules. */
export const SYSTEM = `${STAMP}\n${TOKENS}\n${BASE}\n${CONTROLS}\n`;

/** The wordmark: the name, with the full stop pressed in coral. */
export const WORDMARK = `Undercut<b>.</b>`;
