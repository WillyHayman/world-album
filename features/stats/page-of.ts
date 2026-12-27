import { routing } from "@/i18n/routing";

/** Turns an address into what we count: which kind of page, and which card or album. Never a search or a person. */
export function pageOf(pathname: string): { page: string; slug: string } | null {
  const parts = pathname.split("/").filter(Boolean);
  if (routing.locales.some((locale) => locale === parts[0])) parts.shift();
  const [first = "home", slug = ""] = parts;
  if (parts.length > 2) return null;
  if (first === "cards") return slug ? { page: "card", slug } : null;
  if (first === "albums") return slug ? { page: "album", slug } : { page: "albums", slug: "" };
  return slug ? null : { page: first, slug: "" };
}
