import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { isAxiosError } from "axios";
import { FiCalendar, FiMessageSquare, FiX } from "react-icons/fi";
import useAuth from "../../hooks/useAuth";
import { api } from "../../api";
import type { Listing } from "./LeasePanel";

const button = "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-brand-line px-3 py-2 text-sm font-semibold hover:border-brand-rust hover:text-brand-rust";
const zone = "Asia/Dhaka";
const date = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: zone });
const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone });
export function viewingTime(start: string) {
  return date.format(new Date(start)) + " · " + time.format(new Date(start)) + " Dhaka time";
}

function RequestForm({ unit, visit }: { unit: Listing; visit: boolean }) {
  const [slots, setSlots] = useState<string[]>();
  const [day, setDay] = useState("");
  const [start, setStart] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const path = "/apartments/" + unit._id + (visit ? "/visits" : "/questions");
  const days = [...new Set(slots?.map(slot => slot.slice(0, 10)))];

  useEffect(() => {
    if (!visit) return;
    const controller = new AbortController();
    api.get<string[]>(path, { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      setSlots(data);
      setDay(data[0]?.slice(0, 10) ?? "");
    }).catch(() => {
      if (!controller.signal.aborted) setError("Could not load viewing times.");
    });
    return () => controller.abort();
  }, [path, refresh, visit]);

  if (sent) return (
    <div role="status" className="space-y-4">
      <p>{visit ? "Visit booked for " + viewingTime(start) + "." : "Your question is in the property team’s inbox."}</p>
      <Link className={button} to="/visits">My visits &amp; questions</Link>
    </div>
  );

  return (
    <form className="space-y-4" onSubmit={async event => {
      event.preventDefault();
      if (busy) return;
      const message = new FormData(event.currentTarget).get("message");
      setBusy(true);
      setError("");
      try {
        await api.post(path, visit ? { start } : { message });
        setSent(true);
      } catch (e) {
        setError((isAxiosError(e) && e.response?.data?.message) || "Could not save your request. Please try again.");
      } finally {
        setBusy(false);
      }
    }}>
      {visit ? (
        <>
          <p className="text-sm text-brand-muted">30 minutes · Dhaka time (UTC+6)</p>
          {slots?.length ? <>
            <label className="block text-sm font-medium">Viewing date
              <select className="mt-2 block w-full rounded-xl border border-brand-line bg-white p-3" disabled={busy}
                value={day} onChange={event => { setDay(event.target.value); setStart(""); }}>
                {days.map(d => <option key={d} value={d}>{date.format(new Date(d))}</option>)}
              </select>
            </label>
            <fieldset disabled={busy} className="grid grid-cols-2 gap-2">
              <legend className="mb-2 text-sm font-medium">Choose a time</legend>
              {slots.filter(s => s.startsWith(day)).map(s => (
                <label key={s} className="cursor-pointer rounded-lg border border-brand-line p-3 text-center text-sm has-checked:bg-brand-peach has-focus-visible:ring-2">
                  <input type="radio" name="time" className="sr-only" required checked={start === s} onChange={() => setStart(s)} />
                  {time.format(new Date(s))}
                </label>
              ))}
            </fieldset>
          </> : <p>{slots ? "No open times in the next two weeks." : !error && "Checking open times…"}</p>}
        </>
      ) : (
        <label className="block text-sm">Ask the property team about this apartment. A new question replaces your previous one for this unit.
          <textarea name="message" minLength={5} maxLength={600} required rows={4} placeholder="What would you like to know?"
            className="mt-4 block w-full rounded-xl border border-brand-line p-3" />
        </label>
      )}
      {error && <p role="alert" className="text-sm text-brand-rust">{error}</p>}
      {visit && error && <button type="button" className={button} onClick={() => {
        setSlots(undefined); setStart(""); setError(""); setRefresh(n => n + 1);
      }}>Refresh times</button>}
      <button type="submit" disabled={busy || (visit && !start)}
        className="w-full cursor-pointer rounded-xl bg-brand-navy p-3 text-white disabled:opacity-50">
        {busy ? "Saving…" : visit ? "Confirm visit" : "Send question"}
      </button>
      {visit && <Link to="/visits" className="block text-center text-sm underline">My visits</Link>}
    </form>
  );
}

export default function VisitActions({ unit, search }: { unit: Listing; search: string }) {
  const { user } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"visit" | "question">();
  const visit = mode === "visit";
  function open(next: "visit" | "question") {
    setMode(next);
    dialog.current?.showModal();
  }
  return (
    <div className="mt-4 space-y-2">
      {(unit.sampleSet === "suitlease-demo-30-v1" || unit.viewingsEnabled) &&
        <button type="button" className={button} onClick={() => open("visit")}><FiCalendar /> Schedule a visit</button>}
      <button type="button" className={button + " border-transparent"} onClick={() => open("question")}><FiMessageSquare /> Contact property team</button>
      <dialog ref={dialog} onClose={() => setMode(undefined)} aria-labelledby="request-title"
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,28rem)] overflow-y-auto rounded-3xl bg-white p-6 text-brand-navy backdrop:bg-brand-ink/60">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="request-title" className="text-xl font-bold">{visit ? "Schedule a visit" : "Contact property team"}</h2>
          <button type="button" className="grid size-10 cursor-pointer place-items-center" aria-label="Close" onClick={() => dialog.current?.close()}><FiX /></button>
        </div>
        <p className="mb-4 text-sm">Apartment {unit.apartmentNo}{unit.sampleSet && " · Demo only. No real tour or owner contact."}</p>
        {mode && (user ? <RequestForm unit={unit} visit={visit} /> :
          <Link className={button} to="/login" state={{ apartmentReturn: { id: unit._id, search } }}>{visit ? "Log in to schedule" : "Log in to contact"}</Link>)}
      </dialog>
    </div>
  );
}
