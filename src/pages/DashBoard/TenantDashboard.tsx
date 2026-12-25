import { lazy, Suspense, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import {
  FiArrowRight,
  FiBell,
  FiCalendar,
  FiCreditCard,
  FiFileText,
  FiGrid,
  FiHeart,
  FiHome,
  FiUser,
} from "react-icons/fi";
import Workspace, { panelStyle, tileIcon } from "./Workspace";
import { api } from "../../api";
import useAuth from "../../hooks/useAuth";
import useUserInfo from "../../hooks/useUserInfo";
import { useSavedIds } from "../../hooks/useFavorite";
import type { Agreement, Payment } from "../../types";
import { viewingTime } from "../Apartments/VisitActions";
import { price } from "../Apartments/listing";
import Visits from "../Apartments/Visits";
import AccountUpdates from "./AccountUpdates";
import Announcement from "./Announcement";

const Saved = lazy(() => import("../Apartments/SavedApartments"));
const Checkout = lazy(() => import("./MakePayment"));
const tabs = [
  ["", "Overview", FiGrid],
  ["leases", "Agreements", FiFileText],
  ["history", "Rent payments", FiCreditCard],
  ["saved", "Saved apartments", FiHeart],
  ["visits", "Visits & questions", FiCalendar],
  ["announcements", "Notifications", FiBell],
  ["profile", "My profile", FiUser],
] as const;
type Report = {
  activeId: string | null;
  month: string;
  agreements: Agreement[];
  payments: Payment[];
};
type Visit = {
  unitId: string;
  apartmentNo: string;
  start: string;
  demo?: boolean;
};
const card = panelStyle;
const action =
  "inline-flex items-center gap-2 rounded-full bg-brand-navy px-5 py-3 text-sm font-medium text-white hover:bg-brand-ink";
const muted = "text-sm text-brand-muted";
const heading = "text-xl font-bold tracking-tight";
const more =
  "inline-flex items-center gap-2 text-sm font-medium text-brand-rust hover:underline";
const monthName = (id: string) =>
  /^\d{4}-(0[1-9]|1[0-2])$/.test(id)
    ? new Date(id + "-01T00:00:00Z").toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Billing month unavailable";

function NextVisit({ base }: { base: string }) {
  const [next, setNext] = useState<Visit | null>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<{ upcoming: Visit[] }>("/visits", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setNext(data.upcoming[0] ?? null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);
  return (
    <section className={card}>
      <FiCalendar className={tileIcon} />
      <h2 className={heading}>Next visit</h2>
      <div className="my-3">
        {failed ? (
          "Unable to load visits."
        ) : next === undefined ? (
          "Loading visits..."
        ) : next ? (
          <>
            <Link
              className="font-medium underline"
              to={"/apartment/" + next.unitId}
            >
              Apartment {next.apartmentNo}
            </Link>
            {next.demo && " - Demo"}
            <p className={muted}>{viewingTime(next.start)}</p>
          </>
        ) : (
          "No upcoming visits."
        )}
      </div>
      <Link className={more} to={base + "/visits"}>
        Visits & questions <FiArrowRight />
      </Link>
    </section>
  );
}

function Rent({
  report,
  active,
  base,
}: {
  report: Report;
  active: Agreement;
  base: string;
}) {
  const paid = report.payments.find(
    (p) => p.invoiceId === report.activeId + "-" + report.month,
  );
  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={heading}>{monthName(report.month)} rent</h2>
        <span
          className={
            "rounded-full px-3 py-1 text-xs font-medium " +
            (paid
              ? "bg-emerald-50 text-emerald-800"
              : "bg-brand-peach text-brand-rust")
          }
        >
          {paid ? "Paid" : "No payment recorded"}
        </span>
      </div>
      <p className="my-5 font-heading text-4xl font-bold tracking-tight">
        {price.format(paid ? paid.amount : active.rent)}
      </p>
      {paid ? (
        <p className={muted}>
          Received {new Date(paid.date).toLocaleDateString()}
        </p>
      ) : (
        <Link className={action} to={base + "/payment"}>
          Review & pay rent <FiArrowRight />
        </Link>
      )}
    </section>
  );
}

function Finances({ page, base }: { page: string; base: string }) {
  const ids = useSavedIds();
  const [data, setData] = useState<Report>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Report>("/tenant/dashboard", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setData(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);
  if (error)
    return (
      <p role="alert">
        Unable to load your rental records. Use Refresh to try again.
      </p>
    );
  if (!data) return <p role="status">Loading rental records...</p>;
  const active = data.agreements.find((a) => a._id === data.activeId);
  const pending = data.agreements.filter(
    (a) => a.accepted == null && a.status === "pending",
  );
  const current = active || pending[0];
  const paid = data.payments.some(
    (p) => p.invoiceId === data.activeId + "-" + data.month,
  );
  if (page === "payment")
    return active && !paid ? (
      <>
        <Link className={more} to={base + "/history"}>
          Back to payment history
        </Link>
        <Suspense fallback={<p>Loading checkout...</p>}>
          <Checkout />
        </Suspense>
      </>
    ) : (
      <Navigate replace to={base + "/history"} />
    );
  if (page === "leases")
    return (
      <section className={card}>
        <h2 className={heading}>Lease and application history</h2>
        {!data.agreements.length && (
          <p className="mt-5">No applications yet.</p>
        )}
        {data.agreements.map((a) => (
          <article
            key={a._id}
            className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-brand-line pt-5"
          >
            <div>
              <h3 className="font-bold">Apartment {a.apartmentNo}</h3>
              <p className={muted}>
                {price.format(a.rent)}/mo{" "}
                {a.createdAt &&
                  " - Applied " + new Date(a.createdAt).toLocaleDateString()}
              </p>
            </div>
            <span className="rounded-full bg-brand-peach px-3 py-1 text-sm font-medium text-brand-rust">
              {a === active
                ? "Active lease"
                : a.status === "ended" ? "Lease ended"
                : a.accepted === true
                  ? "Approved"
                  : a.accepted === false
                    ? "Declined"
                    : "Pending"}
            </span>
          </article>
        ))}
      </section>
    );
  const overview = !page;
  return (
    <>
      {overview && (
        <section className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
          <article className="relative isolate flex min-h-60 flex-col items-start justify-between gap-5 overflow-hidden rounded-[1.35rem] bg-brand-navy p-6 text-white sm:p-8">
            <img
              src="/buildings/Build2.jpg"
              alt=""
              className="absolute inset-0 -z-20 size-full object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-r from-brand-ink/95 via-brand-navy/85 to-brand-navy/35" />
            <p className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-sm backdrop-blur">
              <FiHome className="text-brand-orange" size={20} />
              {active
                ? "Active lease"
                : current
                  ? "Application pending"
                  : "Your apartment search"}
            </p>
            <div>
              <h2 className="text-3xl font-bold wrap-anywhere">
                {current
                  ? "Apartment " + current.apartmentNo
                  : "Find your next home"}
              </h2>
              <p className="mt-2 text-sm text-white/80">
                {current
                  ? [
                      current.block || current.blockName
                        ? "Block " + (current.block ?? current.blockName)
                        : null,
                      (current.floor ?? current.floorNo) != null
                        ? "Floor " + (current.floor ?? current.floorNo)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" - ") || "Lease details available"
                  : "Browse apartments, save favorites, and request a visit."}
              </p>
            </div>
            <Link
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-navy"
              to={current ? base + "/leases" : "/apartments"}
            >
              {current ? "View agreement" : "Browse apartments"}{" "}
              <FiArrowRight />
            </Link>
          </article>
          <div className="grid gap-5">
            {active ? (
              <Rent report={data} active={active} base={base} />
            ) : (
              <section className={card}>
                <h2 className={heading}>Rent payments</h2>
                <p className="my-3">
                  {current
                    ? "Rent becomes available after approval."
                    : "No active lease yet."}
                </p>
                <Link className={more} to="/apartments">
                  Find an apartment <FiArrowRight />
                </Link>
              </section>
            )}
            <section className={card}>
              <FiHeart className={tileIcon} />
              <h2 className={heading}>Saved apartments</h2>
              <p className="my-3">
                {ids.length
                  ? `${ids.length} saved apartment${ids.length === 1 ? "" : "s"}`
                  : "No saved apartments yet."}
              </p>
              <Link className={more} to={base + "/saved"}>
                View saved <FiArrowRight />
              </Link>
            </section>
          </div>
        </section>
      )}
      {overview && <NextVisit base={base} />}
      {(page === "history" || overview) && (
        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className={heading}>Payment history</h2>
            {overview && (
              <Link className={more} to={base + "/history"}>
                See all <FiArrowRight />
              </Link>
            )}
          </div>
          {!data.payments.length ? (
            <p className="mt-4">No payments recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-line text-brand-muted">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Invoice</th>
                    <th className="py-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(overview ? data.payments.slice(0, 4) : data.payments).map(
                    (p) => (
                      <tr
                        key={p._id || p.invoiceId}
                        className="border-b border-brand-line/60"
                      >
                        <td className="py-3 pr-4">
                          {new Date(p.date).toLocaleDateString()}
                        </td>
                        <td className="py-3 pr-4">{p.invoiceId}</td>
                        <td className="py-3">{price.format(p.amount)}</td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}

export default function TenantDashboard() {
  const { user } = useAuth();
  const { role, loading, ownerStatus } = useUserInfo();
  const [revision, refresh] = useState(0);
  const { section = "" } = useParams();
  const page = [
    "leases",
    "history",
    "saved",
    "visits",
    "announcements",
    "profile",
    "payment",
  ].includes(section)
    ? section
    : "";
  const base = "/dashboard/" + (role || "user");
  if (loading) return <p className="p-8">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!role) return <p role="alert">Could not verify tenant access.</p>;
  if (role === "admin") return <Navigate to="/dashboard/admin" replace />;
  return (
    <Workspace
      workspace="Tenant"
      tabs={tabs}
      active={page === "payment" ? "history" : page}
      href={(id) => base + (id ? "/" + id : "")}
      title={
        tabs.find(
          ([id]) => id === (page === "payment" ? "history" : page),
        )?.[1] || "Overview"
      }
      switchTo="/dashboard/owner"
      switchLabel={
        ownerStatus === "approved" ? "Owner dashboard" : "Owner access"
      }
      refresh={page !== "payment" ? () => refresh((n) => n + 1) : undefined}
      action={
        <Link className={action} to="/apartments">
          Browse apartments
        </Link>
      }
    >
      {page === "saved" ? (
        <Suspense fallback={<p>Loading saved apartments...</p>}>
          <Saved embedded />
        </Suspense>
      ) : page === "visits" ? (
        <Visits embedded />
      ) : page === "announcements" ? (
        <>
          <AccountUpdates key={user.uid} />
          <h2 className={heading}>Public announcements</h2>
          <Announcement />
        </>
      ) : page === "profile" ? (
        <section className={card}>
          <h2 className={heading}>My profile</h2>
          <p className="mt-3">
            <strong>Name:</strong> {user.displayName || "-"}
          </p>
          <p className="mt-2 wrap-anywhere">
            <strong>Email:</strong> {user.email}
          </p>
        </section>
      ) : (
        <Finances key={page + user.uid + revision} page={page} base={base} />
      )}
    </Workspace>
  );
}
