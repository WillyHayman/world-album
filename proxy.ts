import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { contentPolicy } from "./lib/csp";
import { sessionClient } from "./lib/supabase-session";

const publicPages = createMiddleware(routing);

/** Keeps staff signed in. Access itself is checked by each page and by the database, not here. */
async function refreshStaffSession(request: NextRequest) {
  const policy = contentPolicy(crypto.randomUUID());
  // Next.js reads the nonce from this and puts it on its own scripts.
  request.headers.set("Content-Security-Policy", policy);
  let response = NextResponse.next({ request });
  const client = sessionClient({
    getAll: () => request.cookies.getAll(),
    setAll: (list) => {
      for (const { name, value } of list) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of list) response.cookies.set(name, value, options);
    },
  });
  await client?.auth.getClaims();
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export default function proxy(request: NextRequest) {
  return /^\/admin(\/|$)/.test(request.nextUrl.pathname)
    ? refreshStaffSession(request)
    : publicPages(request);
}

export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };
