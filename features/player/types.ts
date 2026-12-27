import type { Enums } from "@/lib/database.types";
import type messages from "@/messages/en.json";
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
export type Pack = { id: string; type: "starter" | "daily" | "learning"; size: number };
export type PlayerState = {
  guest: boolean;
  email: string | null;
  ageConfirmed: boolean;
  nextPackAt: string;
  packs: Pack[];
  cards: OwnedCard[];
  completed: string[];
  /** The furthest stage of every card the player has seen, by address. Owning a card is separate. */
  stages: Record<string, "discovered" | "explored" | "mastered">;
  xp: number;
  /** Right answers saved toward the next learning pack. */
  learningAnswers: number;
  learningPackToday: boolean;
  achievements: { code: Achievement; goal: number; value: number; unlocked: boolean }[];
};
export type Achievement = keyof typeof messages.Achievement;
export type Rewards = { xp: number; achievements: Achievement[] };
export type Answer = { correct: false } | { correct: true; fact: string | null; rewards: Rewards };
/** Right answers that earn a learning pack. The rule itself is in count_right_answer. */
export const LEARNING_GOAL = 3;
export type DrawnCard = Omit<OwnedCard, "quantity" | "archived" | "albums"> & { isNew: boolean };
export type Finished = { slug: string; title: string }[];
export type Opening = { cards: DrawnCard[]; completed: Finished; rewards: Rewards };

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
  "card_not_owned",
  "question_changed",
  "already_owned",
  "not_a_duplicate",
  "wrong_price",
  "report_length",
  "staff_account",
  "captcha_failed",
  "email_exists",
  "email_address_invalid",
  "otp_disabled",
  "otp_expired",
] as const;
export type Trouble = (typeof TROUBLES)[number];
export const asTrouble = (code: string | undefined): Trouble =>
  TROUBLES.find((trouble) => trouble === code) ?? "failed";
