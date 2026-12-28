import LoadingPage, { AccessRetry } from "../../Components/LoadingPage";
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";
import { FiCheck, FiChevronLeft, FiChevronRight, FiClock, FiSearch, FiShield, FiUserCheck, FiUserX } from "react-icons/fi";
import { api } from "../../api";
import useUserInfo from "../../hooks/useUserInfo";
import useAuth from "../../hooks/useAuth";

import OwnerDashboard from "./OwnerDashboard";
type Applicant = {
  email: string;
  name?: string;
  ownership: {
    reference: string;
    status: "pending" | "approved" | "revoked";
    requestedAt: string;
  };
};
const action =
  "inline-block rounded-full bg-brand-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-ink disabled:opacity-50";
const card = "mt-6 rounded-2xl border border-brand-line bg-white p-6 shadow-sm";

export default function OwnerAccess() {
  const { user } = useAuth();
  const { role, ownerStatus, loading, retry } = useUserInfo();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (loading) return <LoadingPage label="Opening your workspace" />;
  if (retry) return <AccessRetry retry={retry} />;
  if (!role || !user)
    return <p>Unable to confirm account access. Please reload.</p>;
  if (role === "admin")
    return <Navigate replace to="/dashboard/admin/owners" />;
  if (ownerStatus === "approved")
    return <OwnerDashboard key={user.uid} role={role} />;
  async function apply() {
    setBusy(true);
    try {
      await api.post("/owner-access");
      window.location.reload();
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  return (
    <main className="min-h-dvh bg-brand-ivory px-[5%] py-12 text-brand-navy">
      <div className="mx-auto max-w-4xl">
        <nav className="mb-12 flex justify-between text-sm font-medium">
          <Link to="/">SuiteLease</Link>
          <Link to={"/dashboard/" + role}>Tenant dashboard →</Link>
        </nav>
        <p className="mb-3 text-xs uppercase tracking-widest text-brand-rust">
          Property owner
        </p>
        <h1 className="text-4xl font-bold">Owner access</h1>
        <section className={card}>
          {ownerStatus === "pending" ? (
            <p>
              Your request is pending admin review. You can continue using your
              tenant dashboard.
            </p>
          ) : ownerStatus === "revoked" ? (
            <p>
              Owner access has been revoked. Contact an administrator for
              review.
            </p>
          ) : (
            <>
              <p className="mb-5">
                {ownerStatus === "rejected"
                  ? "Your previous request was declined. You may reapply."
                  : "Request admin approval to view apartments assigned to your account. Your tenant access will stay active."}
              </p>
              <button className={action} disabled={busy} onClick={apply}>
                Request owner access
              </button>
              {error && (
                <p role="alert">
                  Unable to apply. Refresh to check your status.
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

type Status = Applicant["ownership"]["status"];
type Decision = "approved" | "rejected" | "revoked";
const groups = [
  ["pending", "Pending", FiClock, "bg-brand-peach text-brand-rust"],
  ["approved", "Approved", FiUserCheck, "bg-emerald-50 text-emerald-800"],
  ["revoked", "Revoked", FiUserX, "bg-rose-50 text-rose-800"],
] as const;
const pageSize = 8;
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const secondary = "rounded-full border border-brand-line bg-white px-4 py-2 text-sm font-medium hover:border-brand-navy disabled:opacity-50";

function decisionLabel(person: Applicant, decision: Decision) {
  if (decision === "revoked") return "Revoke access";
  if (decision === "rejected") return "Decline";
  return person.ownership.status === "revoked" ? "Restore access" : "Approve";
}

export function OwnerReviews() {
  const [people, setPeople] = useState<Applicant[]>();
  const [revision, refresh] = useState(0);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [choice, setChoice] = useState<{ reference: string; decision: Decision }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api.get<Applicant[]>("/owner-access/team", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setPeople(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load owner requests. Please refresh.");
      });
    return () => controller.abort();
  }, [revision]);

  function reload() {
    setChoice(undefined);
    setPeople(undefined);
    refresh(n => n + 1);
  }

  async function review(person: Applicant, decision: Decision) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.post("/owner-access/review", { reference: person.ownership.reference, decision });
      setNotice(decision === "rejected"
        ? "Request declined for " + person.email + "."
        : "Owner access " + decision + " for " + person.email + ".");
    } catch {
      setError("Could not save the decision. Check the refreshed status before trying again.");
    } finally {
      setBusy(false);
      reload();
    }
  }

  function reset(next: Status | "all", search: string) {
    setQuery(search);
    setFilter(next);
    setPage(1);
    setChoice(undefined);
  }

  const results = groups.flatMap(([status]) =>
    (people ?? []).filter(person =>
      person.ownership.status === status && (filter === "all" || status === filter) &&
      [person.name, person.email].join(" ").toLowerCase().includes(query.trim().toLowerCase())
    )
  );
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;

  return (
    <section className="@container space-y-5 text-brand-navy" aria-label="Owner access">
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 wrap-anywhere">{notice}</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-900">
        {error} <button className="font-semibold underline" onClick={() => { setError(""); reload(); }}>Refresh</button>
      </p>}
      {!people && !error && (
        <div role="status" aria-busy="true" className="space-y-4">
          <span className="sr-only">Loading owner requests…</span>
          <div className="grid grid-cols-3 gap-2 @lg:gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl border border-brand-navy/10 bg-white p-4 shadow-sm">
                <div className="size-10 animate-pulse rounded-xl bg-brand-navy/[.06]" />
                <div className="mt-3 h-3 w-16 animate-pulse rounded bg-brand-navy/[.06]" />
                <div className="mt-2 h-7 w-10 animate-pulse rounded bg-brand-navy/[.06]" />
              </div>
            ))}
          </div>
          <div className="overflow-hidden rounded-3xl border border-brand-navy/10 bg-white shadow-sm">
            <div className="border-b border-brand-line p-5"><div className="h-6 w-36 animate-pulse rounded bg-brand-navy/[.06]" /></div>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4 border-b border-brand-line/70 px-5 py-4 last:border-b-0">
                <div className="size-10 animate-pulse rounded-full bg-brand-navy/[.06]" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3.5 w-40 max-w-full animate-pulse rounded bg-brand-navy/[.06]" />
                  <div className="h-3 w-56 max-w-full animate-pulse rounded bg-brand-navy/[.06]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {people && <>
        <div className="grid grid-cols-3 gap-2 @lg:gap-4" role="group" aria-label="Filter by owner status">
          {groups.map(([status, label, Icon, tone]) => {
            const selected = filter === status;
            return (
              <button key={status} aria-pressed={selected} disabled={busy}
                onClick={() => reset(selected ? "all" : status, query)}
                className={"flex min-w-0 cursor-pointer flex-col items-start gap-2 rounded-2xl border p-3 text-left shadow-sm transition-colors @lg:flex-row @lg:items-center @lg:gap-4 @lg:p-5 " +
                  (selected ? "border-brand-navy bg-brand-navy text-white" : "border-brand-navy/10 bg-white hover:border-brand-orange")}>
                <Icon aria-hidden className={"size-8 shrink-0 rounded-xl p-2 @lg:size-12 @lg:p-3 " + tone} />
                <span className="flex flex-col gap-1">
                  <span className="text-xs font-medium @lg:text-sm">{label}</span>
                  <strong className="font-heading text-2xl leading-none tabular-nums @lg:text-3xl">
                    {people.filter(p => p.ownership.status === status).length}
                  </strong>
                </span>
              </button>
            );
          })}
        </div>
        <div className="overflow-hidden rounded-3xl border border-brand-navy/10 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 @lg:px-6">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold">{filter === "all" ? "All requests" : groups.find(g => g[0] === filter)?.[1] + " requests"}</h2>
              {filter !== "all" && <button disabled={busy} className="text-sm font-medium text-brand-rust hover:underline" onClick={() => reset("all", query)}>Show all</button>}
            </div>
            <label className="flex w-full items-center gap-2 rounded-xl border border-brand-line px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-brand-navy @2xl:w-72">
              <FiSearch className="shrink-0 text-brand-muted" aria-hidden />
              <input type="search" placeholder="Search name or email" aria-label="Search name or email" disabled={busy}
                className="min-w-0 flex-1 text-sm outline-none" value={query} onChange={e => reset(filter, e.target.value)} />
            </label>
          </div>
          <p className="flex items-start gap-2 bg-brand-ivory px-5 py-3 text-sm leading-5 text-brand-muted @lg:px-6">
            <FiShield className="mt-0.5 shrink-0 text-brand-rust" aria-hidden />
            Verify identity and authorization before granting access. Assign apartments separately.
          </p>
          <div className="divide-y divide-brand-line">
            {results.slice(start, start + pageSize).map(person => {
              const { status, reference, requestedAt } = person.ownership;
              const decision = choice?.reference === reference ? choice.decision : undefined;
              const name = person.name?.trim() || person.email.split("@")[0];
              const initials = name.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
              const next = status === "approved" ? "revoked" : "approved";
              return (
                <article key={reference} className="p-5 @lg:px-6">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex min-w-0 flex-1 basis-52 items-center gap-3">
                      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-navy/5 text-sm font-bold">{initials}</span>
                      <div className="min-w-0 wrap-anywhere">
                        <h3 className="font-bold">{name}</h3>
                        <a className="text-sm text-brand-muted hover:underline" href={"mailto:" + encodeURIComponent(person.email).replace("%40", "@")}>{person.email}</a>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 @3xl:w-44 @3xl:flex-col @3xl:items-start @3xl:gap-1">
                      <span className={"rounded-full px-2.5 py-1 text-xs font-medium capitalize " + groups.find(g => g[0] === status)?.[3]}>{status}</span>
                      <span className="text-xs text-brand-muted">Requested {date.format(new Date(requestedAt))}</span>
                    </div>
                    {!decision && <div className="flex w-full items-center justify-end gap-2 @2xl:w-52">
                      {status === "pending" && <button className={secondary} disabled={busy} onClick={() => setChoice({ reference, decision: "rejected" })}>Decline</button>}
                      <button className={next === "revoked" ? secondary + " text-rose-800" : action} disabled={busy} onClick={() => setChoice({ reference, decision: next })}>
                        {status === "pending" && <FiCheck className="mr-1 inline" aria-hidden />}
                        {decisionLabel(person, next)}
                      </button>
                    </div>}
                  </div>
                  {decision && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-navy/5 p-4 text-sm">
                      <p className="min-w-0 flex-1 basis-52 wrap-anywhere">
                        {decision === "rejected" ? "Decline the request from " : decision === "revoked" ? "Remove owner access for " : "Grant owner access to "}
                        <strong>{person.email}</strong>?
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button disabled={busy} className={secondary} onClick={() => setChoice(undefined)}>Cancel</button>
                        <button disabled={busy} className={decision === "approved" ? action : "rounded-full bg-rose-800 px-4 py-2 text-white"} onClick={() => review(person, decision)}>
                          {busy ? "Saving..." : "Confirm"}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          {!results.length && <div className="p-10 text-center">
            <FiUserCheck aria-hidden className="mx-auto mb-3 size-12 rounded-2xl bg-brand-peach p-3 text-brand-rust" />
            <h3 className="font-bold">{!people.length ? "No owner requests yet" : query ? "No matching accounts" : "No " + filter + " requests"}</h3>
            {(query || filter !== "all") && <button onClick={() => reset("all", "")} className="mt-3 text-sm font-semibold text-brand-rust">Clear filters</button>}
          </div>}
          {pages > 1 && <div className="flex items-center justify-between border-t border-brand-line px-5 py-4 text-sm">
            <span>Page {current} of {pages}</span>
            <div className="flex gap-2">
              <button className={secondary} aria-label="Previous page" disabled={busy || current === 1} onClick={() => { setChoice(undefined); setPage(current - 1); }}><FiChevronLeft /></button>
              <button className={secondary} aria-label="Next page" disabled={busy || current === pages} onClick={() => { setChoice(undefined); setPage(current + 1); }}><FiChevronRight /></button>
            </div>
          </div>}
        </div>
      </>}
    </section>
  );
}
