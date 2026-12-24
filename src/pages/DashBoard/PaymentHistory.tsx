import { useEffect, useState } from "react";
import useAuth from "../../hooks/useAuth";
import { api } from "../../api";
import { Payment } from "../../types";

const PaymentHistory = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);

  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    const controller = new AbortController();
    setState("loading");
    api.get<Payment[]>("/api/payments", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setPayments(data);
        setState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("failed");
      });
    return () => controller.abort();
  }, [user?.uid]);

  if (state === "loading") return <p>Loading payments...</p>;
  if (state === "failed") return <p role="alert">Could not load payments.</p>;

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">Payment History</h2>
      <div className="overflow-x-auto">
        <table className="table w-full border">
          <thead>
            <tr className="bg-gray-200 text-sm text-left">
              <th>#</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Billing month</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment, i) => (
              <tr key={payment._id}>
                <td>{i + 1}</td>
                <td>{new Date(payment.date).toLocaleString()}</td>
                <td>${Number(payment.amount).toFixed(2)}</td>
                <td>{payment.invoiceId?.slice(-7) || "Unavailable"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {payments.length === 0 && (
          <p className="text-center text-gray-500 mt-4">No payment history found.</p>
        )}
      </div>
    </div>
  );
};

export default PaymentHistory;

