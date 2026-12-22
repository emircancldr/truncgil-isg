import { useState } from "react";

import { Segmented } from "@/components/segmented";
import { tr } from "@/messages/tr";

import { ReviewQueue } from "./review-queue";
import { VerifyQueue } from "./verify-queue";

type Tab = "review" | "verify";

type Props = { onReview: (reportId: string) => void; onVerify: (workOrderId: string) => void };

/** The specialist's two queues: reports to decide on, and finished repairs to check. */
export function WorkQueue({ onReview, onVerify }: Props) {
  const t = tr.isg.queue;
  const [tab, setTab] = useState<Tab>("review");
  const tabs = (
    <Segmented<Tab>
      label={t.tabsLabel}
      value={tab}
      onChange={setTab}
      options={[
        { value: "review", label: t.tabs.review },
        { value: "verify", label: t.tabs.verify },
      ]}
    />
  );
  return tab === "review" ? (
    <ReviewQueue header={tabs} onOpen={onReview} />
  ) : (
    <VerifyQueue header={tabs} onOpen={onVerify} />
  );
}
