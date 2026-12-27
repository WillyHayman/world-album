"use server";

import { contentLocale } from "@/features/catalogue/text";
import { endSession } from "@/lib/session-actions";
import { sessionDatabase } from "@/lib/supabase-session";
import { asTrouble, type Answer, type Opening, type Rewards, type Trouble } from "./types";

type Result<T> = { trouble: Trouble; data?: undefined } | { trouble?: undefined; data: T };

/** Our own rules raise short codes with P0001 or 42501. Anything else is logged and shown as "failed". */
function troubleOf(error: { code?: string; message: string }): Trouble {
  if (error.code === "P0001" || error.code === "42501") return asTrouble(error.message);
  console.error("Player:", error.code, error.message);
  return "failed";
}

export async function openPack(grantId: string, album: string, locale: string): Promise<Result<Opening>> {
  const db = await sessionDatabase();
  const { data, error } = await db.rpc("open_pack", {
    grant_id: grantId,
    album_slug: album,
    in_locale: contentLocale(locale),
  });
  return error ? { trouble: troubleOf(error) } : { data: data as Opening };
}

export async function swapCards(
  operationId: string,
  wanted: string,
  spend: Record<string, number>,
  locale: string,
): Promise<Result<Omit<Opening, "cards">>> {
  const db = await sessionDatabase();
  const { data, error } = await db.rpc("swap_cards", {
    operation_id: operationId,
    wanted,
    spend,
    in_locale: contentLocale(locale),
  });
  return error ? { trouble: troubleOf(error) } : { data: data as Omit<Opening, "cards"> };
}

/** Records that the player read a card's page. */
export async function visitCard(slug: string): Promise<Result<Rewards>> {
  const { data, error } = await (await sessionDatabase()).rpc("visit_card", { card_slug: slug });
  return error ? { trouble: troubleOf(error) } : { data: data as Rewards };
}

export async function answerQuestion(
  questionId: string,
  answer: string,
  locale: string,
): Promise<Result<Answer>> {
  const db = await sessionDatabase();
  const { data, error } = await db.rpc("answer_question", {
    question_id: questionId,
    answer,
    in_locale: contentLocale(locale),
  });
  return error ? { trouble: troubleOf(error) } : { data: data as Answer };
}

export async function confirmAge(): Promise<Result<true>> {
  const { error } = await (await sessionDatabase()).rpc("confirm_age");
  return error ? { trouble: troubleOf(error) } : { data: true };
}

/** Works for visitors too. reportId is picked once per report, so a retry does not send it twice. */
export async function reportCard(reportId: string, slug: string, message: string): Promise<Result<true>> {
  const db = await sessionDatabase();
  const { error } = await db.rpc("report_card", { report_id: reportId, card_slug: slug, message });
  return error ? { trouble: troubleOf(error) } : { data: true };
}

/** Deletes the player and everything that is theirs, then forgets the session. */
export async function deleteEverything(): Promise<Result<true>> {
  const { error } = await (await sessionDatabase()).rpc("delete_me");
  if (error) return { trouble: troubleOf(error) };
  await endSession();
  return { data: true };
}

/** Turns a guest into an account, keeping every card. Supabase emails a code to finish it. */
export async function keepCollection(email: string, isOldEnough: boolean): Promise<Result<true>> {
  if (isOldEnough !== true) return { trouble: "age_not_confirmed" };
  const age = await confirmAge();
  if (age.trouble) return age;
  const db = await sessionDatabase();
  const { error } = await db.auth.updateUser({ email });
  if (!error) return { data: true };
  return { trouble: error.status === 429 ? "too_many" : asTrouble(error.code) };
}
