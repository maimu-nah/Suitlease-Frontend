import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import type { IconType } from "react-icons";
import {
  FiArrowUpRight,
  FiBell,
  FiLogOut,
  FiMenu,
  FiRefreshCw,
  FiX,
} from "react-icons/fi";
import { useAnnouncementInbox } from "../../hooks/useAnnouncements";
import { AuthContext } from "../../context/AuthContext";
import BrandLogo from "../../Components/BrandLogo";
import BackToTop from "../../Components/BackToTop";

const adminPrefetch: Partial<Record<string, () => Promise<unknown>>> = {
  "": () => import("./AdminDashboard"),
  members: () => import("./AdminDashboard"),
  permissions: () => import("./AdminDashboard"),
  owners: () => import("./OwnerAccess"),
  properties: () => import("./PropertyManager"),
  requests: () => import("./AgreementRequests"),
  inquiries: () => import("../OwnerRequest"),
  visits: () => import("../Apartments/Visits"),
  payments: () => import("./AdminDashboard"),
  announcements: () => import("./MakeAnnouncement"),
  coupons: () => import("./ManageCoupon"),
  profile: () => import("./AdminDashboard"),
};

type Props = {
  workspace: "Tenant" | "Owner" | "Admin";
  tabs: ReadonlyArray<readonly [string, string, IconType]>;
  active: string;
  href: (id: string) => string;
  title: string;
  switchTo: string;
  switchLabel: string;
  refresh?: () => void;
  action?: ReactNode;
  children: ReactNode;
  sidebarFooter?: ReactNode;
};
export const panelStyle =
  "min-w-0 rounded-[1.35rem] border border-brand-navy/10 bg-white p-5 shadow-[0_5px_22px_rgba(15,36,72,.035)] sm:p-6";
export const tileIcon =
  "mb-4 size-11 rounded-2xl bg-brand-peach p-3 text-brand-rust";

