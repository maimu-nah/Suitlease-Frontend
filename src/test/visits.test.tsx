import { expect, test, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Visits from "../pages/Apartments/Visits";

const mocks = vi.hoisted(() => ({ get: vi.fn(), delete: vi.fn() }));
vi.mock("../api", () => ({ api: mocks }));
vi.mock("../hooks/useUserInfo", () => ({ default: () => ({ role: "member" }) }));

test("cancellation requires confirmation and preserves other visits and questions", async () => {
  const first = { _id: "one", unitId: "a", apartmentNo: "A", start: "2030-01-01T04:00:00Z" };
  const second = { _id: "two", unitId: "b", apartmentNo: "B", start: "2030-01-02T04:00:00Z" };
  mocks.get.mockResolvedValue({ data: {
    upcoming: [first, second],
    messages: [{ ...first, message: "Is parking included?", updated: first.start }],
  } });
  mocks.delete.mockResolvedValue({});
  render(<MemoryRouter><Visits embedded /></MemoryRouter>);
  expect((await screen.findByText("Next visit")).closest("article")).toHaveTextContent("Apartment A");
  fireEvent.click(screen.getAllByText("Cancel visit")[0]);
  fireEvent.click(screen.getByText("Keep visit"));
  expect(mocks.delete).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByText("Cancel visit")[0]);
  fireEvent.click(screen.getByText("Confirm cancellation"));
  await waitFor(() => expect(screen.getAllByText("Cancel visit")).toHaveLength(1));
  expect(mocks.delete).toHaveBeenCalledWith("/apartments/a/visits", { data: { start: first.start } });
  expect(screen.getByText("Next visit").closest("article")).toHaveTextContent("Apartment B");
  expect(screen.getByText("Is parking included?")).toBeVisible();
});
