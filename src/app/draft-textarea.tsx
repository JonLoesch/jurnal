"use client";

import { useEffect, useRef } from "react";

/**
 * A textarea that keeps what you typed in this browser until the form is sent. Android can discard the app
 * while the camera is open, and the page then loads from scratch with the form empty.
 */
export function DraftTextarea({ draftKey, ...props }: { draftKey: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const key = `jurnal-draft:${draftKey}`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    try {
      const saved = localStorage.getItem(key);
      if (saved && !el.value) el.value = saved;
    } catch {
      /* storage unavailable: no draft */
    }
    const clear = () => {
      try {
        localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    };
    el.form?.addEventListener("submit", clear);
    return () => el.form?.removeEventListener("submit", clear);
  }, [key]);

  return (
    <textarea
      ref={ref}
      {...props}
      onChange={(e) => {
        try {
          if (e.currentTarget.value) localStorage.setItem(key, e.currentTarget.value);
          else localStorage.removeItem(key);
        } catch {
          /* ignore */
        }
        props.onChange?.(e);
      }}
    />
  );
}
