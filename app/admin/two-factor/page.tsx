import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/features/editorial/actions";
import { TwoFactor } from "@/features/editorial/two-factor";
import { sessionDatabase } from "@/lib/supabase-session";

export const metadata: Metadata = { title: "Two-factor sign-in" };

export default async function TwoFactorPage() {
  const db = await sessionDatabase();
  const { data: claims } = await db.auth.getClaims();
  if (!claims) redirect("/admin/sign-in");
  if (claims.claims.aal === "aal2") redirect("/admin");
  const { data } = await db.auth.mfa.listFactors();

  return (
    <main className="m-auto w-full max-w-md px-4 py-10">
      <h1 className="mb-4 text-[36px]">Two-factor sign-in</h1>
      <TwoFactor factorId={data?.totp[0]?.id} />
      <form action={signOut} className="mt-6">
        <button className="text-link min-h-11 underline">Use another account</button>
      </form>
    </main>
  );
}
