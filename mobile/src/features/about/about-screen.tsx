import Constants from "expo-constants";
import { Image, StyleSheet, useColorScheme, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { IconButton } from "@/components/icon-button";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { origin } from "@/lib/api";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

import logo from "../../../assets/images/splash-icon.png";
import logoDark from "../../../assets/images/splash-icon-dark.png";
import { useServerVersion } from "./server-version";

/** The app's and the server's versions, for a tester to report, and the map credits. */
export function AboutScreen({ onBack }: { onBack: () => void }) {
  const t = tr.about;
  const dark = useColorScheme() === "dark";
  const app = Constants.expoConfig?.version;
  const server = useServerVersion();
  const facts = [
    [t.app, app ?? "–"],
    [t.server, server.data ?? (server.isPending ? "…" : t.serverUnknown)],
    [t.address, origin],
  ];
  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="chevron-back" label={t.back} onPress={onBack} />
        <AppText variant="title" style={styles.title}>
          {t.title}
        </AppText>
      </View>
      <View style={styles.brand}>
        <Image
          source={dark ? logoDark : logo}
          accessibilityLabel={tr.appName}
          style={styles.logo}
        />
        <AppText variant="heading">{tr.appName}</AppText>
        <AppText color="textMuted">{t.company}</AppText>
      </View>
      <Card>
        {facts.map(([label, value]) => (
          <View key={label} accessible accessibilityLabel={`${label}: ${value}`}>
            <AppText variant="caption" color="textMuted">
              {label}
            </AppText>
            <AppText selectable>{value}</AppText>
          </View>
        ))}
      </Card>
      {app && server.data && server.data !== app ? <Notice message={t.mismatch} /> : null}
      <AppText variant="caption" color="textMuted">
        {t.maps}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { flex: 1 },
  brand: { gap: spacing.xs },
  logo: { width: 72, height: 72, marginBottom: spacing.sm },
});
