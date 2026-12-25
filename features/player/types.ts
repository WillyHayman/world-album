import type { Enums } from "@/lib/database.types";
import type { Rarity } from "@/lib/rarity";

export type OwnedCard = {
  id: string;
  slug: string;
  name: string;
  kind: Enums<"entity_kind">;
  rarity: Rarity;
  image: string;
  quantity: number;
  archived: boolean;
  albums: string[];
};
export type Pack = { id: string; type: "starter" | "daily"; size: number };
export type PlayerState = {
  guest: boolean;
  email: string | null;
  ageConfirmed: boolean;
  nextPackAt: string;
  packs: Pack[];
  cards: OwnedCard[];
  completed: string[];
};
export type DrawnCard = Omit<OwnedCard, "quantity" | "archived" | "albums"> & { isNew: boolean };
export type Finished = { slug: string; title: string }[];
export type Opening = { cards: DrawnCard[]; completed: Finished };

/** Every problem the player can be told about. Each has a sentence in messages/, under "Trouble". */
export const TROUBLES = [
  "offline",
  "failed",
  "too_many",
  "not_signed_in",
  "pack_not_found",
  "pack_expired",
  "age_not_confirmed",
  "album_not_available",
  "card_not_available",
  "already_owned",
  "not_a_duplicate",
  "wrong_price",
  "email_exists",
  "email_address_invalid",
  "otp_disabled",
  "otp_expired",
] as const;
export type Trouble = (typeof TROUBLES)[number];
export const asTrouble = (code: string | undefined): Trouble =>
  TROUBLES.find((trouble) => trouble === code) ?? "failed";
