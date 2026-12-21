import { router } from "expo-router";

import { useUser } from "@/features/auth/auth-provider";
import { canAssign } from "@/features/auth/stage";
import { RecordList } from "@/features/lists/record-list";
import { TaskList } from "@/features/tasks/task-list";
import { useWorkPages } from "@/features/tasks/use-work-pages";
import { tr } from "@/messages/tr";

const open = (id: string) => router.navigate({ pathname: "/gorev/[id]", params: { id } });

/** The unit's open work for its manager, the person's own tasks for a technician. */
export default function WorkScreen() {
  const user = useUser();
  return user && canAssign(user) ? (
    <UnitWork />
  ) : (
    <TaskList title={tr.tabs.myTasks} onOpen={open} />
  );
}

function UnitWork() {
  const { query, rows, total, more } = useWorkPages({
    status: ["OPEN", "ASSIGNED", "IN_PROGRESS", "ON_HOLD"],
  });
  return (
    <RecordList
      title={tr.tabs.unitWork}
      emptyText={tr.lists.workEmpty}
      rows={rows}
      total={total}
      query={query}
      onOpen={open}
      more={more}
    />
  );
}
