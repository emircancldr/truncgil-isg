import { act, renderHook } from "@testing-library/react-native";

import { useDictation } from "./use-dictation";

const mockListeners = new Map<string, (event: unknown) => void>();
const mockSpeech = {
  addListener: (name: string, listener: (event: unknown) => void) => {
    mockListeners.set(name, listener);
    return { remove: () => mockListeners.delete(name) };
  },
  requestPermissionsAsync: jest.fn(),
  start: jest.fn(),
  stop: jest.fn(),
  abort: jest.fn(),
};
jest.mock("./speech", () => ({
  get speech() {
    return mockSpeech;
  },
}));

const emit = (name: string, event: unknown = null) =>
  act(async () => mockListeners.get(name)?.(event));
const said = (transcript: string, isFinal: boolean) => ({ isFinal, results: [{ transcript }] });

beforeEach(() => {
  mockListeners.clear();
  [mockSpeech.start, mockSpeech.stop, mockSpeech.abort].forEach((mock) => mock.mockReset());
  mockSpeech.requestPermissionsAsync.mockReset().mockResolvedValue({ granted: true });
});

async function setup() {
  const onText = jest.fn();
  const { result, unmount } = await renderHook(() => useDictation(onText));
  return { result, onText, unmount };
}

it("listens in Turkish and hands over each finished phrase once", async () => {
  const { result, onText } = await setup();

  await act(() => result.current.start());
  expect(result.current.listening).toBe(true);
  expect(mockSpeech.start.mock.calls[0][0]).toMatchObject({ lang: "tr-TR", continuous: true });

  await emit("result", said("Kazan dairesinde", false));
  expect(result.current.interim).toBe("Kazan dairesinde");
  expect(onText).not.toHaveBeenCalled();

  await emit("result", said(" Kazan dairesinde kaçak var. ", true));
  await emit("end");
  expect(onText.mock.calls).toEqual([["Kazan dairesinde kaçak var."]]);
  expect(result.current).toMatchObject({ listening: false, interim: "" });
});

it("keeps a phrase that was cut off by stopping", async () => {
  const { result, onText } = await setup();
  await act(() => result.current.start());
  await emit("result", said("zemin kaygan", false));

  await act(async () => result.current.stop());
  expect(mockSpeech.stop).toHaveBeenCalled();
  await emit("end");

  expect(onText.mock.calls).toEqual([["zemin kaygan"]]);
});

it("tells a missing permission apart from a failure, and ignores silence", async () => {
  const { result } = await setup();

  mockSpeech.requestPermissionsAsync.mockResolvedValueOnce({ granted: false });
  await act(() => result.current.start());
  expect(result.current).toMatchObject({ listening: false, problem: "denied" });
  expect(mockSpeech.start).not.toHaveBeenCalled();

  await act(() => result.current.start());
  expect(result.current.problem).toBeNull();
  await emit("error", { error: "no-speech" });
  expect(result.current.problem).toBeNull();
  await emit("error", { error: "network" });
  expect(result.current.problem).toBe("failed");
});

it("stops listening when the screen closes", async () => {
  const { result, unmount } = await setup();
  await act(() => result.current.start());

  await unmount();

  expect(mockSpeech.abort).toHaveBeenCalled();
});
