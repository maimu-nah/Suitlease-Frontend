import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import { expect, test, vi } from "vitest";
import AdminDashboard, {
  AdminAccount,
} from "../pages/DashBoard/AdminDashboard";

const get = vi.hoisted(() => vi.fn());
vi.mock("../api", () => ({
  api: { get },
  publicApi: { get: async () => ({ data: [] }) },
}));
vi.mock("../hooks/useAuth", () => ({
  default: () => ({
    user: {
      uid: "sim-admin",
      displayName: "Jamie Lee",
      email: "jamie@example.test",
      providerData: [{ providerId: "google.com" }],
      metadata: {
        creationTime: "2025-07-12T12:00:00Z",
        lastSignInTime: "2026-12-25T12:00:00Z",
      },
    },
  }),
}));

function show() {
  render(
    <MemoryRouter initialEntries={["/dashboard/admin/profile"]}>
      <Routes>
        <Route path="/dashboard/admin" element={<AdminDashboard />}>
          <Route path="profile" element={<AdminAccount />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

test("full admin profile shows identity and permissions management", async () => {
  get.mockResolvedValueOnce({ data: { full: true, permissions: [] } });
  show();
  await screen.findByText("Full administrator");
  expect(screen.getByText("Google")).toBeVisible();
  expect(screen.getByText("JL")).toBeVisible();
  expect(screen.getByText("Manage permissions")).toHaveAttribute(
    "href",
    "/dashboard/admin/permissions",
  );
});

test("delegated profile uses current session permissions after refresh", async () => {
  get
    .mockResolvedValueOnce({ data: { full: false, permissions: ["payments"] } })
    .mockResolvedValueOnce({ data: { full: false, permissions: ["owners"] } });
  show();
  await screen.findByText("Delegated administrator");
  const tools = () =>
    within(screen.getByRole("navigation", { name: "Available admin tools" }));
  expect(tools().getAllByRole("link")).toHaveLength(1);
  expect(tools().getByText("Payments")).toHaveAttribute(
    "href",
    "/dashboard/admin/payments",
  );
  expect(screen.queryByText("Manage permissions")).toBeNull();
  fireEvent.click(screen.getByLabelText("Refresh dashboard"));
  await screen.findByText("Delegated administrator");
  expect(tools().getByText("Owner approvals")).toHaveAttribute(
    "href",
    "/dashboard/admin/owners",
  );
  expect(tools().queryByText("Payments")).toBeNull();
});
