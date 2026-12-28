import { Ionicons } from "@expo/vector-icons";
import type { CatalogArea, CatalogSite } from "@isg/api-client";
import { areaAt, LOOSE_FIX_METERS } from "@isg/api-client/report";
import { useEffect } from "react";
import { Platform, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { FormAlert } from "@/components/form-alert";
import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";
import { tr } from "@/messages/tr";
import { spacing, useColors } from "@/theme/theme";

import type { Place } from "../place/use-place";
import { LocationMap } from "./location-map";

type Props = {
  sites: readonly CatalogSite[];
  /** Drawn buildings and zones: the one under the pin is named below the map. */
  areas: readonly CatalogArea[];
  place: Place;
  note: string;
  onNote: (note: string) => void;
};

/** Second step: where it was seen, on the map of the site. */
export function StepWhere({ sites, areas, place, note, onNote }: Props) {
  const colors = useColors();
  const t = tr.report.where;
  const { pin, accuracy, start } = place;
  const area = pin ? areaAt(pin, areas) : undefined;
  const loose = accuracy !== undefined && accuracy > LOOSE_FIX_METERS;

  useEffect(() => start(), [start]);

  return (
    <View style={styles.step}>
      <LocationMap
        sites={sites}
        areas={areas}
        pin={pin}
        onMove={place.move}
        overview={place.outside || place.gpsProblem !== null}
        locating={place.locating}
        onLocate={() => void place.locate()}
      />
      {place.refused ? <FormAlert message={t.refused} /> : null}
      {place.outside ? <Notice message={t.outside} /> : null}
      {place.gpsProblem ? (
        <Notice message={place.gpsProblem === "denied" ? t.gpsDenied : t.gpsFailed} />
      ) : null}
      {loose ? <Notice message={t.looseFix(Math.round(accuracy))} /> : null}
      <View style={styles.texts}>
        {pin && areas.length > 0 ? (
          <View style={styles.area}>
            <Ionicons
              name={area ? "business" : "location-outline"}
              size={18}
              color={colors.primaryText}
            />
            <AppText
              variant={area ? "label" : "caption"}
              accessibilityLiveRegion="polite"
              style={styles.areaName}
            >
              {area?.name ?? t.noArea}
            </AppText>
          </View>
        ) : null}
        <AppText variant="caption" color="textMuted">
          {place.locating ? t.locating : Platform.OS === "android" ? t.hintTap : t.hint}
          {accuracy !== undefined && !loose ? ` ${t.accuracy(Math.round(accuracy))}` : ""}
        </AppText>
      </View>
      <TextField
        label={t.note}
        placeholder={t.notePlaceholder}
        value={note}
        onChangeText={onNote}
        maxLength={200}
        autoCapitalize="sentences"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  area: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  areaName: { flex: 1 },
});
