import { useEffect, useRef, useState } from "react";
import {
  FiShield,
  FiUsers,
  FiHome,
  FiFileText,
  FiCreditCard,
  FiInbox,
  FiCalendar,
  FiBell,
  FiTag,
  FiX,
  FiCheck,
  FiAlertCircle,
} from "react-icons/fi";
import { isAxiosError } from "axios";
import { api } from "../../api";

export const permissions = [
  ["owners", "Owner approvals", "Approve, decline or revoke owner access.", FiUsers],
  ["properties", "Properties", "Publish listings and assign apartments.", FiHome],
  ["requests", "Agreements", "Approve or decline lease requests.", FiFileText],
  ["inquiries", "Listing inquiries", "Contact applicants and close inquiries.", FiInbox],
  ["visits", "Visits & questions", "Read scheduled visits and messages.", FiCalendar],
  ["payments", "Payments", "Read receipts and payer emails.", FiCreditCard],
  ["announcements", "Announcements", "Publish public notices.", FiBell],
  ["coupons", "Coupons", "Create promotional codes.", FiTag],
] as const;

const groups = [
  { label: "People & access", ids: ["owners"] },
  { label: "Listings", ids: ["properties", "inquiries", "visits"] },
  { label: "Leasing & finance", ids: ["requests", "payments"] },
  { label: "Communications", ids: ["announcements", "coupons"] },
] as const;

export type Account = {
  uid?: string;
  email: string;
  name?: string;
  displayName?: string;
  role: string;
  ownership?: { status?: string };
  adminRevision?: string;
  adminPermissions?: string[];
  adminHistory?: { at: string; by: string; permissions: string[] }[];
};

const button =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-navy px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-ink disabled:opacity-50";
const names = (ids: string[]) =>
  permissions.filter(([id]) => ids.includes(id)).map(([, name]) => name).join(", ");

