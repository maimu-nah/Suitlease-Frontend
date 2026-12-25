import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { api } from "../../api";
import { Agreement } from "../../types";
import { price } from "../Apartments/listing";

export default function AgreementRequests() {
  const [rows, setRows] = useState<Agreement[]>();
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [retry, refresh] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Agreement[]>("/api/agreements/pending", {
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Could not load the agreement queue.");
      });
    return () => controller.abort();
  }, [retry]);
  async function decide(row: Agreement, accepted: boolean) {
    if (
      !window.confirm(
        (accepted ? "Approve" : "Decline") +
          " the request from " +
          row.email +
          " for " +
          row.apartmentNo +
          " at " +
          price.format(row.rent) +
          "/month?",
      )
    )
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.patch("/agreements/respond/" + row._id, { accepted });
      setRows((list) => list?.filter((item) => item._id !== row._id));
      setNotice(accepted ? "Agreement approved." : "Request declined.");
    } catch (e) {
      setError(
        (isAxiosError(e) && e.response?.data?.message) ||
          "Could not update this agreement. Refresh the queue and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const filtered = rows?.filter((row) =>
    [row.email, row.name, row.apartmentNo]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold">
          Pending agreements {rows && " · " + rows.length}
        </h2>
        <input
          type="search"
          aria-label="Search agreements"
          placeholder="Name, email or apartment"
          className="w-full rounded-xl border border-brand-line p-3 text-sm sm:w-72"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="mt-4 text-brand-rust">
          {error}{" "}
          <button
            onClick={() => {
              setError("");
              refresh((n) => n + 1);
            }}
            className="underline"
          >
            Refresh
          </button>
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4">
          {notice}
        </p>
      )}
      {!rows && !error && <p className="mt-5">Loading agreements…</p>}
      {filtered?.length === 0 && (
        <p className="mt-6 text-brand-muted">
          {rows?.length ? "No matches." : "No pending requests."}
        </p>
      )}
      {filtered?.map((row) => (
        <article
          key={row._id}
          className="mt-5 flex flex-wrap items-center gap-4 border-t border-brand-line pt-5"
        >
          <div className="min-w-0 flex-1 basis-44 wrap-anywhere">
            <h3 className="font-bold">{row.name || "Applicant"}</h3>
            <p className="text-sm text-brand-muted">{row.email}</p>
          </div>
          <div className="flex-1 basis-44">
            <strong>Apartment {row.apartmentNo}</strong>
            <p className="text-sm text-brand-muted">
              {price.format(row.rent)}/mo{" "}
              {row.createdAt &&
                " · " + new Date(row.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              className="text-sm font-medium text-brand-rust"
              disabled={busy}
              onClick={() => decide(row, false)}
            >
              Decline
            </button>
            <button
              className="rounded-full bg-brand-navy px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
              disabled={busy}
              onClick={() => decide(row, true)}
            >
              Approve
            </button>
          </div>
        </article>
      ))}
    </>
  );
}
