import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, Field, Select } from "@/components/form";
import { addStaff, changeStaff } from "@/features/editorial/actions";
import { listStaff } from "@/features/editorial/queries";
import { requireStaff } from "@/features/editorial/staff";

export const metadata: Metadata = { title: "People" };

const ROLES = {
  editor: "Editor: writes cards",
  reviewer: "Reviewer: also reviews and publishes",
  admin: "Admin: also manages albums and people",
};
const options = Object.entries(ROLES).map(([role, label]) => (
  <option key={role} value={role}>
    {label}
  </option>
));

export default async function PeoplePage() {
  const { role } = await requireStaff();
  if (role !== "admin") notFound();
  const people = await listStaff();
  return (
    <>
      <h1 className="mb-6 text-[40px]">People</h1>
      <ul className="border-line border-b">
        {people.map((person) => (
          <li key={person.user_id} className="border-line border-t py-4">
            <h2 className="text-lg">{person.name}</h2>
            {person.isMe ? (
              <p>You. {ROLES[person.role]}. Another admin can change this.</p>
            ) : (
              <ActionForm action={changeStaff} submit="Save" className="mt-2">
                <input type="hidden" name="person" value={person.user_id} />
                <div className="grid gap-4 md:grid-cols-2">
                  <Select label="Role" name="role" defaultValue={person.role}>
                    {options}
                  </Select>
                  <Select label="Access" name="active" defaultValue={person.active ? "yes" : "no"}>
                    <option value="yes">Can sign in</option>
                    <option value="no">No access</option>
                  </Select>
                </div>
              </ActionForm>
            )}
          </li>
        ))}
      </ul>
      <h2 className="mt-10 text-2xl">Add someone</h2>
      <p className="mt-1 mb-4 max-w-[60ch]">
        First create their account in Supabase, under Authentication, with a temporary password. Then add them
        here. They set up two-factor sign-in the first time they sign in.
      </p>
      <ActionForm action={addStaff} submit="Add" done="Added." className="max-w-xl">
        <Field label="Email" name="email" type="email" required />
        <Field
          label="Name"
          name="name"
          maxLength={60}
          hint="Other staff see this beside the changes they make."
          required
        />
        <Select label="Role" name="role">
          {options}
        </Select>
      </ActionForm>
    </>
  );
}
