import { parseQrCode } from "@isg/api-client/report";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Linking, Modal, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Glass } from "@/components/glass/glass";
import { IconButton } from "@/components/icon-button";
import { tr } from "@/messages/tr";
import { radius, SchemeProvider, spacing } from "@/theme/theme";

type Props = { visible: boolean; onCode: (code: string) => void; onClose: () => void };

const FRAME = 240;

/**
 * Reads a location or equipment label with the back camera. Only codes of this system count:
 * other QR codes are named as foreign and the camera keeps looking.
 */
export function QrScanner({ visible, onCode, onClose }: Props) {
  const t = tr.report.qr;
  const [permission, requestPermission] = useCameraPermissions();
  const [foreign, setForeign] = useState(false);
  const done = useRef(false);

  function scanned(text: string) {
    const code = parseQrCode(text);
    if (!code) {
      setForeign(true);
      return;
    }
    if (!done.current) {
      done.current = true;
      onCode(code);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onShow={() => {
        done.current = false;
        setForeign(false);
      }}
      onRequestClose={onClose}
    >
      {/* Dark whatever the system's theme: the glass stands on the camera image. */}
      <SchemeProvider value="dark">
        <View style={styles.dark}>
          {permission?.granted ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={({ data }) => scanned(data)}
            />
          ) : null}
          <SafeAreaView style={styles.overlay}>
            <View style={styles.top}>
              <Glass style={styles.titleBox}>
                <AppText variant="heading">{t.title}</AppText>
              </Glass>
              <IconButton icon="close" label={t.close} onPress={onClose} />
            </View>
            <View style={styles.middle}>
              {permission?.granted ? (
                <View accessible accessibilityLabel={t.hint} style={styles.frame} />
              ) : permission ? (
                <Glass style={styles.box}>
                  <AppText>{permission.canAskAgain ? t.needed : t.denied}</AppText>
                  <Button
                    label={permission.canAskAgain ? t.allow : tr.report.media.openSettings}
                    onPress={() =>
                      permission.canAskAgain
                        ? void requestPermission()
                        : void Linking.openSettings()
                    }
                  />
                </Glass>
              ) : null}
            </View>
            {permission?.granted ? (
              <Glass style={styles.box}>
                <AppText accessibilityLiveRegion="polite" style={styles.centred}>
                  {foreign ? t.unknown : t.hint}
                </AppText>
              </Glass>
            ) : null}
          </SafeAreaView>
        </View>
      </SchemeProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dark: { flex: 1, backgroundColor: "#000" },
  overlay: { flex: 1, padding: spacing.xl, gap: spacing.xl },
  middle: { flex: 1, alignItems: "center", justifyContent: "center" },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  titleBox: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  frame: {
    width: FRAME,
    height: FRAME,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderColor: "#ffffff",
  },
  box: { alignSelf: "stretch", padding: spacing.lg, gap: spacing.md, borderRadius: radius.lg },
  centred: { textAlign: "center" },
});
