import Link from "next/link";
import { getDb } from "@/db/client";
import { currentAccountId } from "@/server/session";
import { getHome, tileStatus } from "@/server/home";
import { button } from "./_components";
import { FoodScreen } from "./food/_screen";
import { TimezoneNudge } from "./timezone-nudge";
import { TILES, TileIcon, tileStatusLine } from "./_tiles";

/** Phone: six big tiles. Desktop: the same tiles are the sidebar, so home opens straight onto Food, the most used. */
export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string; k?: string }> }) {
  const { error, k } = await searchParams;
  const accountId = await currentAccountId();
  if (!accountId) {
    return (
      <div className="space-y-4 py-10">
        <h1 className="text-3xl font-semibold">Jurnal</h1>
        <p>Keep jurnals for fitness, habits, or anything else. Choose what to track, get reminded when you forget, and share with the people you pick.</p>
        <Link href="/login" className={button}>Sign in</Link>
      </div>
    );
  }
  const db = getDb();
  const { me, home, today } = await getHome(db, accountId);
  const status = await tileStatus(db, accountId, home, today);
  return (
    <>
      <TimezoneNudge current={me.timezone} name={me.name} weekStart={me.weekStart} />
      <div className="md:hidden">
        <p className="mb-3 text-sm text-neutral-500">{new Date(`${today}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}</p>
        <nav aria-label="Home" className="grid grid-cols-2 gap-3">
          {TILES.map((t) => (
            <Link key={t.key} href={t.href} className="flex aspect-[5/6] flex-col justify-between rounded-2xl border border-neutral-200 p-4 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900">
              <TileIcon name={t.key} className="h-12 w-12 text-teal-700 dark:text-teal-400" />
              <span>
                <span className="block text-xl font-semibold">{t.label}</span>
                <span className="mt-0.5 block text-sm text-neutral-500">{tileStatusLine(t.key, status)}</span>
              </span>
            </Link>
          ))}
        </nav>
      </div>
      <div className="hidden md:block">
        <FoodScreen accountId={accountId} kind={k === "other" ? "other" : "food"} base="/" error={error} />
      </div>
    </>
  );
}
