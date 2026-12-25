"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Art } from "@/components/art";
import { Button } from "@/components/button";
import { CollectibleCard } from "@/components/collectible-card";
import { Field, Notice, Select } from "@/components/form";
import { saveCard, uploadArt } from "./actions";
import { type CardDoc, emptyFact, type Fact, kindName, KINDS, toSlug } from "./card-doc";
import { resizeImage } from "./resize-image";
import { useUnsaved } from "./unsaved";
import { useAction } from "./use-action";

type Props = {
  /** Missing for a new card. */
  slug?: string;
  initial: CardDoc;
  version: number;
  albumLocked?: boolean;
  albums: { slug: string; title: string }[];
  cards: { slug: string; name: string }[];
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const replaceAt = <T,>(list: T[], index: number, value: T) =>
  list.map((item, i) => (i === index ? value : item));
const removeAt = <T,>(list: T[], index: number) => list.filter((_, i) => i !== index);
const section = "border-line border-t pt-6";

export function CardEditor({ slug, initial, version, albumLocked = false, albums, cards }: Props) {
  const router = useRouter();
  const [doc, setDoc] = useState(initial);
  const [saved, setSaved] = useState({ doc: initial, version });
  const [address, setAddress] = useState<string>();
  const [justSaved, setJustSaved] = useState(false);
  const save = useAction();
  const upload = useAction();
  const listId = useId();
  const fileId = useId();

  const dirty = !same(doc, saved.doc);
  // The page has a newer version, and nothing typed here would be lost: show it.
  if (!dirty && !save.busy && version > saved.version) {
    setDoc(initial);
    setSaved({ doc: initial, version });
  }
  // Until the page has caught up with a save, its buttons still hold the previous version number.
  const unsettled = dirty || saved.version !== version;
  const newSlug = address ?? toSlug(doc.name);
  const set = (change: Partial<CardDoc>) => {
    setDoc((current) => ({ ...current, ...change }));
    setJustSaved(false);
  };
  const setFact = (index: number, change: Partial<Fact>) =>
    set({ facts: replaceAt(doc.facts, index, { ...doc.facts[index]!, ...change }) });

  const [, setUnsaved] = useUnsaved();
  useEffect(() => {
    setUnsaved(unsettled);
    if (!dirty) return () => setUnsaved(false);
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      setUnsaved(false);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, unsettled, setUnsaved]);

  function submit() {
    save.run(async () => {
      const result = await saveCard(slug ?? newSlug, doc, saved.version);
      if (result.error !== undefined) return result;
      setDoc(result.doc);
      setSaved({ doc: result.doc, version: result.version });
      setJustSaved(true);
      if (!slug) router.push(`/admin/cards/${newSlug}`);
      return {};
    });
  }

  function chooseImage(file: File | undefined) {
    if (!file) return;
    upload.run(async () => {
      let small: Blob;
      try {
        small = await resizeImage(file);
      } catch {
        return { error: "This file could not be read as an image. Use a PNG, JPEG or WebP." };
      }
      const form = new FormData();
      form.set("file", small, "art");
      const result = await uploadArt(form);
      if (result.error !== undefined) return result;
      set({ image: { ...doc.image, path: result.path } });
      return {};
    });
  }

  return (
    <form
      className="grid gap-8"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_220px]">
        <div className="grid content-start gap-4">
          <Field label="Name" limit={40} value={doc.name} onChange={(e) => set({ name: e.target.value })} />
          {!slug && (
            <Field
              label="Address"
              hint={`The card’s page will be /cards/${newSlug || "…"}. It cannot change later.`}
              value={newSlug}
              onChange={(e) => setAddress(e.target.value)}
            />
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label="Kind"
              value={doc.kind}
              onChange={(e) => set({ kind: e.target.value as CardDoc["kind"] })}
            >
              {KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {kindName(kind)}
                </option>
              ))}
            </Select>
            <Select
              label="Album"
              value={doc.album}
              disabled={albumLocked}
              hint={albumLocked ? "Published cards stay in their album." : undefined}
              onChange={(e) => set({ album: e.target.value })}
            >
              <option value="">Choose an album</option>
              {albums.map((album) => (
                <option key={album.slug} value={album.slug}>
                  {album.title}
                </option>
              ))}
            </Select>
          </div>
          <Field
            label="Introduction"
            limit={160}
            rows={2}
            value={doc.intro}
            onChange={(e) => set({ intro: e.target.value })}
          />
        </div>
        <div className="grid max-w-[220px] content-start gap-3">
          <CollectibleCard
            name={doc.name || "Name"}
            kind={kindName(doc.kind)}
            rarity={null}
            art={doc.image.path ? <Art src={doc.image.path} eager /> : null}
          />
        </div>
      </div>

      <div className={section}>
        <h2 className="text-2xl">Artwork</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor={fileId} className="mb-1 block font-semibold">
              {doc.image.path ? "Replace the image" : "Image"}
            </label>
            <input
              id={fileId}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={upload.busy}
              onChange={(e) => chooseImage(e.target.files?.[0])}
              className="file:bg-panel file:text-ink min-h-11 w-full file:me-3 file:min-h-11 file:rounded-[10px] file:border-0 file:px-4 file:font-semibold"
            />
          </div>
          <Field
            label="Credit"
            value={doc.image.credit}
            onChange={(e) => set({ image: { ...doc.image, credit: e.target.value } })}
          />
          <Field
            label="Licence"
            hint="Original, public domain, CC0 or CC BY."
            value={doc.image.licence}
            onChange={(e) => set({ image: { ...doc.image, licence: e.target.value } })}
          />
        </div>
        {upload.busy && <p className="mt-2">Uploading…</p>}
        {upload.error && <Notice tone="error">{upload.error}</Notice>}
      </div>

      <div className={section}>
        <h2 className="text-2xl">Facts</h2>
        <p className="mt-1">
          Three to five. Each needs one official source, or two from different publishers.
        </p>
        {doc.facts.map((fact, i) => (
          <fieldset key={fact.key} className="bg-panel mt-4 grid gap-4 rounded-[12px] p-4">
            <legend className="font-title float-start text-xl font-extrabold">Fact {i + 1}</legend>
            <Field
              label="Fact"
              hideLabel
              limit={140}
              rows={2}
              value={fact.text}
              onChange={(e) => setFact(i, { text: e.target.value })}
              className="clear-both"
            />
            {fact.sources.map((source, j) => {
              const setSource = (change: Partial<typeof source>) =>
                setFact(i, { sources: replaceAt(fact.sources, j, { ...source, ...change }) });
              return (
                <div key={j} className="grid items-end gap-3 md:grid-cols-[2fr_1fr_auto_auto]">
                  <Field
                    label={`Source ${j + 1} address`}
                    type="url"
                    placeholder="https://"
                    value={source.url}
                    onChange={(e) => setSource({ url: e.target.value })}
                  />
                  <Field
                    label="Publisher"
                    value={source.publisher}
                    onChange={(e) => setSource({ publisher: e.target.value })}
                  />
                  <label className="flex min-h-11 items-center gap-2">
                    <input
                      type="checkbox"
                      className="size-5"
                      checked={source.primary}
                      onChange={(e) => setSource({ primary: e.target.checked })}
                    />
                    Official
                  </label>
                  <Button
                    look="secondary"
                    aria-label={`Remove source ${j + 1} of fact ${i + 1}`}
                    onClick={() => setFact(i, { sources: removeAt(fact.sources, j) })}
                  >
                    Remove
                  </Button>
                </div>
              );
            })}
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="As of"
                hint="Only for numbers that change. For example 2026-07."
                value={fact.asOf ?? ""}
                onChange={(e) => setFact(i, { asOf: e.target.value || null })}
              />
              <Field
                label="Note for the reviewer"
                hint="Never shown on the site."
                value={fact.note ?? ""}
                onChange={(e) => setFact(i, { note: e.target.value || null })}
              />
            </div>
            <div className="flex flex-wrap gap-3">
              {fact.sources.length < 6 && (
                <Button
                  look="secondary"
                  onClick={() =>
                    setFact(i, { sources: [...fact.sources, { url: "", publisher: "", primary: false }] })
                  }
                >
                  Add a source
                </Button>
              )}
              {i > 0 && (
                <Button
                  look="secondary"
                  aria-label={`Move up fact ${i + 1}`}
                  onClick={() =>
                    set({ facts: replaceAt(replaceAt(doc.facts, i, doc.facts[i - 1]!), i - 1, fact) })
                  }
                >
                  Move up
                </Button>
              )}
              <Button
                look="secondary"
                aria-label={`Remove fact ${i + 1}`}
                onClick={() => set({ facts: removeAt(doc.facts, i) })}
              >
                Remove fact
              </Button>
            </div>
          </fieldset>
        ))}
        {doc.facts.length < 5 && (
          <Button
            look="secondary"
            className="mt-4"
            onClick={() => set({ facts: [...doc.facts, emptyFact()] })}
          >
            Add a fact
          </Button>
        )}
      </div>

      <div className={section}>
        <h2 className="text-2xl">Question</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <Field
            label="Question"
            limit={120}
            value={doc.question.text}
            onChange={(e) => set({ question: { ...doc.question, text: e.target.value } })}
          />
          <Select
            label="Answered by"
            value={doc.question.factKey}
            onChange={(e) => set({ question: { ...doc.question, factKey: e.target.value } })}
          >
            <option value="">Choose a fact</option>
            {doc.facts.map((fact, i) => (
              <option key={fact.key} value={fact.key}>
                Fact {i + 1}: {fact.text.slice(0, 60)}
              </option>
            ))}
          </Select>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Field
            label="Right answer"
            value={doc.question.correct}
            onChange={(e) => set({ question: { ...doc.question, correct: e.target.value } })}
          />
          <Field
            label="Wrong answer 1"
            value={doc.question.wrong[0]}
            onChange={(e) =>
              set({ question: { ...doc.question, wrong: [e.target.value, doc.question.wrong[1]] } })
            }
          />
          <Field
            label="Wrong answer 2"
            value={doc.question.wrong[1]}
            onChange={(e) =>
              set({ question: { ...doc.question, wrong: [doc.question.wrong[0], e.target.value] } })
            }
          />
        </div>
      </div>

      <div className={section}>
        <h2 className="text-2xl">Connections</h2>
        <p className="mt-1">At least two, one of them to a card from another world.</p>
        <datalist id={listId}>
          {cards.map((card) => (
            <option key={card.slug} value={card.slug}>
              {card.name}
            </option>
          ))}
        </datalist>
        {doc.links.map((link, i) => (
          <div key={i} className="mt-4 grid items-end gap-3 md:grid-cols-[1fr_2fr_auto]">
            <Field
              label={`Connected card ${i + 1}`}
              list={listId}
              value={link.to}
              onChange={(e) => set({ links: replaceAt(doc.links, i, { ...link, to: e.target.value }) })}
            />
            <Field
              label="Reason, up to 80 characters"
              value={link.note}
              aria-invalid={link.note.length > 80}
              onChange={(e) => set({ links: replaceAt(doc.links, i, { ...link, note: e.target.value }) })}
            />
            <Button
              look="secondary"
              aria-label={`Remove connection ${i + 1}`}
              onClick={() => set({ links: removeAt(doc.links, i) })}
            >
              Remove
            </Button>
          </div>
        ))}
        {doc.links.length < 8 && (
          <Button
            look="secondary"
            className="mt-4"
            onClick={() => set({ links: [...doc.links, { to: "", note: "" }] })}
          >
            Add a connection
          </Button>
        )}
      </div>

      <div className="border-line bg-ground sticky bottom-0 z-2 flex flex-wrap items-center gap-4 border-t py-3">
        <Button type="submit" disabled={save.busy || upload.busy || !dirty || (!slug && !newSlug)}>
          Save
        </Button>
        {save.error ? (
          <Notice tone="error">{save.error}</Notice>
        ) : (
          <p role="status">
            {save.busy ? "Saving…" : dirty ? "You have unsaved changes." : justSaved ? "Saved." : ""}
          </p>
        )}
      </div>
    </form>
  );
}
