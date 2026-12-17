import { SessionEndedError } from "./token-manager";
import { createRefresh, createTransport, NetworkError } from "./transport";

const answer = (status: number, body: unknown = {}) =>
  ({ status, ok: status < 400, json: async () => body }) as Response;
const tokenOf = (init: RequestInit) => new Headers(init.headers).get("Authorization");

describe("transport", () => {
  it("adds the access token", async () => {
    const send = jest.fn(async () => answer(200));
    const transport = createTransport(
      { accessToken: async () => "a1", replace: async () => "a2" },
      send,
    );
    await transport("http://api/api/v1/me", { headers: { Accept: "application/json" } });

    const init = (send.mock.calls as unknown as [string, RequestInit][])[0][1];
    expect(tokenOf(init)).toBe("Bearer a1");
    expect(new Headers(init.headers).get("Accept")).toBe("application/json");
  });

  it("repeats a refused call once with a new token", async () => {
    const sent: (string | null)[] = [];
    const transport = createTransport(
      { accessToken: async () => "a1", replace: async () => "a2" },
      async (_url, init) => {
        sent.push(tokenOf(init));
        return answer(401);
      },
    );
    const response = await transport("http://api/api/v1/me", {});

    expect(sent).toEqual(["Bearer a1", "Bearer a2"]);
    expect(response.status).toBe(401);
  });

  it("sends the login without asking for a token", async () => {
    const accessToken = jest.fn(async () => "a1");
    const transport = createTransport({ accessToken, replace: accessToken }, async (_url, init) => {
      expect(tokenOf(init)).toBeNull();
      return answer(401);
    });
    await transport("http://api/api/v1/auth/login", {});
    expect(accessToken).not.toHaveBeenCalled();
  });

  it("tells a lost connection apart, whatever fetch throws, but not a cancelled call", async () => {
    const tokens = { accessToken: async () => "a1", replace: async () => "a2" };
    const transport = createTransport(tokens);
    const lost = new Error("fetch failed: Could not connect to the server.");
    const fetchMock = jest.spyOn(globalThis, "fetch").mockRejectedValue(lost);

    await expect(transport("http://api/api/v1/me", {})).rejects.toBeInstanceOf(NetworkError);
    const signal = AbortSignal.abort();
    await expect(transport("http://api/api/v1/me", { signal })).rejects.toBe(lost);
    fetchMock.mockRestore();
  });
});

describe("refresh", () => {
  it("ends the session only when the API refuses the token", async () => {
    const refused = createRefresh("http://api/api/v1", async () => answer(401));
    const broken = createRefresh("http://api/api/v1", async () => answer(503));

    await expect(refused("r")).rejects.toBeInstanceOf(SessionEndedError);
    await expect(broken("r")).rejects.not.toBeInstanceOf(SessionEndedError);
  });
});
