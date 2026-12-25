import { useState } from "react";
import {
  FiCheck,
  FiCheckCircle,
  FiHome,
  FiInbox,
  FiLayers,
  FiMail,
  FiMapPin,
  FiSearch,
} from "react-icons/fi";

export type Inquiry = {
  reference: string;
  property: string;
  area: string;
  units: number;
  email: string;
  pending: boolean;
  created?: string;
};

const groups = [
  ["all", "All pending", FiInbox],
  ["single", "Single unit", FiHome],
  ["multi", "Multi-unit", FiLayers],
] as const;
const pageSize = 8;
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const outline =
  "rounded-full border border-brand-line bg-white px-4 py-2 text-sm font-medium hover:border-brand-navy disabled:opacity-50";

export default function InquiryQueue({
  rows,
  busy,
  review,
}: {
  rows: Inquiry[];
  busy: boolean;
  review: (reference: string) => void;
}) {
  const [filter, setFilter] = useState<(typeof groups)[number][0]>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("oldest");
  const singles = rows.filter((row) => row.units === 1).length;
  const query = search.trim().toLowerCase();
  const matches = rows.filter(
    (row) =>
      (filter === "all" ||
        (filter === "single" ? row.units === 1 : row.units > 1)) &&
      [row.property, row.area, row.email]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );
  if (sort === "newest") matches.reverse();
  if (sort === "units") matches.sort((a, b) => b.units - a.units);
  const pages = Math.ceil(matches.length / pageSize);
  const current = Math.min(page, pages || 1);
  const offset = (current - 1) * pageSize;
  return (
    <section
      className="@container space-y-5 text-brand-navy"
      aria-label="Listing inquiry queue"
    >
      <div
        className="grid grid-cols-3 gap-2 @lg:gap-4"
        role="group"
        aria-label="Filter by property size"
      >
        {groups.map(([key, label, Icon]) => (
          <button
            key={key}
            aria-pressed={filter === key}
            onClick={() => {
              setFilter(key);
              setPage(1);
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
                    ? singles
                    : rows.length - singles}
              </strong>
            </span>
          </button>
        ))}
      </div>
      <section className="overflow-hidden rounded-3xl border border-brand-navy/10 bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-4 p-5 @lg:px-6">
          <h2 className="text-xl font-bold">Pending inquiries</h2>
          <div className="flex w-full flex-wrap gap-2 @3xl:w-[26rem] @3xl:flex-nowrap">
            <label className="flex min-w-0 flex-1 basis-56 items-center gap-2 rounded-xl border border-brand-line px-3 py-2.5 focus-within:ring-2 focus-within:ring-brand-navy">
              <FiSearch className="shrink-0 text-brand-muted" aria-hidden />
              <input
                aria-label="Search inquiries"
                placeholder="Property, area or email"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="min-w-0 flex-1 text-sm outline-none"
              />
            </label>
            <select
              aria-label="Sort inquiries"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-brand-line bg-white px-3 py-2.5 text-sm"
            >
              <option value="oldest">Oldest first</option>
              <option value="newest">Newest first</option>
              <option value="units">Most units</option>
            </select>
          </div>
        </header>
        {rows.length > 0 && (
          <p className="bg-brand-ivory px-5 py-3 text-sm leading-6 text-brand-muted @lg:px-6">
            {rows.length === 50 && (
              <strong>Showing the 50 oldest pending inquiries. </strong>
            )}
            Contact the applicant before marking an inquiry reviewed. Listings
            are published separately.
          </p>
        )}
        {!matches.length && (
          <div className="border-t border-brand-line px-5 py-12 text-center">
            {rows.length ? (
              <FiSearch
                className="mx-auto mb-4 size-12 rounded-2xl bg-brand-peach p-3 text-brand-rust"
                aria-hidden
              />
            ) : (
              <FiCheckCircle
                className="mx-auto mb-4 size-12 rounded-2xl bg-emerald-50 p-3 text-emerald-800"
                aria-hidden
              />
            )}
            <h3 className="text-lg font-bold">
              {rows.length ? "No matching inquiries" : "No pending requests."}
            </h3>
            {rows.length ? (
              <button
                className="mt-3 text-sm font-semibold text-brand-rust"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                  setPage(1);
                }}
              >
                Clear filters
              </button>
            ) : (
              <p className="mt-1 text-sm text-brand-muted">
                New property inquiries will appear here for review.
              </p>
            )}
          </div>
        )}
        {matches.slice(offset, offset + pageSize).map((row) => (
          <article
            key={row.reference}
            className="grid items-center gap-4 border-t border-brand-line p-5 @lg:grid-cols-2 @lg:px-6 @3xl:grid-cols-[1fr_1fr_auto]"
          >
            <div className="flex min-w-0 items-start gap-3">
              <span
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-navy/5"
                aria-hidden
              >
                {row.units === 1 ? (
                  <FiHome size={20} />
                ) : (
                  <FiLayers size={20} />
                )}
              </span>
              <div className="min-w-0 wrap-anywhere">
                <h3 className="font-bold">{row.property}</h3>
                <p className="mt-1 flex items-start gap-1.5 text-sm text-brand-muted">
                  <FiMapPin aria-hidden className="mt-0.5 shrink-0" />
                  {row.area}
                </p>
                <span className="mt-2 inline-block rounded-full bg-brand-peach px-2.5 py-1 text-xs font-medium text-brand-rust">
                  {row.units.toLocaleString()}{" "}
                  {row.units === 1 ? "unit" : "units"}
                </span>
              </div>
            </div>
            <div className="min-w-0 text-sm">
              <a
                href={
                  "mailto:" +
                  encodeURIComponent(row.email).replace("%40", "@") +
                  "?subject=" +
                  encodeURIComponent("SuiteLease inquiry: " + row.property)
                }
                className="flex items-start gap-2 font-medium wrap-anywhere hover:text-brand-rust hover:underline"
              >
                <FiMail
                  aria-hidden
                  className="mt-0.5 shrink-0 text-brand-rust"
                />
                {row.email}
              </a>
              {row.created && (
                <p className="mt-1.5 text-xs text-brand-muted">
                  Received{" "}
                  <time dateTime={row.created}>
                    {date.format(new Date(row.created))}
                  </time>
                </p>
              )}
            </div>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-ink disabled:opacity-50 @lg:col-span-2 @lg:justify-self-end @3xl:col-span-1"
              disabled={busy}
              onClick={() => review(row.reference)}
            >
              <FiCheck aria-hidden />
              Mark reviewed
            </button>
          </article>
        ))}
        {pages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-line p-5 text-sm">
            <button
              className={outline}
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              Previous
            </button>
            Page {current} of {pages}
            <button
              className={outline}
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>
    </section>
  );
}
