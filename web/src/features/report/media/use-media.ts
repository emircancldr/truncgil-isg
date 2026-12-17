"use client";

import type { RequestUploadPurpose } from "@isg/api-client";
import { checkAddition, kindOf, type MediaKind, type MediaProblem } from "@isg/api-client/report";
import { useCallback, useEffect, useRef, useState } from "react";

import { uploadMedia } from "../upload";
import { preparePhoto, videoDuration } from "./process";

export type MediaStatus = "processing" | "waiting" | "uploading" | "uploaded" | "failed";

export type MediaItem = {
  localId: string;
  kind: MediaKind;
  mimeType: string;
  blob: Blob;
  previewUrl: string;
  status: MediaStatus;
  /** 0–1 while uploading. */
  progress: number;
  attachmentId?: string;
};

export type MediaError = MediaProblem | "DECODE" | "UPLOAD";

/**
 * The photos and video of the report being written. Each file is checked against the API's
 * limits, photos are turned into JPEGs of at most 2048 px, and files upload as soon as they are
 * ready while online; offline they wait and the queue uploads them later. With purpose EVIDENCE
 * they are the "after" photos of a repair.
 */
export function useMedia(purpose: RequestUploadPurpose = "REPORT") {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [error, setError] = useState<MediaError | null>(null);
  const itemsRef = useRef<MediaItem[]>([]);
  const uploads = useRef(new Map<string, AbortController>());

  // The ref is the single source of truth, changed synchronously; state only mirrors it for
  // rendering. Mixing functional state updates with the ref let a stale list win.
  const commit = useCallback((change: (items: MediaItem[]) => MediaItem[]) => {
    itemsRef.current = change(itemsRef.current);
    setItems(itemsRef.current);
  }, []);

  const update = useCallback(
    (localId: string, patch: Partial<MediaItem>) =>
      commit((current) => current.map((m) => (m.localId === localId ? { ...m, ...patch } : m))),
    [commit],
  );

  const startUpload = useCallback(
    (item: MediaItem) => {
      if (!navigator.onLine) {
        update(item.localId, { status: "waiting" });
        return;
      }
      const controller = new AbortController();
      uploads.current.set(item.localId, controller);
      update(item.localId, { status: "uploading", progress: 0 });
      uploadMedia(
        item.blob,
        item.mimeType,
        (progress) => update(item.localId, { progress }),
        controller.signal,
        purpose,
      )
        .then((attachmentId) =>
          update(item.localId, { status: "uploaded", attachmentId, progress: 1 }),
        )
        .catch((e: unknown) => {
          if (controller.signal.aborted) {
            return;
          }
          // Without a connection the file simply waits for the queue; anything else is shown.
          const offline = !navigator.onLine || e instanceof TypeError;
          update(item.localId, { status: offline ? "waiting" : "failed" });
          if (!offline) {
            setError("UPLOAD");
          }
        })
        .finally(() => uploads.current.delete(item.localId));
    },
    [update, purpose],
  );

  const add = useCallback(
    async (files: FileList | File[]) => {
      setError(null);
      for (const file of Array.from(files)) {
        const kind = kindOf(file.type);
        const seconds = kind === "VIDEO" ? await videoDuration(file) : undefined;
        const problem = checkAddition(itemsRef.current, file, seconds);
        if (problem || !kind) {
          setError(problem ?? "UNSUPPORTED");
          continue;
        }
        const localId = crypto.randomUUID();
        const placeholder: MediaItem = {
          localId,
          kind,
          mimeType: kind === "PHOTO" ? "image/jpeg" : file.type,
          blob: file,
          previewUrl: kind === "VIDEO" ? URL.createObjectURL(file) : "",
          status: "processing",
          progress: 0,
        };
        commit((current) => [...current, placeholder]);
        let ready = placeholder;
        if (kind === "PHOTO") {
          try {
            const blob = await preparePhoto(file);
            ready = { ...placeholder, blob, previewUrl: URL.createObjectURL(blob) };
            update(localId, { blob, previewUrl: ready.previewUrl });
          } catch {
            commit((current) => current.filter((m) => m.localId !== localId));
            setError("DECODE");
            continue;
          }
        }
        startUpload(ready);
      }
    },
    [commit, startUpload, update],
  );

  const remove = useCallback(
    (localId: string) => {
      uploads.current.get(localId)?.abort();
      const item = itemsRef.current.find((m) => m.localId === localId);
      if (item?.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
      commit((current) => current.filter((m) => m.localId !== localId));
    },
    [commit],
  );

  const retry = useCallback(
    (localId: string) => {
      const item = itemsRef.current.find((m) => m.localId === localId);
      if (item) {
        setError(null);
        startUpload(item);
      }
    },
    [startUpload],
  );

  // Files left waiting while offline start uploading when the connection returns.
  useEffect(() => {
    const onOnline = () =>
      itemsRef.current.filter((m) => m.status === "waiting").forEach(startUpload);
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [startUpload]);

  useEffect(() => {
    const active = uploads.current;
    return () => {
      active.forEach((c) => c.abort());
      itemsRef.current.forEach((m) => m.previewUrl && URL.revokeObjectURL(m.previewUrl));
    };
  }, []);

  const busy = items.some((m) => m.status === "processing" || m.status === "uploading");
  return { items, error, add, remove, retry, busy };
}
