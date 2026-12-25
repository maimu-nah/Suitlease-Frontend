import { expect, test, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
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

function show(member: boolean, invoiceId?: string) {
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
    <MemoryRouter initialEntries={["/dashboard/" + mocks.role]}>
      <Routes>
        <Route
          path="/dashboard/:role/:section?"
          element={<TenantDashboard />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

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
