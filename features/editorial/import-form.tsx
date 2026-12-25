"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Notice } from "@/components/form";
import { importCards } from "./actions";
import { useAction } from "./use-action";

export function ImportForm() {
  const { run, busy, error } = useAction();
  const [rows, setRows] = useState<{ slug: string; result: string }[]>();
  const id = useId();
  const added = rows?.filter((row) => row.result === "added").length ?? 0;

  function choose(file: File | undefined) {
    if (!file) return;
    setRows(undefined);
    run(async () => {
      const result = await importCards(await file.text());
      if (result.error !== undefined) return result;
      setRows(result.rows);
      return {};
    });
  }

  return (
    <div className="grid gap-4">
      <div>
        <label htmlFor={id} className="mb-1 block font-semibold">
          Import file (.json)
        </label>
        <input
          id={id}
          type="file"
          accept="application/json,.json"
          disabled={busy}
          onChange={(e) => choose(e.target.files?.[0])}
          className="min-h-11"
        />
      </div>
      {busy && <p role="status">Importing…</p>}
      {error && <Notice tone="error">{error}</Notice>}
      {rows && (
        <>
          <Notice tone="done">
            Added {added} of {rows.length}.
          </Notice>
          <ul className="border-line border-b">
            {rows.map((row, i) => (
              <li key={i} className="border-line flex justify-between gap-4 border-t py-2">
                {row.result === "not valid" ? (
                  <span>{row.slug}</span>
                ) : (
                  <Link href={`/admin/cards/${row.slug}`} className="text-link underline">
                    {row.slug}
                  </Link>
                )}
                <span>{row.result}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
