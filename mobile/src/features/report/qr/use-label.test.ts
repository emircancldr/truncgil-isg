import { ApiError } from "@isg/api-client";
import { act, renderHook } from "@testing-library/react-native";

import { tr } from "@/messages/tr";

import { useLabel } from "./use-label";

const mockResolve = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  resolveQrCode: (code: string) => mockResolve(code),
}));

const onPlace = jest.fn();
const onEquipment = jest.fn();

beforeEach(() => jest.clearAllMocks());

async function setup(startScanning = true) {
  const { result } = await renderHook(() => useLabel({ onPlace, onEquipment }, startScanning));
  return result;
}

it("fills in the place, the equipment and the pin of an equipment label", async () => {
  mockResolve.mockResolvedValue({
    data: {
      kind: "EQUIPMENT",
      location: { id: "loc", name: "Kazan dairesi", breadcrumb: ["Ana Bina", "Kazan dairesi"] },
      equipment: { id: "eq", name: "Buhar kazanı", code: "KZN-1" },
      center: { type: "Point", coordinates: [37.31, 37.03] },
    },
  });
  const result = await setup();
  expect(result.current.scanning).toBe(true);

  await act(() => result.current.apply("E-7KQ2MZP9HX"));

  expect(result.current.scanning).toBe(false);
  expect(result.current.label).toEqual({
    code: "E-7KQ2MZP9HX",
    locationId: "loc",
    equipmentId: "eq",
    text: "Ana Bina › Kazan dairesi · Buhar kazanı",
  });
  expect(onEquipment).toHaveBeenCalledWith({ id: "eq", title: "Buhar kazanı", subtitle: "KZN-1" });
  expect(onPlace).toHaveBeenCalledWith([37.31, 37.03]);
});

it("names a label the system does not know and changes nothing", async () => {
  mockResolve.mockRejectedValue(new ApiError(404, { code: "NOT_FOUND" }));
  const result = await setup(false);

  await act(() => result.current.apply("L-7KQ2MZP9HX"));

  expect(result.current.error).toBe(tr.report.qr.notFound);
  expect(result.current.label).toBeUndefined();
  expect(onPlace).not.toHaveBeenCalled();
});
