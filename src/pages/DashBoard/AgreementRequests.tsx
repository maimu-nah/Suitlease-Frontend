import RentalFile from "./RentalFile";
import { useEffect, useState, type ReactNode } from "react";
import { isAxiosError } from "axios";
import {
  FiCheckCircle,
  FiClock,
  FiSearch,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import { api } from "../../api";

import { price } from "../Apartments/listing";
import { SkeletonCard, SkeletonStatus } from "../../Components/Skeleton";

const filters = [
  ["all", "All pending", FiClock],
  ["single", "Single", FiUser],
  ["competing", "Competing", FiUsers],
] as const;
type Filter = (typeof filters)[number][0];
type Request = {
  workflow?: number;
  _id: string;
  name?: string;
  email: string;
  apartmentNo: string | number;
  rent: number;
  createdAt?: string;
  blockName?: string;
  block?: string;
  unavailable?: string;
  property?: string;
};
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const pageSize = 8;
const secondary =
  "rounded-full border border-brand-line bg-white px-4 py-2.5 text-sm font-medium hover:border-brand-navy disabled:opacity-50";

export default function AgreementRequests() {
  const [rows, setRows] = useState<Request[]>();
  const [busy, setBusy] = useState(false);
  const [retry, refresh] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Request[]>("/api/agreements/pending", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Could not load the agreement queue.");
      });
    return () => controller.abort();
  }, [retry]);

  async function decide(row: Request) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.patch("/agreements/respond/" + row._id, { accepted: false });
      setRows((list) => list?.filter((item) => item._id !== row._id));
      setNotice(
        "Request declined for " + row.email + " Â· Apartment " + row.apartmentNo,
      );
    } catch (e) {
      setError(
        (isAxiosError(e) && e.response?.data?.message) ||
          "Could not update this agreement. Refresh the queue and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="@container space-y-5 text-brand-navy"
      aria-label="Agreement review"
    >
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 p-4 text-sm text-rose-900"
        >
          {error}{" "}
          <button
            className="font-medium underline"
            disabled={busy}
            onClick={() => {
              setError("");
              setRows(undefined);
              refresh((n) => n + 1);
            }}
          >
            Refresh
          </button>
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 wrap-anywhere"
        >
          {notice}
        </p>
      )}
      {!rows && !error && (
        <SkeletonStatus label="Loading agreements…" className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <SkeletonCard key={i} lines={2} />
          ))}
        </SkeletonStatus>
      )}
      {rows && <AgreementQueue rows={rows} busy={busy} decide={decide} />}
    </section>
  );
}

