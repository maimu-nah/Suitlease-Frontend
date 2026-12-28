import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { Link, useLocation } from "react-router";
import {
  FiGrid,
  FiArrowUpRight,
  FiBell,
  FiCalendar,
  FiCreditCard,
  FiFileText,
  FiHeart,
  FiLogOut,
  FiMenu,
  FiX,
} from "react-icons/fi";
import { useSavedIds } from "../hooks/useFavorite";
import { useAnnouncementInbox } from "../hooks/useAnnouncements";
import useAuth from "../hooks/useAuth";
import BrandLogo from "./BrandLogo";

const links = [
  ["Apartments", "/apartments"],

  ["For Owners", "/for-owners"],
  ["About", "/about"],
];

const primary =
  "group inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-brand-navy py-1.5 pr-1.5 pl-4 text-sm font-bold whitespace-nowrap text-brand-ivory shadow-sm transition-colors hover:bg-brand-ink sm:gap-3 sm:pl-5";
const menu =
  "absolute right-0 top-full mt-5 w-60 rounded-2xl border border-brand-line bg-brand-ivory p-2 text-sm shadow-xl shadow-brand-navy/15 sm:mt-6";
const item =
  "flex w-full items-center gap-3 rounded-xl px-3 py-3 hover:bg-brand-peach focus-visible:bg-brand-peach";

