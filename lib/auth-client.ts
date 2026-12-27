"use client";

import { captchaToken } from "./captcha";

/**
 * Sign-in requests go straight from the browser to Supabase, so its limits per visitor see the visitor and not
 * our server. The session that comes back is handed to storeSession and kept out of reach of page scripts.
 */
export type Tokens = { access_token: string; refresh_token: string };
type Answer<T> = { data: T; code?: undefined } | { data?: undefined; code: string };

async function call<T>(path: string, body: object): Promise<Answer<T>> {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/${path}`, {
      method: "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await response.json();
    if (response.ok) return { data };
    return { code: response.status === 429 ? "too_many" : (data.error_code ?? "failed") };
  } catch {
    return { code: "offline" };
  }
}

/** For the requests that bots like. Supabase refuses them without a token once its captcha setting is on. */
async function guardedCall<T>(path: string, body: object): Promise<Answer<T>> {
  let captcha_token: string | undefined;
  try {
    captcha_token = await captchaToken();
  } catch {
    return { code: "captcha_failed" };
  }
  return call<T>(path, captcha_token ? { ...body, gotrue_meta_security: { captcha_token } } : body);
}

export const createGuest = () => guardedCall<Tokens>("signup", { data: {} });
export const passwordSignIn = (email: string, password: string) =>
  guardedCall<Tokens>("token?grant_type=password", { email, password });
/** Emails a code to an existing account. Fails with otp_disabled if there is none. */
export const sendSignInCode = (email: string) => guardedCall<object>("otp", { email, create_user: false });
export const verifyCode = (type: "email" | "email_change", email: string, token: string) =>
  call<Tokens>("verify", { type, email, token });
