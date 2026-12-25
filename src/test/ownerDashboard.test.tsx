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
  expect(screen.getByText(lease.email).getAttribute("href")).toBe(
    "mailto:" + lease.email,
  );
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "missing" },
  });
  expect(screen.queryByText(lease.email)).toBeNull();
  fireEvent.click(screen.getByText("Clear filters"));
  expect(screen.getByText(lease.email)).toBeTruthy();
  confirm.mockRestore();
});

test("owner compares applicants, checks availability and confirms through the owner route", async () => {
  const units = [
    { apartmentNo: "A", name: "Linden", rent: 900 },
    { apartmentNo: "B", published: false },
    { apartmentNo: "C", leased: true },
    { apartmentNo: "D", rent: 1200 },
  ];
  let records = ["A", "A", "B", "C", "D"].map((apartmentNo, i) => ({
    _id: String(i),
    apartmentNo,
    rent: 900,
    email: "person" + i + "@example.test",
  }));
  get.mockImplementation(async (path) => ({
    data:
      path === "/portfolio"
        ? { units, buildings: [] }
        : { records, months: ["2026-12"], receipts: [] },
  }));
  post.mockReset().mockImplementation(async () => {
    records = records.filter((item) => item.apartmentNo !== "A");
  });
  render(
    <MemoryRouter initialEntries={["/dashboard/owner?view=requests"]}>
      <OwnerDashboard role="user" />
    </MemoryRouter>,
  );
  expect(await screen.findByText("Offline")).toBeDisabled();
  expect(screen.getByText("Occupied")).toBeDisabled();
  expect(screen.getByText("Rent changed")).toBeDisabled();
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "person0" },
  });
  fireEvent.click(screen.getByText("2 applicants"));
  expect(screen.getAllByRole("article")).toHaveLength(2);
  fireEvent.click(screen.getAllByText("Approve")[0]);
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Confirm approval"));
  await screen.findByText("Agreement approved.");
  expect(post).toHaveBeenCalledWith("/owner/agreements/0", { accepted: true });
  await screen.findByText("Offline");
  expect(screen.queryByText("person1@example.test")).toBeNull();
});
test("income filters by billing month even when rent arrives late", async () => {
  get.mockResolvedValue({
    data: {
      months: [
        "2026-07",
        "2026-08",
        "2026-09",
        "2026-10",
        "2026-11",
        "2026-12",
      ],
      records: [
        {
          _id: "active",
          accepted: true,
          name: "Taylor",
          email: "tenant@example.test",
          rent: 1250,
          apartmentNo: "A-1",
        },
      ],
      receipts: [
        {
          invoiceId: "active-2026-12",
          amount: 1250,
          date: "2026-12-09T00:00:00Z",
        },
        {
          invoiceId: "old-2026-11",
          amount: 950.25,
          date: "2026-12-01T00:00:00Z",
        },
      ],
    },
  });
  render(
    <MemoryRouter initialEntries={["/dashboard/owner?view=income"]}>
      <OwnerDashboard role="user" />
    </MemoryRouter>,
  );
  await screen.findByText("1 of 1 active leases paid");
  expect(screen.getAllByText(/\$2,200\.25/).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: /Nov 2026 rent/ }));
  expect(screen.getByLabelText("Billing month")).toHaveValue("2026-11");
  expect(screen.queryByText("Apartment A-1")).toBeNull();
  fireEvent.click(screen.getByText("Past lease"));
  expect(screen.getByText("old-2026-11")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Search rent receipts"), {
    target: { value: "Taylor" },
  });
  fireEvent.click(screen.getByText("Clear filters"));
  expect(screen.getByText("Apartment A-1")).toBeVisible();
});
