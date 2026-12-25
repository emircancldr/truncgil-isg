import { ApiError, resolveQrCode } from "@isg/api-client";
import { parseQrCode, type LngLat } from "@isg/api-client/report";
import { useCallback, useEffect, useState } from "react";

import type { Choice } from "@/components/choice-field";
import { errorMessage } from "@/features/auth/error-message";
import { tr } from "@/messages/tr";

/** The place a scanned label stands for. */
export type Label = { code: string; locationId: string; equipmentId?: string; text: string };

type Callbacks = {
  /** The pin goes to the label's place. */
  onPlace: (point: LngLat) => void;
  /** An equipment label also fills in the equipment. */
  onEquipment: (choice: Choice) => void;
};

/**
 * Scanning a location or equipment label (UAT-09): the API tells what it stands for, and the
 * form takes its place, its equipment and the point to put the pin on.
 */
export function useLabel(
  { onPlace, onEquipment }: Callbacks,
  startScanning = false,
  /** A code that came with the link that opened the form. */
  linked?: string,
) {
  const [label, setLabel] = useState<Label>();
  const [scanning, setScanning] = useState(startScanning);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback(
    async (code: string) => {
      setScanning(false);
      setResolving(true);
      setError(null);
      try {
        const { location, equipment, center } = (await resolveQrCode(code)).data;
        const place = location?.breadcrumb?.join(" › ") || location?.name || code;
        setLabel({
          code,
          locationId: location?.id ?? "",
          equipmentId: equipment?.id,
          text: equipment?.name ? `${place} · ${equipment.name}` : place,
        });
        if (equipment?.id) {
          onEquipment({ id: equipment.id, title: equipment.name ?? "", subtitle: equipment.code });
        }
        const point = center?.coordinates;
        if (point) {
          onPlace([point[0], point[1]]);
        }
      } catch (e) {
        setError(
          e instanceof ApiError && e.status === 404 ? tr.report.qr.notFound : errorMessage(e),
        );
      } finally {
        setResolving(false);
      }
    },
    [onEquipment, onPlace],
  );

  useEffect(() => {
    const code = linked && parseQrCode(linked);
    if (!code) {
      return;
    }
    // After the first paint, so the form is there to show that the label is being read.
    const timer = setTimeout(() => void apply(code));
    return () => clearTimeout(timer);
  }, [linked, apply]);

  return {
    label,
    scanning,
    resolving,
    error,
    scan: () => setScanning(true),
    cancel: () => setScanning(false),
    apply,
    clear: () => setLabel(undefined),
  };
}

export type LabelState = ReturnType<typeof useLabel>;
