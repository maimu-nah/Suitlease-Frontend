import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  FiArrowRight,
  FiCheckCircle,
  FiChevronDown,
  FiCreditCard,
  FiFileText,
  FiHome,
  FiRefreshCw,
} from "react-icons/fi";
import { api } from "../../api";
import type { Agreement, Payment, UserRole } from "../../types";

type Receipt = Pick<Payment, "invoiceId" | "date" | "amount">;
type Report = {
  activeId: string | null;
  month: string;
  agreements: Agreement[];
  payments: Receipt[];
};

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const month = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const period = (id: string) => id?.match(/-(\d{4}-(?:0[1-9]|1[0-2]))$/)?.[1];
const monthLabel = (value: string) =>
  month.format(new Date(value + "-01T00:00:00Z"));

function RentSummary({ report }: { report: Report }) {
  const active = report.agreements.find((a) => a._id === report.activeId);
  const receipt = report.payments.find(
    (p) => p.invoiceId === report.activeId + "-" + report.month,
  );
  return (
    <section className="relative isolate flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-3xl bg-brand-navy p-6 text-white sm:p-9">
      <img
        src="/buildings/Build2.jpg"
        alt=""
        className="absolute inset-0 -z-20 size-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-brand-ink via-brand-navy/95 to-brand-navy/70" />
      {active ? (
        <>
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-sm font-medium text-white/85">
              <FiCreditCard aria-hidden /> {monthLabel(report.month)} rent
            </h2>
            <p className="my-3 font-heading text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
              {usd.format(receipt?.amount ?? active.rent)}
            </p>
            <p className="flex items-center gap-2 text-sm wrap-anywhere">
              <FiHome className="shrink-0 text-brand-orange" aria-hidden />{" "}
              Apartment {active.apartmentNo}
            </p>
          </div>
          {receipt ? (
            <div className="sm:text-right">
              <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900">
                <FiCheckCircle aria-hidden /> Paid
              </p>
              <p className="mt-2 text-sm text-white/85">
                Received {date.format(new Date(receipt.date))}
              </p>
            </div>
          ) : (
            <div>
              <Link
                className="inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 font-semibold text-brand-navy hover:bg-brand-peach"
                to="/dashboard/member/payment"
              >
                Review &amp; pay rent <FiArrowRight aria-hidden />
              </Link>
              <p className="mt-2 text-sm text-white/85">
                No payment recorded this month.
              </p>
            </div>
          )}
        </>
      ) : (
        <>
          <div>
            <h2 className="text-2xl font-bold">No active lease</h2>
            <p className="mt-2 text-sm text-white/85">
              Rent checkout becomes available when your lease is approved.
            </p>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-navy"
            to="/agreements"
          >
            View agreements <FiArrowRight aria-hidden />
          </Link>
        </>
      )}
    </section>
  );
}

