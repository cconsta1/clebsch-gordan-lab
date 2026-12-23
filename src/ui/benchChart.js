// Log-log SVG chart: time per CG coefficient against j, old vs new method.
// Plain SVG; colors are CSS variables, so the chart follows the theme.

import { h, rootScale } from "./dom.js";
import { logMap, decadeBounds, oneTwoFiveTicks } from "../core/logScale.js";

const MARGIN = { top: 16, right: 150, bottom: 40, left: 64 };
const SERIES = [
  { key: "oldUs", label: "old: BigInt factorials", color: "var(--chart-series-2)" },
  { key: "newUs", label: "new: prime factorisation", color: "var(--chart-series)" },
];

const chartHeight = (width) => (width < 520 ? 260 : 320);

// 10^e microseconds as a readable duration
const durationLabel = (e) => {
  const us = 10 ** e;
  if (us < 1000) return `${us} µs`;
  if (us < 1e6) return `${us / 1000} ms`;
  return `${us / 1e6} s`;
};

export const formatUs = (us) => (us < 1000 ? `${us.toFixed(1)} µs` : us < 1e6 ? `${(us / 1000).toFixed(2)} ms` : `${(us / 1e6).toFixed(2)} s`);

const buildScales = (rows, [jMin, jMax], width) => {
  const height = chartHeight(width);
  const [yLo, yHi] = decadeBounds(rows.flatMap((r) => [r.oldUs, r.newUs]), { minSpan: 2 });
  const right = width - (width < 520 ? 16 : MARGIN.right);
  return {
    width, height, yLo, yHi, right,
    bottom: height - MARGIN.bottom,
    x: logMap([Math.log10(jMin) - 0.05, Math.log10(jMax) + 0.05], [MARGIN.left, right]),
    y: logMap([yLo, yHi], [height - MARGIN.bottom, MARGIN.top]),
  };
};

const text = (x, y, content, attrs = "") =>
  `<text x="${x}" y="${y}" font-size="12" ${attrs.includes("fill=") ? "" : 'fill="var(--faint)"'} ${attrs}>${content}</text>`;

const yGrid = (s) => {
  const out = [];
  for (let e = s.yLo; e <= s.yHi; e++) {
    const y = s.y(10 ** e);
    out.push(`<line x1="${MARGIN.left}" x2="${s.right}" y1="${y}" y2="${y}" stroke="var(--chart-grid)" />`,
      text(MARGIN.left - 8, y + 4, durationLabel(e), 'text-anchor="end"'));
  }
  return out.join("");
};

const xAxis = (s, domain) =>
  `<line x1="${MARGIN.left}" x2="${s.right}" y1="${s.bottom}" y2="${s.bottom}" stroke="var(--chart-axis)" />` +
  oneTwoFiveTicks(...domain).map((v) => {
    const x = s.x(v);
    return `<line x1="${x}" x2="${x}" y1="${s.bottom}" y2="${s.bottom + 4}" stroke="var(--chart-axis)" />` +
      text(x, s.bottom + 17, v, 'text-anchor="middle"');
  }).join("") + text(s.right, s.bottom + 34, "j", 'text-anchor="end" font-style="italic"');

// Lines and dots ignore the pointer, so hovering anywhere in a column hits its hit area
const seriesMarkup = (rows, s, { key, color }) => {
  if (rows.length === 0) return "";
  const points = rows.map((r) => [s.x(r.j).toFixed(1), s.y(r[key]).toFixed(1)]);
  const path = `<path d="M${points.map((p) => p.join(" ")).join("L")}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" />`;
  const dots = points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${color}" stroke="var(--surface)" stroke-width="2" />`);
  return `<g pointer-events="none">${path}${dots.join("")}</g>`;
};

// Direct labels at the right end of each line (wide charts only; the legend always shows)
const endLabels = (rows, s) =>
  s.width < 520 || rows.length === 0 ? "" : SERIES.map(({ key, label }) => {
    const last = rows.at(-1);
    return text(s.x(last.j) + 10, s.y(last[key]) + 4, label, 'fill="var(--muted)"');
  }).join("");

