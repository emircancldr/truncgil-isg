import type { Metadata } from "next";
import { Suspense } from "react";

import { TaskScreen } from "@/features/tasks/task-screen";

export const metadata: Metadata = { title: "Görev" };

export default function TaskPage({ params }: PageProps<"/gorevlerim/[id]">) {
  return (
    <Suspense>
      <TaskScreen params={params} />
    </Suspense>
  );
}