function Receipts({ report }: { report: Report }) {
  const [year, setYear] = useState("");
  const years = [
    ...new Set(
      report.payments
        .map((p) => period(p.invoiceId)?.slice(0, 4))
        .filter(Boolean),
    ),
  ]
    .sort()
    .reverse();
  const visible = report.payments.filter(
    (p) => !year || period(p.invoiceId)?.startsWith(year),
  );
  return (
    <section className="rounded-3xl border border-brand-line bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-line p-5 sm:px-8">
        <div>
          <h2 className="text-xl font-bold">Payment history</h2>
          {visible.length > 0 && (
            <p className="mt-1 text-sm text-brand-muted">
              {visible.length} {visible.length === 1 ? "payment" : "payments"} ·{" "}
              {usd.format(
                visible.reduce((sum, p) => sum + Number(p.amount), 0),
              )}{" "}
              total
            </p>
          )}
        </div>
        {years.length > 0 && (
          <select
            aria-label="Billing year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="rounded-xl border border-brand-line bg-white px-3 py-2 text-sm font-medium"
          >
            <option value="">All years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        )}
      </div>
      {!visible.length && (
        <div className="px-6 py-12 text-center">
          <FiFileText
            className="mx-auto mb-4 size-12 rounded-2xl bg-brand-peach p-3 text-brand-rust"
            aria-hidden
          />
          <h3 className="font-bold">No payments recorded yet</h3>
          <p className="mt-1 text-sm text-brand-muted">
            If you just paid, refresh to check for your receipt before trying
            again.
          </p>
        </div>
      )}
      <div className="divide-y divide-brand-line px-4 sm:px-8">
        {visible.map((payment, index) => {
          const billing = period(payment.invoiceId);
          const unit = report.agreements.find(
            (a) => a._id === payment.invoiceId?.slice(0, -8),
          );
          const paidAt = new Date(payment.date);
          return (
            <details className="group" key={payment.invoiceId || index}>
              <summary className="flex cursor-pointer list-none items-center gap-3 py-5 hover:text-brand-rust sm:gap-5 [&::-webkit-details-marker]:hidden">
                <FiFileText
                  className="hidden size-11 shrink-0 rounded-xl bg-brand-ivory p-3 text-brand-rust sm:block"
                  aria-hidden
                />
                <span className="min-w-0 flex-1">
                  <strong className="block font-heading">
                    {billing ? monthLabel(billing) : "Rent payment"}
                  </strong>
                  <span className="text-xs text-brand-muted sm:text-sm">
                    Paid {date.format(paidAt)}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">
                  {usd.format(payment.amount)}
                </span>
                <FiChevronDown
                  aria-hidden
                  className="shrink-0 transition-transform group-open:rotate-180"
                />
              </summary>
              <dl className="mb-5 grid gap-4 rounded-2xl bg-brand-ivory p-4 text-sm sm:grid-cols-2">
                {unit && (
                  <div>
                    <dt className="text-brand-muted">Apartment</dt>
                    <dd>{unit.apartmentNo}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-brand-muted">Payment time</dt>
                  <dd>{paidAt.toLocaleString()}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-brand-muted">Invoice reference</dt>
                  <dd className="select-all wrap-anywhere">
                    {payment.invoiceId || "Unavailable"}
                  </dd>
                </div>
              </dl>
            </details>
          );
        })}
      </div>
    </section>
  );
}

export default function PaymentHistory({ role }: { role: UserRole }) {
  const [report, setReport] = useState<Report>();
  const [failed, setFailed] = useState(false);
  const [revision, refresh] = useState(0);
  const admin = role === "admin";
  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    const request = admin
      ? api.get<Receipt[]>("/api/payments", config).then(({ data }) => ({
          payments: data,
          activeId: null,
          month: "",
          agreements: [],
        }))
      : api.get<Report>("/tenant/dashboard", config).then(({ data }) => data);
    request
      .then((data) => {
        if (!controller.signal.aborted) setReport(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [admin, revision]);

  return (
    <main className="min-h-[65dvh] bg-brand-ivory text-brand-navy">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-8 sm:py-12">
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Payments<span className="text-brand-orange">.</span>
          </h1>
          <button
            disabled={!report && !failed}
            onClick={() => {
              setReport(undefined);
              setFailed(false);
              refresh((n) => n + 1);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-brand-line bg-white px-4 py-2.5 text-sm font-medium hover:border-brand-rust disabled:opacity-50"
          >
            <FiRefreshCw aria-hidden /> Refresh
          </button>
        </header>
        {failed ? (
          <p role="alert">
            Could not load your payments. Select Refresh to try again.
          </p>
        ) : !report ? (
          <p role="status">Loading payments...</p>
        ) : (
          <>
            {!admin && <RentSummary report={report} />}
            {!admin && (
              <Link
                className="block font-semibold text-brand-rust hover:underline"
                to={
                  "/dashboard/" +
                  role +
                  (report.activeId ? "/history" : "/leases")
                }
              >
                {report.activeId
                  ? "Review monthly rent and overdue balances"
                  : "Review agreements and move-in costs"}
              </Link>
            )}
            <Receipts report={report} />
          </>
        )}
      </div>
    </main>
  );
}
