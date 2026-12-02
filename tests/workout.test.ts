import { describe, expect, it } from "vitest";
import { cardHtml, cardSides, workoutPlan } from "@/lib/workout";
import type { Metric } from "@/lib/types";

let pos = 0;
const metric = (name: string, config: Record<string, unknown> = {}, extra: Partial<Metric> = {}): Metric => ({
  id: `m${pos}`,
  sectionId: "s",
  name,
  fieldType: "sets",
  config: { targetSets: 3, ...config },
  protected: false,
  position: pos++,
  archivedAt: null,
  createdAt: new Date(0),
  ...extra,
});

describe("workoutPlan", () => {
  it("groups exercises into circuits, numbered in order, and skips other metrics", () => {
    const plan = workoutPlan([
      metric("Lat Pull", { circuit: 2, target: "7–12 reps" }),
      metric("Bench Press", { circuit: 1, target: "7–12 reps" }),
      metric("Notes", {}, { fieldType: "richtext" }),
      metric("Farmers Carries", { circuit: 1, target: "24–30" }),
      metric("Old one", { circuit: 1 }, { archivedAt: new Date() }),
    ]);
    expect(plan.rounds).toBe(3);
    expect(plan.circuits.map((c) => [c.n, c.exercises.map((e) => `${e.code} ${e.metric.name} (${e.target})`)])).toEqual([
      [1, ["1-1 Bench Press (7–12 reps)", "1-2 Farmers Carries (24–30)"]],
      [2, ["2-1 Lat Pull (7–12 reps)"]],
    ]);
  });

  it("puts exercises without a circuit in one plain group, and falls back to the reps target", () => {
    const plan = workoutPlan([metric("Squat", { targetReps: 20, targetSets: 4 })]);
    expect(plan.rounds).toBe(4);
    expect(plan.circuits).toHaveLength(1);
    expect(plan.circuits[0]).toMatchObject({ n: null, exercises: [{ code: "", target: "20 reps" }] });
  });
});

describe("cardSides", () => {
  const c = (n: number, rows: number) => ({ n, exercises: Array.from({ length: rows }, () => ({ metric: metric("x"), code: "", target: "" })) });
  it("gives one or two circuits a side each", () => {
    expect(cardSides([c(1, 4), c(2, 4)]).map((s) => s.map((x) => x.n))).toEqual([[1], [2]]);
  });
  it("splits three circuits into two sides as evenly as it can, keeping their order", () => {
    expect(cardSides([c(1, 4), c(2, 4), c(3, 2)]).map((s) => s.map((x) => x.n))).toEqual([[1], [2, 3]]);
    expect(cardSides([c(1, 2), c(2, 2), c(3, 4)]).map((s) => s.map((x) => x.n))).toEqual([[1, 2], [3]]);
  });
});

describe("cardHtml", () => {
  it("prints a 5x3 page per side with every exercise, its target and the weight call", () => {
    const plan = workoutPlan([
      metric("Bench Press", { circuit: 1, target: "7–12 reps" }),
      metric("Lat <Pull>", { circuit: 2 }),
    ]);
    const html = cardHtml("Upper Body Workout", plan);
    expect(html).toContain("size: 5in 3in");
    expect(html.match(/class="side"/g)).toHaveLength(2);
    expect(html).toContain("Upper Body · Circuit 1");
    expect(html).toContain('<span class="code">1-1</span> Bench Press');
    expect(html).toContain("Lat &#60;Pull&#62;");
    expect(html.match(/class="call"/g)).toHaveLength(2);
    expect(html.match(/class="set"/g)).toHaveLength(6);
  });
});
