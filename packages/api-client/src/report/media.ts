/** Same limits as the API (media module, MediaRules): checked here so people learn early. */
export const MAX_PHOTOS = 5;
export const MAX_VIDEOS = 1;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 30;
/** Photos are shrunk on the device to this many pixels on the longer side. */
export const MAX_PHOTO_EDGE = 2048;

export type MediaKind = "PHOTO" | "VIDEO";

const TYPES: Record<string, MediaKind> = {
  "image/jpeg": "PHOTO",
  "image/png": "PHOTO",
  "image/heic": "PHOTO",
  "image/heif": "PHOTO",
  "image/webp": "PHOTO",
  "video/mp4": "VIDEO",
  "video/quicktime": "VIDEO",
};

export function kindOf(mimeType: string): MediaKind | undefined {
  return TYPES[mimeType.toLowerCase()];
}

export type MediaProblem =
  | "UNSUPPORTED"
  | "TOO_MANY_PHOTOS"
  | "TOO_MANY_VIDEOS"
  | "VIDEO_TOO_BIG"
  | "VIDEO_TOO_LONG";

/**
 * Whether one more file fits next to the ones already chosen. Photos are converted to JPEG and
 * shrunk before upload, so only their count is checked here.
 */
export function checkAddition(
  existing: readonly { kind: MediaKind }[],
  file: { type: string; size: number },
  videoSeconds?: number,
): MediaProblem | null {
  const kind = kindOf(file.type);
  if (!kind) {
    return "UNSUPPORTED";
  }
  const count = existing.filter((m) => m.kind === kind).length;
  if (kind === "PHOTO") {
    return count >= MAX_PHOTOS ? "TOO_MANY_PHOTOS" : null;
  }
  if (count >= MAX_VIDEOS) {
    return "TOO_MANY_VIDEOS";
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return "VIDEO_TOO_BIG";
  }
  if (videoSeconds !== undefined && videoSeconds > MAX_VIDEO_SECONDS + 0.5) {
    return "VIDEO_TOO_LONG";
  }
  return null;
}

/** Width and height that fit inside a square of `edge` pixels, keeping the aspect ratio. */
export function fitWithin(
  width: number,
  height: number,
  edge = MAX_PHOTO_EDGE,
) {
  const scale = Math.min(1, edge / Math.max(width, height));
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}
