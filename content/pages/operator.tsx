import { OPERATOR } from "@/lib/site";

const gap = (text: string) => <mark className="bg-focus text-night px-1 font-semibold">[{text}]</mark>;

/** Clearly marked gaps until the operator is decided. */
export const operatorName = OPERATOR?.name ?? gap("name of the person or company, to be filled in");
export const operatorContact = OPERATOR ? (
  <a href={`mailto:${OPERATOR.contact}`}>{OPERATOR.contact}</a>
) : (
  gap("contact address, to be filled in")
);

export const DRAFT_NOTICE = "This page is a draft. A lawyer has not checked it yet, and it is not final.";
