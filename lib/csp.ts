const CAPTCHA = "https://challenges.cloudflare.com";

/**
 * What a page may load. With a nonce, only scripts we marked ourselves can run. Public pages are cached and shared by
 * everyone, so they cannot carry a one-time nonce: they accept inline scripts, but only files from us and the captcha.
 */
export function contentPolicy(nonce?: string) {
  const database = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? ` ${new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin}`
    : "";
  const dev = process.env.NODE_ENV === "development";
  const scripts = nonce ? `'nonce-${nonce}' 'strict-dynamic'` : "'unsafe-inline'";
  return [
    "default-src 'self'",
    `script-src 'self' ${scripts} ${CAPTCHA}${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${database}`,
    `connect-src 'self'${database}${dev ? " ws:" : ""}`,
    `frame-src ${CAPTCHA}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
  ].join("; ");
}
