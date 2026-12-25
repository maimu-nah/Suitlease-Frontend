import { expect, test, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import TenantDashboard from "../pages/DashBoard/TenantDashboard";

const mocks = vi.hoisted(() => ({ get: vi.fn(), role: "member" }));
vi.mock("../api", () => ({ api: { get: mocks.get }, publicApi: {} }));
vi.mock("../hooks/useAuth", () => ({
  default: () => ({ user: { uid: "tenant", displayName: "Sim Tenant" } }),
}));
vi.mock("../hooks/useUserInfo", () => ({
  default: () => ({ role: mocks.role }),
}));

function show(member: boolean, invoiceId?: string, section = "") {
  mocks.role = member ? "member" : "user";
  const lease = {
    _id: "active",
    rent: 1500,
    apartmentNo: "A-1",
    accepted: true,
  };
  const pending = {
    _id: "waiting",
    rent: 1250,
    apartmentNo: "B-2",
    status: "pending",
  };
  mocks.get.mockImplementation(async (path: string) => ({
    data:
      path === "/visits"
        ? { upcoming: [] }
        : {
            activeId: member ? "active" : null,
            month: "2026-12",
            agreements: member ? [lease, pending] : [pending],
            payments: invoiceId
              ? [{ invoiceId, amount: 1500, date: "2026-12-01" }]
              : [],
          },
  }));
  render(
    <MemoryRouter initialEntries={["/dashboard/" + mocks.role + section]}>
      <Routes>
        <Route
          path="/dashboard/:role/:section?"
          element={<TenantDashboard />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

test("member profile shows initials and links to the current rental records", async () => {
  show(true, undefined, "/profile");
  expect(screen.getByText("ST")).toBeVisible();
  expect(await screen.findByText("Apartment A-1")).toBeVisible();
  const links = within(screen.getByRole("navigation", { name: "Rental shortcuts" }));
  expect(links.getByText("Rent payments")).toHaveAttribute("href", "/dashboard/member/history");
});

test("applicant profile shows the pending apartment without a payment shortcut", async () => {
  show(false, undefined, "/profile");
  expect(await screen.findByText("Apartment B-2")).toBeVisible();
  const links = within(screen.getByRole("navigation", { name: "Rental shortcuts" }));
  expect(links.getByText("Agreements")).toHaveAttribute("href", "/dashboard/user/leases");
  expect(links.queryByText("Rent payments")).toBeNull();
});

test("another lease's invoice does not mark current rent paid", async () => {
  show(true, "old-2026-12");
  expect(
    (await screen.findByText("Review & pay rent")).getAttribute("href"),
  ).toBe("/dashboard/member/payment");
  fireEvent.click(screen.getByText("Agreements"));
  await screen.findByText("Apartment B-2");
  expect(screen.getByText("Apartment A-1")).toBeTruthy();
});
test("paid tenants see payment history without a second checkout link", async () => {
  show(true, "active-2026-12");
  await screen.findByText("Paid");
  expect(screen.queryByText("Review & pay rent")).toBeNull();
});
test("applicants can follow pending requests and visits without checkout", async () => {
  show(false);
  await screen.findByText("Application pending");
  await screen.findByText("No upcoming visits.");
  expect(screen.queryByText("Review & pay rent")).toBeNull();
});
