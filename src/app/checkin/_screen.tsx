import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { entries, entryValues } from "@/db/schema";
import { getHome } from "@/server/home";
import { Flash, MetricInput, button, card, input } from "../_components";
import { DraftTextarea } from "../draft-textarea";
import { PhotoInput } from "../photo-input";
import { YesNo } from "../yes-no";
import { TileIcon } from "../_tiles";
import { createEntryAction, updateEntryAction } from "../actions";

/**
 * A once-a-day check-in (Morning or Evening): the section's questions as big buttons, numbers, a notes box and the
 * camera. It fills in today's entry, or edits it if one exists, so answers can also be cleared. No history here.
 */
export async function CheckinScreen({ accountId, tile, error }: { accountId: string; tile: "morning" | "evening"; error?: string }) {
  const db = getDb();
  const { home, today } = await getHome(db, accountId);
  const h = home[tile];
  const title = tile === "morning" ? "Morning" : "Evening";
  if (!h)
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-neutral-500">Choose which section this opens in <Link href="/settings" className="underline">Settings</Link>.</p>
      </div>
    );

  const [entry] = await db
    .select()
    .from(entries)
    .where(and(eq(entries.sectionId, h.section.id), eq(entries.effectiveDate, today)))
    .orderBy(desc(entries.addedAt))
    .limit(1);
  const values = new Map(entry ? (await db.select().from(entryValues).where(eq(entryValues.entryId, entry.id))).map((v) => [v.metricId, v.value]) : []);
  const metrics = h.metrics.filter((m) => m.fieldType !== "log");
  const questions = metrics.filter((m) => m.fieldType === "yesno" || m.fieldType === "number");
  const rest = metrics.filter((m) => !questions.includes(m));
  const back = `/${tile}`;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <TileIcon name={tile} className="h-8 w-8 text-teal-700 dark:text-teal-400" />
        <h1 className="text-2xl font-semibold">{title}</h1>
      </div>
      <Flash error={error} />
      <form action={entry ? updateEntryAction : createEntryAction} className="space-y-4">
        <input type="hidden" name="jurnalId" value={h.jurnalId} />
        {entry ? <input type="hidden" name="entryId" value={entry.id} /> : <input type="hidden" name="sectionId" value={h.section.id} />}
        <input type="hidden" name="back" value={back} />

        {questions.length > 0 && (
          <div className={`${card} divide-y divide-neutral-200 p-0 dark:divide-neutral-800`}>
            {questions.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="font-medium">{m.name}</span>
                {m.fieldType === "yesno" ? (
                  <YesNo name={`m_${m.id}`} label={m.name} value={values.get(m.id) as boolean | undefined} />
                ) : (
                  <span className="flex items-center gap-1.5 text-sm text-neutral-500">
                    <input name={`m_${m.id}`} type="number" step="any" inputMode="decimal" aria-label={m.name} defaultValue={(values.get(m.id) as number | undefined) ?? ""} className={`${input} h-11 w-24 text-right text-base`} />
                    {String(m.config.unit ?? "")}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {rest.map((m) => {
          const name = `m_${m.id}`;
          if (m.fieldType !== "richtext")
            return (
              <label key={m.id} className="block text-sm">
                <span className="mb-1 block font-medium">{m.name}</span>
                <MetricInput metric={m} value={values.get(m.id)} />
              </label>
            );
          const v = values.get(m.id) as { text?: string; assetIds?: string[] } | undefined;
          return (
            <div key={m.id} className="space-y-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">{m.name}</span>
                {v === undefined ? (
                  <DraftTextarea draftKey={`${tile}:${name}`} name={name} rows={5} className={`${input} w-full rounded-xl p-3 text-base`} />
                ) : (
                  <textarea name={name} defaultValue={v.text ?? ""} rows={5} className={`${input} w-full rounded-xl p-3 text-base`} />
                )}
              </label>
              {(v?.assetIds ?? []).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {v!.assetIds!.map((id) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={id} src={`/api/assets/${id}`} alt="" className="h-20 rounded" />
                  ))}
                </div>
              )}
              <div className="flex"><PhotoInput name={`${name}_photos`} cameraOnly /></div>
            </div>
          );
        })}

        <button className={`${button} min-h-14 w-full rounded-xl text-base`}>Save</button>
      </form>
    </div>
  );
}
