import { photoRequired, REPORT_TYPES, type ReportTypeValue } from "@isg/api-client/report";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

import type { useMedia } from "../media/use-media";
import { MediaPicker } from "./media-picker";
import { TypeCard } from "./type-card";

const ICONS = { triangle: "warning", user: "person", zap: "flash", wrench: "build" } as const;

type Props = {
  type?: ReportTypeValue;
  onType: (type: ReportTypeValue) => void;
  media: ReturnType<typeof useMedia>;
};

/** First step: what was seen, with photos or a video. */
export function StepWhat({ type, onType, media }: Props) {
  const t = tr.report;
  const missingPhoto = photoRequired(type) && !media.items.some((m) => m.kind === "PHOTO");
  return (
    <View style={styles.step}>
      <View accessibilityRole="radiogroup" accessibilityLabel={t.steps.what} style={styles.types}>
        {REPORT_TYPES.map(({ value, icon }) => (
          <TypeCard
            key={value}
            label={t.types[value].label}
            hint={t.types[value].hint}
            icon={ICONS[icon]}
            selected={type === value}
            onPress={() => onType(value)}
          />
        ))}
      </View>
      <View style={styles.media}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="heading">{t.media.title}</AppText>
          <AppText color={missingPhoto ? "primaryText" : "textMuted"}>
            {photoRequired(type) ? t.media.required : t.media.optional}
          </AppText>
        </View>
        <MediaPicker media={media} sentLater />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: spacing.xl },
  types: { gap: spacing.sm },
  media: { gap: spacing.md },
});
