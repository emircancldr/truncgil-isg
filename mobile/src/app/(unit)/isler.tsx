import { useSearchWorkOrders } from "@isg/api-client";

import { useUser } from "@/features/auth/auth-provider";
import { canAssign } from "@/features/auth/stage";
import { RecordList } from "@/features/lists/record-list";
import { workOrderRow } from "@/features/lists/rows";
import { tr } from "@/messages/tr";

/** Open work: of the whole unit for its manager, the user's own for a technician. */
export default function WorkScreen() {
  const user = useUser();
  const manager = user ? canAssign(user) : false;
  const query = useSearchWorkOrders(
    {
      status: ["OPEN", "ASSIGNED", "IN_PROGRESS", "ON_HOLD"],
      assigneeId: manager ? undefined : user?.id,
      size: 20,
    },
    { query: { enabled: Boolean(user?.id) } },
  );
  const page = query.data?.data;
  return (
    <RecordList
      title={manager ? tr.tabs.unitWork : tr.tabs.myTasks}
      emptyText={tr.lists.workEmpty}
      rows={page?.content?.map(workOrderRow)}
      total={page?.totalElements ?? 0}
      query={query}
    />
  );
}
