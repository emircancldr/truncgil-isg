import { createTokenManager, SessionEndedError } from "./token-manager";

function memoryVault(initial: string | null = null) {
  let value = initial;
  return {
    read: async () => value,
    write: async (token: string) => {
      value = token;
    },
    clear: async () => {
      value = null;
    },
  };
}

const pair = (n: number) => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-${n}`,
  expiresIn: 900,
});

describe("token manager", () => {
  it("uses the token from sign-in until shortly before it expires", async () => {
    let time = 0;
    const refresh = jest.fn(async () => pair(2));
    const tokens = createTokenManager({ vault: memoryVault(), refresh, now: () => time });
    await tokens.start(pair(1));

    expect(await tokens.accessToken()).toBe("access-1");
    time = 869_000;
    expect(await tokens.accessToken()).toBe("access-1");
    time = 871_000;
    expect(await tokens.accessToken()).toBe("access-2");
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledWith("refresh-1");
  });

  it("restores the session from the stored refresh token and stores the new one", async () => {
    const vault = memoryVault("refresh-1");
    const tokens = createTokenManager({ vault, refresh: async () => pair(2) });

    expect(await tokens.accessToken()).toBe("access-2");
    expect(await vault.read()).toBe("refresh-2");
  });

  it("sends one refresh for requests that ask at the same time", async () => {
    const refresh = jest.fn(async () => pair(2));
    const tokens = createTokenManager({ vault: memoryVault("refresh-1"), refresh });

    const all = await Promise.all([1, 2, 3, 4].map(() => tokens.accessToken()));
    expect(all).toEqual(Array(4).fill("access-2"));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("does not refresh again when another request already replaced the refused token", async () => {
    const refresh = jest.fn(async () => pair(2));
    const tokens = createTokenManager({ vault: memoryVault(), refresh });
    await tokens.start(pair(1));

    expect(await tokens.replace("access-1")).toBe("access-2");
    expect(await tokens.replace("access-1")).toBe("access-2");
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("forgets the session and reports it when the API refuses the refresh token", async () => {
    const vault = memoryVault("used");
    const ended = jest.fn();
    const tokens = createTokenManager({
      vault,
      refresh: async () => {
        throw new SessionEndedError();
      },
    });
    tokens.onEnded(ended);

    await expect(tokens.accessToken()).rejects.toBeInstanceOf(SessionEndedError);
    expect(await vault.read()).toBeNull();
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it("keeps the session when the network fails, and recovers", async () => {
    const vault = memoryVault("refresh-1");
    const refresh = jest
      .fn()
      .mockRejectedValueOnce(new TypeError("Network request failed"))
      .mockResolvedValueOnce(pair(2));
    const tokens = createTokenManager({ vault, refresh });

    await expect(tokens.accessToken()).rejects.toThrow("Network request failed");
    expect(await vault.read()).toBe("refresh-1");
    expect(await tokens.accessToken()).toBe("access-2");
  });

  it("stays signed out when a refresh finishes after sign-out", async () => {
    const vault = memoryVault("refresh-1");
    let finish: (value: ReturnType<typeof pair>) => void = () => undefined;
    const refresh = jest.fn(
      () =>
        new Promise<ReturnType<typeof pair>>((resolve) => {
          finish = resolve;
        }),
    );
    const tokens = createTokenManager({ vault, refresh });
    const request = tokens.accessToken();
    await Promise.resolve();
    await Promise.resolve();
    await tokens.clear();
    finish(pair(2));

    await expect(request).rejects.toBeInstanceOf(SessionEndedError);
    expect(await vault.read()).toBeNull();
  });
});
