import { beforeEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import SavedApartments from "../pages/Apartments/SavedApartments";
import FavoritesProvider from "../context/FavoritesProvider";

const get = vi.hoisted(() => vi.fn());
const account = vi.hoisted(() => ({
  uid: "first",
  get: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));
vi.mock("../hooks/useAuth", () => ({
  default: () => ({
    user: account.uid ? { uid: account.uid } : null,
    loading: false,
  }),
}));
vi.mock("../api", () => ({ publicApi: { get }, api: account }));
const id = "0123456789abcdef01234567";
const data = { _id: id, apartmentNo: "A-101", rent: 850, leased: false };

beforeEach(() => {
  get.mockReset();
  localStorage.clear();
  account.uid = "first";
  account.get.mockReset().mockResolvedValue({ data: [id] });
  account.put.mockReset().mockResolvedValue({});
  account.delete.mockReset().mockResolvedValue({});
});

function show() {
  return render(
    <FavoritesProvider>
      <MemoryRouter initialEntries={["/saved-apartments"]}>
        <SavedApartments />
      </MemoryRouter>
    </FavoritesProvider>,
  );
}

test("removal and undo update storage without refetching the listing", async () => {
  get.mockResolvedValue({ data });
  show();
  fireEvent.click(await screen.findByLabelText("Remove apartment A-101"));
  expect(account.delete).toHaveBeenCalledWith(
    "/favorites/" + id,
    expect.anything(),
  );
  expect(await screen.findByText("No saved apartments yet")).toBeVisible();
  fireEvent.click(screen.getByText("Undo"));
  expect(
    await screen.findByLabelText("View details for A-101"),
  ).toHaveAttribute("href", "/apartment/" + id);
  expect(account.put).toHaveBeenCalledWith(
    "/favorites/" + id,
    {},
    expect.anything(),
  );
  expect(get).toHaveBeenCalledOnce();
});

test("a network failure keeps the saved ID and supports retry", async () => {
  get.mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ data });
  show();
  fireEvent.click(await screen.findByText("Retry"));
  expect(await screen.findByText("Apartment A-101")).toBeVisible();
  expect(account.delete).not.toHaveBeenCalled();
});

test("a rented apartment stays saved with its details link", async () => {
  get.mockResolvedValue({ data: { ...data, leased: true } });
  show();
  expect(await screen.findByText("Rented")).toBeVisible();
  expect(screen.getByLabelText("View details for A-101")).toHaveAttribute(
    "href",
    "/apartment/" + id,
  );
  expect(account.delete).not.toHaveBeenCalled();
});

test("an unpublished listing can be removed explicitly", async () => {
  get.mockRejectedValue({ isAxiosError: true, response: { status: 404 } });
  show();
  fireEvent.click(await screen.findByText("Remove from saved"));
  expect(await screen.findByText("No saved apartments yet")).toBeVisible();
});

test("account switch and logout never display a previous user's saves or browser keys", async () => {
  localStorage.setItem("suitlease:favorite:" + id, "1");
  get.mockResolvedValue({ data });
  const { rerender } = show();
  await screen.findByLabelText("Remove apartment A-101");
  account.uid = "second";
  account.get.mockResolvedValue({ data: [] });
  const view = () => (
    <FavoritesProvider>
      <MemoryRouter>
        <SavedApartments />
      </MemoryRouter>
    </FavoritesProvider>
  );
  rerender(view());
  expect(screen.queryByLabelText("Remove apartment A-101")).toBeNull();
  await screen.findByText("No saved apartments yet");
  account.uid = "";
  rerender(view());
  await screen.findByText("No saved apartments yet");
  expect(account.get).toHaveBeenCalledTimes(2);
  expect(account.put).not.toHaveBeenCalled();
});

test("dashboard empty state has one browse action without a nested page or saved confirmation", async () => {
  account.get.mockResolvedValue({ data: [] });
  render(
    <FavoritesProvider>
      <MemoryRouter>
        <main>
          <SavedApartments embedded />
        </main>
      </MemoryRouter>
    </FavoritesProvider>,
  );
  expect(await screen.findByText("No saved apartments yet")).toBeVisible();
  expect(screen.getAllByRole("main")).toHaveLength(1);
  expect(screen.queryByText("Saved to your account.")).toBeNull();
  expect(
    screen.getByRole("link", { name: "Browse apartments" }),
  ).toHaveAttribute("href", "/apartments");
  expect(account.get).toHaveBeenCalledWith(
    "/favorites",
    expect.objectContaining({ expectedUid: "first" }),
  );
});
