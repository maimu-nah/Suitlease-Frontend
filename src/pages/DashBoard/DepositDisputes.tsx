import { useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiClock, FiDollarSign, FiInbox, FiRefreshCw, FiShield } from "react-icons/fi";
import { api } from "../../api";
import { SkeletonCard, SkeletonStatus } from "../../Components/Skeleton";
import { panelStyle } from "./Workspace";

type Dispute = {
  _id: string;
  apartmentNo: string;
  reason?: string;
  deposit: { amount: number; version: string };
};

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function DepositDisputes() {
  const [items, setItems] = useState<Dispute[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [revision, refresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setItems(undefined);
    api
      .get<Dispute[]>("/admin/deposit-disputes", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setItems(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Unable to load deposit disputes.");
      });
    return () => controller.abort();
  }, [revision]);

  async function authorize(item: Dispute, reason: FormDataEntryValue | null) {
    setBusy(item._id);
    setError("");
    try {
      await api.post("/admin/deposit-disputes/" + item._id, { version: item.deposit.version, reason });
      setItems((current) => current?.filter((row) => row._id !== item._id));
    } catch {
      setError("The refund authorization could not be saved. Refresh and try again.");
    } finally {
      setBusy("");
    }
  }

  if (!items && !error) {
    return (
      <SkeletonStatus label="Loading deposit disputes…" className="space-y-4">
        <div className={panelStyle}>
          <div className="flex items-start gap-4">
            <div className="size-11 rounded-2xl bg-brand-navy/6 motion-safe:animate-pulse" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-5 w-56 rounded-lg bg-brand-navy/6 motion-safe:animate-pulse" />
              <div className="h-3 w-80 max-w-full rounded-lg bg-brand-navy/6 motion-safe:animate-pulse" />
            </div>
          </div>
        </div>
        <SkeletonCard lines={3} />
      </SkeletonStatus>
    );
  }

  if (error && !items) {
    return (
      <div role="alert" className={panelStyle + " text-center"}>
        <FiAlertCircle aria-hidden className="mx-auto mb-3 size-12 rounded-2xl bg-rose-50 p-3 text-rose-700" />
        <p className="font-semibold">Unable to load deposit disputes.</p>
        <p className="mt-1 text-sm text-brand-muted">Check your connection and try again.</p>
        <button
          type="button"
          onClick={() => refresh((n) => n + 1)}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-ink"
        >
          <FiRefreshCw aria-hidden /> Try again
        </button>
      </div>
    );
  }

  return (
    <section className={panelStyle}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-peach text-brand-rust">
            <FiShield aria-hidden size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-brand-muted">Finance review</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight">Security deposit disputes</h2>
            <p className="mt-1 text-sm text-brand-muted">
              Review deductions raised by owners and authorize a full refund when needed.
            </p>
          </div>
        </div>
        <span className={"rounded-full px-3 py-1 text-sm font-semibold " + (items?.length ? "bg-brand-peach text-brand-rust" : "bg-emerald-50 text-emerald-800")}>
          {items?.length || 0} open
        </span>
      </div>

      {error && (
        <p role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <FiAlertCircle aria-hidden className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {!items?.length ? (
        <div className="mt-6 rounded-2xl border border-dashed border-brand-line bg-brand-ivory/50 px-6 py-10 text-center">
          <FiInbox aria-hidden className="mx-auto mb-3 size-12 rounded-2xl bg-white p-3 text-brand-muted" />
          <p className="font-semibold">No refunds need admin review</p>
          <p className="mt-1 text-sm text-brand-muted">New deposit disputes will appear here when an owner proposes deductions.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {items.map((item) => {
            const saving = busy === item._id;
            return (
              <article key={item._id} className="rounded-2xl border border-brand-line bg-brand-ivory/30 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-lg text-brand-navy">Apartment {item.apartmentNo}</strong>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                        <FiClock aria-hidden /> Needs review
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-brand-muted">
                      <span className="font-medium text-brand-navy">Owner reason:</span> {item.reason || "No reason provided."}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-brand-line bg-white px-4 py-3 text-right">
                    <p className="flex items-center justify-end gap-1.5 text-xs font-semibold uppercase tracking-[.14em] text-brand-muted">
                      <FiDollarSign aria-hidden className="text-brand-rust" /> Deposit held
                    </p>
                    <p className="mt-1 text-xl font-bold tabular-nums text-brand-navy">{money.format(item.deposit.amount)}</p>
                  </div>
                </div>
                <form
                  className="mt-5 grid gap-3 border-t border-brand-line pt-5 lg:grid-cols-[1fr_auto] lg:items-end"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const reason = new FormData(event.currentTarget).get("reason");
                    void authorize(item, reason);
                  }}
                >
                  <label className="grid gap-1.5 text-sm font-medium text-brand-navy">
                    Admin reason
                    <textarea
                      name="reason"
                      rows={2}
                      maxLength={200}
                      placeholder="Explain why the full refund is being authorized…"
                      className="min-w-0 rounded-xl border border-brand-line bg-white px-4 py-3 text-sm font-normal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
                    />
                  </label>
                  <button
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-navy px-5 py-3 text-sm font-medium text-white transition hover:bg-brand-ink disabled:opacity-50"
                  >
                    <FiCheckCircle aria-hidden className={saving ? "motion-safe:animate-pulse" : ""} />
                    {saving ? "Saving…" : "Authorize full refund"}
                  </button>
                </form>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
