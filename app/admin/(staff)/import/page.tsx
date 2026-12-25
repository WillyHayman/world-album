import type { Metadata } from "next";
import { ImportForm } from "@/features/editorial/import-form";

export const metadata: Metadata = { title: "Import" };

export default function ImportPage() {
  return (
    <>
      <h1 className="text-[40px]">Import cards</h1>
      <p className="mt-2 mb-6 max-w-[60ch]">
        Adds many drafts at once from an import file. Cards that already exist are left alone. You count as
        the writer of what you import, so someone else must review it.
      </p>
      <ImportForm />
    </>
  );
}
