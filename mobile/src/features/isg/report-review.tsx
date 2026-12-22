import { ApiError, useGetReport, type ReportDetail } from "@isg/api-client";
import { ActivityIndicator, RefreshControl, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { FormAlert } from "@/components/form-alert";
import { IconButton } from "@/components/icon-button";
import { PointMap } from "@/components/point-map";
import { Screen } from "@/components/screen";
import { Timeline } from "@/features/activity/timeline";
import { MediaGrid } from "@/features/my-reports/media-grid";
import { tr } from "@/messages/tr";
import { spacing, useColors } from "@/theme/theme";

import { ReportFacts } from "./report-facts";
import { ReviewPanel } from "./review-panel";

type Props = { id: string; onBack: () => void };

/** One report as the OHS specialist reviews it: decision, evidence, place and history. */
export function ReportReview({ id, onBack }: Props) {
  const colors = useColors();
  const t = tr.isg.review;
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
        <IconButton icon="chevron-back" label={tr.tasks.task.back} onPress={onBack} />
        <AppText variant="title" style={styles.title}>
          {report?.reportNo ?? tr.tabs.review}
        </AppText>
      </View>
      {report?.id ? (
        <Body report={{ ...report, id: report.id }} />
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

function Body({ report }: { report: ReportDetail & { id: string } }) {
  const t = tr.myReports.detail;
  const point = report.position?.coordinates;
  const status = tr.reportStatus[report.status ?? ""];
  return (
    <>
      {status ? (
        <View style={styles.section}>
          <Badge label={status} />
        </View>
      ) : null}

      <ReviewPanel report={report} />

      <Card>
        <AppText variant="heading">{t.description}</AppText>
        <AppText>{report.description}</AppText>
        <ReportFacts report={report} />
      </Card>

      {report.attachments?.length ? (
        <Card>
          <AppText variant="heading">{t.media}</AppText>
          <MediaGrid items={report.attachments} />
        </Card>
      ) : null}

      {point ? (
        <Card>
          <AppText variant="heading">{t.location}</AppText>
          <PointMap point={point} />
          {report.locationNote ? (
            <AppText variant="caption" color="textMuted">
              {`${t.locationNote}: ${report.locationNote}`}
            </AppText>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <AppText variant="heading">{tr.activity.title}</AppText>
        <Timeline subject="report" id={report.id} />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { flex: 1 },
  section: { gap: spacing.md },
});
