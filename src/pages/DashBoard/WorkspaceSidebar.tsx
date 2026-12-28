import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link } from "react-router";
import type { IconType } from "react-icons";
import {
  FiArrowUpRight,
  FiLogOut,
  FiMenu,
  FiX,
} from "react-icons/fi";
import BrandLogo from "../../Components/BrandLogo";

export type WorkspaceName = "Tenant" | "Owner" | "Admin";
export type WorkspaceTab = readonly [string, string, IconType];

type GroupDefinition = { label: string; ids: readonly string[] };
type TabGroup = { label: string; items: WorkspaceTab[] };

const adminGroups: GroupDefinition[] = [
  { label: "Overview", ids: [""] },
  { label: "People", ids: ["members", "permissions", "owners"] },
  { label: "Listings", ids: ["properties", "inquiries", "visits"] },
  { label: "Finance", ids: ["payments"] },
  { label: "Engagement", ids: ["announcements", "coupons"] },
  { label: "Account", ids: ["profile"] },
];

const ownerGroups: GroupDefinition[] = [
  { label: "Overview", ids: ["overview"] },
  { label: "Portfolio", ids: ["properties", "tenants"] },
  { label: "Activity", ids: ["requests", "income"] },
];

const tenantGroups: GroupDefinition[] = [
  { label: "Overview", ids: [""] },
  { label: "Rent & lease", ids: ["leases", "history"] },
  { label: "Explore", ids: ["saved", "visits"] },
  { label: "Account", ids: ["announcements", "profile"] },
];

const workspaceCopy: Record<WorkspaceName, { title: string; role: string }> = {
  Admin: { title: "Admin workspace", role: "Administrator" },
  Owner: { title: "Owner workspace", role: "Property owner" },
  Tenant: { title: "Tenant workspace", role: "Tenant" },
};

