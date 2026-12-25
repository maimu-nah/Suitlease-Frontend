import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { motion, useReducedMotion } from "framer-motion";
import {
  FiArrowRight,
  FiArrowDown,
  FiHome,
  FiUsers,
  FiFileText,
  FiCreditCard,
  FiCalendar,
  FiPlus,
  FiX,
} from "react-icons/fi";
import OwnerRequest from "./OwnerRequest";

const label =
  "mb-4 text-xs font-semibold uppercase tracking-[.19em] text-brand-rust";
const title =
  "text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.7rem] leading-tight";
const tools = [
  {
    icon: FiHome,
    name: "Properties",
    caption: "Check which homes are available.",
    rows: [
      ["Oak House", "Apartment 4B", "Occupied"],
      ["Parkview", "Apartment 2C", "Available"],
      ["Skyline", "Apartment 7A", "Occupied"],
    ],
  },
  {
    icon: FiUsers,
    name: "Tenants",
    caption: "See who lives in each apartment.",
    rows: [
      ["Maya Khan", "Oak House · 4B", "Active"],
      ["Sam Lee", "Skyline · 7A", "Active"],
      ["Noor Ali", "Oak House · 3A", "Moving out"],
    ],
  },
  {
    icon: FiFileText,
    name: "Agreement requests",
    caption: "Follow applications from request to decision.",
    rows: [
      ["Lena Park", "Parkview · 2C", "Pending"],
      ["Sam Lee", "Skyline · 7A", "Approved"],
      ["Maya Khan", "Oak House · 4B", "Approved"],
    ],
  },
  {
    icon: FiCreditCard,
    name: "Rent collection",
    caption: "Check paid rent and outstanding balances.",
    rows: [
      ["Oak House · 4B", "Maya Khan", "$1,500 paid"],
      ["Skyline · 7A", "Sam Lee", "$1,600 due"],
      ["Oak House · 3A", "Noor Ali", "$1,400 paid"],
    ],
  },
  {
    icon: FiCalendar,
    name: "Visits & inquiries",
    caption: "Plan viewings and follow up on questions.",
    rows: [
      ["Parkview · 2C", "Viewing at 10 am", "Confirmed"],
      ["Parkview · 2C", "Parking question", "New"],
      ["Oak House · 3A", "Pet policy", "Replied"],
    ],
  },
];

