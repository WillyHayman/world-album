import Image from "next/image";

/** Card artwork. Decorative: the card's name always sits next to it as text. */
export function Art({ src, eager = false }: { src: string; eager?: boolean }) {
  // SVG drawings need no resizing, so they skip the image optimiser.
  return (
    <Image
      src={src}
      alt=""
      width={200}
      height={200}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      className="size-full object-contain"
    />
  );
}
