import { Ionicons } from "@expo/vector-icons";
import type { AttachmentInfo } from "@isg/api-client";
import { Image, Linking, Pressable, StyleSheet, View } from "react-native";

import { tr } from "@/messages/tr";
import { radius, spacing, useColors } from "@/theme/theme";

/** `large` shows one to a row, for comparing the state before and after a repair. */
type Props = { items: AttachmentInfo[]; large?: boolean };

/** Photos and videos of a report; each opens full size in the browser. */
export function MediaGrid({ items, large = false }: Props) {
  const colors = useColors();
  const t = tr.myReports.detail;
  let photos = 0;
  return (
    <View style={[styles.grid, large && styles.column]}>
      {items.map((item) => {
        const video = item.kind === "VIDEO";
        const name = video ? t.video : t.photo(++photos);
        // A thumbnail would blur when stretched across the screen.
        const source = large && !video ? (item.url ?? item.thumbnailUrl) : item.thumbnailUrl;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="imagebutton"
            accessibilityLabel={name}
            disabled={!item.url}
            onPress={() => item.url && void Linking.openURL(item.url)}
            style={[styles.tile, large && styles.large, { backgroundColor: colors.secondary }]}
          >
            {source ? <Image source={{ uri: source }} style={StyleSheet.absoluteFill} /> : null}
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
  column: { flexDirection: "column", flexWrap: "nowrap" },
  large: { width: "100%", height: undefined, aspectRatio: 4 / 3 },
});
