import type { Metadata } from "next";
import { HistoryList } from "@/features/editorial/history-list";
import { listHistory } from "@/features/editorial/queries";

export const metadata: Metadata = { title: "History" };

export default async function HistoryPage() {
  const rows = await listHistory();
  return (
    <>
      <h1 className="text-[40px]">History</h1>
      <p className="mt-2 mb-6">The last 200 changes. Nobody can edit or delete this list.</p>
      <HistoryList rows={rows} linked />
    </>
  );
}
