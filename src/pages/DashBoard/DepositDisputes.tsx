import { useEffect, useState } from "react";
import { api } from "../../api";

type Dispute = {
  _id: string;
  apartmentNo: string;
  reason?: string;
  deposit: { amount: number; version: string };
};

export default function DepositDisputes() {
  const [items, setItems] = useState<Dispute[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get<Dispute[]>("/admin/deposit-disputes", { signal: controller.signal })
      .then(({ data }) => setItems(data))
      .catch(() => {
        if (!controller.signal.aborted) setError("Unable to load deposit disputes.");
      });
    return () => controller.abort();
  }, [revision]);

  async function authorize(item: Dispute, reason: FormDataEntryValue | null) {
    setBusy(true);
    setError("");
    try {
      await api.post("/admin/deposit-disputes/" + item._id, { version: item.deposit.version, reason });
      setItems(previous => previous?.filter(row => row._id !== item._id));
    } catch {
      setError("Could not authorize the refund. Refresh the disputes and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="my-5 space-y-4 rounded-2xl border border-brand-line bg-white p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Deposit disputes</h2>
        <button className="text-sm font-semibold underline" onClick={() => {
          setError("");
          setItems(undefined);
          refresh(value => value + 1);
        }}>Refresh disputes</button>
      </header>
      {error && <p role="alert">{error}</p>}
      {!error && !items && <p role="status">Loading disputes...</p>}
      {items?.length === 0 && <p>No open deposit disputes.</p>}
      {items?.map(item => (
        <form key={item._id} className="space-y-3 border-t border-brand-line pt-4" onSubmit={event => {
          event.preventDefault();
          if (window.confirm("Authorize a full deposit refund? The owner will issue it separately.")) {
            void authorize(item, new FormData(event.currentTarget).get("reason"));
          }
        }}>
          <h3 className="font-semibold">Apartment {item.apartmentNo} · USD {item.deposit.amount.toFixed(2)}</h3>
          <p>{item.reason || "No reason recorded."}</p>
          <label className="block text-sm">Resolution notes
            <textarea name="reason" required minLength={2} maxLength={800} className="mt-1 block w-full rounded-lg border border-brand-line p-2" />
          </label>
          <button disabled={busy} className="rounded-lg bg-brand-navy px-4 py-2 text-sm text-white">Authorize full refund</button>
        </form>
      ))}
    </section>
  );
}
