import Image from "next/image";

const UPLOADS = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/card-art/`;

/** Card artwork. Decorative: the card's name always sits next to it as text. */
export function Art({ src, eager = false }: { src: string; eager?: boolean }) {
  // Drawings need no resizing, and uploads are resized before they are stored, so both skip the optimiser.
  return (
    <Image
      src={src.startsWith("/") ? src : UPLOADS + src}
      alt=""
      width={200}
      height={200}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      className="size-full object-contain"
    />
  );
}
