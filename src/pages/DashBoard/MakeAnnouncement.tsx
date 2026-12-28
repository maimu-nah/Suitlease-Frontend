import { useEffect, useState, type FormEvent } from "react";
import {
  FiBell,
  FiChevronDown,
  FiEye,
  FiGlobe,
  FiRefreshCw,
  FiSearch,
  FiSend,
} from "react-icons/fi";
import { api, publicApi } from "../../api";
import type { Announcement } from "../../types";
import { panelStyle } from "./Workspace";

const field =
  "w-full rounded-xl border border-brand-line bg-white px-4 py-3 text-sm font-normal outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10";
const primary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-navy px-5 py-3 text-sm font-medium text-white hover:bg-brand-ink disabled:opacity-50";
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

function Published({
  revision,
  refresh,
}: {
  revision: number;
  refresh: () => void;
}) {
  const [items, setItems] = useState<Announcement[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(5);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setItems(undefined);
    publicApi
      .get<Announcement[]>("/announcements", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setItems(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [revision]);

  const term = query.trim().toLowerCase();
  const matches = items?.filter((item) =>
    [item.title, item.description].join(" ").toLowerCase().includes(term),
  );
  return (
    <section className={panelStyle}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold tracking-tight">
          Published notices
          {items && (
            <span className="ml-2 rounded-full bg-brand-navy/5 px-2.5 py-1 text-sm">
              {items.length}
            </span>
          )}
        </h2>
        <div className="flex w-full gap-2 @2xl:w-auto">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-brand-line px-3 focus-within:ring-2 focus-within:ring-brand-navy">
            <FiSearch aria-hidden className="shrink-0 text-brand-muted" />
            <input
              type="search"
              className="min-w-0 flex-1 py-2.5 text-sm outline-none"
              aria-label="Search published notices"
              placeholder="Search notices"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(5);
              }}
            />
          </label>
          <button
            className="rounded-xl border border-brand-line p-3 hover:bg-brand-ivory"
            onClick={refresh}
            aria-label="Refresh published notices"
            title="Refresh published notices"
          >
            <FiRefreshCw aria-hidden />
          </button>
        </div>
      </header>
      {failed ? (
        <p role="alert" className="mt-4 text-sm text-brand-rust">
          Could not load notices. Refresh to try again.
        </p>
      ) : !matches ? (
        <div role="status" aria-busy="true" className="mt-4 space-y-3">
          <span className="sr-only">Loading notices…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 py-2">
              <div className="size-10 shrink-0 animate-pulse rounded-xl bg-brand-navy/[.06]" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-brand-navy/[.06]" />
                <div className="h-3 w-24 animate-pulse rounded bg-brand-navy/[.06]" />
              </div>
            </div>
          ))}
        </div>
      ) : !matches.length ? (
        <p className="mt-5 rounded-xl bg-brand-ivory p-5 text-center text-sm text-brand-muted">
          {term ? "No matching notices." : "No announcements published yet."}
        </p>
      ) : (
        <div className="mt-4 divide-y divide-brand-line border-t border-brand-line">
          {matches.slice(0, limit).map((item) => (
            <details key={item._id || item.date + item.title} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 py-4 [&::-webkit-details-marker]:hidden">
                <FiBell
                  className="size-10 shrink-0 rounded-xl bg-brand-peach p-2.5 text-brand-rust"
                  aria-hidden
                />
                <span className="flex min-w-0 flex-1 flex-col gap-1 @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-4">
                  <strong className="wrap-anywhere">{item.title}</strong>
                  <time
                    className="shrink-0 text-sm text-brand-muted"
                    dateTime={item.date}
                  >
                    {date.format(new Date(item.date))}
                  </time>
                </span>
                <FiChevronDown
                  className="shrink-0 group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="pb-5 text-sm leading-6 whitespace-pre-wrap text-brand-muted wrap-anywhere @lg:pl-13">
                {item.description}
              </p>
            </details>
          ))}
          {matches.length > limit && (
            <button
              className="w-full pt-4 text-sm font-medium text-brand-rust"
              onClick={() => setLimit((n) => n + 5)}
            >
              Show more notices
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default function MakeAnnouncement() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [revision, setRevision] = useState(0);
  const ready = Boolean(title.trim() && description.trim());

  function resetFeedback() {
    setConfirm(false);
    setError("");
    setSuccess(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || busy) return;
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/announcements", {
        title: title.trim(),
        description: description.trim(),
      });
      if (!data?.insertedId && !data?.result?.insertedId) throw Error();
      setTitle("");
      setDescription("");
      setSuccess(true);
      setRevision((n) => n + 1);
    } catch {
      setError(
        "Publication could not be confirmed. Check published notices before retrying.",
      );
      setRevision((n) => n + 1);
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  return (
    <div className="@container space-y-5 text-brand-navy">
      {success && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          Announcement published.
        </p>
      )}
      <div className="grid items-start gap-5 @3xl:grid-cols-[1.25fr_1fr]">
        <form onSubmit={submit} className={panelStyle}>
          <h2 className="text-xl font-bold tracking-tight">New announcement</h2>
          <fieldset disabled={busy} className="mt-5 min-w-0 space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="announcement-title"
                  className="text-sm font-medium"
                >
                  Title
                </label>
                <span className="text-xs tabular-nums text-brand-muted">
                  {title.length} / 200
                </span>
              </div>
              <input
                id="announcement-title"
                className={field}
                required
                maxLength={200}
                placeholder="e.g. Scheduled maintenance"
                value={title}
                onChange={(e) => {
                  resetFeedback();
                  setTitle(e.target.value);
                }}
              />
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="announcement-description"
                  className="text-sm font-medium"
                >
                  Message
                </label>
                <span className="text-xs tabular-nums text-brand-muted">
                  {description.length} / 5,000
                </span>
              </div>
              <textarea
                id="announcement-description"
                className={field + " min-h-32 resize-y leading-6"}
                required
                rows={5}
                maxLength={5000}
                value={description}
                placeholder="What’s changing, when, and who should take action?"
                onChange={(e) => {
                  resetFeedback();
                  setDescription(e.target.value);
                }}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-brand-rust">
                {error}
              </p>
            )}
            {confirm && (
              <p
                role="status"
                className="rounded-xl bg-brand-peach p-3 text-sm text-brand-rust"
              >
                Publish this notice for everyone to see?
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={!ready || busy}
                className={primary}
              >
                <FiSend aria-hidden />
                {busy
                  ? "Publishing..."
                  : confirm
                    ? "Confirm publication"
                    : "Publish announcement"}
              </button>
              {confirm && (
                <button
                  type="button"
                  className="rounded-full border border-brand-line px-4 py-3 text-sm font-medium"
                  onClick={() => setConfirm(false)}
                >
                  Cancel
                </button>
              )}
            </div>
          </fieldset>
        </form>
        <aside className="min-w-0 overflow-hidden rounded-3xl border border-brand-navy/10 bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-3 bg-brand-navy px-5 py-5 text-white">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <FiEye aria-hidden className="text-brand-orange" />
              Live preview
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium">
              <FiGlobe aria-hidden /> Public
            </span>
          </header>
          <div className="p-5 sm:p-6">
            <FiBell
              aria-hidden
              className="mb-4 size-11 rounded-2xl bg-brand-peach p-3 text-brand-rust"
            />
            <p className="text-xs text-brand-muted">
              {date.format(new Date())}
            </p>
            <h3 className="mt-2 text-lg font-bold wrap-anywhere">
              {title.trim() || "Your announcement title"}
            </h3>
            <p className="mt-2 max-h-72 min-h-16 overflow-auto text-sm leading-6 whitespace-pre-wrap text-brand-muted wrap-anywhere">
              {description.trim() ||
                "Your message will appear here as you type."}
            </p>
            <p className="mt-5 border-t border-brand-line pt-4 text-sm leading-6 text-brand-muted">
              Anyone can read published notices. Leave out personal details and
              private lease information.
            </p>
          </div>
        </aside>
      </div>
      <Published
        key={success ? "published" : "draft"}
        revision={revision}
        refresh={() => setRevision((n) => n + 1)}
      />
    </div>
  );
}
