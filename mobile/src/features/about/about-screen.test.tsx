import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { tr } from "@/messages/tr";

import { AboutScreen } from "./about-screen";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
jest.mock("expo-constants", () => ({ expoConfig: { version: "0.1.0" } }));
jest.mock("@/lib/api", () => ({ origin: "http://api.test" }));

const t = tr.about;
const answer = (body: object, ok = true) =>
  jest
    .spyOn(globalThis, "fetch")
    .mockResolvedValue({ ok, status: ok ? 200 : 503, json: async () => body } as Response);

const about = (onBack = jest.fn()) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <AboutScreen onBack={onBack} />
  </QueryClientProvider>
);

afterEach(() => jest.restoreAllMocks());

it("shows both versions and the server address", async () => {
  answer({ build: { version: "0.1.0" } });
  await render(about());

  expect(await screen.findByLabelText(`${t.server}: 0.1.0`)).toBeOnTheScreen();
  expect(screen.getByLabelText(`${t.app}: 0.1.0`)).toBeOnTheScreen();
  expect(screen.getByLabelText(`${t.address}: http://api.test`)).toBeOnTheScreen();
  expect(screen.queryByText(t.mismatch)).toBeNull();
  expect(fetch).toHaveBeenCalledWith("http://api.test/actuator/info");
});

it("warns when the server runs another version", async () => {
  answer({ build: { version: "0.2.0" } });
  await render(about());
  expect(await screen.findByText(t.mismatch)).toBeOnTheScreen();
});

it("says so when the server cannot be asked, and goes back", async () => {
  answer({}, false);
  const onBack = jest.fn();
  await render(about(onBack));
  expect(await screen.findByLabelText(`${t.server}: ${t.serverUnknown}`)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: t.back }));
  expect(onBack).toHaveBeenCalled();
});
