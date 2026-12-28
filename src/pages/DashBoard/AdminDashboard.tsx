import DepositDisputes from "./DepositDisputes";
import { useEffect, useState, type ReactNode } from "react";
import {
  Link,
  Outlet,
  useOutletContext,
  useLocation,
  useSearchParams,
} from "react-router";
import {
  FiMail,
  FiKey,
  FiClock,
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
  FiAlertCircle,
  FiRefreshCw,
} from "react-icons/fi";
import { AccessEditor, permissions, type Account } from "./AdminPermissions";
import { FiShield, FiCalendar } from "react-icons/fi";
import { api } from "../../api";
import useAuth from "../../hooks/useAuth";
import Workspace, { panelStyle } from "./Workspace";
import { price } from "../Apartments/listing";
import {
  SkeletonBlock,
  SkeletonChart,
  SkeletonStat,
  SkeletonStatus,
  SkeletonTable,
} from "../../Components/Skeleton";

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
  const [session, reload] = useState(0);
  return (
    <Load<Access>
      key={user?.uid + location.pathname + ":" + session}
      url="/admin/session"
    >
      {(access) => (
        <AdminShell access={access} reload={() => reload((n) => n + 1)} />
      )}
    </Load>
  );
}
function AdminShell({
  access,
  reload,
}: {
  access: Access;
  reload: () => void;
}) {
  const { user } = useAuth();
  const path = useLocation().pathname.split("/")[3] || "";
  const [revision, setRevision] = useState(0);
  const visible = tabs.filter(
    ([id]) =>
      access.full || !id || id === "profile" || access.permissions.includes(id),
  );
  const allowed = visible.some(([id]) => id === path);
  const label = tabs.find(([id]) => id === path)?.[1] || "Overview";
  const roleLabel = access.full ? "Full admin" : "Delegated admin";
  const toolCount = visible.filter(([id]) => id && id !== "profile").length;
  return (
    <Workspace
      workspace="Admin"
      active={path}
      tabs={visible}
      title={path ? label : "Platform overview"}
      href={href}
      switchTo="/"
      switchLabel="View website"
      sidebarFooter={
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.16em] text-white/45">
            <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden />
            Signed in
          </p>
          <p className="mt-2 truncate text-sm font-semibold text-white">
            {user?.displayName || "Administrator"}
          </p>
          <p className="mt-0.5 truncate text-xs text-white/55">{user?.email || ""}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85">
              {roleLabel}
            </span>
            <span className="inline-flex rounded-full bg-brand-orange/15 px-2.5 py-1 text-[11px] font-medium text-brand-orange">
              {access.full ? "All admin tools" : toolCount + " tools assigned"}
            </span>
          </div>
        </div>
      }
      refresh={
        path === "profile"
          ? reload
          : [
                "",
                "members",
                "payments",
                "owners",
                "properties",
                "requests",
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
          [
            "",
            "members",
            "payments",
            "permissions",
            "owners",
            "properties",
            "requests",
            "inquiries",
            "announcements",
            "coupons",
            "profile",
          ].includes(path)
            ? "space-y-5"
            : panelStyle
        }
      >
        {!allowed ? (
          <div role="alert" className={panelStyle + " text-center"}>
            <FiShield aria-hidden className="mx-auto mb-3 size-12 rounded-2xl bg-brand-peach p-3 text-brand-rust" />
            <p className="font-semibold">You do not have access to this page.</p>
            <p className="mt-1 text-sm text-brand-muted">Ask a full administrator if you need this tool.</p>
            <Link className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-ink" to={base}>
              Open your workspace <FiArrowRight aria-hidden />
            </Link>
          </div>
        ) : !path && !access.full ? (
          <section className={panelStyle}>
            <div className="flex flex-wrap items-start gap-4">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-peach text-brand-rust">
                <FiShield size={22} aria-hidden />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-brand-muted">Delegated access</p>
                <h2 className={title + " mt-1"}>Your assigned tools</h2>
                <p className="mt-2 text-sm leading-6 text-brand-muted">
                  You have delegated admin access. These are the tools a full administrator assigned to you.
                </p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {permissions
                .filter(([id]) => access.permissions.includes(id))
                .map(([id, name, desc, Icon]) => (
                  <Link
                    key={id}
                    to={href(id)}
                    className="group rounded-2xl border border-brand-line bg-brand-ivory/40 p-5 transition hover:-translate-y-0.5 hover:border-brand-orange hover:bg-white hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Icon className="size-11 rounded-2xl bg-brand-peach p-2.5 text-brand-rust" aria-hidden />
                      <FiArrowRight aria-hidden className="mt-1 text-brand-muted transition group-hover:translate-x-1 group-hover:text-brand-rust" />
                    </div>
                    <strong className="mt-4 block text-brand-navy">{name}</strong>
                    <p className="mt-1 text-sm leading-6 text-brand-muted">{desc}</p>
                  </Link>
                ))}
            </div>
          </section>
        ) : (
          <Outlet context={{ access, visible }} />
        )}
      </div>
    </Workspace>
  );
}

