import { expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import PropertyManager from "../pages/DashBoard/PropertyManager";

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../api", () => ({ api: { get, post } }));
const building = { _id: "building", name: "Oak House", address: "Dhaka" };
const details = {
  buildingId: "building",
  number: "4B",
  name: "Bright suite",
  rent: 1200,
  floor: 4,
  bedrooms: 1,
  bathrooms: 1,
  area: 800,
  lease: "12 months",
  amenities: ["Lift"],
  description: "Oak House",
  viewingsEnabled: true,
  images: ["/example.jpg"],
  revision: "v1",
};
const row = {
  _id: "unit",
  apartmentNo: "Oak-4B",
  published: false,
  management: { status: "pending", draft: details },
};

test("owner edits retain building identity and existing photos", async () => {
  get
    .mockResolvedValueOnce({ data: { buildings: [building], units: [row] } })
    .mockResolvedValueOnce({ data: details })
    .mockResolvedValueOnce({ data: { buildings: [building], units: [row] } });
  post.mockResolvedValueOnce({});
  render(
    <MemoryRouter>
      <PropertyManager />
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByText("Edit"));
  fireEvent.change(await screen.findByLabelText(/Monthly rent/), {
    target: { value: "1350" },
  });
  fireEvent.click(screen.getByText("Submit for review"));
  await waitFor(() =>
    expect(post).toHaveBeenCalledWith(
      "/portfolio/units",
      expect.objectContaining({
        rent: 1350,
        revision: "v1",
        id: "unit",
        number: "4B",
        buildingId: "building",
        images: undefined,
      }),
    ),
  );
  await screen.findByText(/Submitted for review/);
});

test("admin approval sends the reviewed revision", async () => {
  const mounted = vi.fn();
  function Audit() {
    mounted();
    return null;
  }
  const queue = { pending: [row], owners: [], unassigned: [] };
  get
    .mockResolvedValueOnce({ data: queue })
    .mockResolvedValueOnce({ data: details })
    .mockResolvedValueOnce({ data: { ...queue, pending: [] } });
  post.mockResolvedValueOnce({});
  render(
    <MemoryRouter>
      <PropertyManager admin>
        <Audit />
      </PropertyManager>
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByText("Review"));
  const approve = await screen.findByText("Approve and publish");
  mounted.mockClear();
  fireEvent.click(approve);
  await screen.findByText("Listing published.");
  expect(mounted).toHaveBeenCalled();
  expect(post).toHaveBeenCalledWith("/property-review/decide", {
    id: "unit",
    revision: "v1",
    approve: true,
    note: "",
  });
});

test("admin filters rented apartments and assigns the selected apartment to an approved owner", async () => {
  const queue = {
    pending: [],
    rented: [
      { _id: "rented", apartmentNo: "A-2", name: "Elm House", rent: 800 },
    ],
    unassigned: [
      { _id: "vacant", apartmentNo: "B-3", name: "Oak House", rent: 900 },
    ],
    owners: [
      { email: "owner@example.test", ownership: { reference: "owner-ref" } },
    ],
  };
  get
    .mockResolvedValueOnce({ data: queue })
    .mockResolvedValueOnce({ data: { ...queue, unassigned: [] } });
  post.mockResolvedValueOnce({});
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  render(
    <MemoryRouter>
      <PropertyManager admin />
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByRole("button", { name: /Rented/ }));
  expect(screen.getByText("Elm House")).toBeVisible();
  expect(screen.queryByText("Review")).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Oak" } });
  expect(screen.getByText("No matching apartments")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Unassigned/ }));
  fireEvent.click(screen.getByText("Assign owner"));
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: "owner-ref" },
  });
  fireEvent.click(screen.getByText("Assign apartment"));
  await screen.findByText("Apartment assigned.");
  expect(post).toHaveBeenCalledWith("/property-review/assign", {
    id: "vacant",
    reference: "owner-ref",
  });
  confirm.mockRestore();
});