export default function Navbar() {
  const { user, logOut, loading } = useAuth();
  const { pathname, hash } = useLocation();
  const count = useSavedIds().length;
  const { unseen } = useAnnouncementInbox();
  const [open, setOpen] = useState<"mobile" | "profile" | null>(null);
  const profile = useRef<HTMLButtonElement>(null);
  const mobile = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(null);
  const dashboard = user ? "/dashboard" : "/login";

  const navigation = links.map(([label, to]) => (
    <Link
      key={to}
      to={to}
      onClick={close}
      aria-current={pathname + hash === to ? "page" : undefined}
      className="relative rounded-xl px-3 py-3 transition-colors hover:text-brand-rust aria-current:text-brand-rust
        max-lg:hover:bg-brand-peach max-lg:aria-current:bg-brand-peach lg:px-0
        lg:after:absolute lg:after:inset-x-0 lg:after:bottom-1 lg:after:mx-auto lg:after:h-0.5 lg:after:w-0
        lg:after:rounded-full lg:after:bg-brand-orange lg:after:transition-all lg:hover:after:w-full lg:aria-current:after:w-5"
    >
      {label}
    </Link>
  ));

  return (
    <header className="pointer-events-none sticky top-0 z-50 flex h-20 items-center px-2.5 text-brand-navy sm:h-24 sm:px-[3%]">
      <nav
        aria-label="Main"
        className="pointer-events-auto mx-auto flex min-h-15 w-full max-w-[1520px] items-center justify-between gap-2
          rounded-[1.35rem] border border-brand-ivory/75 bg-brand-ivory/95 py-2 pr-2 pl-3 font-heading text-sm font-medium
          shadow-[0_5px_25px_-9px] shadow-brand-navy/20 ring-1 ring-brand-navy/5 backdrop-blur-xl
          sm:min-h-18 sm:rounded-full sm:pr-4 sm:pl-7 lg:grid lg:grid-cols-[1fr_auto_1fr]
          [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-brand-rust"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) close();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            (open === "profile" ? profile : mobile).current?.focus();
            close();
          }
        }}
      >
        <Link
          to="/"
          aria-label="SuiteLease home"
          onClick={close}
          className="min-w-0 max-w-40 rounded-lg"
        >
          <BrandLogo />
        </Link>
        <div className="hidden items-center gap-7 lg:flex lg:text-[15px] xl:gap-10 xl:text-base">
          {navigation}
        </div>
        <div className="flex shrink-0 items-center gap-1.5 justify-self-end sm:gap-3 xl:gap-5">
          <Link
            to={dashboard}
            onClick={close}
            aria-label={`Notifications (${unseen} new)`}
            aria-current={
              pathname.startsWith("/dashboard") ? "page" : undefined
            }
            className="relative hidden size-10 place-items-center rounded-full hover:bg-brand-peach aria-current:bg-brand-peach aria-current:text-brand-rust sm:grid"
          >
            <FiBell size={20} />
            {unseen > 0 && (
              <span className="absolute -right-1 -top-0.5 min-w-4 rounded-full bg-brand-rust px-1 text-center text-[10px] leading-4 text-white">
                {unseen}
              </span>
            )}
          </Link>
          <Link
            to="/saved-apartments"
            onClick={close}
            aria-label={`Saved apartments (${count})`}
            aria-current={pathname === "/saved-apartments" ? "page" : undefined}
            className="relative hidden size-10 place-items-center rounded-full hover:bg-brand-peach aria-current:bg-brand-peach aria-current:text-brand-rust sm:grid"
          >
            <FiHeart size={20} />
            {count > 0 && (
              <span className="absolute -right-1 -top-0.5 min-w-4 rounded-full bg-brand-rust px-1 text-center text-[10px] leading-4 text-white">
                {count}
              </span>
            )}
          </Link>
          {!loading && !user && (
            <Link
              to="/login"
              onClick={close}
              className="hidden px-1 py-2 text-[15px] transition-colors hover:text-brand-rust min-[375px]:block"
            >
              Log In
            </Link>
          )}
          {!loading && (
            <Link to="/apartments" onClick={close} className={primary}>
              Get Started
              <span className="grid size-7 place-items-center rounded-full bg-brand-orange text-brand-ink">
                <FiArrowUpRight
                  aria-hidden="true"
                  className="size-4 stroke-[2.5] motion-safe:transition-transform group-hover:rotate-45"
                />
              </span>
            </Link>
          )}
          {!loading && user && (
            <div className="relative">
              <button
                ref={profile}
                type="button"
                aria-label="Profile menu"
                aria-expanded={open === "profile"}
                aria-controls="profile-links"
                onClick={() => setOpen(open === "profile" ? null : "profile")}
                className="grid size-9 cursor-pointer place-items-center overflow-hidden rounded-full bg-brand-peach font-heading font-bold uppercase text-brand-navy ring-2 ring-brand-ivory outline outline-brand-orange/60 hover:outline-brand-orange sm:size-10"
              >
                {user.photoURL ? (
                  <img
                    className="size-full object-cover"
                    src={user.photoURL}
                    alt=""
                  />
                ) : (
                  (user.displayName || user.email || "U").charAt(0)
                )}
              </button>
              <div
                hidden={open !== "profile"}
                id="profile-links"
                className={menu}
              >
                <p className="truncate border-b border-brand-line px-3 py-2 font-semibold">
                  {user.displayName || user.email}
                </p>
                <Link className={item} to="/dashboard" onClick={close}>
                  <FiGrid /> Dashboard
                </Link>
                <Link className={item} to="/visits" onClick={close}>
                  <FiCalendar /> My visits
                </Link>
                <Link className={item} to="/agreements" onClick={close}>
                  <FiFileText /> Agreements
                </Link>
                <Link className={item} to="/payments" onClick={close}>
                  <FiCreditCard /> Payments
                </Link>
                <button
                  type="button"
                  className={item + " cursor-pointer text-brand-rust"}
                  onClick={() => {
                    close();
                    logOut().catch(() => toast.error("Sign out failed"));
                  }}
                >
                  <FiLogOut /> Logout
                </button>
              </div>
            </div>
          )}
          <div className="relative lg:hidden">
            <button
              type="button"
              ref={mobile}
              className="grid size-9 cursor-pointer place-items-center rounded-full text-xl hover:bg-brand-peach aria-expanded:bg-brand-peach"
              aria-label="Navigation menu"
              aria-controls="mobile-links"
              aria-expanded={open === "mobile"}
              onClick={() => setOpen(open === "mobile" ? null : "mobile")}
            >
              {open === "mobile" ? <FiX /> : <FiMenu />}
            </button>
            <div hidden={open !== "mobile"} id="mobile-links" className={menu}>
              <div className="flex flex-col">
                {navigation}
                <Link className={item} to={dashboard} onClick={close}>
                  <FiBell /> Notifications{unseen > 0 ? ` (${unseen})` : ""}
                </Link>
                <Link
                  className={item + " sm:hidden"}
                  to="/saved-apartments"
                  onClick={close}
                >
                  <FiHeart /> Saved apartments ({count})
                </Link>
                {!loading && !user && (
                  <Link
                    className="rounded-xl border-t border-brand-line px-3 py-3 text-brand-rust min-[375px]:hidden"
                    to="/login"
                    onClick={close}
                  >
                    Log In
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
