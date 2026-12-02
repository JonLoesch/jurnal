import type { Metric } from "./types";

export type PlanExercise = { metric: Metric; code: string; target: string };
export type Circuit = { n: number | null; exercises: PlanExercise[] };
export type Plan = { circuits: Circuit[]; rounds: number };

/**
 * A workout section's plan: its live exercises (sets metrics) in order, grouped into circuits by
 * `config.circuit`. Exercises without a circuit form one plain group. Rounds is the largest target set count.
 */
export function workoutPlan(metrics: Metric[]): Plan {
  const exercises = metrics
    .filter((m) => m.fieldType === "sets" && !m.archivedAt)
    .sort((a, b) => a.position - b.position);
  const circuits: Circuit[] = [];
  for (const m of exercises) {
    const n = Number.isInteger(m.config.circuit) ? (m.config.circuit as number) : null;
    let c = circuits.find((x) => x.n === n);
    if (!c) circuits.push((c = { n, exercises: [] }));
    const target = typeof m.config.target === "string" ? m.config.target : m.config.targetReps ? `${m.config.targetReps} reps` : "";
    c.exercises.push({ metric: m, code: n === null ? "" : `${n}-${c.exercises.length + 1}`, target });
  }
  circuits.sort((a, b) => (a.n ?? Infinity) - (b.n ?? Infinity));
  const rounds = Math.max(1, ...exercises.map((m) => Number(m.config.targetSets) || 3));
  return { circuits, rounds };
}

export const circuitName = (c: Circuit) => (c.n === null ? "Exercises" : `Circuit ${c.n}`);

/**
 * Put circuits on the two sides of a card, in order, with the rows as evenly split as possible.
 * One or two circuits get a side each.
 */
export function cardSides(circuits: Circuit[]): Circuit[][] {
  if (circuits.length <= 2) return circuits.map((c) => [c]);
  const rows = circuits.map((c) => c.exercises.length);
  const total = rows.reduce((a, b) => a + b, 0);
  let best = 1;
  let bestMax = Infinity;
  for (let k = 1; k < circuits.length; k++) {
    const front = rows.slice(0, k).reduce((a, b) => a + b, 0);
    const worst = Math.max(front, total - front);
    if (worst < bestMax) [best, bestMax] = [k, worst];
  }
  return [circuits.slice(0, best), circuits.slice(best)];
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * The printable 3x5 index card, landscape, one page per side: circuits as rows of exercises, rounds as columns,
 * a weight × reps blank in each cell, and ↓ = ↑ to circle for next time's weight. The printer can't print
 * within ~0.2in of the edge, so everything stays 0.25in in. Print it at 100% (see `print-card`).
 */
export function cardHtml(title: string, plan: Plan): string {
  const short = title.replace(/\s+workout$/i, "");
  const usable = 2.5; // inches of height inside the margins
  const headRow = 0.17;
  const setCell = `<td class="set"><div class="pair"><div class="box"></div><div class="x">×</div><div class="box"></div></div><div class="cap"><span>lb</span><span>reps</span></div></td>`;
  const roundHeads = Array.from({ length: plan.rounds }, (_, i) => `<th>Round ${i + 1}</th>`).join("");
  const side = (circuits: Circuit[]) => {
    const rowCount = circuits.reduce((n, c) => n + c.exercises.length, 0);
    const rowHeight = Math.min(0.57, (usable - headRow * circuits.length) / Math.max(rowCount, 1));
    const tables = circuits
      .map(
        (c) => `<table><colgroup><col class="ex">${"<col>".repeat(plan.rounds)}</colgroup>
<tr><th>${esc(short)} · ${circuitName(c)}</th>${roundHeads}</tr>
${c.exercises
  .map(
    (e) => `<tr style="height:${rowHeight.toFixed(3)}in"><td class="ex"><div class="name">${e.code ? `<span class="code">${e.code}</span> ` : ""}${esc(e.metric.name)}</div>${e.target ? `<div class="target">${esc(e.target)}</div>` : ""}<div class="call"><span>↓</span><span>=</span><span>↑</span></div></td>${setCell.repeat(plan.rounds)}</tr>`,
  )
  .join("\n")}
</table>`,
      )
      .join("\n");
    return `<div class="side">${tables}</div>`;
  };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)} card</title>
<style>
  @page { size: 5in 3in; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; }
  body { font-family: "DejaVu Sans", Arial, Helvetica, sans-serif; }
  .side { width: 5in; height: 3in; padding: 0.25in; break-after: page; overflow: hidden; }
  .side:last-of-type { break-after: auto; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  col.ex { width: 1.5in; }
  th { font-size: 6.5pt; font-weight: 400; color: #333; text-align: center; padding: 0 0 0.02in; height: ${headRow}in; }
  th:first-child { text-align: left; font-weight: 700; color: #000; font-size: 7.5pt; white-space: nowrap; }
  td { border: 1px solid #000; vertical-align: top; padding: 0.03in 0.04in; }
  td.ex { position: relative; }
  .name { font-size: 7.5pt; font-weight: 700; line-height: 1.1; }
  .code { font-weight: 400; color: #444; }
  .target { font-size: 6.5pt; color: #222; margin-top: 0.01in; }
  .call { position: absolute; right: 0.05in; bottom: 0.03in; display: flex; gap: 0.09in; font-size: 8.5pt; line-height: 1; }
  td.set { padding: 0 0.04in 0.01in; vertical-align: bottom; }
  .pair { display: flex; align-items: flex-end; justify-content: center; gap: 0.03in; }
  .box { width: 0.36in; height: 0.22in; border-bottom: 1px solid #000; }
  .x { font-size: 8pt; padding-bottom: 0.02in; }
  .cap { display: flex; justify-content: center; gap: 0.13in; font-size: 5pt; color: #555; }
  .cap span { width: 0.36in; text-align: center; }
  .hint { font: 14px system-ui, sans-serif; padding: 12px; max-width: 5in; }
  @media print { .hint { display: none; } }
</style>
</head>
<body>
<p class="hint">Print or save as PDF at 100% (no scaling, no margins). On the desktop: <code>print-card card.pdf</code>.</p>
${cardSides(plan.circuits).map(side).join("\n")}
</body>
</html>
`;
}
