import { useState } from "react";
import { Link, useLocation } from "react-router";
import { FiArrowUpRight, FiHeart, FiHome, FiLayers } from "react-icons/fi";
import useFavorite from "../../hooks/useFavorite";
import type { Apartment } from "../../types";
import { listingPhoto, price } from "./listing";
import { demoProfile } from "./demoProfile";

function Photo({ unit }: { unit: Apartment }) {
  const [failed, setFailed] = useState(false);
  const src = listingPhoto(unit);
  return (
    <div className="relative aspect-[16/10] overflow-hidden bg-brand-peach">
      {src && !failed ? (
        <img src={src} alt={unit.sampleSet ? "Illustrative apartment interior" : `Apartment ${unit.apartmentNo}`}
          loading="lazy" onError={() => setFailed(true)}
          className="size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105" />
      ) : (
        <div className="grid h-full place-content-center justify-items-center gap-2 text-sm text-brand-muted">
          <FiHome size={26} /> Photo unavailable
        </div>
      )}
      {unit.sampleSet && !("leased" in unit && unit.leased) && <span className="absolute left-4 top-4 rounded-full bg-brand-ivory/95 px-3 py-1.5 text-xs font-medium">Sample listing</span>}
    </div>
  );
}

function Summary({ unit }: { unit: Apartment }) {
  const floor = unit.floor ?? unit.floorNo;
  const block = unit.block ?? unit.blockName;
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight">{unit.name || "Apartment " + unit.apartmentNo}</h2>
        <p className="font-heading text-lg font-bold">{price.format(unit.rent)}<span className="font-sans text-sm font-normal text-brand-muted"> /mo</span></p>
      </div>
      <div className="mt-3 flex gap-5 text-sm text-brand-muted">
        {block && <span className="flex items-center gap-2"><FiHome /> {unit.buildingName || "Block " + block}</span>}
        {floor != null && <span className="flex items-center gap-2"><FiLayers /> Floor {floor}</span>}
      </div>
    </>
  );
}

export function ApartmentCard({ unit, onRemove }: { unit: Apartment; onRemove?: () => void }) {
  const location = useLocation();
  const search = location.state?.search ?? location.search;
  const home = demoProfile(unit);
  const { saved, toggleSaved } = useFavorite(unit._id);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm transition-shadow hover:shadow-lg">
      <Photo unit={unit} />
      {"leased" in unit && unit.leased === true && <p className="absolute bottom-auto left-4 top-4 rounded-full bg-brand-navy px-3 py-1.5 text-xs font-semibold text-white">Rented</p>}
      <button type="button" aria-label={onRemove ? `Remove apartment ${unit.apartmentNo}` : `Save apartment ${unit.apartmentNo}`} aria-pressed={saved} onClick={onRemove ?? toggleSaved}
        className="absolute right-4 top-4 grid size-11 cursor-pointer place-items-center rounded-full bg-white shadow-sm hover:text-brand-rust aria-pressed:text-brand-rust">
        <FiHeart size={19} fill={saved ? "currentColor" : "none"} />
      </button>
      <div className="flex flex-1 flex-col p-5">
        <Summary unit={unit} />
        {home ? (
          <div className="mt-4 mb-5 text-sm leading-6 text-brand-muted">
            <p className="font-medium text-brand-navy">{home.bedrooms ? home.bedrooms + " bed" : "Studio"} · {home.bathrooms} bath · {home.area.toLocaleString("en-US")} sq ft</p>
            <p>{home.furnishing} · {home.feature}</p>
          </div>
        ) : <p className="mt-4 mb-5 line-clamp-2 text-sm leading-6 text-brand-muted">{unit.description}</p>}
        <Link to={`/apartment/${unit._id}`} state={{ search, fromSaved: !!onRemove }} aria-label={`View details for ${unit.apartmentNo}`}
          className="mt-auto flex cursor-pointer items-center justify-between border-t border-brand-line pt-4 text-sm font-semibold hover:text-brand-rust">
          View details <FiArrowUpRight size={20} className="text-brand-rust" />
        </Link>
      </div>
    </article>
  );
}
