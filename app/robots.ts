import type { MetadataRoute } from "next";
import { IS_INDEXED, SITE_URL } from "@/lib/site";

// Before launch, pages ask not to be listed. Blocking them here would hide that request.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: ["/admin", "/api/"] },
    ...(IS_INDEXED && { sitemap: new URL("/sitemap.xml", SITE_URL).href }),
  };
}
