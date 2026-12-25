import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router";
import { FiArrowRight, FiCheckCircle, FiCreditCard, FiFileText, FiSearch } from "react-icons/fi";

const steps = [
  {
    title: "Explore & Compare",
    description: "Filter suites by bedrooms, compare rent, floor plans, and lease terms at a glance.",
    to: "/apartments",
    action: "Browse suites",
    Icon: FiSearch,
  },
  {
    title: "Apply for Agreement",
    description: "Save your favorites, open full details, and send your lease application in one tap.",
    to: "/agreements",
    action: "Start an application",
    Icon: FiFileText,
  },
  {
    title: "Review & Approval",
    description: "Property owners review incoming agreement requests and confirm the match.",
    to: "/dashboard",
    action: "Open dashboard",
    Icon: FiCheckCircle,
  },
  {
    title: "Pay Rent Online",
    description: "Settle rent securely with Stripe and keep every payment in one history.",
    to: "/payments",
    action: "View payments",
    Icon: FiCreditCard,
  },
];

export default function HowItWorks() {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <section id="how-it-works" aria-labelledby="how-it-works-title"
      className="relative isolate scroll-mt-28 overflow-hidden border-t border-brand-line/70 bg-brand-ivory py-14 text-brand-navy lg:py-20">
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70%] bg-[radial-gradient(ellipse_55%_50%_at_50%_20%,#fff0e5a6,transparent_75%)]" />
      <div className="mx-auto max-w-[1580px] px-[5%]">
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center">
          <p className="flex items-center justify-center gap-3 text-xs font-semibold tracking-[0.24em] text-brand-rust uppercase">
            <span aria-hidden="true" className="h-px w-8 bg-brand-rust/50" />
            Simple by design
            <span aria-hidden="true" className="h-px w-8 bg-brand-rust/50" />
          </p>
          <h2 id="how-it-works-title" className="mt-3 font-heading text-xl font-bold tracking-tight sm:text-2xl lg:text-[1.75rem]">
            How it works<em className="font-serif font-normal text-brand-rust">.</em>
          </h2>
          <p className="mt-3 text-brand-muted">
            From finding your suite to settling your first month's rent — four clear steps, all in one place.
          </p>
        </motion.div>

        <div className="relative mt-12 lg:mt-14">
          <div aria-hidden="true"
            className="pointer-events-none absolute top-12 right-[12.5%] left-[12.5%] z-10 hidden h-px bg-brand-line lg:block" />
          <motion.div aria-hidden="true"
            initial={reducedMotion ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 1.1, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-12 right-[12.5%] left-[12.5%] z-10 hidden h-[2px] origin-left bg-gradient-to-r from-brand-rust via-[#c99a5b] to-brand-rust/50 lg:block" />

          <ol className="relative grid gap-6 lg:grid-cols-4 lg:gap-0">
            {steps.map(({ title, description, to, action, Icon }, index) => (
              <motion.li key={title}
                initial={reducedMotion ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: reducedMotion ? 0 : index * 0.12, ease: [0.22, 1, 0.36, 1] }}
                whileHover={reducedMotion ? undefined : { y: -6, transition: { duration: 0.28 } }}
                className="group relative flex flex-col lg:px-3.5">
                {index < steps.length - 1 && (
                  <span aria-hidden="true"
                    className="pointer-events-none absolute top-[4.5rem] -bottom-6 left-12 z-10 w-px bg-brand-line lg:hidden" />
                )}
                <div className="relative flex h-full flex-col rounded-3xl border border-brand-line/85 bg-white/90 p-6 shadow-[0_14px_38px_-26px_rgba(15,36,72,0.35)] transition-shadow duration-500 motion-safe:hover:shadow-[0_26px_55px_-28px_rgba(15,36,72,0.45)]">
                  <div className="relative z-20 mx-auto grid size-12 place-items-center rounded-full border border-[#c99a5b]/50 bg-brand-ivory text-brand-rust shadow-sm">
                    <Icon aria-hidden="true" className="size-5" />
                  </div>
                  <p className="mt-5 font-heading text-xs font-bold tracking-[0.24em] text-brand-rust/80 uppercase text-center">
                    Step {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-1 font-heading text-lg font-bold tracking-tight text-brand-navy text-center">{title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-brand-muted text-center">{description}</p>
                  <Link to={to}
                    className="mt-5 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-navy hover:text-brand-rust group/link">
                    {action}
                    <FiArrowRight className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/link:translate-x-1" />
                  </Link>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
