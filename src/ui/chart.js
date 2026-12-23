// Log-log SVG chart of |float - exact| against j. Plain SVG, no library.
// Colors come from CSS variables, so the chart follows the theme without redrawing.
// Scale math lives in core/logScale.js.

import { h, rootScale } from "./dom.js";
import { logMap, decadeBounds, decadeTicks, oneTwoFiveTicks, powerLabel, pointKind, sci } from "../core/logScale.js";

const MARGIN = { top: 24, right: 16, bottom: 40, left: 56 };
const FLOOR_EXPONENT = -17; // always show down to 1e-17, below machine epsilon
const MIN_TOP_EXPONENT = 1; // always show the "error > 1" line
const X_PAD_DECADES = 0.06; // keep edge points off the axes

const chartHeight = (width) => (width < 520 ? 280 : 340);

const buildScales = (rows, [jMin, jMax], width) => {
  const height = chartHeight(width);
  const [lo, hi] = decadeBounds(rows.map((r) => r.absError));
  const yLo = Math.min(lo, FLOOR_EXPONENT), yHi = Math.max(hi, MIN_TOP_EXPONENT);
  const xDecades = [Math.log10(jMin) - X_PAD_DECADES, Math.log10(jMax) + X_PAD_DECADES];
  return {
    width, height, yLo, yHi,
    x: logMap(xDecades, [MARGIN.left, width - MARGIN.right]),
    y: logMap([yLo, yHi], [height - MARGIN.bottom, MARGIN.top]),
    bottom: height - MARGIN.bottom,
    right: width - MARGIN.right,
  };
};

// Where a row is drawn: zero errors sit on the floor, overflow at the top
const pointY = (row, s) => {
  const kind = pointKind(row.absError);
  if (kind === "zero") return s.bottom;
  if (kind === "overflow") return MARGIN.top;
  return s.y(row.absError);
};

const text = (x, y, content, attrs = "") =>
  `<text x="${x}" y="${y}" font-size="12" ${attrs.includes("fill=") ? "" : 'fill="var(--faint)"'} ${attrs}>${content}</text>`;

const yGrid = (s) =>
  decadeTicks(s.yLo, s.yHi, s.height < 300 ? 6 : 9).map((e) => {
    const y = s.y(10 ** e);
    return `<line x1="${MARGIN.left}" x2="${s.right}" y1="${y}" y2="${y}" stroke="var(--chart-grid)" />` +
      text(MARGIN.left - 8, y + 4, powerLabel(e), 'text-anchor="end"');
  }).join("");

const xTickValues = ([jMin, jMax], width) =>
  oneTwoFiveTicks(jMin, jMax).filter((v) => width >= 520 || /^1/.test(String(v)));

const xAxis = (s, xDomain) =>
  `<line x1="${MARGIN.left}" x2="${s.right}" y1="${s.bottom}" y2="${s.bottom}" stroke="var(--chart-axis)" />` +
  xTickValues(xDomain, s.width).map((v) => {
    const x = s.x(v);
    return `<line x1="${x}" x2="${x}" y1="${s.bottom}" y2="${s.bottom + 4}" stroke="var(--chart-axis)" />` +
      text(x, s.bottom + 17, v, 'text-anchor="middle"');
  }).join("") +
  text(s.right, s.bottom + 34, "j", 'text-anchor="end" font-style="italic"');

// Shaded band where the error exceeds 1: the float result carries no information
const meaninglessZone = (s) => {
  const y1 = s.y(1);
  if (y1 - MARGIN.top < 2) return "";
  return `<rect x="${MARGIN.left}" y="${MARGIN.top}" width="${s.right - MARGIN.left}" height="${y1 - MARGIN.top}" fill="var(--chart-danger-wash)" />` +
    text(MARGIN.left + 8, MARGIN.top + 15, "error &gt; 1: float result is meaningless", 'fill="var(--danger)"');
};

// On narrow charts the label would collide with points; the caption explains the line
const epsilonLine = (s) => {
  const y = s.y(Number.EPSILON);
  const label = s.width >= 520 ? text(s.right - 4, y - 5, "machine ε ≈ 2.2 × 10⁻¹⁶", 'text-anchor="end"') : "";
  return `<line x1="${MARGIN.left}" x2="${s.right}" y1="${y}" y2="${y}" stroke="var(--chart-axis)" />` + label;
};

