import type { Metadata } from "next";
import { blankDoc } from "@/features/editorial/card-doc";
import { CardEditor } from "@/features/editorial/card-editor";
import { listAlbums, listCards } from "@/features/editorial/queries";

export const metadata: Metadata = { title: "New card" };

export default async function NewCardPage() {
  const [albums, cards] = await Promise.all([listAlbums(), listCards()]);
  return (
    <>
      <h1 className="mb-6 text-[40px]">New card</h1>
      <CardEditor
        initial={blankDoc()}
        version={0}
        albums={albums}
        cards={cards.map(({ slug, name }) => ({ slug, name: name || slug }))}
      />
    </>
  );
}
