import { parseEnv } from "@/lib/env";
import { checkSupabase } from "@/lib/health";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await checkSupabase(parseEnv(process.env));
  return Response.json({ app: "ok", supabase }, { status: supabase === "unreachable" ? 503 : 200 });
}
