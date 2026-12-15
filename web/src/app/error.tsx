"use client";

import { Backdrop } from "@/components/brand/backdrop";
import { ErrorView } from "@/components/error-view";

/** A broken screen outside the shell, such as sign-in: the whole page, like the 404 page. */
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="relative grid min-h-dvh place-items-center px-4">
      <Backdrop />
      <ErrorView error={error} retry={retry} />
    </main>
  );
}
