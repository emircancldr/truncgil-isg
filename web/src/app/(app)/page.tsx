import { Suspense } from "react";

import { Welcome, WelcomeSkeleton } from "@/features/home/welcome";

export default function HomePage() {
  return (
    <Suspense fallback={<WelcomeSkeleton />}>
      <Welcome />
    </Suspense>
  );
}
