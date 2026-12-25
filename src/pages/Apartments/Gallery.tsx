import { useRef, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiImage, FiMaximize2, FiX } from "react-icons/fi";
import type { Apartment } from "../../types";
import { demoProfile } from "./demoProfile";
import { listingPhoto, photoUrl } from "./listing";

const round = "grid size-11 cursor-pointer place-items-center rounded-full bg-white text-brand-navy shadow hover:bg-brand-peach";

export default function Gallery({ unit }: { unit: Apartment }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const demo = demoProfile(unit);
  const rooms = [
    { label: "Bedroom", position: "top-0 left-0" },
    { label: "Kitchen", position: "top-0 right-0" },
    { label: "Bathroom", position: "bottom-0 left-0" },
    { label: "Balcony", position: "bottom-0 right-0" },
  ];
  const photos = [...new Set([listingPhoto(unit), ...(unit.photos ?? []).map(photoUrl), unit.apartmentImage && photoUrl(unit.apartmentImage)])]
    .filter((src): src is string => !!src && !failed.includes(src));
  const slides = photos.map((src, i) => ({ src, position: "", label: demo ? (src === unit.apartmentImage ? "Exterior" : "Living room") : "Photo " + (i + 1) }));
  const sheet = "/interiors/room-gallery.png";
  if (demo && !failed.includes(sheet)) {
    slides.splice(1, 0, ...rooms.filter(room => (demo.balcony || room.label !== "Balcony") &&
      (demo.bedrooms > 0 || room.label !== "Bedroom")).map(room => ({ ...room, src: sheet })));
  }
  const index = Math.min(current, slides.length - 1);
  const slide = slides[index];

  if (!slide) return (
    <div className="grid aspect-[16/10] grow place-content-center justify-items-center gap-3 rounded-3xl bg-brand-peach text-brand-muted">
      <FiImage size={32} /> Photo unavailable
    </div>
  );

  const controls = slides.length > 1 && (
    <div className="absolute bottom-3 right-3 flex items-center gap-2 rounded-full bg-brand-ink/75 p-1 text-sm font-medium text-white">
      <button type="button" className={round} aria-label="Previous photo" onClick={() => setCurrent((index + slides.length - 1) % slides.length)}><FiArrowLeft /></button>
      <span className="px-1 tabular-nums">{slide.label} · {index + 1} / {slides.length}</span>
      <button type="button" className={round} aria-label="Next photo" onClick={() => setCurrent((index + 1) % slides.length)}><FiArrowRight /></button>
    </div>
  );
  const photo = (
    <img src={slide.src} alt={slide.label + " · Apartment " + unit.apartmentNo}
      fetchPriority="high" onError={() => setFailed(items => [...items, slide.src])}
      className={slide.position ? "absolute size-[201%] max-w-none object-cover " + slide.position : "size-full object-cover"} />
  );
  return (
    <div className="relative aspect-[3/2] w-full grow overflow-hidden rounded-2xl bg-brand-peach sm:rounded-3xl">
      <button type="button" aria-label="Enlarge photo" className="absolute inset-0 block size-full cursor-zoom-in overflow-hidden" onClick={() => dialog.current?.showModal()}>
        {photo}
        <span className={round + " absolute top-4 right-4"}><FiMaximize2 /></span>
      </button>
      {unit.sampleSet && <span className="pointer-events-none absolute top-4 left-4 rounded-full bg-white/95 px-3 py-2 text-xs font-medium">Sample listing</span>}
      {controls}
      <dialog ref={dialog} aria-label="Apartment photos"
        className="fixed inset-0 m-auto w-fit max-w-[95vw] overflow-hidden rounded-2xl bg-brand-ink backdrop:bg-brand-ink/85"
        onKeyDown={event => {
          if (event.key === "ArrowLeft") setCurrent((index + slides.length - 1) % slides.length);
          if (event.key === "ArrowRight") setCurrent((index + 1) % slides.length);
        }}>
        <div className="relative aspect-[3/2] w-[min(94vw,126dvh)] overflow-hidden">{photo}</div>
        <button type="button" className={round + " absolute top-4 right-4"} aria-label="Close photos" onClick={() => dialog.current?.close()}><FiX /></button>
        {controls}
      </dialog>
    </div>
  );
}
