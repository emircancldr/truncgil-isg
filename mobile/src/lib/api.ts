import { configureApiClient } from "@isg/api-client";

import { createTokenManager } from "@/features/auth/token-manager";
import { secureVault } from "@/features/auth/token-vault";
import { createRefresh, createTransport } from "@/features/auth/transport";

/** Set in .env.local or the build profile (eas.json); Expo writes it into the bundle. */
export const origin = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8080").replace(
  /\/+$/,
  "",
);
const baseUrl = `${origin}/api/v1`;

export const tokens = createTokenManager({ vault: secureVault, refresh: createRefresh(baseUrl) });

configureApiClient({ baseUrl, transport: createTransport(tokens) });
