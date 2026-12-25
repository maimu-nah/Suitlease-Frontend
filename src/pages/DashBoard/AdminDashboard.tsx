import { useEffect, useState, type ReactNode } from "react";
import { Link, Outlet, useLocation, useSearchParams } from "react-router";
import {
  FiGrid,
  FiUsers,
  FiUserCheck,
  FiHome,
  FiFileText,
  FiCreditCard,
  FiBell,
  FiTag,
  FiUser,
  FiArrowRight,
  FiChevronRight,
  FiInbox,
  FiDollarSign,
  FiSearch,
  FiCheckCircle,
} from "react-icons/fi";
import { AccessEditor, permissions, type Account } from "./AdminPermissions";
import { FiShield, FiCalendar } from "react-icons/fi";
import { api } from "../../api";
import useAuth from "../../hooks/useAuth";
import Workspace, { panelStyle } from "./Workspace";
import { price } from "../Apartments/listing";

const tabs = [
  ["", "Overview", FiGrid],
  ["members", "All users", FiUsers],
  ["permissions", "Permissions", FiShield],
  ["owners", "Owner approvals", FiUserCheck],
  ["properties", "Listing reviews", FiHome],
  ["requests", "Agreement requests", FiFileText],
  ["inquiries", "Listing inquiries", FiInbox],
  ["visits", "Visits & questions", FiCalendar],
  ["payments", "Payments", FiCreditCard],
  ["announcements", "Announcements", FiBell],
  ["coupons", "Coupons", FiTag],
  ["profile", "My profile", FiUser],
] as const;
const base = "/dashboard/admin";
const href = (path: string) => base + (path ? "/" + path : "");
const muted = "text-sm text-brand-muted";
const button =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-navy px-5 py-3 text-sm font-medium text-white hover:bg-brand-ink disabled:opacity-50";
const field =
  "min-w-0 rounded-xl border border-brand-line bg-white px-4 py-3 text-sm";
const title = "text-xl font-bold tracking-tight";
const monthName = (month: string) =>
  new Date(month + "-01T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
type Summary = {
  accounts: number;
  members: number;
  owners: number;
  apartments: number;
  approvals: number;
  listings: number;
  requests: number;
  inquiries: number;
  months: { month: string; amount: number; count: number }[];
};
type Receipt = {
  invoiceId: string;
  date: string;
  amount: number;
  email: string;
};
type Page<T> = { items: T[]; pages: number; total: number };

type Access = { full: boolean; permissions: string[] };
export default function AdminDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  return (
    <Load<Access> key={user?.uid + location.pathname} url="/admin/session">
      {(access) => <AdminShell access={access} />}
    </Load>
  );
}
function AdminShell({ access }: { access: Access }) {
  const { user } = useAuth();
  const path = useLocation().pathname.split("/")[3] || "";
  const [revision, setRevision] = useState(0);
  const visible = tabs.filter(
    ([id]) =>
      access.full || !id || id === "profile" || access.permissions.includes(id),
  );
  const allowed = visible.some(([id]) => id === path);
  const label = tabs.find(([id]) => id === path)?.[1] || "Overview";
  return (
    <Workspace
      workspace="Admin"
      active={path}
      tabs={visible}
      title={path ? label : "Platform overview"}
      href={href}
      switchTo="/"
      switchLabel="View website"
      refresh={
        [
          "",
          "members",
          "payments",
          "profile",
          "inquiries",
          "permissions",
        ].includes(path)
          ? () => setRevision((n) => n + 1)
          : undefined
      }
      action={
        !path &&
        (access.full || access.permissions.includes("announcements")) ? (
          <Link className={button} to={href("announcements")}>
            <FiBell />
            New announcement
          </Link>
        ) : undefined
      }
    >
      <div
        key={user?.uid + ":" + revision}
        className={
          ["", "members", "payments", "permissions"].includes(path)
            ? "space-y-5"
            : panelStyle
        }
      >
        {!allowed ? (
          <div role="alert">
            You do not have access to this page.{" "}
            <Link className="underline" to={base}>
              Open your workspace
            </Link>
          </div>
        ) : !path && !access.full ? (
          <section className={panelStyle}>
            <h2 className={title}>Your assigned tools</h2>
            <p className="mt-1 text-sm text-brand-muted">
              You have delegated admin access.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {permissions
                .filter(([id]) => access.permissions.includes(id))
                .map(([id, name, desc, Icon]) => (
                  <Link
                    key={id}
                    to={href(id)}
                    className="rounded-xl border border-brand-line p-5 hover:border-brand-orange"
                  >
                    <Icon className="mb-4 text-brand-rust" size={22} />
                    <strong>{name}</strong>
                    <p className={muted}>{desc}</p>
                  </Link>
                ))}
            </div>
          </section>
        ) : (
          <Outlet />
        )}
      </div>
    </Workspace>
  );
}

