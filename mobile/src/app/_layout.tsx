import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";

import { AuthProvider, useAuth } from "@/features/auth/auth-provider";
import { areaOf, canReport, stageOf } from "@/features/auth/stage";
import { UnreachableScreen } from "@/features/auth/unreachable-screen";
import { usePushOpen } from "@/features/push/use-push-open";
import { usePushRegistration } from "@/features/push/use-push-registration";
import { useQueueSync } from "@/features/report/queue/use-queue-sync";
import { createQueryClient, refetchOnReturn } from "@/lib/query-client";
import { useColors } from "@/theme/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  useEffect(refetchOnReturn, []);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="auto" />
        <RootNavigator />
      </AuthProvider>
    </QueryClientProvider>
  );
}

/** Opens only the screens of the user's current step; the router moves on when the step changes. */
function RootNavigator() {
  const { state } = useAuth();
  const colors = useColors();
  const loading = state.status === "loading";
  const user = state.status === "signedIn" ? state.user : null;
  // Waiting reports are sent only for a person who is past sign-in and may report.
  useQueueSync(
    user && stageOf(user) === "ready" && areaOf(user) !== null && canReport(user)
      ? user.id
      : undefined,
  );
  const pushArea = user && stageOf(user) === "ready" ? areaOf(user) : null;
  usePushRegistration(pushArea ? user?.id : undefined);
  usePushOpen(pushArea);

  useEffect(() => {
    if (!loading) {
      void SplashScreen.hideAsync();
    }
  }, [loading]);

  if (loading) {
    return null;
  }
  if (state.status === "unreachable") {
    return <UnreachableScreen />;
  }
  const stage = state.status === "signedIn" ? stageOf(state.user) : "login";
  const area = state.status === "signedIn" && stage === "ready" ? areaOf(state.user) : null;
  const reporter = state.status === "signedIn" && area !== null && canReport(state.user);
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={area === "employee"}>
        <Stack.Screen name="(employee)" />
      </Stack.Protected>
      <Stack.Protected guard={area === "unit"}>
        <Stack.Screen name="(unit)" />
      </Stack.Protected>
      <Stack.Protected guard={area === "isg"}>
        <Stack.Screen name="(isg)" />
      </Stack.Protected>
      <Stack.Protected guard={reporter}>
        {/* No swipe back: it would throw the form away without asking. */}
        <Stack.Screen
          name="yeni-bildirim"
          options={{ animation: "slide_from_bottom", gestureEnabled: false }}
        />
      </Stack.Protected>
      <Stack.Protected guard={area !== null}>
        <Stack.Screen name="bildirim/[id]" />
        <Stack.Screen name="hakkinda" />
      </Stack.Protected>
      <Stack.Protected guard={area === "unit"}>
        <Stack.Screen name="gorev/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={area === "isg"}>
        <Stack.Screen name="inceleme/[id]" />
        <Stack.Screen name="dogrulama/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={stage === "login"}>
        <Stack.Screen name="(auth)/giris" />
      </Stack.Protected>
      <Stack.Protected guard={stage === "kvkk"}>
        <Stack.Screen name="(auth)/kvkk" />
      </Stack.Protected>
      <Stack.Protected guard={stage === "password" || stage === "ready"}>
        <Stack.Screen name="(auth)/sifre-degistir" />
      </Stack.Protected>
    </Stack>
  );
}
