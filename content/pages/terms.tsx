import type { Section } from "@/components/prose-page";
import { Link } from "@/i18n/navigation";
import { BRAND } from "@/lib/brand";
import { operatorContact, operatorName } from "./operator";

export const terms: Section[] = [
  {
    title: "Who we are",
    body: (
      <p>
        {BRAND.name} is run by {operatorName}. You can reach us at {operatorContact}. By playing, you agree to
        these terms.
      </p>
    ),
  },
  {
    title: "Playing",
    body: (
      <ul>
        <li>You have to be 16 or older to keep an account.</li>
        <li>Everything in the game is free. Nothing can be bought with money.</li>
        <li>
          Cards, packs and XP are part of the game. They have no value outside it and cannot be sold or
          exchanged for money.
        </li>
        <li>What a pack contains is decided by chance, with the odds shown beside it.</li>
        <li>
          If you play as a guest, your collection lives in one browser. If you clear it, or do not open a pack
          for 30 days, the collection is gone.
        </li>
      </ul>
    ),
  },
  {
    title: "Fair play",
    body: (
      <p>
        Please play yourself. Do not use scripts, try to get around the limits, or disturb the site for
        others. We may close accounts that do.
      </p>
    ),
  },
  {
    title: "The facts",
    body: (
      <p>
        We do our best to be right, and show our sources. Cards marked as drafts have not been checked. Do not
        rely on a card for decisions that matter. If you see a mistake,{" "}
        <Link href="/about">please report it</Link>.
      </p>
    ),
  },
  {
    title: "What belongs to whom",
    body: (
      <p>
        The texts, drawings and design of {BRAND.name} belong to us or to the people named beside them. You
        may share links and pictures of your collection. Please ask before copying more than that.
      </p>
    ),
  },
  {
    title: "Changes and endings",
    body: (
      <p>
        {BRAND.name} is new and will change: cards may be corrected, taken off or given another rarity. You
        can delete your account whenever you like. If we ever stop, we will say so in time for you to download
        your data.
      </p>
    ),
  },
  {
    title: "Responsibility",
    body: (
      <p>
        We offer {BRAND.name} as it is and cannot promise that it always works. Nothing here takes away rights
        that the law gives you.
      </p>
    ),
  },
];
