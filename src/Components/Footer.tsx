import { Link } from "react-router";
import { FiArrowUp, FiClock, FiMail, FiMapPin } from "react-icons/fi";
import useAuth from "../hooks/useAuth";
import BrandLogo from "./BrandLogo";

const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL?.trim() || "hello@suitlease.example";
const heading = "mb-3 font-heading text-base font-bold text-brand-navy";
const link = "block w-fit py-1.5 transition-colors hover:text-brand-rust hover:underline underline-offset-4";

export default function Footer() {
  const { user, loading } = useAuth();

  return (
    <footer className="border-t border-brand-line bg-brand-ivory text-sm text-brand-muted">
      <div className="mx-auto grid max-w-[1580px] grid-cols-2 gap-x-5 gap-y-8 px-[5%] py-10 lg:grid-cols-[1.6fr_1fr_1fr_1.25fr] lg:gap-10 lg:py-14">
        <div className="col-span-2 lg:col-span-1">
          <Link to="/" aria-label="SuiteLease home" className="block w-fit">
            <BrandLogo />
          </Link>
          <p className="mt-3 max-w-72 leading-6">
            Find an apartment, sign your lease and manage rent in one place.
          </p>
        </div>

        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className={heading}>Explore</h2>
          <Link className={link} to="/apartments">Apartments</Link>
          <Link className={link} to="/#how-it-works">How it works</Link>
          <Link className={link} to="/#for-owners">For owners</Link>
        </nav>

        <nav aria-labelledby="footer-links">
          <h2 id="footer-links" className={heading}>Quick links</h2>
          <Link className={link} to="/about">About SuiteLease</Link>
          {!loading && (user ? (
            <>
              <Link className={link} to="/agreements">My agreements</Link>
              <Link className={link} to="/payments">Payments</Link>
            </>
          ) : (
            <>
              <Link className={link} to="/login">Log in</Link>
              <Link className={link} to="/register">Create account</Link>
            </>
          ))}
        </nav>

        <div className="col-span-2 min-w-0 lg:col-span-1">
          <h2 className={heading}>Contact us</h2>
          <address className="grid grid-cols-[auto_1fr] items-center gap-3 py-1.5 not-italic">
            <FiMail aria-hidden="true" className="text-brand-rust" size={16} />
            <a href={`mailto:${supportEmail}`} className="w-fit [overflow-wrap:anywhere] underline-offset-4 hover:text-brand-rust hover:underline">
              {supportEmail}
            </a>
            <FiMapPin aria-hidden="true" className="text-brand-rust" size={16} />
            <span>Gulshan, Dhaka, Bangladesh</span>
            <FiClock aria-hidden="true" className="text-brand-rust" size={16} />
            <span>Sun–Thu, 9 AM – 6 PM</span>
          </address>
        </div>
      </div>

      <div className="bg-brand-navy text-brand-ivory">
        <div className="mx-auto flex max-w-[1580px] items-center justify-between gap-5 px-[5%] py-2 text-xs">
          <p>© {new Date().getFullYear()} SuiteLease. All rights reserved.</p>
          <button type="button" aria-label="Back to top"
            className="group flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 hover:text-brand-peach"
            onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}>
            <span className="hidden sm:inline">Back to top</span>
            <FiArrowUp aria-hidden="true" size={17} className="text-brand-orange motion-safe:transition-transform motion-safe:group-hover:-translate-y-1" />
          </button>
        </div>
      </div>
    </footer>
  );
}
