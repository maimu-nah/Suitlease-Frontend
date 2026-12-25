import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  FiSearch,
  FiMail,
  FiGrid,
  FiHome,
  FiUsers,
  FiFileText,
  FiDollarSign,
  FiArrowRight,
} from "react-icons/fi";
import { isAxiosError } from "axios";
import Workspace, { panelStyle } from "./Workspace";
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
const panel = panelStyle;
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
    <Workspace
      workspace="Owner"
      tabs={views}
      active={view}
      href={(id) => "?view=" + id}
      title={title}
      switchTo={"/dashboard/" + role}
      switchLabel="Tenant dashboard"
      refresh={view !== "properties" ? () => refresh((n) => n + 1) : undefined}
      action={
        view !== "properties" && (
          <Link className={primary} to="?view=properties">
            Manage properties <FiArrowRight />
          </Link>
        )
      }
    >
      {view === "properties" ? (
        <div className="min-w-0">
          <Suspense fallback="Loading properties…">
            <PropertyManager />
          </Suspense>
        </div>
      ) : (
        <Report key={view + revision} view={view} />
      )}
    </Workspace>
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
  async function endLease(record: Agreement) {
    if (busy || !window.confirm(
      "End the lease for " + record.email + " in " + record.apartmentNo +
      " now? Rent checkout will stop and the listing will stay offline until resubmitted and approved."
    )) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.post("/owner/agreements/" + record._id + "/end", {});
      setNotice("Lease ended. Open Properties to resubmit the apartment.");
      setData(undefined);
      reload(n => n + 1);
    } catch {
      setError("Could not end the lease. Refresh to check its current status.");
    } finally {
      setBusy(false);
    }
  }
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

  const overview = view === "overview";
  if (view === "tenants") {
    return (
      <>
        {messages}
        <TenantDirectory busy={busy} endLease={endLease} leases={leases} receipts={receipts} current={current} />
      </>
    );
  }
  const people = requests;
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
      buildings.length +
        (buildings.length === 1
          ? " registered building"
          : " registered buildings"),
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
                "group min-w-0 rounded-[1.35rem] border p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 " +
                (i === 0
                  ? "border-brand-navy bg-brand-navy bg-[radial-gradient(ellipse_at_top_right,#355786,transparent_75%)] text-white"
                  : "border-brand-navy/10 bg-white")
              }
            >
              <div className="flex items-center justify-between gap-1 text-sm font-medium">
                {name}
                <Icon
                  className={
                    i === 0
                      ? "size-9 shrink-0 rounded-xl bg-white/10 p-2 text-white"
                      : "size-9 shrink-0 rounded-xl bg-brand-peach p-2 text-brand-rust"
                  }
                />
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
        <div className={overview ? "grid gap-5 md:grid-cols-[1.45fr_1fr]" : ""}>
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
                  <div className="flex h-40 bg-[repeating-linear-gradient(to_top,transparent_0_39px,#f1f2f5_39px_40px)] flex-col items-center justify-end border-b border-brand-line">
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
                  className="grid size-36 place-items-center rounded-full"
                  style={{
                    background:
                      "conic-gradient(var(--color-brand-navy) " +
                      percent +
                      "%, var(--color-brand-orange) 0 " +
                      (units.length
                        ? ((occupied.size + available) / units.length) * 100
                        : 0) +
                      "%, var(--color-brand-line) 0)",
                  }}
                >
                  <div className="grid size-28 place-content-center rounded-full bg-white text-center">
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
                  ].map(([name, n], i) => (
                    <div key={name} className="flex justify-between gap-2">
                      <dt className="flex items-center gap-2">
                        <span
                          className={
                            "size-2.5 rounded-full " +
                            [
                              "bg-brand-navy",
                              "bg-brand-orange",
                              "bg-brand-line",
                            ][i]
                          }
                        />
                        {name}
                      </dt>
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
                    {lease?.apartmentNo ?? "Past lease"} · {month(receipt.invoiceId.slice(-7))}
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
              Pending agreements ·{" "}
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
                  {date(r.createdAt)}
                </p>
              </div>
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
            </article>
          ))}
        </section>
      )}
    </>
  );
}

