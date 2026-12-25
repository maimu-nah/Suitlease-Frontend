import { beforeEach, expect, test, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CheckoutForm from "../pages/DashBoard/CheckoutForm";

const { post, confirmCardPayment, getElement } = vi.hoisted(() => ({
  post: vi.fn(), confirmCardPayment: vi.fn(), getElement: vi.fn(),
}));

vi.mock("../api", () => ({ api: { post } }));
vi.mock("@stripe/react-stripe-js", () => ({
  CardElement: ({ onChange }: { onChange: (event: { complete: boolean }) => void }) =>
    <input aria-label="Card input" onChange={e => onChange({ complete: e.target.value === "valid" })} />,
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
  confirmCardPayment.mockResolvedValue({ paymentIntent: { id: "pi_demo", status: "succeeded" } });
  render(<CheckoutForm />);
  fireEvent.click(screen.getByText("Review rent"));
  const pay = await screen.findByText("Pay USD 123.45");
  expect(post).toHaveBeenCalledWith("/create-payment-intent", {});
  expect(confirmCardPayment).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Card input"), { target: { value: "partial" } });
  expect(pay).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Card input"), { target: { value: "valid" } });
  fireEvent.click(pay);
  await screen.findByText(/Payment successful/);
  await screen.findByText(/receipt is saved/);
  expect(post).toHaveBeenLastCalledWith("/payments/confirm", { intentId: "pi_demo" });
  expect(confirmCardPayment).toHaveBeenCalledWith("secret", { payment_method: { card } });
  expect(confirmCardPayment).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button")).toBeNull();
});

test("a receipt sync error does not offer another charge", async () => {
  getElement.mockReturnValue({});
  confirmCardPayment.mockResolvedValue({ paymentIntent: { id: "pi_demo", status: "succeeded" } });
  render(<CheckoutForm />);
  fireEvent.click(screen.getByRole("button"));
  fireEvent.change(await screen.findByLabelText("Card input"), { target: { value: "valid" } });
  post.mockResolvedValueOnce({ data: { amount: 12345, clientSecret: "secret" } }).mockRejectedValueOnce(new Error("offline"));
  fireEvent.click(screen.getByText("Pay USD 123.45"));
  await screen.findByText(/Do not pay again/);
  expect(screen.queryByRole("button")).toBeNull();
  expect(confirmCardPayment).toHaveBeenCalledTimes(1);
});

test("refuses a malformed invoice", async () => {
  post.mockResolvedValue({ data: { amount: -1, clientSecret: "secret" } });
  render(<CheckoutForm />);
  fireEvent.click(screen.getByRole("button"));
  await screen.findByRole("alert");
  expect(confirmCardPayment).not.toHaveBeenCalled();
  expect(screen.queryByLabelText("Card input")).toBeNull();
});

test("shows Stripe errors and keeps the invoice for retries", async () => {
  getElement.mockReturnValue({});
  confirmCardPayment.mockResolvedValue({ error: { message: "Card declined" } });
  render(<CheckoutForm />);
  fireEvent.click(screen.getByRole("button"));
  fireEvent.change(await screen.findByLabelText("Card input"), { target: { value: "valid" } });
  fireEvent.click(screen.getByText("Pay USD 123.45"));
  await screen.findByText("Card declined");
  expect(screen.getByRole("button")).toBeEnabled();
  expect(post).toHaveBeenCalledTimes(2);
});

test("checkout stops before charging a changed invoice", async () => {
  getElement.mockReturnValue({});
  render(<CheckoutForm />);
  fireEvent.click(screen.getByRole("button"));
  fireEvent.change(await screen.findByLabelText("Card input"), { target: { value: "valid" } });
  post.mockResolvedValueOnce({ data: { amount: 12345, clientSecret: "new" } });
  fireEvent.click(screen.getByText("Pay USD 123.45"));
  await screen.findByText(/Your invoice changed/);
  expect(confirmCardPayment).not.toHaveBeenCalled();
});
