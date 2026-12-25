import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { FiArrowRight, FiDollarSign, FiLayers, FiSearch } from "react-icons/fi";
import hero from "../../assets/Homapage/hero.jpeg";
import { useApartmentOptions } from "../Apartments/options";

const tab = "cursor-pointer border-b-2 border-transparent pt-2.5 pb-2 font-medium text-stone-600 aria-pressed:border-current aria-pressed:text-stone-950";
const row = "mt-2 flex flex-col justify-between gap-2 min-[801px]:flex-row min-[801px]:items-center";
const field = "flex min-w-0 items-center gap-1.5 px-2.5 max-[801px]:min-h-11 [&>svg]:size-4 [&>svg]:shrink-0";
const action = "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffdfa7] bg-linear-to-b from-[#ffd58b] to-[#f1b458] px-3.5 font-semibold whitespace-nowrap shadow-md shadow-amber-900/15 hover:brightness-105";

export default function Banner() {
  const {blocks,floors} = useApartmentOptions();
  const location = useLocation();
  const managing = location.hash === "#for-owners";
  useEffect(() => {
    if (["#for-owners", "#how-it-works", "#agreement-trust"].includes(location.hash)) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({
        block: location.hash === "#how-it-works" ? "start" : "center",
      });
    } else if (!location.hash) {
      window.scrollTo(0, 0);
    }
  }, [location]);
  const navigate = useNavigate();

  function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (value) params.set(key, String(value));
    });
    navigate({ pathname: "/apartments", search: params.toString() });
  }

  return (
    <section className="relative isolate -mt-20 bg-brand-ivory pt-20 text-[#22231f] sm:-mt-24 sm:pt-24" aria-labelledby="hero-title">
      <img className="absolute inset-0 -z-20 h-full w-full object-cover object-[57%_center] max-[801px]:object-[63%_top] max-[521px]:h-[68%] max-[521px]:object-[69%_top]" src={hero} alt="" fetchPriority="high" />
      <div aria-hidden="true" className="absolute inset-0 -z-10
        bg-[linear-gradient(90deg,#faf9f5f7,#faf8f1d9_31%,#fffaf048_65%,transparent_83%),linear-gradient(0deg,#f9f5eec9,transparent_38%)]
        max-[801px]:bg-[linear-gradient(90deg,#fffdf6f5,#fffdf6bb_52%,#fffdf639),linear-gradient(0deg,#fffaf3ea,transparent_65%)]
        max-[521px]:bg-[linear-gradient(0deg,#faf7f1_32%,transparent_72%),linear-gradient(90deg,#faf7f1f7,#faf7f1a8_60%,#faf7f130)]"
      />
      <div className="mx-auto max-w-[1580px] px-[5%] pt-[clamp(3.5rem,8vh,6rem)] pb-[clamp(3rem,6vh,5rem)] max-[801px]:pt-11 max-[801px]:pb-9">
        <p className="flex items-center gap-2 text-[clamp(.7rem,1vw,.9rem)] font-bold tracking-[.035em] uppercase">
          The apartment rental journey <i className="size-1.5 rounded-full bg-brand-orange" /> In sync
        </p>
        <h1 id="hero-title" className="mt-[.36em] mb-[.42em] font-serif text-[clamp(2rem,3.65vw,3.75rem)] leading-[1.1] font-bold tracking-[-.04em] max-[801px]:text-[clamp(2rem,7vw,3rem)] max-[521px]:my-[.5em] max-[521px]:max-w-[78%] max-[521px]:text-[7.5vw]">
          Where home meets agreement.
          <em className="mt-2 block text-[.91em] font-normal tracking-[-.035em]">Every step of the rental journey, simplified.</em>
        </h1>
        <p className="max-w-[min(52%,32rem)] text-[clamp(1rem,1.2vw,1.125rem)] leading-[1.55] max-[801px]:max-w-[75%] max-[801px]:text-[.95rem] max-[521px]:max-w-[86%]">
          Suitlease brings tenants and property owners together under one roof.
          Find an apartment, apply for a lease, and manage rent payments in one place.
        </p>

        <div id="for-owners" className="my-[clamp(2rem,4.5vh,3rem)] max-w-2xl rounded-2xl border border-white/70 bg-[#fffdf77a] px-2.5 pb-2.5 text-sm shadow-[0_10px_32px_#402c1824] backdrop-blur-xl max-[801px]:my-7">
          <div className="flex items-center gap-5 px-1.5 max-[521px]:justify-between max-[521px]:gap-1.5 max-[521px]:text-[clamp(.72rem,3.4vw,.9rem)]" role="group" aria-label="Rental options">
            <button className={tab} type="button" aria-pressed={!managing} onClick={() => navigate("#find", { replace: true })}>Find an Apartment</button>
            <button className={tab} type="button" aria-pressed={managing} onClick={() => navigate("#for-owners", { replace: true })}>Manage Properties</button>
          </div>
          <form onSubmit={search} hidden={managing} className={row}>
            <div className="grid min-h-11 min-w-0 flex-1 grid-cols-2 items-center rounded-xl bg-[#fffefaec] text-[#53534e] shadow-sm min-[801px]:grid-cols-[2.15fr_1fr_1fr]">
              <label className={field + " max-[801px]:col-span-2 max-[801px]:border-b max-[801px]:border-stone-200"}>
                <FiSearch />
                <select className="w-full min-w-0 cursor-pointer bg-transparent" name="block" aria-label="Apartment block">
                  <option value="">Where would you like to live?</option>
                  {blocks.map(block => <option key={block} value={block}>Block {block}</option>)}
                </select>
              </label>
              <label className={field + " min-[801px]:border-l border-stone-300"}>
                <FiDollarSign />
                <input className="w-full min-w-0 bg-transparent placeholder:text-current" type="number" min="0" step="0.01" name="maxRent" placeholder="Budget" aria-label="Maximum monthly rent in USD" />
              </label>
              <label className={field + " border-l border-stone-300"}>
                <FiLayers />
                <select className="w-full min-w-0 cursor-pointer bg-transparent" name="floor" aria-label="Floor">
                  <option value="">Floor</option>
                  {floors.map(floor => <option key={floor} value={floor}>Floor {floor}</option>)}
                </select>
              </label>
            </div>
            <button className={action} type="submit">Search Suites <FiArrowRight /></button>
          </form>
          {managing && (
            <div className={row}>
              <p>Review lease requests, manage members, and share building updates.</p>
              <Link className={action} to="/for-owners">Explore owner tools <FiArrowRight /></Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
