// Points the app at the local Supabase by writing .env.local. Usage: pnpm supabase:env
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const status = execFileSync("supabase", ["status", "-o", "env"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
});
const value = (name) => status.match(new RegExp(`^${name}="?([^"\\n]+)`, "m"))?.[1];
const wanted = {
  NEXT_PUBLIC_SUPABASE_URL: value("API_URL"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: value("PUBLISHABLE_KEY"),
};
if (Object.values(wanted).some((v) => !v))
  throw new Error("Local Supabase is not fully running. Start it with: pnpm supabase:start");

const others = existsSync(".env.local")
  ? readFileSync(".env.local", "utf8")
      .split("\n")
      .filter((line) => line && !Object.keys(wanted).some((key) => line.startsWith(`${key}=`)))
  : [];
writeFileSync(
  ".env.local",
  [...others, ...Object.entries(wanted).map(([k, v]) => `${k}=${v}`), ""].join("\n"),
);
console.log("Wrote .env.local");
