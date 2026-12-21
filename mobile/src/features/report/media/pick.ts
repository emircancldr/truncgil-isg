import { MAX_PHOTOS, MAX_VIDEO_SECONDS } from "@isg/api-client/report";
import * as ImagePicker from "expo-image-picker";

export type MediaSource = "camera" | "video" | "gallery";

/** A file as the system camera or gallery hands it over. */
export type PickedFile = {
  uri: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
  /** Only for videos. */
  seconds?: number;
};

export class CameraDeniedError extends Error {}

/**
 * iPhones record HEVC, which many browsers cannot play on the web panel, and 4K would pass the
 * 50 MB limit; the system converts videos to 720p H.264 on the way out.
 */
const VIDEO: ImagePicker.ImagePickerOptions = {
  videoMaxDuration: MAX_VIDEO_SECONDS,
  videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
  videoQuality: ImagePicker.UIImagePickerControllerQualityType.IFrame1280x720,
};

/** Opens the system camera or gallery; returns no files when the user closes it. */
export async function pickMedia(source: MediaSource, photosOnly = false): Promise<PickedFile[]> {
  if (source === "gallery") {
    // The system gallery runs outside the app, so it needs no permission.
    return files(
      await ImagePicker.launchImageLibraryAsync({
        ...VIDEO,
        mediaTypes: photosOnly ? ["images"] : ["images", "videos"],
        allowsMultipleSelection: true,
        orderedSelection: true,
        selectionLimit: MAX_PHOTOS + 1,
      }),
    );
  }
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) {
    throw new CameraDeniedError();
  }
  return files(
    await ImagePicker.launchCameraAsync({
      ...VIDEO,
      mediaTypes: source === "video" ? ["videos"] : ["images"],
    }),
  );
}

/** Android may close the app while its camera is open; the photo then waits here. */
export async function pendingMedia(): Promise<PickedFile[]> {
  const result = await ImagePicker.getPendingResultAsync();
  return result && "assets" in result ? files(result) : [];
}

function files(result: ImagePicker.ImagePickerResult): PickedFile[] {
  return (result.assets ?? []).map((asset) => ({
    uri: asset.uri,
    mimeType: asset.mimeType ?? (asset.type === "video" ? "video/mp4" : "image/jpeg"),
    size: asset.fileSize ?? 0,
    width: asset.width,
    height: asset.height,
    seconds: asset.type === "video" && asset.duration ? asset.duration / 1000 : undefined,
  }));
}