function AdminSkeleton() {
  return (
    <SkeletonStatus label="Loading admin dashboard…" className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonStat key={i} />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className={panelStyle}>
          <SkeletonBlock className="h-6 w-44" />
          <SkeletonBlock className="mt-2 h-3 w-64 max-w-full" />
          <SkeletonChart />
        </div>
        <div className={panelStyle}>
          <SkeletonBlock className="h-6 w-36" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <SkeletonBlock className="size-9 rounded-xl" />
                <SkeletonBlock className="h-3 flex-1" />
                <SkeletonBlock className="h-4 w-8" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={panelStyle}>
        <SkeletonBlock className="h-6 w-40" />
        <div className="mt-5 space-y-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 border-t border-brand-line pt-4">
              <SkeletonBlock className="size-9 rounded-full" />
              <div className="min-w-0 flex-1">
                <SkeletonBlock className="h-3.5 w-44 max-w-full" />
                <SkeletonBlock className="mt-2 h-3 w-28" />
              </div>
              <SkeletonBlock className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonStatus>
  );
}

function Load<T>({
  url,
  children,
  skeleton,
}: {
  url: string;
  children: (data: T) => ReactNode;
  skeleton?: ReactNode;
}) {
  const [result, setResult] = useState<{ url: string; data?: T; error?: boolean }>();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<T>(url, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ url, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ url, error: true });
      });
    return () => controller.abort();
  }, [url, version]);
  if (result?.url !== url)
    return skeleton ?? (
      <SkeletonStatus label="Loading records…" className={panelStyle}>
        <div aria-hidden="true" className="space-y-4">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="size-10 rounded-xl" />
            <div className="min-w-0 flex-1">
              <SkeletonBlock className="h-4 w-40 max-w-full" />
              <SkeletonBlock className="mt-2 h-3 w-56 max-w-full" />
            </div>
          </div>
          {[0, 1, 2].map((i) => (
            <SkeletonBlock key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </SkeletonStatus>
    );
  if (result.error || !result.data)
    return (
      <div role="alert" className={panelStyle + " text-center"}>
        <FiAlertCircle aria-hidden className="mx-auto mb-3 size-12 rounded-2xl bg-rose-50 p-3 text-rose-700" />
        <p className="font-semibold">Unable to load these records.</p>
        <p className="mt-1 text-sm text-brand-muted">Check your connection and try again.</p>
        <button
          type="button"
          onClick={() => setVersion((n) => n + 1)}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-ink"
        >
          <FiRefreshCw aria-hidden /> Try again
        </button>
      </div>
    );
  return children(result.data);
}

export function Overview() {
  return (
    <Load<Summary> url="/admin/summary" skeleton={<AdminSkeleton />}>
      {(data) => {
        const current = data.months[data.months.length - 1];
        const peak = Math.max(1, ...data.months.map((m) => m.amount));
        const cards = [
          [
            "Rent collected",
            price.format(current.amount),
            monthName(current.month),
            href("payments?month=" + current.month),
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
                        monthName(m.month) + " · " + price.format(m.amount) + " · " + m.count + " payments"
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
                    : "You're all caught up."}
                </p>
                {tasks.map(([name, count, path, Icon]) => (
                  <Link
                    key={path}
                    to={href(path)}
                    className="group flex items-center gap-3 rounded-xl border-b border-brand-line/70 px-1 py-3.5 text-sm font-medium transition last:border-none hover:bg-brand-ivory hover:text-brand-rust"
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
  if (payments) return <><DepositDisputes /><PaymentDirectory /></>;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const query = new URLSearchParams();
  for (const key of ["role", "q", "page"]) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  const url = "/admin/accounts?" + query;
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
        <button className={button}>
          <FiSearch />
          Search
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
      <Load<Page<Account>>
        key={revision}
        url={url}
        skeleton={
          <SkeletonStatus label="Loading accounts…" className="mt-6 block">
            <SkeletonTable rows={6} />
          </SkeletonStatus>
        }
      >
        {(data) => {
          const q = (params.get("q") || "").trim().toLowerCase();
          return (
            <>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <p className={muted}>{data.total} accounts</p>
                {(params.get("q") || params.get("role")) && (
                  <p className="text-xs text-brand-muted">Showing filtered results</p>
                )}
              </div>
              {!data.items.length ? (
                <div className="mt-4 rounded-2xl border border-dashed border-brand-line bg-brand-ivory/40 px-6 py-10 text-center">
                  <FiUsers aria-hidden className="mx-auto mb-3 size-12 rounded-2xl bg-white p-3 text-brand-muted" />
                  <p className="font-semibold">No accounts found</p>
                  <p className="mt-1 text-sm text-brand-muted">Try a different name, email, or account type.</p>
                </div>
              ) : (
                <div className="mt-4 overflow-hidden rounded-2xl border border-brand-line bg-white">
                  {data.items.map((u) => {
                    const name = u.displayName || u.name || "Unnamed account";
                    const initials = name
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")
                      .toUpperCase() || "?";
                    return (
                      <article
                        key={u.email}
                        className="flex flex-col gap-4 border-b border-brand-line/70 px-4 py-4 last:border-b-0 sm:px-5 lg:flex-row lg:items-center"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-peach text-sm font-bold text-brand-rust" aria-hidden="true">
                            {initials}
                          </span>
                          <div className="min-w-0 wrap-anywhere">
                            <h2 className="font-semibold text-brand-navy">{name}</h2>
                            <p className="text-sm text-brand-muted">{u.email}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                          <span className="rounded-full bg-brand-ivory px-3 py-1 text-xs font-semibold capitalize text-brand-navy ring-1 ring-brand-line">
                            {u.role}
                          </span>
                          {u.ownership?.status && (
                            <Link
                              className="rounded-full bg-brand-peach/60 px-3 py-1 text-xs font-medium text-brand-rust hover:bg-brand-peach"
                              to={href("owners")}
                            >
                              Owner · {u.ownership.status}
                            </Link>
                          )}
                          {access ? (
                            <AccessEditor
                              account={u}
                              autoOpen={Boolean(q) && u.email.toLowerCase() === q}
                              onSave={(text) => {
                                setMessage(text);
                                refresh((n) => n + 1);
                              }}
                            />
                          ) : u.role === "member" ? (
                            <button
                              className="rounded-full border border-brand-line px-4 py-2 text-sm font-medium hover:border-brand-rust hover:text-brand-rust disabled:opacity-50"
                              disabled={busy}
                              onClick={() => remove(u.email)}
                            >
                              Remove membership
                            </button>
                          ) : (
                            <Link
                              className="inline-flex items-center gap-1 rounded-full border border-brand-line px-4 py-2 text-sm font-medium text-brand-rust hover:border-brand-rust"
                              to={href("permissions?q=" + encodeURIComponent(u.email))}
                            >
                              Permissions <FiChevronRight className="inline" />
                            </Link>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              {(page > 1 || data.pages > 1) && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-brand-line pt-4 text-sm">
                  <button
                    disabled={page <= 1}
                    className={button}
                    onClick={() => jump(page - 1)}
                  >
                    Previous
                  </button>
                  <span className="text-brand-muted">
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
          );
        }}
      </Load>
    </section>
  );
}
export function AdminAccount() {
  const { user } = useAuth();
  const { access, visible } = useOutletContext<{
    access: Access;
    visible: (typeof tabs)[number][];
  }>();
  const [brokenPhoto, setBrokenPhoto] = useState(false);
  const name =
    user?.displayName?.trim() || user?.email?.split("@")[0] || "Administrator";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const tools = visible.filter(([id]) => id && id !== "profile");
  const providers = user?.providerData
    ?.map(({ providerId }) =>
      providerId === "password"
        ? "Email and password"
        : providerId === "google.com"
          ? "Google"
          : providerId,
    )
    .join(", ");
  const formatDate = (value?: string, time = false) =>
    value && Number.isFinite(Date.parse(value))
      ? new Date(value).toLocaleString("en-US", {
          dateStyle: "medium",
          ...(time ? { timeStyle: "short" } : {}),
        })
      : "Unavailable";

  return (
    <div className="@container space-y-5">
      <section className="relative isolate flex flex-wrap items-center gap-5 overflow-hidden rounded-3xl bg-brand-navy p-6 text-white @lg:p-8">
        <img
          src="/buildings/Build3.jpg"
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-brand-ink via-brand-navy/95 to-brand-navy/60" />
        <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-white/30 bg-brand-peach bg-clip-padding font-heading text-2xl font-bold text-brand-navy @lg:size-24">
          {user?.photoURL && !brokenPhoto ? (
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
        <div className="min-w-0 flex-1 basis-44">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/90">
            <FiShield
              className="shrink-0 text-brand-orange"
              size={16}
              aria-hidden
            />
            {access.full ? "Full administrator" : "Delegated administrator"}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight wrap-anywhere @lg:text-3xl">
            {name}
          </h2>
          <p className="mt-1 text-sm text-white/85 wrap-anywhere">
            {user?.email}
          </p>
        </div>
        {access.full && (
          <Link
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-medium text-brand-navy hover:bg-brand-peach"
            to={href("permissions")}
          >
            Manage permissions <FiArrowRight aria-hidden />
          </Link>
        )}
      </section>
      <div className="grid items-start gap-5 @3xl:grid-cols-[.85fr_1.15fr]">
        <section className={panelStyle}>
          <h2 className={title}>Account details</h2>
          <dl className="mt-3 divide-y divide-brand-line">
            {(
              [
                ["Email address", user?.email || "Unavailable", FiMail],
                ["Sign-in method", providers || "Unavailable", FiKey],
                [
                  "Account created",
                  formatDate(user?.metadata?.creationTime),
                  FiCalendar,
                ],
                [
                  "Last sign-in",
                  formatDate(user?.metadata?.lastSignInTime, true),
                  FiClock,
                ],
              ] as const
            ).map(([label, value, Icon]) => (
              <div className="relative py-4 pl-9 last:pb-0" key={label}>
                <dt className={muted}>
                  <Icon
                    className="absolute top-5 left-0 size-5 text-brand-rust"
                    aria-hidden
                  />
                  {label}
                </dt>
                <dd className="mt-1 font-medium wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={panelStyle}>
          <h2 className={title}>
            Workspace access
            <span className="ml-2 rounded-full bg-brand-navy/5 px-2.5 py-1 text-sm">
              {tools.length}
            </span>
          </h2>
          <p className="mt-2 text-sm leading-6 text-brand-muted">
            {access.full
              ? "You have access to all admin tools."
              : "A full administrator can change your assigned tools."}
          </p>
          <nav
            aria-label="Available admin tools"
            className="mt-5 grid gap-2 @lg:grid-cols-2 @3xl:grid-cols-1 @5xl:grid-cols-2"
          >
            {tools.map(([id, label, Icon]) => (
              <Link
                key={id}
                to={href(id)}
                className="group flex min-w-0 items-center gap-2 rounded-xl border border-brand-line p-2.5 text-sm font-medium transition-colors hover:border-brand-orange hover:bg-brand-ivory"
              >
                <Icon
                  aria-hidden
                  className="size-8 shrink-0 rounded-lg bg-brand-peach p-2 text-brand-rust"
                />
                {label}
                <FiChevronRight
                  aria-hidden
                  className="ml-auto shrink-0 text-brand-muted group-hover:text-brand-rust"
                />
              </Link>
            ))}
          </nav>
          {!tools.length && (
            <p className="text-sm text-brand-muted">No tools assigned.</p>
          )}
        </section>
      </div>
    </div>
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
        <section className="rounded-3xl border border-brand-navy/10 bg-white p-5 shadow-sm sm:p-6">
          <h2 className={title + " mb-3"}>Recent listing decisions</h2>
          {items.length === 0 ? (
            <p className={muted}>No decisions recorded yet.</p>
          ) : (
            items.map(({ apartmentNo, decision: d }) => (
              <article
                className="border-t border-brand-line py-4 last:pb-0 wrap-anywhere"
                key={d.id}
              >
                <strong>
                  Apartment {apartmentNo} &middot;{" "}
                  {d.approved ? "Published" : "Changes requested"}
                </strong>
                <p className={muted}>
                  {new Date(d.date).toLocaleString()} &middot; Reviewer{" "}
                  {d.reviewer}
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

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const receiptDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  dateStyle: "medium",
});

function PaymentDirectory() {
  const [params, setParams] = useSearchParams();
  const month = params.get("month") || "";
  const search = params.get("q") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const query = new URLSearchParams();
  if (month) query.set("month", month);
  if (search) query.set("q", search);
  if (page > 1) query.set("page", String(page));
  function jump(next: number) {
    query.set("page", String(next));
    setParams(query);
  }
  return (
    <div className="@container space-y-5">
      <form
        key={params.toString()}
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-brand-navy/10 bg-white p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const next = new URLSearchParams();
          new FormData(event.currentTarget).forEach((value, key) => {
            if (String(value).trim()) next.set(key, String(value).trim());
          });
          setParams(next);
        }}
      >
        <label className="grid min-w-0 flex-1 basis-52 gap-2 text-sm font-medium">
          Find a payment
          <input
            type="search"
            name="q"
            defaultValue={search}
            maxLength={100}
            className={field}
            placeholder="Tenant email or invoice reference"
          />
        </label>
        <label className="grid min-w-0 flex-1 basis-44 gap-2 text-sm font-medium @2xl:max-w-56">
          Receipt month (UTC)
          <input
            type="month"
            name="month"
            min="1900-01"
            max="2099-12"
            defaultValue={month}
            className={field}
          />
        </label>
        <button className={button}>
          <FiSearch aria-hidden />
          Filter
        </button>
        <button
          type="reset"
          className="px-2 py-3 text-sm font-medium text-brand-rust hover:underline"
          onClick={() => setParams({})}
        >
          Clear
        </button>
      </form>
      <Load<Page<Receipt> & { amount: number }>
        url={"/admin/receipts" + (query.size ? "?" + query : "")}
      >
        {(data) => (
          <>
            <section
              aria-label="Payment summary"
              className="grid grid-cols-2 gap-3 @2xl:grid-cols-[1.35fr_1fr_1fr]"
            >
              {(
                [
                  ["Rent collected", dollars.format(data.amount), FiDollarSign],
                  ["Receipts", data.total.toLocaleString(), FiFileText],
                  [
                    "Average payment",
                    data.total ? dollars.format(data.amount / data.total) : "—",
                    FiCreditCard,
                  ],
                ] as const
              ).map(([label, value, Icon], i) => (
                <div
                  key={label}
                  className={
                    "min-w-0 rounded-2xl border p-4 shadow-sm @lg:p-5 " +
                    (i === 0
                      ? "col-span-2 border-brand-navy bg-brand-navy text-white @2xl:col-span-1"
                      : "border-brand-navy/10 bg-white")
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
                    {label}
                    <Icon
                      aria-hidden
                      className={
                        "size-8 rounded-xl p-2 " +
                        (i === 0
                          ? "bg-white/10 text-brand-orange"
                          : "bg-brand-peach text-brand-rust")
                      }
                    />
                  </div>
                  <strong className="mt-3 block font-heading text-xl tabular-nums wrap-anywhere @lg:text-2xl">
                    {value}
                  </strong>
                </div>
              ))}
            </section>
            <section className={panelStyle}>
              <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className={title}>Payment history</h2>
                <span className={muted}>
                  {month ? monthName(month) + " · UTC" : "All months · UTC"}
                </span>
              </header>
              {!data.items.length && (
                <div className="border-t border-brand-line py-9 text-center">
                  <FiInbox
                    aria-hidden
                    className="mx-auto mb-3 size-12 rounded-2xl bg-brand-peach p-3 text-brand-rust"
                  />
                  <p className="font-semibold">
                    {page > 1
                      ? "No more records"
                      : "No payments recorded for this period."}
                  </p>
                  {(month || search || page > 1) && (
                    <button
                      onClick={() => setParams({})}
                      className="mt-2 text-sm font-medium text-brand-rust"
                    >
                      Show all
                    </button>
                  )}
                </div>
              )}
              {data.items.map((item, index) => {
                const billing = item.invoiceId?.match(
                  /-(\d{4}-(?:0[1-9]|1[0-2]))$/,
                )?.[1];
                const received = new Date(item.date);
                return (
                  <details
                    key={item.invoiceId || index}
                    className="group border-t border-brand-line"
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-3 py-4 hover:text-brand-rust @lg:gap-5 [&::-webkit-details-marker]:hidden">
                      <FiCheckCircle
                        className="hidden size-10 shrink-0 rounded-xl bg-emerald-50 p-2.5 text-emerald-800 @lg:block"
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1 wrap-anywhere">
                        <strong className="block text-sm">{item.email}</strong>
                        <span className="text-xs text-brand-muted">
                          Received {receiptDate.format(received)}
                        </span>
                      </span>
                      {billing && (
                        <span className="hidden text-sm text-brand-muted @2xl:inline">
                          {monthName(billing)} rent
                        </span>
                      )}
                      <strong className="text-sm tabular-nums @lg:min-w-28 @lg:text-right @lg:text-base">
                        {dollars.format(item.amount)}
                      </strong>
                      <FiChevronRight
                        aria-hidden
                        className="shrink-0 transition-transform group-open:rotate-90"
                      />
                    </summary>
                    <dl className="mb-4 grid gap-4 rounded-xl bg-brand-ivory p-4 text-sm @2xl:grid-cols-[2fr_1fr_1fr]">
                      <div>
                        <dt className={muted}>Invoice reference</dt>
                        <dd className="select-all wrap-anywhere">
                          {item.invoiceId || "Unavailable"}
                        </dd>
                      </div>
                      <div>
                        <dt className={muted}>Billing month</dt>
                        <dd>{billing ? monthName(billing) : "Unavailable"}</dd>
                      </div>
                      <div>
                        <dt className={muted}>Received at (UTC)</dt>
                        <dd>
                          {received.toLocaleTimeString("en-US", {
                            timeZone: "UTC",
                          })}
                        </dd>
                      </div>
                    </dl>
                  </details>
                );
              })}
              {data.pages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-line pt-4 text-sm">
                  <button
                    disabled={page <= 1}
                    className={button}
                    onClick={() => jump(page - 1)}
                  >
                    Previous
                  </button>
                  Page {page} of {data.pages}
                  <button
                    disabled={page >= data.pages}
                    className={button}
                    onClick={() => jump(page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </Load>
    </div>
  );
}
