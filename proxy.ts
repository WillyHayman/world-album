import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { sessionClient } from "./lib/supabase-session";

const publicPages = createMiddleware(routing);

/** Keeps staff signed in. Access itself is checked by each page and by the database, not here. */
async function refreshStaffSession(request: NextRequest) {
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
  return response;
}

export default function proxy(request: NextRequest) {
  return /^\/admin(\/|$)/.test(request.nextUrl.pathname)
    ? refreshStaffSession(request)
    : publicPages(request);
}

export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };
