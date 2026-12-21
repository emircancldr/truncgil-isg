import { TASK_SORT, TASK_TABS, type TaskTab } from "@isg/api-client/workorder";
import { useState } from "react";

import { Segmented } from "@/components/segmented";
import { useUser } from "@/features/auth/auth-provider";
import { RecordList } from "@/features/lists/record-list";
import { tr } from "@/messages/tr";

import { useWorkPages } from "./use-work-pages";

type Props = { title: string; onOpen: (id: string) => void };

/**
 * The work assigned to the signed-in person (UAT-05): what to do now, the nearest deadline
 * first, and what they finished.
 */
export function TaskList({ title, onOpen }: Props) {
  const t = tr.tasks.list;
  const user = useUser();
  const [tab, setTab] = useState<TaskTab>("active");
  const { query, rows, total, more } = useWorkPages(
    { status: TASK_TABS[tab], assigneeId: user?.id, sort: [TASK_SORT[tab]] },
    Boolean(user?.id),
  );
  return (
    <RecordList
      title={title}
      emptyText={t.empty[tab]}
      header={
        <Segmented<TaskTab>
          label={t.status}
          value={tab}
          onChange={setTab}
          options={[
            { value: "active", label: t.tabs.active },
            { value: "done", label: t.tabs.done },
          ]}
        />
      }
      rows={rows}
      total={total}
      query={query}
      onOpen={onOpen}
      more={more}
    />
  );
}
