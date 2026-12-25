import { useState } from "react";
import { FiBook, FiCoffee, FiHeart, FiMapPin, FiMaximize2, FiPlus, FiShield, FiSun, FiTruck, FiWifi, FiWind, FiZap } from "react-icons/fi";
import type { demoProfile } from "./demoProfile";
import { price } from "./listing";

type Profile = NonNullable<ReturnType<typeof demoProfile>>;
const heading = "mb-4 text-2xl font-bold tracking-tight";
const section = "min-w-0 border-t border-brand-line py-6";

function FloorPlan({ home }: { home: Profile }) {
  const [expanded, setExpanded] = useState(false);
  const { bedrooms, bathrooms, balcony } = home;
  const rooms = Math.max(1, bedrooms);
  return (
    <section className={section}>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-bold tracking-tight">Floor plan</h2>
        <button className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-brand-rust" aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}><FiMaximize2 />{expanded ? "Reduce" : "Expand"}</button>
      </div>
      <div className="rounded-2xl border border-brand-line bg-white p-4">
        <svg viewBox="0 -12 420 264" role="img" aria-label="Illustrative layout, not to scale"
          className={`mx-auto w-full text-brand-navy ${expanded ? "" : "max-w-md"}`}>
          <g stroke="currentColor" strokeWidth="2" fill="var(--color-brand-ivory)">
            <rect x="12" y="12" width="396" height="225" />
            <rect x="12" y="12" width="132" height="82" fill="var(--color-brand-peach)" />
            {balcony && <rect x="12" y="199" width="218" height="38" fill="var(--color-brand-peach)" />}
            {Array.from({ length: bedrooms }, (_, i) => (
              <rect key={i} x="230" y={12 + 150 * i / rooms} width="178" height={150 / rooms} />
            ))}
            {Array.from({ length: bathrooms }, (_, i) => (
              <rect key={i} x={230 + 178 * i / bathrooms} y="162" width={178 / bathrooms} height="75" fill="var(--color-brand-peach)" />
            ))}
          </g>
          <g textAnchor="middle" fontSize="13" fill="currentColor">
            <text x="78" y="58">Kitchen</text>
            <text x="113" y="147">{bedrooms ? "Living & dining" : "Studio living"}</text>
            {balcony && <text x="121" y="222">Balcony</text>}
            {Array.from({ length: bedrooms }, (_, i) => (
              <text key={i} x="319" y={17 + 150 * (i + 0.5) / rooms}>Bedroom {i + 1}</text>
            ))}
            {Array.from({ length: bathrooms }, (_, i) => (
              <text key={i} x={230 + 178 * (i + 0.5) / bathrooms} y="204">Bath {i + 1}</text>
            ))}
            <text x="186" y="2">Entry ↓</text>
          </g>
        </svg>
        <p className="mt-2 text-center text-xs text-brand-muted">{home.area.toLocaleString("en-US")} sq ft · Concept drawing, not to scale</p>
      </div>
    </section>
  );
}

const nearby = [
  { name: "Garden café", time: 3, x: 25, y: 30, Icon: FiCoffee },
  { name: "School", time: 8, x: 77, y: 25, Icon: FiBook },
  { name: "Hospital", time: 12, x: 70, y: 79, Icon: FiHeart },
  { name: "Bus stop", time: 5, x: 18, y: 73, Icon: FiTruck },
];

