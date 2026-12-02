import { and, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { accounts, entries, entryValues, type HomeConfig } from "@/db/schema";
import { dateIn } from "@/lib/time";
import type { Metric, Section } from "@/lib/types";
import { UserError } from "./errors";
import { requireOwner } from "./gate";
import { listMyJurnals } from "./journal";
import { listWorkouts } from "./workout";

export type HomeSection = { jurnalId: string; section: Section; metrics: Metric[] };
export type HomeLog = { jurnalId: string; section: Section; metric: Metric };
export type Home = { morning?: HomeSection; evening?: HomeSection; food?: HomeLog; other?: HomeLog };

/** Everything the account owns that a tile could open: live sections with live metrics, and live running logs. */
export async function homeOptions(db: Db, accountId: string) {
  const sections: HomeSection[] = [];
  const logs: HomeLog[] = [];
  for (const jurnal of await listMyJurnals(db, accountId)) {
    const { allSections, allMetrics } = await requireOwner(db, accountId, jurnal.id);
    for (const section of allSections.filter((s) => !s.archivedAt)) {
      const metrics = allMetrics.filter((m) => m.sectionId === section.id && !m.archivedAt);
      if (metrics.length) sections.push({ jurnalId: jurnal.id, section, metrics });
      for (const metric of metrics.filter((m) => m.fieldType === "log")) logs.push({ jurnalId: jurnal.id, section, metric });
    }
  }
  return { sections, logs };
}

/**
 * What each tile opens: the saved choice, or until one is saved, a guess by name (a section called Morning,
 * a log called Diet or Food, ...). A saved choice that no longer exists (archived, deleted) falls back too.
 */
export async function resolveHome(db: Db, accountId: string, saved: HomeConfig | null): Promise<Home> {
  const { sections, logs } = await homeOptions(db, accountId);
  const section = (id: string | undefined, guess: RegExp) =>
    sections.find((s) => s.section.id === id) ?? sections.find((s) => !s.section.isDefault && guess.test(s.section.name));
  const food = logs.find((l) => l.metric.id === saved?.food) ?? logs.find((l) => /diet|food|meal/i.test(l.metric.name));
  const other =
    logs.find((l) => l.metric.id === saved?.other) ?? logs.find((l) => l !== food && /other|activit/i.test(l.metric.name));
  return { morning: section(saved?.morning, /morning/i), evening: section(saved?.evening, /evening|night/i), food, other };
}

export async function getHome(db: Db, accountId: string) {
  const [me] = await db.select().from(accounts).where(eq(accounts.id, accountId));
  return { me, home: await resolveHome(db, accountId, me.home), today: dateIn(me.timezone, new Date()) };
}

/** Save the tiles' choices; each must be the account's own live section (or running log). Blank clears it. */
export async function setHome(db: Db, accountId: string, input: HomeConfig) {
  const { sections, logs } = await homeOptions(db, accountId);
  const out: HomeConfig = {};
  for (const k of ["morning", "evening"] as const) {
    if (!input[k]) continue;
    if (!sections.some((s) => s.section.id === input[k])) throw new UserError("Pick one of your own sections");
    out[k] = input[k];
  }
  for (const k of ["food", "other"] as const) {
    if (!input[k]) continue;
    if (!logs.some((l) => l.metric.id === input[k])) throw new UserError("Pick one of your own running logs");
    out[k] = input[k];
  }
  await db.update(accounts).set({ home: out }).where(eq(accounts.id, accountId));
}

export type TileStatus = { morning: string; evening: string; food: string; workout: string };

/** One short line per tile about today: how much of a check-in is done, how much food is logged, the last workout. */
export async function tileStatus(db: Db, accountId: string, home: Home, today: string): Promise<TileStatus> {
  const checkin = async (h?: HomeSection) => {
    if (!h) return "Choose it in Settings";
    const [entry] = await db
      .select()
      .from(entries)
      .where(and(eq(entries.sectionId, h.section.id), eq(entries.effectiveDate, today)))
      .orderBy(desc(entries.addedAt))
      .limit(1);
    const yesno = h.metrics.filter((m) => m.fieldType === "yesno");
    if (!entry) return yesno.length ? `0 of ${yesno.length} checked` : "Not done yet";
    const values = await db.select().from(entryValues).where(eq(entryValues.entryId, entry.id));
    const yes = values.filter((v) => v.value === true && yesno.some((m) => m.id === v.metricId)).length;
    return yesno.length ? `${yes} of ${yesno.length} checked` : "Done today";
  };
  const logged = async (h?: HomeLog) => {
    if (!h) return "Choose it in Settings";
    const rows = await db
      .select({ value: entryValues.value })
      .from(entryValues)
      .innerJoin(entries, eq(entries.id, entryValues.entryId))
      .where(and(eq(entryValues.metricId, h.metric.id), eq(entries.effectiveDate, today)));
    const n = rows.reduce((sum, r) => sum + ((r.value as { lines?: unknown[] }).lines?.length ?? 0), 0);
    return n ? `${n} logged today` : "Nothing yet today";
  };
  const workout = async () => {
    const workouts = await listWorkouts(db, accountId);
    if (!workouts.length) return "No workouts set up";
    const [last] = await db
      .select()
      .from(entries)
      .where(inArray(entries.sectionId, workouts.map((w) => w.section.id)))
      .orderBy(desc(entries.effectiveDate), desc(entries.addedAt))
      .limit(1);
    if (!last) return "None logged yet";
    const name = workouts.find((w) => w.section.id === last.sectionId)!.section.name.replace(/\s+workout$/i, "");
    return last.effectiveDate === today ? `${name} today` : `Last: ${name}, ${shortDate(last.effectiveDate)}`;
  };
  const [morning, evening, food, w] = await Promise.all([checkin(home.morning), checkin(home.evening), logged(home.food), workout()]);
  return { morning, evening, food, workout: w };
}

const shortDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