function Preview() {
  const [index, select] = useState(0);
  const reduced = useReducedMotion();
  const tool = tools[index];
  return (
    <section id="features" className="scroll-mt-28 py-14 lg:py-20">
      <p className={label}>Interactive preview</p>
      <h2 className={title}>A day in the owner dashboard</h2>
      <div className="mt-8 grid overflow-hidden rounded-3xl border border-brand-line bg-white shadow-lg shadow-brand-navy/5 md:grid-cols-[16rem_1fr]">
        <div className="flex flex-wrap gap-2 bg-brand-navy p-4 md:flex-col md:p-6">
          {tools.map(({ name, icon: Icon }, i) => (
            <button
              key={name}
              aria-pressed={index === i}
              onClick={() => select(i)}
              className="flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-medium text-white transition-colors hover:bg-white/10 aria-pressed:bg-white aria-pressed:text-brand-navy sm:text-sm"
            >
              <Icon size={17} />
              {name}
            </button>
          ))}
        </div>
        <div className="p-5 sm:p-9" aria-live="polite">
          <motion.div
            key={index}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold">{tool.name}</h3>
              <span className="text-xs text-brand-muted">Sample data</span>
            </div>
            <p className="mb-5 mt-1 text-sm text-brand-muted">{tool.caption}</p>
            {tool.rows.map(([name, detail, status]) => (
              <div
                key={name + detail}
                className="flex items-center justify-between gap-2 border-t border-brand-line py-4 text-sm"
              >
                <div className="grid flex-1 gap-1 lg:grid-cols-2">
                  <strong>{name}</strong>
                  <span className="text-brand-muted">{detail}</span>
                </div>
                <span className="rounded-full bg-brand-peach px-3 py-1 text-xs font-medium text-brand-rust">
                  {status}
                </span>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});
function Calculator() {
  const [units, setUnits] = useState("4");
  const [rent, setRent] = useState("1500");
  const [rate, setRate] = useState(90);
  const valid =
    Number.isInteger(+units) &&
    +units >= 1 &&
    +units <= 10000 &&
    +rent > 0 &&
    +rent <= 1000000 &&
    /^\d+(\.\d{1,2})?$/.test(rent);
  const monthly = (+units * +rent * rate) / 100;
  const input =
    "mt-2 w-full rounded-xl border border-brand-line bg-white p-3 invalid:border-brand-rust";
  return (
    <section className="grid items-center gap-8 rounded-3xl bg-brand-ivory p-6 md:grid-cols-[1.2fr_1fr] lg:gap-16 lg:p-12">
      <div>
        <p className={label}>Rental income calculator</p>
        <h2 className={title}>What could you earn?</h2>
        <div className="my-6 grid gap-4 text-sm sm:grid-cols-2">
          <label>
            Apartments
            <input
              type="number"
              required
              min="1"
              max="10000"
              className={input}
              value={units}
              onChange={(e) => setUnits(e.target.value)}
            />
          </label>
          <label>
            Average monthly rent (USD)
            <input
              type="number"
              required
              min="0.01"
              max="1000000"
              step=".01"
              className={input}
              value={rent}
              onChange={(e) => setRent(e.target.value)}
            />
          </label>
        </div>
        <label className="text-sm">
          Expected occupancy <strong className="float-right">{rate}%</strong>
          <input
            className="mt-4 w-full accent-brand-rust"
            type="range"
            min="0"
            max="100"
            value={rate}
            onChange={(e) => setRate(+e.target.value)}
          />
        </label>
      </div>
      <div
        className="rounded-2xl bg-brand-navy p-6 text-white sm:p-9"
        aria-live="polite"
      >
        <p className="text-sm">Estimated monthly rent</p>
        <p className="my-3 text-3xl font-bold tracking-tight wrap-anywhere lg:text-4xl">
          {valid ? usd.format(monthly) : "—"}
        </p>
        <p className="border-t border-white/20 pt-4">
          {valid
            ? usd.format(monthly * 12) + " per year"
            : "Enter 1–10,000 apartments and rent between $0.01 and $1,000,000."}
        </p>
        <p className="mt-4 text-xs text-white/75">
          Gross estimate before taxes, fees and operating costs.
        </p>
      </div>
    </section>
  );
}

const steps = [
  ["Create an account", "Choose Property Owner during signup."],
  ["Share your property", "Send the building name, location and unit count."],
  ["Follow the review", "Reopen your request to check its status."],
  [
    "Plan your listing",
    "Have photos, rent and lease terms ready for follow-up.",
  ],
];
const faq = [
  [
    "How much does it cost?",
    "Submitting a request requires no payment. Confirm any listing or management fees with the team before proceeding.",
  ],
  [
    "How is ownership verified?",
    "Selecting Property Owner records your interest. The team may ask for proof of ownership or authorization before listing. Keep private documents out of the request form.",
  ],
  [
    "Does my property go live immediately?",
    "No. The team reviews your request first. A completed review does not automatically publish a property or unlock management access.",
  ],
  [
    "Who reviews tenant applications?",
    "Tenants can request an agreement from an apartment page. Approved owners can review requests for their apartments. SuiteLease administrators can also review requests.",
  ],
  [
    "Can I submit multiple apartments?",
    "Include all apartments in the same building in the unit count. You can submit another property once your pending request has been reviewed.",
  ],
];

export default function ForOwners() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const email = import.meta.env.VITE_SUPPORT_EMAIL?.trim();
  useEffect(() => {
    document.title = "For Owners | SuiteLease";
    if (hash === "#list-property") setOpen(true);
  }, [hash]);
  useEffect(() => {
    if (open) modal.current?.showModal();
  }, [open]);
  const action = (
    <button
      className="inline-flex items-center gap-3 rounded-full bg-brand-navy px-6 py-3.5 font-medium text-white transition hover:bg-brand-ink"
      onClick={() => setOpen(true)}
    >
      List your property <FiArrowRight />
    </button>
  );
  return (
    <div className="bg-white text-brand-navy">
      <div className="bg-brand-ivory">
        <section className="mx-auto grid max-w-[1500px] items-center gap-10 px-[5%] py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <p className={label}>SuiteLease for owners</p>
            <h1 className="text-[clamp(2.6rem,5vw,5rem)] leading-[1.05] font-bold tracking-[-.045em]">
              Your property.
              <br />
              Your control<span className="text-brand-orange">.</span>
            </h1>
            <p className="mt-4 font-serif text-2xl italic sm:text-3xl">
              Managing rentals made simple.
            </p>
            <p className="mt-5 max-w-md leading-7 text-brand-muted">
              See how SuiteLease brings apartment listings, tenant requests and
              rent payments together. Start with one home or an entire building.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              {action}
              <a
                href="#features"
                className="flex items-center gap-2 font-medium hover:text-brand-rust"
              >
                Explore features <FiArrowDown />
              </a>
            </div>
          </div>
          <div className="relative pb-8">
            <img
              src="/interiors/suite-1.jpg"
              alt="Sunlit apartment living room"
              className="h-[clamp(20rem,34vw,32rem)] w-full rounded-[2rem] object-cover"
            />
            <div className="absolute inset-x-3 bottom-0 rounded-2xl border border-white bg-white/95 p-4 shadow-xl shadow-brand-ink/10 backdrop-blur sm:inset-x-7 sm:p-6">
              <div className="mb-4 flex items-center justify-between text-sm">
                <strong>Oak House</strong>
                <span className="text-xs text-brand-muted">
                  Sample portfolio
                </span>
              </div>
              <div className="flex justify-between gap-2 text-xs text-brand-muted">
                {[
                  ["Occupancy", "90%"],
                  ["Monthly rent", "$13,500"],
                  ["Pending", "3 requests"],
                ].map(([key, value]) => (
                  <div key={key}>
                    {key}
                    <strong className="mt-1 block text-sm text-brand-navy sm:text-xl">
                      {value}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
      <div className="mx-auto max-w-[1380px] px-[5%]">
        <div className="grid gap-6 border-b border-brand-line py-10 md:grid-cols-3">
          {(
            [
              [
                FiHome,
                "Show your space",
                "Put photos, rent and floor plans together.",
              ],
              [
                FiCalendar,
                "Organize viewings",
                "Keep visit requests alongside inquiries.",
              ],
              [
                FiCreditCard,
                "Follow the rent",
                "Match payments to rental agreements.",
              ],
            ] as const
          ).map(([Icon, name, copy]) => (
            <div key={name} className="flex gap-4">
              <Icon className="size-11 shrink-0 rounded-xl bg-brand-peach p-3 text-brand-rust" />
              <div>
                <h3 className="font-bold">{name}</h3>
                <p className="mt-1 text-sm text-brand-muted">{copy}</p>
              </div>
            </div>
          ))}
        </div>
        <Preview />
        <section className="pb-16">
          <p className={label}>Getting started</p>
          <h2 className={title}>From signup to listing review</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([name, copy], i) => (
              <li key={name} className="border-t border-brand-line pt-4">
                <span className="text-sm font-semibold text-brand-rust">
                  0{i + 1}
                </span>
                <h3 className="my-2 text-lg font-bold">{name}</h3>
                <p className="text-sm leading-6 text-brand-muted">{copy}</p>
              </li>
            ))}
          </ol>
        </section>
        <Calculator />
        <section className="grid gap-8 py-16 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className={label}>Owner FAQ</p>
            <h2 className={title}>Before you list</h2>
            {email && (
              <a
                className="mt-4 inline-block underline"
                href={"mailto:" + email}
              >
                {email}
              </a>
            )}
          </div>
          <div>
            {faq.map(([q, a]) => (
              <details key={q} className="group border-b border-brand-line">
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 font-semibold">
                  {q}
                  <FiPlus className="shrink-0 text-brand-rust transition-transform group-open:rotate-45" />
                </summary>
                <p className="pb-6 leading-7 text-brand-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="mb-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-brand-navy p-8 text-white sm:p-12 [&_button]:bg-white [&_button]:text-brand-navy [&_button:hover]:bg-brand-peach">
          <h2 className="text-3xl font-bold">Ready to list your property?</h2>
          {action}
        </section>
      </div>
      <dialog
        ref={modal}
        aria-label="Property listing requests"
        className="m-auto w-[min(92vw,34rem)] rounded-3xl bg-brand-ivory p-4 backdrop:bg-brand-ink/60"
        onClose={() => {
          setOpen(false);
          if (hash === "#list-property")
            navigate("/for-owners", { replace: true });
        }}
      >
        <button
          aria-label="Close"
          className="absolute top-3 right-4 p-2"
          onClick={() => modal.current?.close()}
        >
          <FiX />
        </button>
        {open && <OwnerRequest />}
      </dialog>
    </div>
  );
}
