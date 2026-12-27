import { z } from "zod";

const problem = z.object({
  message: z.string().max(500),
  where: z.string().max(1000),
  page: z.string().max(200),
});

/** Errors that happened in a browser, written to the same log as the server's own. See instrumentation-client.ts. */
export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, { status: 403 });
  const text = await request.text();
  if (text.length > 4000) return new Response(null, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {}
  const result = problem.safeParse(body);
  if (!result.success) return new Response(null, { status: 400 });
  // As JSON, so a message cannot fake another line in the log.
  console.error("Browser:", JSON.stringify(result.data));
  return new Response(null, { status: 204 });
}
