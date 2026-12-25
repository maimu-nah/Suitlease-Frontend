import { test, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { Overview, Directory } from "../pages/DashBoard/AdminDashboard";
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../api", () => ({ api: { get } }));

test("admin overview links receipts to the correct UTC month and totals the four queues", async () => {
  get.mockImplementation(async (path) => ({
    data:
      path === "/admin/summary"
        ? {
            accounts: 10,
            members: 4,
            owners: 2,
            apartments: 7,
            approvals: 2,
            listings: 3,
            requests: 1,
            inquiries: 1,
            months: [{ month: "2026-12", amount: 1700, count: 2 }],
          }
        : { items: [] },
  }));
  render(
    <MemoryRouter>
      <Overview />
    </MemoryRouter>,
  );
  await screen.findByText("7 open");
  expect(screen.getByRole("link", {name:/Published listings/}).getAttribute("href")).toBe("/apartments");
  expect(
    screen
      .getByRole("link", { name: /Dec 2026.*2 payments/ })
      .getAttribute("href"),
  ).toBe("/dashboard/admin/payments?month=2026-12");
  expect(
    screen.getByRole("link", { name: /Owner approvals/ }).getAttribute("href"),
  ).toBe("/dashboard/admin/owners");
});
test("directory filters by account type and resets pagination", async () => {
  get.mockClear();
  get.mockResolvedValue({ data: { total: 0, pages: 0, items: [] } });
  render(
    <MemoryRouter initialEntries={["/dashboard/admin/members?page=2"]}>
      <Directory />
    </MemoryRouter>,
  );
  await screen.findByText("0 accounts");
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "sam+test" },
  });
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: "owner" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() =>
    expect(get).toHaveBeenCalledWith(
      "/admin/accounts?role=owner&q=sam%2Btest",
      expect.anything(),
    ),
  );
});
