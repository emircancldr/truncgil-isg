import type { Metadata } from "next";

import { TaskList } from "@/features/tasks/task-list";

export const metadata: Metadata = { title: "Görevlerim" };

export default function TasksPage() {
  return <TaskList />;
}
