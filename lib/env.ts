import { z } from "zod";

const blankIsUnset = (value: unknown) => (value === "" ? undefined : value);

const schema = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: z.preprocess(blankIsUnset, z.url().optional()),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.preprocess(
      blankIsUnset,
      z
        .string()
        .startsWith(
          "sb_publishable_",
          "Use the publishable key. Secret and legacy keys must never be public.",
        )
        .optional(),
    ),
    // Turns the captcha on. Its secret half goes into Supabase, never here.
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.preprocess(
      blankIsUnset,
      z
        .string()
        .regex(/^[0-3]x/, "Use the site key. The secret key belongs in Supabase.")
        .optional(),
    ),
  })
  .refine((env) => !env.NEXT_PUBLIC_SUPABASE_URL === !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    message: "Set both the Supabase URL and the publishable key, or neither.",
  });

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  return result.data;
}
