import Link from "next/link";
import { getDb } from "@/db/client";
import { readSets } from "@/lib/fieldtypes";
import { circuitName } from "@/lib/workout";
import { dateIn } from "@/lib/time";
import { requireAccountId } from "@/server/session";
import { orNotFound } from "@/server/page";
import { getWorkout, getWorkoutEntry } from "@/server/workout";
import { Flash, MetricInput, WeightCallInput, button, card, formatDate, input } from "../../_components";
import { createEntryAction, updateEntryAction } from "../../actions";

/**
 * Log a workout, or check one: exercises down the side, rounds across, weight × reps in each cell, then the
 * weight call and a note per exercise. With `entry`, it edits that entry (e.g. one started from card photos).
 */
export default async function WorkoutLogPage({ searchParams }: { searchParams: Promise<{ s?: string; entry?: string; error?: string }> }) {
  const { s, entry: entryId, error } = await searchParams;
  const accountId = await requireAccountId();
  const db = getDb();
  const found = entryId ? await orNotFound(getWorkoutEntry(db, accountId, entryId)) : null;
  const { section, metrics, plan, loaded } = found ?? (await orNotFound(getWorkout(db, s ?? "", { accountId })));
  if (loaded.access.role !== "owner") return <p>Only the owner can log workouts here.</p>;
  const values = found?.values ?? new Map<string, unknown>();
  const exerciseIds = new Set(plan.circuits.flatMap((c) => c.exercises.map((e) => e.metric.id)));
  const others = metrics.filter((m) => !exerciseIds.has(m.id) && m.fieldType !== "log");
  const photos = others.flatMap((m) => (values.get(m.id) as { assetIds?: string[] } | undefined)?.assetIds ?? []);
  const today = dateIn(loaded.subject.timezone, new Date());
  const back = `/workout?s=${section.id}`;

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-2">
        <Link href={back} className="text-sm underline">‹ Workout</Link>
        {found && <span className="text-sm text-neutral-500">{formatDate(found.entry.effectiveDate)}</span>}
      </div>
      <h1 className="text-2xl font-semibold">{section.name}</h1>
      <Flash error={error} />

      {photos.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {photos.map((id) => (
            <a key={id} href={`/api/assets/${id}`} target="_blank" rel="noopener" className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/assets/${id}`} alt="Card photo" className="h-28 rounded border border-neutral-300 dark:border-neutral-700" />
            </a>
          ))}
        </div>
      )}

      <form action={found ? updateEntryAction : createEntryAction} className="space-y-4">
        <input type="hidden" name="jurnalId" value={section.jurnalId} />
        {found ? <input type="hidden" name="entryId" value={found.entry.id} /> : <input type="hidden" name="sectionId" value={section.id} />}
        <input type="hidden" name="back" value={back} />

        {plan.circuits.map((c) => (
          <section key={c.n ?? "none"} className={`${card} space-y-1`}>
            <h2 className="flex justify-between text-sm font-semibold">
              {circuitName(c)} <span className="font-normal text-neutral-500">lb × reps</span>
            </h2>
            {c.exercises.map((e) => {
              const log = readSets(values.get(e.metric.id));
              const name = `m_${e.metric.id}`;
              return (
                <div key={e.metric.id} className="space-y-2 border-t border-neutral-200 py-3 dark:border-neutral-800">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">{e.code && <span className="mr-1 text-xs font-normal text-neutral-500">{e.code}</span>}{e.metric.name}</span>
                    {e.target && <span className="text-xs text-neutral-500">{e.target}</span>}
                  </div>
                  <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${plan.rounds}, minmax(0, 1fr))` }}>
                    {Array.from({ length: plan.rounds }, (_, i) => (
                      <div key={i} className="space-y-0.5">
                        <div className="text-center text-xs text-neutral-500">Round {i + 1}</div>
                        <div className="flex items-center gap-0.5">
                          <input name={`${name}_weight_${i}`} inputMode="decimal" aria-label={`${e.metric.name}, round ${i + 1}, weight`} placeholder="lb" defaultValue={log.sets[i]?.weight ?? ""} className={`${input} h-10 w-full min-w-0 px-1 text-center text-base`} />
                          <span className="text-xs text-neutral-500">×</span>
                          <input name={`${name}_reps_${i}`} inputMode="numeric" aria-label={`${e.metric.name}, round ${i + 1}, reps`} placeholder="reps" defaultValue={log.sets[i]?.reps ?? ""} className={`${input} h-10 w-full min-w-0 px-1 text-center text-base`} />
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* A set beyond the planned rounds (an extra one logged elsewhere) is kept, not dropped on save. */}
                  {log.sets.slice(plan.rounds).map((set, i) => (
                    <span key={i}>
                      <input type="hidden" name={`${name}_weight_${plan.rounds + i}`} value={set.weight} />
                      <input type="hidden" name={`${name}_reps_${plan.rounds + i}`} value={set.reps} />
                    </span>
                  ))}
                  <div className="flex flex-wrap items-center gap-2">
                    <WeightCallInput name={`${name}_call`} value={log.call} />
                    <input name={`${name}_note`} defaultValue={log.note ?? ""} aria-label={`${e.metric.name} note`} placeholder="Note (dropped weight, skipped, …)" className={`${input} min-w-0 flex-1 py-2`} />
                  </div>
                </div>
              );
            })}
          </section>
        ))}

        {others.map((m) => (
          <label key={m.id} className="block text-sm">
            <span className="mb-1 block font-medium">{m.name}</span>
            <MetricInput metric={m} value={values.get(m.id)} />
          </label>
        ))}
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Date</span>
          <input type="date" name="date" max={today} defaultValue={found?.entry.effectiveDate ?? today} className={input} />
        </label>
        <button className={`${button} w-full py-3 text-base`}>{found ? "Save workout" : "Log workout"}</button>
      </form>
    </div>
  );
}
