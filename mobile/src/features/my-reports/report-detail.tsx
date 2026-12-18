import { Ionicons } from "@expo/vector-icons";
import { ApiError, useGetReport, type ReportDetail as Report } from "@isg/api-client";
import { ActivityIndicator, RefreshControl, StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { FormAlert } from "@/components/form-alert";
import { IconButton } from "@/components/icon-button";
import { Screen } from "@/components/screen";
import { ReportTimeline } from "@/features/activity/timeline";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";
import { radius, spacing, useColors } from "@/theme/theme";

import { MediaGrid } from "./media-grid";

type Props = { id: string; onBack: () => void };

/** One of the user's reports: what was sent, where, its history, and how it was resolved. */
export function ReportDetail({ id, onBack }: Props) {
  const colors = useColors();
  const t = tr.myReports.detail;
  const query = useGetReport(id);
  const report = query.data?.data;

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={query.isFetching && report !== undefined}
          onRefresh={() => void query.refetch()}
          tintColor={colors.primaryText}
        />
      }
    >
      <View style={styles.header}>
        <IconButton icon="chevron-back" label={t.back} onPress={onBack} />
        <AppText variant="title" style={styles.title}>
          {report?.reportNo ?? tr.tabs.myReports}
        </AppText>
      </View>
      {report ? (
        <Body report={report} />
      ) : query.error ? (
        <View style={styles.section}>
          <FormAlert
            message={
              query.error instanceof ApiError && query.error.status === 404
                ? t.notFound
                : t.loadError
            }
          />
          <Button
            label={query.isFetching ? tr.unreachable.retrying : tr.unreachable.retry}
            variant="secondary"
            busy={query.isFetching}
            onPress={() => void query.refetch()}
          />
        </View>
      ) : (
        <ActivityIndicator accessibilityLabel={tr.lists.loading} color={colors.primaryText} />
      )}
    </Screen>
  );
}

function Body({ report }: { report: Report }) {
  const colors = useColors();
  const t = tr.myReports.detail;
  const point = report.position?.coordinates;
  const status = tr.reportStatus[report.status ?? ""];
  const place = [report.context?.locationName, report.context?.equipmentName]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <View style={styles.section}>
        {status ? (
          <View style={[styles.badge, { backgroundColor: colors.accent }]}>
            <AppText variant="label" color="onAccent">
              {status}
            </AppText>
          </View>
        ) : null}
        <AppText color="textMuted">
          {[
            report.type ? tr.report.types[report.type].label : null,
            `${t.reported}: ${dateTime(report.createdAt)}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </AppText>
      </View>

      {report.closure ? (
        <Card>
          <View style={styles.row}>
            <Ionicons name="checkmark-circle" size={24} color="#059669" />
            <AppText variant="heading" style={styles.title}>
              {t.closure}
            </AppText>
          </View>
          <AppText variant="caption" color="textMuted">
            {`${t.workOrder} ${report.closure.woNo ?? ""} · ${t.closedAt}: ${dateTime(report.closure.closedAt)}`}
          </AppText>
          {report.closure.resolutionNote ? (
            <AppText>{report.closure.resolutionNote}</AppText>
          ) : null}
          {report.closure.photos?.length ? (
            <MediaGrid items={report.closure.photos} />
          ) : (
            <AppText variant="caption" color="textMuted">
              {t.noPhotos}
            </AppText>
          )}
        </Card>
      ) : null}

      {report.status === "REJECTED" && report.rejectionReason ? (
        <Card>
          <AppText variant="label" color="textMuted">
            {t.rejected}
          </AppText>
          <AppText>{report.rejectionReason}</AppText>
        </Card>
      ) : null}

      <Card>
        <AppText variant="heading">{t.description}</AppText>
        <AppText>{report.description}</AppText>
        {report.attachments?.length ? (
          <>
            <AppText variant="label">{t.media}</AppText>
            <MediaGrid items={report.attachments} />
          </>
        ) : null}
      </Card>

      {point ? (
        <Card>
          <AppText variant="heading">{t.location}</AppText>
          {place ? <AppText>{place}</AppText> : null}
          <View style={styles.map} accessibilityElementsHidden importantForAccessibility="no">
            <MapView
              style={StyleSheet.absoluteFill}
              initialRegion={{
                latitude: point[1],
                longitude: point[0],
                latitudeDelta: 0.004,
                longitudeDelta: 0.004,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              toolbarEnabled={false}
            >
              <Marker coordinate={{ latitude: point[1], longitude: point[0] }} />
            </MapView>
          </View>
          {report.locationNote ? (
            <AppText variant="caption" color="textMuted">
              {`${t.locationNote}: ${report.locationNote}`}
            </AppText>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <AppText variant="heading">{tr.activity.title}</AppText>
        <ReportTimeline id={report.id ?? ""} />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { flex: 1 },
  section: { gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  map: { height: 180, borderRadius: radius.md, overflow: "hidden" },
});
