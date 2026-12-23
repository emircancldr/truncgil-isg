import { Ionicons } from "@expo/vector-icons";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Glass } from "@/components/glass/glass";
import { tr } from "@/messages/tr";
import { radius, spacing, useColors } from "@/theme/theme";

import type { MediaSource } from "../media/pick";
import type { useMedia } from "../media/use-media";
import { MediaTile } from "./media-tile";

const SOURCES: { source: MediaSource; icon: keyof typeof Ionicons.glyphMap }[] = [
  { source: "camera", icon: "camera" },
  { source: "video", icon: "videocam" },
  { source: "gallery", icon: "images" },
];

type Props = {
  media: ReturnType<typeof useMedia>;
  photosOnly?: boolean;
  /** A file that did not upload now is uploaded when the form is sent, even much later. */
  sentLater?: boolean;
};

/** Buttons for the camera and gallery, and the files chosen so far. */
export function MediaPicker({ media, photosOnly = false, sentLater = false }: Props) {
  const colors = useColors();
  const t = tr.report.media;
  const photos = media.items.filter((m) => m.kind === "PHOTO");
  return (
    <View style={styles.column}>
      <View style={styles.sources}>
        {SOURCES.filter(({ source }) => !photosOnly || source !== "video").map(
          ({ source, icon }) => (
            <Pressable
              key={source}
              accessibilityRole="button"
              accessibilityLabel={t[source]}
              onPress={() => void media.add(source)}
              style={({ pressed }) => [styles.source, pressed ? styles.pressed : null]}
            >
              <Glass interactive style={styles.sourceGlass}>
                <Ionicons name={icon} size={26} color={colors.primaryText} />
                <AppText variant="caption" style={styles.sourceLabel}>
                  {t[source]}
                </AppText>
              </Glass>
            </Pressable>
          ),
        )}
      </View>
      {media.items.length > 0 ? (
        <View style={styles.tiles}>
          {media.items.map((item) => (
            <MediaTile
              key={item.localId}
              item={item}
              name={item.kind === "PHOTO" ? t.photo(photos.indexOf(item) + 1) : t.clip}
              onRemove={() => media.remove(item.localId)}
              onRetry={() => media.retry(item.localId)}
            />
          ))}
        </View>
      ) : null}
      {media.error ? (
        <FormAlert
          message={media.error === "UPLOAD" && sentLater ? t.uploadLater : t.errors[media.error]}
        />
      ) : null}
      {media.error === "CAMERA_DENIED" ? (
        <Button
          label={t.openSettings}
          variant="secondary"
          onPress={() => void Linking.openSettings()}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { gap: spacing.md },
  // Wraps into rows when large text needs the room.
  sources: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  source: { flexGrow: 1, flexBasis: 96 },
  pressed: { transform: [{ scale: 0.98 }] },
  sourceGlass: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
  },
  sourceLabel: { textAlign: "center", fontWeight: "600" },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
});
