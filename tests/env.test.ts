import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const url = "https://example.supabase.co";
const env = (key?: string, address: string | undefined = url) => ({
  NEXT_PUBLIC_SUPABASE_URL: address,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
});

describe("parseEnv", () => {
  it("accepts a complete pair and an empty one", () => {
    expect(parseEnv(env("sb_publishable_x")).NEXT_PUBLIC_SUPABASE_URL).toBe(url);
    expect(parseEnv(env("", ""))).toEqual({});
  });
  it("rejects a secret key in a public variable", () => {
    expect(() => parseEnv(env("sb_secret_x"))).toThrow(/publishable key/);
  });
  it("rejects half a configuration", () => {
    expect(() => parseEnv(env())).toThrow(/both/);
  });
});