// One transparent column per j: hover or focus shows both series at that j
const hitColumns = (rows, s) =>
  rows.map((r, i) => {
    const x = s.x(r.j);
    return `<g class="bench-col" tabindex="0" data-i="${i}" data-x="${x.toFixed(1)}" role="img" ` +
      `aria-label="j = ${r.j}: old ${formatUs(r.oldUs)}, new ${formatUs(r.newUs)}" style="outline:none">` +
      `<rect x="${x - 14}" y="${MARGIN.top}" width="28" height="${s.bottom - MARGIN.top}" fill="transparent" />` +
      `<line class="bench-crosshair" x1="${x}" x2="${x}" y1="${MARGIN.top}" y2="${s.bottom}" stroke="var(--chart-axis)" /></g>`;
  }).join("");

const svgMarkup = (rows, domain, width) => {
  const s = buildScales(rows, domain, width);
  return `<svg width="100%" viewBox="0 0 ${s.width} ${s.height}" class="block select-none" ` +
    `role="img" aria-label="Time per coefficient against j, log-log, old and new method">` +
    yGrid(s) + xAxis(s, domain) + hitColumns(rows, s) +
    SERIES.map((series) => seriesMarkup(rows, s, series)).join("") + endLabels(rows, s) + `</svg>`;
};

// ---------------------------------------------------------------------------
// Legend and tooltip
// ---------------------------------------------------------------------------

export const legend = () =>
  h("div", { class: "flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted" }, SERIES.map(({ label, color }) =>
    h("span", { class: "inline-flex items-center gap-2" }, [
      h("span", { class: "inline-block h-0.5 w-4", style: `background:${color}` }), label,
    ])));

const tooltipRows = (row) => [
  h("p", { class: "font-medium text-ink" }, [`j = ${row.j}`]),
  ...SERIES.map(({ key, label, color }) => h("p", { class: "mt-1 flex items-center gap-2 text-muted" }, [
    h("span", { class: "inline-block h-0.5 w-3", style: `background:${color}` }),
    h("span", { class: "font-semibold tabular-nums text-ink" }, [formatUs(row[key])]), label.split(":")[0],
  ])),
  h("p", { class: "mt-1 text-muted" }, [`speedup ${row.speedup.toFixed(1)}×`]),
];

const attachTooltip = (container, tooltip, getRows) => {
  const show = (event) => {
    const col = event.target.closest?.(".bench-col");
    if (!col) return;
    tooltip.replaceChildren(...tooltipRows(getRows()[Number(col.dataset.i)]));
    tooltip.hidden = false;
    const x = Number(col.dataset.x) * rootScale();
    tooltip.style.left = `${Math.max(4, Math.min(x + 14, container.clientWidth - tooltip.offsetWidth - 4))}px`;
    tooltip.style.top = "8px";
  };
  container.addEventListener("pointerover", show);
  container.addEventListener("focusin", show);
  container.addEventListener("pointerleave", () => (tooltip.hidden = true));
  container.addEventListener("focusout", () => (tooltip.hidden = true));
};

export const createBenchChart = (container) => {
  let rows = [], domain = [50, 2000];
  const tooltip = h("div", { class: "chart-tooltip", hidden: true });

  const draw = () => {
    const width = container.clientWidth;
    if (!width) return;
    // Drawn at 16px-root size and scaled, so labels grow with the page's type
    container.innerHTML = svgMarkup(rows, domain, width / rootScale());
    container.append(tooltip);
  };

  attachTooltip(container, tooltip, () => rows);
  new ResizeObserver(() => requestAnimationFrame(draw)).observe(container);

  return {
    render: (nextRows, nextDomain) => {
      rows = nextRows;
      domain = nextDomain;
      draw();
    },
  };
};
