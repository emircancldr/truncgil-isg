import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { tr } from "@/messages/tr";
import { radius, spacing, useColors } from "@/theme/theme";

import type { MediaItem } from "../media/use-media";

type Props = {
  item: MediaItem;
  /** How the file is called aloud, such as "2. fotoğraf". */
  name: string;
  onRemove: () => void;
  onRetry: () => void;
};

const t = tr.report.media;

/** A chosen photo or video with its upload state. */
export function MediaTile({ item, name, onRemove, onRetry }: Props) {
  const colors = useColors();
  const percent = Math.round(item.progress * 100);
  const state = {
    processing: t.processing,
    uploading: t.uploading(percent),
    uploaded: t.uploaded,
    failed: t.retry,
  }[item.status];
  return (
    <View style={[styles.tile, { backgroundColor: colors.secondary }]}>
      {item.kind === "PHOTO" ? (
        <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <Ionicons name="videocam" size={34} color={colors.textMuted} />
      )}
      <Pressable
        accessible
        accessibilityRole={item.status === "failed" ? "button" : undefined}
        accessibilityLabel={`${name}, ${state}`}
        disabled={item.status !== "failed"}
        onPress={onRetry}
        style={styles.state}
      >
        <View style={styles.strip}>
          {item.status === "uploaded" ? (
            <Ionicons name="checkmark-circle" size={16} color="#ffffff" />
          ) : item.status === "failed" ? (
            <Ionicons name="refresh" size={16} color="#ffffff" />
          ) : null}
          <AppText variant="caption" style={styles.stripText}>
            {state}
          </AppText>
        </View>
        {item.status === "uploading" ? (
          <View style={[styles.bar, { width: `${percent}%`, backgroundColor: colors.primary }]} />
        ) : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.remove(name)}
        onPress={onRemove}
        style={styles.remove}
      >
        <View style={styles.cross}>
          <Ionicons name="close" size={18} color="#ffffff" />
        </View>
      </Pressable>
    </View>
  );
}

// White on black at this strength stays readable over any photo.
const SHADE = "#000000a6";

const styles = StyleSheet.create({
  tile: {
    width: 116,
    height: 116,
    borderRadius: radius.lg,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  state: { ...StyleSheet.absoluteFill, justifyContent: "flex-end" },
  strip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    backgroundColor: SHADE,
  },
  stripText: { color: "#ffffff", flexShrink: 1, textAlign: "center" },
  bar: { height: 4 },
  // A 48-point target around a smaller cross.
  remove: { position: "absolute", top: 0, right: 0, width: 48, height: 48, padding: 6 },
  cross: {
    alignSelf: "flex-end",
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: SHADE,
  },
});
