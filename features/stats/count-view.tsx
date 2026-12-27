"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { pageOf } from "./page-of";

let first = true;
/** The first page of a visit: opened by a link or by hand from elsewhere, not by reloading. */
function startsVisit() {
  if (!first) return false;
  first = false;
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return entry?.type === "navigate" && !document.referrer.startsWith(location.origin);
}

/** Adds one to today's count for this page. Sends no cookie and nothing about the visitor. */
export function CountView() {
  const pathname = usePathname();
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const view = pageOf(pathname);
    const starts_visit = startsVisit();
    if (!url || !view) return;
    fetch(`${url}/rest/v1/rpc/count_view`, {
      method: "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...view, starts_visit }),
      credentials: "omit",
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
  return null;
}
