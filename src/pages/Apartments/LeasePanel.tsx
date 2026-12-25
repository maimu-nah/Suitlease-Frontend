import RentalApplication from "./RentalApplication";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { FiArrowRight, FiCheckCircle, FiFileText, FiKey } from "react-icons/fi";
import { api } from "../../api";
import useAuth from "../../hooks/useAuth";
import useUserInfo from "../../hooks/useUserInfo";
import useAgreementApplication from "../../hooks/useAgreementApplication";
import type { Apartment } from "../../types";
import { price } from "./listing";
import { demoProfile } from "./demoProfile";
import VisitActions from "./VisitActions";

export type Listing = Apartment & { leased: boolean };
type Status = "pending" | "approved" | "declined" | null;
const action =
  "flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-brand-navy px-4 py-3.5 font-medium text-white transition-colors hover:bg-brand-ink disabled:cursor-wait disabled:opacity-60";

function Application({ unit, search }: { unit: Listing; search: string }) {
  const { user } = useAuth();
  const { role, loading } = useUserInfo();
  const apply = useAgreementApplication();
  const [status, setStatus] = useState<Status>();
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!user || role !== "user" || unit.leased) return;
    const controller = new AbortController();
    api
      .get<{ status: Status }>(`/apartments/${unit._id}/application`, {
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (![null, "pending", "approved", "declined"].includes(data.status))
          throw Error();
        if (!controller.signal.aborted) setStatus(data.status);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Could not check your application status.");
      });
    return () => controller.abort();
  }, [unit._id, unit.leased, user, role, retry]);

  async function submit(application: Record<string, unknown>) {
    if (busy || !review || status !== null) return;
    setBusy(true);
    setError("");
    try {
      await apply(unit, application, {
        onError: setError,
        onSuccess: () => setStatus("pending"),
      });
    } finally {
      setBusy(false);
    }
  }

  if (unit.leased)
    return (
      <div className="space-y-3">
        <button
          disabled
          className={action + " w-full cursor-not-allowed opacity-60"}
        >
          Apply for lease
        </button>
        <Link
          className="block text-center font-medium text-brand-rust hover:underline"
          to="/apartments"
        >
          Browse other apartments
        </Link>
      </div>
    );
  if (!(unit.rent > 0))
    return <p>Applications are paused until rent is confirmed.</p>;
  if (loading) return <p role="status">Checking account…</p>;
  if (!user)
    return (
      <Link
        to="/login"
        state={{ apartmentReturn: { id: unit._id, search } }}
        className={action}
      >
        Log in to apply <FiArrowRight />
      </Link>
    );
  if (!role)
    return (
      <p role="alert">
        Could not verify your account. Refresh the page to retry.
      </p>
    );
  if (role !== "user")
    return (
      <Link className={action} to="/agreements">
        View agreements
      </Link>
    );
  if (status === undefined)
    return error ? (
      <p role="alert">
        {error}{" "}
        <button
          className="cursor-pointer underline"
          onClick={() => {
            setError("");
            setRetry((n) => n + 1);
          }}
        >
          Retry
        </button>
      </p>
    ) : (
      <p role="status">Checking applications…</p>
    );
  if (status)
    return (
      <div className="space-y-4">
        <p
          role="status"
          className="rounded-xl bg-brand-peach p-3 text-center font-medium"
        >
          Application {status}
        </p>
        <Link className={action} to="/agreements">
          View agreements
        </Link>
      </div>
    );
  if (!review)
    return (
      <button type="button" className={action} onClick={() => setReview(true)}>
        Apply for agreement <FiArrowRight />
      </button>
    );
  return (
    <RentalApplication
      email={user.email || ""}
      submit={submit}
      busy={busy}
      error={error}
      cancel={() => {
        setReview(false);
        setError("");
      }}
    />
  );
}

export default function LeasePanel({
  unit,
  search,
}: {
  unit: Listing;
  search: string;
}) {
  const { user } = useAuth();
  const home = demoProfile(unit);
  return (
    <aside
      aria-label="Lease application"
      className="rounded-3xl border border-brand-line bg-white p-6 shadow-sm xl:p-8"
    >
      {unit.leased && (
        <span className="mb-4 inline-block rounded-full bg-brand-navy px-3 py-1 text-sm font-semibold text-white">
          Rented
        </span>
      )}
      <p className="text-sm font-medium text-brand-muted">Monthly rent · USD</p>
      <p className="mt-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
        {unit.rent > 0 ? price.format(unit.rent) : "Not listed"}
      </p>
      {home && !unit.leased && unit.rent > 0 ? (
        <div className="my-5 text-sm">
          <p className="mb-5 inline-flex rounded-full bg-brand-peach px-3 py-1.5 font-medium text-brand-rust">
            Move-in · {home.availability}
          </p>
          <dl className="space-y-3">
            {[
              ["Minimum lease", home.minimum + " months"],
              ["First month’s rent", price.format(unit.rent)],
              ["Security deposit", price.format(home.deposit)],
              ["Monthly maintenance", price.format(home.maintenance)],
            ].map(([name, amount]) => (
              <div key={name} className="flex justify-between gap-3">
                <dt className="text-brand-muted">{name}</dt>
                <dd className="font-medium">{amount}</dd>
              </div>
            ))}
            <div className="flex flex-wrap justify-between gap-2 border-t border-brand-line pt-4 text-base font-bold">
              <dt>Estimated move-in</dt>
              <dd>{price.format(home.moveIn)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-brand-muted">
            Sample estimate · Gas and electricity excluded
          </p>
        </div>
      ) : (
        <div className="my-6 border-y border-brand-line py-5">
          <h2 className="font-heading text-lg font-bold">
            {unit.leased ? "Already leased" : "How to apply"}
          </h2>
          {unit.leased ? (
            <p className="mt-2 text-sm text-brand-muted">
              This apartment is no longer accepting applications.
            </p>
          ) : (
            <ol className="mt-4 space-y-4 text-sm text-brand-muted">
              <li className="flex items-center gap-3">
                <FiFileText className="shrink-0 text-brand-rust" />
                Review and submit your application.
              </li>
              <li className="flex items-center gap-3">
                <FiCheckCircle className="shrink-0 text-brand-rust" />
                Track the decision in Agreements.
              </li>
              <li className="flex items-center gap-3">
                <FiKey className="shrink-0 text-brand-rust" />
                Sign the offer and pay move-in costs to activate your lease.
              </li>
            </ol>
          )}
        </div>
      )}
      <Application key={user?.uid ?? "guest"} unit={unit} search={search} />
      {!unit.leased && <VisitActions unit={unit} search={search} />}
      {!unit.leased && (
        <p className="mt-4 text-center text-xs leading-5 text-brand-muted">
          No payment is taken when you apply.
        </p>
      )}
    </aside>
  );
}
