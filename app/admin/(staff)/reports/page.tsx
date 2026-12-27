import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/button";
import { handleReport } from "@/features/editorial/actions";
import { listReports } from "@/features/editorial/queries";

export const metadata: Metadata = { title: "Reports" };

const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
type Report = Awaited<ReturnType<typeof listReports>>[number];

export default async function ReportsPage() {
  const reports = await listReports();
  const open = reports.filter((report) => report.status === "open");
  const closed = reports.filter((report) => report.status !== "open");
  return (
    <>
      <h1 className="text-[40px]">Reports</h1>
      <p className="mt-2 mb-6">
        Mistakes that visitors found. Correct the card first, then close the report.
      </p>
      {open.length ? <List reports={open} /> : <p className="font-semibold">Nothing to look at.</p>}
      {closed.length > 0 && (
        <details className="mt-8">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Closed: {closed.length}</summary>
          <List reports={closed} />
        </details>
      )}
    </>
  );
}

function List({ reports }: { reports: Report[] }) {
  return (
    <ul className="border-line border-b">
      {reports.map((report) => (
        <li key={report.id} className="border-line grid gap-2 border-t py-4">
          <h2 className="text-lg">
            {report.slug ? (
              <Link href={`/admin/cards/${report.slug}`} className="text-link underline">
                {report.card}
              </Link>
            ) : (
              report.card
            )}
          </h2>
          <p className="max-w-[70ch] wrap-anywhere whitespace-pre-line">{report.message}</p>
          <p className="text-soft text-sm">
            {time.format(new Date(report.created_at))} UTC
            {report.status !== "open" && `. ${report.status === "fixed" ? "Fixed" : "Dismissed"}`}
            {report.handledBy && ` by ${report.handledBy}`}
          </p>
          <form action={handleReport} className="flex flex-wrap gap-3">
            <input type="hidden" name="id" value={report.id} />
            {(report.status === "open"
              ? [
                  ["fixed", "Fixed"],
                  ["dismissed", "Nothing to change"],
                ]
              : [["open", "Open again"]]
            ).map(([status, label]) => (
              <Button key={status} type="submit" look="secondary" name="status" value={status}>
                {label}
              </Button>
            ))}
          </form>
        </li>
      ))}
    </ul>
  );
}
