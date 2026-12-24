import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { useState } from "react";
import { isAxiosError } from "axios";
import { api } from "../../api";

interface Invoice {
  clientSecret: string;
  amount: number;
}

export default function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();
  const [invoice, setInvoice] = useState<Invoice>();
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [processing, setProcessing] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stripe || !elements || processing || complete) return;
    setProcessing(true);
    setError("");
    try {
      if (!invoice) {
        const { data } = await api.post<Invoice>("/create-payment-intent", {});
        if (!Number.isSafeInteger(data.amount) || data.amount <= 0 || !data.clientSecret) {
          throw new Error("Invalid invoice");
        }
        setInvoice(data);
        return;
      }
      const card = elements.getElement(CardElement);
      if (!card) return setError("Card input unavailable. Reload to try again.");
      const result = await stripe.confirmCardPayment(invoice.clientSecret, {
        payment_method: { card },
      });
      if (result.error) setError(result.error.message || "Payment failed.");
      else if (result.paymentIntent.status === "succeeded") setComplete(true);
      else setError("Payment pending. Check payment history before retrying.");
    } catch (err) {
      setError(isAxiosError(err) && err.response?.status === 409
        ? "No payable invoice. Check your agreement and payment history."
        : invoice ? "Unable to confirm payment. Check your history before retrying."
        : "Unable to load rent. Please try again later.");
    } finally {
      setProcessing(false);
    }
  }

  if (complete) return <p role="status">Payment successful. History may take a moment to update.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      {invoice && <CardElement options={{ style: { base: { fontSize: "16px" } } }} />}
      <button disabled={!stripe || !elements || processing} className="btn btn-primary">
        {processing ? "Processing..." : invoice ? "Pay USD " + (invoice.amount / 100).toFixed(2) : "Review rent"}
      </button>
      {error && <p role="alert" className="text-red-500">{error}</p>}
    </form>
  );
}