function Neighborhood() {
  const [selected, setSelected] = useState(0);
  return (
    <section className={section}>
      <h2 className={heading}>Around the neighborhood</h2>
      <p className="mb-4 text-sm text-brand-muted">Gulshan, Dhaka · Illustrative map and walking times</p>
      <div className="relative isolate h-52 overflow-hidden rounded-2xl bg-brand-line/60">
        <svg className="absolute inset-0 -z-10 size-full" viewBox="0 0 600 240" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#d4e6d4" d="M0 100L160 110 130 245H0ZM450 0H600V90L450 72Z"/>
          <path fill="none" stroke="#c3dfea" strokeWidth="36" d="M580 -20Q490 50 566 240"/>
          <path stroke="white" strokeWidth="10" fill="none" d="M0 48L610 128M60 0L10 240M200 0L130 240M350 0L280 240M480 0L415 240M0 160L600 240M0 100L600 180M0 220L530 0"/>
          <path stroke="var(--color-brand-rust)" strokeWidth="2" strokeDasharray="5 4" fill="none"
            d={`M300 120L${nearby[selected].x * 6} ${nearby[selected].y * 2.4}`} />
        </svg>
        <span className="absolute left-1/2 top-1/2 flex -translate-1/2 items-center gap-1 rounded-full bg-brand-navy px-3 py-2 text-xs text-white"><FiMapPin />Home</span>
        {nearby.map(({ name, x, y, Icon }, i) => (
          <button key={name} type="button" aria-label={name} aria-pressed={selected === i} onClick={() => setSelected(i)}
            style={{ left: x + "%", top: y + "%" }}
            className="absolute grid size-11 -translate-1/2 cursor-pointer place-items-center rounded-full bg-white shadow-sm aria-pressed:bg-brand-rust aria-pressed:text-white">
            <Icon size={19} />
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {nearby.map(({ name, time }, i) => (
          <button key={name} type="button" aria-pressed={selected === i} onClick={() => setSelected(i)}
            className="cursor-pointer rounded-xl p-3 text-left text-sm aria-pressed:bg-brand-peach">
            <strong className="block">{name}</strong><span className="text-brand-muted">{time} min walk</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function PropertyGuide({ home }: { home: Profile }) {
  const amenities = [
    { Icon: FiSun, label: home.feature }, { Icon: FiShield, label: "Controlled entry" },
    { Icon: FiWifi, label: "Shared Wi-Fi" }, { Icon: FiWind, label: "Air conditioning" },
    { Icon: FiZap, label: "Backup power" }, { Icon: FiMaximize2, label: "Elevator" },
    { Icon: FiTruck, label: home.parking ? "Reserved parking" : "Bicycle parking" },
    { Icon: FiHeart, label: "Residents’ gym" },
  ];
  const questions = [
    ["What do I pay each month?", `Rent and maintenance total ${price.format(home.deposit + home.maintenance)} per month. Water and shared Wi-Fi are included. Electricity and gas are billed separately.`],
    ["When can I move in?", `${home.availability}. The manager confirms the handover date and key collection after approval.`],
    ["Can I visit before applying?", "Yes. Choose a time under Schedule a visit. Your booking and cancellation options are in My visits. Demo bookings do not arrange an actual property tour."],
    ["Does applying commit me to a lease?", "The application is a request for review. There is no charge to submit it. Confirm the final rent, deposit and lease terms before signing."],
  ];
  return (
    <>
      <section className={section}>
        <h2 className={heading}>What’s included</h2>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm sm:text-base">
          {amenities.map(({ Icon, label }) => <li key={label} className="flex items-center gap-3">
            <Icon className="shrink-0 text-brand-rust" size={19} />{label}
          </li>)}
        </ul>
      </section>
      <FloorPlan home={home} />
      <Neighborhood />
      <section className={section}>
        <h2 className={heading}>Lease &amp; house rules</h2>
        <dl className="grid grid-cols-2 gap-5 text-sm lg:gap-y-7">
          {[["Minimum stay", home.minimum + " months"], ["Pets", home.pets], ["Smoking", "Smoke-free indoors"], ["Utilities", "Gas and electricity billed separately"]].map(([name, value]) =>
            <div key={name}><dt className="text-brand-muted">{name}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}
        </dl>
      </section>

      <section className={section}>
        <h2 className={heading}>Before you apply</h2>
        {questions.map(([question, answer]) => <details key={question} className="group border-b border-brand-line">
          <summary className="flex cursor-pointer items-center justify-between gap-2 py-4 font-medium">{question}<FiPlus className="shrink-0 group-open:rotate-45" /></summary>
          <p className="pb-5 leading-7 text-brand-muted">{answer}</p>
        </details>)}
      </section>
    </>
  );
}
