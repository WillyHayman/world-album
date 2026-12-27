import type { MetadataRoute } from "next";
import { listAddresses } from "@/features/catalogue/queries";
import { IS_INDEXED, SITE_URL } from "@/lib/site";

export const revalidate = 300;

/** Empty until launch. Cards that nobody has checked are left out even then. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!IS_INDEXED) return [];
  const paths = ["/", "/albums", "/about", ...(await listAddresses())];
  return paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
