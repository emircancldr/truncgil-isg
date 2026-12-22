import { useGetWorkOrderMap, useListCatalogAreas, useListCatalogSites } from "@isg/api-client";
import { toPins } from "@isg/api-client/map";
import { sitesBounds } from "@isg/api-client/report";
import { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, useColorScheme, View } from "react-native";
import MapView from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Glass } from "@/components/glass/glass";
import { SiteShapes } from "@/components/site-shapes";
import { regionOf } from "@/features/report/place/region";
import { tr } from "@/messages/tr";
import { radius, spacing, useColors } from "@/theme/theme";

import { PinCard } from "./pin-card";
import { PinMarker } from "./pin-marker";

/** Turkey, when no site boundary is drawn. */
const FALLBACK = { latitude: 39, longitude: 35.2, latitudeDelta: 12, longitudeDelta: 12 };
const CATALOG = { query: { staleTime: 5 * 60_000 } };

/**
 * Open work orders on the plant map (FR-RPR-02), with a floating summary of the one tapped.
 * The list in the review tab is the way in for those who cannot use a map.
 */
export function WorkMap({ onOpen }: { onOpen: (id: string) => void }) {
  const t = tr.isg.map;
  const colors = useColors();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  // The bottom inset includes the tab bar, which floats over the map.
  const { top, bottom } = useSafeAreaInsets();
  const sites = useListCatalogSites(CATALOG);
  const areas = useListCatalogAreas(CATALOG);
  const result = useGetWorkOrderMap({}, { query: { refetchInterval: 60_000 } });
  const pins = useMemo(() => toPins(result.data?.data), [result.data]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = pins.find((pin) => pin.id === selectedId);

  // The first region is read once, so the map waits for the boundaries.
  if (sites.isPending) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator accessibilityLabel={t.loading} color={colors.primaryText} />
      </View>
    );
  }
  const bounds = sitesBounds(sites.data?.data ?? []);
  const summary = result.isError
    ? t.loadError
    : result.isPending
      ? t.loading
      : result.data.data.truncated
        ? t.truncated(pins.length)
        : t.count(pins.length);

  return (
    <View style={styles.fill}>
      <MapView
        style={StyleSheet.absoluteFill}
        accessibilityLabel={t.label}
        initialRegion={bounds ? regionOf(bounds) : FALLBACK}
        userInterfaceStyle={scheme}
        showsPointsOfInterests={false}
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        onPress={({ nativeEvent }) => {
          if (nativeEvent.action !== "marker-press") {
            setSelectedId(null);
          }
        }}
      >
        <SiteShapes sites={sites.data?.data ?? []} areas={areas.data?.data ?? []} />
        {pins.map((pin) => (
          <PinMarker
            key={`${pin.id}-${pin.status}-${pin.overdue}-${pin.id === selectedId}`}
            pin={pin}
            selected={pin.id === selectedId}
            onSelect={setSelectedId}
          />
        ))}
      </MapView>
      <View pointerEvents="box-none" style={[styles.top, { top: top + spacing.sm }]}>
        <Glass style={styles.summary}>
          <AppText variant="label" color={result.isError ? "danger" : "text"}>
            {summary}
          </AppText>
        </Glass>
        {result.isError ? (
          <Button
            label={result.isFetching ? tr.unreachable.retrying : tr.unreachable.retry}
            variant="secondary"
            busy={result.isFetching}
            onPress={() => void result.refetch()}
          />
        ) : null}
      </View>
      {selected ? (
        <View style={[styles.bottom, { bottom: bottom + spacing.md }]}>
          <PinCard pin={selected} onOpen={onOpen} onClose={() => setSelectedId(null)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  top: { position: "absolute", left: spacing.lg, alignItems: "flex-start", gap: spacing.sm },
  summary: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  bottom: { position: "absolute", left: spacing.md, right: spacing.md },
});
