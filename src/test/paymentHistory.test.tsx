import { test, expect, vi } from "vitest";
import { fireEvent, screen, render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import PaymentHistory from "../pages/DashBoard/PaymentHistory";

const get = vi.hoisted(() => vi.fn());
vi.mock("../api", () => ({ api: { get } }));

const receipt = { invoiceId: "active-2026-12", date: "2026-12-02T12:00:00Z", amount: 1200 };
const data = {
  activeId: "active", month: "2026-12",
  agreements: [{ _id: "active", apartmentNo: "B-2", rent: 1200 }],
  payments: [receipt],
};

test("checkout requires an unpaid active lease and refresh updates its status", async () => {
  get.mockResolvedValueOnce({ data: { ...data, payments: [{ ...receipt, invoiceId: "old-2026-12" }] } })
    .mockResolvedValueOnce({ data });
  render(<MemoryRouter><PaymentHistory role="member" /></MemoryRouter>);
  expect(await screen.findByText("Review & pay rent")).toHaveAttribute("href", "/dashboard/member/payment");
  fireEvent.click(screen.getByText("Refresh"));
  expect(await screen.findByText("Paid")).toBeVisible();
  expect(screen.queryByText("Review & pay rent")).toBeNull();
});

test("billing year filters receipts and totals, including past leases", async () => {
  get.mockResolvedValueOnce({ data: { ...data, activeId: null, payments: [
    receipt, { ...receipt, invoiceId: "old-2025-12", amount: 900 },
  ] } });
  render(<MemoryRouter><PaymentHistory role="user" /></MemoryRouter>);
  await screen.findByText("No active lease");
  expect(screen.queryByText("Review & pay rent")).toBeNull();
  fireEvent.change(screen.getByLabelText("Billing year"), { target: { value: "2025" } });
  expect(screen.getByText(/1 payment.*900.00 total/)).toBeVisible();
  expect(screen.queryByText("December 2026")).toBeNull();
  fireEvent.click(screen.getByText("December 2025"));
  expect(screen.getByText("old-2025-12")).toBeVisible();
});

test("failed load retries without offering checkout", async () => {
  get.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ data: [] });
  render(<MemoryRouter><PaymentHistory role="admin" /></MemoryRouter>);
  await screen.findByRole("alert");
  fireEvent.click(screen.getByText("Refresh"));
  expect(await screen.findByText("No payments recorded yet")).toBeVisible();
  expect(get).toHaveBeenLastCalledWith("/api/payments", expect.anything());
});
