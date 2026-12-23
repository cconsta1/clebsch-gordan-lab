// "How it works" figure: factorials as prime-exponent bars (plain SVG).
// Three small multiples on one scale: numerator, denominator, quotient.
// Dividing is subtracting bars.

const ROW_HEIGHT = 96;
const BAR_WIDTH = 22;
const SLOT = 44;
const LEFT = 112;

const text = (x, y, content, attrs = "") =>
  `<text x="${x}" y="${y}" font-size="12" ${attrs.includes("fill=") ? "" : 'fill="var(--muted)"'} ${attrs}>${content}</text>`;

// Column with a 4px rounded top, square at the baseline
const barPath = (x, baseline, height) => {
  if (height <= 0) return "";
  const r = Math.min(4, height);
  const top = baseline - height;
  return `M${x} ${baseline}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + BAR_WIDTH - r}` +
    `Q${x + BAR_WIDTH} ${top} ${x + BAR_WIDTH} ${top + r}V${baseline}Z`;
};

const barRow = ({ label, exponents, color }, rowIndex, primes, unit) => {
  const baseline = (rowIndex + 1) * ROW_HEIGHT;
  const bars = exponents.map((e, i) => {
    const x = LEFT + i * SLOT + (SLOT - BAR_WIDTH) / 2;
    const top = baseline - e * unit;
    return `<path d="${barPath(x, baseline, e * unit)}" fill="${color}" />` +
      text(x + BAR_WIDTH / 2, top - 5, e, 'text-anchor="middle" fill="var(--ink)" font-weight="600"');
  });
  const axis = `<line x1="${LEFT}" x2="${LEFT + primes.length * SLOT}" y1="${baseline}" y2="${baseline}" stroke="var(--chart-axis)" />`;
  return axis + text(0, baseline - 6, label, 'fill="var(--ink)"') + bars.join("");
};

const primeLabels = (primes, y) =>
  primes.map((p, i) => text(LEFT + i * SLOT + SLOT / 2, y, p, 'text-anchor="middle" fill="var(--faint)"')).join("");

// rows: [{ label, exponents, color }] over the same primes
export const primeBarsSvg = (primes, rows) => {
  const max = Math.max(1, ...rows.flatMap((r) => r.exponents));
  const unit = (ROW_HEIGHT - 26) / max;
  const width = LEFT + primes.length * SLOT + 8;
  const height = rows.length * ROW_HEIGHT + 24;
  return `<svg viewBox="0 0 ${width} ${height}" style="width:${width / 16}rem" class="block max-w-full h-auto" role="img" ` +
    `aria-label="Prime exponents as bars">` +
    rows.map((row, i) => barRow(row, i, primes, unit)).join("") +
    primeLabels(primes, rows.length * ROW_HEIGHT + 16) + text(LEFT - 8, rows.length * ROW_HEIGHT + 16, "prime", 'text-anchor="end" fill="var(--faint)"') +
    `</svg>`;
};
