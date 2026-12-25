import Link from "next/link";
import type { HistoryRow } from "./queries";

const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export function HistoryList({ rows, linked = false }: { rows: HistoryRow[]; linked?: boolean }) {
  if (!rows.length) return <p>Nothing has happened yet.</p>;
  return (
    <ol className="border-line border-b">
      {rows.map((row) => (
        <li key={row.id} className="border-line border-t py-2">
          <span className="font-semibold">{row.actor_name ?? "System"}</span> {row.action}{" "}
          {linked && (row.kind === "card" || row.kind === "source") && (
            <Link href={`/admin/cards/${row.target}`} className="text-link underline">
              {row.target}
            </Link>
          )}
          {linked && row.kind === "staff" && <span>for {row.name}</span>}
          <span className="text-soft block text-sm">
            {time.format(new Date(row.at))} UTC
            {row.note && (row.action === "sent back" || row.action === "archived") && `: ${row.note}`}
          </span>
        </li>
      ))}
    </ol>
  );
}
