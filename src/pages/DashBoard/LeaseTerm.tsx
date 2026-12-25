import { useState } from "react";
import { api } from "../../api";
import type { LeaseDates } from "../../types";
import toast from "react-hot-toast";

const button = "rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50";
const primary = button + " bg-brand-navy text-white hover:bg-brand-ink";
const secondary =
  button + " border border-brand-line bg-white hover:bg-brand-ivory";
const display = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

// The server stores the exclusive midnight boundary.
function lastDay(end: string) {
  return display.format(new Date(end).getTime() - 1);
}

export default function LeaseTerm({
  lease,
  owner = false,
  onChange,
}: {
  lease: LeaseDates & { _id?: string };
  owner?: boolean;
  onChange: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { endsAt, termOffer, _id } = lease;
  if (!_id) return null;
  const today = new Date().toISOString().slice(0, 10);
  const earliest = endsAt ? endsAt.slice(0, 10) : today;
  const offer = termOffer;
  async function submit(
    body:
      | { until: string }
      | { decision: "accept" | "decline" | "withdraw"; offerId: string },
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api.post(
        "/" + (owner ? "owner" : "tenant") + "/agreements/" + _id + "/term",
        body,
      );
      toast.success(
        "until" in body
          ? "Offer sent to tenant"
          : body.decision === "accept"
            ? "Lease date confirmed"
            : body.decision === "decline"
              ? "Offer declined"
              : "Offer withdrawn",
      );
      onChange();
    } catch {
      setError(
        "Could not update the lease. Refresh to check the latest offer before trying again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="col-span-full w-full rounded-xl bg-brand-ivory px-4 py-3 text-sm text-brand-navy">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-medium">
          {endsAt
            ? "Lease through " + lastDay(endsAt) + " (UTC)"
            : "No end date agreed"}
        </span>
        {owner && !offer && !editing && (
          <button className={secondary} onClick={() => setEditing(true)}>
            {endsAt ? "Offer renewal" : "Propose end date"}
          </button>
        )}
      </div>
      {offer && (
        <div className="mt-3 border-t border-brand-line pt-3">
          <p className="font-semibold">
            {endsAt ? "Renewal" : "Proposed term"} through{" "}
            {lastDay(offer.endsAt)} (UTC)
          </p>
          <p className="my-2 text-brand-muted">
            {owner
              ? "Awaiting tenant approval."
              : "Accept to confirm this end date. Declining keeps your current terms."}{" "}
            Monthly rent stays the same.
          </p>
          {owner ? (
            <button
              disabled={busy}
              className={secondary}
              onClick={() =>
                submit({ decision: "withdraw", offerId: offer.id })
              }
            >
              Withdraw offer
            </button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                disabled={busy}
                className={primary}
                onClick={() =>
                  submit({ decision: "accept", offerId: offer.id })
                }
              >
                Accept offer
              </button>
              <button
                disabled={busy}
                className={secondary}
                onClick={() =>
                  submit({ decision: "decline", offerId: offer.id })
                }
              >
                Decline
              </button>
            </div>
          )}
        </div>
      )}
      {editing && owner && !offer && (
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit({
              until: String(new FormData(e.currentTarget).get("until")),
            });
          }}
        >
          <label className="grid gap-1 font-medium">
            Last day of lease (UTC)
            <input
              className="rounded-lg border border-brand-line bg-white px-3 py-2"
              type="date"
              name="until"
              min={earliest}
              max="2099-12-31"
              required
            />
          </label>
          <button className={primary} disabled={busy}>
            Send offer
          </button>
          <button
            type="button"
            disabled={busy}
            className={secondary}
            onClick={() => {
              setEditing(false);
              setError("");
            }}
          >
            Cancel
          </button>
          <p className="w-full text-brand-muted">
            Rent stays the same. The date takes effect only after the tenant
            accepts.
          </p>
        </form>
      )}
      {error && (
        <p className="mt-2 text-brand-rust" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
