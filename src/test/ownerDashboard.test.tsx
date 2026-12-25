import { expect, test, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import OwnerDashboard from "../pages/DashBoard/OwnerDashboard";

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../api", () => ({ api: { get, post } }));

test("owner sees billed and paid amounts separately and refreshes after a decision", async () => {
  const lease = {
    _id: "lease",
    accepted: true,
    apartmentNo: "A",
    email: "tenant@example.org",
    rent: 1400,
  };
  const request = {
    _id: "pending",
    apartmentNo: "B",
    email: "applicant@example.org",
    rent: 950,
  };
  const records = [lease, request];
  get.mockImplementation(async (path) => ({
    data:
      path === "/portfolio"
        ? {
            units: [{ apartmentNo: "A" }, { apartmentNo: "B" }],
            buildings: [{}],
          }
        : {
            months: [
              "2026-07",
              "2026-08",
              "2026-09",
              "2026-10",
              "2026-11",
              "2026-12",
            ],
            records: [...records],
            receipts: [
              { invoiceId: "lease-2026-11", amount: 1400, date: "2026-11-02" },
            ],
          },
  }));
  post.mockImplementation(async () => {
    records.pop();
  });
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  render(
    <MemoryRouter>
      <OwnerDashboard role="member" />
    </MemoryRouter>,
  );
  await screen.findByText("50%");
  expect(
    screen.getByRole("link", { name: /Monthly rent/ }).textContent,
  ).toContain("$1,400");
  expect(
    screen.getByRole("link", { name: /Rent collected/ }).textContent,
  ).toContain("$0");
  fireEvent.click(screen.getByText("Decline"));
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Decline"));
  await screen.findByText("No agreements awaiting review.");
  expect(post).toHaveBeenCalledWith("/owner/agreements/pending", {
    accepted: false,
  });
  fireEvent.click(screen.getByText("Tenants"));
  await screen.findByText(/No payment recorded/);
  expect(screen.getByText("0 of 1 paid")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Paid 0/ }));
  expect(screen.queryByText(lease.email)).toBeNull();
  fireEvent.click(screen.getByText("Clear filters"));
  expect(screen.getByText(lease.email).getAttribute("href")).toBe("mailto:" + lease.email);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "missing" } });
  expect(screen.queryByText(lease.email)).toBeNull();
  fireEvent.click(screen.getByText("Clear filters"));
  expect(screen.getByText(lease.email)).toBeTruthy();
  confirm.mockRestore();
});
