import type { Metadata } from "next";
import { ActionForm, Field } from "@/components/form";
import { changePassword } from "@/features/editorial/actions";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <>
      <h1 className="mb-6 text-[40px]">Change your password</h1>
      <ActionForm
        action={changePassword}
        submit="Change password"
        done="Your password has changed."
        className="max-w-sm"
      >
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          hint="At least 12 characters."
          required
        />
      </ActionForm>
    </>
  );
}
