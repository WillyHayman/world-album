import type { Metadata } from "next";
import { Notice } from "@/components/form";
import { SignInForm } from "@/features/editorial/sign-in-form";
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
      <SignInForm />
    </main>
  );
}
