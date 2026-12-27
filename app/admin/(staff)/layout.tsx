import Link from "next/link";
import { signOut } from "@/features/editorial/actions";
import { isAtLeast, requireStaff } from "@/features/editorial/staff";
import { BRAND } from "@/lib/brand";

const link = "flex min-h-11 items-center px-3 hover:underline";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const { role } = await requireStaff();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:p-3">
        Skip to content
      </a>
      <header className="bg-deep text-white">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-x-2 px-4 py-2">
          <Link
            href="/admin"
            className="font-title me-auto flex min-h-11 items-center text-xl font-extrabold"
          >
            {BRAND.name} editors
          </Link>
          <nav aria-label="Main" className="-ms-3 flex flex-wrap font-semibold">
            <Link href="/admin" className={link}>
              Cards
            </Link>
            <Link href="/admin/import" className={link}>
              Import
            </Link>
            <Link href="/admin/reports" className={link}>
              Reports
            </Link>
            <Link href="/admin/numbers" className={link}>
              Numbers
            </Link>
            <Link href="/admin/history" className={link}>
              History
            </Link>
            {isAtLeast(role, "admin") && (
              <>
                <Link href="/admin/albums" className={link}>
                  Albums
                </Link>
                <Link href="/admin/people" className={link}>
                  People
                </Link>
              </>
            )}
            <Link href="/admin/account" className={link}>
              Account
            </Link>
            <form action={signOut}>
              <button className={link}>Sign out</button>
            </form>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-8">
        {children}
      </main>
    </>
  );
}
