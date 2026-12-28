import { useEffect, useState, type FormEvent } from "react";
import {
  FiCheck,
  FiCopy,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTag,
} from "react-icons/fi";
import { api } from "../../api";
import type { Coupon } from "../../types";
import { panelStyle } from "./Workspace";

const field =
  "mt-2 w-full min-w-0 rounded-xl border border-brand-line bg-white px-3.5 py-3 text-sm font-normal outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10";
const action =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-navy px-5 py-3 text-sm font-medium text-white hover:bg-brand-ink disabled:opacity-50";

export default function ManageCoupon() {
  const [items, setItems] = useState<Coupon[]>();
  const [failed, setFailed] = useState(false);
  const [revision, refresh] = useState(0);
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [limit, setLimit] = useState(6);
  const [copied, setCopied] = useState("");
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Coupon[]>("/coupons", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setItems(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(""), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  function reload() {
    setFailed(false);
    setItems(undefined);
    refresh((n) => n + 1);
  }

  async function copy(value: string) {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
    } catch {
      setCopyError(true);
    }
  }

  const trimmed = code.trim();
  const duplicate =
    trimmed &&
    items?.some(
      (item) => item.code.trim().toLowerCase() === trimmed.toLowerCase(),
    );
  const valid =
    items &&
    trimmed &&
    !duplicate &&
    Number(discount) > 0 &&
    Number(discount) <= 100;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setFeedback("");
    try {
      await api.post("/coupons", {
        code: trimmed,
        discount: Number(discount),
        ...(description.trim() && { description: description.trim() }),
      });
      setFeedback("Coupon created.");
      setCode("");
      setDiscount("");
      setDescription("");
      setQuery("");
      setSort("recent");
      setLimit(6);
      reload();
    } catch {
      setFeedback(
        "Could not confirm creation. Refresh the coupon list before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }

  const term = query.trim().toLowerCase();
  const results = (items ?? []).filter((item) =>
    [item.code, item.description].join(" ").toLowerCase().includes(term),
  );
  if (sort === "high") results.sort((a, b) => b.discount - a.discount);
  if (sort === "low") results.sort((a, b) => a.discount - b.discount);

  return (
    <div className="@container space-y-5 text-brand-navy">
      <div className="grid items-start gap-5 @3xl:grid-cols-[1.25fr_1fr]">
        <form
          onSubmit={submit}
          className={panelStyle}
          onChange={() => setFeedback("")}
        >
          <h2 className="mb-5 text-xl font-bold tracking-tight">
            Create coupon
          </h2>
          <fieldset
            disabled={busy}
            className="min-w-0 space-y-4 text-sm font-medium"
          >
            <div className="grid gap-4 @md:grid-cols-[1fr_9rem]">
              <label className="min-w-0">
                Coupon code
                <input
                  required
                  maxLength={200}
                  autoComplete="off"
                  placeholder="e.g. WELCOME10"
                  className={field}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  aria-invalid={!!duplicate}
                />
              </label>
              <label>
                Discount (%)
                <input
                  required
                  type="number"
                  min="0.01"
                  max="100"
                  step="0.01"
                  placeholder="10"
                  className={field}
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </label>
            </div>
            {duplicate && (
              <p role="alert" className="text-brand-rust">
                This code already exists.
              </p>
            )}
            <label className="block">
              Description{" "}
              <span className="font-normal text-brand-muted">(optional)</span>
              <textarea
                maxLength={200}
                rows={3}
                placeholder="Who is this offer for?"
                className={field + " resize-y"}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button className={action} disabled={busy || !valid}>
                <FiPlus aria-hidden />
                {busy ? "Creating..." : "Create coupon"}
              </button>
              {feedback && (
                <p role="status" className="text-sm text-brand-muted">
                  {feedback}
                </p>
              )}
            </div>
          </fieldset>
        </form>
        <aside className="min-w-0 space-y-4">
          <div className="overflow-hidden rounded-3xl bg-brand-navy text-white">
            <div className="relative isolate p-6">
              <FiTag
                aria-hidden
                className="absolute -right-6 -top-4 -z-10 size-44 rotate-12 text-white/5"
              />
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/85">
                <FiTag className="text-brand-orange" size={18} aria-hidden />
                Live preview
              </h2>
              <p className="mt-5 font-heading text-4xl font-bold tracking-tight wrap-anywhere">
                {discount && Number(discount) > 0 && Number(discount) <= 100
                  ? Number(discount) + "% off"
                  : "Your discount"}
              </p>
              <p className="mt-2 text-sm leading-6 whitespace-pre-wrap text-white/80 wrap-anywhere">
                {description.trim() ||
                  "Your offer description will appear here."}
              </p>
            </div>
            <div className="relative mx-4 border-t border-dashed border-white/35 px-2 py-5 before:absolute before:-top-3 before:-left-7 before:size-6 before:rounded-full before:bg-brand-ivory after:absolute after:-top-3 after:-right-7 after:size-6 after:rounded-full after:bg-brand-ivory">
              <p className="font-heading text-lg font-bold tracking-widest wrap-anywhere">
                {trimmed || "COUPON CODE"}
              </p>
            </div>
          </div>
          <p className="px-2 text-sm leading-6 text-brand-muted">
            Coupon codes are public. Rent checkout doesn’t currently accept
            discounts.
          </p>
        </aside>
      </div>
      <section className={panelStyle}>
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold tracking-tight">
            Coupon library
            {items && (
              <span className="ml-2 rounded-full bg-brand-navy/5 px-2.5 py-1 text-sm">
                {items.length}
              </span>
            )}
          </h2>
          <div className="flex w-full flex-wrap gap-2 @3xl:w-auto">
            <label className="flex min-w-0 flex-1 basis-44 items-center gap-2 rounded-xl border border-brand-line px-3 focus-within:ring-2 focus-within:ring-brand-navy">
              <FiSearch aria-hidden className="shrink-0 text-brand-muted" />
              <input
                type="search"
                aria-label="Search coupons"
                placeholder="Search coupons"
                className="min-w-0 flex-1 py-2.5 text-sm outline-none"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(6);
                }}
              />
            </label>
            <select
              aria-label="Sort coupons"
              className="rounded-xl border border-brand-line bg-white px-3 py-2 text-sm"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setLimit(6);
              }}
            >
              <option value="recent">Newest first</option>
              <option value="high">Highest discount</option>
              <option value="low">Lowest discount</option>
            </select>
            <button
              disabled={busy}
              aria-label="Refresh coupons"
              onClick={reload}
              className="rounded-xl border border-brand-line p-3 hover:bg-brand-ivory"
            >
              <FiRefreshCw aria-hidden />
            </button>
          </div>
        </header>
        {copyError && (
          <p role="alert" className="mt-4 text-sm text-brand-rust">
            Select the code to copy it manually.
          </p>
        )}
        {failed ? (
          <p role="alert" className="mt-5 text-brand-rust">
            Could not load coupons.{" "}
            <button className="underline" onClick={reload}>
              Retry
            </button>
          </p>
        ) : !items ? (
          <div role="status" aria-busy="true" className="mt-5 space-y-4">
            <span className="sr-only">Loading coupons…</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4 border-t border-brand-line pt-4 first:border-t-0 first:pt-0">
                <div className="h-9 w-20 animate-pulse rounded-xl bg-brand-navy/[.06]" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-brand-navy/[.06]" />
                  <div className="h-3 w-48 max-w-full animate-pulse rounded bg-brand-navy/[.06]" />
                </div>
                <div className="h-9 w-28 animate-pulse rounded-full bg-brand-navy/[.06]" />
              </div>
            ))}
          </div>
        ) : !results.length ? (
          <div className="mt-5 rounded-2xl bg-brand-ivory p-6 text-center text-sm text-brand-muted">
            {term ? (
              <>
                No matching coupons.{" "}
                <button
                  className="font-medium text-brand-rust"
                  onClick={() => setQuery("")}
                >
                  Clear search
                </button>
              </>
            ) : (
              "Create your first coupon to see it here."
            )}
          </div>
        ) : (
          <div className="mt-5 divide-y divide-brand-line border-t border-brand-line">
            {results.slice(0, limit).map((item, index) => (
              <article
                key={item._id ?? index}
                className="flex flex-wrap items-center gap-4 py-4"
              >
                <span className="rounded-xl bg-brand-peach px-3 py-2 text-sm font-semibold text-brand-rust">
                  {item.discount}% off
                </span>
                <div className="min-w-0 flex-1 basis-36 wrap-anywhere">
                  <h3 className="font-bold select-all">{item.code}</h3>
                  {item.description && (
                    <p className="mt-1 text-sm whitespace-pre-wrap text-brand-muted">
                      {item.description}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => copy(item.code)}
                  className="ml-auto inline-flex items-center gap-2 rounded-full border border-brand-line px-4 py-2 text-sm font-medium hover:border-brand-navy"
                >
                  {copied === item.code ? (
                    <>
                      <FiCheck aria-hidden />
                      Copied
                    </>
                  ) : (
                    <>
                      <FiCopy aria-hidden />
                      Copy code
                    </>
                  )}
                </button>
              </article>
            ))}
            {results.length > limit && (
              <button
                className="w-full pt-4 text-sm font-medium text-brand-rust"
                onClick={() => setLimit((n) => n + 6)}
              >
                Show more coupons
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
