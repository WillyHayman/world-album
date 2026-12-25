import { notFound } from "next/navigation";
import { pageLocale } from "@/lib/page-locale";

/** Sends unknown addresses to our own "not found" page. */
export default async function UnknownPage({ params }: PageProps<"/[locale]/[...rest]">) {
  pageLocale((await params).locale);
  notFound();
}
