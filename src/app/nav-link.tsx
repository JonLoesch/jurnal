"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** A sidebar link that marks itself as the current page. The desktop home (`/`) shows Food, so it counts as Food. */
export function NavLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const path = usePathname();
  const current = path === href || path.startsWith(`${href}/`) || (href === "/food" && path === "/");
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={`${className} ${current ? "bg-teal-50 dark:bg-teal-950" : ""}`}>
      {children}
    </Link>
  );
}
