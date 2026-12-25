import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import ManageCoupon from "../pages/DashBoard/ManageCoupon";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../api", () => ({ api }));

const original = { code: "HOME", discount: 5, description: "First move" };
beforeEach(() => {
  vi.resetAllMocks();
  api.get.mockResolvedValue({ data: [original] });
});

test("coupon preview, validation and refresh after creation", async () => {
  render(<ManageCoupon />);
  await screen.findByText("HOME");
  const code = screen.getByLabelText("Coupon code");
  const discount = screen.getByRole("spinbutton");
  const create = screen.getByRole("button", { name: "Create coupon" });
  fireEvent.change(code, { target: { value: "home" } });
  fireEvent.change(discount, { target: { value: "12" } });
  expect(create).toBeDisabled();
  expect(screen.getByText("12% off")).toBeVisible();
  fireEvent.change(code, { target: { value: " NEW " } });
  fireEvent.change(discount, { target: { value: "101" } });
  expect(create).toBeDisabled();
  fireEvent.change(discount, { target: { value: "12.5" } });
  const coupon = { code: "NEW", discount: 12.5 };
  api.post.mockResolvedValue({});
  api.get.mockResolvedValue({ data: [coupon, original] });
  fireEvent.click(create);
  await screen.findByText("Coupon created.");
  expect(api.post).toHaveBeenCalledWith("/coupons", coupon);
  expect(await screen.findByRole("heading", { name: "NEW" })).toBeVisible();
  fireEvent.change(screen.getByRole("searchbox"), { target: {value:"move"} });
  expect(screen.queryByText("NEW")).toBeNull();
  expect(screen.getByText("HOME")).toBeVisible();
});

test("failed creation keeps the draft", async () => {
  api.post.mockRejectedValue(new Error("offline"));
  render(<ManageCoupon />);
  await screen.findByText("HOME");
  const code = screen.getByLabelText("Coupon code");
  fireEvent.change(code, {target:{value:"RENT"}});
  fireEvent.change(screen.getByRole("spinbutton"), {target:{value:"20"}});
  fireEvent.click(screen.getByRole("button", {name:"Create coupon"}));
  await screen.findByText(/Could not confirm creation/);
  expect(code).toHaveValue("RENT");
});
