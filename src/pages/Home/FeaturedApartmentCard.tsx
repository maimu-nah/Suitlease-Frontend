import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiArrowRight, FiHeart, FiHome, FiX } from "react-icons/fi";
import { motion } from "framer-motion";
import useAgreementApplication from "../../hooks/useAgreementApplication";
import { FeaturedApartment } from "./featuredApartments";

const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2, minimumFractionDigits: 0 });
const arrowLink = "inline-flex items-center gap-1.5 font-semibold text-brand-navy hover:text-brand-rust";

interface Props {
  unit: FeaturedApartment;
  /** Signed shortest distance from the active slide, wrapping around the loop. */
  distance: number;
  index: number;
  total: number;
  reducedMotion: boolean;
  onFocusSlide: (index: number, event: React.MouseEvent) => void;
}

export default function FeaturedApartmentCard({ unit, distance, index, total, reducedMotion, onFocusSlide }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const apply = useAgreementApplication();
  const [detailsOpen, setDetailsOpen] = useState(false);
  useEffect(() => { if (detailsOpen) dialog.current?.showModal(); }, [detailsOpen]);
  const key = "suitlease:favorite:" + unit._id;
  const [saved, setSaved] = useState(() => {
    try { return localStorage.getItem(key) === "1"; } catch { return false; }
  });
  function toggleSaved() {
    try {
      if (saved) localStorage.removeItem(key);
      else localStorage.setItem(key, "1");
    } catch {
      // Keep favorites usable for this view if browser storage is disabled.
    }
    setSaved(!saved);
  }

  const title = unit.name ? unit.name + " — Apt " + unit.apartmentNo : "Apartment " + unit.apartmentNo;
  const facts = [
    unit.bedrooms != null && (unit.bedrooms === 0 ? "Studio" : unit.bedrooms + " Bed"),
    unit.bathrooms && unit.bathrooms + " Bath",
    unit.area && unit.area.toLocaleString("en-US") + " sq ft",
  ].filter(Boolean).join(" · ");
  const block = unit.block ?? unit.blockName;
  const floor = unit.floor ?? unit.floorNo;
  const location = [
    block != null && `Block ${block}`,
    floor != null && `Floor ${floor}`,
  ].filter(Boolean).join(" · ");

  const depth = Math.min(Math.abs(distance), 2);
  const direction = Math.sign(distance);
  const isActive = depth === 0;

  const depthAnimate = reducedMotion
    ? { opacity: 1, scale: 1, y: 0, rotateY: 0 }
    : {
        scale: depth === 0 ? 1 : depth === 1 ? 0.88 : 0.78,
        opacity: depth === 0 ? 1 : depth === 1 ? 0.68 : 0.38,
        y: depth === 0 ? 0 : depth === 1 ? 14 : 20,
        rotateY: -direction * (depth === 1 ? 9 : 15),
      };

  const overview = (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-1 text-sm text-brand-muted">
        <p><strong className="font-heading text-2xl tracking-tight text-brand-navy">{price.format(unit.rent)}</strong> /mo</p>
        {location && <span>{location}</span>}
      </div>
      <h3 className="mt-2 font-heading text-lg leading-tight font-bold tracking-tight">{title}</h3>
      {facts && <p className="mt-1.5 text-sm text-brand-muted">{facts}</p>}
    </>
  );

  return (
    <motion.article
      animate={depthAnimate}
      whileHover={isActive && !reducedMotion ? { y: -8, scale: 1.02, transition: { duration: 0.28 } } : undefined}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      style={{ zIndex: 10 - depth }}
      onClick={event => {
        if (!isActive && !(event.target as HTMLElement).closest("button, a, dialog")) {
          onFocusSlide(index, event);
        }
      }}
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-white shadow-[0_18px_45px_-24px_rgba(15,36,72,0.38)] transition-shadow duration-500 motion-safe:hover:shadow-[0_32px_70px_-28px_rgba(15,36,72,0.48)] ${
        isActive ? "border-brand-line ring-1 ring-[#c99a5b]/35" : "border-brand-line/80"
      } ${!isActive ? "cursor-pointer" : ""}`}
    >
      <span aria-hidden="true"
        className={`pointer-events-none absolute inset-x-10 top-0 z-20 h-px bg-gradient-to-r from-transparent via-[#c99a5b] to-transparent transition-opacity duration-500 ${isActive ? "opacity-90" : "opacity-0"}`} />
      {!reducedMotion && (
        <span aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 -translate-x-full bg-[linear-gradient(110deg,transparent_35%,#ffffff66_50%,transparent_65%)] motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:translate-x-full" />
      )}

      <div className="relative aspect-[3/2] overflow-hidden bg-brand-peach">
        <img src={unit.apartmentImage} loading={index < 2 ? "eager" : "lazy"} alt={title}
          className="size-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-brand-navy/30 to-transparent" />
        <span className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/50 bg-brand-navy/75 px-3 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-white uppercase backdrop-blur-md">
          {String(index + 1).padStart(2, "0")} <span className="opacity-50">/</span> {String(total).padStart(2, "0")}
        </span>
        <button type="button" aria-label={"Save apartment " + unit.apartmentNo} aria-pressed={saved}
          onClick={toggleSaved}
          className="absolute top-3.5 right-3.5 grid size-10 cursor-pointer place-items-center rounded-full bg-white/90 text-lg shadow-sm backdrop-blur-sm hover:bg-white aria-pressed:text-brand-rust motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:scale-110">
          <FiHeart fill={saved ? "currentColor" : "none"} />
        </button>
        {unit.sampleSet && (
          <span className="absolute bottom-3.5 left-4 inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1.5 text-xs font-medium text-brand-navy backdrop-blur-sm">
            <FiHome className="text-brand-rust" /> Sample listing
          </span>
        )}
      </div>

      <div className="flex-1 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-heading text-[1.75rem] leading-none font-bold tracking-tight text-brand-navy">
            {price.format(unit.rent)}<span className="ml-1 font-sans text-sm font-normal text-brand-muted">/mo</span>
          </p>
          {block != null && (
            <span className="text-[11px] font-semibold tracking-[0.14em] text-brand-muted uppercase">Block {block}</span>
          )}
        </div>
        <h3 className="mt-3 font-heading text-xl leading-snug font-bold tracking-tight text-brand-navy">{title}</h3>
        {facts && <p className="mt-1.5 text-sm text-brand-muted">{facts}</p>}
      </div>

      <div className="mx-6 flex flex-wrap items-center justify-between gap-2 border-t border-brand-line py-4 text-sm">
        <span className="text-brand-muted">{unit.lease || "Flexible lease"}</span>
        <button type="button" className={arrowLink + " cursor-pointer group/link"} onClick={() => setDetailsOpen(true)}>
          View details <FiArrowRight className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/link:translate-x-1" />
        </button>
      </div>

      {detailsOpen && createPortal(
        <dialog ref={dialog} aria-label={title} onClose={() => setDetailsOpen(false)}
          className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,32rem)] overflow-auto rounded-3xl bg-white text-brand-navy shadow-2xl backdrop:bg-brand-ink/60">
          <button type="button" aria-label="Close details" onClick={() => dialog.current?.close()}
            className="absolute top-3 right-3 grid size-10 cursor-pointer place-items-center rounded-full bg-white text-xl shadow-sm"><FiX /></button>
          <img src={unit.apartmentImage} loading="lazy" alt="" className="max-h-[32dvh] w-full object-cover" />
          <div className="p-6">
            {overview}
            <p className="mt-4">{unit.description}</p>
            <p className="mt-2 text-sm text-brand-muted">{unit.lease}{unit.sampleSet && " · Sample listing"}</p>
            <button type="button" className="mt-6 w-full cursor-pointer rounded-xl bg-brand-navy px-4 py-3 font-medium text-white hover:bg-brand-ink"
              onClick={() => { dialog.current?.close(); void apply(unit); }}>
              Apply for Agreement
            </button>
          </div>
        </dialog>,
        document.body
      )}
    </motion.article>
  );
}
