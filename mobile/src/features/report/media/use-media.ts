import type { RequestUploadPurpose } from "@isg/api-client";
import { checkAddition, kindOf, type MediaKind, type MediaProblem } from "@isg/api-client/report";
import { randomUUID } from "expo-crypto";
import { useCallback, useEffect, useRef, useState } from "react";

import { uploadMedia } from "../upload";
import {
  CameraDeniedError,
  pendingMedia,
  pickMedia,
  type MediaSource,
  type PickedFile,
} from "./pick";
import { preparePhoto } from "./process";

export type MediaStatus = "processing" | "uploading" | "uploaded" | "failed";

export type MediaItem = {
  localId: string;
  kind: MediaKind;
  mimeType: string;
  uri: string;
  status: MediaStatus;
  /** 0–1 while uploading. */
  progress: number;
  attachmentId?: string;
};

export type MediaError =
  MediaProblem | "PHOTOS_ONLY" | "DECODE" | "UPLOAD" | "CAMERA_DENIED" | "CAMERA_FAILED";

type Options = {
  /** EVIDENCE for the photos a technician takes after a repair. */
  purpose?: RequestUploadPurpose;
  photosOnly?: boolean;
};

/**
 * The photos and video of a report, or the photos of a repair. Each file is checked against the
 * API's limits, photos become JPEGs of at most 2048 px, and files upload as soon as they are
 * ready, so little is left to wait for when the form is sent.
 */
export function useMedia({ purpose = "REPORT", photosOnly = false }: Options = {}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [error, setError] = useState<MediaError | null>(null);
  const itemsRef = useRef<MediaItem[]>([]);
  const uploads = useRef(new Map<string, AbortController>());

  // The ref is the single source of truth, changed synchronously; state only mirrors it for
  // rendering, so uploads that finish together never overwrite each other.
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
    async ({ localId, uri, mimeType }: MediaItem): Promise<string | undefined> => {
      const controller = new AbortController();
      uploads.current.set(localId, controller);
      update(localId, { status: "uploading", progress: 0 });
      try {
        const attachmentId = await uploadMedia(uri, mimeType, {
          purpose,
          onProgress: (progress) => update(localId, { progress }),
          signal: controller.signal,
        });
        update(localId, { status: "uploaded", attachmentId, progress: 1 });
        return attachmentId;
      } catch {
        if (!controller.signal.aborted) {
          update(localId, { status: "failed" });
          setError("UPLOAD");
        }
        return undefined;
      } finally {
        uploads.current.delete(localId);
      }
    },
    [purpose, update],
  );

  const addFiles = useCallback(
    async (files: PickedFile[]) => {
      for (const file of files) {
        const kind = kindOf(file.mimeType);
        const problem = checkAddition(
          itemsRef.current,
          { type: file.mimeType, size: file.size },
          file.seconds,
        );
        if (problem || !kind) {
          setError(problem ?? "UNSUPPORTED");
          continue;
        }
        if (photosOnly && kind !== "PHOTO") {
          setError("PHOTOS_ONLY");
          continue;
        }
        const photo = kind === "PHOTO";
        const item: MediaItem = {
          localId: randomUUID(),
          kind,
          mimeType: photo ? "image/jpeg" : file.mimeType,
          uri: file.uri,
          status: "processing",
          progress: 0,
        };
        commit((current) => [...current, item]);
        if (photo) {
          try {
            item.uri = await preparePhoto(file);
          } catch {
            commit((current) => current.filter((m) => m.localId !== item.localId));
            setError("DECODE");
            continue;
          }
          // Removed while it was being prepared.
          if (!itemsRef.current.some((m) => m.localId === item.localId)) {
            continue;
          }
          update(item.localId, { uri: item.uri });
        }
        void startUpload(item);
      }
    },
    [commit, photosOnly, startUpload, update],
  );

  const add = useCallback(
    async (source: MediaSource) => {
      setError(null);
      try {
        await addFiles(await pickMedia(source, photosOnly));
      } catch (e) {
        setError(e instanceof CameraDeniedError ? "CAMERA_DENIED" : "CAMERA_FAILED");
      }
    },
    [addFiles, photosOnly],
  );

  const remove = useCallback(
    (localId: string) => {
      uploads.current.get(localId)?.abort();
      commit((current) => current.filter((m) => m.localId !== localId));
    },
    [commit],
  );

  const retry = useCallback(
    (localId: string) => {
      const item = itemsRef.current.find((m) => m.localId === localId);
      if (item) {
        setError(null);
        void startUpload(item);
      }
    },
    [startUpload],
  );

  /**
   * The attachment ids for the report, after uploading what has not arrived yet, or every file
   * once more when `again` is set. Undefined when a file still cannot be uploaded.
   */
  const finish = useCallback(
    async (again = false): Promise<string[] | undefined> => {
      setError(null);
      const ids = await Promise.all(
        itemsRef.current.map((m) => (!again && m.attachmentId ? m.attachmentId : startUpload(m))),
      );
      return ids.every((id) => id !== undefined) ? ids : undefined;
    },
    [startUpload],
  );

  // Only the report form picks up a photo Android kept, so it never lands in a repair by mistake.
  useEffect(() => {
    if (purpose === "REPORT") {
      void pendingMedia().then(addFiles, () => undefined);
    }
  }, [addFiles, purpose]);

  useEffect(() => {
    const active = uploads.current;
    return () => active.forEach((controller) => controller.abort());
  }, []);

  const busy = items.some((m) => m.status === "processing" || m.status === "uploading");
  return { items, error, add, remove, retry, finish, busy };
}