function Load<T>({
  url,
  children,
}: {
  url: string;
  children: (data: T) => ReactNode;
}) {
  const [result, setResult] = useState<{ url: string; data?: T }>();
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<T>(url, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ url, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ url });
      });
    return () => controller.abort();
  }, [url]);
  if (result?.url !== url)
    return (
      <div className={panelStyle} role="status">
        Loading records…
      </div>
    );
  if (!result.data)
    return (
      <p role="alert" className={panelStyle}>
        Unable to load these records. Refresh to try again.
      </p>
    );
  return children(result.data);
}

export function Overview() {
  return (
    <Load<Summary> url="/admin/summary">
      {(data) => {
        const current = data.months[data.months.length - 1];
        const peak = Math.max(1, ...data.months.map((m) => m.amount));
        const cards = [
          [
            "Rent collected",
            price.format(current.amount),
            monthName(current.month),
            "payments?month=" + current.month,
            FiDollarSign,
          ],
          [
            "All users",
            data.accounts,
            data.members +
              (data.members === 1 ? " active member" : " active members"),
            "members",
            FiUsers,
          ],
          [
            "Published listings",
            data.apartments,
            "Apartment catalog",
            "properties",
            FiHome,
          ],
          [
            "Approved owners",
            data.owners,
            "Owner directory",
            "members?role=owner",
            FiUserCheck,
          ],
        ] as const;
        const tasks = [
          ["Owner approvals", data.approvals, "owners", FiUserCheck],
          ["Listing reviews", data.listings, "properties", FiHome],
          ["Agreement requests", data.requests, "requests", FiFileText],
          ["Listing inquiries", data.inquiries, "inquiries", FiInbox],
        ] as const;
        const total = tasks.reduce((n, t) => n + t[1], 0);
        return (
          <>
            <section className="relative isolate overflow-hidden rounded-3xl bg-brand-navy px-6 py-7 text-white sm:px-8">
              <img
                alt=""
                src="/buildings/Build2.jpg"
                className="absolute inset-0 -z-20 size-full object-cover object-center"
              />
              <div className="absolute inset-0 -z-10 bg-linear-to-r from-brand-ink via-brand-navy/90 to-brand-navy/40" />
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.18em]">
                <span className="size-2 rounded-full bg-brand-orange" />
                Review priorities
              </p>
              <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                {total
                  ? total +
                    (total === 1
                      ? " item needs your review"
                      : " items need your review")
                  : "All queues are clear"}
              </h2>
              <div className="mt-5 flex flex-wrap gap-3">
                {total > 0 && (
                  <Link
                    className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-navy"
                    to={href(tasks.find((t) => t[1] > 0)![2])}
                  >
                    Review next <FiArrowRight />
                  </Link>
                )}
                <Link
                  to={href("permissions")}
                  className="inline-flex items-center gap-2 rounded-full border border-white/40 px-4 py-2 text-sm font-medium hover:bg-white/10"
                >
                  <FiShield />
                  Manage access
                </Link>
              </div>
            </section>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {cards.map(([label, value, hint, path, Icon], i) => (
                <Link
                  key={path}
                  to={path === "properties" ? "/apartments" : href(path)}
                  className={
                    "group min-w-0 rounded-[1.35rem] border p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 " +
                    (i
                      ? "border-brand-navy/10 bg-white"
                      : "border-brand-navy bg-brand-navy bg-[radial-gradient(ellipse_at_top_right,#355786,transparent_75%)] text-white")
                  }
                >
                  <div className="flex flex-wrap-reverse items-center justify-between gap-2 text-sm font-medium">
                    {label}
                    <Icon
                      className={
                        "size-9 rounded-xl p-2 " +
                        (i ? "bg-brand-peach text-brand-rust" : "bg-white/10")
                      }
                    />
                  </div>
                  <strong className="mt-4 block font-heading text-2xl tracking-tight wrap-anywhere sm:text-3xl">
                    {value}
                  </strong>
                  <div
                    className={
                      "mt-1 flex items-center justify-between gap-1 text-xs " +
                      (i ? "text-brand-muted" : "text-white/80")
                    }
                  >
                    {hint}
                    <FiArrowRight className="transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              ))}
            </div>
            <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
              <section className={panelStyle}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className={title}>Rent collections</h2>
                  <Link
                    to={href("payments")}
                    className="text-sm font-medium text-brand-rust"
                  >
                    All payments →
                  </Link>
                </div>
                <p className={"mt-1 " + muted}>
                  Last six months · USD · Select a month for receipts
                </p>
                <div className="mt-7 grid grid-cols-6 gap-1 sm:gap-3">
                  {data.months.map((m) => (
                    <Link
                      key={m.month}
                      className="group min-w-0 text-center"
                      aria-label={
                        monthName(m.month) +
                        " · " +
                        price.format(m.amount) +
                        " · " +
                        m.count +
                        " payments"
                      }
                      title={
                        monthName(m.month) + " · " + price.format(m.amount)
                      }
                      to={href("payments?month=" + m.month)}
                    >
                      <div className="flex h-48 flex-col items-center justify-end border-b border-brand-line bg-[repeating-linear-gradient(to_top,transparent_0_47px,#f1f2f5_47px_48px)]">
                        <span className="mb-2 text-[10px] font-semibold sm:text-xs">
                          {new Intl.NumberFormat("en-US", {
                            notation: "compact",
                            style: "currency",
                            currency: "USD",
                            maximumFractionDigits: 1,
                          }).format(m.amount)}
                        </span>
                        <div
                          className={
                            "w-2/3 max-w-12 rounded-t-lg transition group-hover:opacity-70 " +
                            (m === current
                              ? "bg-brand-orange"
                              : "bg-brand-navy")
                          }
                          style={{
                            height: m.amount
                              ? Math.max(3, (m.amount / peak) * 155)
                              : 0,
                          }}
                        />
                      </div>
                      <p className="mt-3 text-xs font-medium text-brand-muted">
                        {monthName(m.month).slice(0, 3)}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
              <section className={panelStyle}>
                <div className="flex items-center justify-between">
                  <h2 className={title}>Review queue</h2>
                  <span className="rounded-full bg-brand-peach px-3 py-1 text-sm font-semibold text-brand-rust">
                    {total} open
                  </span>
                </div>
                <p className={"mt-1 mb-3 " + muted}>
                  {total
                    ? "Choose a queue to take action."
                    : "You’re all caught up."}
                </p>
                {tasks.map(([name, count, path, Icon]) => (
                  <Link
                    key={path}
                    to={href(path)}
                    className="flex items-center gap-3 border-b border-brand-line/70 py-3.5 text-sm font-medium last:border-none hover:text-brand-rust"
                  >
                    <Icon className="size-9 shrink-0 rounded-xl bg-brand-ivory p-2 text-brand-rust" />
                    {name}
                    <strong className="ml-auto">{count}</strong>
                    <FiChevronRight />
                  </Link>
                ))}
              </section>
            </div>
            <Recent />
          </>
        );
      }}
    </Load>
  );
}
function Receipts({ items }: { items: Receipt[] }) {
  return items.length ? (
    items.map((item, i) => (
      <article
        key={i}
        className="mt-4 flex flex-wrap items-center gap-3 border-t border-brand-line pt-4"
      >
        <FiCheckCircle className="size-9 rounded-full bg-emerald-50 p-2 text-emerald-800" />
        <div className="min-w-0 flex-1 basis-40 wrap-anywhere">
          <strong className="text-sm">{item.email}</strong>
          <p className={muted}>
            {new Date(item.date).toLocaleDateString("en-US", {
              timeZone: "UTC",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}{" "}
            · UTC
          </p>
        </div>
        <strong>{price.format(item.amount)}</strong>
      </article>
    ))
  ) : (
    <p className="mt-4 text-brand-muted">
      No payments recorded for this period.
    </p>
  );
}
function Recent() {
  return (
    <section className={panelStyle}>
      <h2 className={title}>Latest payments</h2>
      <Load<Page<Receipt>> url="/admin/receipts">
        {(d) => <Receipts items={d.items.slice(0, 4)} />}
      </Load>
    </section>
  );
}

export function Directory({
  payments = false,
  access = false,
}: {
  payments?: boolean;
  access?: boolean;
}) {
  const [params, setParams] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  const [message, setMessage] = useState("");
  const page = Math.max(1, Number(params.get("page")) || 1);
  const query = new URLSearchParams();
  for (const key of payments ? ["month", "page"] : ["role", "q", "page"]) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  const url = "/admin/" + (payments ? "receipts" : "accounts") + "?" + query;
  function jump(n: number) {
    query.set("page", String(n));
    setParams(query);
  }
  async function remove(email: string) {
    if (
      !window.confirm(
        "Remove membership for " +
          email +
          "? This removes payment access. It does not cancel their lease or delete their account.",
      )
    )
      return;
    setBusy(true);
    try {
      const result = await api.patch(
        "/users/downgrade/" + encodeURIComponent(email),
      );
      setMessage(
        result.data.modifiedCount ? "Membership removed." : "No change made.",
      );
      refresh((n) => n + 1);
    } catch {
      setMessage("Unable to remove membership. Refresh to check the account.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={panelStyle}>
      {access && (
        <div className="mb-6 flex items-start gap-4 rounded-2xl bg-brand-navy p-6 text-white">
          <FiShield className="size-11 shrink-0 rounded-xl bg-white/10 p-2.5 text-brand-orange" />
          <div>
            <h2 className={title}>Delegate admin access</h2>
            <p className="mt-2 text-sm leading-6 text-white/80">
              Choose a standard user to grant specific tools, or edit a
              delegated admin. Full admins, active members and current or
              pending owners are protected.
            </p>
          </div>
        </div>
      )}
      <form
        key={params.toString()}
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const filters = new URLSearchParams();
          new FormData(e.currentTarget).forEach((v, k) => {
            if (String(v).trim()) filters.set(k, String(v).trim());
          });
          setParams(filters);
        }}
      >
        {payments ? (
          <label className="grid gap-1 text-sm font-medium">
            Receipt month (UTC)
            <input
              className={field}
              name="month"
              type="month"
              min="1900-01"
              max="2099-12"
              defaultValue={params.get("month") || ""}
            />
          </label>
        ) : (
          <>
            <label className="grid min-w-0 flex-1 basis-52 gap-1 text-sm font-medium">
              Search users
              <input
                type="search"
                className={field}
                name="q"
                maxLength={100}
                defaultValue={params.get("q") || ""}
                placeholder="Name or email"
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Account type
              <select
                className={field}
                name="role"
                defaultValue={params.get("role") || ""}
              >
                <option value="">All users</option>
                <option value="user">Standard users</option>
                <option value="member">Members</option>
                <option value="owner">Approved owners</option>
                <option value="admin">Admins</option>
              </select>
            </label>
          </>
        )}
        <button className={button}>
          <FiSearch />
          {payments ? "Filter" : "Search"}
        </button>
        <button
          type="reset"
          className="p-3 text-sm font-medium text-brand-rust"
          onClick={() => setParams({})}
        >
          Clear
        </button>
      </form>
      {message && (
        <p className="mt-5" role="status">
          {message}
        </p>
      )}
      <Load<Page<Account & Receipt>> key={revision} url={url}>
        {(data) => (
          <>
            <p className={"mt-6 " + muted}>
              {data.total} {payments ? "payments" : "accounts"}
            </p>
            {payments ? (
              <Receipts items={data.items} />
            ) : (
              data.items.map((u) => (
                <article
                  key={u.email}
                  className="mt-4 flex flex-wrap items-center gap-4 border-t border-brand-line pt-4"
                >
                  <div className="min-w-0 flex-1 basis-48 wrap-anywhere">
                    <h2 className="font-semibold">
                      {u.displayName || u.name || "Unnamed account"}
                    </h2>
                    <p className={muted}>{u.email}</p>
                  </div>
                  <span className="rounded-full bg-brand-ivory px-3 py-1 text-sm capitalize">
                    {u.role}
                  </span>
                  {u.ownership?.status && (
                    <Link
                      className="text-sm text-brand-rust"
                      to={href("owners")}
                    >
                      Owner · {u.ownership.status}
                    </Link>
                  )}
                  {access ? (
                    <AccessEditor
                      account={u}
                      onSave={(text) => {
                        setMessage(text);
                        refresh((n) => n + 1);
                      }}
                    />
                  ) : u.role === "member" ? (
                    <button
                      className="rounded-full border border-brand-line px-4 py-2 text-sm hover:text-brand-rust"
                      disabled={busy}
                      onClick={() => remove(u.email)}
                    >
                      Remove membership
                    </button>
                  ) : (
                    <Link
                      className="text-sm font-medium text-brand-rust"
                      to={href("permissions?q=" + encodeURIComponent(u.email))}
                    >
                      Permissions <FiChevronRight className="inline" />
                    </Link>
                  )}
                </article>
              ))
            )}
            {(page > 1 || data.pages > 1) && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
                <button
                  disabled={page <= 1}
                  className={button}
                  onClick={() => jump(page - 1)}
                >
                  Previous
                </button>
                <span>
                  {page > data.pages
                    ? "No more records"
                    : "Page " + page + " of " + data.pages}
                </span>
                <button
                  disabled={page >= data.pages}
                  className={button}
                  onClick={() => jump(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </Load>
    </section>
  );
}
export function AdminAccount() {
  const { user } = useAuth();
  return (
    <>
      <h2 className={title}>{user?.displayName || "Administrator"}</h2>
      <p className="mt-2 wrap-anywhere">{user?.email}</p>
      <p className="mt-4 text-sm text-brand-muted">
        Administrator · SuiteLease
      </p>
    </>
  );
}

export function ListingAudit() {
  return (
    <Load<
      {
        apartmentNo: string;
        decision: {
          id: string;
          date: string;
          approved: boolean;
          reviewer: string;
          note: string;
        };
      }[]
    > url="/property-audit">
      {(items) => (
        <section className="mt-8 border-t border-brand-line pt-6">
          <h2 className={title}>Recent listing decisions</h2>
          {items.length === 0 ? (
            <p className={muted}>No decisions recorded yet.</p>
          ) : (
            items.map(({ apartmentNo, decision: d }) => (
              <article className="border-b border-brand-line py-4" key={d.id}>
                <strong>
                  {apartmentNo} ?{" "}
                  {d.approved ? "Published" : "Changes requested"}
                </strong>
                <p className={muted}>
                  {new Date(d.date).toLocaleString()} ? Reviewer {d.reviewer}
                </p>
                {d.note && <p className="wrap-anywhere">{d.note}</p>}
              </article>
            ))
          )}
        </section>
      )}
    </Load>
  );
}
