import { getDb } from "@/db/client";
import { eq } from "drizzle-orm";
import { accounts } from "@/db/schema";
import { requireAccountId } from "@/server/session";
import { listMyRules } from "@/server/alerts";
import { Flash, button, card, input, linkButton } from "../_components";
import Link from "next/link";
import { createJurnalAction, deleteAccountAction, deleteRuleAction, leaveJurnalAction, revokeTokenAction, signOutAction, updateAccountAction, updateHomeAction } from "../actions";
import { listMyJurnals } from "@/server/journal";
import { listFollowed } from "@/server/sharing";
import { getHome, homeOptions } from "@/server/home";
import { DEFAULT_TOKEN_DAYS, listTokens } from "@/server/tokens";
import { TokenForm } from "./token-form";
import { PushToggle } from "./push-toggle";

export default async function AccountSettings({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const accountId = await requireAccountId();
  const db = getDb();
  const [me] = await db.select().from(accounts).where(eq(accounts.id, accountId));
  const rules = await listMyRules(db, accountId);
  const tokens = await listTokens(db, accountId);
  const mine = await listMyJurnals(db, accountId);
  const followed = await listFollowed(db, accountId);
  const { home } = await getHome(db, accountId);
  const options = await homeOptions(db, accountId);
  const jurnalName = (id: string) => mine.find((j) => j.id === id)?.name ?? "";
  const now = new Date();
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [me.timezone];
  return (
    <div className="space-y-8">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <form action={signOutAction}><button className={linkButton}>Sign out</button></form>
      </div>
      <Flash error={error} />
      <section className={card}>
        <h2 className="mb-3 font-semibold">Your jurnals</h2>
        <ul className="mb-4 space-y-1 text-sm">
          {mine.map((j) => (
            <li key={j.id} className="flex flex-wrap gap-3">
              <Link href={`/j/${j.id}`} className="font-medium underline-offset-2 hover:underline">{j.name}</Link>
              <Link href={`/j/${j.id}/settings`} className={`${linkButton} text-neutral-500`}>Manage</Link>
              <Link href={`/j/${j.id}/sharing`} className={`${linkButton} text-neutral-500`}>Sharing</Link>
              <Link href={`/j/${j.id}/trends`} className={`${linkButton} text-neutral-500`}>Trends</Link>
            </li>
          ))}
          {mine.length === 0 && <li className="text-neutral-500">No jurnals yet. Make one below.</li>}
        </ul>
        <form action={createJurnalAction} className="flex gap-2">
          <input name="name" required placeholder="New jurnal, e.g. Fitness" className={`${input} flex-1`} />
          <button className={button}>Create</button>
        </form>
        {followed.length > 0 && (
          <>
            <h3 className="mb-2 mt-4 text-sm font-semibold">Shared with you</h3>
            <ul className="space-y-1 text-sm">
              {followed.map((j) => (
                <li key={j.id} className="flex items-center gap-3">
                  <Link href={`/j/${j.id}`} className="font-medium hover:underline">{j.name}</Link>
                  <form action={leaveJurnalAction}><input type="hidden" name="jurnalId" value={j.id} /><button className="text-xs text-neutral-500 underline">Stop following</button></form>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <section className={card}>
        <h2 className="mb-2 font-semibold">Home screen</h2>
        <form action={updateHomeAction} className="grid gap-3 text-sm sm:grid-cols-2">
          {(["morning", "evening"] as const).map((k) => (
            <label key={k}>{k === "morning" ? "Morning opens" : "Evening opens"}<br />
              <select name={k} defaultValue={home[k]?.section.id ?? ""} className={`${input} w-full`}>
                <option value="">Nothing</option>
                {options.sections.filter((o) => !o.section.isDefault).map((o) => <option key={o.section.id} value={o.section.id}>{jurnalName(o.jurnalId)}: {o.section.name}</option>)}
              </select></label>
          ))}
          {(["food", "other"] as const).map((k) => (
            <label key={k}>{k === "food" ? "Food adds to" : "Other adds to"}<br />
              <select name={k} defaultValue={home[k]?.metric.id ?? ""} className={`${input} w-full`}>
                <option value="">Nothing</option>
                {options.logs.map((o) => <option key={o.metric.id} value={o.metric.id}>{jurnalName(o.jurnalId)}: {o.metric.name}</option>)}
              </select></label>
          ))}
          <div><button className={button}>Save</button></div>
        </form>
        {!me.home && <p className="mt-2 text-xs text-neutral-500">These are guesses from your section and log names until you save.</p>}
      </section>
      <section className={card}>
        <h2 className="mb-2 font-semibold">You</h2>
        <form action={updateAccountAction} className="flex flex-wrap items-end gap-3 text-sm">
          <label>Name<br /><input name="name" defaultValue={me.name} className={input} /></label>
          <label>Timezone<br /><select name="timezone" defaultValue={me.timezone} className={input}>{!zones.includes(me.timezone) && <option>{me.timezone}</option>}{zones.map((z) => <option key={z}>{z}</option>)}</select></label>
          <label>Week starts on<br /><select name="weekStart" defaultValue={me.weekStart} className={input}>
            {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</select></label>
          <button className={button}>Save</button>
        </form>
        <p className="mt-2 text-xs text-neutral-500">Update your timezone when you travel: reminder times and &quot;today&quot; follow it.</p>
      </section>
      <section className={card}>
        <h2 className="mb-2 font-semibold">Notifications</h2>
        <PushToggle publicKey={process.env.VAPID_PUBLIC_KEY ?? ""} />
      </section>
      <section className={card}>
        <h2 className="mb-2 font-semibold">Your reminders and alerts</h2>
        <ul className="space-y-1 text-sm">
          {rules.map(({ rule, jurnalName }) => (
            <li key={rule.id} className="flex gap-3">
              <span>{jurnalName}: {ruleSummary(rule)}</span>
              <form action={deleteRuleAction}><input type="hidden" name="ruleId" value={rule.id} /><button className={linkButton}>Remove</button></form>
            </li>
          ))}
          {rules.length === 0 && <li className="text-neutral-500">None yet.</li>}
        </ul>
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className="font-semibold">AI access (MCP)</h2>
        <p className="text-sm text-neutral-600">
          A token lets an AI tool such as Claude Code use your jurnals through the MCP endpoint at <code>/api/mcp</code>. It can do
          only what you tick, and only with what you can see. Treat it like a password.
        </p>
        <ul className="space-y-1 text-sm">
          {tokens.map((t) => {
            const live = !t.revokedAt && t.expiresAt > now;
            return (
              <li key={t.id} className={`flex flex-wrap items-center gap-3 ${live ? "" : "text-neutral-400 line-through"}`}>
                <span><b>{t.name}</b> <code>{t.prefix}…</code></span>
                <span className="text-xs">{t.scopes.join(", ")} · expires {t.expiresAt.toISOString().slice(0, 10)}{t.lastUsedAt ? ` · last used ${t.lastUsedAt.toISOString().slice(0, 10)}` : " · never used"}{t.revokedAt ? " · revoked" : ""}</span>
                {live && (
                  <form action={revokeTokenAction}><input type="hidden" name="tokenId" value={t.id} /><button className={linkButton}>Revoke</button></form>
                )}
              </li>
            );
          })}
          {tokens.length === 0 && <li className="text-neutral-500">No tokens yet.</li>}
        </ul>
        <TokenForm defaultDays={DEFAULT_TOKEN_DAYS} />
      </section>
      <section className={`${card} space-y-2 border-red-300`}>
        <h2 className="font-semibold text-red-800">Delete my account</h2>
        <p className="text-sm text-neutral-600">
          This permanently deletes your account, every jurnal you own, all entries and photos, your reminders, and the
          access you gave others. It can&apos;t be undone. Export anything you want to keep first, from each jurnal&apos;s
          page.
        </p>
        <form action={deleteAccountAction} className="flex flex-wrap items-end gap-3 text-sm">
          <label>Type <b>{me.email}</b> to confirm<br /><input name="confirm" autoComplete="off" className={`${input} w-72`} /></label>
          <button className="rounded bg-red-700 px-3 py-1.5 text-sm text-white">Delete everything</button>
        </form>
      </section>
    </div>
  );
}

function ruleSummary(rule: { kind: string; config: unknown }) {
  const c = rule.config as { deadline?: string; days?: number; notifyAt?: string };
  if (rule.kind === "self") return `log by ${c.deadline}${(c as { forDay?: string }).forDay === "previous" ? " the next day" : ""}`;
  if (rule.kind === "follower_digest") return `daily summary of new entries at ${c.notifyAt}`;
  return `tell me after ${c.days} quiet days`;
}
