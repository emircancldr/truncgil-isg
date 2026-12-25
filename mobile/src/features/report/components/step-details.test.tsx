import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";

import type { Choice } from "@/components/choice-field";
import { tr } from "@/messages/tr";

import { StepDetails } from "./step-details";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const mockCategories = jest.fn();
const mockEquipment = jest.fn();
jest.mock("@isg/api-client", () => ({
  useListCatalogCategories: () => mockCategories(),
  useSearchCatalogEquipment: (...args: unknown[]) => mockEquipment(...args),
}));

let mockOnText: (text: string) => void;
const mockDictation = {
  supported: true,
  listening: false,
  interim: "",
  problem: null,
  start: jest.fn(),
  stop: jest.fn(),
};
jest.mock("../dictation/use-dictation", () => ({
  useDictation: (onText: typeof mockOnText) => {
    mockOnText = onText;
    return mockDictation;
  },
}));

const t = tr.report.details;

beforeEach(() => {
  mockDictation.supported = true;
  mockCategories.mockReturnValue({
    isPending: false,
    data: {
      data: [
        { id: "e1", name: "Priz", parentId: "e" },
        { id: "i", name: "İskele" },
        { id: "e", name: "Elektrik" },
      ],
    },
  });
  mockEquipment.mockImplementation((_params, { query }) => ({
    isFetching: false,
    data: query.enabled
      ? { data: [{ id: "q", name: "Kompresör 3", code: "KMP-3", locationName: "Ana Bina" }] }
      : undefined,
  }));
});

function Form({ onEquipment }: { onEquipment?: (choice?: Choice) => void }) {
  const [description, setDescription] = useState("Zemin ıslak.");
  const [category, setCategory] = useState<Choice>();
  return (
    <QueryClientProvider client={new QueryClient()}>
      <StepDetails
        description={description}
        onDescription={setDescription}
        category={category}
        onCategory={setCategory}
        onEquipment={onEquipment ?? jest.fn()}
      />
    </QueryClientProvider>
  );
}

it("adds spoken phrases to what is already written", async () => {
  await render(<Form />);

  await fireEvent.press(screen.getByRole("button", { name: t.dictate }));
  expect(mockDictation.start).toHaveBeenCalled();
  // Two phrases may arrive before the page is drawn again.
  await act(async () => {
    mockOnText("Biri düşebilir.");
    mockOnText("Paspas gerekli.");
  });

  expect(screen.getByLabelText(t.description)).toHaveProp(
    "value",
    "Zemin ıslak. Biri düşebilir. Paspas gerekli.",
  );
});

it("offers no microphone where the phone cannot listen", async () => {
  mockDictation.supported = false;
  await render(<Form />);

  expect(screen.queryByRole("button", { name: t.dictate })).not.toBeOnTheScreen();
});

it("finds a category with Turkish letters and lets it be cleared", async () => {
  await render(<Form />);
  await fireEvent.press(screen.getByRole("button", { name: `${t.category}: ${t.noCategory}` }));

  await fireEvent.changeText(screen.getByLabelText(t.categorySearch), "isk");
  expect(screen.queryByText("Priz")).not.toBeOnTheScreen();
  await fireEvent.press(screen.getByText("İskele"));

  expect(screen.getByRole("button", { name: `${t.category}: İskele` })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: `${t.category}: ${tr.choice.clear}` }));
  expect(screen.getByRole("button", { name: `${t.category}: ${t.noCategory}` })).toBeOnTheScreen();
});

it("searches equipment from two letters on", async () => {
  const onEquipment = jest.fn();
  await render(<Form onEquipment={onEquipment} />);
  await fireEvent.press(screen.getByRole("button", { name: `${t.equipment}: ${t.noEquipment}` }));
  expect(screen.getByText(t.typeMore)).toBeOnTheScreen();

  await fireEvent.changeText(screen.getByLabelText(t.equipmentSearch), "kom");
  expect(screen.getByText("KMP-3 · Ana Bina")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Kompresör 3"));

  expect(onEquipment).toHaveBeenCalledWith(expect.objectContaining({ id: "q" }));
});

it("says so when the categories cannot be read, and reads them again", async () => {
  const refetch = jest.fn();
  mockCategories.mockReturnValue({ isPending: false, isError: true, refetch });
  await render(<Form />);
  await fireEvent.press(screen.getByRole("button", { name: `${t.category}: ${t.noCategory}` }));

  expect(screen.getByText(tr.choice.loadError)).toBeOnTheScreen();
  expect(screen.queryByText(t.noMatch)).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: tr.unreachable.retry }));
  expect(refetch).toHaveBeenCalled();
});
