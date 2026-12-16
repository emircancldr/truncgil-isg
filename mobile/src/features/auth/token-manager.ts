import type { TokenResponse } from "@isg/api-client";

import type { TokenVault } from "./token-vault";

/** Thrown when the API refuses the refresh token: the user has to sign in again. */
export class SessionEndedError extends Error {
  constructor() {
    super("The session has ended");
    this.name = "SessionEndedError";
  }
}

type Options = {
  vault: TokenVault;
  /**
   * Asks the API for a new pair. Must throw SessionEndedError when the token is refused and any
   * other error when the answer is unknown (no network, server error): then the session is kept.
   */
  refresh: (refreshToken: string) => Promise<TokenResponse>;
  now?: () => number;
};

/** Refresh a little early rather than send a token that expires on the way. */
const LEEWAY_MS = 30_000;

export type TokenManager = ReturnType<typeof createTokenManager>;

/**
 * Holds the tokens of the signed-in user. The API accepts each refresh token once and ends the
 * whole session when a used one comes back, so however many requests need a new access token at
 * the same moment, only one refresh is sent and all of them wait for it.
 */
export function createTokenManager({ vault, refresh, now = Date.now }: Options) {
  let access: { token: string; expiresAt: number } | null = null;
  let running: Promise<string> | null = null;
  // Grows at every sign-in and sign-out: a refresh that was on its way must not undo either.
  let generation = 0;
  const endedListeners = new Set<() => void>();

  async function store(tokens: TokenResponse): Promise<string> {
    if (!tokens.accessToken || !tokens.refreshToken) {
      throw new Error("The API answered without tokens");
    }
    access = {
      token: tokens.accessToken,
      expiresAt: now() + (tokens.expiresIn ?? 0) * 1000 - LEEWAY_MS,
    };
    await vault.write(tokens.refreshToken);
    return tokens.accessToken;
  }

  async function clear() {
    generation += 1;
    access = null;
    running = null;
    await vault.clear();
  }

  async function runRefresh(): Promise<string> {
    const started = generation;
    const refreshToken = await vault.read();
    if (!refreshToken) {
      throw new SessionEndedError();
    }
    try {
      const tokens = await refresh(refreshToken);
      if (started !== generation) {
        throw new SessionEndedError();
      }
      return await store(tokens);
    } catch (error) {
      if (error instanceof SessionEndedError && started === generation) {
        await clear();
        endedListeners.forEach((listener) => listener());
      }
      throw error;
    }
  }

  function refreshOnce(): Promise<string> {
    if (!running) {
      const current = runRefresh().finally(() => {
        if (running === current) {
          running = null;
        }
      });
      running = current;
    }
    return running;
  }

  return {
    /** Starts a session with the pair from login or a password change. */
    async start(tokens: TokenResponse) {
      generation += 1;
      running = null;
      await store(tokens);
    },
    /** A token that is still valid, refreshed first when needed. */
    async accessToken(): Promise<string> {
      return access && access.expiresAt > now() ? access.token : refreshOnce();
    },
    /** A new token after the API refused `refused`; another request may already have got it. */
    async replace(refused: string): Promise<string> {
      return access && access.token !== refused ? access.token : refreshOnce();
    },
    hasSession: async () => (await vault.read()) !== null,
    refreshToken: () => vault.read(),
    clear,
    /** Called when the API ends the session, not when the user signs out. */
    onEnded(listener: () => void) {
      endedListeners.add(listener);
      return () => {
        endedListeners.delete(listener);
      };
    },
  };
}
