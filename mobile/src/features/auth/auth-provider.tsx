import {
  ApiError,
  changePassword,
  getMe,
  giveKvkkConsent,
  login,
  logout,
  type UserProfile,
} from "@isg/api-client";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { unregisterPush } from "@/features/push/device";
import { tokens } from "@/lib/api";

import { SessionEndedError } from "./token-manager";

type AuthState =
  | { status: "loading" }
  | { status: "signedOut" }
  /** There is a session, but the API did not answer; it may come back. */
  | { status: "unreachable" }
  | { status: "signedIn"; user: UserProfile };

type Auth = {
  state: AuthState;
  signIn: (login: string, password: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  acceptKvkk: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Reads the profile again after "unreachable". */
  retry: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

async function loadState(): Promise<AuthState> {
  if (!(await tokens.hasSession())) {
    return { status: "signedOut" };
  }
  try {
    return { status: "signedIn", user: (await getMe()).data };
  } catch (error) {
    if (error instanceof SessionEndedError) {
      return { status: "signedOut" };
    }
    if (error instanceof ApiError && error.status === 401) {
      await tokens.clear();
      return { status: "signedOut" };
    }
    return { status: "unreachable" };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: "loading" });

  const reload = useCallback(async () => setState(await loadState()), []);

  // One person's lists must not be shown to the next one on a shared phone.
  const leave = useCallback(() => {
    queryClient.clear();
    setState({ status: "signedOut" });
  }, [queryClient]);

  useEffect(() => {
    // An unreadable store (a restored backup, for example) means signing in again.
    loadState().then(setState, () => setState({ status: "signedOut" }));
    return tokens.onEnded(leave);
  }, [leave]);

  const auth = useMemo<Auth>(
    () => ({
      state,
      async signIn(name, password) {
        const { data } = await login({ login: name, password });
        await tokens.start(data);
        await reload();
      },
      async changePassword(currentPassword, newPassword) {
        // The API ends every session of the user and answers with a new pair for this phone.
        const { data } = await changePassword({ currentPassword, newPassword });
        await tokens.start(data);
        await reload();
      },
      async acceptKvkk() {
        await giveKvkkConsent();
        await reload();
      },
      async signOut() {
        // While the session still works; the next person on this phone must not get these.
        await unregisterPush().catch(() => undefined);
        const refreshToken = await tokens.refreshToken();
        await tokens.clear();
        leave();
        if (refreshToken) {
          // Signed out on this phone either way; without a connection the token expires by itself.
          await logout({ refreshToken }).catch(() => undefined);
        }
      },
      retry: reload,
    }),
    [state, reload, leave],
  );

  return <AuthContext value={auth}>{children}</AuthContext>;
}

export function useAuth(): Auth {
  const auth = use(AuthContext);
  if (!auth) {
    throw new Error("useAuth needs an AuthProvider above it");
  }
  return auth;
}

/** The signed-in user, or null on the way out while a screen is still mounted. */
export function useUser(): UserProfile | null {
  const { state } = useAuth();
  return state.status === "signedIn" ? state.user : null;
}
