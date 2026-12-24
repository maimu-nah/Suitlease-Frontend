import { beforeEach, expect, test, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CheckoutForm from "../pages/DashBoard/CheckoutForm";

const { post, confirmCardPayment, getElement } = vi.hoisted(() => ({
  post: vi.fn(), confirmCardPayment: vi.fn(), getElement: vi.fn(),
}));

vi.mock("../api", () => ({ api: { post } }));
vi.mock("@stripe/react-stripe-js", () => ({
  CardElement: () => <div>Card input</div>,
  useStripe: () => ({ confirmCardPayment }),
  useElements: () => ({ getElement }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  post.mockResolvedValue({ data: { amount: 12345, clientSecret: "secret" } });
});

test("reviews the server price and confirms with the mounted card exactly once", async () => {
  const card = { mounted: true };
  getElement.mockReturnValue(card);
  confirmCardPayment.mockResolvedValue({ paymentIntent: { status: "succeeded" } });
  render(<CheckoutForm />);
  fireEvent.click(screen.getByText("Review rent"));
  const pay = await screen.findByText("Pay USD 123.45");
  expect(post).toHaveBeenCalledWith("/create-payment-intent", {});
  expect(confirmCardPayment).not.toHaveBeenCalled();
  fireEvent.click(pay);
  await screen.findByText(/Payment successful/);
  expect(confirmCardPayment).toHaveBeenCalledWith("secret", { payment_method: { card } });
  expect(confirmCardPayment).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button")).toBeNull();
});

test("refuses a malformed invoice", async () => {
  post.mockResolvedValue({ data: { amount: -1, clientSecret: "secret" } });
  render(<CheckoutForm />);
  fireEvent.click(screen.getByRole("button"));
  await screen.findByRole("alert");
  expect(confirmCardPayment).not.toHaveBeenCalled();
  expect(screen.queryByText("Card input")).toBeNull();
});

test("shows Stripe errors and keeps the invoice for retries", async () => {
  getElement.mockReturnValue({});
  confirmCardPayment.mockResolvedValue({ error: { message: "Card declined" } });
  render(<CheckoutForm />);
  fireEvent.click(screen.getByRole("button"));
  fireEvent.click(await screen.findByText("Pay USD 123.45"));
  await screen.findByText("Card declined");
  expect(screen.getByRole("button")).toBeEnabled();
  expect(post).toHaveBeenCalledTimes(1);
});
