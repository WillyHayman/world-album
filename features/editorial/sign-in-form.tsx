"use client";

import { useRouter } from "next/navigation";
import { ActionForm, Field } from "@/components/form";
import { passwordSignIn } from "@/lib/auth-client";
import { storeSession } from "@/lib/session-actions";

export function SignInForm() {
  const router = useRouter();
  async function signIn(_: unknown, form: FormData) {
    const answer = await passwordSignIn(String(form.get("email")), String(form.get("password")));
    if (answer.code === "too_many") return { error: "Too many tries. Wait a few minutes." };
    if (answer.code === "offline") return { error: "The connection failed. Please try again." };
    // The same answer for a wrong email and a wrong password, so nobody can find out who works here.
    if (!answer.data) return { error: "That email and password do not match." };
    if (!(await storeSession(answer.data))) return { error: "Something went wrong. Please try again." };
    router.push("/admin/two-factor");
    return {};
  }
  return (
    <ActionForm action={signIn} submit="Sign in">
      <Field label="Email" name="email" type="email" autoComplete="username" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
    </ActionForm>
  );
}