function TenantDirectory({ leases, receipts, current, busy, endLease }: {
  busy: boolean;
  endLease: (record: Agreement) => void;
  leases: Agreement[];
  receipts: Receipt[];
  current?: string;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const invoices = new Set(receipts.map(r => r.invoiceId));
  const isPaid = (r: Agreement) => invoices.has(r._id + "-" + current);
  const paidCount = leases.filter(isPaid).length;
  const counts = {
    All: leases.length,
    Paid: paidCount,
    "No payment recorded": leases.length - paidCount,
  };
  const matches = leases.filter(r =>
    (filter === "All" || isPaid(r) === (filter === "Paid")) &&
    [r.name, r.email, r.apartmentNo].join(" ").toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <section className="@container overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-brand-navy px-5 py-6 text-white sm:px-7">
        <div>
          <h2 className="flex items-center gap-3 text-2xl font-bold tracking-tight">
            Active tenants
            <span className="rounded-full bg-white/15 px-3 py-1 text-sm">{leases.length}</span>
          </h2>
          <Link to="?view=requests" className="mt-2 inline-flex items-center gap-2 text-sm text-white/85 hover:underline">
            Agreement requests <FiArrowRight aria-hidden />
          </Link>
        </div>
        {current && leases.length > 0 && (
          <div className="w-full @md:w-60">
            <div className="mb-2 flex justify-between gap-2 text-sm">
              <span>{month(current)}</span>
              <strong>{paidCount} of {leases.length} paid</strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-emerald-300" style={{ width: (100 * paidCount / leases.length) + "%" }} />
            </div>
          </div>
        )}
      </header>
      {!leases.length ? (
        <div className="px-5 py-12 text-center">
          <FiUsers aria-hidden className="mx-auto mb-4 size-12 rounded-2xl bg-brand-peach p-3 text-brand-rust" />
          <h3 className={heading}>No active tenants yet</h3>
          <p className="mt-2 text-sm text-brand-muted">Approved tenants will appear here.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
            {current && (
              <div className="flex flex-wrap gap-1" role="group" aria-label="Payment status">
                {Object.entries(counts).map(([label, count]) => (
                  <button key={label} aria-pressed={filter === label}
                    onClick={() => setFilter(label)}
                    className="rounded-full px-3 py-2 text-sm font-medium text-brand-muted hover:bg-brand-ivory aria-pressed:bg-brand-peach aria-pressed:text-brand-rust">
                    {label === "No payment recorded" ? "Unrecorded" : label} <span className="ml-1 text-xs">{count}</span>
                  </button>
                ))}
              </div>
            )}
            <label className="flex w-full items-center gap-2 rounded-xl border border-brand-line px-3 py-2.5 focus-within:ring-2 focus-within:ring-brand-navy @2xl:w-64">
              <FiSearch aria-hidden className="shrink-0 text-brand-muted" />
              <input type="search" aria-label="Search people or apartments" placeholder="Name, email or apartment"
                value={search} onChange={e => setSearch(e.target.value)} className="min-w-0 flex-1 text-sm outline-none" />
            </label>
          </div>
          <div className="hidden grid-cols-[2fr_1.2fr_1fr_1.4fr_2.5rem] gap-4 bg-brand-ivory px-6 py-3 text-xs font-semibold tracking-wide text-brand-muted @3xl:grid">
            <span>Tenant</span><span>Apartment</span><span>Monthly rent</span><span>Payment</span><span>Email</span>
          </div>
          {matches.map(r => {
            const paid = isPaid(r);
            const name = r.name?.trim() || r.email.split("@")[0];
            const initials = name.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
            const mail = "mailto:" + encodeURIComponent(r.email).replace("%40", "@");
            return (
              <article key={r._id} className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-brand-line p-4 wrap-anywhere hover:bg-brand-ivory/50 sm:px-6 @3xl:grid-cols-[2fr_1.2fr_1fr_1.4fr_2.5rem]">
                <div className="flex min-w-0 items-center gap-3">
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-peach text-sm font-bold text-brand-rust">{initials}</span>
                  <div className="min-w-0">
                    <h3 className="font-bold">{name}</h3>
                    <a className={muted + " hover:underline"} href={mail}>{r.email}</a>
                  </div>
                </div>
                <div className="text-sm">
                  <strong><span className="@3xl:hidden">Unit </span>{r.apartmentNo}</strong>
                  {r.processedAt && <p className="mt-1 text-xs text-brand-muted">Since {date(r.processedAt)}</p>}
                </div>
                <strong className="text-sm tabular-nums">{price.format(r.rent)}<span className="@3xl:hidden">/mo</span></strong>
                <span className={"col-span-2 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium @3xl:col-span-1 " +
                  (paid ? "bg-emerald-50 text-emerald-800" : "bg-brand-peach text-brand-rust")}>
                  <span className="size-1.5 shrink-0 rounded-full bg-current" />
                  {!current ? "Unavailable" : paid ? "Paid" : "No payment recorded"}
                </span>
                <a href={mail} aria-label={"Email " + name}
                  className="col-start-2 row-start-1 grid size-10 place-items-center justify-self-end rounded-full border border-brand-line hover:bg-brand-navy hover:text-white @3xl:col-auto @3xl:row-auto">
                  <FiMail aria-hidden />
                </a>
                <button disabled={busy} onClick={() => endLease(r)} className="col-span-full justify-self-end text-xs font-medium text-brand-rust hover:underline disabled:opacity-50">End lease</button>
              </article>
            );
          })}
          {!matches.length && (
            <div className="border-t border-brand-line p-8 text-center text-sm">
              No tenants match your filters.
              <button className="ml-2 font-semibold text-brand-rust hover:underline" onClick={() => { setSearch(""); setFilter("All"); }}>Clear filters</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
