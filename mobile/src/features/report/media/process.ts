import { MAX_PHOTO_BYTES, fitWithin } from "@isg/api-client/report";
import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import type { PickedFile } from "./pick";

/**
 * Writes a photo as a JPEG of at most 2048 pixels on its longer side. Drawing it again also drops
 * the EXIF block (GPS included); the API strips EXIF once more on its side.
 */
export async function preparePhoto(photo: Pick<PickedFile, "uri">): Promise<string> {
  // Measured after decoding: the picker may report the size before the photo is turned upright.
  const original = await ImageManipulator.manipulate(photo.uri).renderAsync();
  const { width, height } = fitWithin(original.width, original.height);
  const image =
    width === original.width && height === original.height
      ? original
      : await ImageManipulator.manipulate(original).resize({ width, height }).renderAsync();
  for (const compress of [0.85, 0.75, 0.6]) {
    const { uri } = await image.saveAsync({ format: SaveFormat.JPEG, compress });
    if (new File(uri).size <= MAX_PHOTO_BYTES) {
      return uri;
    }
  }
  throw new Error("Photo stays too large");
}
