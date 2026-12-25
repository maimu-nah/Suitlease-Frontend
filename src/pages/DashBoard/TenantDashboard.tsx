import LoadingPage, { AccessRetry } from "../../Components/LoadingPage";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import {
  FiArrowRight,
  FiBell,
  FiCalendar,
  FiCopy,
  FiCreditCard,
  FiFileText,
  FiGrid,
  FiHeart,
  FiHome,
  FiMail,
  FiKey,
  FiUser,
} from "react-icons/fi";
import Workspace, { panelStyle, tileIcon } from "./Workspace";
import { api } from "../../api";
import useAuth from "../../hooks/useAuth";
import useUserInfo from "../../hooks/useUserInfo";
import { useFavorites, useSavedIds } from "../../hooks/useFavorite";
import type { Agreement, Payment } from "../../types";
import { viewingTime } from "../Apartments/VisitActions";
import { price } from "../Apartments/listing";
import Visits from "../Apartments/Visits";
import RentalFile from "./RentalFile";
import LeaseTerm from "./LeaseTerm";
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
  const [revision, reload] = useState(0);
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
  }, [revision]);
  if (error)
    return (
      <p role="alert">
        Unable to load your rental records. Use Refresh to try again.
      </p>
    );
  if (!data) return <LoadingPage embedded label="Loading rental records" />;
  const active = data.agreements.find((a) => a._id === data.activeId);
  const pending = data.agreements.filter(
    (a) => a.accepted == null && a.status === "pending",
  );
  const current = active || pending[0];
  const paid = data.payments.some(
    (p) => p.invoiceId === data.activeId + "-" + data.month,
  );
  if (page === "profile")
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold wrap-anywhere">
            {current ? "Apartment " + current.apartmentNo : "No active lease"}
          </h3>
          {current && (
            <span
              className={
                "rounded-full px-3 py-1 text-xs font-medium " +
                (active
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-brand-peach text-brand-rust")
              }
            >
              {active ? "Active lease" : "Application pending"}
            </span>
          )}
        </div>
        {current ? (
          <p className="mt-2 text-sm text-brand-muted">
            {[
              current.blockName || current.block,
              price.format(current.rent) + " / month",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        ) : (
          <p className={"mt-2 " + muted}>
            Your next application will appear here.
          </p>
        )}
        <nav
          aria-label="Rental shortcuts"
          className="mt-5 divide-y divide-brand-line border-t border-brand-line"
        >
          {(
            [
              ["Agreements", "leases", FiFileText],
              ...(active
                ? [["Rent payments", "history", FiCreditCard] as const]
                : []),
              ["Saved apartments", "saved", FiHeart],
            ] as const
          ).map(([label, path, Icon]) => (
            <Link
              key={path}
              to={base + "/" + path}
              className="flex items-center gap-3 py-3 text-sm font-medium last:pb-0 hover:text-brand-rust"
            >
              <Icon className="text-brand-rust" aria-hidden />
              {label}
              {path === "saved" && (
                <span className="text-brand-muted">{ids.length}</span>
              )}
              <FiArrowRight className="ml-auto" aria-hidden />
            </Link>
          ))}
        </nav>
      </>
    );
  if (page === "payment")
    return active && !paid ? (
      <>
        <Link className={more} to={base + "/history"}>
          Back to payment history
        </Link>
        <Suspense fallback={<LoadingPage embedded label="Loading checkout" />}>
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
                : a.status === "signed"
                  ? "Move-in payment due"
                  : a.status === "offered"
                    ? "Ready to sign"
                    : a.status === "ended"
                      ? a.reason === "expired"
                        ? "Lease expired"
                        : "Lease ended"
                      : a.accepted === true
                        ? "Approved"
                        : a.accepted === false
                          ? "Declined"
                          : "Pending"}
            </span>
            {a._id &&
              (a.workflow === 2 || a === active || a.status === "ended") && (
                <RentalFile
                  id={a._id}
                  changed={() => {
                    setData(undefined);
                    reload((n) => n + 1);
                  }}
                />
              )}
            {a === active && (
              <LeaseTerm
                lease={a}
                onChange={() => {
                  setData(undefined);
                  reload((n) => n + 1);
                }}
              />
            )}
          </article>
        ))}
      </section>
    );
  const overview = !page;
  return (
    <>
      {(overview || page === "history") &&
        data.agreements.some(
          (a) => a.status === "signed" || a.status === "offered",
        ) && (
          <Link className={action} to={base + "/leases"}>
            Review agreement &amp; move-in payment <FiArrowRight />
          </Link>
        )}
      {page === "history" && active?._id && (
        <div className={card}>
          <RentalFile
            id={active._id}
            expanded
            changed={() => {
              setData(undefined);
              reload((n) => n + 1);
            }}
          />
        </div>
      )}
      {overview && active?.termOffer && (
        <Link className={action} to={base + "/leases"}>
          Review lease offer <FiArrowRight />
        </Link>
      )}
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
                    ? "Review offers and pay move-in costs in Agreements."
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

function TenantProfile({ base, revision }: { base: string; revision: number }) {
  const { user } = useAuth();
  const [brokenPhoto, setBrokenPhoto] = useState(false);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  if (!user) return null;
  const name =
    user.displayName?.trim() || user.email?.split("@")[0] || "Tenant";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const joined = user.metadata?.creationTime;
  const providers = user.providerData?.map(({ providerId }) =>
    providerId === "google.com"
      ? "Google"
      : providerId === "password"
        ? "Email and password"
        : providerId,
  );
  return (
    <div className="@container space-y-5">
      <section className="relative isolate flex flex-wrap items-center gap-5 overflow-hidden rounded-[1.35rem] bg-brand-navy p-6 text-white sm:p-8">
        <img
          src="/buildings/Build3.jpg"
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-brand-ink via-brand-navy/90 to-brand-navy/45" />
        <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-white/40 bg-brand-peach bg-clip-padding text-2xl font-bold text-brand-navy sm:size-24">
          {user.photoURL && !brokenPhoto ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBrokenPhoto(true)}
              className="size-full object-cover"
            />
          ) : (
            <span aria-hidden>{initials}</span>
          )}
        </div>
        <div className="min-w-0 flex-1 basis-40">
          <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest">
            <span className="h-0.5 w-6 bg-brand-orange" />
            Tenant
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl">
            {name}
          </h2>
          {joined && (
            <p className="mt-2 text-sm text-white/85">
              Member since{" "}
              {new Date(joined).toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </p>
          )}
        </div>
      </section>
      <div className="grid gap-5 @3xl:grid-cols-2">
        <section className={card}>
          <h2 className={heading}>Account details</h2>
          <dl className="mt-4 divide-y divide-brand-line">
            {(
              [
                ["Full name", user.displayName || "Not provided", FiUser],
                ["Email address", user.email || "Not provided", FiMail],
                [
                  "Sign-in method",
                  providers?.join(", ") || "Unavailable",
                  FiKey,
                ],
              ] as const
            ).map(([label, value, Icon]) => (
              <div key={label} className="relative py-4 pl-9 last:pb-0">
                <dt className={muted}>
                  <Icon
                    className="absolute top-5 left-0 size-5 text-brand-rust"
                    aria-hidden
                  />
                  {label}
                </dt>
                <dd className="mt-1 flex items-center justify-between gap-2 font-medium wrap-anywhere">
                  {value}
                  {label === "Email address" && user.email && (
                    <button
                      type="button"
                      aria-label="Copy email address"
                      title="Copy email address"
                      className="shrink-0 rounded-lg p-2 text-brand-muted hover:bg-brand-peach hover:text-brand-rust"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(value);
                          setFeedback("Email copied");
                        } catch {
                          setFeedback(
                            "Select the email address to copy it manually.",
                          );
                        }
                      }}
                    >
                      <FiCopy aria-hidden />
                    </button>
                  )}
                </dd>
                {label === "Email address" && (
                  <dd role="status" className="text-xs text-brand-rust">
                    {feedback}
                  </dd>
                )}
              </div>
            ))}
          </dl>
        </section>
        <section className={card}>
          <h2 className={heading + " mb-5"}>Rental details</h2>
          <Finances key={revision} page="profile" base={base} />
        </section>
      </div>
    </div>
  );
}

export default function TenantDashboard() {
  const favorites = useFavorites();
  const { user } = useAuth();
  const { role, loading, ownerStatus, retry } = useUserInfo();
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
  if (loading) return <LoadingPage label="Opening your workspace" />;
  if (retry) return <AccessRetry retry={retry} />;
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
      refresh={
        page === "saved"
          ? favorites.retry
          : page !== "payment"
            ? () => refresh((n) => n + 1)
            : undefined
      }
      action={
        page !== "saved" && (
          <Link className={action} to="/apartments">
            Browse apartments
          </Link>
        )
      }
    >
      {page === "saved" ? (
        <Suspense
          fallback={<LoadingPage embedded label="Loading saved apartments" />}
        >
          <Saved embedded />
        </Suspense>
      ) : page === "visits" ? (
        <Visits key={user.uid + ":" + revision} embedded />
      ) : page === "announcements" ? (
        <>
          <AccountUpdates key={user.uid} />
          <h2 className={heading}>Public announcements</h2>
          <Announcement />
        </>
      ) : page === "profile" ? (
        <TenantProfile key={user.uid} base={base} revision={revision} />
      ) : (
        <Finances key={page + user.uid + revision} page={page} base={base} />
      )}
    </Workspace>
  );
}
