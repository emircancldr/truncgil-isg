import { completeUpload, requestUpload, type RequestUploadPurpose } from "@isg/api-client";
import { File, UploadType } from "expo-file-system";

export class UploadError extends Error {
  constructor(readonly status: number) {
    super(`Upload failed with status ${status}`);
    this.name = "UploadError";
  }
}

/** Set by the network layer itself; the signature already covers them. */
const OWN_HEADERS = ["host", "content-length"];

type Options = {
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
  purpose?: RequestUploadPurpose;
};

/**
 * Uploads one file the way the API wants it (implementation plan, section 9.5): a signed address
 * from the API, the bytes straight from disk to object storage, then "complete" so the API checks
 * the file. Returns the attachment id to put on the report.
 */
export async function uploadMedia(
  uri: string,
  contentType: string,
  { onProgress, signal, purpose = "REPORT" }: Options = {},
): Promise<string> {
  const file = new File(uri);
  const request = { purpose, contentType, sizeBytes: file.size };
  const { data: ticket } = await requestUpload(request, { signal });
  if (!ticket.uploadUrl || !ticket.attachmentId) {
    throw new Error("Upload ticket is incomplete");
  }
  // One spelling only: a header sent twice would join its values and break the signature.
  const signed = Object.entries(ticket.headers ?? {}).filter(
    ([name]) => !["content-type", ...OWN_HEADERS].includes(name.toLowerCase()),
  );
  const { status } = await file.upload(ticket.uploadUrl, {
    httpMethod: "PUT",
    uploadType: UploadType.BINARY_CONTENT,
    headers: { ...Object.fromEntries(signed), "Content-Type": contentType },
    signal,
    onProgress: ({ bytesSent, totalBytes }) => {
      if (totalBytes > 0) {
        onProgress?.(Math.min(1, bytesSent / totalBytes));
      }
    },
  });
  if (status < 200 || status >= 300) {
    throw new UploadError(status);
  }
  await completeUpload(ticket.attachmentId, { signal });
  return ticket.attachmentId;
}
