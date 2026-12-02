import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { getDb } from "@/db/client";
import { currentAccountId } from "@/server/session";
import { getOverdue } from "@/server/alerts";
import { getHome, tileStatus } from "@/server/home";
import { dismissAction, signOutAction, snoozeAction } from "./actions";
import { RegisterServiceWorker } from "./register-sw";
import { button, linkButton } from "./_components";
import { TILES, TileIcon, tileStatusLine } from "./_tiles";
import { NavLink } from "./nav-link";

export const metadata: Metadata = {
  title: "Jurnal",
  description: "Record what matters, and get reminded to.",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#2563eb" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const accountId = await currentAccountId();
  const db = getDb();
  const overdue = accountId ? await getOverdue(db, accountId) : [];
  const nav = accountId ? await sidebar(accountId) : null;
  return (
    <html lang="en">
      <body className="text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
        <div className="md:flex">
          {nav}
          <div className="mx-auto w-full min-w-0 max-w-3xl flex-1 px-4 pb-16">
            <header className={`flex items-center justify-between py-4 ${accountId ? "md:hidden" : ""}`}>
              <Link href="/" className="text-lg font-semibold">Jurnal</Link>
              {!accountId && <Link href="/login" className={linkButton}>Sign in</Link>}
            </header>
            {accountId && <div className="hidden h-6 md:block" />}
            {overdue.map((o) => (
              <div key={o.firingId} role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
                <span><Link href={`/j/${o.jurnalId}?from=alert&firing=${o.firingId}`} className="font-medium underline">{o.jurnalName}</Link>: {o.message}</span>
                <span className="flex gap-2">
                  <form action={snoozeAction} className="flex gap-1">
                    <input type="hidden" name="firingId" value={o.firingId} />
                    <select name="hours" className="rounded border border-amber-400 bg-transparent px-1 text-xs" defaultValue="1">
                      <option value="1">1 hour</option><option value="3">3 hours</option><option value="24">Tomorrow</option>
                    </select>
                    <button className={button}>Snooze</button>
                  </form>
                  <form action={dismissAction}><input type="hidden" name="firingId" value={o.firingId} /><button className={linkButton}>Dismiss</button></form>
                </span>
              </div>
            ))}
            <main>{children}</main>
          </div>
        </div>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}

/** Desktop only: the home screen's tiles as a sidebar, so every screen is one click away. */
async function sidebar(accountId: string) {
  const db = getDb();
  const { home, today } = await getHome(db, accountId);
  const status = await tileStatus(db, accountId, home, today);
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-1 border-r border-neutral-200 p-4 md:flex dark:border-neutral-800">
      <Link href="/" className="px-3 pb-4 text-xl font-semibold">Jurnal</Link>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {TILES.map((t) => (
          <NavLink key={t.key} href={t.href} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-900">
            <TileIcon name={t.key} className="h-6 w-6 shrink-0 text-teal-700 dark:text-teal-400" />
            <span className="min-w-0">
              <span className="block font-medium">{t.label}</span>
              <span className="block truncate text-xs text-neutral-500">{tileStatusLine(t.key, status)}</span>
            </span>
          </NavLink>
        ))}
      </nav>
      <form action={signOutAction} className="mt-auto px-3"><button className={linkButton}>Sign out</button></form>
    </aside>
  );
}
