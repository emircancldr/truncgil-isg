import { router } from "expo-router";

import { useUser } from "@/features/auth/auth-provider";
import { canAssign } from "@/features/auth/stage";
import { TaskList } from "@/features/tasks/task-list";
import { UnitWork } from "@/features/unit/unit-work";
import { tr } from "@/messages/tr";

const open = (id: string) => router.navigate({ pathname: "/gorev/[id]", params: { id } });

/** The unit's work for its manager, the person's own tasks for a technician. */
export default function WorkScreen() {
  const user = useUser();
  return user && canAssign(user) ? (
    <UnitWork onOpen={open} />
  ) : (
    <TaskList title={tr.tabs.myTasks} onOpen={open} />
  );
}
