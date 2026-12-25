import { useEffect } from "react";
import { AccessibilityInfo, Alert, BackHandler, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { IconButton } from "@/components/icon-button";
import { Screen } from "@/components/screen";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

import { LabelField } from "../qr/label-field";
import { QrScanner } from "../qr/qr-scanner";
import { STEPS, useReportForm } from "../use-report-form";
import { DoneScreen } from "./done-screen";
import { StepDetails } from "./step-details";
import { StepIndicator } from "./step-indicator";
import { StepWhat } from "./step-what";
import { StepWhere } from "./step-where";

type Props = {
  onClose: () => void;
  onAnother: () => void;
  /** Opens on the QR camera. */
  startScanning?: boolean;
  /** A label code to fill the place from, without the camera. */
  labelCode?: string;
};

/** The report form in three steps: what was seen, where, and the details. */
export function ReportWizard({ onClose, onAnother, startScanning, labelCode }: Props) {
  const form = useReportForm(startScanning, labelCode);
  const t = tr.report;
  const { step, sitesQuery, submitting } = form;
  const done = form.done !== undefined;
  const title = t.steps[STEPS[step]];

  function close() {
    if (submitting) {
      return;
    }
    if (done || !form.dirty) {
      onClose();
      return;
    }
    Alert.alert(t.leave.title, t.leave.body, [
      { text: t.leave.stay, style: "cancel" },
      { text: t.leave.confirm, style: "destructive", onPress: onClose },
    ]);
  }

  // Android's back button goes one step back, and leaves only from the first one.
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (step > 0 && !done && !submitting) {
        form.back();
      } else {
        close();
      }
      return true;
    });
    return () => subscription.remove();
  });

  useEffect(() => {
    if (step > 0) {
      AccessibilityInfo.announceForAccessibility(`${t.step(step + 1, STEPS.length)}, ${title}`);
    }
  }, [t, step, title]);

  if (form.done) {
    return <DoneScreen reportNo={form.done.reportNo} onAnother={onAnother} onClose={onClose} />;
  }

  const send = submitting ? t.submitting : form.uploading ? t.uploading : t.submit;
  return (
    <Screen
      page={STEPS[step]}
      footer={
        <>
          {step > 0 ? (
            <View style={styles.back}>
              <Button
                label={t.back}
                variant="secondary"
                disabled={submitting}
                onPress={form.back}
              />
            </View>
          ) : null}
          <View style={styles.next}>
            <Button
              label={form.last ? send : t.next}
              icon={form.last ? "send" : undefined}
              disabled={!form.canGoOn}
              busy={submitting}
              onPress={form.next}
            />
          </View>
        </>
      }
    >
      <View style={styles.header}>
        <AppText variant="title" style={styles.title}>
          {t.title}
        </AppText>
        <IconButton icon="close" label={t.close} onPress={close} />
      </View>
      <StepIndicator title={title} step={step} total={STEPS.length} />
      {step === 0 ? (
        <StepWhat {...form.what} />
      ) : step === 1 ? (
        <>
          <LabelField state={form.label} />
          {sitesQuery.error ? (
            <View style={styles.problem}>
              <FormAlert message={t.where.loadFailed} />
              <Button
                label={sitesQuery.isFetching ? tr.unreachable.retrying : tr.unreachable.retry}
                variant="secondary"
                busy={sitesQuery.isFetching}
                onPress={() => void sitesQuery.refetch()}
              />
            </View>
          ) : null}
          <StepWhere {...form.where} />
        </>
      ) : (
        <StepDetails {...form.details} />
      )}
      <FormAlert message={form.error} />
      <QrScanner
        visible={form.label.scanning}
        onCode={(code) => void form.label.apply(code)}
        onClose={form.label.cancel}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { flex: 1 },
  back: { flex: 1 },
  next: { flex: 2 },
  problem: { gap: spacing.md },
});
