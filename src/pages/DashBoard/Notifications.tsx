import { useState } from "react";
import { Link } from "react-router";
import { FiArrowLeft, FiBell, FiInbox, FiVolume2 } from "react-icons/fi";
import AccountUpdates from "./AccountUpdates";
import Announcement from "./Announcement";
import BrandLogo from "../../Components/BrandLogo";

const filters = [
  ["all", "All updates", FiInbox],
  ["unread", "Unread", FiBell],
  ["announcements", "Announcements", FiVolume2],
] as const;

export default function Notifications() {
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  return (
    <main className="min-h-dvh bg-brand-ivory text-brand-navy">
      <header className="border-b border-brand-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link to="/" aria-label="SuiteLease home">
            <BrandLogo />
          </Link>
          <Link
            className="inline-flex items-center gap-2 rounded-full border border-brand-line px-4 py-2.5 text-sm font-semibold hover:border-brand-rust hover:text-brand-rust"
            to="/dashboard"
          >
            <FiArrowLeft aria-hidden /> Dashboard
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-8 sm:py-10">
        <section className="relative isolate overflow-hidden rounded-3xl bg-brand-navy bg-[radial-gradient(ellipse_at_top_right,#355786,transparent_75%)] px-6 py-8 text-white sm:px-10 sm:py-10">
          <span
            className="absolute -right-10 -top-24 -z-10 size-80 rounded-full border border-white/15 ring-[36px] ring-white/5"
            aria-hidden
          />
          <FiBell
            className="mb-4 size-11 rounded-2xl bg-white/10 p-3 text-brand-orange"
            aria-hidden
          />
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Notifications
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-6 text-white/80">
            Stay up to date with your agreements, listings, payments, and
            SuiteLease announcements.
          </p>
        </section>
        <div className="grid items-start gap-5 md:grid-cols-[13rem_minmax(0,1fr)]">
          <nav
            aria-label="Notification filters"
            className="flex flex-wrap gap-1 rounded-2xl border border-brand-line bg-white p-2 md:sticky md:top-6 md:flex-col"
          >
            {filters.map(([id, label, Icon]) => (
              <button
                key={id}
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium hover:bg-brand-peach aria-pressed:bg-brand-navy aria-pressed:text-white"
              >
                <Icon className="shrink-0" aria-hidden /> {label}
              </button>
            ))}
          </nav>
          <div className="min-w-0 space-y-6 rounded-3xl border border-brand-line bg-white p-4 shadow-sm sm:p-7">
            <div hidden={filter === "announcements"}>
              <AccountUpdates unreadOnly={filter === "unread"} />
            </div>
            {filter !== "unread" && (
              <section className="space-y-4">
                <h2 className="flex items-center gap-3 text-xl font-bold">
                  <FiVolume2
                    className="size-9 rounded-xl bg-brand-peach p-2 text-brand-rust"
                    aria-hidden
                  />{" "}
                  Announcements
                </h2>
                <Announcement />
              </section>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
