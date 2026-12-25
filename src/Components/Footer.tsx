import { Link } from "react-router";
import { FiArrowUp, FiFacebook, FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import useAuth from "../hooks/useAuth";
import BrandLogo from "./BrandLogo";

const email = import.meta.env.VITE_SUPPORT_EMAIL?.trim() || "hello@suitlease.example";
const phone = import.meta.env.VITE_SUPPORT_PHONE?.trim() || "+880 1XXX XXXXXX";
const facebook = import.meta.env.VITE_FACEBOOK_URL?.trim() || "https://www.facebook.com/SuiteLease";
const heading = "mb-4 text-base font-semibold text-brand-ivory";
const link = "inline-flex w-fit items-center gap-3 py-1.5 transition-colors hover:text-brand-peach hover:underline underline-offset-4";
const icon = "size-4 shrink-0 text-brand-orange";

export default function Footer() {
  const { user, loading } = useAuth();

  return (
    <footer className="bg-brand-ink text-sm leading-6 text-white/75">
      <div className="mx-auto max-w-[1580px] px-[5%]">
        <div className="grid grid-cols-2 gap-x-6 gap-y-9 py-12 lg:grid-cols-[1.5fr_1fr_1fr_1.35fr] lg:gap-8 lg:py-16">
          <div className="col-span-2 lg:col-span-1">
            <Link to="/" aria-label="SuiteLease home" className="block w-fit rounded-xl bg-brand-ivory px-3 py-2">
              <BrandLogo />
            </Link>
            <p className="mt-4 max-w-72">
              Browse apartments, manage digital leases and keep track of rent with SuiteLease.
            </p>
            <div className="mt-5 flex gap-3">
              <a href={facebook} aria-label="SuiteLease on Facebook" target="_blank" rel="noopener noreferrer"
                className="grid size-10 place-items-center rounded-full border border-white/20 transition-colors hover:border-brand-orange hover:text-brand-orange">
                <FiFacebook size={18} />
              </a>
              <a href={`mailto:${email}`} aria-label="Email SuiteLease"
                className="grid size-10 place-items-center rounded-full border border-white/20 transition-colors hover:border-brand-orange hover:text-brand-orange">
                <FiMail size={18} />
              </a>
            </div>
          </div>

          <nav aria-labelledby="footer-platform" className="flex flex-col">
            <h2 id="footer-platform" className={heading}>Platform</h2>
            <Link className={link} to="/apartments">Browse apartments</Link>
            <Link className={link} to="/saved-apartments">Saved apartments</Link>
            <Link className={link} to="/#how-it-works">How it works</Link>
            <Link className={link} to="/for-owners">For property owners</Link>
            <Link className={link} to="/agreements">Digital leases</Link>
            <Link className={link} to="/payments">Rent payments</Link>
          </nav>

          <nav aria-labelledby="footer-company" className="flex flex-col">
            <h2 id="footer-company" className={heading}>Company</h2>
            <Link className={link} to="/about">About SuiteLease</Link>
            <Link className={link} to="/#agreement-trust">Leases &amp; payments</Link>
            <a className={link} href={`mailto:${email}?subject=SuiteLease%20support`}>Get help</a>
            <a className={link} href={facebook} target="_blank" rel="noopener noreferrer">Facebook page</a>
          </nav>

          <div className="col-span-2 min-w-0 lg:col-span-1">
            <h2 className={heading}>Contact us</h2>
            <address className="flex flex-col not-italic">
              <a className={`${link} max-w-full`} href={`mailto:${email}`}>
                <FiMail aria-hidden="true" className={icon} />
                <span className="[overflow-wrap:anywhere]">{email}</span>
              </a>
              {import.meta.env.VITE_SUPPORT_PHONE?.trim() ? (
                <a className={link} href={`tel:${phone.replace(/[^+0-9]/g, "")}`}>
                  <FiPhone aria-hidden="true" className={icon} />{phone}
                </a>
              ) : (
                <span className="flex items-center gap-3 py-1.5"><FiPhone aria-hidden="true" className={icon} />{phone}</span>
              )}
              <span className="flex items-center gap-3 py-1.5"><FiMapPin aria-hidden="true" className={icon} />Gulshan, Dhaka, Bangladesh</span>
            </address>
            <p className="mt-3 text-xs text-white/65">Sunday–Thursday · 9 AM – 6 PM</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-white/15 py-5 text-xs">
          <p>© {new Date().getFullYear()} SuiteLease. All rights reserved.</p>
          <div className="flex items-center gap-5">
            {!loading && (user ? <Link className={link} to="/dashboard">Dashboard</Link> : (
              <>
                <Link className={link} to="/login">Log in</Link>
                <Link className={link} to="/register">Create account</Link>
              </>
            ))}
            <button type="button" className="flex min-h-10 cursor-pointer items-center gap-2 hover:text-white"
              onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}>
              Back to top <FiArrowUp aria-hidden="true" className={icon} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
