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
};
export const panelStyle =
  "min-w-0 rounded-[1.35rem] border border-brand-navy/10 bg-white p-5 shadow-[0_5px_22px_rgba(15,36,72,.035)] sm:p-6";
export const tileIcon =
  "mb-4 size-11 rounded-2xl bg-brand-peach p-3 text-brand-rust";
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
}: Props) {
  const admin = workspace === "Admin";
  const auth = useContext(AuthContext);
  const { unseen } = useAnnouncementInbox();
  const name = auth?.user?.displayName || auth?.user?.email || workspace;
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const label = tabs.find(([id]) => id === active)?.[1] || title;
  useEffect(() => {
    setOpen(false);
    document.title = label + " · " + workspace + " | SuiteLease";
    document.documentElement.scrollTop = 0;
  }, [location.pathname, location.search, label, workspace]);
  async function logout() {
    try {
      await auth?.logOut();
      navigate("/login", { replace: true });
    } catch {
      setError(true);
    }
  }
  return (
    <div className="min-h-dvh bg-[linear-gradient(125deg,var(--color-brand-ivory),#f4f5f8_65%,#f9f5f0)] text-brand-navy">
      <header className="border-b border-brand-navy/10 bg-white">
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
      <div className="mx-auto grid max-w-[1560px] items-start gap-5 px-4 py-5 sm:px-8 lg:grid-cols-[242px_minmax(0,1fr)] lg:gap-8 lg:px-12 lg:py-9">
        <nav
          className={
            "sticky top-2 z-20 min-w-0 rounded-[1.35rem] border border-brand-navy/10 p-2 shadow-sm lg:top-6 lg:p-4 " +
            (admin ? "bg-brand-ink text-white" : "bg-white")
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
              " max-h-[70dvh] flex-col gap-1 overflow-y-auto lg:flex lg:max-h-[calc(100dvh-6rem)]"
            }
          >
            <p
              className={
                "hidden px-3 pt-2 pb-4 text-[11px] font-semibold uppercase tracking-[.19em] lg:block " +
                (admin ? "text-white/65" : "text-brand-muted")
              }
            >
              {admin ? "Administration" : "My workspace"}
            </p>
            {tabs.map(([id, text, Icon]) => (
              <Link
                key={id}
                to={href(id)}
                aria-current={active === id ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={
                  "flex items-center gap-3 rounded-xl px-3 py-3.5 text-sm font-medium transition-colors " +
                  (admin
                    ? active === id
                      ? "bg-white text-brand-navy"
                      : "text-white/85 hover:bg-white/10"
                    : active === id
                      ? "bg-brand-navy text-white"
                      : "hover:bg-brand-ivory hover:text-brand-rust")
                }
              >
                <Icon
                  size={18}
                  className={
                    active === id
                      ? "text-brand-orange"
                      : admin
                        ? "text-white/65"
                        : "text-brand-muted"
                  }
                />
                {text}
                {active === id && (
                  <span className="ml-auto size-1.5 rounded-full bg-brand-orange" />
                )}
              </Link>
            ))}
            <Link
              to={switchTo}
              className="mt-2 flex items-center gap-2 border-t border-brand-line px-3 py-3 text-sm font-medium sm:hidden"
            >
              {switchLabel}
              <FiArrowUpRight />
            </Link>
          </div>
        </nav>
        <main className="min-w-0 space-y-5">
          {error && <p role="alert">Could not log out. Please try again.</p>}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-1">
            <div className="min-w-0">
              <p className="mb-1.5 flex items-center gap-2 text-xs font-medium text-brand-muted">
                <span className="h-px w-6 bg-brand-orange" />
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
                  className="rounded-full border border-brand-line bg-white p-3 hover:border-brand-rust"
                  onClick={refresh}
                >
                  <FiRefreshCw />
                </button>
              )}
              {action}
            </div>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
