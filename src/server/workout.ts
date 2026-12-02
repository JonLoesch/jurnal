import { desc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { entries, entryValues, sections } from "@/db/schema";
import { workoutPlan } from "@/lib/workout";
import { notFound } from "./errors";
import { UUID, loadForViewer, requireOwner, type Viewer } from "./gate";
import { listMyJurnals } from "./journal";

/** One workout section as the viewer may see it: its plan, plus its other metrics (Notes) for the log form. */
export async function getWorkout(db: Db, sectionId: string, viewer: Viewer) {
  if (!UUID.test(sectionId)) throw notFound();
  const [section] = await db.select().from(sections).where(eq(sections.id, sectionId));
  if (!section) throw notFound();
  const loaded = await loadForViewer(db, section.jurnalId, viewer);
  if (!loaded.access.sectionIds.has(sectionId) || section.archivedAt) throw notFound();
  const metrics = loaded.allMetrics.filter((m) => m.sectionId === sectionId && loaded.access.metricIds.has(m.id) && !m.archivedAt);
  return { loaded, section, metrics, plan: workoutPlan(metrics) };
}

/** One of the owner's workout entries with its values by metric, for checking and editing it. */
export async function getWorkoutEntry(db: Db, accountId: string, entryId: string) {
  if (!UUID.test(entryId)) throw notFound();
  const [entry] = await db.select().from(entries).where(eq(entries.id, entryId));
  if (!entry) throw notFound();
  const workout = await getWorkout(db, entry.sectionId, { accountId });
  if (workout.loaded.access.role !== "owner") throw notFound();
  const rows = await db.select().from(entryValues).where(eq(entryValues.entryId, entryId));
  return { ...workout, entry, values: new Map(rows.map((r) => [r.metricId, r.value])) };
}

/** The latest entries in one section, newest first, with their values by metric. Callers check access first. */
export async function recentEntries(db: Db, sectionId: string, limit = 5) {
  const rows = await db.select().from(entries).where(eq(entries.sectionId, sectionId)).orderBy(desc(entries.effectiveDate), desc(entries.addedAt)).limit(limit);
  const values = rows.length ? await db.select().from(entryValues).where(inArray(entryValues.entryId, rows.map((r) => r.id))) : [];
  return rows.map((entry) => ({ entry, values: new Map(values.filter((v) => v.entryId === entry.id).map((v) => [v.metricId, v.value])) }));
}

/** The account's own workout sections: live sections that have at least one exercise, across its jurnals. */
export async function listWorkouts(db: Db, accountId: string) {
  const out: { jurnalId: string; jurnalName: string; section: typeof sections.$inferSelect }[] = [];
  for (const jurnal of await listMyJurnals(db, accountId)) {
    const { allSections, allMetrics } = await requireOwner(db, accountId, jurnal.id);
    for (const s of allSections)
      if (!s.archivedAt && allMetrics.some((m) => m.sectionId === s.id && m.fieldType === "sets" && !m.archivedAt))
        out.push({ jurnalId: jurnal.id, jurnalName: jurnal.name, section: s });
  }
  return out;
}