export function AccessEditor({
  account,
  onSave,
  autoOpen = false,
}: {
  account: Account;
  onSave: (message: string) => void;
  autoOpen?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const before = account.adminPermissions || [];
  const [selected, setSelected] = useState(before);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const opened = useRef(false);
  const added = selected.filter((key) => !before.includes(key));
  const removed = before.filter((key) => !selected.includes(key));
  const history = [...(account.adminHistory || [])].reverse();
  const delegated =
    account.role === "admin" && account.adminRevision && account.adminPermissions;
  const locked =
    account.role === "admin" && !delegated
      ? "Full administrator"
      : !account.uid
        ? "Missing account ID"
        : account.role === "member"
          ? "Active member"
          : account.ownership?.status === "approved" || account.ownership?.status === "pending"
            ? "Owner account"
            : account.role !== "user" && !delegated
              ? "Protected account"
              : "";

  function openEditor() {
    setSelected(before);
    setError("");
    setConfirm(false);
    dialog.current?.showModal();
  }

  useEffect(() => {
    if (autoOpen && !locked && !opened.current) {
      opened.current = true;
      openEditor();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen, locked]);

  if (locked)
    return (
      <span className="rounded-full bg-brand-ivory px-3 py-2 text-xs font-medium text-brand-muted">
        {locked}
      </span>
    );

  async function save() {
    setBusy(true);
    setError("");
    try {
      await api.post("/admin/permissions", {
        uid: account.uid,
        email: account.email,
        revision: account.adminRevision ?? null,
        permissions: selected,
      });
      dialog.current?.close();
      onSave((selected.length ? "Updated access for " : "Revoked admin access for ") + account.email);
    } catch (e) {
      setError(
        (isAxiosError(e) && e.response?.data?.message) ||
          "Access was not updated. Refresh and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  const accountName = account.displayName || account.name || account.email.split("@")[0] || "Admin";
  const initials = accountName.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const changed = added.length > 0 || removed.length > 0;

  return (
    <>
      <button
        className="inline-flex items-center gap-2 rounded-full border border-brand-line bg-white px-4 py-2.5 text-sm font-medium transition hover:border-brand-rust hover:text-brand-rust"
        onClick={openEditor}
      >
        <FiShield aria-hidden />
        {delegated ? "Edit permissions" : "Grant access"}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={"access-" + account.uid}
        className="m-auto max-h-[92dvh] w-[min(94vw,46rem)] overflow-hidden rounded-3xl bg-white p-0 text-brand-navy shadow-2xl backdrop:bg-brand-ink/60 motion-safe:backdrop:animate-[fade-up_.15s_ease-out]"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="max-h-[92dvh] overflow-y-auto overscroll-contain">
          <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-brand-line bg-white/95 px-5 py-5 backdrop-blur sm:px-7">
            <div className="flex min-w-0 items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-navy text-sm font-bold text-white">
                {initials}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-brand-muted">Admin access</p>
                <h2 id={"access-" + account.uid} className="mt-1 text-2xl font-bold tracking-tight">
                  {confirm ? "Review changes" : "Admin permissions"}
                </h2>
                <p className="mt-1 text-sm text-brand-muted wrap-anywhere">
                  {accountName} · {account.email}
                </p>
              </div>
            </div>
            <button
              disabled={busy}
              aria-label="Close"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-brand-line text-brand-muted hover:border-brand-rust hover:text-brand-rust disabled:opacity-50"
              onClick={() => dialog.current?.close()}
            >
              <FiX aria-hidden />
            </button>
          </header>

          <div className="px-5 py-5 sm:px-7">
            {confirm ? (
              <div className="space-y-4 text-sm">
                <p className="text-brand-muted">Confirm the permission changes for this account before saving.</p>
                {added.length > 0 && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <strong className="block text-emerald-900">Grant access</strong>
                    <p className="mt-1 text-emerald-900/80">{names(added)}</p>
                  </div>
                )}
                {removed.length > 0 && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                    <strong className="block text-rose-900">Remove access</strong>
                    <p className="mt-1 text-rose-900/80">{names(removed)}</p>
                  </div>
                )}
                <div className="rounded-2xl bg-brand-ivory p-4 leading-6 text-brand-muted">
                  {selected.length
                    ? "This person will have an admin dashboard with the selected tools. Only full administrators can manage permissions."
                    : "This will revoke all admin access and restore the standard tenant account."}
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-brand-ivory p-4 text-sm leading-6 text-brand-muted">
                  Select only the tools this person needs. A delegated admin cannot manage other admins.
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="rounded-full border border-brand-line px-3 py-1.5 text-xs font-medium hover:border-brand-rust hover:text-brand-rust"
                    onClick={() => setSelected(permissions.map(([id]) => id))}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-brand-line px-3 py-1.5 text-xs font-medium hover:border-brand-rust hover:text-brand-rust"
                    onClick={() => setSelected([])}
                  >
                    Clear
                  </button>
                  <span className="ml-auto text-xs font-medium text-brand-muted">
                    {selected.length} of {permissions.length} tools selected
                  </span>
                </div>
                <div className="mt-5 space-y-5">
                  {groups.map((group) => {
                    const items = permissions.filter(([id]) => (group.ids as readonly string[]).includes(id));
                    return (
                      <div key={group.label}>
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.16em] text-brand-muted">
                          {group.label}
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {items.map(([id, name, description, Icon]) => {
                            const checked = selected.includes(id);
                            return (
                              <label
                                key={id}
                                className={
                                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-brand-orange " +
                                  (checked
                                    ? "border-brand-navy bg-brand-navy text-white shadow-sm"
                                    : "border-brand-line bg-white hover:bg-brand-ivory")
                                }
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  className="sr-only"
                                  aria-label={name}
                                  onChange={() =>
                                    setSelected(checked ? selected.filter((k) => k !== id) : [...selected, id])
                                  }
                                />
                                <span className={"mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl " + (checked ? "bg-white/10 text-brand-orange" : "bg-brand-peach text-brand-rust")}>
                                  <Icon aria-hidden />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <strong className="text-sm">{name}</strong>
                                  <span className={"mt-1 block text-xs leading-5 " + (checked ? "text-white/75" : "text-brand-muted")}>
                                    {description}
                                  </span>
                                </span>
                                <span className={"mt-1 grid size-5 shrink-0 place-items-center rounded-md border " + (checked ? "border-white/30 bg-brand-orange text-white" : "border-brand-line bg-white text-transparent") }>
                                  <FiCheck size={13} aria-hidden />
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {history.length > 0 && (
                  <div className="mt-6 border-t border-brand-line pt-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[.16em] text-brand-muted">Recent access changes</p>
                    <div className="mt-3 space-y-3">
                      {history.slice(0, 4).map((entry, index) => (
                        <div key={entry.at + index} className="flex gap-3 text-sm">
                          <span className="mt-1 size-2 shrink-0 rounded-full bg-brand-orange" aria-hidden />
                          <div className="min-w-0">
                            <p className="font-medium text-brand-navy">
                              {entry.permissions.length ? "Access updated" : "Access revoked"} by {entry.by}
                            </p>
                            <p className="mt-0.5 text-xs text-brand-muted">
                              {new Date(entry.at).toLocaleString()} {entry.permissions.length ? "· " + names(entry.permissions) : ""}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {error && (
              <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                <FiAlertCircle aria-hidden className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>

          <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-brand-line bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
            {confirm ? (
              <>
                <button disabled={busy} className="text-sm font-medium text-brand-muted hover:text-brand-navy disabled:opacity-50" onClick={() => setConfirm(false)}>
                  Back
                </button>
                <button disabled={busy} onClick={save} className={button}>
                  {busy ? "Saving…" : selected.length ? "Save permissions" : "Revoke admin access"}
                </button>
              </>
            ) : (
              <>
                {delegated ? (
                  <button
                    className="text-sm font-medium text-brand-rust hover:underline"
                    onClick={() => {
                      setSelected([]);
                      setConfirm(true);
                    }}
                  >
                    Revoke all access
                  </button>
                ) : (
                  <span className="text-sm text-brand-muted">
                    {changed ? `${added.length} grant · ${removed.length} remove` : "No changes yet"}
                  </span>
                )}
                <button className={button} disabled={!changed} onClick={() => setConfirm(true)}>
                  Review changes
                </button>
              </>
            )}
          </footer>
        </div>
      </dialog>
    </>
  );
}