function getGroups(
  workspace: WorkspaceName,
  tabs: ReadonlyArray<WorkspaceTab>,
): TabGroup[] {
  const definitions =
    workspace === "Admin"
      ? adminGroups
      : workspace === "Owner"
        ? ownerGroups
        : tenantGroups;
  const byId = new Map(tabs.map((tab) => [tab[0], tab] as const));
  const groups: TabGroup[] = definitions
    .map((group) => ({
      label: group.label,
      items: group.ids
        .map((id) => byId.get(id))
        .filter((tab): tab is WorkspaceTab => Boolean(tab)),
    }))
    .filter((group) => group.items.length > 0);
  const grouped = new Set(definitions.flatMap((group) => group.ids));
  const ungrouped = tabs.filter(([id]) => !grouped.has(id));
  if (ungrouped.length) groups.push({ label: "More", items: [...ungrouped] });
  return groups;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-rust";

type Props = {
  workspace: WorkspaceName;
  tabs: ReadonlyArray<WorkspaceTab>;
  active: string;
  href: (id: string) => string;
  navKey: string;
  name: string;
  email: string;
  prefetch?: Partial<Record<string, () => Promise<unknown>>>;
  switchTo: string;
  switchLabel: string;
  sidebarFooter?: ReactNode;
  onNavigate: () => void;
  onLogout: () => void;
};

export default function WorkspaceSidebar({
  workspace,
  tabs,
  active,
  href,
  navKey,
  name,
  email,
  prefetch,
  switchTo,
  switchLabel,
  sidebarFooter,
  onNavigate,
  onLogout,
}: Props) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const groups = useMemo(() => getGroups(workspace, tabs), [workspace, tabs]);
  const copy = workspaceCopy[workspace];
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || workspace[0];
  const secondary = email && email !== name ? email : copy.role;

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [navKey]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const focusTimer = window.setTimeout(
      () => closeRef.current?.focus(),
      50,
    );
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      const panel = panelRef.current;
      if (!panel) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close(true);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute("disabled"));
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const focused = document.activeElement;
      if (event.shiftKey) {
        if (focused === first || !panel.contains(focused)) {
          event.preventDefault();
          last.focus();
        }
      } else if (focused === last || !panel.contains(focused)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, close]);

  useEffect(() => {
    if (!open || typeof window.matchMedia !== "function") return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) close();
    };
    desktop.addEventListener?.("change", handleChange);
    return () => desktop.removeEventListener?.("change", handleChange);
  }, [open, close]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-brand-navy/10 bg-[#f4f0e8]/95 backdrop-blur supports-[backdrop-filter]:bg-[#f4f0e8]/85 lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Link
            to="/"
            aria-label="SuiteLease home"
            onClick={() => setOpen(false)}
            className={"rounded-lg " + focusRing}
          >
            <BrandLogo />
          </Link>
          <button
            ref={triggerRef}
            type="button"
            aria-label="Open workspace navigation"
            aria-expanded={open}
            aria-controls="workspace-sidebar"
            onClick={() => setOpen(true)}
            className={
              "grid size-11 place-items-center rounded-xl text-brand-navy transition-colors hover:bg-white/70 " +
              focusRing
            }
          >
            <FiMenu size={21} aria-hidden />
          </button>
        </div>
      </header>

      {open && (
        <div
          aria-hidden="true"
          onClick={() => close(true)}
          className="fixed inset-0 z-40 bg-brand-ink/50 lg:hidden"
        />
      )}

      <aside
        ref={panelRef}
        id="workspace-sidebar"
        role={open ? "dialog" : undefined}
        aria-modal={open || undefined}
        aria-label={workspace + " workspace navigation"}
        className={
          "fixed inset-y-0 left-0 z-50 flex w-[min(19rem,88vw)] flex-col overflow-hidden border-r border-brand-navy/10 bg-[#f4f0e8] text-brand-navy shadow-[0_24px_60px_rgba(8,23,49,.18)] transition-[transform,visibility] duration-300 ease-out lg:sticky lg:top-0 lg:bottom-auto lg:left-auto lg:z-auto lg:h-dvh lg:w-full lg:translate-x-0 lg:self-start lg:visible lg:shadow-none " +
          (open ? "visible translate-x-0" : "invisible -translate-x-full")
        }
      >
        <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-6 pb-5">
          <div>
            <Link
              to="/"
              aria-label="SuiteLease home"
              onClick={() => setOpen(false)}
              className={"inline-flex rounded-lg " + focusRing}
            >
              <BrandLogo />
            </Link>
            <p className="mt-2 pl-0.5 text-xs font-medium text-brand-muted">
              {copy.title}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close navigation"
            onClick={() => close(true)}
            className={
              "grid size-10 shrink-0 place-items-center rounded-full text-brand-navy transition-colors hover:bg-white/70 lg:hidden " +
              focusRing
            }
          >
            <FiX size={20} aria-hidden />
          </button>
        </div>

        <nav
          aria-label={workspace + " dashboard"}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-5 [scrollbar-color:rgba(15,36,72,0.2)_transparent] [scrollbar-width:thin]"
        >
          <div className="flex flex-col gap-6">
            {groups.map((group) => {
              const headingId =
                "workspace-group-" +
                group.label
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, "");
              return (
                <div
                  key={group.label}
                  role="group"
                  aria-labelledby={headingId}
                >
                  <p
                    id={headingId}
                    className="mb-1.5 px-3 text-[11px] font-semibold text-brand-muted"
                  >
                    {group.label}
                  </p>
                  <div className="flex flex-col gap-0.5">
                    {group.items.map(([id, text, Icon]) => {
                      const current = active === id;
                      return (
                        <Link
                          key={id}
                          to={href(id)}
                          aria-current={current ? "page" : undefined}
                          onPointerEnter={() => {
                            void prefetch?.[id]?.();
                          }}
                          onFocus={() => {
                            void prefetch?.[id]?.();
                          }}
                          onClick={() => {
                            setOpen(false);
                            if (!current) onNavigate();
                          }}
                          className={
                            "group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors " +
                            focusRing +
                            " " +
                            (current
                              ? "bg-white font-semibold text-brand-navy shadow-[0_1px_2px_rgba(15,36,72,.08),0_10px_24px_-18px_rgba(15,36,72,.35)] ring-1 ring-brand-navy/[.07]"
                              : "font-medium text-brand-navy/70 hover:bg-white/60 hover:text-brand-navy")
                          }
                        >
                          <Icon
                            size={18}
                            aria-hidden
                            className={
                              "shrink-0 transition-colors " +
                              (current
                                ? "text-brand-rust"
                                : "text-brand-muted group-hover:text-brand-navy")
                            }
                          />
                          <span className="min-w-0 flex-1 leading-snug">
                            {text}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </nav>

        <div className="shrink-0 border-t border-brand-navy/10 px-4 py-4">
          <div className="flex min-w-0 items-center gap-3 px-1">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-navy text-[11px] font-semibold text-white"
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p
                className="truncate text-[13px] leading-5 font-semibold text-brand-navy"
                title={name}
              >
                {name}
              </p>
              <p
                className="truncate text-[11px] leading-4 text-brand-muted"
                title={secondary}
              >
                {secondary}
              </p>
            </div>
          </div>
          {sidebarFooter && (
            <div className="mt-2 flex flex-wrap items-center gap-x-1.5 px-1 text-[11px] leading-4 text-brand-muted">
              {sidebarFooter}
            </div>
          )}
          <div className="mt-3 flex items-center gap-1">
            <Link
              to={switchTo}
              onClick={() => setOpen(false)}
              className={
                "flex min-h-10 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-brand-navy transition-colors hover:bg-white/70 hover:text-brand-rust " +
                focusRing
              }
            >
              <span className="truncate">{switchLabel}</span>
              <FiArrowUpRight
                size={14}
                aria-hidden
                className="shrink-0 text-brand-rust"
              />
            </Link>
            <button
              type="button"
              aria-label="Log out"
              title="Log out"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className={
                "grid size-10 shrink-0 place-items-center rounded-lg text-brand-muted transition-colors hover:bg-white/70 hover:text-brand-rust " +
                focusRing
              }
            >
              <FiLogOut size={16} aria-hidden />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
