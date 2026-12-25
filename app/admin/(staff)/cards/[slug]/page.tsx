import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardActions } from "@/features/editorial/card-actions";
import { CardEditor } from "@/features/editorial/card-editor";
import { HistoryList } from "@/features/editorial/history-list";
import { getDraft, listAlbums, listCards, listHistory, STATUS_NAMES } from "@/features/editorial/queries";
import { ReviewPanel } from "@/features/editorial/review-panel";
import { UnsavedProvider } from "@/features/editorial/unsaved";
import { isAtLeast } from "@/features/editorial/staff";

type Props = PageProps<"/admin/cards/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).slug };
}

export default async function DraftPage({ params }: Props) {
  const { slug } = await params;
  const [draft, albums, cards, history] = await Promise.all([
    getDraft(slug),
    listAlbums(),
    listCards(),
    listHistory(slug),
  ]);
  if (!draft) notFound();

  const reviewer = isAtLeast(draft.role, "reviewer");
  const isLive = draft.live !== null && draft.status !== "archived";
  const canReview = draft.status === "in_review" && reviewer && !draft.wroteThis;
  const missing = draft.doc.links.filter((link) => link.to && !cards.some((card) => card.slug === link.to));
  const editor = (
    <CardEditor
      slug={slug}
      initial={draft.doc}
      version={draft.version}
      albumLocked={draft.live !== null}
      albums={albums}
      cards={cards
        .filter((card) => card.slug !== slug)
        .map((card) => ({ slug: card.slug, name: card.name || card.slug }))}
    />
  );

  return (
    <UnsavedProvider>
      <h1 className="text-[40px]">{draft.doc.name || slug}</h1>
      <p className="mt-1 mb-6">
        <span className="font-semibold">{STATUS_NAMES[draft.status]}</span>
        {draft.rarity && `, ${draft.rarity}`}
        {draft.ai_assisted && ", first drafted with AI"}
        {isLive && (
          <>
            {draft.status === "published" ? ". " : ". Visitors still see the previous version. "}
            <Link href={`/cards/${slug}`} className="text-link underline">
              View it on the site
            </Link>
          </>
        )}
      </p>

      {draft.review_note && (draft.status === "draft" || draft.status === "archived") && (
        <p className="bg-focus text-night mb-6 rounded-[10px] px-4 py-3">
          <b>
            {draft.status === "archived"
              ? "Why it was archived:"
              : `${draft.reviewer ?? "The reviewer"} asked for changes:`}
          </b>{" "}
          {draft.review_note}
        </p>
      )}

      {canReview && <ReviewPanel draft={draft} />}

      <CardActions
        slug={slug}
        version={draft.version}
        status={draft.status}
        problems={draft.problems}
        warnings={missing.map(
          (link) => `“${link.to}” does not exist yet. The connection appears once it is published.`,
        )}
        isReviewer={reviewer}
        wroteThis={draft.wroteThis}
        canReview={canReview}
      />

      {draft.status === "draft" ? (
        editor
      ) : draft.status === "archived" ? null : (
        <details className="border-line my-8 border-y py-3">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Edit this card</summary>
          <p className="mb-6 max-w-[60ch]">
            Saving a change turns it back into a draft that needs a new review, by someone other than you.
            {isLive && " Visitors keep seeing the current version until then."}
          </p>
          {editor}
        </details>
      )}

      <h2 className="mt-12 mb-3 text-2xl">History</h2>
      <HistoryList rows={history} />
    </UnsavedProvider>
  );
}
