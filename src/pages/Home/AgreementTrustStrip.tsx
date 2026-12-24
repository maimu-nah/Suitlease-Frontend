import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router";
import { FiArrowRight, FiClipboard, FiClock, FiFileText, FiLock, FiShield } from "react-icons/fi";

const items = [
  {
    title: "Tracked agreements",
    description: "Apply from a listing and follow your request from pending to approved or declined.",
    Icon: FiFileText,
  },
  {
    title: "Rent tied to your lease",
    description: "Each invoice is generated from the monthly rent on your approved agreement.",
    Icon: FiClipboard,
  },
  {
    title: "Stripe-secured checkout",
    description: "Card details go straight to Stripe and are never stored by Suitlease.",
    Icon: FiLock,
  },
  {
    title: "Complete payment history",
    description: "Every payment stays logged with its date, amount, and billing month.",
    Icon: FiClock,
  },
];

export default function AgreementTrustStrip() {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <section id="agreement-trust" aria-labelledby="agreement-trust-title"
      className="relative isolate overflow-hidden border-y border-brand-line/80 bg-brand-peach/40 py-12 text-brand-navy lg:py-14">
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_55%_70%_at_50%_50%,#fffdf8cc,transparent_75%)]" />
      <div className="mx-auto max-w-[1580px] px-[5%]">
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center">
          <p className="flex items-center justify-center gap-3 text-xs font-semibold tracking-[0.24em] text-brand-rust uppercase">
            <span aria-hidden="true" className="h-px w-8 bg-brand-rust/50" />
            <FiShield aria-hidden="true" className="size-3.5" />
            Trust built into every step
            <span aria-hidden="true" className="h-px w-8 bg-brand-rust/50" />
          </p>
          <h2 id="agreement-trust-title" className="mt-3 font-heading text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
            Agreements &amp; payments, handled together<em className="font-serif font-normal text-brand-rust">.</em>
          </h2>
          <p className="mt-2.5 text-sm text-brand-muted sm:text-base">
            No scattered paperwork, no guesswork — your lease and rent stay connected in one place.
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-white/85 px-3 py-1 text-xs font-semibold text-brand-navy shadow-sm">
            <FiLock aria-hidden="true" className="size-3.5 text-brand-rust" /> Secured by Stripe
          </span>
        </motion.div>

        <ul className="mt-9 grid gap-6 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4 lg:gap-0">
          {items.map(({ title, description, Icon }, index) => (
            <motion.li key={title}
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: reducedMotion ? 0 : index * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-start gap-3.5 border-brand-line/80 lg:border-l lg:first:border-l-0 lg:px-6 lg:first:pl-0 lg:last:pr-0">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand-line bg-white text-brand-rust shadow-sm">
                <Icon aria-hidden="true" className="size-4.5" />
              </span>
              <div>
                <strong className="block font-heading text-sm font-bold text-brand-navy">{title}</strong>
                <span className="mt-1 block text-xs leading-relaxed text-brand-muted">{description}</span>
              </div>
            </motion.li>
          ))}
        </ul>

        <div className="mt-8 text-center">
          <Link to="/agreements"
            className="group/link inline-flex items-center gap-1.5 font-heading text-sm font-semibold text-brand-navy hover:text-brand-rust">
            View your agreements
            <FiArrowRight className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/link:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
