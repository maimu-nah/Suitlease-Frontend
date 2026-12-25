import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { FiArrowRight, FiHeart, FiRefreshCw } from "react-icons/fi";
import { isAxiosError } from "axios";
import LoadingPage from "../../Components/LoadingPage";
import { publicApi } from "../../api";
import { useFavorites } from "../../hooks/useFavorite";
import { ApartmentCard } from "./ApartmentCard";
import type { Listing } from "./LeasePanel";

type Item = Listing | "missing" | "error";
const browse =
  "inline-flex min-h-11 items-center justify-center gap-3 rounded-full bg-brand-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-ink";

function EmptyList({ embedded }: { embedded: boolean }) {
  if (embedded)
    return (
      <section className="flex flex-wrap items-center gap-5 rounded-3xl border border-brand-line bg-white p-6 shadow-sm @2xl:p-8">
        <span
          aria-hidden="true"
          className="grid size-14 place-items-center rounded-2xl bg-brand-peach text-brand-rust"
        >
          <FiHeart size={25} />
        </span>
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="font-heading text-xl font-bold tracking-tight">
            No saved apartments yet
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
            Select the heart on a listing to save it here.
          </p>
        </div>
        <Link to="/apartments" className={browse}>
          Browse apartments <FiArrowRight aria-hidden />
        </Link>
      </section>
    );
  return (
    <section className="mx-auto flex max-w-md flex-col items-center px-4 py-10 text-center sm:py-14">
      <div aria-hidden="true" className="relative mb-8 h-28 w-48">
        <img
          src="/interiors/suite-3.jpg"
          alt=""
          className="absolute left-2 top-2 h-24 w-32 -rotate-12 rounded-xl border-4 border-white object-cover shadow-md"
        />
        <img
          src="/interiors/suite-1.jpg"
          alt=""
          className="absolute right-2 top-1 h-24 w-32 rotate-6 rounded-xl border-4 border-white object-cover shadow-md"
        />
        <span className="absolute bottom-0 left-1/2 grid size-11 -translate-x-1/2 translate-y-1/3 place-items-center rounded-full bg-brand-peach text-brand-rust shadow-sm">
          <FiHeart size={20} />
        </span>
      </div>
      <h2 className="font-heading text-xl font-bold tracking-tight">
        No saved apartments yet
      </h2>
      <p className="mt-2 mb-6 max-w-xs text-sm leading-relaxed text-brand-muted">
        Tap the heart on an apartment to keep it here and compare it with other
        homes.
      </p>
      <Link to="/apartments" className={browse}>
        Browse apartments <FiArrowRight />
      </Link>
    </section>
  );
}

