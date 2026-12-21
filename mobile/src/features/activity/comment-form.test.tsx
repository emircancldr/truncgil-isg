import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import { queryWrapper } from "@/lib/test-query";
import { tr } from "@/messages/tr";

import { CommentForm } from "./comment-form";

const mockOnWorkOrder = jest.fn();
const mockOnReport = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  commentOnWorkOrder: (...a: unknown[]) => mockOnWorkOrder(...a),
  commentOnReport: (...a: unknown[]) => mockOnReport(...a),
}));

const t = tr.activity.comments;

it("sends a comment on a work order and empties the box", async () => {
  mockOnWorkOrder.mockResolvedValue({});
  await render(<CommentForm subject="workOrder" id="w1" />, { wrapper: queryWrapper() });

  await fireEvent.press(screen.getByRole("button", { name: t.send }));
  expect(screen.getByText(t.required)).toBeOnTheScreen();
  expect(mockOnWorkOrder).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText(t.label), "  Yedek parça yarın geliyor.  ");
  await fireEvent.press(screen.getByRole("button", { name: t.send }));
  await waitFor(() => expect(screen.getByLabelText(t.label)).toHaveDisplayValue(""));
  expect(mockOnWorkOrder).toHaveBeenCalledWith("w1", { body: "Yedek parça yarın geliyor." });
  expect(mockOnReport).not.toHaveBeenCalled();
});

it("keeps the text when the comment cannot be sent", async () => {
  mockOnReport.mockRejectedValue(new Error("offline"));
  await render(<CommentForm subject="report" id="r1" />, { wrapper: queryWrapper() });
  await fireEvent.changeText(screen.getByLabelText(t.label), "Hangi kat?");
  await fireEvent.press(screen.getByRole("button", { name: t.send }));
  expect(await screen.findByText(tr.errors.generic)).toBeOnTheScreen();
  expect(screen.getByLabelText(t.label)).toHaveDisplayValue("Hangi kat?");
});
