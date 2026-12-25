import type { Metadata } from "next";
import { ActionForm, Field, Notice } from "@/components/form";
import { signIn } from "@/features/editorial/actions";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/admin/sign-in">) {
  const { problem } = await searchParams;
  return (
    <main className="m-auto w-full max-w-sm px-4 py-10">
      <h1 className="mb-6 text-[36px]">{BRAND.name} editors</h1>
      {problem === "no-access" && (
        <div className="mb-5">
          <Notice tone="error">
            This account does not have access. Ask an admin to add you, or use another account.
          </Notice>
        </div>
      )}
      <ActionForm action={signIn} submit="Sign in">
        <Field label="Email" name="email" type="email" autoComplete="username" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      </ActionForm>
    </main>
  );
}
