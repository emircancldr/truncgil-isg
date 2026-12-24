import { ApiError } from "@isg/api-client";
import { router } from "expo-router";
import { act, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";

// The map is native code; the form is only opened here, not walked through.
jest.mock("@/features/report/components/location-map", () => ({ LocationMap: () => null }));
jest.mock("@/features/isg/work-map", () => ({ WorkMap: () => null }));
jest.mock("@/features/report/queue/use-queue-sync", () => ({ useQueueSync: () => undefined }));
jest.mock("@/features/report/queue/pending-reports", () => ({ PendingReports: () => null }));
jest.mock("@/features/push/use-push-registration", () => ({
  usePushRegistration: () => undefined,
}));
jest.mock("@/features/push/use-push-open", () => ({ usePushOpen: () => undefined }));

const mockApi = {
  login: jest.fn(),
  logout: jest.fn(),
  getMe: jest.fn(),
  changePassword: jest.fn(),
  giveKvkkConsent: jest.fn(),
};
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  login: (...args: unknown[]) => mockApi.login(...args),
  logout: (...args: unknown[]) => mockApi.logout(...args),
  getMe: () => mockApi.getMe(),
  changePassword: (...args: unknown[]) => mockApi.changePassword(...args),
  giveKvkkConsent: () => mockApi.giveKvkkConsent(),
}));

const mockStore = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockStore.delete(key),
}));

const pair = { accessToken: "a", refreshToken: "r", expiresIn: 900 };
const me = (extra: object) => ({
  data: { id: "u1", fullName: "Elif Kaya", permissions: ["report.create"], ...extra },
});

beforeEach(() => {
  mockStore.clear();
  Object.values(mockApi).forEach((mock) => mock.mockReset());
  mockApi.login.mockResolvedValue({ data: pair });
  mockApi.logout.mockResolvedValue({});
  mockApi.changePassword.mockResolvedValue({ data: pair });
  mockApi.giveKvkkConsent.mockResolvedValue({});
});

async function signIn() {
  await fireEvent.changeText(await screen.findByLabelText("Sicil no veya e-posta"), " 10234 ");
  await fireEvent.changeText(screen.getByLabelText("Şifre"), "gizli-sifre");
  await fireEvent.press(screen.getByRole("button", { name: "Giriş yap" }));
}

describe("sign-in", () => {
  it("opens the tabs of the user's area and keeps the session", async () => {
    mockApi.getMe.mockResolvedValue(me({}));
    await renderRouter("./src/app");
    await signIn();

    expect(await screen.findByText(/, Elif Kaya$/)).toBeOnTheScreen();
    expect(mockApi.login).toHaveBeenCalledWith({ login: "10234", password: "gizli-sifre" });
    expect(screen.getAllByText("Bildirimlerim").length).toBeGreaterThan(0);
    expect(screen.queryByText("Değerlendirme")).toBeNull();
    expect([...mockStore.values()]).toEqual(["r"]);
  });

  it("explains a wrong password and stays on the form", async () => {
    mockApi.login.mockRejectedValue(new ApiError(401, { code: "INVALID_CREDENTIALS" }));
    await renderRouter("./src/app");
    await signIn();

    expect(await screen.findByText("Sicil no, e-posta veya şifre hatalı.")).toBeOnTheScreen();
    expect(mockStore.size).toBe(0);
  });

  it("asks for a new password first, then for the privacy notice", async () => {
    mockApi.getMe.mockResolvedValue(
      me({ passwordChangeRequired: true, kvkkConsentRequired: true }),
    );
    await renderRouter("./src/app");
    await signIn();

    await fireEvent.changeText(await screen.findByLabelText("Mevcut şifre"), "gizli-sifre");
    await fireEvent.changeText(screen.getByLabelText("Yeni şifre"), "yepyeni-sifre");
    await fireEvent.changeText(screen.getByLabelText("Yeni şifre (tekrar)"), "baska-sifre");
    await fireEvent.press(screen.getByRole("button", { name: "Şifreyi değiştir" }));
    expect(await screen.findByText("Yeni şifreler birbirini tutmuyor.")).toBeOnTheScreen();
    expect(mockApi.changePassword).not.toHaveBeenCalled();

    mockApi.getMe.mockResolvedValue(me({ kvkkConsentRequired: true }));
    await fireEvent.changeText(screen.getByLabelText("Yeni şifre (tekrar)"), "yepyeni-sifre");
    await fireEvent.press(screen.getByRole("button", { name: "Şifreyi değiştir" }));
    expect(
      await screen.findByRole("button", { name: "Okudum, anladım", disabled: true }),
    ).toBeOnTheScreen();
  });
});

describe("launch with a stored session", () => {
  beforeEach(() => mockStore.set("isg.refreshToken", "r"));

  it("opens the app without asking for the password, and signs out", async () => {
    mockApi.getMe.mockResolvedValue(me({ permissions: ["report.review"] }));
    await renderRouter("./src/app");
    expect((await screen.findAllByText("Değerlendirme")).length).toBeGreaterThan(0);

    // The tab bar is drawn by the system, so the test changes tabs through the router.
    await act(() => router.navigate("/profil"));
    await fireEvent.press(await screen.findByRole("button", { name: "Çıkış yap" }));
    expect(await screen.findByLabelText("Sicil no veya e-posta")).toBeOnTheScreen();
    expect(mockStore.size).toBe(0);
    await waitFor(() => expect(mockApi.logout).toHaveBeenCalledWith({ refreshToken: "r" }));
  });

  it("opens the report form from the home screen, and leaves it again", async () => {
    mockApi.getMe.mockResolvedValue(me({}));
    await renderRouter("./src/app");
    await fireEvent.press(await screen.findByRole("button", { name: "Yeni bildirim" }));
    expect(await screen.findByLabelText("Adım 1 / 3, Ne gördünüz?")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Bildirimi kapat" }));
    expect(await screen.findByText(/, Elif Kaya$/)).toBeOnTheScreen();
  });

  it("keeps the session when the server cannot be reached", async () => {
    mockApi.getMe.mockRejectedValueOnce(new TypeError("Network request failed"));
    mockApi.getMe.mockResolvedValue(me({}));
    await renderRouter("./src/app");
    await fireEvent.press(await screen.findByRole("button", { name: "Tekrar dene" }));

    expect(await screen.findByText(/, Elif Kaya$/)).toBeOnTheScreen();
    expect(mockStore.size).toBe(1);
  });
});
