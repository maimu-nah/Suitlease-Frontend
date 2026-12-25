import { render, screen, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import AgreementRequests from "../pages/DashBoard/AgreementRequests";

const api = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock("../api", () => ({ api }));

function show() {
  api.patch.mockReset().mockResolvedValue({});
  api.get.mockResolvedValue({
    data: ["Sam", "Alex", "Jordan"].map((name, i) => ({
      name,
      email: name + "@example.test",
      _id: name,
      apartmentNo: i === 2 ? "B" : "A",
      rent: 800,
      createdAt: "2026-01-0" + (i + 1),
    })),
  });
  render(<AgreementRequests />);
}

test("admin cannot bypass owner and tenant signatures", async () => {
  show();
  await screen.findByText("Alex");
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "Alex" },
  });
  expect(screen.getByText("2 applicants")).toBeVisible();
  expect(screen.queryByText("Approve")).toBeNull();
  expect(screen.getByText(/Only the assigned owner/)).toBeVisible();
  expect(api.patch).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  expect(screen.getByText("Jordan")).toBeVisible();
  expect(screen.getByText("Sam")).toBeVisible();
});

test("declining leaves the other applicant in the single request filter", async () => {
  show();
  fireEvent.click(await screen.findByRole("button", { name: /Competing/ }));
  fireEvent.click(screen.getAllByText("Decline")[0]);
  fireEvent.click(screen.getByText("Confirm decline"));
  await screen.findByText(/Request declined for/);
  expect(api.patch).toHaveBeenCalledWith("/agreements/respond/Sam", {
    accepted: false,
  });
  fireEvent.click(screen.getByRole("button", { name: /Single/ }));
  expect(screen.getByText("Alex")).toBeVisible();
  expect(screen.getByText("Jordan")).toBeVisible();
});
