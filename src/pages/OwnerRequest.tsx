import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../api";
import useAuth from "../hooks/useAuth";
import useUserInfo from "../hooks/useUserInfo";

import InquiryQueue, { type Inquiry } from "./DashBoard/InquiryQueue";
const path = "/listing-requests";
const button =
  "inline-flex justify-center rounded-full bg-brand-navy px-6 py-3 font-medium text-white hover:bg-brand-ink disabled:opacity-50";
const field = "mt-1 w-full rounded-xl border border-brand-line p-3 font-normal";

export function Requests({ team }: { team: boolean }) {
  const [rows, setRows] = useState<Inquiry[]>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get(path + (team ? "/team" : ""), { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted)
          setRows(team ? data : data ? [data] : []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load requests.");
      });
    return () => controller.abort();
  }, [team, retry]);

  async function save(
    body: { reference: string } | Pick<Inquiry, "property" | "area" | "units">,
  ) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const { data } = await api.post(path + (team ? "/review" : ""), body);
      if ("reference" in body) {
        setRows((list) =>
          list?.filter((row) => row.reference !== body.reference),
        );
        setNotice("Inquiry marked reviewed.");
        setRetry((n) => n + 1);
      } else setRows([data]);
    } catch {
      setError("Could not save. Check your request status and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {error && (
        <p role="alert" className="my-3 text-brand-rust">
          {error}{" "}
          <button
            className="underline"
            onClick={() => {
              setError("");
              setRetry((n) => n + 1);
            }}
          >
            Refresh
          </button>
        </p>
      )}
      {!rows && !error && (
        <div role="status" aria-busy="true" className="space-y-3">
          <span className="sr-only">Loading requests…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-brand-line bg-white p-4">
              <div className="h-4 w-48 max-w-full animate-pulse rounded bg-brand-navy/[.06]" />
              <div className="mt-2 h-3 w-64 max-w-full animate-pulse rounded bg-brand-navy/[.06]" />
            </div>
          ))}
        </div>
      )}
      {team && notice && (
        <p
          role="status"
          className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          {notice}
        </p>
      )}
      {team && rows && (
        <InquiryQueue
          rows={rows}
          busy={busy}
          review={(reference) => save({ reference })}
        />
      )}
      {!team &&
        rows?.map((row) => (
          <div
            key={row.reference}
            className="my-4 rounded-xl bg-brand-ivory p-4 wrap-anywhere"
            role="status"
          >
            <strong>{row.property}</strong> · {row.area} · {row.units}{" "}
            {row.units === 1 ? "unit" : "units"}
            <p>
              {row.pending
                ? "Request received. Waiting for review."
                : "Review complete. Check your email for any follow-up."}
            </p>
          </div>
        ))}
      {!team && rows && !rows[0]?.pending && (
        <form
          className="mt-5 grid gap-4 text-sm font-medium"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            void save({
              property: String(data.get("property") ?? ""),
              area: String(data.get("area") ?? ""),
              units: Number(data.get("units")),
            });
          }}
        >
          <label>
            Property name
            <input
              name="property"
              required
              pattern=".*\S.*\S.*"
              maxLength={100}
              className={field}
              placeholder="Oak House"
            />
          </label>
          <label>
            Neighborhood and city
            <input
              name="area"
              required
              pattern=".*\S.*\S.*"
              maxLength={100}
              className={field}
              placeholder="Gulshan, Dhaka"
            />
          </label>
          <label>
            Number of apartments
            <input
              name="units"
              required
              type="number"
              min={1}
              max={10000}
              defaultValue={1}
              className={field}
            />
          </label>
          <button disabled={busy} className={button}>
            {busy ? "Sending…" : "Submit for review"}
          </button>
        </form>
      )}
    </>
  );
}

export default function OwnerRequest() {
  const { user } = useAuth();
  const { role, loading, ownerStatus } = useUserInfo();
  const team = role === "admin";
  if (ownerStatus === "approved" && !team)
    return (
      <div className="p-6 text-brand-navy">
        <h3 className="mb-4 text-xl font-bold">List an apartment</h3>
        <p className="mb-5">
          Add a building, upload photos and submit your apartment for review.
        </p>
        <Link className={button} to="/dashboard/owner">
          Manage apartments
        </Link>
      </div>
    );
  return (
    <div className="mt-6 max-h-[65dvh] overflow-y-auto rounded-2xl bg-white p-6 text-left text-brand-navy sm:p-8">
      <h3 className="mb-3 text-2xl font-bold">
        {team ? "Pending listing requests" : "Request a listing"}
      </h3>
      {loading ? (
        "Loading…"
      ) : user ? (
        <>
          {!team && (
            <p className="text-sm text-brand-muted">
              We’ll use {user.email} for follow-up. Only one request can be
              pending at a time.
            </p>
          )}
          {!team && (
            <Link
              className="my-3 inline-block text-sm font-medium underline"
              to="/dashboard/owner"
            >
              Check or request owner access
            </Link>
          )}
          <Requests key={user.uid + role} team={team} />
        </>
      ) : (
        <>
          <p className="mb-5">
            Sign in to submit your property for review and track its status.
          </p>
          <Link
            to="/register"
            state={{ ownerRole: true, ownerRequest: true }}
            className={button}
          >
            Create owner account
          </Link>
          <Link
            className="ml-4 underline"
            to="/login"
            state={{ ownerRequest: true }}
          >
            Log in
          </Link>
        </>
      )}
    </div>
  );
}
