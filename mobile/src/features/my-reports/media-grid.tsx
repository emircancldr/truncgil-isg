import { Ionicons } from "@expo/vector-icons";
import type { AttachmentInfo } from "@isg/api-client";
import { Image, Linking, Pressable, StyleSheet, View } from "react-native";

import { tr } from "@/messages/tr";
import { radius, spacing, useColors } from "@/theme/theme";

/** Photos and videos of a report; each opens full size in the browser. */
export function MediaGrid({ items }: { items: AttachmentInfo[] }) {
  const colors = useColors();
  const t = tr.myReports.detail;
  let photos = 0;
  return (
    <View style={styles.grid}>
      {items.map((item) => {
        const video = item.kind === "VIDEO";
        const name = video ? t.video : t.photo(++photos);
        return (
          <Pressable
            key={item.id}
            accessibilityRole="imagebutton"
            accessibilityLabel={name}
            disabled={!item.url}
            onPress={() => item.url && void Linking.openURL(item.url)}
            style={[styles.tile, { backgroundColor: colors.secondary }]}
          >
            {item.thumbnailUrl ? (
              <Image source={{ uri: item.thumbnailUrl }} style={StyleSheet.absoluteFill} />
            ) : null}
            {video ? <Ionicons name="play-circle" size={36} color={colors.onPrimary} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tile: {
    width: 100,
    height: 100,
    borderRadius: radius.md,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
});
