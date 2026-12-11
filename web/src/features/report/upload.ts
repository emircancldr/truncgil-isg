import { completeUpload, requestUpload, type RequestUploadPurpose } from "@isg/api-client";

/**
 * Uploads one file the way the API wants it (implementation plan, section 9.5): a signed
 * address from the API, a PUT straight to object storage (XMLHttpRequest, for progress), then
 * "complete" so the API checks the file. Returns the attachment id to put on the report, or
 * with purpose EVIDENCE on the work order its assignee resolves.
 */
export async function uploadMedia(
  blob: Blob,
  contentType: string,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
  purpose: RequestUploadPurpose = "REPORT",
): Promise<string> {
  const ticket = (await requestUpload({ purpose, contentType, sizeBytes: blob.size }, { signal }))
    .data;
  if (!ticket.uploadUrl || !ticket.attachmentId) {
    throw new Error("Upload ticket is incomplete");
  }
  await put(
    ticket.uploadUrl,
    ticket.method ?? "PUT",
    ticket.headers ?? {},
    blob,
    contentType,
    onProgress,
    signal,
  );
  await completeUpload(ticket.attachmentId, { signal });
  return ticket.attachmentId;
}

export class UploadError extends Error {
  constructor(readonly status: number) {
    super(`Upload failed with status ${status}`);
    this.name = "UploadError";
  }
}

function put(
  url: string,
  method: string,
  headers: Record<string, string>,
  blob: Blob,
  contentType: string,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    // The signature covers these headers; setting one twice would join the values and break it.
    const names = Object.keys(headers).map((n) => n.toLowerCase());
    for (const [name, value] of Object.entries(headers)) {
      if (!["host", "content-length"].includes(name.toLowerCase())) {
        xhr.setRequestHeader(name, value);
      }
    }
    if (!names.includes("content-type")) {
      xhr.setRequestHeader("Content-Type", contentType);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(event.loaded / event.total);
      }
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new UploadError(xhr.status));
    xhr.onerror = () => reject(new TypeError("Network error during upload"));
    xhr.onabort = () => reject(new DOMException("Upload aborted", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(blob);
  });
}
