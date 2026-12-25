import { useRef, useState } from "react";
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
} from "react-icons/fi";
import { isAxiosError } from "axios";
import { api } from "../../api";

export const permissions = [
  [
    "owners",
    "Owner approvals",
    "Approve, decline or revoke owner access.",
    FiUsers,
  ],
  [
    "properties",
    "Listing reviews",
    "Publish listings and assign apartments.",
    FiHome,
  ],
  ["requests", "Agreements", "Approve or decline lease requests.", FiFileText],
  [
    "inquiries",
    "Listing inquiries",
    "Contact applicants and close inquiries.",
    FiInbox,
  ],
  [
    "visits",
    "Visits & questions",
    "Read scheduled visits and messages.",
    FiCalendar,
  ],
  ["payments", "Payments", "Read receipts and payer emails.", FiCreditCard],
  ["announcements", "Announcements", "Publish public notices.", FiBell],
  ["coupons", "Coupons", "Create promotional codes.", FiTag],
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
  "rounded-full bg-brand-navy px-5 py-3 text-sm font-semibold text-white disabled:opacity-50";
const names = (ids: string[]) =>
  permissions
    .filter(([id]) => ids.includes(id))
    .map(([, name]) => name)
    .join(", ");

export function AccessEditor({
  account,
  onSave,
}: {
  account: Account;
  onSave: (message: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const before = account.adminPermissions || [];
  const [selected, setSelected] = useState(before);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const added = selected.filter((key) => !before.includes(key));
  const removed = before.filter((key) => !selected.includes(key));
  const last = account.adminHistory?.at(-1);
  const delegated =
    account.role === "admin" &&
    account.adminRevision &&
    account.adminPermissions;
  const locked =
    account.role === "admin" && !delegated
      ? "Full administrator"
      : !account.uid
        ? "Missing account ID"
        : account.role === "member"
          ? "Active member"
          : account.ownership?.status === "approved" ||
              account.ownership?.status === "pending"
            ? "Owner account"
            : account.role !== "user" && !delegated
              ? "Protected account"
              : "";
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
      onSave(
        (selected.length
          ? "Updated access for "
          : "Revoked admin access for ") + account.email,
      );
    } catch (e) {
      setError(
        (isAxiosError(e) && e.response?.data?.message) ||
          "Access was not updated. Refresh and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="inline-flex items-center gap-2 rounded-full border border-brand-line bg-white px-4 py-2 text-sm font-medium hover:border-brand-rust"
        onClick={() => {
          setSelected(before);
          setError("");
          setConfirm(false);
          dialog.current?.showModal();
        }}
      >
        <FiShield />
        {delegated ? "Edit permissions" : "Grant access"}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={"access-" + account.uid}
        className="m-auto max-h-[92dvh] w-[min(94vw,42rem)] rounded-3xl bg-white p-5 text-brand-navy backdrop:bg-brand-ink/60 sm:p-7"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <header className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id={"access-" + account.uid} className="text-2xl font-bold">
              {confirm ? "Confirm changes" : "Admin permissions"}
            </h2>
            <p className="mt-1 text-sm text-brand-muted wrap-anywhere">
              {account.displayName || account.name} · {account.email}
            </p>
          </div>
          <button
            disabled={busy}
            aria-label="Close"
            className="rounded-full border border-brand-line p-2"
            onClick={() => dialog.current?.close()}
          >
            <FiX />
          </button>
        </header>
        {confirm ? (
          <div className="my-6 space-y-4 text-sm">
            {added.length > 0 && (
              <p>
                <strong className="block text-emerald-800">Grant access</strong>
                {names(added)}
              </p>
            )}
            {removed.length > 0 && (
              <p>
                <strong className="block text-brand-rust">Remove access</strong>
                {names(removed)}
              </p>
            )}
            <p className="rounded-xl bg-brand-ivory p-4">
              {selected.length
                ? "This person will have an admin dashboard with the selected tools. Only full administrators can manage permissions."
                : "This will revoke all admin access and restore the standard tenant account."}
            </p>
          </div>
        ) : (
          <>
            <p className="my-4 text-sm text-brand-muted">
              Select only the tools this person needs. A delegated admin cannot
              manage other admins.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {permissions.map(([id, name, description, Icon]) => {
                const checked = selected.includes(id);
                return (
                  <label
                    key={id}
                    className={
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-3 focus-within:ring-2 focus-within:ring-brand-orange " +
                      (checked
                        ? "border-brand-navy bg-brand-navy text-white"
                        : "border-brand-line hover:bg-brand-ivory")
                    }
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      className="sr-only"
                      aria-label={name}
                      onChange={() =>
                        setSelected(
                          checked
                            ? selected.filter((k) => k !== id)
                            : [...selected, id],
                        )
                      }
                    />
                    <Icon className="mt-1 shrink-0 text-brand-orange" />
                    <span className="flex-1">
                      <strong className="text-sm">{name}</strong>
                      <span className="mt-1 block text-xs leading-5 opacity-80">
                        {description}
                      </span>
                    </span>
                    <span className="mt-1 grid size-4 place-items-center rounded border border-brand-line">
                      {checked && <FiCheck size={13} />}
                    </span>
                  </label>
                );
              })}
            </div>
            {last && (
              <p className="mt-4 text-xs text-brand-muted">
                Last changed by {last.by} on{" "}
                {new Date(last.at).toLocaleDateString()}
              </p>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="my-3 text-brand-rust">
            {error}
          </p>
        )}
        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-brand-line pt-4">
          {confirm ? (
            <>
              <button disabled={busy} onClick={() => setConfirm(false)}>
                Back
              </button>
              <button disabled={busy} onClick={save} className={button}>
                {busy
                  ? "Saving…"
                  : selected.length
                    ? "Save permissions"
                    : "Revoke admin access"}
              </button>
            </>
          ) : (
            <>
              {delegated ? (
                <button
                  className="text-sm font-medium text-brand-rust"
                  onClick={() => {
                    setSelected([]);
                    setConfirm(true);
                  }}
                >
                  Revoke all access
                </button>
              ) : (
                <span className="text-sm">{selected.length} selected</span>
              )}
              <button
                className={button}
                disabled={!added.length && !removed.length}
                onClick={() => setConfirm(true)}
              >
                Review changes
              </button>
            </>
          )}
        </footer>
      </dialog>
    </>
  );
}
