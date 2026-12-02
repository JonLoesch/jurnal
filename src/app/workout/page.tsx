import Link from "next/link";
import { getDb } from "@/db/client";
import { circuitName } from "@/lib/workout";
import { readSets } from "@/lib/fieldtypes";
import { requireAccountId } from "@/server/session";
import { orNotFound } from "@/server/page";
import { getWorkout, listWorkouts, recentEntries } from "@/server/workout";
import { Flash, button, card, formatDate } from "../_components";
import { PhotoInput } from "../photo-input";
import { createEntryAction } from "../actions";

export default async function WorkoutPage({ searchParams }: { searchParams: Promise<{ s?: string; error?: string }> }) {
  const { s, error } = await searchParams;
  const accountId = await requireAccountId();
  const db = getDb();
  const workouts = await listWorkouts(db, accountId);
  if (workouts.length === 0)
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">Workout</h1>
        <p className="text-sm text-neutral-500">No workouts yet. Add exercises (the &ldquo;Exercise sets&rdquo; type) to a section in one of your jurnals.</p>
      </div>
    );
  const chosen = workouts.find((w) => w.section.id === s) ?? workouts[0];
  const { section, metrics, plan } = await orNotFound(getWorkout(db, chosen.section.id, { accountId }));
  const notes = metrics.find((m) => m.fieldType === "richtext");
  const recent = await recentEntries(db, section.id);
  const exerciseIds = new Set(plan.circuits.flatMap((c) => c.exercises.map((e) => e.metric.id)));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Workout</h1>
      <Flash error={error} />
      <nav aria-label="Workouts" className="flex flex-wrap gap-2">
        {workouts.map((w) => (
          <Link
            key={w.section.id}
            href={`/workout?s=${w.section.id}`}
            aria-current={w.section.id === section.id ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${w.section.id === section.id ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900" : "border-neutral-300 dark:border-neutral-700"}`}
          >
            {w.section.name}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3">
        <a href={`/api/sections/${section.id}/card`} target="_blank" rel="noopener" className="flex min-h-14 items-center justify-center rounded-xl border border-neutral-300 text-base font-semibold hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900">
          Print card
        </a>
        <Link href={`/workout/log?s=${section.id}`} className="flex min-h-14 items-center justify-center rounded-xl border border-neutral-300 text-base font-semibold hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900">
          Log by hand
        </Link>
      </div>

      {notes && (
        <form action={createEntryAction} className={`${card} space-y-3`}>
          <input type="hidden" name="jurnalId" value={section.jurnalId} />
          <input type="hidden" name="sectionId" value={section.id} />
          <input type="hidden" name="back" value="/workout/log?entry={entry}" />
          <p className="text-sm text-neutral-600 dark:text-neutral-400">Back from the gym? Photograph both sides of the card. Until the app can read it, Claude fills in the sets from the photos; then check them here.</p>
          <PhotoInput name={`m_${notes.id}_photos`} cameraOnly label="Add card photo" />
          <button className={button}>Save photos</button>
        </form>
      )}

      <section className={`${card} space-y-4`}>
        {plan.circuits.map((c) => (
          <div key={c.n ?? "none"}>
            <h2 className="mb-1 flex justify-between text-sm font-semibold">
              {circuitName(c)} <span className="font-normal text-neutral-500">{plan.rounds} rounds</span>
            </h2>
            <ul>
              {c.exercises.map((e) => (
                <li key={e.metric.id} className="flex items-baseline gap-2 border-t border-neutral-200 py-2 text-sm dark:border-neutral-800">
                  <span className="w-8 text-xs text-neutral-500">{e.code}</span>
                  <span className="flex-1 font-medium">{e.metric.name}</span>
                  <span className="text-neutral-500">{e.target}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {recent.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-neutral-600 dark:text-neutral-400">Recent</h2>
          <ul className="space-y-2">
            {recent.map(({ entry, values }) => (
              <RecentEntry key={entry.id} entryId={entry.id} date={entry.effectiveDate} values={values} exerciseIds={exerciseIds} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function RecentEntry({ entryId, date, values, exerciseIds }: { entryId: string; date: string; values: Map<string, unknown>; exerciseIds: Set<string> }) {
  const done = [...exerciseIds].filter((id) => values.has(id) && readSets(values.get(id)).sets.length > 0).length;
  const photos = [...values.values()].reduce<number>((n, v) => n + ((v as { assetIds?: string[] } | null)?.assetIds?.length ?? 0), 0);
  return (
    <li className={`${card} flex items-center justify-between gap-3 text-sm`}>
      <span>
        {formatDate(date)}
        <span className="ml-2 text-neutral-500">
          {done} of {exerciseIds.size} exercises{photos ? `, ${photos} photo${photos === 1 ? "" : "s"}` : ""}
        </span>
      </span>
      <Link href={`/workout/log?entry=${entryId}`} className="underline">Check</Link>
    </li>
  );
}
