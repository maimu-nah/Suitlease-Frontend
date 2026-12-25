import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../../api";
import useUserInfo from "../../hooks/useUserInfo";
import { viewingTime } from "./VisitActions";

type Entry = { _id: string; apartmentNo: string; unitId: string; demo: boolean; email: string };
type Visit = Entry & { start: string };
type Inbox = { upcoming: Visit[]; messages: (Entry & { message: string })[] };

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
    setBusy(true);
    try {
      await api.delete("/apartments/" + item.unitId + "/visits", { data: { start: item.start } });
      setRefresh(n => n + 1);
      setConfirm("");
    } catch {
      setError("Could not cancel this visit. Refresh to check its status.");
    } finally {
      setBusy(false);
    }
  }

  function listing(item: Entry) {
    return <div className="mb-2">
      <Link className="font-semibold underline underline-offset-4" to={"/apartment/" + item.unitId}>Apartment {item.apartmentNo}</Link>
      {item.demo && <span className="ml-3 text-xs text-brand-rust">Demo</span>}
      {team && <a className="mt-2 block text-sm text-brand-muted" href={"mailto:" + item.email}>{item.email}</a>}
    </div>;
  }

  return (
    <main className={embedded ? "rounded-2xl border border-brand-line bg-white px-6 pb-6 pt-1" : "mx-auto min-h-[65dvh] max-w-4xl px-5 py-12 text-brand-navy"}>
      {!embedded && <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{team ? "Property team inbox" : "My visits & questions"}</h1>}
      {!teamOnly && role === "admin" && <button className="mt-4 cursor-pointer underline" onClick={() => setTeam(!team)}>{team ? "My visits" : "Team inbox"}</button>}
      {error && <p className="mt-6" role="alert">{error} <button className="cursor-pointer underline" onClick={() => setRefresh(n => n + 1)}>Refresh</button></p>}
      {!data && !error && <p role="status">Loading visits…</p>}
      {data && <>
        <h2 className="mt-10 mb-4 text-xl font-semibold">Upcoming visits</h2>
        {!data.upcoming.length && <p>No visits booked. <Link to="/apartments" className="underline">Browse apartments</Link></p>}
        {data.upcoming.map(item => <article key={item._id} className="mb-3 rounded-xl border border-brand-line p-5">
          {listing(item)}
          <p>{viewingTime(item.start)}</p>
          {!team && <div className="mt-3 flex gap-4 text-sm">
            {confirm === item._id ? <>
              <button disabled={busy} className="cursor-pointer text-brand-rust" onClick={() => cancel(item)}>Confirm cancellation</button>
              <button disabled={busy} className="cursor-pointer underline" onClick={() => setConfirm("")}>Keep visit</button>
            </> : <button className="cursor-pointer underline" onClick={() => setConfirm(item._id)}>Cancel visit</button>}
          </div>}
        </article>)}
        <h2 className="mt-10 mb-4 text-xl font-semibold">Recent questions</h2>
        {!data.messages.length && <p>No questions yet.</p>}
        {data.messages.map(item => <article key={item._id} className="mb-3 rounded-xl border border-brand-line p-5">
          {listing(item)}<p className="whitespace-pre-wrap break-words">{item.message}</p>
        </article>)}
      </>}
    </main>
  );
}
