import { useEffect, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { FiArrowLeft, FiArrowRight, FiDollarSign, FiGrid, FiLayers, FiRefreshCw, FiSearch, FiSliders } from "react-icons/fi";
import { publicApi } from "../../api";
import type { ApartmentResponse } from "../../types";
import { ApartmentCard } from "./ApartmentCard";
import { useApartmentOptions } from "./options";
import { prefersReducedMotion, instantScrollTo } from "../../utils/scroll";

const limit = 6;
const control = "mt-2 block h-11 w-full min-w-0 rounded-lg border border-brand-line bg-white px-3 text-base font-normal text-brand-navy outline-none focus:border-brand-rust focus:ring-2 focus:ring-brand-peach";
const pageButton = "grid size-11 cursor-pointer place-items-center rounded-full border border-brand-line bg-white text-sm enabled:hover:border-brand-rust disabled:cursor-default disabled:opacity-40 aria-current:bg-brand-navy aria-current:text-white";

function Filters({ params, change }: { params: URLSearchParams; change: (params: URLSearchParams) => void }) {
  const {blocks,floors} = useApartmentOptions();
  const selectedBlock = params.get("block") || "";
  const selectedFloor = params.get("floor") || "";
  const [invalid, setInvalid] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const count = ["block", "floor", "minRent", "maxRent", "q"].filter(key => params.has(key)).length;
  return (
    <aside aria-label="Apartment filters"
      className="min-w-0 rounded-2xl border border-brand-line bg-white px-5 shadow-sm lg:sticky lg:top-28 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto lg:[scrollbar-width:thin] xl:px-6">
      <div className="flex items-center justify-between gap-2 py-4 lg:py-6">
        <div className="hidden lg:block">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-rust">Your search</p>
          <h2 className="mt-1 text-xl font-bold">Apartment filters</h2>
        </div>
        <button type="button" aria-label="Filters" aria-expanded={expanded} aria-controls="catalog-filters"
          onClick={() => setExpanded(!expanded)} className="flex flex-1 cursor-pointer items-center gap-2 font-semibold lg:hidden">
          <FiSliders className="text-brand-rust" /> Filters {count > 0 && `(${count})`}
          <span aria-hidden="true" className="ml-1 text-lg">{expanded ? "−" : "+"}</span>
        </button>
        <button type="reset" form="catalog-filters" className="cursor-pointer py-1 shrink-0 text-xs font-medium text-brand-muted hover:text-brand-rust hover:underline">
          Reset all
        </button>
      </div>
      <form role="search" id="catalog-filters" aria-label="Search apartments"
        className={`space-y-5 border-t border-brand-line py-5 lg:py-6 text-sm font-medium lg:block ${expanded ? "block" : "hidden"}`}
        onChange={() => setInvalid(false)}
        onReset={() => { setInvalid(false); change(new URLSearchParams()); }}
        onSubmit={event => {
          event.preventDefault();
          const next = new URLSearchParams();
          new FormData(event.currentTarget).forEach((raw, key) => {
            const value = String(raw).trim();
            if (value) next.set(key, key.endsWith("Rent") ? String(Number(value)) : value);
          });
          if (next.has("maxRent") && Number(next.get("minRent")) > Number(next.get("maxRent"))) {
            setInvalid(true);
            return;
          }
          if (params.has("sort")) next.set("sort", params.get("sort")!);
          setExpanded(false);
          change(next);
        }}>
        <label className="block">
          <span className="flex items-center gap-2"><FiSearch className="text-brand-rust" /> Apartment or feature</span>
          <input type="search" name="q" maxLength={60} defaultValue={params.get("q") ?? ""}
            placeholder="A-101, balcony, studio…" className={control} />
        </label>
        <label className="block">
          <span className="flex items-center gap-2"><FiGrid className="text-brand-rust" /> Building or block</span>
          <select name="block" defaultValue={selectedBlock} className={control}>
            <option value="">All buildings</option>
            {[...new Set([...blocks,selectedBlock])].filter(Boolean).map(value=><option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="flex items-center gap-2"><FiLayers className="text-brand-rust" /> Floor</span>
          <select name="floor" defaultValue={params.get("floor") ?? ""} className={control}>
            <option value="">All floors</option>
            {[...new Set([...floors.map(String),selectedFloor])].filter(Boolean).map(value => <option key={value} value={value}>Floor {value}</option>)}
          </select>
        </label>
        <fieldset>
          <legend><span className="flex items-center gap-2"><FiDollarSign className="text-brand-rust" /> Monthly rent (USD)</span></legend>
          <div className="grid grid-cols-2 gap-3">
            {(["minRent", "maxRent"] as const).map(key => (
              <input key={key} name={key} type="number" min="0" step="0.01" inputMode="decimal" defaultValue={params.get(key) ?? ""}
                aria-label={key === "minRent" ? "Minimum rent" : "Maximum rent"}
                placeholder={key === "minRent" ? "Min" : "Max"} aria-invalid={invalid} className={control} />
            ))}
          </div>
          {invalid && <p role="alert" className="mt-2 text-brand-rust">Maximum rent must be at least the minimum rent.</p>}
        </fieldset>
        <button type="submit" className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-navy text-white hover:bg-brand-ink">
          <FiSearch /> Search
        </button>
      </form>
    </aside>
  );
}

export default function Apartments() {
  const [params] = useSearchParams();
  const legacyId = params.get("unit");
  if (legacyId) {
    const filters = new URLSearchParams(params);
    filters.delete("unit");
    return <Navigate replace to={`/apartment/${encodeURIComponent(legacyId)}`} state={{ search: filters.toString() }} />;
  }
  return <Catalog />;
}

function Catalog() {
  const [params, setParams] = useSearchParams();
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: ApartmentResponse }>();
  const results = useRef<HTMLDivElement>(null);
  const query = new URLSearchParams();
  for (const key of ["q", "block", "floor", "minRent", "maxRent", "sort"]) {
    const value = params.get(key)?.trim();
    if (value) query.set(key, value);
  }
  const filters = query.toString();
  const page = Number(params.get("page")) || 1;
  const current = Number.isInteger(page) && page > 0 && page <= 100000 ? page : 1;
  query.set("page", String(current));
  query.set("limit", String(limit));
  const request = query.toString();
  const key = request + ":" + retry;
  const ready = result?.key === key;
  const data = ready ? result.data : undefined;
  const pages = Math.ceil((data?.total ?? 0) / limit);
  const start = Math.max(1, Math.min(current - 2, pages - 4));

  useEffect(() => {
    const controller = new AbortController();
    publicApi.get<ApartmentResponse>("/apartments", {
      params: new URLSearchParams(request), signal: controller.signal,
    }).then(({ data }) => {
      if (!Array.isArray(data.apartments) || !Number.isSafeInteger(data.total)) throw Error("Invalid catalog");
      if (!controller.signal.aborted) setResult({ key, data });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key });
    });
    return () => controller.abort();
  }, [key, request]);

  function update(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name === "sort") next.delete("page");
    setParams(next);
  }

  function go(page: number) {
    update("page", page === 1 ? "" : String(page));
    if (prefersReducedMotion()) {
      instantScrollTo(0); // simplified: scroll container top; actual scroll-mt is internal
    } else {
      results.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <main className="min-h-[75dvh] bg-brand-ivory text-brand-navy">
      <div className="mx-auto max-w-[1580px] px-[3%] pt-6 pb-16 lg:pt-8">
        <div className="grid items-start gap-y-5 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-x-8 xl:grid-cols-[19rem_minmax(0,1fr)] xl:gap-x-10">
          <header className="py-2 text-center lg:col-start-2 lg:pt-6">
            <h1 className="inline-block rounded-full bg-brand-peach px-6 py-1.5 text-sm font-medium tracking-[0.14em] text-brand-navy sm:text-base">
              Explore apartments
            </h1>
            <p className="mt-3 text-lg font-normal text-brand-muted sm:text-2xl">
              Find a home that fits your budget and lifestyle
            </p>
          </header>
          <Filters key={filters + retry} params={params} change={next => {
            if (next.toString() === params.toString()) setRetry(n => n + 1);
            else setParams(next);
          }} />
          <section aria-label="Apartment results" className="min-w-0 lg:col-start-2">
            <div ref={results} className="mb-4 flex scroll-mt-28 flex-wrap items-center justify-between gap-2 text-sm">
              <p className="font-medium">
                <span role="status">{!ready ? "Finding apartments…" : data ? `${data.total} apartment${data.total === 1 ? "" : "s"}` : "Search unavailable"}</span>
                <span className="ml-3 hidden border-l border-brand-line pl-3 font-normal text-brand-muted sm:inline">Monthly rent in USD</span>
              </p>
              <label className="flex items-center gap-2 text-brand-muted">Sort by
                <select className="cursor-pointer rounded-lg bg-transparent py-2 font-semibold text-brand-navy" value={params.get("sort") ?? ""}
                  onChange={event => update("sort", event.target.value)}>
                  <option value="">Default order</option>
                  <option value="rent-asc">Rent, low to high</option>
                  <option value="rent-desc">Rent, high to low</option>
                </select>
              </label>
            </div>
            {!ready ? (
              <div aria-hidden="true" className="grid gap-6 sm:grid-cols-2 min-[86rem]:grid-cols-3">
                {Array.from({ length: limit }, (_, i) => <div key={i} className="h-96 rounded-2xl bg-brand-line/40 motion-safe:animate-pulse" />)}
              </div>
            ) : !data ? (
              <div role="alert" className="rounded-2xl border border-brand-line bg-white p-10 text-center">
                Could not load apartments. Check your filters or try again.
                <button onClick={() => setRetry(n => n + 1)} className="mx-auto mt-4 flex cursor-pointer items-center gap-2 font-bold"><FiRefreshCw /> Retry</button>
              </div>
            ) : !data.apartments.length ? (
              <div className="rounded-2xl border border-brand-line bg-white p-10 text-center">
                <h2 className="text-xl font-bold">{pages ? "This page is empty" : filters ? "No apartments match your search" : "No apartments listed yet"}</h2>
                <button className="mt-4 cursor-pointer font-semibold text-brand-rust" onClick={() => pages ? go(1) : filters ? setParams({}) : setRetry(n => n + 1)}>
                  {pages ? "Go to first page" : filters ? "Clear filters" : "Refresh listings"}
                </button>
              </div>
            ) : (
              <>
                <div className="grid gap-6 sm:grid-cols-2 min-[86rem]:grid-cols-3">
                  {data.apartments.map(unit => <ApartmentCard key={unit._id} unit={unit} />)}
                </div>
                {pages > 1 && (
                  <nav aria-label="Apartment pages" className="mt-10 flex justify-center gap-1 sm:gap-2 max-[375px]:[&>button]:size-9">
                    <button aria-label="Previous page" className={pageButton} disabled={current <= 1} onClick={() => go(current - 1)}><FiArrowLeft /></button>
                    {Array.from({ length: Math.min(5, pages) }, (_, i) => start + i).map(n => (
                      <button key={n} className={pageButton} aria-current={current === n ? "page" : undefined} onClick={() => go(n)}>{n}</button>
                    ))}
                    <button aria-label="Next page" className={pageButton} disabled={current >= pages} onClick={() => go(current + 1)}><FiArrowRight /></button>
                  </nav>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
