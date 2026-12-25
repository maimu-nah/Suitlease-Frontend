import { expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import OwnerRequest from "../pages/OwnerRequest";

const { get, post, account } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  account: { role: "user", loading: false },
}));
vi.mock("../hooks/useAuth", () => ({
  default: () => ({ user: { uid: "example", email: "owner@example.org" } }),
}));
vi.mock("../hooks/useUserInfo", () => ({ default: () => account }));
vi.mock("../api", () => ({ api: { get, post } }));

test("an owner submits a property and an administrator reviews it", async () => {
  const body = { property: "Oak House", area: "Central", units: 1 };
  const request = {
    ...body,
    reference: "demo",
    pending: true,
    email: "owner@example.org",
  };
  get
    .mockResolvedValueOnce({ data: null })
    .mockResolvedValueOnce({ data: [request] })
    .mockResolvedValueOnce({ data: [] });
  post
    .mockResolvedValueOnce({ data: request })
    .mockResolvedValueOnce({ data: null });
  const view = render(<MemoryRouter><OwnerRequest /></MemoryRouter>);
  fireEvent.change(await screen.findByLabelText("Property name"), {
    target: { value: body.property },
  });
  fireEvent.change(screen.getByLabelText("Neighborhood and city"), {
    target: { value: body.area },
  });
  fireEvent.click(screen.getByText("Submit for review"));
  await screen.findByText(/Waiting for review/);
  expect(post).toHaveBeenCalledWith("/listing-requests", body);
  expect(screen.queryByText("Submit for review")).toBeNull();
  account.role = "admin";
  view.rerender(<MemoryRouter><OwnerRequest /></MemoryRouter>);
  fireEvent.click(await screen.findByText("Mark reviewed"));
  await screen.findByText("No pending requests.");
  expect(post).toHaveBeenCalledWith("/listing-requests/review", {
    reference: "demo",
  });
});
