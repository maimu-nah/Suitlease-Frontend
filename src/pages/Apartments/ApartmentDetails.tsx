import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { FiArrowLeft, FiCheck, FiHeart, FiHome, FiLayers, FiShare2 } from "react-icons/fi";
import { isAxiosError } from "axios";
import { publicApi } from "../../api";
import useFavorite from "../../hooks/useFavorite";
import { demoProfile } from "./demoProfile";
import PropertyGuide from "./PropertyGuide";
import Similar from "./Similar";
import Gallery from "./Gallery";
import LeasePanel, { type Listing } from "./LeasePanel";

const tool = "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-line bg-white px-4 text-sm font-medium hover:border-brand-rust hover:text-brand-rust";

function ListingContent({ unit, search }: { unit: Listing; search: string }) {
  const { saved, toggleSaved } = useFavorite(unit._id);
  const [share, setShare] = useState<"idle" | "copied" | "manual">("idle");
  const home = demoProfile(unit);
  const details = home ?? unit;
  const block = unit.block ?? unit.blockName;
  const floor = unit.floor ?? unit.floorNo;
  const facts = [
    ["Bedrooms", details?.bedrooms === 0 ? "Studio" : details?.bedrooms],
    ["Bathrooms", details?.bathrooms],
    ["Floor area", details?.area && `${details.area.toLocaleString("en-US")} sq ft`],
    [home ? "Furnishing" : "Lease term", home?.furnishing ?? unit.lease],
  ].filter(([, value]) => value != null);
  const url = window.location.origin + "/apartment/" + unit._id;

  useEffect(() => {
    if (share !== "copied") return;
    const timer = window.setTimeout(() => setShare("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [share]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setShare("copied");
    } catch {
      setShare("manual");
    }
  }

  return (
    <>
      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="break-words font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            {details?.name || `Apartment ${unit.apartmentNo}`}<span className="text-brand-rust">.</span>
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-brand-muted">
            {home && <span>{home.location}</span>}
            {details?.name && <span>Apartment {unit.apartmentNo}</span>}
            {block && <span className="flex items-center gap-2"><FiHome /> {unit.buildingName || "Block " + block}</span>}
            {floor != null && <span className="flex items-center gap-2"><FiLayers /> Floor {floor}</span>}
          </div>
        </div>
        <div className="flex gap-3">
          <button type="button" aria-pressed={saved} className={tool + " aria-pressed:text-brand-rust"} onClick={toggleSaved}>
            <FiHeart fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save"}
          </button>
          <button type="button" className={tool} onClick={copyLink} aria-live="polite">
            {share === "copied" ? <><FiCheck /> Link copied</> : <><FiShare2 /> Share</>}
          </button>
        </div>
      </div>
      {share === "manual" && (
        <label className="mb-5 block text-sm">Copy this listing link
          <input readOnly value={url} onFocus={event => event.target.select()} className="mt-2 block w-full rounded-xl border border-brand-line bg-white p-3" />
        </label>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,34%)] lg:gap-8">
        <div className="flex min-w-0 flex-col self-stretch">
          <Gallery unit={unit} />
          {facts.length > 0 && (
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:divide-x sm:divide-brand-line sm:gap-0 sm:[&>div:not(:first-child)]:pl-5">
              {facts.map(([label, value]) => (
                <div key={label}><dt className="text-sm text-brand-muted">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>
              ))}
            </dl>
          )}
        </div>
        <div className="lg:sticky lg:top-28">
          <LeasePanel unit={unit} search={search} />
        </div>
      </div>
      <div className={home ? "mt-7 grid gap-x-10 lg:grid-cols-2" : "mt-7 max-w-3xl"}>
        <section className="min-w-0 border-t border-brand-line py-6">
          <h2 className="text-lg font-bold">About this apartment</h2>
          {unit.address && <p className="mt-3 font-medium">{unit.address}</p>}
          {!!unit.amenities?.length && <ul className="mt-4 flex flex-wrap gap-2">{unit.amenities.map((item,i)=><li key={i} className="rounded-full bg-brand-peach px-3 py-1 text-sm">{item}</li>)}</ul>}
          {(home?.intro || unit.description) && <p className="mt-3 break-words leading-7 text-brand-muted">{home?.intro ?? unit.description}</p>}
          {home && <p className="mt-3 leading-7 text-brand-muted">{home.extra}</p>}
          {unit.sampleSet && <p className="mt-4 text-xs text-brand-muted">Demo property · Photos, terms and location are illustrative.</p>}
          {!unit.sampleSet && !unit.description && !facts.length && <p className="mt-3 text-brand-muted">No additional details were provided.</p>}
        </section>
        {home && <PropertyGuide home={home} />}
      </div>
      <Similar unit={unit} />
    </>
  );
}

type Result = { unit: Listing } | { error: "missing" | "offline" };

export default function ApartmentDetails() {
  const { id = "" } = useParams();
  const { state } = useLocation();
  const search = typeof state?.search === "string" ? state.search : "";
  return <DetailPage key={id} id={id} search={search} />;
}

function DetailPage({ id, search }: { id: string; search: string }) {
  const fromSaved = useLocation().state?.fromSaved;
  const [result, setResult] = useState<Result>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const original = document.title;
    document.title = result && "unit" in result ? `Apartment ${result.unit.apartmentNo} | SuiteLease` : "Apartment details | SuiteLease";
    return () => { document.title = original; };
  }, [result]);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    if (!/^[a-f0-9]{24}$/i.test(id)) {
      setResult({ error: "missing" });
      return;
    }
    const controller = new AbortController();
    publicApi.get<Listing>(`/apartments/${id}`, { signal: controller.signal })
      .then(({ data }) => {
        if (data?._id !== id.toLowerCase() || data.apartmentNo == null || typeof data.leased !== "boolean") throw Error();
        if (!controller.signal.aborted) setResult({ unit: data });
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ error: isAxiosError(error) && error.response?.status === 404 ? "missing" : "offline" });
      });
    return () => controller.abort();
  }, [id, retry]);

  return (
    <main className="min-h-[75dvh] bg-brand-ivory text-brand-navy">
      <div className="mx-auto max-w-[1440px] px-[5%] pt-4 pb-10 lg:pt-6">
        <Link to={{ pathname: fromSaved ? "/saved-apartments" : "/apartments", search }} className="inline-flex items-center gap-2 text-sm font-medium text-brand-muted hover:text-brand-rust">
          <FiArrowLeft /> {fromSaved ? "Back to saved apartments" : "Back to apartments"}
        </Link>
        {!result ? (
          <div role="status" className="mt-8">
            <span className="sr-only">Loading apartment…</span>
            <div className="h-12 w-2/3 rounded-xl bg-brand-line/50 motion-safe:animate-pulse" />
            <div className="mt-8 h-[45dvh] rounded-3xl bg-brand-line/50 motion-safe:animate-pulse" />
          </div>
        ) : "unit" in result ? <ListingContent unit={result.unit} search={search} /> : (
          <div role="alert" className="mx-auto my-20 max-w-lg text-center">
            <h1 className="text-2xl font-bold">{result.error === "missing" ? "Apartment not found" : "Could not load this apartment"}</h1>
            {result.error === "missing" ? (
              <p className="mt-4 text-brand-muted">This listing may have been removed. Check the link or browse other apartments.</p>
            ) : <button className={tool + " mt-5"} onClick={() => { setResult(undefined); setRetry(n => n + 1); }}>Retry</button>}
          </div>
        )}
      </div>
    </main>
  );
}
