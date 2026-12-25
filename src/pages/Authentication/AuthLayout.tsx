import type { ReactNode } from "react";
import { Link } from "react-router";
import BrandLogo from "../../Components/BrandLogo";
import signupSplit from "../../assets/signupsplit.jpeg";
import loginSplit from "../../assets/loginsplit.jpeg";
import { auth } from "../../Firebase/firebase.config";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  signup?: boolean;
  children: ReactNode;
}

export default function AuthLayout({ title, subtitle, signup = false, children }: AuthLayoutProps) {
  return (
    <main className={`grid h-dvh grid-rows-1 overflow-clip bg-brand-ivory text-brand-navy lg:grid-cols-2 ${signup ? "fixed inset-0" : ""}`}>
      <div className="flex h-full min-h-0 min-w-0 flex-col overflow-x-hidden overflow-y-auto overscroll-y-none px-6 py-4 [scrollbar-width:none] sm:px-12 [&::-webkit-scrollbar]:hidden">
        <section aria-labelledby="auth-title" className="m-auto w-full max-w-md shrink-0 [--gap:clamp(0.5rem,calc(10dvh_-_3.25rem),2rem)]">
          <Link to="/" aria-label="SuiteLease home" className="mb-[var(--gap)] block w-fit"><BrandLogo /></Link>
          <h1 id="auth-title" className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            {title}{!signup && <span className="text-brand-rust">.</span>}
          </h1>
          <p className="mt-2 mb-[var(--gap)] text-brand-muted">{subtitle}</p>

          {!auth && <p role="status" className="mb-5 rounded-xl bg-brand-peach p-4 text-sm">Sign-in and registration are unavailable until Firebase is configured.</p>}
          {children}
        </section>
      </div>
      <aside className={`relative hidden h-dvh min-w-0 overflow-clip lg:block ${signup ? "lg:order-first" : ""}`}>
        {signup ? (
          <img src={signupSplit} width={2048} height={2048}
            alt="A home you love. An agreement you trust."
            className="absolute inset-0 size-full object-cover object-bottom-left" />
        ) : (
          <img src={loginSplit} width={1728} height={2304}
            alt="Everything in one place — track your active lease, rent receipts and property updates securely."
            className="absolute inset-0 size-full object-cover object-bottom-left saturate-90" />
        )}
      </aside>
    </main>
  );
}
