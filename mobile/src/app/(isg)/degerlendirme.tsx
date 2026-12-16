import { useSearchReports } from "@isg/api-client";

import { RecordList } from "@/features/lists/record-list";
import { reportRow } from "@/features/lists/rows";
import { tr } from "@/messages/tr";

/** Reports waiting for a decision, the oldest first. */
export default function ReviewScreen() {
  const query = useSearchReports({
    status: ["SUBMITTED", "UNDER_REVIEW"],
    sort: ["createdAt,asc"],
    size: 20,
  });
  const page = query.data?.data;
  return (
    <RecordList
      title={tr.tabs.review}
      emptyText={tr.lists.reviewEmpty}
      rows={page?.content?.map(reportRow)}
      total={page?.totalElements ?? 0}
      query={query}
    />
  );
}
