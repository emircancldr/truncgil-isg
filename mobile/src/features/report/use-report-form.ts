import {
  getListMyReportsQueryKey,
  getSearchReportsQueryKey,
  useListCatalogAreas,
  useListCatalogSites,
} from "@isg/api-client";
import { photoRequired, type ReportTypeValue } from "@isg/api-client/report";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";

import type { Choice } from "@/components/choice-field";
import { useUser } from "@/features/auth/auth-provider";
import { tr } from "@/messages/tr";

import { useMedia } from "./media/use-media";
import { usePlace } from "./place/use-place";
import { useLabel } from "./qr/use-label";
import { discardQueued, queueReport, sendQueued } from "./queue/queue";
import { refusalMessage, reportBody } from "./submit";

export const STEPS = ["what", "where", "details"] as const;

const CATALOG = { query: { staleTime: 10 * 60_000 } };

/**
 * Everything the three steps fill in, which step is open, and sending it all. With
 * `startScanning` the form opens on the QR camera, for "QR ile bildir".
 */
export function useReportForm(startScanning = false, labelCode?: string) {
  const queryClient = useQueryClient();
  const userId = useUser()?.id;
  const sitesQuery = useListCatalogSites(CATALOG);
  const areasQuery = useListCatalogAreas(CATALOG);
  const sites = sitesQuery.data?.data ?? [];
  const media = useMedia();
  const place = usePlace(sites);

  // One key for the life of the form: however often it is sent, it stays one report.
  const [key] = useState(randomUUID);
  const [step, setStep] = useState(0);
  const [type, setType] = useState<ReportTypeValue>();
  const [note, setNote] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Choice>();
  const [equipment, setEquipment] = useState<Choice>();
  const label = useLabel(
    { onPlace: place.pinAt, onEquipment: setEquipment },
    startScanning,
    labelCode,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ reportNo?: string }>();

  const { pin } = place;
  const last = step === STEPS.length - 1;
  const complete = [
    type !== undefined && (!photoRequired(type) || media.items.some((m) => m.kind === "PHOTO")),
    pin !== null && !place.locating,
    description.trim().length > 0 && !media.busy,
  ];

  async function submit() {
    if (!type || !pin || !userId) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const report = reportBody({
        type,
        pin,
        note,
        description,
        categoryId: category?.id,
        equipmentId: equipment?.id,
        locationId: label.label?.locationId || undefined,
      });
      await queueReport({ key, userId, report, media: media.items });
      const outcome = await sendQueued(key, userId);
      if (outcome.status === "failed") {
        // Still on the form: the user fixes it instead of keeping a refused copy in the queue.
        await discardQueued(key);
        setError(refusalMessage(outcome.code));
        return;
      }
      if (outcome.status === "sent") {
        void queryClient.invalidateQueries({ queryKey: getListMyReportsQueryKey() });
        void queryClient.invalidateQueries({ queryKey: getSearchReportsQueryKey() });
        setDone({ reportNo: outcome.report.reportNo ?? "" });
      } else {
        setDone({});
      }
    } catch {
      setError(tr.errors.generic);
    } finally {
      setSubmitting(false);
    }
  }

  return {
    step,
    last,
    canGoOn: complete[step] && !submitting,
    next: () => (last ? void submit() : setStep(step + 1)),
    back: () => {
      setError(null);
      setStep(step - 1);
    },
    submitting,
    /** Files are still on their way while the last step is open. */
    uploading: last && media.busy,
    error,
    /** Set once the report is saved; without a number while it waits on the phone. */
    done,
    /** Something would be lost by leaving. */
    dirty: type !== undefined || media.items.length > 0 || label.label !== undefined,
    what: { type, onType: setType, media },
    where: { sites, areas: areasQuery.data?.data ?? [], place, note, onNote: setNote },
    sitesQuery,
    label,
    details: {
      description,
      onDescription: setDescription,
      category,
      onCategory: setCategory,
      equipment,
      onEquipment: setEquipment,
    },
  };
}
