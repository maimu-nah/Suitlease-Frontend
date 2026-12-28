import { useEffect, useState } from "react";
import { FiArrowUpRight, FiCalendar, FiClock, FiMessageSquare } from "react-icons/fi";
import { Link } from "react-router";
import { api } from "../../api";
import useUserInfo from "../../hooks/useUserInfo";
import { viewingTime } from "./VisitActions";
import { SkeletonBlock, SkeletonStatus } from "../../Components/Skeleton";

type Entry = { _id: string; apartmentNo: string; unitId: string; demo: boolean; email: string };
type Visit = Entry & { start: string };
type Inbox = { upcoming: Visit[]; messages: (Entry & { message: string; updated?: string })[] };

export default function Visits({embedded=false,teamOnly=false}:{embedded?:boolean;teamOnly?:boolean}) {
  const { role } = useUserInfo();
  const [team, setTeam] = useState(teamOnly);
  const [data, setData] = useState<Inbox>();
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(undefined);
    setError("");
    api.get<Inbox>(team ? "/visits/team" : "/visits", { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setData(data); })
      .catch(() => { if (!controller.signal.aborted) setError("Could not load visits."); });
    return () => controller.abort();
  }, [team, refresh]);

  async function cancel(item: Visit) {
    setError("");
    setBusy(true);
    try {
      await api.delete("/apartments/" + item.unitId + "/visits", { data: { start: item.start } });
      setData(previous => previous && ({ ...previous, upcoming: previous.upcoming.filter(v => v._id !== item._id) }));
      setConfirm("");
    } catch {
      setError("Could not cancel this visit. Refresh to check its status.");
    } finally {
      setBusy(false);
    }
  }

  function listing(item: Entry) {
    return (
      <div className="min-w-0 wrap-anywhere">
        <Link className="font-heading font-bold underline-offset-4 hover:underline" to={"/apartment/" + item.unitId}>
          Apartment {item.apartmentNo} <FiArrowUpRight className="inline" aria-hidden />
        </Link>
        {item.demo && <span className="ml-2 text-xs font-medium">Demo</span>}
        {team && <a className="mt-1 block text-sm underline underline-offset-4" href={"mailto:" + item.email}>{item.email}</a>}
      </div>
    );
  }

  const Container = embedded ? "div" : "main";
  const panel = "min-w-0 overflow-hidden rounded-[1.35rem] border border-brand-navy/10 bg-white shadow-sm";
  const header = "flex items-center gap-3 px-5 py-5 font-heading text-lg font-bold";
  const count = "ml-auto rounded-full bg-brand-navy/5 px-3 py-1 text-sm tabular-nums";
  return (
    <Container className={"@container space-y-4 text-brand-navy " + (embedded ? "" : "mx-auto min-h-[65dvh] max-w-6xl px-5 py-12")}>
      {!embedded && <h1 className="text-3xl font-bold">{team ? "Property team inbox" : "My visits & questions"}</h1>}
      {!teamOnly && role === "admin" && (
        <button disabled={busy} className="font-medium text-brand-rust hover:underline"
          onClick={() => { setData(undefined); setConfirm(""); setTeam(!team); }}>
          {team ? "My visits" : "Team inbox"}
        </button>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-brand-peach p-4 text-sm text-brand-rust">
          {error} <button className="font-semibold underline" onClick={() => { setConfirm(""); setRefresh(n => n + 1); }}>Refresh</button>
        </p>
      )}
      {!data && !error && (
        <SkeletonStatus label="Loading visits…" className={"grid items-start gap-5 " + (embedded ? "@3xl:grid-cols-[1.15fr_1fr]" : "lg:grid-cols-[1.15fr_1fr]")}>
          {[0, 1].map((i) => (
            <div key={i} className="overflow-hidden rounded-[1.35rem] border border-brand-navy/10 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <SkeletonBlock className="size-5 rounded-md" />
                <SkeletonBlock className="h-5 w-36" />
                <SkeletonBlock className="ml-auto h-7 w-10 rounded-full" />
              </div>
              <div className="mt-5 space-y-3">
                {[0, 1].map((j) => (
                  <div key={j} className="rounded-2xl border border-brand-line p-5">
                    <SkeletonBlock className="h-4 w-40 max-w-full" />
                    <SkeletonBlock className="mt-3 h-3 w-56 max-w-full" />
                    <SkeletonBlock className="mt-5 h-9 w-32 rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </SkeletonStatus>
      )}
      {data && (
        <div className="grid items-start gap-5 @3xl:grid-cols-[1.15fr_1fr]">
          <section className={panel}>
            <h2 className={header}>
              <FiCalendar className="text-brand-rust" aria-hidden /> Upcoming visits
              <span className={count}>{data.upcoming.length}</span>
            </h2>
            <div className="space-y-3 px-4 pb-4">
              {!data.upcoming.length && (
                <div className="relative isolate overflow-hidden rounded-2xl bg-brand-navy p-6 text-white">
                  <FiCalendar aria-hidden className="absolute -right-5 -bottom-6 -z-10 size-40 rotate-12 text-white/10" />
                  <h3 className="text-xl font-bold">No visits booked</h3>
                  <p className="mt-2 max-w-xs text-sm leading-6 text-white/80">
                    {team ? "New bookings will appear here in date order." : "Open an apartment listing and choose a viewing time that works for you."}
                  </p>
                  {!team && (
                    <Link to="/apartments" className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-brand-navy hover:bg-brand-peach">
                      Find an apartment <FiArrowUpRight aria-hidden />
                    </Link>
                  )}
                </div>
              )}
              {data.upcoming.map((item, index) => (
                <article key={item._id} className={"rounded-2xl p-5 " + (index === 0 ? "bg-brand-navy text-white" : "border border-brand-line")}>
                  {index === 0 && <p className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest">
                    <span className="size-2 rounded-full bg-brand-orange" /> Next visit
                  </p>}
                  {listing(item)}
                  <time dateTime={item.start} className="mt-2 flex items-center gap-2 text-sm leading-6">
                    <FiClock className="shrink-0" aria-hidden /> {viewingTime(item.start)}
                  </time>
                  {!team && (
                    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-current/15 pt-4 text-sm">
                      {confirm === item._id ? (
                        <>
                          <button disabled={busy} className="rounded-full bg-brand-peach px-4 py-2 font-medium text-brand-rust" onClick={() => cancel(item)}>
                            {busy ? "Cancelling…" : "Confirm cancellation"}
                          </button>
                          <button disabled={busy} className="p-2 hover:underline" onClick={() => setConfirm("")}>Keep visit</button>
                        </>
                      ) : (
                        <>
                          <Link className={"rounded-full px-4 py-2 font-medium " + (index === 0 ? "bg-white text-brand-navy hover:bg-brand-peach" : "bg-brand-navy text-white")} to={"/apartment/" + item.unitId}>View apartment</Link>
                          <button disabled={busy} className="ml-auto py-2 underline-offset-4 hover:underline" onClick={() => setConfirm(item._id)}>Cancel visit</button>
                        </>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
          <section className={panel}>
            <h2 className={header}>
              <FiMessageSquare className="text-brand-rust" aria-hidden /> Recent questions
              <span className={count}>{data.messages.length}</span>
            </h2>
            {!data.messages.length && (
              <div className="mx-4 mb-4 rounded-2xl bg-brand-ivory px-5 py-6 text-center">
                <FiMessageSquare aria-hidden className="mx-auto mb-3 size-11 rounded-2xl bg-brand-peach p-3 text-brand-rust" />
                <h3 className="font-bold">No questions yet</h3>
                <p className="mx-auto mt-1 max-w-xs text-sm leading-6 text-brand-muted">
                  {team ? "Questions from renters will appear here." : "Ask about parking, move-in dates or lease terms from an apartment listing."}
                </p>
              </div>
            )}
            {data.messages.map(item => (
              <article key={item._id} className="border-t border-brand-line p-5">
                {listing(item)}
                {item.updated && <time className="mt-1 block text-xs text-brand-muted" dateTime={item.updated}>
                  {team ? "Received" : "Sent"} {new Date(item.updated).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "Asia/Dhaka" })}
                </time>}
                <p className="mt-3 rounded-2xl rounded-tl-sm bg-brand-navy/5 p-4 text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{item.message}</p>
              </article>
            ))}
          </section>
        </div>
      )}
    </Container>
  );
}
