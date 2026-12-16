import { useListMyReports } from "@isg/api-client";

import { RecordList } from "@/features/lists/record-list";
import { reportRow } from "@/features/lists/rows";
import { tr } from "@/messages/tr";

export default function MyReportsScreen() {
  const query = useListMyReports({ size: 20 });
  const page = query.data?.data;
  return (
    <RecordList
      title={tr.tabs.myReports}
      emptyText={tr.lists.myReportsEmpty}
      rows={page?.content?.map(reportRow)}
      total={page?.totalElements ?? 0}
      query={query}
    />
  );
}
