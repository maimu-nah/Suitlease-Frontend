import { useEffect, useRef, useState } from "react";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import { motion, useReducedMotion } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import { publicApi } from "../../api";
import { ApartmentResponse } from "../../types";
import { featuredApartments, FeaturedApartment } from "./featuredApartments";
import FeaturedApartmentCard from "./FeaturedApartmentCard";

const arrowButton = "pointer-events-auto grid size-11 cursor-pointer place-items-center rounded-full border border-brand-line bg-white text-brand-navy shadow-md transition-colors hover:border-brand-navy hover:bg-brand-navy hover:text-white focus-visible:outline-brand-rust";

/** Shortest signed slide distance on a looping carousel. */
function cyclicDistance(index: number, active: number, total: number) {
  if (total < 3) return index - active;
  let distance = (index - active) % total;
  if (distance > total / 2) distance -= total;
  if (distance < -total / 2) distance += total;
  return distance;
}

export default function ApartmentSection() {
  const [units, setUnits] = useState<FeaturedApartment[]>();
  const [failed, setFailed] = useState(false);
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: "center",
    slidesToScroll: 1,
    containScroll: false,
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const reducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    const controller = new AbortController();
    publicApi.get<ApartmentResponse>("/apartments", { params: { limit: 100 }, signal: controller.signal })
      .then(({ data }) => setUnits(featuredApartments(data.apartments)))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    onSelect();
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    return () => { emblaApi.off("select", onSelect).off("reInit", onSelect); };
  }, [emblaApi]);

  const total = units?.length ?? 0;
  const activeIndex = total ? Math.min(selectedIndex, total - 1) : 0;

  function focusSlide(index: number, event: React.MouseEvent) {
    const start = pointerStart.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return;
    emblaApi?.scrollTo(index);
  }

  return (
    <section aria-labelledby="featured-title" className="relative isolate overflow-hidden border-t border-brand-line/70 bg-brand-ivory py-14 text-brand-navy lg:py-20">
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70%] bg-[radial-gradient(ellipse_60%_55%_at_50%_35%,#fff0e5b3,transparent_75%)]" />
      <div className="mx-auto max-w-[1580px] px-[5%]">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.24em] text-brand-rust uppercase">
              <span aria-hidden="true" className="h-px w-8 bg-brand-rust/50" /> Curated residences
            </p>
            <h2 id="featured-title" className="mt-3 font-heading text-xl font-bold tracking-tight sm:text-2xl lg:text-[1.75rem]">
              Featured apartments<em className="font-serif font-normal text-brand-rust">.</em>
            </h2>
            <p className="mt-3 text-brand-muted">Compare monthly rent, floor plans, and lease terms at a glance.</p>
          </div>
        </div>

        {failed ? <p role="alert">Could not load apartments. Please try again later.</p>
          : !units ? <p role="status">Loading apartments…</p>
          : !units.length ? <p role="status">No featured apartments are available.</p>
          : (
            <div role="region" aria-roledescription="carousel" aria-label="Featured apartments gallery"
              tabIndex={0} onKeyDown={event => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "ArrowLeft") { event.preventDefault(); emblaApi?.scrollPrev(reducedMotion); }
                if (event.key === "ArrowRight") { event.preventDefault(); emblaApi?.scrollNext(reducedMotion); }
              }}
              className="relative focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-rust">
              <div className="overflow-hidden" ref={emblaRef}
                onPointerDown={event => { pointerStart.current = { x: event.clientX, y: event.clientY }; }}>
                <div className={`flex items-stretch gap-5 py-8 sm:gap-7 lg:py-10 ${total < 3 ? "px-[calc(50%-min(41vw,14rem))]" : ""}`}>
                  {units.map((unit, index) => {
                    const distance = cyclicDistance(index, activeIndex, total);
                    const depth = Math.min(Math.abs(distance), 2);
                    return (
                      <div key={unit._id} style={{ zIndex: 10 - depth }}
                        className="min-w-0 flex-[0_0_min(82vw,28rem)]"
                        role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${total}`}>
                      <motion.div className="h-full [perspective:1400px]"
                        initial={reducedMotion ? false : { opacity: 0, y: 36, scale: 0.96 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{ duration: 0.6, delay: reducedMotion ? 0 : Math.min(index, 5) * 0.08, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <FeaturedApartmentCard unit={unit} index={index} total={total}
                          distance={distance} reducedMotion={reducedMotion} onFocusSlide={focusSlide} />
                      </motion.div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {total > 1 && (
                <div role="group" aria-label="Featured apartment controls"
                  className="pointer-events-none flex justify-center gap-4 md:absolute md:-inset-x-6 md:top-1/2 md:z-20 md:-translate-y-1/2 md:justify-between">
                  <span className="sr-only" aria-live="polite" aria-atomic="true">
                    Apartment {activeIndex + 1} of {total}
                  </span>
                  <button type="button" aria-label="Previous apartment" className={arrowButton}
                    onClick={() => emblaApi?.scrollPrev(reducedMotion)}>
                    <FiArrowLeft size={20} />
                  </button>
                  <button type="button" aria-label="Next apartment" className={arrowButton}
                    onClick={() => emblaApi?.scrollNext(reducedMotion)}>
                    <FiArrowRight size={20} />
                  </button>
                </div>
              )}
            </div>
          )}
      </div>
    </section>
  );
}
