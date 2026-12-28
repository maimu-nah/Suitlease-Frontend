import { useContext, useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { FiBell, FiRefreshCw } from "react-icons/fi";
import { useAnnouncementInbox } from "../../hooks/useAnnouncements";
import { AuthContext } from "../../context/AuthContext";
import BackToTop from "../../Components/BackToTop";
import WorkspaceSidebar, {
  type WorkspaceName,
  type WorkspaceTab,
} from "./WorkspaceSidebar";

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

const ownerPrefetch: Partial<Record<string, () => Promise<unknown>>> = {
  properties: () => import("./PropertyManager"),
};

type Props = {
  workspace: WorkspaceName;
  tabs: ReadonlyArray<WorkspaceTab>;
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

const utilityButton =
  "grid size-11 shrink-0 place-items-center rounded-full border border-brand-line bg-white text-brand-muted transition-colors hover:border-brand-rust hover:text-brand-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-rust disabled:opacity-60";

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
  const owner = workspace === "Owner";
  const prefetch = admin ? adminPrefetch : owner ? ownerPrefetch : undefined;
  const auth = useContext(AuthContext);
  const { unseen } = useAnnouncementInbox();
  const name = auth?.user?.displayName || auth?.user?.email || workspace;
  const email = auth?.user?.email || "";
  const [error, setError] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const label = tabs.find(([id]) => id === active)?.[1] || title;
  const navKey = location.pathname + location.search;
  useEffect(() => {
    setNavigating(false);
    setRefreshing(false);
    document.title = label + " · " + workspace + " | SuiteLease";
    // (Scroll restored by ScrollManager globally)
  }, [navKey, label, workspace]);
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
      {navigating && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden bg-brand-navy/10"
        >
          <div className="h-full w-1/3 rounded-full bg-brand-orange motion-safe:animate-[progress-slide_1s_ease-in-out_infinite]" />
        </div>
      )}
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[70] focus:inline-flex focus:rounded-full focus:bg-brand-navy focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <div className="lg:grid lg:min-h-dvh lg:grid-cols-[280px_minmax(0,1fr)]">
        <WorkspaceSidebar
          workspace={workspace}
          tabs={tabs}
          active={active}
          href={href}
          navKey={navKey}
          name={name}
          email={email}
          prefetch={prefetch}
          switchTo={switchTo}
          switchLabel={switchLabel}
          sidebarFooter={sidebarFooter}
          onNavigate={() => setNavigating(true)}
          onLogout={logout}
        />
        <main
          id="workspace-content"
          tabIndex={-1}
          className="min-w-0 outline-none"
        >
          <div className="mx-auto w-full max-w-[1400px] space-y-5 px-4 py-5 sm:px-8 sm:py-7 lg:px-8 lg:py-9 xl:px-12">
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
              >
                Could not log out. Please try again.
              </p>
            )}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-1">
              <div className="min-w-0">
                <p className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-brand-muted">
                  <span className="h-px w-6 bg-brand-orange" />
                  {admin
                    ? "Admin / " + label
                    : owner
                      ? "Owner / " + label
                      : workspace + " workspace"}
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
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to="/notifications"
                  aria-label={`Notifications (${unseen} new)`}
                  title="Notifications"
                  className={"relative " + utilityButton}
                >
                  <FiBell size={18} aria-hidden />
                  {unseen > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-brand-rust px-1 text-center text-[10px] leading-4 font-semibold text-white"
                    >
                      {unseen}
                    </span>
                  )}
                </Link>
                {refresh && (
                  <button
                    type="button"
                    aria-label="Refresh dashboard"
                    title="Refresh dashboard"
                    aria-busy={refreshing}
                    className={utilityButton}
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
            <div
              key={navKey}
              className="motion-safe:animate-[fade-up_.18s_ease-out]"
            >
              {children}
            </div>
          </div>
        </main>
      </div>
      <BackToTop />
    </div>
  );
}
