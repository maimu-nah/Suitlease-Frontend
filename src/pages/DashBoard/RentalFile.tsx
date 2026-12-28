import { lazy, Suspense, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { api } from "../../api";
import { FiCheckCircle, FiClock, FiChevronDown, FiFileText } from "react-icons/fi";
const Checkout = lazy(() => import("./MakePayment"));
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const usd = (value: number) => money.format(value);
const date = (v: string) =>
  new Date(v).toLocaleDateString("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
const primary =
  "rounded-xl bg-brand-navy px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
const secondary =
  "rounded-xl border border-brand-line bg-white px-4 py-2.5 text-sm font-medium hover:border-brand-navy";
const input =
  "mt-1.5 w-full rounded-lg border border-brand-line bg-white p-2.5 font-normal";
type Signature = { name: string; email: string; date: string };
type Contract = {
  version: string;
  owner: Signature;
  tenant?: Signature;
  address: string;
  start: string;
  endsAt: string;
  dueDay: number;
  deposit: number;
  utilities: string;
  maintenance: string;
  termination: string;
  conditions: string;
  tenantName: string;
  tenantEmail: string;
};
type Application = {
  fullName: string;
  address: string;
  phone: string;
  occupation: string;
  income: number;
  employer: string;
  occupants: number;
  start: string;
  months: number;
  emergencyName: string;
  emergencyPhone: string;
  relationship: string;
  documents: string[];
  expiresAt?: string;
};
type Bill = {
  invoiceId: string;
  month: string;
  amount: number;
  state: string;
  dueOn: string;
  received?: string;
};
type Rental = {
  _id: string;
  status: string;
  accepted?: boolean;
  endsAt?: string;
  apartmentNo: string | number;
  rent: number;
  application?: Application;
  contract?: Contract;
  ledger: Bill[];
  deposit?: {
    amount: number;
    status: string;
    receivedAt: string;
    version: string;
    inspection?: string;
    refund?: number;
    refundId?: string;
    refundState?: string;
    deductions?: { reason: string; amount: number }[];
  };
  events?: {
    requestId?: string;
    photo?: string;
    assignee?: string;
    state?: "Open" | "Scheduled" | "Resolved";
    date: string;
    actor?: string;
    action: string;
    text?: string;
  }[];
  termHistory?: { decision: string; endsAt: string; decidedAt: string }[];
};
async function maintenancePhoto(file: File) {
  if (file.size > 12_000_000) throw Error("Choose a photo under 12 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 420 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error("Photo processing unavailable.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.65, 0.45, 0.25]) {
      const photo = canvas.toDataURL("image/jpeg", quality);
      if (photo.length <= 23000) return photo;
    }
    throw Error("Choose a smaller photo.");
  } finally {
    bitmap.close();
  }
}
type Send = (body: Record<string, unknown>) => Promise<void>;
function printCopy(text: string) {
  const page = window.open("", "_blank");
  if (!page) return window.alert("Allow pop-ups to print this document.");
  page.opener = null;
  page.document.title = "SuiteLease";
  const copy = page.document.createElement("div");
  copy.style.cssText =
    "white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.7 Arial;color:#0f2448;margin:40px";
  copy.textContent = text;
  page.document.body.appendChild(copy);
  page.print();
}
function Agreement({
  file,
  owner,
  send,
}: {
  file: Rental;
  owner: boolean;
  send: Send;
}) {
  const c = file.contract!;
  const lines = [
    "SuiteLease   /   Rental agreement",
    "Agreement " + file._id,
    "Version " + c.version,
    "Apartment " + file.apartmentNo + "   /   " + c.address,
    "Tenant: " + c.tenantName + " (" + c.tenantEmail + ")",
    "First day: " +
      c.start +
      "   /   Last day: " +
      date(new Date(+new Date(c.endsAt) - 1).toISOString()) +
      " UTC",
    "Monthly rent: " +
      usd(file.rent) +
      "   /   Security deposit: " +
      usd(c.deposit),
    "Full calendar months, including the first partial month. First payment at signing. Subsequent rent due on day " +
      c.dueDay +
      ".",
    "Utilities: " + c.utilities,
    "Maintenance: " + c.maintenance,
    "Termination: " + c.termination,
    "Other terms: " + c.conditions,
    ...[c.owner, c.tenant].map(
      (s, i) =>
        (i ? "Tenant" : "Owner") +
        " signature: " +
        (s ? s.name + " (" + s.email + ") " + s.date : "Awaiting signature"),
    ),
    ...(file.termHistory || [])
      .filter((t) => t.decision === "accept")
      .map(
        (t) =>
          "Extension accepted " +
          t.decidedAt +
          " through " +
          date(new Date(+new Date(t.endsAt) - 1).toISOString()),
      ),
    "Status: " +
      (file.accepted
        ? "Active"
        : file.status === "checked"
          ? "Closed"
          : file.status),
  ];
  const status = file.accepted
    ? { label: "Active", tone: "bg-emerald-50 text-emerald-800", Icon: FiCheckCircle }
    : file.status === "checked"
      ? { label: "Closed", tone: "bg-brand-navy/5 text-brand-muted", Icon: FiCheckCircle }
      : file.status === "signed"
        ? { label: "Signed", tone: "bg-emerald-50 text-emerald-800", Icon: FiCheckCircle }
        : { label: "Offer sent", tone: "bg-brand-peach text-brand-rust", Icon: FiClock };
  const lastDay = date(new Date(+new Date(c.endsAt) - 1).toISOString());
  const fmtDay = (v: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) ? date(v + "T00:00:00Z") : v;
  const terms = [
    ["Utilities", c.utilities],
    ["Maintenance", c.maintenance],
    ["Termination & notice", c.termination],
    ["Other terms & deposit return", c.conditions],
  ] as const;
  return (
    <section className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-brand-line bg-white">
        <div className="flex flex-col items-center gap-4 border-b border-brand-line bg-brand-ivory/60 px-5 py-6 text-center sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[.16em] text-brand-muted uppercase">
              SuiteLease
            </p>
            <h4 className="mt-2 font-heading text-xl font-bold text-brand-navy sm:text-2xl">
              Rental agreement
            </h4>
            <p className="mt-2 text-sm text-brand-muted wrap-anywhere">
              Apartment {file.apartmentNo} <span aria-hidden>·</span> {c.address}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full border border-brand-line bg-white px-3 py-1 text-xs font-semibold text-brand-navy">
              Version {c.version}
            </span>
            <span
              className={
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold " +
                status.tone
              }
            >
              <status.Icon aria-hidden className="size-3.5" />
              {status.label}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-px bg-brand-line sm:grid-cols-2">
          {[
            ["Monthly rent", usd(file.rent)],
            ["Security deposit", usd(c.deposit)],
            ["Lease term", fmtDay(c.start) + " → " + lastDay + " (UTC)"],
            ["Payment due", "Day " + c.dueDay + " monthly"],
          ].map(([label, value]) => (
            <div key={label} className="bg-white px-5 py-4 sm:px-6">
              <p className="text-xs font-medium tracking-wide text-brand-muted uppercase">
                {label}
              </p>
              <p className="mt-1.5 text-sm font-semibold text-brand-navy wrap-anywhere">
                {value}
              </p>
            </div>
          ))}
        </div>
        <p className="border-t border-brand-line bg-white px-5 py-3 text-xs leading-relaxed text-brand-muted sm:px-6">
          Full calendar months, including the first partial month. First payment is due at signing.
        </p>

        <div className="divide-y divide-brand-line border-t border-brand-line">
          {terms.map(([label, value]) => (
            <div
              key={label}
              className="flex flex-col gap-2 bg-white px-5 py-4 sm:flex-row sm:items-start sm:gap-8 sm:px-6"
            >
              <p className="text-xs font-medium tracking-wide text-brand-muted uppercase sm:w-56 sm:shrink-0">
                {label}
              </p>
              <p className="min-w-0 flex-1 text-sm leading-relaxed text-brand-navy wrap-anywhere sm:text-right">
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className="border-t border-brand-line px-5 py-5 sm:px-6">
          <p className="text-xs font-medium tracking-wide text-brand-muted uppercase">
            Signatures
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {[
              { role: "Owner", sig: c.owner, fallback: "Owner" },
              { role: "Tenant", sig: c.tenant, fallback: c.tenantName },
            ].map(({ role, sig, fallback }) => (
              <div
                key={role}
                className={
                  "rounded-xl border p-4 " +
                  (sig
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-brand-line bg-brand-ivory/50")
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-brand-navy">{role}</p>
                  {sig ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
                      <FiCheckCircle aria-hidden /> Signed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-rust">
                      <FiClock aria-hidden /> Awaiting signature
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm font-medium text-brand-navy wrap-anywhere">
                  {sig?.name || fallback}
                </p>
                <p className="text-sm text-brand-muted wrap-anywhere">
                  {sig?.email || c.tenantEmail}
                </p>
                <p className="mt-2 text-xs text-brand-muted">
                  {sig ? "Signed " + sig.date : "Not signed yet"}
                </p>
              </div>
            ))}
          </div>
        </div>

        {file.termHistory?.some((t) => t.decision === "accept") && (
          <div className="border-t border-brand-line px-5 py-4 text-sm text-brand-muted sm:px-6">
            {file.termHistory
              .filter((t) => t.decision === "accept")
              .map((t, i) => (
                <p key={i}>
                  Extension accepted {t.decidedAt} through{" "}
                  {date(new Date(+new Date(t.endsAt) - 1).toISOString())}
                </p>
              ))}
          </div>
        )}

        <div className="flex flex-col items-center gap-4 border-t border-brand-line bg-brand-ivory/40 px-5 py-5 text-center sm:px-6">
          <div className="min-w-0 space-y-1 text-xs text-brand-muted">
            <p className="wrap-anywhere">
              <span className="font-medium text-brand-navy">Agreement ID</span>{" "}
              <span className="font-mono select-all">{file._id}</span>
            </p>
            <p className="wrap-anywhere">
              <span className="font-medium text-brand-navy">Tenant</span> {c.tenantName} ({c.tenantEmail})
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className={secondary}
              onClick={() => printCopy(lines.join("\n\n"))}
            >
              Print / Save PDF
            </button>
            {file.status === "offered" && owner && (
              <button
                type="button"
                className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-medium text-rose-800 hover:bg-rose-50"
                onClick={() => send({ action: "withdraw", version: c.version })}
              >
                Withdraw offer
              </button>
            )}
          </div>
        </div>
      </div>

      {file.status === "offered" && !owner && (
        <form
          className="space-y-4 rounded-2xl border border-brand-orange/20 bg-brand-peach/40 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void send({
              action: "sign",
              version: c.version,
              signature: new FormData(e.currentTarget).get("signature"),
              consent: true,
            });
          }}
        >
          <div>
            <h5 className="font-heading text-base font-bold text-brand-navy">Sign this agreement</h5>
            <p className="mt-1 text-sm text-brand-muted">
              Review the terms above, then type your full legal name to sign.
            </p>
          </div>
          <label className="block text-sm font-medium text-brand-navy">
            Type your full name to sign
            <input
              className={input}
              name="signature"
              autoComplete="off"
              placeholder={c.tenantName}
              required
            />
          </label>
          <label className="flex items-start gap-2 text-sm text-brand-navy">
            <input type="checkbox" required className="mt-1" />I accept this version and the
            payment terms above.
          </label>
          <div className="flex flex-wrap gap-2">
            <button className={primary}>Sign agreement</button>
            <button
              type="button"
              className={secondary}
              onClick={() => send({ action: "decline", version: c.version })}
            >
              Decline offer
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
function Applicant({
  id,
  a,
  owner,
  send,
}: {
  id: string;
  a: Application;
  owner: boolean;
  send: Send;
}) {
  const [issue, setIssue] = useState("");
  if (
    !Array.isArray(a.documents) ||
    !a.expiresAt ||
    Date.parse(a.expiresAt) <= Date.now()
  )
    return (
      <p>
        Documents required. The applicant can resubmit from the apartment
        listing.
      </p>
    );
  return (
    <>
      <h4 className="font-heading text-lg font-bold">Rental application</h4>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Contact", a.fullName + " / " + a.phone],
          ["Address", a.address],
          ["Employment", a.occupation + " / " + a.employer],
          ["Monthly income", usd(a.income)],
          ["Requested term", a.start + " / " + a.months + " billing months"],
          ["Occupants", a.occupants],
          [
            "Emergency contact",
            a.emergencyName + " (" + a.relationship + ") / " + a.emergencyPhone,
          ],
        ].map(([k, v]) => (
          <div key={k}>
            <p className="text-xs text-brand-muted">{k}</p>
            <strong className="wrap-anywhere">{v}</strong>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {a.documents.map((kind) => (
          <button
            key={kind}
            type="button"
            className={secondary}
            onClick={async () => {
              try {
                const response = await api.get<Blob>(
                  "/" +
                    (owner ? "owner" : "tenant") +
                    "/rentals/" +
                    id +
                    "/documents/" +
                    kind,
                  { responseType: "blob" },
                );
                const url = URL.createObjectURL(response.data);
                const link = document.createElement("a");
                link.href = url;
                link.download =
                  kind +
                  (response.data.type === "application/pdf" ? ".pdf" : ".webp");
                link.click();
                window.setTimeout(() => URL.revokeObjectURL(url), 30000);
              } catch {
                setIssue(
                  "Document unavailable. Refresh the application or check the review deadline.",
                );
              }
            }}
          >
            Download {kind} document
          </button>
        ))}
        {issue && <p role="alert">{issue}</p>}
      </div>
      {owner && (
        <form
          className="space-y-4 border-t border-brand-line pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            const v = Object.fromEntries(new FormData(e.currentTarget));
            void send({
              ...v,
              action: "offer",
              reviewed: true,
              dueDay: Number(v.dueDay),
              deposit: Number(v.deposit),
            });
          }}
        >
          <h4 className="font-heading text-lg font-bold">
            Prepare and sign an offer
          </h4>
          <p>
            Full rent applies to the first calendar month, even for a partial
            month. The first payment includes the deposit. Dates use UTC.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Deposit (USD)
              <input
                name="deposit"
                type="number"
                min="0"
                max="1000000"
                step=".01"
                required
                className={input}
              />
            </label>
            <label>
              Monthly due day
              <input
                name="dueDay"
                type="number"
                min="1"
                max="28"
                defaultValue={5}
                required
                className={input}
              />
            </label>
            {Object.entries({
              address: "Property address",
              utilities: "Utility responsibilities",
              maintenance: "Maintenance responsibilities",
              termination: "Termination and notice",
              conditions: "Other terms and deposit return",
              signature: "Owner signature (full name)",
            }).map(([name, title]) => (
              <label key={name}>
                {title}
                <input
                  name={name}
                  className={input}
                  required
                  minLength={2}
                  maxLength={name === "signature" ? 100 : 800}
                />
              </label>
            ))}
          </div>
          <label className="flex items-start gap-2">
            <input type="checkbox" required />I reviewed the submitted documents
            and sign these terms.
          </label>
          <button className={primary}>Sign &amp; send offer</button>
        </form>
      )}
    </>
  );
}
function Ledger({
  file,
  owner,
  reload,
}: {
  file: Rental;
  owner: boolean;
  reload: () => void;
}) {
  const [invoice, setInvoice] = useState("");
  const initial = file.status === "signed";
  const rows = initial ? file.ledger.slice(0, 1) : file.ledger;
  const balance =
    rows
      .filter((r) => ["Due", "Overdue"].includes(r.state))
      .reduce((n, r) => n + Math.round(r.amount * 100), 0) / 100;
  return (
    <section className="space-y-3">
      <div className="rounded-xl bg-brand-navy p-5 text-white">
        <p>{initial ? "First rent and deposit" : "Outstanding rent"}</p>
        <p className="mt-1 font-heading text-2xl font-bold">
          {usd(initial ? file.rent + file.contract!.deposit : balance)}
        </p>
      </div>
      <div className="max-h-96 overflow-auto rounded-xl border border-brand-line bg-white">
        {rows.map((r) => (
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-line p-3"
            key={r.invoiceId}
          >
            <span>
              <strong>{r.month}</strong>
              <small className="block text-brand-muted">
                {initial ? "Due at signing" : "Due " + r.dueOn}
              </small>
            </span>
            <strong>{usd(r.amount)}</strong>
            <span
              className={
                r.state === "Paid" ? "text-emerald-800" : "text-brand-rust"
              }
            >
              {initial ? "Awaiting payment" : r.state}
            </span>
            {r.received ? (
              <button
                className={secondary}
                onClick={() =>
                  printCopy(
                    [
                      "SuiteLease / Rent receipt",
                      r.invoiceId,
                      "Apartment " + file.apartmentNo,
                      "Rent " + usd(r.amount),
                      "Received " + r.received,
                    ].join("\n"),
                  )
                }
              >
                Receipt
              </button>
            ) : (
              !owner &&
              file.status !== "ended" &&
              (initial || r.state !== "Upcoming") && (
                <button
                  className={primary}
                  onClick={() => setInvoice(r.invoiceId)}
                >
                  Review payment
                </button>
              )
            )}
          </div>
        ))}
      </div>
      {invoice && (
        <Suspense fallback={<p>Preparing checkout...</p>}>
          <Checkout key={invoice} invoiceId={invoice} />
          <button className={secondary} onClick={reload}>
            Refresh payment status
          </button>
        </Suspense>
      )}
    </section>
  );
}
function Deposit({
  file,
  owner,
  send,
}: {
  file: Rental;
  owner: boolean;
  send: Send;
}) {
  const d = file.deposit!;
  const [count, add] = useState(0);
  return (
    <div className="space-y-3 border-t border-brand-line pt-4">
      <h4 className="font-bold">
        Security deposit &middot; {usd(d.amount)} &middot; {d.status}
      </h4>
      <button
        className={secondary}
        onClick={() =>
          printCopy(
            [
              "SuiteLease / Deposit receipt",
              file._id,
              usd(d.amount),
              d.receivedAt,
            ].join("\n"),
          )
        }
      >
        Deposit receipt
      </button>
      {d.inspection && (
        <>
          <p>Move-out inspection: {d.inspection}</p>
          {d.deductions?.map((item, i) => (
            <p key={i}>
              {item.reason} &minus; {usd(item.amount)}
            </p>
          ))}
          <strong className="block">Refund amount {usd(d.refund || 0)}</strong>
        </>
      )}
      {file.status === "ended" &&
        owner &&
        ["Held", "Disputed"].includes(d.status) && (
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              void send({
                action: "settlement",
                inspection: data.get("inspection"),
                deductions: Array.from({ length: count }, (_, i) => ({
                  reason: data.get("reason" + i),
                  amount: Number(data.get("amount" + i)),
                })),
              });
            }}
          >
            <label>
              Move-out inspection
              <textarea
                className={input}
                name="inspection"
                required
                minLength={2}
              />
            </label>
            {Array.from({ length: count }, (_, i) => (
              <div key={i} className="grid grid-cols-2 gap-3">
                <label>
                  Reason
                  <input
                    className={input}
                    name={"reason" + i}
                    required
                    minLength={2}
                  />
                </label>
                <label>
                  Deduction (USD)
                  <input
                    className={input}
                    type="number"
                    step=".01"
                    min=".01"
                    name={"amount" + i}
                    required
                  />
                </label>
              </div>
            ))}
            <div>
              <button
                type="button"
                disabled={count >= 12}
                onClick={() => add(count + 1)}
                className={secondary}
              >
                Add deduction
              </button>
              {count > 0 && (
                <button
                  type="button"
                  className={secondary}
                  onClick={() => add(count - 1)}
                >
                  Remove last
                </button>
              )}
            </div>
            <button className={primary}>Send settlement for review</button>
          </form>
        )}
      {!owner && d.status === "Review" && (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send({
              action: "dispute",
              version: d.version,
              reason: new FormData(e.currentTarget).get("reason"),
            });
          }}
        >
          <button
            type="button"
            className={primary}
            onClick={() => send({ action: "agree", version: d.version })}
          >
            Agree to settlement
          </button>
          <label>
            Dispute reason
            <input name="reason" className={input} required minLength={2} />
          </label>
          <button className={secondary}>Dispute deductions</button>
        </form>
      )}
      {d.status === "Refund due" && (
        <>
          <p>
            Refund outstanding.{" "}
            {d.refundState && "Stripe status: " + d.refundState}
          </p>
          {owner && (
            <button
              className={primary}
              onClick={() => {
                if (
                  d.refundId ||
                  window.confirm(
                    "Refund " +
                      usd(d.refund || 0) +
                      " to the original payment method?",
                  )
                )
                  void send({ action: "refund", version: d.version });
              }}
            >
              {d.refundId ? "Check refund status" : "Issue agreed refund"}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default function RentalFile({
  id,
  owner = false,
  changed,
  expanded = false,
}: {
  id: string;
  owner?: boolean;
  changed: () => void;
  expanded?: boolean;
}) {
  const [open, toggle] = useState(expanded);
  const [file, setFile] = useState<Rental>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  const url = (owner ? "/owner" : "/tenant") + "/rentals/" + id;
  const load = () => {
    setFile(undefined);
    refresh((n) => n + 1);
  };
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setError("");
    api
      .get<Rental & { refresh?: boolean }>(url, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (data.refresh) {
          refresh((n) => n + 1);
          return;
        }
        if (!Array.isArray(data.ledger)) throw Error();
        setFile(data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load the rental record.");
      });
    return () => controller.abort();
  }, [url, open, revision]);
  async function send(body: Record<string, unknown>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (body.action === "refund")
        await api.post(url + "/refund", { version: body.version });
      else if (body.action === "cancel") await api.post(url + "/cancel", {});
      else await api.post(url, body);
      changed();
      load();
    } catch (e) {
      setError(
        (isAxiosError(e) && e.response?.data?.message) ||
          "Could not save. Check the current terms and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="col-span-full min-w-0 w-full text-sm text-brand-navy">
      <button
        aria-expanded={open}
        onClick={() => toggle(!open)}
        className="group flex w-full items-center gap-3 rounded-xl border border-brand-line bg-brand-ivory/60 px-4 py-3 text-left font-semibold text-brand-navy hover:border-brand-navy/20 hover:bg-brand-ivory"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand-rust shadow-sm ring-1 ring-brand-line">
          <FiFileText aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block">Rental file &amp; monthly ledger</span>
          <span className="block text-xs font-normal text-brand-muted">
            {open ? "Hide agreement, payments, and notes" : "View agreement, payments, and notes"}
          </span>
        </span>
        <FiChevronDown aria-hidden className={"shrink-0 text-brand-muted transition-transform " + (open ? "rotate-180" : "")} />
      </button>
      {open && (
        <div className="mt-2 rounded-2xl border border-brand-line bg-brand-ivory p-4 sm:p-6">
          {!file && !error && <p role="status">Loading rental file...</p>}
          {file && (
            <fieldset
              disabled={busy}
              className="min-w-0 space-y-5 wrap-anywhere"
            >
              <strong>
                Apartment {file.apartmentNo} &middot; {usd(file.rent)} / month
              </strong>
              {file.status === "pending" && file.application && (
                <Applicant
                  id={file._id}
                  a={file.application}
                  owner={owner}
                  send={send}
                />
              )}
              {file.contract && (
                <Agreement file={file} owner={owner} send={send} />
              )}
              {!!file.ledger.length && (
                <Ledger file={file} owner={owner} reload={changed} />
              )}
              {file.status === "signed" && !owner && (
                <button
                  className={secondary}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Cancel this unpaid reservation and release the apartment?",
                      )
                    )
                      void send({ action: "cancel" });
                  }}
                >
                  Cancel unpaid reservation
                </button>
              )}
              {!!file.deposit?.amount && (
                <Deposit file={file} owner={owner} send={send} />
              )}
              {file.accepted && (
                <form
                  className="space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    const action = form.get("action");
                    const body = { action, text: form.get("text") };
                    const photo = form.get("attachment");
                    if (
                      action === "maintenance" &&
                      photo instanceof File &&
                      photo.size
                    ) {
                      setBusy(true);
                      setError("");
                      void maintenancePhoto(photo)
                        .then((value) => send({ ...body, photo: value }))
                        .catch(() =>
                          setError(
                            "Could not attach the photo. Try a smaller JPG, PNG or WebP.",
                          ),
                        )
                        .finally(() => setBusy(false));
                    } else void send(body);
                  }}
                >
                  <label>
                    Lease notes
                    <select className={input} name="action">
                      {file.accepted && (
                        <>
                          {!owner && (
                            <option value="maintenance">
                              Maintenance request
                            </option>
                          )}
                          <option value="move-in">Move-in inspection</option>
                        </>
                      )}
                    </select>
                  </label>
                  <textarea
                    aria-label="Note"
                    className={input}
                    name="text"
                    required
                    minLength={2}
                    maxLength={800}
                  />
                  {!owner && (
                    <label className="block">
                      Maintenance photo (optional)
                      <input
                        className={input}
                        type="file"
                        name="attachment"
                        accept="image/jpeg,image/png,image/webp"
                      />
                    </label>
                  )}
                  <button className={primary}>
                    Share with {owner ? "tenant" : "owner"}
                  </button>
                </form>
              )}
              <h4 className="font-bold">Maintenance</h4>
              {file.events
                ?.filter((event) => event.action === "maintenance")
                .map((request, index) => {
                  const updates = request.requestId
                    ? file.events?.filter(
                        (event) => event.requestId === request.requestId,
                      )
                    : undefined;
                  const latest = updates?.at(-1);
                  return (
                    <article
                      key={request.requestId || index}
                      className="rounded-xl border border-brand-line bg-white p-4"
                    >
                      <p className="font-semibold">
                        {latest?.state || "Earlier request"}
                      </p>
                      <p>{request.text}</p>
                      {request.photo?.startsWith("data:image/webp;base64,") && (
                        <img
                          className="mt-3 max-h-48 rounded-lg object-contain"
                          src={request.photo}
                          alt="Photo attached to maintenance request"
                        />
                      )}
                      {updates?.slice(1).map((update, i) => (
                        <p key={i} className="mt-2 text-brand-muted">
                          {update.state} ? {update.text}
                          {update.assignee &&
                            " ? Assigned to " + update.assignee}
                        </p>
                      ))}
                      {owner &&
                        file.accepted &&
                        request.requestId &&
                        latest?.state !== "Resolved" && (
                          <form
                            className="mt-3 space-y-2"
                            onSubmit={(event) => {
                              event.preventDefault();
                              const fields = new FormData(event.currentTarget);
                              void send({
                                action: "repair-update",
                                requestId: request.requestId,
                                state: fields.get("state"),
                                assignee:
                                  String(fields.get("assignee") || "").trim() ||
                                  undefined,
                                text: fields.get("text"),
                              });
                            }}
                          >
                            <label>
                              Repair status
                              <select name="state" className={input}>
                                {latest?.state === "Open" && (
                                  <option>Scheduled</option>
                                )}
                                <option>Resolved</option>
                              </select>
                            </label>
                            <label>
                              Assigned to (optional)
                              <input
                                name="assignee"
                                className={input}
                                maxLength={100}
                              />
                            </label>
                            <label>
                              Appointment details or resolution
                              <textarea
                                name="text"
                                className={input}
                                required
                                minLength={2}
                                maxLength={800}
                              />
                            </label>
                            <button className={primary}>
                              Save repair update
                            </button>
                          </form>
                        )}
                    </article>
                  );
                })}
              {(file.accepted || file.status === "ended") && (
                <section className="space-y-3">
                  <h4 className="font-bold">Lease conversation</h4>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {file.events
                      ?.filter((event) => event.action === "message")
                      .map((event, index) => (
                        <article
                          key={index}
                          className="rounded-xl border border-brand-line bg-white p-3"
                        >
                          <p className="text-xs text-brand-muted">
                            {event.actor} ? {date(event.date)}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap">
                            {event.text}
                          </p>
                        </article>
                      ))}
                  </div>
                  <form
                    className="space-y-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void send({
                        action: "message",
                        text: new FormData(event.currentTarget).get("message"),
                      });
                    }}
                  >
                    <label>
                      Message
                      <textarea
                        name="message"
                        className={input}
                        required
                        minLength={2}
                        maxLength={800}
                      />
                    </label>
                    <button className={primary}>Send message</button>
                  </form>
                </section>
              )}
              <h4 className="font-bold">Lease activity</h4>
              {file.events
                ?.filter(
                  (event) =>
                    event.action !== "maintenance" &&
                    event.action !== "repair-update" &&
                    event.action !== "message",
                )
                .map((event, i) => (
                  <p key={i} className="border-t border-brand-line pt-2">
                    {date(event.date)} &middot; {event.actor} {event.action}{" "}
                    {event.text}
                  </p>
                ))}
            </fieldset>
          )}
          {error && (
            <p role="alert" className="mt-3 text-brand-rust">
              {error}{" "}
              <button onClick={load} className="underline">
                Refresh
              </button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
