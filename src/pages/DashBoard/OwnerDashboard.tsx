import RentalFile from "./RentalFile";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiChevronDown,
  FiSearch,
  FiMail,
  FiGrid,
  FiHome,
  FiUsers,
  FiFileText,
  FiDollarSign,
  FiArrowRight,
  FiRefreshCw,
} from "react-icons/fi";
import { isAxiosError } from "axios";
import { AgreementQueue } from "./AgreementRequests";
import Workspace, { panelStyle } from "./Workspace";
import { api } from "../../api";
import { price } from "../Apartments/listing";
import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonChart,
  SkeletonStat,
  SkeletonStatus,
  SkeletonTable,
} from "../../Components/Skeleton";

const PropertyManager = lazy(() => import("./PropertyManager"));
const views = [
  ["overview", "Overview", FiGrid],
  ["properties", "Properties", FiHome],
  ["tenants", "Tenants", FiUsers],
  ["requests", "Agreement requests", FiFileText],
  ["income", "Rental income", FiDollarSign],
] as const;
import LeaseTerm from "./LeaseTerm";
import type { LeaseDates } from "../../types";
type Agreement = LeaseDates & {
  workflow?: number;
  status?: string;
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
type Summary = {
  due?: { amount: number; month: string; apartmentNo: string | number }[];
  archived?: Agreement[];
  months: string[];
  records: Agreement[];
  receipts: Receipt[];
};
type Portfolio = {
  buildings: unknown[];
  units: {
    apartmentNo: string | number;
    published?: boolean;
    leased?: boolean;
    name?: string;
    rent?: number;
  }[];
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
      sidebarFooter={
        <>
          <span>Property owner</span>
          <span aria-hidden="true">·</span>
          <span>Approved owner</span>
        </>
      }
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
          <Suspense fallback={<PropertiesSkeleton />}>
            <PropertyManager />
          </Suspense>
        </div>
      ) : view === "income" ? (
        <RentalIncome key={revision} />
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
    if (
      busy ||
      !window.confirm(
        "End the lease for " +
          record.email +
          " in " +
          record.apartmentNo +
          " now? Rent checkout will stop and the listing will stay offline until resubmitted and approved.",
      )
    )
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.post("/owner/agreements/" + record._id + "/end", {});
      setNotice("Lease ended. Open Properties to resubmit the apartment.");
      setData(undefined);
      reload((n) => n + 1);
    } catch {
      setError("Could not end the lease. Refresh to check its current status.");
    } finally {
      setBusy(false);
    }
  }
  async function decide(record: Agreement) {
    if (
      view !== "requests" &&
      !window.confirm(
        "Decline" +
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
      await api.post("/owner/agreements/" + record._id, { accepted: false });
      setNotice("Request declined.");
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
  if (!data) {
    if (error)
      return (
        <section role="alert" className={panel + " text-center"}>
          <FiAlertCircle
            aria-hidden
            className="mx-auto mb-3 size-12 rounded-2xl bg-rose-50 p-3 text-rose-700"
          />
          <p className="font-semibold">{error}</p>
          <p className="mt-1 text-sm text-brand-muted">
            Check your connection and try again.
          </p>
          <button
            type="button"
            className={primary + " mt-4"}
            onClick={() => {
              setError("");
              reload((n) => n + 1);
            }}
          >
            <FiRefreshCw aria-hidden /> Try again
          </button>
        </section>
      );
    return <OwnerSkeleton view={view} />;
  }
  const {
    summary: { months, records, receipts },
    portfolio: { units, buildings },
  } = data;
  const leases = records.filter((r) => r.accepted === true);
  const requests = records.filter(
    (r) => !r.accepted && (!r.status || r.status === "pending"),
  );
  const changed = () => {
    setData(undefined);
    reload((n) => n + 1);
  };
  const held = records.filter(
    (r) => r.status === "signed" || r.status === "offered",
  );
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
        {data.summary.archived?.map((r) => (
          <section key={r._id} className={panel}>
            <h3 className="font-bold">
              Past tenancy &middot; {r.apartmentNo} &middot; {r.email}
            </h3>
            <RentalFile owner id={r._id} changed={changed} />
          </section>
        ))}
        <TenantDirectory
          busy={busy}
          endLease={endLease}
          onChange={() => {
            setData(undefined);
            reload((n) => n + 1);
          }}
          leases={leases}
          receipts={receipts}
          current={current}
        />
      </>
    );
  }
  if (view === "requests") {
    const byNumber = new Map(units.map((unit) => [unit.apartmentNo, unit]));
    const rows = requests.map((request) => {
      const unit = byNumber.get(request.apartmentNo);
      const unavailable =
        occupied.has(request.apartmentNo) || unit?.leased
          ? "Occupied"
          : !unit || unit.published === false
            ? "Offline"
            : unit.rent != null &&
                request.rent != null &&
                Number(unit.rent) !== Number(request.rent)
              ? "Rent changed"
              : undefined;
      return { ...request, property: unit?.name, unavailable };
    });
    const heldCards = held.map((r) => {
      const name = r.name?.trim() || r.email.split("@")[0];
      const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase();
      const signed = r.status === "signed";
      return (
        <section
          key={r._id}
          id={r.status === "offered" ? "awaiting-signature" : undefined}
          className="overflow-hidden rounded-[1.35rem] border border-brand-navy/10 bg-white shadow-[0_5px_22px_rgba(15,36,72,.035)]"
        >
          <div className="border-b border-brand-line bg-[linear-gradient(135deg,#fbfcfe_0%,#fff7f2_100%)] px-5 py-5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <span
                aria-hidden
                className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-navy text-sm font-bold text-white sm:size-12"
              >
                {initials}
              </span>
              <div className="min-w-0 wrap-anywhere">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                  <span className="rounded-full bg-brand-navy/5 px-2.5 py-1 text-xs font-semibold text-brand-navy">
                    Apartment {r.apartmentNo}
                  </span>
                  <span
                    className={
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold " +
                      (signed
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-brand-peach text-brand-rust")
                    }
                  >
                    <span
                      className={
                        "size-1.5 rounded-full " +
                        (signed ? "bg-emerald-500" : "bg-brand-orange")
                      }
                      aria-hidden
                    />
                    {signed
                      ? "Signed / Move-in payment due"
                      : "Awaiting tenant signature"}
                  </span>
                  <span className="text-sm font-semibold text-brand-navy tabular-nums">
                    {price.format(r.rent)}
                    <span className="font-medium text-brand-muted">/mo</span>
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-bold text-brand-navy">
                  {name}
                </h3>
                <a
                  className="text-sm text-brand-muted hover:underline"
                  href={
                    "mailto:" +
                    encodeURIComponent(r.email).replace("%40", "@")
                  }
                >
                  {r.email}
                </a>
              </div>
            </div>
          </div>
          <div className="px-5 py-4 sm:px-6">
            <RentalFile owner id={r._id} changed={changed} />
          </div>
        </section>
      );
    });
    return (
      <section className="space-y-5" aria-label="Owner agreement review">
        {messages}
        <AgreementQueue
          onChange={changed}
          rows={rows}
          busy={busy}
          decide={decide}
          awaiting={held.filter((r) => r.status === "offered").length}
          beforeList={heldCards}
        />
      </section>
    );
  }
  const people = requests;
  const filtered = people.slice(0, 4);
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
      {overview && (
        <div className="grid gap-5 md:grid-cols-[1.45fr_1fr]">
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
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={heading}>Pending agreements · {people.length}</h2>
          <Link
            className="text-sm font-medium text-brand-rust"
            to="?view=requests"
          >
            View all →
          </Link>
        </div>
        {!filtered.length && (
          <p className="mt-5 text-sm text-brand-muted">
            {people.length ? "No matches." : "No agreements awaiting review."}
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
                {price.format(r.rent)}/mo · {date(r.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                disabled={busy}
                className="text-sm font-medium text-brand-rust"
                onClick={() => decide(r)}
              >
                Decline
              </button>
              <Link className={primary} to="?view=requests">
                Review application
              </Link>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function OwnerSkeleton({ view }: { view: string }) {
  if (view === "tenants") {
    return (
      <SkeletonStatus label="Loading tenants…" className="space-y-5">
        <div className={panel}>
          <SkeletonBlock className="h-6 w-44" />
          <SkeletonBlock className="mt-2 h-3 w-56 max-w-full" />
        </div>
        <SkeletonTable rows={5} />
      </SkeletonStatus>
    );
  }
  if (view === "requests") {
    return (
      <SkeletonStatus label="Loading agreement requests…" className="space-y-5">
        <div className="grid grid-cols-3 gap-2 @lg:gap-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-brand-navy/10 bg-white p-4 shadow-sm @lg:p-5"
            >
              <SkeletonBlock className="size-9 rounded-xl @lg:size-12" />
              <SkeletonBlock className="mt-3 h-3 w-20" />
              <SkeletonBlock className="mt-2 h-7 w-10" />
            </div>
          ))}
        </div>
        {[0, 1].map((i) => (
          <SkeletonCard key={i} lines={3} />
        ))}
      </SkeletonStatus>
    );
  }
  return (
    <SkeletonStatus label="Loading your portfolio…" className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonStat key={i} />
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-[1.45fr_1fr]">
        <div className={panel}>
          <SkeletonBlock className="h-6 w-36" />
          <SkeletonBlock className="mt-2 h-3 w-56 max-w-full" />
          <SkeletonChart />
        </div>
        <div className={panel}>
          <SkeletonBlock className="h-6 w-32" />
          <div className="mt-5 flex flex-wrap items-center justify-around gap-5">
            <SkeletonBlock className="size-36 rounded-full" />
            <div className="min-w-28 flex-1 space-y-4">
              {[0, 1, 2].map((i) => (
                <SkeletonBlock key={i} className="h-4 w-full" />
              ))}
            </div>
          </div>
          <SkeletonBlock className="mt-4 h-3 w-52 max-w-full" />
        </div>
      </div>
      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SkeletonBlock className="h-6 w-48" />
          <SkeletonBlock className="h-4 w-16" />
        </div>
        <div className="mt-5 space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex flex-wrap items-center gap-4 border-t border-brand-line pt-5"
            >
              <div className="min-w-0 flex-1 basis-44 space-y-2">
                <SkeletonBlock className="h-4 w-32 max-w-full" />
                <SkeletonBlock className="h-3 w-44 max-w-full" />
              </div>
              <div className="flex-1 basis-36 space-y-2">
                <SkeletonBlock className="h-4 w-12" />
                <SkeletonBlock className="h-3 w-32" />
              </div>
              <SkeletonBlock className="h-10 w-36 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonStatus>
  );
}

function PropertiesSkeleton() {
  return (
    <SkeletonStatus label="Loading properties…" className="space-y-5">
      <div className="rounded-3xl bg-brand-navy p-6 sm:p-8">
        <div className="size-10 animate-pulse rounded-xl bg-white/15" />
        <div className="mt-4 h-7 w-44 max-w-full animate-pulse rounded bg-white/15" />
        <div className="mt-2 h-4 w-64 max-w-full animate-pulse rounded bg-white/10" />
        <div className="mt-5 flex flex-wrap gap-2">
          <div className="h-10 w-32 rounded-full bg-white/10 motion-safe:animate-pulse" />
          <div className="h-10 w-36 rounded-full bg-white/10 motion-safe:animate-pulse" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-brand-navy/10 bg-white p-4 shadow-sm"
          >
            <SkeletonBlock className="h-4 w-16" />
            <SkeletonBlock className="mt-3 h-7 w-10" />
          </div>
        ))}
      </div>
      <div className={panel}>
        <SkeletonBlock className="h-6 w-36" />
        <div className="mt-4 space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex flex-wrap items-center gap-4 border-t border-brand-line pt-4"
            >
              <SkeletonBlock className="size-16 rounded-xl sm:size-20" />
              <div className="min-w-0 flex-1 basis-40 space-y-2">
                <SkeletonBlock className="h-4 w-40 max-w-full" />
                <SkeletonBlock className="h-3 w-32" />
              </div>
              <SkeletonBlock className="h-9 w-24 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonStatus>
  );
}

function IncomeSkeleton() {
  return (
    <SkeletonStatus label="Loading rental income…" className="space-y-5">
      <div className="grid gap-5 @3xl:grid-cols-[1fr_1.55fr]">
        <div className="rounded-3xl bg-brand-navy p-6">
          <div className="h-4 w-44 max-w-full animate-pulse rounded bg-white/15" />
          <div className="mt-4 h-9 w-40 max-w-full animate-pulse rounded bg-white/15" />
          <div className="mt-8 h-4 w-40 max-w-full animate-pulse rounded bg-white/10" />
          <div className="mt-3 h-2 w-full animate-pulse rounded-full bg-white/15" />
          <div className="mt-6 h-4 w-28 animate-pulse rounded bg-white/10" />
        </div>
        <div className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SkeletonBlock className="h-6 w-40" />
            <SkeletonBlock className="h-5 w-24" />
          </div>
          <SkeletonBlock className="mt-2 h-3 w-56 max-w-full" />
          <div className="mt-5 grid grid-cols-6 gap-2">
            {[64, 78, 58, 88, 70, 84].map((height, i) => (
              <div
                key={i}
                className="flex h-36 flex-col items-center justify-end border-b border-brand-line"
              >
                <SkeletonBlock className="mb-2 h-3 w-10" />
                <SkeletonBlock
                  className="w-3/5 max-w-10 rounded-t-md"
                  style={{ height }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <SkeletonBlock className="h-6 w-36" />
            <SkeletonBlock className="h-3 w-44" />
          </div>
          <SkeletonBlock className="h-10 w-full rounded-xl @3xl:w-72" />
        </div>
        <div className="mt-5 space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-center gap-3 border-t border-brand-line pt-4"
            >
              <SkeletonBlock className="hidden size-10 shrink-0 rounded-xl @lg:block" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBlock className="h-3.5 w-32 max-w-full" />
                <SkeletonBlock className="h-3 w-40 max-w-full" />
              </div>
              <SkeletonBlock className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonStatus>
  );
}

function TenantDirectory({
  leases,
  receipts,
  current,
  busy,
  endLease,
  onChange,
}: {
  onChange: () => void;
  busy: boolean;
  endLease: (record: Agreement) => void;
  leases: Agreement[];
  receipts: Receipt[];
  current?: string;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const invoices = new Set(receipts.map((r) => r.invoiceId));
  const isPaid = (r: Agreement) => invoices.has(r._id + "-" + current);
  const paidCount = leases.filter(isPaid).length;
  const counts = {
    All: leases.length,
    Paid: paidCount,
    "No payment recorded": leases.length - paidCount,
  };
  const matches = leases.filter(
    (r) =>
      (filter === "All" || isPaid(r) === (filter === "Paid")) &&
      [r.name, r.email, r.apartmentNo]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );

  return (
    <section className="@container overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-brand-navy px-5 py-6 text-white sm:px-7">
        <div>
          <h2 className="flex items-center gap-3 text-2xl font-bold tracking-tight">
            Active tenants
            <span className="rounded-full bg-white/15 px-3 py-1 text-sm">
              {leases.length}
            </span>
          </h2>
          <Link
            to="?view=requests"
            className="mt-2 inline-flex items-center gap-2 text-sm text-white/85 hover:underline"
          >
            Agreement requests <FiArrowRight aria-hidden />
          </Link>
        </div>
        {current && leases.length > 0 && (
          <div className="w-full @md:w-60">
            <div className="mb-2 flex justify-between gap-2 text-sm">
              <span>{month(current)}</span>
              <strong>
                {paidCount} of {leases.length} paid
              </strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-emerald-300"
                style={{ width: (100 * paidCount) / leases.length + "%" }}
              />
            </div>
          </div>
        )}
      </header>
      {!leases.length ? (
        <div className="px-5 py-12 text-center">
          <FiUsers
            aria-hidden
            className="mx-auto mb-4 size-12 rounded-2xl bg-brand-peach p-3 text-brand-rust"
          />
          <h3 className={heading}>No active tenants yet</h3>
          <p className="mt-2 text-sm text-brand-muted">
            Approved tenants will appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
            {current && (
              <div
                className="flex flex-wrap gap-1"
                role="group"
                aria-label="Payment status"
              >
                {Object.entries(counts).map(([label, count]) => (
                  <button
                    key={label}
                    aria-pressed={filter === label}
                    onClick={() => setFilter(label)}
                    className="rounded-full px-3 py-2 text-sm font-medium text-brand-muted hover:bg-brand-ivory aria-pressed:bg-brand-peach aria-pressed:text-brand-rust"
                  >
                    {label === "No payment recorded" ? "Unrecorded" : label}{" "}
                    <span className="ml-1 text-xs">{count}</span>
                  </button>
                ))}
              </div>
            )}
            <label className="flex w-full items-center gap-2 rounded-xl border border-brand-line px-3 py-2.5 focus-within:ring-2 focus-within:ring-brand-navy @2xl:w-64">
              <FiSearch aria-hidden className="shrink-0 text-brand-muted" />
              <input
                type="search"
                aria-label="Search people or apartments"
                placeholder="Name, email or apartment"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-w-0 flex-1 text-sm outline-none"
              />
            </label>
          </div>
          <div className="hidden grid-cols-[2fr_1.2fr_1fr_1.4fr_2.5rem] gap-4 bg-brand-ivory px-6 py-3 text-xs font-semibold tracking-wide text-brand-muted @3xl:grid">
            <span>Tenant</span>
            <span>Apartment</span>
            <span>Monthly rent</span>
            <span>Payment</span>
            <span>Email</span>
          </div>
          {matches.map((r) => {
            const paid = isPaid(r);
            const name = r.name?.trim() || r.email.split("@")[0];
            const initials = name
              .split(/\s+/)
              .slice(0, 2)
              .map((word) => word[0])
              .join("")
              .toUpperCase();
            const mail =
              "mailto:" + encodeURIComponent(r.email).replace("%40", "@");
            return (
              <article
                key={r._id}
                className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-brand-line p-4 wrap-anywhere hover:bg-brand-ivory/50 sm:px-6 @3xl:grid-cols-[2fr_1.2fr_1fr_1.4fr_2.5rem]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-peach text-sm font-bold text-brand-rust"
                  >
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-bold">{name}</h3>
                    <a className={muted + " hover:underline"} href={mail}>
                      {r.email}
                    </a>
                  </div>
                </div>
                <div className="text-sm">
                  <strong>
                    <span className="@3xl:hidden">Unit </span>
                    {r.apartmentNo}
                  </strong>
                  {r.processedAt && (
                    <p className="mt-1 text-xs text-brand-muted">
                      Since {date(r.processedAt)}
                    </p>
                  )}
                </div>
                <strong className="text-sm tabular-nums">
                  {price.format(r.rent)}
                  <span className="@3xl:hidden">/mo</span>
                </strong>
                <span
                  className={
                    "col-span-2 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium @3xl:col-span-1 " +
                    (paid
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-brand-peach text-brand-rust")
                  }
                >
                  <span className="size-1.5 shrink-0 rounded-full bg-current" />
                  {!current
                    ? "Unavailable"
                    : paid
                      ? "Paid"
                      : "No payment recorded"}
                </span>
                <a
                  href={mail}
                  aria-label={"Email " + name}
                  className="col-start-2 row-start-1 grid size-10 place-items-center justify-self-end rounded-full border border-brand-line hover:bg-brand-navy hover:text-white @3xl:col-auto @3xl:row-auto"
                >
                  <FiMail aria-hidden />
                </a>
                <RentalFile owner id={r._id} changed={onChange} />
                <LeaseTerm owner lease={r} onChange={onChange} />
                <button
                  disabled={busy}
                  onClick={() => endLease(r)}
                  className="col-span-full justify-self-end text-xs font-medium text-brand-rust hover:underline disabled:opacity-50"
                >
                  End lease
                </button>
              </article>
            );
          })}
          {!matches.length && (
            <div className="border-t border-brand-line p-8 text-center text-sm">
              No tenants match your filters.
              <button
                className="ml-2 font-semibold text-brand-rust hover:underline"
                onClick={() => {
                  setSearch("");
                  setFilter("All");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const shortUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

function RentalIncome() {
  const [report, setReport] = useState<Summary>();
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(8);
  const [revision, reload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Summary>("/owner/dashboard", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setReport(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [revision]);

  if (failed)
    return (
      <section role="alert" className={panel + " text-center"}>
        <FiAlertCircle
          aria-hidden
          className="mx-auto mb-3 size-12 rounded-2xl bg-rose-50 p-3 text-rose-700"
        />
        <p className="font-semibold">Unable to load rental income.</p>
        <p className="mt-1 text-sm text-brand-muted">
          Check your connection and try again.
        </p>
        <button
          type="button"
          className={primary + " mt-4"}
          onClick={() => {
            setFailed(false);
            reload((n) => n + 1);
          }}
        >
          <FiRefreshCw aria-hidden /> Try again
        </button>
      </section>
    );
  if (!report) return <IncomeSkeleton />;

  const { months, records, receipts } = report;
  const leases = new Map(
    records.filter((r) => r.accepted === true).map((r) => [r._id, r]),
  );
  const entries = receipts.map((receipt) => ({
    ...receipt,
    billing: receipt.invoiceId.slice(-7),
    lease: leases.get(receipt.invoiceId.slice(0, -8)),
    cents: Math.round(Number(receipt.amount) * 100),
  }));
  const sum = (items: typeof entries) =>
    items.reduce((total, item) => total + item.cents, 0) / 100;
  const totals = months.map((m) =>
    sum(entries.filter((item) => item.billing === m)),
  );
  const current = months[months.length - 1];
  const highest = Math.max(...totals, 1);
  const term = query.trim().toLowerCase();
  const matches = entries.filter(
    (item) =>
      (!selected || item.billing === selected) &&
      [
        item.lease?.name,
        item.lease?.email,
        item.lease?.apartmentNo,
        item.invoiceId,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );
  const paid = new Set(
    entries
      .filter((item) => item.billing === current && item.lease)
      .map((item) => item.lease?._id),
  );
  function choose(value: string) {
    setSelected(value);
    setLimit(8);
  }

  return (
    <section
      className="@container space-y-5 text-brand-navy"
      aria-label="Rental income report"
    >
      {!!report.due?.length && (
        <details className={panel}>
          <summary className="cursor-pointer font-semibold text-brand-rust">
            {usd.format(
              report.due.reduce((n, r) => n + Math.round(r.amount * 100), 0) /
                100,
            )}{" "}
            overdue across {report.due.length} invoices &middot; Last six months
          </summary>
          {report.due.map((r, i) => (
            <p key={i} className="mt-3 text-sm">
              {month(r.month)} &middot; Apartment {r.apartmentNo} &middot;{" "}
              {usd.format(r.amount)}
            </p>
          ))}
        </details>
      )}
      <div className="grid gap-5 @3xl:grid-cols-[1fr_1.55fr]">
        <section className="relative isolate flex min-w-0 flex-col justify-between gap-6 overflow-hidden rounded-3xl bg-brand-navy p-6 text-white">
          <FiHome
            aria-hidden
            className="absolute -top-6 -right-6 -z-10 size-40 rotate-12 text-white/5"
          />
          <div>
            <h2 className="flex items-center gap-2 text-sm font-medium text-white/85">
              <span className="h-0.5 w-6 bg-brand-orange" />{" "}
              {current && month(current)} rent collected
            </h2>
            <p className="mt-3 font-heading text-3xl font-bold tracking-tight tabular-nums wrap-anywhere @lg:text-4xl">
              {usd.format(totals[totals.length - 1] ?? 0)}
            </p>
          </div>
          <div>
            <p className="mb-2 text-sm">
              {leases.size
                ? paid.size + " of " + leases.size + " active leases paid"
                : "No active leases"}
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-brand-orange"
                style={{
                  width:
                    (leases.size ? (paid.size / leases.size) * 100 : 0) + "%",
                }}
              />
            </div>
          </div>
          <Link
            className="flex items-center justify-between border-t border-white/20 pt-4 text-sm font-medium hover:underline"
            to="?view=tenants"
          >
            View tenants <FiArrowRight aria-hidden />
          </Link>
        </section>
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={heading}>Six-month income</h2>
            <strong className="text-lg tabular-nums">
              {usd.format(sum(entries))}
            </strong>
          </div>
          <p className="mt-1 text-sm text-brand-muted">
            Select a billing month to filter receipts.
          </p>
          <div className="mt-5 flex gap-1 border-brand-line">
            {months.map((m, i) => (
              <button
                key={m}
                aria-pressed={selected === m}
                title={month(m) + " · " + usd.format(totals[i])}
                aria-label={month(m) + " rent " + usd.format(totals[i])}
                className="min-w-0 flex-1 cursor-pointer rounded-lg px-0.5 pb-2 text-center hover:bg-brand-navy/5 aria-pressed:bg-brand-peach"
                onClick={() => choose(selected === m ? "" : m)}
              >
                <span className="flex h-36 flex-col items-center justify-end border-b border-brand-line">
                  <span className="mb-2 text-[10px] font-semibold tabular-nums @lg:text-xs">
                    {shortUsd.format(totals[i])}
                  </span>
                  <span
                    className={
                      "w-3/5 max-w-10 rounded-t-md " +
                      ((selected || current) === m
                        ? "bg-brand-orange"
                        : "bg-brand-navy")
                    }
                    style={{
                      height: totals[i]
                        ? Math.max(3, (totals[i] / highest) * 108)
                        : 0,
                    }}
                  />
                </span>
                <span className="mt-2 block text-xs font-medium">
                  {month(m).slice(0, 3)}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
      <section className={panel}>
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className={heading}>Rent receipts</h2>
            <p role="status" className="mt-1 text-sm text-brand-muted">
              {matches.length} {matches.length === 1 ? "payment" : "payments"} ·{" "}
              {usd.format(sum(matches))}
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 @3xl:w-auto">
            <label className="flex min-w-0 flex-1 basis-52 items-center gap-2 rounded-xl border border-brand-line px-3 focus-within:ring-2 focus-within:ring-brand-navy">
              <FiSearch aria-hidden className="shrink-0 text-brand-muted" />
              <input
                type="search"
                aria-label="Search rent receipts"
                placeholder="Tenant, unit or invoice"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(8);
                }}
                className="min-w-0 flex-1 py-2.5 text-sm outline-none"
              />
            </label>
            <select
              aria-label="Billing month"
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-sm"
              value={selected}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All six months</option>
              {[...months].reverse().map((m) => (
                <option key={m} value={m}>
                  {month(m)}
                </option>
              ))}
            </select>
          </div>
        </header>
        <div className="mt-5 divide-y divide-brand-line border-t border-brand-line">
          {!matches.length && (
            <div className="py-9 text-center">
              <FiFileText
                aria-hidden
                className="mx-auto mb-3 size-12 rounded-2xl bg-brand-peach p-3 text-brand-rust"
              />
              <p className="text-sm font-medium">
                No receipts match this period or search.
              </p>
              {(selected || query) && (
                <button
                  className="mt-2 text-sm font-semibold text-brand-rust"
                  onClick={() => {
                    choose("");
                    setQuery("");
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
          {matches.slice(0, limit).map((item) => (
            <details key={item.invoiceId} className="group">
              <summary className="flex cursor-pointer items-center gap-3 py-4 hover:text-brand-rust [&::-webkit-details-marker]:hidden">
                <FiCheckCircle
                  aria-hidden
                  className="hidden size-10 shrink-0 rounded-xl bg-emerald-50 p-2.5 text-emerald-800 @lg:block"
                />
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <strong className="block text-sm">
                    {item.lease
                      ? "Apartment " + item.lease.apartmentNo
                      : "Past lease"}
                  </strong>
                  <span className="text-xs text-brand-muted">
                    {item.lease?.name || item.lease?.email || "Lease ended"}
                  </span>
                  <span className="block text-xs text-brand-muted @lg:hidden">
                    {month(item.billing)} rent
                  </span>
                </span>
                <span className="hidden flex-1 text-sm @lg:block">
                  {month(item.billing)} rent
                  <span className="block text-xs text-brand-muted">
                    Paid {date(item.date)}
                  </span>
                </span>
                <strong className="text-sm tabular-nums @lg:text-base">
                  {usd.format(item.amount)}
                </strong>
                <FiChevronDown
                  aria-hidden
                  className="shrink-0 group-open:rotate-180"
                />
              </summary>
              <dl className="mb-4 grid gap-3 rounded-xl bg-brand-ivory p-4 text-sm @lg:grid-cols-[2fr_1fr]">
                <div>
                  <dt className={muted}>Invoice reference</dt>
                  <dd className="select-all wrap-anywhere">{item.invoiceId}</dd>
                </div>
                <div>
                  <dt className={muted}>Received (UTC)</dt>
                  <dd>{date(item.date)}</dd>
                </div>
              </dl>
            </details>
          ))}
          {matches.length > limit && (
            <button
              className="w-full pt-4 text-sm font-medium text-brand-rust"
              onClick={() => setLimit((n) => n + 8)}
            >
              Show more receipts
            </button>
          )}
        </div>
      </section>
    </section>
  );
}
