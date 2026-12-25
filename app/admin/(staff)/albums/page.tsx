import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, Field, Select } from "@/components/form";
import { saveAlbum } from "@/features/editorial/actions";
import { listAlbums } from "@/features/editorial/queries";
import { requireStaff } from "@/features/editorial/staff";
import { ACCENTS } from "@/lib/accents";

export const metadata: Metadata = { title: "Albums" };

type Album = Awaited<ReturnType<typeof listAlbums>>[number];

function AlbumForm({ album, worlds }: { album?: Album; worlds: [string, string][] }) {
  return (
    <ActionForm
      action={saveAlbum}
      submit={album ? "Save" : "Add album"}
      done="Saved. It is on the site now."
      className="py-3"
    >
      {album ? (
        <input type="hidden" name="slug" value={album.slug} />
      ) : (
        <Field
          label="Address"
          name="slug"
          hint="Small letters and hyphens, such as writing-systems. It cannot change later."
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          required
        />
      )}
      <Field label="Title" name="title" defaultValue={album?.title} maxLength={60} required />
      <Field
        label="Description"
        name="description"
        defaultValue={album?.description}
        maxLength={200}
        required
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Select label="World" name="world" defaultValue={album?.world}>
          {worlds.map(([slug, name]) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </Select>
        <Select label="Colour" name="accent" defaultValue={album?.accent}>
          {Object.keys(ACCENTS).map((accent) => (
            <option key={accent}>{accent}</option>
          ))}
        </Select>
      </div>
    </ActionForm>
  );
}

export default async function AlbumsPage() {
  const [{ role }, albums] = await Promise.all([requireStaff(), listAlbums()]);
  if (role !== "admin") notFound();
  const worlds = [...new Map(albums.map((album) => [album.world, album.worldName]))];
  return (
    <>
      <h1 className="text-[40px]">Albums</h1>
      <p className="mt-2 mb-6">Changes here appear on the site straight away.</p>
      {albums.map((album) => (
        <details key={album.slug} className="border-line border-t">
          <summary className="font-title min-h-11 cursor-pointer py-3 text-lg font-extrabold">
            {album.title}
          </summary>
          <AlbumForm album={album} worlds={worlds} />
        </details>
      ))}
      <h2 className="border-line mt-10 border-t pt-6 text-2xl">New album</h2>
      <AlbumForm worlds={worlds} />
    </>
  );
}
