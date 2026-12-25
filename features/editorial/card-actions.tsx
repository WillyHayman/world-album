"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { Field, Notice } from "@/components/form";
import { archiveCard, publishCard, reopenCard, submitCard } from "./actions";
import type { Status } from "./queries";
import { useUnsaved } from "./unsaved";
import { useAction } from "./use-action";

type Props = {
  slug: string;
  version: number;
  status: Status;
  problems: { stage: string; problem: string }[];
  warnings: string[];
  isReviewer: boolean;
  wroteThis: boolean;
  canReview: boolean;
};

/** Says what the card needs next, and offers that step. */
export function CardActions({
  slug,
  version,
  status,
  problems,
  warnings,
  isReviewer,
  wroteThis,
  canReview,
}: Props) {
  const { run, busy, error } = useAction();
  const [unsaved] = useUnsaved();
  const [reason, setReason] = useState("");
  const content = problems.filter((p) => p.stage === "content").map((p) => p.problem);

  return (
    <section aria-label="Next step" className="bg-panel mb-8 grid gap-4 rounded-[12px] p-5">
      {status === "draft" &&
        (content.length ? (
          <div>
            <h2 className="text-xl">Before it can be reviewed</h2>
            <ul className="mt-2 list-disc ps-5">
              {content.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="me-auto text-xl">Ready for review</h2>
            {unsaved && <p>Save your changes first.</p>}
            <Button disabled={busy || unsaved} onClick={() => run(() => submitCard(slug, version))}>
              Send for review
            </Button>
          </div>
        ))}
      {status === "in_review" && !canReview && (
        <div>
          <h2 className="text-xl">Waiting for a reviewer</h2>
          <p className="mt-1">
            {wroteThis
              ? "You worked on this version, so someone else must review it."
              : "Only reviewers and admins can review cards."}
          </p>
        </div>
      )}
      {status === "in_review" && canReview && (
        <h2 className="text-xl">Your decision goes in the review above</h2>
      )}
      {status === "approved" && (
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="me-auto text-xl">
            {isReviewer ? "Approved and ready to publish" : "Approved. A reviewer can publish it."}
          </h2>
          {isReviewer && (
            <Button disabled={busy} onClick={() => run(() => publishCard(slug, version))}>
              Publish
            </Button>
          )}
        </div>
      )}
      {status === "published" && <h2 className="text-xl">Published. Nothing to do.</h2>}
      {status === "archived" && (
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="me-auto text-xl">Archived. Visitors cannot see it.</h2>
          <Button look="secondary" disabled={busy} onClick={() => run(() => reopenCard(slug, version))}>
            Reopen as a draft
          </Button>
        </div>
      )}
      {warnings.length > 0 && status !== "archived" && (
        <ul className="text-soft text-sm">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      {isReviewer && status !== "archived" && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Archive this card</summary>
          <div className="mt-2 grid max-w-xl gap-3">
            <p>If it is on the site, it disappears at once.</p>
            <Field label="Why?" value={reason} onChange={(event) => setReason(event.target.value)} />
            <div>
              <Button
                look="secondary"
                disabled={busy || !reason.trim()}
                onClick={() =>
                  run(
                    () => archiveCard(slug, version, reason),
                    () => setReason(""),
                  )
                }
              >
                Archive
              </Button>
            </div>
          </div>
        </details>
      )}
    </section>
  );
}
