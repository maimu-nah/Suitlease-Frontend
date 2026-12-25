import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  FiArrowUpRight,
  FiGrid,
  FiHome,
  FiUsers,
  FiFileText,
  FiDollarSign,
  FiRefreshCw,
  FiArrowRight,
} from "react-icons/fi";
import { isAxiosError } from "axios";
import BrandLogo from "../../Components/BrandLogo";
import { api } from "../../api";
import { price } from "../Apartments/listing";

const PropertyManager = lazy(() => import("./PropertyManager"));
const views = [
  ["overview", "Overview", FiGrid],
  ["properties", "Properties", FiHome],
  ["tenants", "Tenants", FiUsers],
  ["requests", "Agreement requests", FiFileText],
  ["income", "Rental income", FiDollarSign],
] as const;
type Agreement = {
  _id: string;
  name?: string;
  email: string;
  apartmentNo: string | number;
  rent: number;
  accepted?: boolean;
  createdAt?: string;
  processedAt?: string;
};
type Receipt = { invoiceId: string; amount: number; date: string };
type Summary = { months: string[]; records: Agreement[]; receipts: Receipt[] };
type Portfolio = {
  buildings: unknown[];
  units: { apartmentNo: string | number; published?: boolean }[];
};
const panel =
  "min-w-0 rounded-2xl border border-brand-line bg-white p-5 shadow-sm shadow-brand-navy/5 sm:p-6";
const primary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-navy px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-ink disabled:opacity-50";
const muted = "text-sm text-brand-muted";
const heading = "text-xl font-bold tracking-tight";
const date = (s?: string) =>
  s
    ? new Date(s).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";
