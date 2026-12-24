import { registerPush, unregisterPush } from "./device";

const mockNotifications = {
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getDevicePushTokenAsync: jest.fn(),
};
jest.mock("expo-notifications", () => ({
  AndroidImportance: { HIGH: 6 },
  setNotificationChannelAsync: (...args: unknown[]) =>
    mockNotifications.setNotificationChannelAsync(...args),
  getPermissionsAsync: () => mockNotifications.getPermissionsAsync(),
  requestPermissionsAsync: () => mockNotifications.requestPermissionsAsync(),
  getDevicePushTokenAsync: () => mockNotifications.getDevicePushTokenAsync(),
}));

const mockStore = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockStore.delete(key),
}));

const mockApi = { registerDevice: jest.fn(), removeDevice: jest.fn() };
jest.mock("@isg/api-client", () => ({
  registerDevice: (...args: unknown[]) => mockApi.registerDevice(...args),
  removeDevice: (...args: unknown[]) => mockApi.removeDevice(...args),
}));

beforeEach(() => {
  jest.resetAllMocks();
  mockStore.clear();
  mockNotifications.getPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true });
  mockNotifications.getDevicePushTokenAsync.mockResolvedValue({ type: "ios", data: "abc123" });
  mockApi.registerDevice.mockResolvedValue({ data: { id: "d1" } });
  mockApi.removeDevice.mockResolvedValue({});
});

describe("registerPush", () => {
  it("gives the phone's token to the API", async () => {
    await registerPush();

    expect(mockApi.registerDevice).toHaveBeenCalledWith(
      expect.objectContaining({ platform: "IOS", pushToken: "abc123" }),
    );
    expect(mockNotifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it("asks once, and registers nothing when refused", async () => {
    mockNotifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true });
    mockNotifications.requestPermissionsAsync.mockResolvedValue({ granted: false });

    await registerPush();

    expect(mockNotifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockApi.registerDevice).not.toHaveBeenCalled();
  });

  it("does not ask again after the system closed the question", async () => {
    mockNotifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false });

    await registerPush();

    expect(mockNotifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(mockApi.registerDevice).not.toHaveBeenCalled();
  });
});

describe("unregisterPush", () => {
  it("removes this phone's registration", async () => {
    await registerPush();
    await unregisterPush();

    expect(mockApi.removeDevice).toHaveBeenCalledWith("d1");
    expect(mockStore.size).toBe(0);
  });

  it("does nothing for a phone that was never registered", async () => {
    await unregisterPush();

    expect(mockApi.removeDevice).not.toHaveBeenCalled();
  });

  it("does not hold up sign-out when the server does not answer", async () => {
    await registerPush();
    mockApi.removeDevice.mockReturnValue(new Promise(() => undefined));

    await unregisterPush(10);

    expect(mockStore.size).toBe(0);
  });
});
