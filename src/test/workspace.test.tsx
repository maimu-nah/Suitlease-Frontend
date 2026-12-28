import { afterEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import {
  FiBell,
  FiCalendar,
  FiCreditCard,
  FiFileText,
  FiGrid,
  FiHeart,
  FiHome,
  FiUser,
} from "react-icons/fi";
import Workspace from "../pages/DashBoard/Workspace";
import type { WorkspaceTab } from "../pages/DashBoard/WorkspaceSidebar";
import { AuthContext, type AuthContextType } from "../context/AuthContext";

vi.mock("../api", () => ({
  publicApi: { get: () => Promise.resolve({ data: [] }) },
}));

afterEach(() => {
  localStorage.clear();
  document.body.style.overflow = "";
});

const tenantTabs: WorkspaceTab[] = [
  ["", "Overview", FiGrid],
  ["leases", "Agreements", FiFileText],
  ["history", "Rent payments", FiCreditCard],
  ["saved", "Saved apartments", FiHeart],
  ["visits", "Visits & questions", FiCalendar],
  ["announcements", "Notifications", FiBell],
  ["profile", "My profile", FiUser],
];

const adminTabs: WorkspaceTab[] = [
  ["", "Overview", FiGrid],
  ["members", "All users", FiUser],
  ["payments", "Payments", FiCreditCard],
  ["owners", "Owner approvals", FiHome],
];

const ownerTabs: WorkspaceTab[] = [
  ["overview", "Overview", FiGrid],
  ["properties", "Properties", FiHome],
  ["requests", "Agreement requests", FiFileText],
];

test("tenant navigation is grouped and marks the active page", () => {
  render(
    <MemoryRouter initialEntries={["/dashboard/member/history"]}>
      <Workspace
        workspace="Tenant"
        tabs={tenantTabs}
        active="history"
        href={(id) => "/dashboard/member" + (id ? "/" + id : "")}
        title="Rent payments"
        switchTo="/dashboard/owner"
        switchLabel="Owner access"
      >
        <p>Tenant content</p>
      </Workspace>
    </MemoryRouter>,
  );

  const nav = screen.getByRole("navigation", { name: "Tenant dashboard" });
  expect(within(nav).getByText("Rent & lease")).toBeInTheDocument();
  expect(within(nav).getByText("Explore")).toBeInTheDocument();
  expect(within(nav).getByText("Account")).toBeInTheDocument();
  const active = within(nav).getByRole("link", { name: "Rent payments" });
  expect(active).toHaveAttribute("aria-current", "page");
  expect(active).toHaveAttribute("href", "/dashboard/member/history");
  const inactive = within(nav).getByRole("link", { name: "Saved apartments" });
  expect(inactive).not.toHaveAttribute("aria-current");
  expect(inactive).toHaveAttribute("href", "/dashboard/member/saved");
  expect(screen.getByRole("link", { name: "Owner access" })).toHaveAttribute(
    "href",
    "/dashboard/owner",
  );
});

test("mobile navigation opens as a modal drawer and Escape restores focus", () => {
  render(
    <MemoryRouter initialEntries={["/dashboard/admin"]}>
      <Workspace
        workspace="Admin"
        tabs={adminTabs}
        active=""
        href={(id) => "/dashboard/admin" + (id ? "/" + id : "")}
        title="Platform overview"
        switchTo="/"
        switchLabel="View website"
      >
        <p>Admin content</p>
      </Workspace>
    </MemoryRouter>,
  );

  const trigger = screen.getByRole("button", {
    name: "Open workspace navigation",
  });
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("dialog")).toBeNull();

  fireEvent.click(trigger);

  const dialog = screen.getByRole("dialog", {
    name: "Admin workspace navigation",
  });
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  expect(document.body.style.overflow).toBe("hidden");
  expect(
    within(dialog).getByRole("button", { name: "Close navigation" }),
  ).toHaveFocus();

  fireEvent.keyDown(document, { key: "Escape" });

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.body.style.overflow).toBe("");
  expect(trigger).toHaveFocus();
});

test("choosing a navigation link closes the mobile drawer", () => {
  render(
    <MemoryRouter initialEntries={["/dashboard/admin"]}>
      <Workspace
        workspace="Admin"
        tabs={adminTabs}
        active=""
        href={(id) => "/dashboard/admin" + (id ? "/" + id : "")}
        title="Platform overview"
        switchTo="/"
        switchLabel="View website"
      >
        <p>Admin content</p>
      </Workspace>
    </MemoryRouter>,
  );

  fireEvent.click(
    screen.getByRole("button", { name: "Open workspace navigation" }),
  );
  const dialog = screen.getByRole("dialog", {
    name: "Admin workspace navigation",
  });
  fireEvent.click(within(dialog).getByRole("link", { name: "Payments" }));

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.body.style.overflow).toBe("");
});

test("account dock renders identity, role badges and signs out", async () => {
  const logOut = vi.fn().mockResolvedValue(undefined);
  const auth = {
    user: { displayName: "Maya Khan", email: "maya@example.test" },
    logOut,
  } as unknown as AuthContextType;

  render(
    <MemoryRouter initialEntries={["/dashboard/owner"]}>
      <Routes>
        <Route
          path="/dashboard/owner"
          element={
            <AuthContext.Provider value={auth}>
              <Workspace
                workspace="Owner"
                tabs={ownerTabs}
                active="overview"
                href={(id) => "?view=" + id}
                title="Overview"
                switchTo="/dashboard/member"
                switchLabel="Tenant dashboard"
                sidebarFooter={<span>Approved owner</span>}
              >
                <p>Owner content</p>
              </Workspace>
            </AuthContext.Provider>
          }
        />
        <Route path="/login" element={<p>Login screen</p>} />
      </Routes>
    </MemoryRouter>,
  );

  expect(screen.getByText("Maya Khan")).toBeInTheDocument();
  expect(screen.getByText("maya@example.test")).toBeInTheDocument();
  expect(screen.getByText("Approved owner")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Tenant dashboard" })).toHaveAttribute(
    "href",
    "/dashboard/member",
  );

  fireEvent.click(screen.getByRole("button", { name: "Log out" }));

  expect(logOut).toHaveBeenCalledTimes(1);
  expect(await screen.findByText("Login screen")).toBeInTheDocument();
});
