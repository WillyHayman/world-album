"use client";

/**
 * Cloudflare Turnstile, which checks that a visitor is a person, usually without asking them anything. Off until
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY is set. Supabase checks the token, so its captcha setting must be on as well.
 */
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<Turnstile> | undefined;
function load(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("captcha")));
    script.onerror = () => reject(new Error("captcha"));
    document.head.append(script);
  }).catch((error) => {
    // So the next try loads it again.
    loading = undefined;
    throw error;
  });
  return loading;
}

/** A one-time token for the next sign-in request. Undefined when the check is off. Throws if it fails. */
export async function captchaToken(): Promise<string | undefined> {
  if (!SITE_KEY) return undefined;
  const turnstile = await load();
  // A dialog, because a question has to appear above the pack dialog. Until then it stays out of sight.
  const dialog = document.createElement("dialog");
  dialog.className = "captcha";
  document.body.append(dialog);
  let widget: string | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error("captcha"));
      dialog.addEventListener("cancel", fail);
      widget = turnstile.render(dialog, {
        sitekey: SITE_KEY,
        appearance: "interaction-only",
        callback: resolve,
        "error-callback": fail,
        "timeout-callback": fail,
        "unsupported-callback": fail,
        "before-interactive-callback": () => dialog.showModal(),
        "after-interactive-callback": () => dialog.close(),
      });
    });
  } finally {
    if (widget) turnstile.remove(widget);
    dialog.remove();
  }
}
