import * as SecureStore from "expo-secure-store";

/**
 * Keeps the refresh token between launches in the Keychain (iOS) or encrypted with a Keystore key
 * (Android). Readable after the first unlock, so work in the background can use it, and never
 * copied to another device. The access token lives 15 minutes and stays in memory only.
 */
export type TokenVault = {
  read: () => Promise<string | null>;
  write: (refreshToken: string) => Promise<void>;
  clear: () => Promise<void>;
};

const KEY = "isg.refreshToken";
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export const secureVault: TokenVault = {
  read: () => SecureStore.getItemAsync(KEY, OPTIONS),
  write: (refreshToken) => SecureStore.setItemAsync(KEY, refreshToken, OPTIONS),
  clear: () => SecureStore.deleteItemAsync(KEY, OPTIONS),
};
