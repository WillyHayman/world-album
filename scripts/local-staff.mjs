// Creates test staff in the local Supabase, never anywhere else. Usage: pnpm staff:local
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";

export const LOCAL_PASSWORD = "local-only-password";

/** Full access to the local database, for tests. Refuses any other address. */
export function localDatabase() {
  const status = execFileSync("supabase", ["status", "-o", "env"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const value = (name) => status.match(new RegExp(`^${name}="?([^"\\n]+)`, "m"))?.[1];
  const url = value("API_URL");
  if (!url || !["127.0.0.1", "localhost"].includes(new URL(url).hostname))
    throw new Error("This only works with a local Supabase.");
  return createClient(url, value("SECRET_KEY"), { auth: { persistSession: false } });
}

export async function createStaff(people) {
  const db = localDatabase();
  for (const { email, name, role } of people) {
    const { data, error } = await db.auth.admin.createUser({
      email,
      password: LOCAL_PASSWORD,
      email_confirm: true,
    });
    if (error?.code === "email_exists") continue;
    if (error) throw error;
    if (role) await db.from("staff").insert({ user_id: data.user.id, name, role }).throwOnError();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const people = ["editor", "reviewer", "admin"].map((role) => ({
    role,
    email: `${role}@worldful.test`,
    name: `Test ${role}`,
  }));
  await createStaff(people);
  console.log(
    `Sign in at /admin with ${people.map((p) => p.email).join(", ")} and the password "${LOCAL_PASSWORD}".`,
  );
}
