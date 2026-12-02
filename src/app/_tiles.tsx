import type { TileStatus } from "@/server/home";

export type TileKey = "morning" | "evening" | "food" | "workout" | "history" | "settings";

/** The home screen's six tiles, in grid order; the desktop sidebar lists the same ones. */
export const TILES: { key: TileKey; label: string; href: string }[] = [
  { key: "morning", label: "Morning", href: "/morning" },
  { key: "evening", label: "Evening", href: "/evening" },
  { key: "food", label: "Food", href: "/food" },
  { key: "workout", label: "Workout", href: "/workout" },
  { key: "history", label: "History", href: "/history" },
  { key: "settings", label: "Settings", href: "/settings" },
];

export function tileStatusLine(key: TileKey, s: TileStatus) {
  if (key === "history") return "Everything you logged";
  if (key === "settings") return "Jurnals, reminders";
  return s[key];
}

const PATHS: Record<TileKey, string> = {
  morning: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  evening: "M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6M7 9.9a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z",
  food: "M12 8c-1.6-1.1-5.2-1.4-6.6 1.6-1.3 2.9-.3 7 2.4 9.6 1.3 1.2 2.8 1 4.2.3 1.4.7 2.9.9 4.2-.3 2.7-2.6 3.7-6.7 2.4-9.6C17.2 6.6 13.6 6.9 12 8zM12 8c0-2.2 1.1-3.8 3.2-4.6",
  workout: "M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11",
  history: "M8 3h11v14a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1.5h11V17a3 3 0 0 0 3 3M8 3a2 2 0 0 0-2 2v10.5M11 8h5M11 11.5h5",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1",
};

export function TileIcon({ name, className = "h-6 w-6" }: { name: TileKey; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={PATHS[name]} />
    </svg>
  );
}