const adminGroups: Array<{ label: string; ids: string[] }> = [
  { label: "Overview", ids: [""] },
  { label: "People", ids: ["members", "permissions", "owners"] },
  { label: "Listings", ids: ["properties", "inquiries", "visits"] },
  { label: "Finance", ids: ["payments"] },
  { label: "Engagement", ids: ["announcements", "coupons"] },
  { label: "Account", ids: ["profile"] },
];
export default function Workspace({
  workspace,
  tabs,
  active,
  href,
  title,
  switchTo,
  switchLabel,
  refresh,
  action,
  children,
  sidebarFooter,
}: Props) {
  const admin = workspace === "Admin";
  const auth = useContext(AuthContext);
  const { unseen } = useAnnouncementInbox();
  const name = auth?.user?.displayName || auth?.user?.email || workspace;
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const label = tabs.find(([id]) => id === active)?.[1] || title;
  const navKey = location.pathname + location.search;
  useEffect(() => {
    setOpen(false);
    setNavigating(false);
    setRefreshing(false);
    document.title = label + " · " + workspace + " | SuiteLease";
    // Instant top on tab/page change (per plan); in-page anchors animate separately.
    document.documentElement.scrollTop = 0;
  }, [navKey, label, workspace]);
  async function logout() {
    try {
      await auth?.logOut();
      navigate("/login", { replace: true });
    } catch {
      setError(true);
    }
  }
  const tabById = new Map(tabs.map((tab) => [tab[0], tab]));
  const groups = admin
    ? adminGroups
        .map((group) => ({
          ...group,
          items: group.ids
            .map((id) => tabById.get(id))
            .filter((item): item is (typeof tabs)[number] => Boolean(item)),
        }))
        .filter((group) => group.items.length)
    : [{ label: "My workspace", items: [...tabs] }];
  return (
    <div className="min-h-dvh bg-[linear-gradient(125deg,var(--color-brand-ivory),#f4f5f8_65%,#f9f5f0)] text-brand-navy">
      {navigating && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-brand-navy/10"
        >
          <div className="h-full w-1/3 rounded-full bg-brand-orange motion-safe:animate-[progress-slide_1s_ease-in-out_infinite]" />
        </div>
      )}
      <header className="border-b border-brand-navy/10 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <div className="mx-auto flex max-w-[1560px] items-center gap-3 px-4 py-4 sm:gap-6 sm:px-8 lg:px-12">
          <Link to="/" aria-label="SuiteLease home">
            <BrandLogo />
          </Link>
          <span className="hidden border-l border-brand-line pl-6 text-sm font-medium text-brand-muted md:block">
            {workspace} workspace
          </span>
          <Link
            className="ml-auto hidden items-center gap-2 rounded-full border border-brand-line px-4 py-2.5 text-sm font-medium hover:border-brand-rust hover:text-brand-rust sm:flex"
            to={switchTo}
          >
            {switchLabel}
            <FiArrowUpRight />
          </Link>
          <div className="ml-auto flex min-w-0 items-center gap-3 sm:ml-0">
            <Link
              to="/notifications"
              aria-label={`Notifications (${unseen} new)`}
              title="Notifications"
              className="relative grid size-10 shrink-0 place-items-center rounded-full text-brand-muted hover:bg-brand-peach hover:text-brand-rust"
            >
              <FiBell size={18} />
              {unseen > 0 && (
                <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-brand-rust px-1 text-center text-[10px] leading-4 text-white">
                  {unseen}
                </span>
              )}
            </Link>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-navy text-sm font-bold text-white">
              {name
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((n) => n[0])
                .join("")
                .toUpperCase()}
            </span>
            <div className="hidden min-w-0 lg:block">
              <p className="max-w-44 truncate text-sm font-semibold">{name}</p>
              <p className="text-xs text-brand-muted">
                {workspace === "Owner" ? "Property owner" : workspace}
              </p>
            </div>
            <button
              type="button"
              aria-label="Log out"
              title="Log out"
              onClick={logout}
              className="grid size-10 place-items-center rounded-full text-brand-muted hover:bg-brand-peach hover:text-brand-rust"
            >
              <FiLogOut size={18} />
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1560px] items-start gap-5 px-4 py-5 sm:px-8 lg:grid-cols-[252px_minmax(0,1fr)] lg:gap-8 lg:px-12 lg:py-9">
        <nav
          className={
            "sticky top-2 z-20 min-w-0 rounded-[1.35rem] border p-2 shadow-sm lg:top-6 lg:p-4 " +
            (admin
              ? "border-white/10 bg-brand-ink text-white shadow-[0_18px_45px_rgba(8,23,49,.28)]"
              : "border-brand-navy/10 bg-white")
          }
          aria-label={workspace + " dashboard"}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              trigger.current?.focus();
            }
          }}
        >
          <button
            ref={trigger}
            aria-expanded={open}
            aria-controls="workspace-links"
            className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold lg:hidden"
            onClick={() => setOpen(!open)}
          >
            <span>
              {workspace} · {label}
            </span>
            {open ? <FiX size={21} /> : <FiMenu size={21} />}
          </button>
          <div
            id="workspace-links"
            className={
              (open ? "flex" : "hidden") +
              " max-h-[70dvh] flex-col overflow-y-auto overscroll-contain pr-1 lg:flex lg:max-h-[calc(100dvh-6rem)]"
            }
          >
            <p
              className={
                "hidden px-3 pt-2 pb-3 text-[11px] font-semibold uppercase tracking-[.19em] lg:block " +
                (admin ? "text-white/55" : "text-brand-muted")
              }
            >
              {admin ? "Administration" : "My workspace"}
            </p>
            <div className="flex flex-col gap-4">
              {groups.map((group) => (
                <div key={group.label}>
                  {admin && (
                    <p className="mb-1.5 hidden px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-white/40 lg:block">
                      {group.label}
                    </p>
                  )}
                  <div className="flex flex-col gap-1">
                    {group.items.map(([id, text, Icon]) => {
                      const current = active === id;
                      return (
                        <Link
                          key={id}
                          to={href(id)}
                          aria-current={current ? "page" : undefined}
                          onPointerEnter={() => {
                            if (admin) void adminPrefetch[id]?.();
                          }}
                          onFocus={() => {
                            if (admin) void adminPrefetch[id]?.();
                          }}
                          onClick={() => {
                            setOpen(false);
                            if (!current) setNavigating(true);
                          }}
                          className={
                            "group relative flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors " +
                            (admin
                              ? current
                                ? "bg-white text-brand-navy shadow-sm"
                                : "text-white/80 hover:bg-white/10 hover:text-white"
                              : current
                                ? "bg-brand-navy text-white"
                                : "hover:bg-brand-ivory hover:text-brand-rust")
                          }
                        >
                          {admin && current && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand-orange"
                            />
                          )}
                          <Icon
                            size={18}
                            aria-hidden="true"
                            className={
                              current
                                ? "text-brand-orange"
                                : admin
                                  ? "text-white/55 group-hover:text-white/80"
                                  : "text-brand-muted"
                            }
                          />
                          <span className="min-w-0 flex-1">{text}</span>
                          {current && (
                            <span className="ml-auto size-1.5 rounded-full bg-brand-orange" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            {sidebarFooter && (
              <div
                className={
                  "mt-4 rounded-2xl border p-4 text-sm " +
                  (admin
                    ? "border-white/10 bg-white/5 text-white/80"
                    : "border-brand-line bg-brand-ivory text-brand-muted")
                }
              >
                {sidebarFooter}
              </div>
            )}
            <Link
              to={switchTo}
              className={
                "mt-4 flex items-center gap-2 border-t px-3 py-3 text-sm font-medium sm:hidden " +
                (admin ? "border-white/10 text-white/85" : "border-brand-line")
              }
            >
              {switchLabel}
              <FiArrowUpRight />
            </Link>
          </div>
        </nav>
        <main className="min-w-0 space-y-5">
          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
              Could not log out. Please try again.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-1">
            <div className="min-w-0">
              <p className="mb-1.5 flex items-center gap-2 text-xs font-medium text-brand-muted">
                <span className="h-px w-6 bg-brand-orange" />
                {admin ? "Admin / " + label : workspace + " workspace"}
                <span className="text-brand-line">·</span>
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
              <h1 className="text-3xl font-bold tracking-tight wrap-anywhere sm:text-4xl">
                {title}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              {refresh && (
                <button
                  aria-label="Refresh dashboard"
                  title="Refresh dashboard"
                  aria-busy={refreshing}
                  className="grid size-11 place-items-center rounded-full border border-brand-line bg-white text-brand-muted transition hover:border-brand-rust hover:text-brand-rust disabled:opacity-60"
                  disabled={refreshing}
                  onClick={() => {
                    setRefreshing(true);
                    refresh();
                    window.setTimeout(() => setRefreshing(false), 450);
                  }}
                >
                  <FiRefreshCw
                    aria-hidden="true"
                    className={refreshing ? "motion-safe:animate-spin" : ""}
                  />
                </button>
              )}
              {action}
            </div>
          </div>
          <div key={navKey} className="motion-safe:animate-[fade-up_.18s_ease-out]">
            {children}
          </div>
        </main>
      </div>
      <BackToTop />
    </div>
  );
}
