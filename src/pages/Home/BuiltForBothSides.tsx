import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router";
import { FiArrowRight, FiBriefcase, FiCheck, FiHome } from "react-icons/fi";

const sides = [
  {
    eyebrow: "Residents",
    title: "For Tenants",
    intro: "A calmer way to find your next home and manage life after move-in.",
    Icon: FiHome,
    tone: "rust",
    to: "/apartments",
    action: "Browse apartments",
    features: [
      {
        title: "Verified listings",
        description: "Real apartment photos with block, floor, rent, and size shown up front.",
      },
      {
        title: "Clear lease terms",
        description: "Compare lease durations, save favorites, and review full details before applying.",
      },
      {
        title: "Payment history",
        description: "Pay rent securely with Stripe and keep every receipt in one place.",
      },
    ],
  },
  {
    eyebrow: "Property owners",
    title: "For Property Owners",
    intro: "Everything you need to review applicants and keep rent on track.",
    Icon: FiBriefcase,
    tone: "navy",
    to: "/for-owners",
    action: "Explore owner tools",
    features: [
      {
        title: "Tenant screening",
        description: "Review applicant name, email, unit, and rent details in one table.",
      },
      {
        title: "Digital agreements",
        description: "Accept or decline agreement requests online without paperwork.",
      },
      {
        title: "Automated rent tracking",
        description: "See members, occupancy, and payment activity from your dashboard.",
      },
    ],
  },
];

export default function BuiltForBothSides() {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <section id="built-for-both-sides" aria-labelledby="built-for-both-title"
      className="relative isolate scroll-mt-28 overflow-hidden border-t border-brand-line/70 bg-brand-ivory py-14 text-brand-navy lg:py-20">
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[75%] bg-[radial-gradient(ellipse_60%_55%_at_50%_25%,#fff0e5b3,transparent_75%)]" />
      <div className="mx-auto max-w-[1580px] px-[5%]">
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center">
          <p className="flex items-center justify-center gap-3 text-xs font-semibold tracking-[0.24em] text-brand-rust uppercase">
            <span aria-hidden="true" className="h-px w-8 bg-brand-rust/50" />
            One platform, two perspectives
            <span aria-hidden="true" className="h-px w-8 bg-brand-rust/50" />
          </p>
          <h2 id="built-for-both-title" className="mt-3 font-heading text-xl font-bold tracking-tight sm:text-2xl lg:text-[1.75rem]">
            Built for both sides<em className="font-serif font-normal text-brand-rust">.</em>
          </h2>
          <p className="mt-3 text-brand-muted">
            Whether you're finding a place to call home or managing a building, everything stays clear and connected.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-6 lg:mt-14 lg:grid-cols-2 lg:gap-8">
          {sides.map(({ eyebrow, title, intro, Icon, tone, to, action, features }, index) => {
            const isRust = tone === "rust";
            return (
              <motion.article key={title}
                initial={reducedMotion ? false : { opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: reducedMotion ? 0 : index * 0.12, ease: [0.22, 1, 0.36, 1] }}
                whileHover={reducedMotion ? undefined : { y: -6, transition: { duration: 0.28 } }}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-brand-line bg-white/95 p-7 shadow-[0_18px_45px_-28px_rgba(15,36,72,0.35)] transition-shadow duration-500 motion-safe:hover:shadow-[0_32px_70px_-32px_rgba(15,36,72,0.45)] sm:p-9">
                <span aria-hidden="true"
                  className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#c99a5b] to-transparent opacity-85" />
                <span aria-hidden="true"
                  className={`pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-[radial-gradient(circle,${isRust ? "#fff0e5" : "#e5ebf5"},transparent_70%)]`} />

                <div className="relative">
                  <div className="flex items-center gap-4">
                    <div className={`grid size-14 place-items-center rounded-2xl border shadow-sm ${
                      isRust
                        ? "border-[#c99a5b]/45 bg-brand-peach text-brand-rust"
                        : "border-brand-navy/15 bg-brand-navy text-brand-ivory"
                    }`}>
                      <Icon aria-hidden="true" className="size-6" />
                    </div>
                    <p className="font-heading text-xs font-bold tracking-[0.24em] text-brand-rust/80 uppercase">{eyebrow}</p>
                  </div>
                  <h3 className="mt-5 font-heading text-lg font-bold tracking-tight text-brand-navy sm:text-xl">{title}</h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-brand-muted">{intro}</p>
                </div>

                <ul className="relative mt-7 grid gap-4 border-t border-brand-line pt-7">
                  {features.map(({ title: featureTitle, description }) => (
                    <li key={featureTitle} className="flex items-start gap-3">
                      <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${
                        isRust ? "bg-brand-peach text-brand-rust" : "bg-brand-navy/8 text-brand-navy"
                      }`}>
                        <FiCheck aria-hidden="true" className="size-3.5 stroke-[2.5]" />
                      </span>
                      <div>
                        <strong className="block font-heading text-base font-semibold text-brand-navy">{featureTitle}</strong>
                        <span className="mt-0.5 block text-sm text-brand-muted">{description}</span>
                      </div>
                    </li>
                  ))}
                </ul>

                <Link to={to}
                  className="group/link relative mt-8 inline-flex w-fit items-center gap-2 rounded-full border border-brand-line bg-brand-ivory px-5 py-2.5 text-sm font-semibold text-brand-navy transition-colors hover:border-brand-navy hover:bg-brand-navy hover:text-brand-ivory">
                  {action}
                  <FiArrowRight className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/link:translate-x-1" />
                </Link>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
