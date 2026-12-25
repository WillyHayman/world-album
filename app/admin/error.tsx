"use client";

import { Button } from "@/components/button";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="px-4 py-14 text-center">
      <h1 className="mb-5 text-[36px]">Something went wrong</h1>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