export default function SavedApartments({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const { uid, loading, error, retry } = useFavorites();
  if (loading) return <LoadingPage embedded label="Loading saved apartments" />;
  if (error)
    return (
      <p role="alert">
        Could not load saved apartments.{" "}
        <button className="underline" onClick={retry}>
          Retry
        </button>
      </p>
    );
  return <SavedList key={uid ? "user:" + uid : "guest"} embedded={embedded} />;
}

function SavedList({ embedded }: { embedded: boolean }) {
  const { ids, uid, setFavorite } = useFavorites();
  const [params, setParams] = useSearchParams();
  const sort = params.get("sort") === "high" ? "high" : "low";
  const loaded = useRef(new Set<string>());
  const [items, setItems] = useState<Record<string, Item>>({});
  const [removed, setRemoved] = useState<{ id: string; label: string }>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    const oldTitle = document.title;
    document.title = "Saved apartments | SuiteLease";
    return () => {
      document.title = oldTitle;
    };
  }, []);

  useEffect(() => {
    if (!removed) return;
    const timer = window.setTimeout(() => setRemoved(undefined), 8000);
    return () => window.clearTimeout(timer);
  }, [removed]);

  useEffect(() => {
    const controller = new AbortController();
    const queue = ids.filter((id) => !loaded.current.has(id));
    async function load() {
      while (!controller.signal.aborted && queue.length) {
        const id = queue.shift()!;
        let item: Item;
        try {
          const { data } = await publicApi.get<Listing>("/apartments/" + id, {
            signal: controller.signal,
          });
          item = data?._id === id && data.apartmentNo != null ? data : "error";
        } catch (error) {
          item =
            isAxiosError(error) && error.response?.status === 404
              ? "missing"
              : "error";
        }
        if (!controller.signal.aborted) {
          if (item !== "error") loaded.current.add(id);
          setItems((previous) => ({ ...previous, [id]: item }));
        }
      }
    }
    for (let i = 0; i < 4; i++) void load();
    return () => controller.abort();
  }, [ids, retry]);

  async function remove(id: string, label: string) {
    if (await setFavorite(id, false)) setRemoved({ id, label });
  }

  const homes = ids
    .map((id) => items[id])
    .filter((item): item is Listing => typeof item === "object")
    .sort(
      (a, b) =>
        (sort === "low" ? a.rent - b.rent : b.rent - a.rent) ||
        a._id.localeCompare(b._id),
    );
  const pending = ids.filter((id) => !items[id]).length;
  const failed = ids.filter((id) => items[id] === "error");
  const missing = ids.filter((id) => items[id] === "missing");

  const Container = embedded ? "section" : "main";
  return (
    <Container
      className={
        embedded
          ? "@container min-w-0 text-brand-navy"
          : "@container min-h-[72dvh] bg-brand-ivory text-brand-navy"
      }
    >
      <div
        className={
          embedded ? "" : "mx-auto max-w-[1480px] px-[5%] pt-9 pb-14 sm:pt-12"
        }
      >
        {!embedded && (
          <header className="mb-8">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-brand-rust uppercase">
              <FiHeart fill="currentColor" aria-hidden="true" />
              My shortlist
            </p>
            <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              Saved apartments<span className="text-brand-rust">.</span>
            </h1>
            {!uid && (
              <p className="mt-1.5 text-sm text-brand-muted">
                Guest saves last until you reload or sign in.
              </p>
            )}
          </header>
        )}
        {removed && !ids.includes(removed.id) && (
          <div
            role="status"
            className="fixed bottom-6 left-1/2 z-50 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-5 rounded-2xl bg-brand-navy px-5 py-3 text-sm text-white shadow-lg"
          >
            {removed.label} removed
            <button
              className="cursor-pointer font-semibold text-brand-peach underline"
              onClick={async () => {
                if (await setFavorite(removed.id, true)) setRemoved(undefined);
              }}
            >
              Undo
            </button>
          </div>
        )}
        {!ids.length ? (
          <EmptyList embedded={embedded} />
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-brand-line/80 pb-3 text-sm">
              <p className="font-semibold" role="status">
                {ids.length} saved{" "}
                {ids.length === 1 ? "apartment" : "apartments"}
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <label className="text-brand-muted">
                  Sort by
                  <select
                    className="ml-2 cursor-pointer bg-transparent py-1 font-semibold text-brand-navy"
                    value={sort}
                    onChange={(e) =>
                      setParams(
                        e.target.value === "high" ? { sort: "high" } : {},
                        { replace: true },
                      )
                    }
                  >
                    <option value="low">Rent, low to high</option>
                    <option value="high">Rent, high to low</option>
                  </select>
                </label>
                <Link
                  to="/apartments"
                  className="flex items-center gap-2 font-semibold text-brand-rust hover:underline"
                >
                  Browse more <FiArrowRight />
                </Link>
              </div>
            </div>
            {!!failed.length && (
              <p role="alert" className="mb-5 flex flex-wrap gap-3 text-sm">
                Some listings could not load.
                <button
                  className="flex cursor-pointer items-center gap-2 font-bold"
                  onClick={() => setRetry((n) => n + 1)}
                >
                  <FiRefreshCw /> Retry
                </button>
              </p>
            )}
            {missing.map((id) => (
              <p key={id} className="mb-5 flex flex-wrap gap-3 text-sm">
                A saved listing is no longer published.
                <button
                  className="cursor-pointer underline"
                  onClick={() => remove(id, "Listing")}
                >
                  Remove from saved
                </button>
              </p>
            ))}
            <div
              className="grid gap-6 @2xl:grid-cols-2 @5xl:grid-cols-3"
              aria-busy={pending > 0}
            >
              {homes.map((unit) => (
                <ApartmentCard
                  key={unit._id}
                  unit={unit}
                  onRemove={() =>
                    remove(unit._id, "Apartment " + unit.apartmentNo)
                  }
                />
              ))}
              {Array.from({ length: Math.min(pending, 6) }, (_, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="h-96 rounded-2xl bg-brand-line/40 motion-safe:animate-pulse"
                />
              ))}
            </div>
          </>
        )}
      </div>
    </Container>
  );
}
