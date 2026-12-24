import { registerDevice, removeDevice } from "@isg/api-client";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { tr } from "@/messages/tr";

/** The server's id of this phone's registration, needed to remove it at sign-out. */
const DEVICE_ID = "isg.pushDeviceId";

async function allowed(): Promise<boolean> {
  // Android 13 shows the permission question only after a channel exists.
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: tr.notifications.title,
      importance: AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) {
    return current.granted;
  }
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Gives a token of APNs (iOS) or FCM (Android) to the API. */
export async function saveToken(pushToken: string): Promise<void> {
  const { data } = await registerDevice({
    platform: Platform.OS === "ios" ? "IOS" : "ANDROID",
    pushToken,
    appVersion: Constants.expoConfig?.version,
  });
  if ("id" in data && data.id) {
    await SecureStore.setItemAsync(DEVICE_ID, data.id);
  }
}

/** Asks for permission if it was never answered, then registers this phone. */
export async function registerPush(): Promise<void> {
  if (await allowed()) {
    const { data } = await Notifications.getDevicePushTokenAsync();
    await saveToken(String(data));
  }
}

/** Stops pushes to this phone. Signing out must not wait long for a server that is away. */
export async function unregisterPush(timeoutMs = 3000): Promise<void> {
  const id = await SecureStore.getItemAsync(DEVICE_ID);
  if (!id) {
    return;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    removeDevice(id).catch(() => undefined),
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, timeoutMs);
    }),
  ]);
  clearTimeout(timer);
  await SecureStore.deleteItemAsync(DEVICE_ID);
}
