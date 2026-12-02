import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { createEntry, listMyJurnals } from "@/server/journal";
import { seedMyJurnals } from "@/server/seed";
import { getWorkout, getWorkoutEntry, listWorkouts, recentEntries } from "@/server/workout";
import { makeAccount, testDb } from "./helpers";

let db: Db;
beforeEach(async () => {
  db = await testDb();
});

async function upperBody(accountId: string) {
  const fitness = (await listMyJurnals(db, accountId)).find((x) => x.name === "Fitness")!;
  const w = (await listWorkouts(db, accountId)).find((x) => x.jurnalId === fitness.id && x.section.name === "Upper Body Workout")!;
  return getWorkout(db, w.section.id, { accountId });
}

describe("workouts", () => {
  it("lists only sections with exercises, and reads a plan in circuits", async () => {
    const ann = await makeAccount(db, "Ann");
    await seedMyJurnals(db, ann.id);
    expect((await listWorkouts(db, ann.id)).map((w) => w.section.name)).toEqual(["Lower Body Workout", "Upper Body Workout"]);
    const { plan } = await upperBody(ann.id);
    expect(plan.rounds).toBe(3);
    expect(plan.circuits.map((c) => c.exercises.map((e) => `${e.code} ${e.metric.name}`))).toEqual([
      ["1-1 Bench Press", "1-2 Overhead Press", "1-3 Cable Overhead Triceps Extension", "1-4 Farmers Carries"],
      ["2-1 Cable Cross Lat Pull", "2-2 Barbell Bent Over Row", "2-3 EZ Bar Preacher Curls", "2-4 Laying Toe Touches"],
    ]);
  });

  it("saves an exercise with its note and call, and reads it back for checking", async () => {
    const ann = await makeAccount(db, "Ann");
    await seedMyJurnals(db, ann.id);
    const { section, plan } = await upperBody(ann.id);
    const bench = plan.circuits[0].exercises[0].metric;
    const v = { sets: [{ reps: 9, weight: 45 }, { reps: 5, weight: 40 }], note: "R2: 45 for 3, then 40 for 2", call: "down" };
    const entry = await createEntry(db, ann.id, section.id, { values: { [bench.id]: v } });
    const found = await getWorkoutEntry(db, ann.id, entry.id);
    expect(found.values.get(bench.id)).toEqual(v);
    expect((await recentEntries(db, section.id)).map((r) => r.entry.id)).toEqual([entry.id]);
  });

  it("hides another person's workout entries and sections", async () => {
    const ann = await makeAccount(db, "Ann");
    const bob = await makeAccount(db, "Bob");
    await seedMyJurnals(db, ann.id);
    const { section, plan } = await upperBody(ann.id);
    const entry = await createEntry(db, ann.id, section.id, { values: { [plan.circuits[0].exercises[0].metric.id]: { sets: [{ reps: 9, weight: 45 }] } } });
    await expect(getWorkoutEntry(db, bob.id, entry.id)).rejects.toMatchObject({ status: 404 });
    await expect(getWorkout(db, section.id, { accountId: bob.id })).rejects.toMatchObject({ status: 404 });
    await expect(getWorkout(db, "not-a-uuid", { accountId: ann.id })).rejects.toMatchObject({ status: 404 });
  });
});
