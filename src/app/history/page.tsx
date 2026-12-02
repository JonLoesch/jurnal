import Link from "next/link";
import { getDb } from "@/db/client";
import { getFeed, listMyJurnals, type FeedEntry } from "@/server/journal";
import { requireAccountId } from "@/server/session";
import type { Metric, Section } from "@/lib/types";
import { ValueView, card, formatDate } from "../_components";

type Item = { e: FeedEntry; jurnalId: string; jurnalName: string; tz: string; section?: Section; metrics: Map<string, Metric>; isWorkout: boolean };

/** Everything in the account's own jurnals in one feed, newest first, grouped by day. */
export default async function HistoryPage() {
  const accountId = await requireAccountId();
  const db = getDb();
  const items: Item[] = [];
  for (const jurnal of await listMyJurnals(db, accountId)) {
    const { loaded, feed } = await getFeed(db, jurnal.id, { accountId }, { limit: 200 });
    const sections = new Map(loaded.allSections.map((s) => [s.id, s]));
    const metrics = new Map(loaded.allMetrics.map((m) => [m.id, m]));
    const workoutSections = new Set(loaded.allMetrics.filter((m) => m.fieldType === "sets").map((m) => m.sectionId));
    for (const e of feed)
      items.push({ e, jurnalId: jurnal.id, jurnalName: jurnal.name, tz: loaded.subject.timezone, section: sections.get(e.sectionId), metrics, isWorkout: workoutSections.has(e.sectionId) });
  }
  // Newest day first; within a day, the latest written first.
  items.sort((a, b) => b.e.effectiveDate.localeCompare(a.e.effectiveDate) || (b.e.addedAt?.getTime() ?? 0) - (a.e.addedAt?.getTime() ?? 0));
  const shown = items.slice(0, 200);
  const days = new Map<string, Item[]>();
  for (const it of shown) days.set(it.e.effectiveDate, [...(days.get(it.e.effectiveDate) ?? []), it]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">History</h1>
      {shown.length === 0 && <p className="text-sm text-neutral-500">Nothing logged yet.</p>}
      {[...days.entries()].map(([date, list]) => (
        <section key={date}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">{formatDate(date)}</h2>
          <ul className="space-y-2">
            {list.map(({ e, jurnalId, jurnalName, tz, section, metrics, isWorkout }) => (
              <li key={e.id} className={`${card} space-y-1 text-sm`}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-teal-700 dark:text-teal-400">
                    {section && !section.isDefault ? section.name : jurnalName}
                    {e.effectiveTime && <span className="ml-2 font-normal text-neutral-500">{e.effectiveTime}</span>}
                  </span>
                  <Link href={isWorkout ? `/workout/log?entry=${e.id}` : `/j/${jurnalId}`} className="text-neutral-500 underline">
                    {isWorkout ? "Check" : "Open"}
                  </Link>
                </div>
                <dl className="space-y-1">
                  {[...e.values].sort((a, b) => (metrics.get(a.metricId)?.position ?? 0) - (metrics.get(b.metricId)?.position ?? 0)).map((v) => {
                    const m = metrics.get(v.metricId);
                    if (!m) return null;
                    return (
                      <div key={v.metricId} className="flex gap-2">
                        <dt className="w-28 shrink-0 text-neutral-500">{m.name}</dt>
                        <dd className="min-w-0 flex-1"><ValueView metric={m} value={v.value} tz={tz} /></dd>
                      </div>
                    );
                  })}
                </dl>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
