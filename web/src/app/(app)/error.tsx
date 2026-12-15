"use client";

import { ErrorView } from "@/components/error-view";

/** A broken screen inside the signed-in shell: the menu stays, so people can go elsewhere. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto mt-10 flex max-w-lg justify-center">
      <ErrorView error={error} retry={retry} />
    </div>
  );
}
