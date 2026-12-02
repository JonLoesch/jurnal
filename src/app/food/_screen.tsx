import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { entries, entryValues } from "@/db/schema";
import type { LogLine } from "@/lib/fieldtypes";
import { getHome } from "@/server/home";
import { Flash, button, card, input } from "../_components";
import { DraftTextarea } from "../draft-textarea";
import { PhotoInput } from "../photo-input";
import { appendLogLineAction } from "../actions";

/**
 * Log food (or, switched to Other, any other activity) as a line in a running log: a roomy text box, the camera,
 * and below it what was just logged, with room for feedback once AI reads what's logged. `base` is the page's
 * own path, so the switch and the form come back to it.
 */
export async function FoodScreen({ accountId, kind, base, error }: { accountId: string; kind: "food" | "other"; base: string; error?: string }) {
  const db = getDb();
  const { home, me, today } = await getHome(db, accountId);
  const log = kind === "other" ? home.other : home.food;
  const here = kind === "other" ? `${base}?k=other` : base;

  const [todays] = log
    ? await db
        .select({ value: entryValues.value })
        .from(entryValues)
        .innerJoin(entries, eq(entries.id, entryValues.entryId))
        .where(and(eq(entryValues.metricId, log.metric.id), eq(entries.effectiveDate, today)))
        .orderBy(desc(entries.addedAt))
        .limit(1)
    : [];
  const last = (todays?.value as { lines: LogLine[] } | undefined)?.lines.at(-1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{kind === "other" ? "Other activity" : "Food"}</h1>
        <nav aria-label="What to log" className="inline-flex overflow-hidden rounded-full border border-neutral-300 text-sm dark:border-neutral-700">
          {(["food", "other"] as const).map((k) => (
            <Link
              key={k}
              href={k === "other" ? `${base}?k=other` : base}
              aria-current={k === kind ? "page" : undefined}
              className={`px-4 py-2 font-medium ${k === kind ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900" : ""}`}
            >
              {k === "food" ? "Food" : "Other"}
            </Link>
          ))}
        </nav>
      </div>
      <Flash error={error} />

      {!log ? (
        <p className="text-sm text-neutral-500">
          Choose which running log this adds to in <Link href="/settings" className="underline">Settings</Link>.
        </p>
      ) : (
        <form action={appendLogLineAction} className="space-y-3">
          <input type="hidden" name="jurnalId" value={log.jurnalId} />
          <input type="hidden" name="metricId" value={log.metric.id} />
          <input type="hidden" name="back" value={here} />
          <DraftTextarea
            draftKey={`log:${log.metric.id}`}
            name="text"
            rows={5}
            aria-label={kind === "other" ? "What did you do?" : "What did you eat?"}
            placeholder={kind === "other" ? "What did you do? Times can be rough." : "What did you eat? Rough amounts are fine."}
            className={`${input} w-full rounded-xl p-3 text-base leading-relaxed`}
          />
          <div className="flex gap-3">
            <PhotoInput name="photos" cameraOnly />
            <button className={`${button} min-h-14 flex-1 rounded-xl text-base`}>Log it</button>
          </div>
        </form>
      )}

      {last && (
        <section className={`${card} space-y-2`}>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Just logged · {new Date(last.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: me.timezone })}
          </h2>
          <p className="whitespace-pre-wrap text-sm">{last.text}</p>
          {last.assetIds.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {last.assetIds.map((id) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={id} src={`/api/assets/${id}`} alt="" className="h-24 rounded" />
              ))}
            </div>
          )}
          {kind === "food" && <p className="text-sm text-neutral-500">Feedback on what you log (how it fits your targets) will show here once AI is connected.</p>}
        </section>
      )}
    </div>
  );
}
