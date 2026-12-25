import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { useState } from "react";
import { isAxiosError } from "axios";
import { FiLock, FiCheckCircle } from "react-icons/fi";
import { api } from "../../api";

interface Invoice {
  month?: string;
  depositCents?: number;
  clientSecret: string;
  amount: number;
}

export default function CheckoutForm({
  email,
  invoiceId,
}: {
  email?: string;
  invoiceId?: string;
}) {
  const target = invoiceId ? { invoiceId } : {};
  const stripe = useStripe();
  const elements = useElements();
  const [invoice, setInvoice] = useState<Invoice>();
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [cardReady, setCardReady] = useState(false);
  const [cardError, setCardError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !stripe ||
      !elements ||
      processing ||
      complete ||
      (invoice && !cardReady)
    )
      return;
    setProcessing(true);
    setError("");
    try {
      if (!invoice) {
        const { data } = await api.post<Invoice>(
          "/create-payment-intent",
          target,
        );
        if (
          !Number.isSafeInteger(data.amount) ||
          data.amount <= 0 ||
          !data.clientSecret
        ) {
          throw new Error("Invalid invoice");
        }
        setInvoice(data);
        return;
      }
      const card = elements.getElement(CardElement);
      if (!card)
        return setError("Card input unavailable. Reload to try again.");
      // A lease may end or roll into a new billing month while this tab is open.
      const { data: current } = await api.post<Invoice>(
        "/create-payment-intent",
        target,
      );
      if (
        current.clientSecret !== invoice.clientSecret ||
        current.amount !== invoice.amount
      ) {
        setInvoice(undefined);
        setCardReady(false);
        setError("Your invoice changed. Review the latest rent before paying.");
        return;
      }
      const result = await stripe.confirmCardPayment(invoice.clientSecret, {
        payment_method: { card },
      });
      if (result.error) setError(result.error.message || "Payment failed.");
      else if (result.paymentIntent.status === "succeeded") {
        setComplete(true);
        try {
          await api.post("/payments/confirm", {
            intentId: result.paymentIntent.id,
          });
          setRecorded(true);
        } catch {
          // A failed receipt sync must never invite a second card payment.
          setRecorded(false);
        }
      } else
        setError("Payment pending. Check payment history before retrying.");
    } catch (err) {
      setError(
        isAxiosError(err) && err.response?.status === 409
          ? "No payable invoice. Check your agreement and payment history."
          : invoice
            ? "Unable to confirm payment. Check your history before retrying."
            : "Unable to load rent. Please try again later.",
      );
    } finally {
      setProcessing(false);
    }
  }

  const total =
    invoice &&
    (invoice.amount / 100).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });
  if (complete)
    return (
      <div
        role="status"
        className="rounded-2xl border border-brand-line bg-white p-8 text-center"
      >
        <FiCheckCircle
          className="mx-auto mb-3 size-10 text-emerald-700"
          aria-hidden
        />
        <h2 className="text-xl font-bold">Payment successful</h2>
        <p className="mt-2 text-brand-muted">
          You paid {total}.{" "}
          {recorded
            ? "Your receipt is saved in payment history."
            : processing
              ? "Saving your receipt…"
              : "Receipt sync is pending. Open payment history to retry verification. Do not pay again."}
        </p>
      </div>
    );

  return (
    <form
      onSubmit={submit}
      className="@container overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm"
    >
      <div className="grid @3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="bg-brand-navy p-6 text-white @3xl:p-8">
          <h2 className="text-sm font-medium text-white/80">
            {invoice?.month || invoiceId?.slice(-7) || "Current month"} rent
          </h2>
          <p
            className="mt-2 text-3xl font-bold tracking-tight wrap-anywhere"
            aria-live="polite"
          >
            {total || "Rent summary"}
          </p>
          {!!invoice?.depositCents && (
            <p>
              Includes USD {(invoice.depositCents / 100).toFixed(2)} security
              deposit
            </p>
          )}
          {email && (
            <div className="mt-6 border-t border-white/20 pt-4">
              <p className="text-xs text-white/75">Tenant account</p>
              <p className="mt-1 text-sm font-medium wrap-anywhere">{email}</p>
            </div>
          )}
        </section>
        <section className="min-w-0 space-y-4 p-5 @3xl:p-8">
          <h2 className="text-xl font-bold">
            {invoice ? "Card details" : "Review your rent"}
          </h2>
          {invoice ? (
            <div>
              <p className="mb-2 text-sm text-brand-muted">
                Enter your card number, expiry date and security code.
              </p>
              <div className="rounded-xl border border-brand-line p-3 focus-within:ring-2 focus-within:ring-brand-navy">
                <CardElement
                  options={{
                    disabled: processing,
                    style: { base: { fontSize: "16px" } },
                  }}
                  onChange={(event) => {
                    setCardReady(event.complete && !event.error);
                    setCardError(event.error?.message || "");
                  }}
                  onBlur={() => {
                    if (!cardReady)
                      setCardError(
                        (previous) =>
                          previous || "Complete your card details to continue.",
                      );
                  }}
                />
              </div>
              {cardError && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {cardError}
                </p>
              )}
              {import.meta.env.DEV &&
                import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY?.startsWith(
                  "pk_test_",
                ) && (
                  <p className="mt-3 rounded-xl bg-brand-ivory p-3 text-sm text-brand-navy">
                    <strong>Stripe test mode.</strong> Use{" "}
                    <code className="select-all">4242 4242 4242 4242</code>, a
                    future expiry, and any three-digit CVC. Enter a postal code
                    if prompted. Do not use a real card.
                  </p>
                )}
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-brand-muted">
              Check the amount due before entering your card details. Reviewing
              your rent won’t charge your card.
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          <button
            disabled={
              !stripe || !elements || processing || (!!invoice && !cardReady)
            }
            className="w-full rounded-xl bg-brand-navy px-4 py-3 font-semibold text-white hover:bg-brand-ink disabled:cursor-not-allowed disabled:opacity-60"
          >
            {processing
              ? "Processing..."
              : invoice
                ? "Pay USD " + (invoice.amount / 100).toFixed(2)
                : "Review rent"}
          </button>
          <p className="flex items-center justify-center gap-2 text-xs text-brand-muted">
            <FiLock aria-hidden /> Payments processed by Stripe
          </p>
        </section>
      </div>
    </form>
  );
}
