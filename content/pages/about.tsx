import type { Section } from "@/components/prose-page";
import { BRAND } from "@/lib/brand";
import { operatorContact } from "./operator";

export const about: Section[] = [
  {
    title: "What this is",
    body: (
      <p>
        {BRAND.name} is a game of collecting real knowledge. You open free packs, fill albums, and find out
        how things in the world are connected.
      </p>
    ),
  },
  {
    title: "What we promise",
    body: (
      <ul>
        <li>Packs are always free, and the odds are shown beside every pack.</li>
        <li>Missing a day costs you nothing.</li>
        <li>There are no advertisements, and we do not sell anything about you.</li>
      </ul>
    ),
  },
  {
    title: "How cards are made",
    body: (
      <>
        <p>
          Every fact on a card names its sources. Before a card counts as checked, a person compares each fact
          with those sources, and a second person approves the card.
        </p>
        <p>
          Many cards here are still drafts, and say so at the top. AI tools helped to draft them, and nobody
          has checked their facts yet.
        </p>
      </>
    ),
  },
  {
    title: "Found a mistake?",
    body: (
      <p>
        Every card has a “Report a mistake” button under its facts. An editor reads each report, and corrects
        the card or takes it off the site.
      </p>
    ),
  },
  {
    title: "Is something here yours?",
    body: (
      <p>
        If you think a text or picture uses your work without permission, or is about you and should not be
        here, write to {operatorContact}. Tell us which page it is and what the problem is. We take a card off
        the site while we look into a serious complaint.
      </p>
    ),
  },
  {
    title: "Names and logos",
    body: (
      <p>
        Companies, brands and places are named only to tell you about them. {BRAND.name} is not connected to
        them or approved by them. The pictures are our own drawings, not official logos.
      </p>
    ),
  },
];
