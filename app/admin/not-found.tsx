import Link from "next/link";

export default function NotFound() {
  return (
    <div className="px-4 py-14 text-center">
      <h1 className="text-[36px]">There is nothing here</h1>
      <p className="mt-3">
        <Link href="/admin" className="text-link underline">
          Go to the cards
        </Link>
      </p>
    </div>
  );
}
