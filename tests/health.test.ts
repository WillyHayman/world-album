import { expect, it, vi } from "vitest";
import { checkSupabase } from "@/lib/health";

const env = {
  NEXT_PUBLIC_SUPABASE_URL: "https://x.test",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
};

it("reports each state", async () => {
  expect(await checkSupabase({})).toBe("not_configured");
  expect(
    await checkSupabase(
      env,
      vi.fn(async () => new Response("{}")),
    ),
  ).toBe("ok");
  expect(
    await checkSupabase(
      env,
      vi.fn(async () => new Response("", { status: 500 })),
    ),
  ).toBe("unreachable");
  expect(
    await checkSupabase(
      env,
      vi.fn(async () => Promise.reject(new Error("down"))),
    ),
  ).toBe("unreachable");
});