export function AgreementQueue({
  rows,
  busy,
  decide,
  onChange,
  awaiting = 0,
  beforeList,
}: {
  onChange?: () => void;
  rows: Request[];
  busy: boolean;
  decide: (row: Request) => Promise<void>;
  awaiting?: number;
  beforeList?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [newest, setNewest] = useState(false);
  const [apartment, setApartment] = useState<string | number>();
  const [choice, setChoice] = useState<string>();
  function reset(next = 1) {
    setChoice(undefined);
    setPage(next);
  }

  const counts = new Map<string | number, number>();
  for (const row of rows)
    counts.set(row.apartmentNo, (counts.get(row.apartmentNo) ?? 0) + 1);
  const competing = (row: Request) => (counts.get(row.apartmentNo) ?? 0) > 1;
  const multiple = rows.filter(competing).length;
  const search = query.trim().toLowerCase();
  const results = rows
    .filter(
      (row) =>
        (apartment === undefined || row.apartmentNo === apartment) &&
        (filter === "all" || competing(row) === (filter === "competing")) &&
        [
          row.email,
          row.name,
          row.apartmentNo,
          row.property,
          row.blockName ?? row.block,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search),
    )
    .sort(
      (a, b) =>
        (newest ? -1 : 1) *
        (a.createdAt ?? "").localeCompare(b.createdAt ?? ""),
    );
  const pages = Math.ceil(results.length / pageSize);
  const current = Math.min(page, pages || 1);
  const offset = (current - 1) * pageSize;

  return (
    <fieldset
      disabled={busy}
      className="@container min-w-0 space-y-5 text-brand-navy disabled:opacity-70"
    >
      <div
        className={
          "grid gap-2 @lg:gap-4 " +
          (onChange ? "grid-cols-2 @xl:grid-cols-4" : "grid-cols-3")
        }
        role="group"
        aria-label="Filter requests"
      >
        {filters.map(([key, label, Icon]) => (
          <button
            key={key}
            aria-pressed={filter === key}
            onClick={() => {
              setFilter(key);
              setApartment(undefined);
              reset();
            }}
            className="flex min-w-0 cursor-pointer flex-col items-start gap-2 rounded-2xl border border-brand-navy/10 bg-white p-2.5 text-left shadow-sm transition-colors hover:border-brand-orange aria-pressed:bg-brand-navy aria-pressed:text-white @lg:flex-row @lg:items-center @lg:gap-4 @lg:p-5"
          >
            <Icon
              aria-hidden
              className={
                "size-8 shrink-0 rounded-xl p-2 @lg:size-12 @lg:p-3 " +
                (filter === key
                  ? "bg-white/10 text-brand-orange"
                  : "bg-brand-peach text-brand-rust")
              }
            />
            <span className="text-xs font-medium @lg:text-sm">
              {label}
              <strong className="mt-1 block font-heading text-2xl leading-none tabular-nums @lg:text-3xl">
                {key === "all"
                  ? rows.length
                  : key === "single"
                    ? rows.length - multiple
                    : multiple}
              </strong>
            </span>
          </button>
        ))}
        {onChange && (
          <a
            href={awaiting ? "#awaiting-signature" : undefined}
            aria-label={"Awaiting signature: " + awaiting}
            className="flex min-w-0 flex-col items-start gap-2 rounded-2xl border border-brand-navy/10 bg-white p-2.5 text-left shadow-sm transition-colors hover:border-brand-orange @lg:flex-row @lg:items-center @lg:gap-4 @lg:p-5"
          >
            <FiCheckCircle
              aria-hidden
              className="size-8 shrink-0 rounded-xl bg-brand-peach p-2 text-brand-rust @lg:size-12 @lg:p-3"
            />
            <span className="text-xs font-medium @lg:text-sm">
              Awaiting signature
              <strong className="mt-1 block font-heading text-2xl leading-none tabular-nums @lg:text-3xl">
                {awaiting}
              </strong>
            </span>
          </a>
        )}
      </div>
      {beforeList}
      <section id="awaiting-signature" className="scroll-mt-24 overflow-hidden rounded-3xl border border-brand-navy/10 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 @lg:px-6">
          <h2 className="text-xl font-bold">Pending agreements</h2>
          <div className="flex w-full flex-wrap gap-2 @3xl:w-[25rem] @3xl:flex-nowrap">
            <label className="flex min-w-0 flex-1 basis-56 items-center gap-2 rounded-xl border border-brand-line px-3 py-2.5 focus-within:ring-2 focus-within:ring-brand-navy">
              <FiSearch className="shrink-0 text-brand-muted" aria-hidden />
              <input
                type="search"
                aria-label="Search agreements"
                placeholder="Name, email or apartment"
                className="min-w-0 flex-1 text-sm outline-none"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  reset();
                }}
              />
            </label>
            <select
              className="rounded-xl border border-brand-line bg-white px-3 py-2.5 text-sm"
              aria-label="Sort requests"
              value={newest ? "newest" : "oldest"}
              onChange={(e) => {
                setNewest(e.target.value === "newest");
                reset();
              }}
            >
              <option value="oldest">Oldest first</option>
              <option value="newest">Newest first</option>
            </select>
          </div>
        </div>
        {apartment !== undefined && (
          <div className="flex flex-wrap justify-between gap-2 bg-brand-peach px-5 py-3 text-sm">
            <strong>Applicants for apartment {apartment}</strong>
            <button
              className="font-medium text-brand-rust"
              onClick={() => {
                setApartment(undefined);
                reset();
              }}
            >
              Show all apartments
            </button>
          </div>
        )}
        {multiple > 0 && (
          <p className="flex items-start gap-2 bg-brand-ivory px-5 py-3 text-sm text-brand-muted @lg:px-6">
            <FiUsers aria-hidden className="mt-0.5 shrink-0 text-brand-rust" />
            Competing requests are for the same apartment. Approving one
            automatically declines the others.
          </p>
        )}
        {!results.length && (
          <div className="border-t border-brand-line px-5 py-12 text-center">
            <FiCheckCircle
              className="mx-auto mb-3 size-12 rounded-2xl bg-brand-peach p-3 text-brand-rust"
              aria-hidden
            />
            <h3 className="font-bold">
              {rows.length ? "No matching requests" : "No pending requests."}
            </h3>
            {rows.length > 0 && (
              <button
                className="mt-3 text-sm font-medium text-brand-rust"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                  setApartment(undefined);
                  reset();
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        )}
        {results.slice(offset, offset + pageSize).map((row) => {
          const selected = choice === row._id;
          const name = row.name?.trim() || row.email.split("@")[0];
          const others = (counts.get(row.apartmentNo) ?? 1) - 1;
          const amount =
            Number(row.rent) > 0
              ? price.format(row.rent) + "/mo"
              : "Rent unavailable";
          return (
            <article
              key={row._id}
              className="border-t border-brand-line p-5 @lg:px-6"
            >
              <div className="grid items-center gap-4 @lg:grid-cols-[1.2fr_1fr] @3xl:grid-cols-[1.3fr_1fr_auto]">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-navy/5 text-sm font-bold"
                  >
                    {name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((word) => word[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0 wrap-anywhere">
                    <h3 className="font-bold">{name}</h3>
                    <a
                      className="text-sm text-brand-muted hover:underline"
                      href={
                        "mailto:" +
                        encodeURIComponent(row.email).replace("%40", "@")
                      }
                    >
                      {row.email}
                    </a>
                    {row.createdAt && (
                      <p className="mt-1 text-xs text-brand-muted">
                        Applied {date.format(new Date(row.createdAt))}
                      </p>
                    )}
                  </div>
                </div>
                <div className="min-w-0 wrap-anywhere">
                  <strong className="text-sm">
                    Apartment {row.apartmentNo}
                  </strong>
                  {row.property && (
                    <p className="text-sm text-brand-muted">{row.property}</p>
                  )}
                  <p className="text-sm text-brand-muted">{amount}</p>
                  {others > 0 && (
                    <button
                      className="mt-1 inline-block rounded-full bg-brand-peach px-2.5 py-1 text-xs font-medium text-brand-rust hover:underline"
                      aria-label={
                        "Compare applicants for apartment " + row.apartmentNo
                      }
                      onClick={() => {
                        setApartment(row.apartmentNo);
                        setQuery("");
                        setFilter("all");
                        reset();
                      }}
                    >
                      {others + 1} applicants
                    </button>
                  )}
                </div>
                {!selected && (
                  <div className="flex flex-wrap justify-end gap-2 @lg:col-span-2 @3xl:col-span-1">
                    <button
                      className={secondary}
                      onClick={() => setChoice(row._id)}
                    >
                      Decline
                    </button>
                    {row.unavailable && (
                      <button disabled className={secondary}>
                        {row.unavailable}
                      </button>
                    )}
                  </div>
                )}
              </div>
              {onChange && row.workflow === 2 && !row.unavailable && (
                <RentalFile owner id={row._id} changed={onChange} />
              )}
              {!onChange && (
                <p className="mt-2 text-xs text-brand-muted">
                  Only the assigned owner can sign an offer.
                </p>
              )}
              {onChange && row.workflow !== 2 && (
                <p className="text-xs text-brand-muted">
                  Waiting for the applicant to complete the new application.
                </p>
              )}
              {selected && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-navy/5 p-4 text-sm">
                  <div className="min-w-0 flex-1 basis-64 wrap-anywhere">
                    <p>
                      Decline <strong>{row.email}</strong> for apartment{" "}
                      {row.apartmentNo} ({amount})?
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={secondary}
                      onClick={() => setChoice(undefined)}
                    >
                      Cancel
                    </button>
                    <button
                      className={
                        "rounded-full bg-rose-800 px-5 py-2.5 font-medium text-white"
                      }
                      onClick={() => {
                        setApartment(undefined);
                        setChoice(undefined);
                        void decide(row);
                      }}
                    >
                      {busy ? "Saving..." : "Confirm decline"}
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
        {pages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-line p-5 text-sm">
            <button
              className={secondary}
              disabled={current === 1}
              onClick={() => reset(current - 1)}
            >
              Previous
            </button>
            Page {current} of {pages}
            <button
              className={secondary}
              disabled={current === pages}
              onClick={() => reset(current + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>
    </fieldset>
  );
}
