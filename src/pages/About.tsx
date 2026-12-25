import { useEffect, useState } from "react";
import { Link } from "react-router";
import { FiArrowRight, FiArrowUpRight, FiMinus, FiPlus } from "react-icons/fi";

const chapters = [
  {
    title: "Finding the right apartment",
    text: "Tenants can compare rents, save a shortlist and book a visit. Owners can publish available homes and keep rented apartments out of search results.",
    image: "/interiors/suite-1.jpg",
    alt: "A sunlit living room with plants and a gallery wall",
    href: "/apartments",
    link: "Explore apartments",
  },
  {
    title: "Agreeing on a home",
    text: "Tenants can check the monthly rent before applying and follow the request in their dashboard. When an owner approves a lease, SuiteLease closes applications for that apartment and notifies the other applicants.",
    image: "/interiors/suite-3.jpg",
    alt: "A quiet apartment lounge beside floor-to-ceiling windows",
    href: "/agreements",
    link: "View my agreements",
  },
  {
    title: "Keeping track of rent",
    text: "Tenants can check the billing month, pay rent and look up a receipt. Owners see the same payment in their rental income report, so both sides can check when it arrived.",
    image: "/interiors/suite-4.jpg",
    alt: "A dining area and open staircase in a modern apartment",
    href: "/payments",
    link: "View my payments",
  },
];

const label = "flex items-center gap-3 text-xs font-semibold uppercase tracking-[.18em] text-brand-rust before:h-px before:w-9 before:bg-brand-orange";
const frame = "mx-auto w-[90%] max-w-7xl";

export default function About() {
  const [open, setOpen] = useState<number | null>(0);
  const chapter = chapters[open ?? 0];

  useEffect(() => {
    const previous = document.title;
    document.title = "About SuiteLease";
    return () => { document.title = previous; };
  }, []);

  return (
    <main className="bg-brand-ivory text-brand-navy">
      <section className={frame + " grid items-center gap-10 py-10 sm:py-14 md:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pb-20"}>
        <div>
          <p className={label}>About SuiteLease</p>
          <h1 className="mt-6 text-[clamp(2rem,9.2vw,3.75rem)] leading-[1.1] font-bold tracking-[-.045em] md:text-[min(4vw,3.75rem)]">
            A better way to rent.<br /><em className="font-serif text-[1.13em] font-normal text-brand-rust">For both sides.</em>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-brand-muted sm:text-lg">
            SuiteLease brings tenants and property owners together, from the first apartment visit to the monthly rent receipt.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link to="/apartments" className="inline-flex items-center gap-3 rounded-full bg-brand-navy px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-brand-ink">
              Browse apartments <FiArrowRight aria-hidden />
            </Link>
            <Link to="/for-owners" className="inline-flex items-center gap-2 text-sm font-medium hover:text-brand-rust">
              For property owners <FiArrowUpRight aria-hidden />
            </Link>
          </div>
        </div>
        <div className="relative mx-auto aspect-[1.18] w-full max-w-2xl pb-[6%] pl-[10%]">
          <img src="/interiors/suite-5.jpg" alt="Bright living room with arched windows and exposed wooden beams"
            className="size-full rounded-[2rem] rounded-tr-[28%] object-cover" />
          <img src="/buildings/Build1.jpg" alt="Apartment buildings overlooking a tree-lined courtyard"
            className="absolute bottom-0 left-0 h-[55%] w-[35%] rounded-3xl border-[6px] border-brand-ivory object-cover sm:border-8" />
        </div>
      </section>

      <section className="border-y border-brand-line bg-white">
        <div className={frame + " grid items-center gap-8 py-12 lg:grid-cols-[.85fr_1.15fr] lg:gap-24 lg:py-20"}>
          <h2 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
            Why we built SuiteLease<span className="text-brand-orange">.</span>
          </h2>
          <div className="space-y-4 leading-7 text-brand-muted">
            <p>Is the apartment still available? Has the owner seen my application? Did my rent payment go through?</p>
            <p>These questions should be easy to answer. We built SuiteLease so tenants and owners can check the same rental details without searching through old messages or tracking down a receipt.</p>
          </div>
        </div>
      </section>

      <section className={frame + " grid items-center gap-9 py-14 lg:grid-cols-2 lg:gap-20 lg:py-20"}>
        <div className="lg:order-last">
          <p className={label}>How it works</p>
          <h2 className="mt-4 mb-7 text-3xl font-bold tracking-tight sm:text-4xl">
            From viewing to move-in<span className="text-brand-orange">.</span>
          </h2>
          {chapters.map((item, i) => (
            <div key={item.title} className="border-t border-brand-line last:border-b">
              <h3>
                <button type="button" aria-expanded={open === i} aria-controls={"chapter-" + i}
                  onClick={() => setOpen(open === i ? null : i)}
                  className="flex w-full cursor-pointer items-center gap-4 py-5 text-left font-medium hover:text-brand-rust sm:text-lg">
                  <span className="font-sans text-sm text-brand-rust">0{i + 1}</span>
                  {item.title}
                  {open === i ? <FiMinus className="ml-auto shrink-0" aria-hidden /> : <FiPlus className="ml-auto shrink-0" aria-hidden />}
                </button>
              </h3>
              <div id={"chapter-" + i} hidden={open !== i} className="pb-6 pl-8">
                <p className="leading-7 text-brand-muted">{item.text}</p>
                <Link to={item.href} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-rust hover:underline">
                  {item.link} <FiArrowRight aria-hidden />
                </Link>
              </div>
            </div>
          ))}
        </div>
        <img src={chapter.image} alt={chapter.alt} loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover" />
      </section>
    </main>
  );
}
