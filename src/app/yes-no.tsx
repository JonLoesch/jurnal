"use client";

import { useState } from "react";

const base = "h-11 min-w-14 rounded-lg px-3 text-sm font-semibold";
const on = `${base} bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900`;
const off = `${base} border border-neutral-300 dark:border-neutral-700`;

/** Big Yes and No buttons. Tapping the chosen one again clears it back to no answer. Sent as yes, no or blank. */
export function YesNo({ name, label, value }: { name: string; label: string; value?: boolean }) {
  const [v, setV] = useState<"yes" | "no" | "">(value === true ? "yes" : value === false ? "no" : "");
  return (
    <span role="group" aria-label={label} className="flex shrink-0 gap-1.5">
      <input type="hidden" name={name} value={v} />
      {(["yes", "no"] as const).map((x) => (
        <button key={x} type="button" aria-pressed={v === x} onClick={() => setV(v === x ? "" : x)} className={v === x ? on : off}>
          {x === "yes" ? "Yes" : "No"}
        </button>
      ))}
    </span>
  );
}
