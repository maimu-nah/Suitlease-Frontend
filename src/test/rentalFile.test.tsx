import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import RentalFile from "../pages/DashBoard/RentalFile";
const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../api", () => ({ api: { get, post } }));
const file = { _id: "lease", apartmentNo: "A", rent: 850, ledger: [] };
test("tenant signs the displayed version without submitting a price", async () => {
  get.mockResolvedValue({
    data: {
      ...file,
      status: "offered",
      contract: {
        version: "v1",
        tenantName: "Demo Tenant",
        owner: {
          name: "Owner",
          email: "owner@example.test",
          date: "2026-12-01",
        },
        start: "2027-01-01",
        endsAt: "2028-01-01",
        dueDay: 5,
        deposit: 200,
      },
    },
  });
  post.mockResolvedValue({});
  const changed = vi.fn();
  render(<RentalFile id="lease" expanded changed={changed} />);
  await screen.findByText("Sign agreement");
  expect(get.mock.calls[0][0]).toBe("/tenant/rentals/lease");
  expect(screen.queryByText("Withdraw offer")).toBeNull();
  fireEvent.change(screen.getByPlaceholderText("Demo Tenant"), {
    target: { value: "Demo Tenant" },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("Sign agreement"));
  await waitFor(() => expect(changed).toHaveBeenCalledOnce());
  expect(post).toHaveBeenCalledWith("/tenant/rentals/lease", {
    action: "sign",
    version: "v1",
    signature: "Demo Tenant",
    consent: true,
  });
});
test("owner sees overdue amounts separately and has no payment control", async () => {
  get.mockResolvedValue({
    data: {
      ...file,
      status: "checked",
      accepted: true,
      ledger: [
        {
          invoiceId: "late",
          month: "2026-11",
          amount: 850,
          state: "Overdue",
          dueOn: "2026-11-05",
        },
        {
          invoiceId: "paid",
          month: "2026-12",
          amount: 850,
          state: "Paid",
          dueOn: "2026-12-05",
          received: "2026-12-05",
        },
        {
          invoiceId: "future",
          month: "2027-01",
          amount: 850,
          state: "Upcoming",
          dueOn: "2027-01-05",
        },
      ],
    },
  });
  render(<RentalFile owner id="lease" expanded changed={vi.fn()} />);
  await screen.findByText("Overdue");
  expect(screen.getByText("Outstanding rent").parentElement).toHaveTextContent(
    "$850.00",
  );
  expect(screen.queryByText("Review payment")).toBeNull();
  expect(screen.getByText("Receipt")).toBeVisible();
});
