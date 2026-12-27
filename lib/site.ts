/** The site's own address, for links that leave it: search engines, sitemaps and shared previews. */
export const SITE_URL = new URL(
  process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
);

/** Closed to search engines until launch. Unchecked cards stay closed even then. */
export const IS_INDEXED = process.env.SITE_INDEXED === "true";

/**
 * Who runs the site. Shown on the privacy and terms pages. Null until it is decided, and must be filled in before
 * the public is invited.
 */
export const OPERATOR: { name: string; contact: string } | null = null;
