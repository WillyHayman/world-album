import { sessionDatabase } from "@/lib/supabase-session";

/** Everything we hold about the player, as a file. */
export async function GET() {
  const { data, error } = await (await sessionDatabase()).rpc("my_data");
  if (error) {
    if (error.message !== "not_signed_in") console.error("my_data:", error.code, error.message);
    const signedOut = error.code === "42501";
    return new Response(
      signedOut
        ? "You are signed out. Sign in to download your data."
        : "Something went wrong. Please try again.",
      {
        status: signedOut ? 401 : 503,
        headers: { "Cache-Control": "private, no-store", "Content-Type": "text/plain; charset=utf-8" },
      },
    );
  }
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="worldful-my-data.json"',
    },
  });
}
