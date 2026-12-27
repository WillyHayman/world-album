import type { ReactNode } from "react";

export type Section = { title: string; body: ReactNode };

/** A page of plain text, for About and the legal pages. */
export function ProsePage({
  title,
  notice,
  sections,
}: {
  title: string;
  notice?: string;
  sections: Section[];
}) {
  return (
    <article className="mx-auto w-full max-w-[1160px] px-4 py-10">
      <h1 className="text-[clamp(38px,6vw,52px)]">{title}</h1>
      {notice && (
        <p className="bg-focus text-night rounded-card mt-6 max-w-[68ch] px-4 py-3 font-semibold">{notice}</p>
      )}
      <div className="grid max-w-[68ch] gap-3 [&_a]:underline [&_h2]:mt-7 [&_h2]:text-[28px] [&_li]:mt-1 [&_ul]:list-disc [&_ul]:ps-5">
        {sections.map((section) => (
          <section key={section.title} className="grid gap-3">
            <h2>{section.title}</h2>
            {section.body}
          </section>
        ))}
      </div>
    </article>
  );
}
