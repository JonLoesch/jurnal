import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { appendLogLine, createEntry, createJurnal, addSection, addMetric } from "@/server/journal";
import { seedMyJurnals } from "@/server/seed";
import { getHome, setHome, tileStatus } from "@/server/home";
import { makeAccount, testDb } from "./helpers";

let db: Db;
beforeEach(async () => {
  db = await testDb();
});

describe("home tiles", () => {
  it("guesses each tile's section or log by name until a choice is saved", async () => {
    const ann = await makeAccount(db, "Ann");
    await seedMyJurnals(db, ann.id);
    const { home } = await getHome(db, ann.id);
    expect(home.morning?.section.name).toBe("Morning");
    expect(home.evening?.section.name).toBe("Evening");
    expect(home.food?.metric.name).toBe("Diet");
    expect(home.other?.metric.name).toBe("Other activity");
  });

  it("saves choices, and only the account's own sections and logs", async () => {
    const ann = await makeAccount(db, "Ann");
    const bob = await makeAccount(db, "Bob");
    await seedMyJurnals(db, ann.id);
    const j = await createJurnal(db, ann.id, "Diary");
    const dawn = await addSection(db, ann.id, j.id, "Dawn");
    await addMetric(db, ann.id, dawn.id, { name: "Slept well", fieldType: "yesno" });
    await setHome(db, ann.id, { morning: dawn.id });
    expect((await getHome(db, ann.id)).home.morning?.section.name).toBe("Dawn");

    const { home } = await getHome(db, ann.id);
    await expect(setHome(db, bob.id, { morning: dawn.id })).rejects.toThrow("your own sections");
    await expect(setHome(db, ann.id, { food: home.morning!.metrics[0].id })).rejects.toThrow("running logs");
  });

  it("sums up today on each tile", async () => {
    const ann = await makeAccount(db, "Ann");
    await seedMyJurnals(db, ann.id);
    const { home, today } = await getHome(db, ann.id);
    let s = await tileStatus(db, ann.id, home, today);
    expect(s).toEqual({ morning: "0 of 4 checked", evening: "0 of 3 checked", food: "Nothing yet today", workout: "None logged yet" });

    const [stretched, woke] = home.morning!.metrics;
    await createEntry(db, ann.id, home.morning!.section.id, { values: { [stretched.id]: true, [woke.id]: false } });
    await appendLogLine(db, ann.id, home.food!.metric.id, { text: "oatmeal" });
    await appendLogLine(db, ann.id, home.food!.metric.id, { text: "salad" });
    s = await tileStatus(db, ann.id, home, today);
    expect(s.morning).toBe("1 of 4 checked");
    expect(s.food).toBe("2 logged today");
  });
});
