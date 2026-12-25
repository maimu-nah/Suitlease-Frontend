import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";
import { api } from "../../api";
import useUserInfo from "../../hooks/useUserInfo";
import useAuth from "../../hooks/useAuth";

import OwnerDashboard from "./OwnerDashboard";
type Applicant = {
  email: string;
  name?: string;
  ownership: {
    reference: string;
    status: "pending" | "approved" | "revoked";
    requestedAt: string;
  };
};
const action =
  "inline-block rounded-full bg-brand-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-ink disabled:opacity-50";
const card = "mt-6 rounded-2xl border border-brand-line bg-white p-6 shadow-sm";

function Records<T>({
  path,
  children,
}: {
  path: string;
  children: (items: T[]) => React.ReactNode;
}) {
  const [items, setItems] = useState<T[]>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<T[]>(path, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setItems(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [path]);
  if (error)
    return (
      <p role="alert">
        Unable to load this information.{" "}
        <button className="underline" onClick={() => window.location.reload()}>
          Refresh access
        </button>
      </p>
    );
  return items ? children(items) : <p>Loading…</p>;
}

export default function OwnerAccess() {
  const { user } = useAuth();
  const { role, ownerStatus, loading } = useUserInfo();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (loading) return <p>Checking access…</p>;
  if (!role || !user)
    return <p>Unable to confirm account access. Please reload.</p>;
  if (role === "admin")
    return <Navigate replace to="/dashboard/admin/owners" />;
  if (ownerStatus === "approved")
    return <OwnerDashboard key={user.uid} role={role} />;
  async function apply() {
    setBusy(true);
    try {
      await api.post("/owner-access");
      window.location.reload();
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  return (
    <main className="min-h-dvh bg-brand-ivory px-[5%] py-12 text-brand-navy">
      <div className="mx-auto max-w-4xl">
        <nav className="mb-12 flex justify-between text-sm font-medium">
          <Link to="/">SuiteLease</Link>
          <Link to={"/dashboard/" + role}>Tenant dashboard →</Link>
        </nav>
        <p className="mb-3 text-xs uppercase tracking-widest text-brand-rust">
          Property owner
        </p>
        <h1 className="text-4xl font-bold">Owner access</h1>
        <section className={card}>
          {ownerStatus === "pending" ? (
            <p>
              Your request is pending admin review. You can continue using your
              tenant dashboard.
            </p>
          ) : ownerStatus === "revoked" ? (
            <p>
              Owner access has been revoked. Contact an administrator for
              review.
            </p>
          ) : (
            <>
              <p className="mb-5">
                {ownerStatus === "rejected"
                  ? "Your previous request was declined. You may reapply."
                  : "Request admin approval to view apartments assigned to your account. Your tenant access will stay active."}
              </p>
              <button className={action} disabled={busy} onClick={apply}>
                Request owner access
              </button>
              {error && (
                <p role="alert">
                  Unable to apply. Refresh to check your status.
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export function OwnerReviews() {
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function review(
    person: Applicant,
    decision: "approved" | "rejected" | "revoked",
  ) {
    if (
      !window.confirm(
        "Set owner access for " + person.email + " to " + decision + "?",
      )
    )
      return;
    setBusy(true);
    setError(false);
    try {
      await api.post("/owner-access/review", {
        reference: person.ownership.reference,
        decision,
      });
    } catch {
      setError(true);
    } finally {
      setRevision((n) => n + 1);
      setBusy(false);
    }
  }
  return (
    <section className="mx-auto max-w-4xl p-5 text-brand-navy">
      <h1 className="text-3xl font-bold">Owner approvals</h1>
      <p className="my-4 text-brand-muted">
        Confirm identity and authorization before approving. Approval does not
        assign apartments.
      </p>
      {error && (
        <p role="alert">
          Decision could not be saved. Check the refreshed status.
        </p>
      )}
      <Records<Applicant> key={revision} path="/owner-access/team">
        {(people) =>
          people.length ? (
            people.map((person) => (
              <article className={card} key={person.ownership.reference}>
                <h2 className="font-bold wrap-anywhere">
                  {person.name} · {person.email}
                </h2>
                <p className="my-3 text-sm capitalize">
                  {person.ownership.status} · Requested{" "}
                  {new Date(person.ownership.requestedAt).toLocaleDateString()}
                </p>
                <div className="flex flex-wrap gap-3">
                  {person.ownership.status === "approved" ? (
                    <button
                      className={action}
                      disabled={busy}
                      onClick={() => review(person, "revoked")}
                    >
                      Revoke access
                    </button>
                  ) : (
                    <button
                      className={action}
                      disabled={busy}
                      onClick={() => review(person, "approved")}
                    >
                      {person.ownership.status === "revoked"
                        ? "Restore access"
                        : "Approve"}
                    </button>
                  )}
                  {person.ownership.status === "pending" && (
                    <button
                      className="text-brand-rust"
                      disabled={busy}
                      onClick={() => review(person, "rejected")}
                    >
                      Decline
                    </button>
                  )}
                </div>
              </article>
            ))
          ) : (
            <p>No owner requests yet.</p>
          )
        }
      </Records>
    </section>
  );
}
