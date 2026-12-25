import { beforeEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import SavedApartments from "../pages/Apartments/SavedApartments";
import { setFavorite } from "../hooks/useFavorite";

const get = vi.hoisted(() => vi.fn());
vi.mock("../api", () => ({ publicApi: { get } }));
const id = "0123456789abcdef01234567";
const data = { _id: id, apartmentNo: "A-101", rent: 850, leased: false };

beforeEach(() => {
  get.mockReset();
  localStorage.clear();
  setFavorite(id, true);
});

function show() {
  render(<MemoryRouter initialEntries={["/saved-apartments"]}><SavedApartments /></MemoryRouter>);
}

test("removal and undo update storage without refetching the listing", async () => {
  get.mockResolvedValue({ data });
  show();
  fireEvent.click(await screen.findByLabelText("Remove apartment A-101"));
  expect(localStorage.getItem("suitlease:favorite:" + id)).toBeNull();
  expect(screen.getByText("No saved apartments yet")).toBeVisible();
  fireEvent.click(screen.getByText("Undo"));
  expect(await screen.findByLabelText("View details for A-101")).toHaveAttribute("href", "/apartment/" + id);
  expect(localStorage.getItem("suitlease:favorite:" + id)).toEqual("1");
  expect(get).toHaveBeenCalledOnce();
});

test("a network failure keeps the saved ID and supports retry", async () => {
  get.mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ data });
  show();
  fireEvent.click(await screen.findByText("Retry"));
  expect(await screen.findByText("Apartment A-101")).toBeVisible();
  expect(localStorage.getItem("suitlease:favorite:" + id)).toEqual("1");
});

test("a rented apartment stays saved with its details link", async () => {
  get.mockResolvedValue({ data: { ...data, leased: true } });
  show();
  expect(await screen.findByText("Rented")).toBeVisible();
  expect(screen.getByLabelText("View details for A-101")).toHaveAttribute("href", "/apartment/" + id);
  expect(localStorage.getItem("suitlease:favorite:" + id)).toBe("1");
});

test("an unpublished listing can be removed explicitly", async () => {
  get.mockRejectedValue({ isAxiosError: true, response: { status: 404 } });
  show();
  fireEvent.click(await screen.findByText("Remove from saved"));
  expect(screen.getByText("No saved apartments yet")).toBeVisible();
});