// Line through the on-scale points, broken at zero/overflow points
const seriesPath = (rows, s) => {
  let d = "", pen = false;
  for (const row of rows) {
    const onScale = pointKind(row.absError) === "value";
    if (onScale) d += `${pen ? "L" : "M"}${s.x(row.j).toFixed(1)} ${s.y(row.absError).toFixed(1)}`;
    pen = onScale;
  }
  return `<path d="${d}" fill="none" stroke="var(--chart-series)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`;
};

const markerFill = (kind) =>
  kind === "zero" ? "var(--surface)" : kind === "overflow" ? "var(--danger-line)" : "var(--chart-series)";

// Each point: a 24px transparent hit area plus a ringed 9px marker
const point = (row, i, s) => {
  const x = s.x(row.j).toFixed(1), y = pointY(row, s).toFixed(1), kind = pointKind(row.absError);
  const stroke = kind === "zero" ? 'stroke="var(--chart-series)" stroke-width="2"' : 'stroke="var(--surface)" stroke-width="2"';
  return `<g class="chart-pt" tabindex="0" role="img" data-i="${i}" data-x="${x}" data-y="${y}" ` +
    `aria-label="j = ${row.j}: error ${sci(row.absError)}" style="cursor:default;outline:none">` +
    `<circle cx="${x}" cy="${y}" r="12" fill="transparent" />` +
    `<circle class="chart-dot" cx="${x}" cy="${y}" r="4.5" fill="${markerFill(kind)}" ${stroke} /></g>`;
};

const svgMarkup = (rows, xDomain, width) => {
  const s = buildScales(rows, xDomain, width);
  return `<svg width="100%" viewBox="0 0 ${s.width} ${s.height}" class="block select-none" ` +
    `role="img" aria-label="Absolute error of the float result against j, log-log scale">` +
    meaninglessZone(s) + yGrid(s) + epsilonLine(s) + xAxis(s, xDomain) +
    text(MARGIN.left, 12, "|float − exact|", 'fill="var(--muted)"') +
    seriesPath(rows, s) + rows.map((row, i) => point(row, i, s)).join("") + `</svg>`;
};

// ---------------------------------------------------------------------------
// Tooltip (hover and keyboard focus show the same thing)
// ---------------------------------------------------------------------------

const tooltipRows = (row) => [
  h("p", { class: "text-sm font-semibold tabular-nums text-ink" }, [row.absError === 0 ? "exact match (error 0)" : `error ${sci(row.absError)}`]),
  h("p", { class: "mt-1 text-muted" }, [`j = ${row.j}, m = ${row.m}`]),
  h("p", { class: "font-mono text-muted" }, [`exact  ${row.exactDecimal.slice(0, 14)}…`]),
  h("p", { class: "font-mono text-muted" }, [`float  ${row.float.toPrecision(8)}`]),
];

const placeTooltip = (tooltip, target, container) => {
  const x = Number(target.dataset.x) * rootScale(), y = Number(target.dataset.y) * rootScale();
  const maxLeft = container.clientWidth - tooltip.offsetWidth - 4;
  tooltip.style.left = `${Math.max(4, Math.min(x + 14, maxLeft))}px`;
  tooltip.style.top = `${Math.max(0, y - tooltip.offsetHeight - 10)}px`;
};

const attachTooltip = (container, tooltip, getRows) => {
  const show = (event) => {
    const target = event.target.closest?.(".chart-pt");
    if (!target) return;
    tooltip.replaceChildren(...tooltipRows(getRows()[Number(target.dataset.i)]));
    tooltip.hidden = false;
    placeTooltip(tooltip, target, container);
  };
  const hide = () => (tooltip.hidden = true);
  container.addEventListener("pointerover", show);
  container.addEventListener("focusin", show);
  container.addEventListener("pointerleave", hide);
  container.addEventListener("focusout", hide);
};

export const createErrorChart = (container) => {
  let rows = [], xDomain = [1, 500];
  const tooltip = h("div", { class: "chart-tooltip", hidden: true });

  const draw = () => {
    const width = container.clientWidth;
    if (!width) return; // hidden tab; the ResizeObserver redraws when shown
    // Drawn at 16px-root size and scaled, so labels grow with the page's type
    container.innerHTML = svgMarkup(rows, xDomain, width / rootScale());
    container.append(tooltip);
  };

  attachTooltip(container, tooltip, () => rows);
  new ResizeObserver(() => requestAnimationFrame(draw)).observe(container);

  return {
    render: (nextRows, nextDomain) => {
      rows = nextRows;
      xDomain = nextDomain;
      draw();
    },
  };
};
