"use client";

import { useState } from "react";
import { Art } from "@/components/art";
import { Button } from "@/components/button";
import { CollectibleCard } from "@/components/collectible-card";
import { Field, Notice } from "@/components/form";
import { checkSource, reviewCard } from "./actions";
import { type Fact, kindName } from "./card-doc";
import type { Draft } from "./queries";
import { useAction } from "./use-action";

type Check = Draft["checks"][number];

function SourceRow({
  slug,
  version,
  fact,
  source,
  check,
}: {
  slug: string;
  version: number;
  fact: Fact;
  source: Fact["sources"][number];
  check?: Check;
}) {
  const { run, busy, error } = useAction();
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState("");
  const mark = (ok: boolean) =>
    run(
      () => checkSource(slug, version, fact.key, source.url, ok, ok ? "" : note),
      () => setNoting(false),
    );
  const about = `${source.publisher}, for “${fact.text}”`;

  return (
    <li className="border-line border-t py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="me-auto">
          <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-link underline">
            {source.publisher}
          </a>{" "}
          <span className="text-soft text-sm">
            {source.primary ? "official source" : "other source"}, opens in a new tab
          </span>
        </p>
        {check && (
          <span
            className={`text-night rounded-full px-3 py-1 text-sm font-semibold ${check.ok ? "bg-mint" : "bg-rose"}`}
          >
            {check.ok ? "Confirmed" : "Problem"} by {check.by}
          </span>
        )}
        {!check?.ok && (
          <Button
            look="secondary"
            disabled={busy}
            onClick={() => mark(true)}
            aria-label={`It says this: ${about}`}
          >
            It says this
          </Button>
        )}
        <Button
          look="secondary"
          disabled={busy}
          aria-expanded={noting}
          onClick={() => setNoting(!noting)}
          aria-label={`Problem: ${about}`}
        >
          Problem
        </Button>
      </div>
      {check && !check.ok && check.note && <p className="mt-1">{check.note}</p>}
      {noting && (
        <div className="mt-3 grid max-w-xl gap-3">
          <Field label="What is wrong?" value={note} onChange={(event) => setNote(event.target.value)} />
          <div>
            <Button disabled={busy || !note.trim()} onClick={() => mark(false)}>
              Record the problem
            </Button>
          </div>
        </div>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </li>
  );
}

export function ReviewPanel({ draft }: { draft: Draft }) {
  const { run, busy, error } = useAction();
  const [note, setNote] = useState("");
  const { doc, live, slug, version } = draft;
  const left = draft.problems.length;
  const decide = (approve: boolean) => run(() => reviewCard(slug, version, approve, note));

  return (
    <section aria-labelledby="review" className="border-sea mb-8 rounded-[12px] border-2 p-5">
      <h2 id="review" className="text-[28px]">
        Your review
      </h2>
      <p className="mt-1 mb-6 max-w-[60ch]">
        Open each source and check that it says what the card says.{" "}
        {draft.writers.length > 0 && `Written by ${draft.writers.join(", ")}.`}
      </p>
      <div className="grid gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
        <div className="max-w-[220px]">
          <CollectibleCard
            name={doc.name}
            kind={kindName(doc.kind)}
            rarity={draft.rarity}
            art={<Art src={doc.image.path} eager />}
          />
          <p className="text-soft mt-2 text-sm">
            {doc.image.credit}. Licence: {doc.image.licence}.
          </p>
        </div>
        <div>
          <p className="text-lg">{doc.intro}</p>
          <ol className="mt-4 grid gap-6">
            {doc.facts.map((fact) => {
              const before = live?.facts.find((f) => f.key === fact.key);
              return (
                <li key={fact.key}>
                  <h3 className="font-body text-lg font-semibold">{fact.text}</h3>
                  <p className="text-soft text-sm">
                    {fact.asOf && `As of ${fact.asOf}. `}
                    {live && (before ? before.text !== fact.text && `Was: ${before.text}` : "New fact.")}
                  </p>
                  {fact.note && (
                    <p className="bg-panel mt-2 rounded-[8px] px-3 py-2">Writer’s note: {fact.note}</p>
                  )}
                  <ul className="mt-2">
                    {fact.sources.map((source) => (
                      <SourceRow
                        key={source.url}
                        {...{ slug, version, fact, source }}
                        check={draft.checks.find(
                          (c) => c.fact_key === fact.key && c.url === source.url && c.fact_text === fact.text,
                        )}
                      />
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
          <h3 className="mt-8 text-xl">{doc.question.text}</h3>
          <p className="mt-1">
            <b>{doc.question.correct}</b> (right), {doc.question.wrong.join(", ")}
          </p>
          <h3 className="mt-6 text-xl">Connections</h3>
          <ul className="mt-1">
            {doc.links.map((link) => (
              <li key={link.to}>
                <b>{link.to}</b>: {link.note}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-line mt-8 grid gap-4 border-t pt-5">
        <Field
          label="Message to the writer"
          hint="Needed when you send the card back."
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
        />
        {left > 0 && <p>Still to confirm before you can approve: {left}</p>}
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={busy || left > 0} onClick={() => decide(true)}>
            Approve
          </Button>
          <Button look="secondary" disabled={busy || !note.trim()} onClick={() => decide(false)}>
            Send back
          </Button>
        </div>
      </div>
    </section>
  );
}