const month = (s: string) =>
  new Date(s + "-01T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export default function OwnerDashboard({ role }: { role: string }) {
  const [params] = useSearchParams();
  const [view, title] =
    views.find(([id]) => id === params.get("view")) || views[0];
  const [revision, refresh] = useState(0);
  return (
    <main className="min-h-dvh bg-brand-ivory text-brand-navy">
      <div className="mx-auto max-w-[1560px] px-4 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-3 border-b border-brand-line py-5">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link
            className="inline-flex items-center gap-2 text-sm font-medium hover:text-brand-rust"
            to={"/dashboard/" + role}
          >
            Tenant dashboard <FiArrowUpRight />
          </Link>
        </header>
        <div className="grid items-start gap-6 py-5 lg:grid-cols-[235px_minmax(0,1fr)] lg:gap-9 lg:py-9">
          <nav
            className="min-w-0 rounded-2xl border border-brand-line bg-white p-2 lg:sticky lg:top-6 lg:p-4"
            aria-label="Owner dashboard"
          >
            <p className="hidden px-3 pt-3 pb-5 text-xs font-semibold uppercase tracking-[.18em] text-brand-rust lg:block">
              Owner workspace
            </p>
            <div className="flex gap-1 overflow-x-auto lg:flex-col">
              {views.map(([id, name, Icon]) => (
                <Link
                  key={id}
                  to={"?view=" + id}
                  aria-current={view === id ? "page" : undefined}
                  className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-3.5 text-sm font-medium hover:bg-brand-ivory aria-[current=page]:bg-brand-navy aria-[current=page]:text-white aria-[current=page]:hover:bg-brand-navy"
                >
                  <Icon
                    size={18}
                    className={view === id ? "text-brand-orange" : ""}
                  />
                  {name}
                </Link>
              ))}
            </div>
          </nav>
          <div className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[.16em] text-brand-rust">
                  Property owner
                </p>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {title}
                </h1>
              </div>
              {view !== "properties" && (
                <div className="flex items-center gap-3">
                  <button
                    aria-label="Refresh dashboard"
                    title="Refresh dashboard"
                    className="rounded-full border border-brand-line bg-white p-3"
                    onClick={() => refresh((n) => n + 1)}
                  >
                    <FiRefreshCw />
                  </button>
                  <Link className={primary} to="?view=properties">
                    Manage properties <FiArrowRight />
                  </Link>
                </div>
              )}
            </div>
            {view === "properties" ? (
              <div className={panel}>
                <Suspense fallback="Loading properties…">
                  <PropertyManager />
                </Suspense>
              </div>
            ) : (
              <Report key={view + revision} view={view} />
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function Report({ view }: { view: string }) {
  const [data, setData] = useState<{
    summary: Summary;
    portfolio: Portfolio;
  }>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [revision, reload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    Promise.all([
      api.get<Summary>("/owner/dashboard", config),
      api.get<Portfolio>("/portfolio", config),
    ])
      .then(([summary, portfolio]) => {
        if (!controller.signal.aborted)
          setData({ summary: summary.data, portfolio: portfolio.data });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Could not load your dashboard. Refresh to check your access.",
          );
      });
    return () => controller.abort();
  }, [revision]);
  async function decide(record: Agreement, accepted: boolean) {
    if (
      !window.confirm(
        (accepted ? "Approve" : "Decline") +
          " the lease request from " +
          record.email +
          " for " +
          record.apartmentNo +
          " at " +
          price.format(record.rent) +
          " per month?",
      )
    )
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.post("/owner/agreements/" + record._id, { accepted });
      setNotice(accepted ? "Agreement approved." : "Request declined.");
      setData(undefined);
      reload((n) => n + 1);
    } catch (e) {
      setError(
        (isAxiosError(e) && e.response?.data?.message) ||
          "Could not update the request. Refresh to check its status.",
      );
    } finally {
      setBusy(false);
    }
  }
  const messages = (
    <>
      {error && (
        <p className="text-brand-rust" role="alert">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
    </>
  );
  if (!data)
    return (
      <>
        {messages}
        {!error && <p role="status">Loading your portfolio…</p>}
      </>
    );
  const {
    summary: { months, records, receipts },
    portfolio: { units, buildings },
  } = data;
  const leases = records.filter((r) => r.accepted === true);
  const requests = records.filter((r) => r.accepted !== true);
  const occupied = new Set(leases.map((r) => r.apartmentNo));
  const available = units.filter(
    (u) => u.published !== false && !occupied.has(u.apartmentNo),
  ).length;
  const offline = units.length - occupied.size - available;
  const percent = units.length
    ? Math.round((100 * occupied.size) / units.length)
    : 0;
  const monthly = leases.reduce((sum, r) => sum + Number(r.rent || 0), 0);
  const totals = months.map((m) =>
    receipts
      .filter((r) => r.invoiceId.endsWith("-" + m))
      .reduce((sum, r) => sum + Number(r.amount), 0),
  );
  const current = months[months.length - 1];
  const collected = totals[totals.length - 1] || 0;
  const paid = new Set(receipts.map((r) => r.invoiceId));
  const overview = view === "overview";
  const tenants = view === "tenants";
  const people = tenants ? leases : requests;
  const filtered = overview
    ? people.slice(0, 4)
    : people.filter((r) =>
        [r.email, r.name, r.apartmentNo]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      );
  const stats = [
    [
      "Apartments",
      units.length,
      buildings.length + (buildings.length === 1 ? " registered building" : " registered buildings"),
      "properties",
      FiHome,
    ],
    [
      "Monthly rent",
      price.format(monthly),
      "Approved agreements",
      "tenants",
      FiUsers,
    ],
    [
      "Rent collected",
      price.format(collected),
      month(current) + " invoices",
      "income",
      FiDollarSign,
    ],
    [
      "Requests",
      requests.length,
      "Awaiting a decision",
      "requests",
      FiFileText,
    ],
  ] as const;
  return (
    <>
      {messages}
      {overview && (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {stats.map(([name, value, hint, id, Icon], i) => (
            <Link
              key={id}
              to={"?view=" + id}
              className={
                "min-w-0 rounded-2xl border p-4 transition hover:shadow-md sm:p-5 " +
                (i === 0
                  ? "border-brand-navy bg-brand-navy text-white"
                  : "border-brand-line bg-white")
              }
            >
              <div className="flex items-center justify-between gap-1 text-sm font-medium">
                {name}
                <Icon className="shrink-0 text-brand-orange" size={18} />
              </div>
              <strong className="mt-4 block font-heading text-2xl tracking-tight wrap-anywhere sm:text-3xl">
                {value}
              </strong>
              <p
                className={
                  "mt-1 text-xs " +
                  (i === 0 ? "text-white/80" : "text-brand-muted")
                }
              >
                {hint}
              </p>
            </Link>
          ))}
        </div>
      )}
      {(overview || view === "income") && (
        <div className={overview ? "grid gap-5 xl:grid-cols-[1.6fr_1fr]" : ""}>
          <section className={panel}>
            <h2 className={heading}>Rent collected</h2>
            <p className={muted}>By invoice month · Last six months · USD</p>
            <div className="mt-5 grid grid-cols-6 gap-1 sm:gap-3">
              {months.map((m, i) => (
                <div
                  key={m}
                  className="min-w-0 text-center"
                  title={month(m) + " · " + price.format(totals[i])}
                >
                  <div className="flex h-40 flex-col items-center justify-end border-b border-brand-line">
                    <span
                      className="mb-2 text-[10px] font-medium sm:text-xs"
                      aria-label={price.format(totals[i])}
                    >
                      {totals[i] >= 1000
                        ? new Intl.NumberFormat("en", {
                            notation: "compact",
                            currency: "USD",
                            style: "currency",
                          }).format(totals[i])
                        : price.format(totals[i])}
                    </span>
                    <div
                      className={
                        "w-3/5 max-w-12 rounded-t-lg " +
                        (m === current ? "bg-brand-orange" : "bg-brand-navy")
                      }
                      style={{
                        height: totals[i]
                          ? Math.max(3, (totals[i] / Math.max(...totals)) * 118)
                          : 0,
                      }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-brand-muted">
                    {month(m).slice(0, 3)}
                  </p>
                </div>
              ))}
            </div>
          </section>
          {overview && (
            <section className={panel}>
              <h2 className={heading}>Occupancy</h2>
              <div className="mt-5 flex flex-wrap items-center justify-around gap-5">
                <div
                  className="grid size-32 place-items-center rounded-full"
                  style={{
                    background:
                      "conic-gradient(var(--color-brand-navy) " +
                      percent +
                      "%, var(--color-brand-line) 0)",
                  }}
                >
                  <div className="grid size-24 place-content-center rounded-full bg-white text-center">
                    <strong className="text-2xl">
                      {units.length ? percent + "%" : "—"}
                    </strong>
                    <span className="text-xs">Occupied</span>
                  </div>
                </div>
                <dl className="min-w-28 flex-1 space-y-3 text-sm">
                  {[
                    ["Occupied", occupied.size],
                    ["Available", available],
                    ["Offline", offline],
                  ].map(([name, n]) => (
                    <div key={name} className="flex justify-between gap-2">
                      <dt>{name}</dt>
                      <dd className="font-bold">{n}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <p className="mt-4 text-xs text-brand-muted">
                Based on approved agreements across all units.
              </p>
            </section>
          )}
        </div>
      )}
      {view === "income" ? (
        <section className={panel}>
          <h2 className={heading}>Payment records</h2>
          <p className={muted}>
            Confirmed rent payments for the six invoice months shown above.
          </p>
          {!receipts.length && (
            <p className="mt-6">No payments recorded for this period.</p>
          )}
          {receipts.map((receipt, i) => {
            const lease = leases.find((r) =>
              receipt.invoiceId.startsWith(r._id + "-"),
            );
            return (
              <div
                key={i}
                className="mt-4 flex flex-wrap justify-between gap-4 border-t border-brand-line pt-4"
              >
                <div>
                  <strong>
                    {lease?.apartmentNo} · {month(receipt.invoiceId.slice(-7))}
                  </strong>
                  <p className={muted}>Paid {date(receipt.date)}</p>
                </div>
                <strong>{price.format(receipt.amount)}</strong>
              </div>
            );
          })}
        </section>
      ) : (
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className={heading}>
              {tenants ? "Active tenants" : "Pending agreements"} ·{" "}
              {people.length}
            </h2>
            {overview ? (
              <Link
                className="text-sm font-medium text-brand-rust"
                to="?view=requests"
              >
                View all →
              </Link>
            ) : (
              <input
                type="search"
                aria-label="Search people or apartments"
                placeholder="Name, email or apartment"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full max-w-xs rounded-xl border border-brand-line p-3 text-sm"
              />
            )}
          </div>
          {!filtered.length && (
            <p className="mt-5 text-sm text-brand-muted">
              {people.length
                ? "No matches."
                : tenants
                  ? "Approved tenants will appear here."
                  : "No agreements awaiting review."}
            </p>
          )}
          {filtered.map((r) => (
            <article
              key={r._id}
              className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-brand-line pt-5"
            >
              <div className="min-w-0 flex-1 basis-44 wrap-anywhere">
                <h3 className="font-bold">{r.name || r.email}</h3>
                <a
                  className={muted + " hover:underline"}
                  href={
                    "mailto:" + encodeURIComponent(r.email).replace("%40", "@")
                  }
                >
                  {r.email}
                </a>
              </div>
              <div className="flex-1 basis-36">
                <strong>{r.apartmentNo}</strong>
                <p className={muted}>
                  {price.format(r.rent)}/mo ·{" "}
                  {date(tenants ? r.processedAt : r.createdAt)}
                </p>
              </div>
              {tenants ? (
                <span className="rounded-full bg-brand-ivory px-3 py-2 text-sm">
                  {month(current)} ·{" "}
                  {paid.has(r._id + "-" + current)
                    ? "Paid"
                    : "No payment recorded"}
                </span>
              ) : (
                <div className="flex items-center gap-4">
                  <button
                    disabled={busy}
                    className="text-sm font-medium text-brand-rust"
                    onClick={() => decide(r, false)}
                  >
                    Decline
                  </button>
                  <button
                    className={primary}
                    disabled={
                      busy ||
                      occupied.has(r.apartmentNo) ||
                      !units.some(
                        (u) =>
                          u.apartmentNo === r.apartmentNo &&
                          u.published !== false,
                      )
                    }
                    onClick={() => decide(r, true)}
                  >
                    {occupied.has(r.apartmentNo)
                      ? "Occupied"
                      : units.some(
                            (u) =>
                              u.apartmentNo === r.apartmentNo &&
                              u.published !== false,
                          )
                        ? "Approve"
                        : "Offline"}
                  </button>
                </div>
              )}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
