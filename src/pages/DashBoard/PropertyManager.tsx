import { useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Link } from "react-router";
import {
  FiArrowLeft,
  FiPlus,
  FiHome,
  FiMapPin,
  FiSearch,
  FiLayers,
  FiCheckCircle,
  FiClock,
} from "react-icons/fi";
import { api } from "../../api";
import { photoUrl, price } from "../Apartments/listing";
import type { Apartment } from "../../types";

type Building = { _id: string; name: string; address: string };
type Details = Partial<Apartment> & {
  revision?: string;
  buildingId?: string;
  number?: string;
  images?: string[];
  ownerEmail?: string;
  history?: {
    id: string;
    date: string;
    approved: boolean;
    note: string;
    reviewer: string;
  }[];
};
type Row = Details & {
  _id: string;
  published?: boolean;
  leased?: boolean;
  management?: {
    status: string;
    revision: string;
    note?: string;
    draft?: Details;
  };
};
type Portfolio = { buildings: Building[]; units: Row[] };
type Team = {
  rented?: Row[];
  pending: Row[];
  unassigned: Row[];
  owners: { email: string; ownership: { reference: string } }[];
};
type Save = (path: string, body: object, message: string) => Promise<void>;
const button =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-ink disabled:opacity-50";
const secondary =
  "inline-flex items-center gap-2 rounded-full border border-brand-line bg-white px-4 py-2 text-sm font-medium text-brand-navy hover:bg-brand-ivory";
const field =
  "mt-1 block w-full rounded-xl border border-brand-line bg-white p-3 font-normal focus:outline-brand-rust";
const form = "grid gap-4 text-sm font-medium sm:grid-cols-2";
const numbers = [
  ["rent", "Monthly rent (USD)", 1, 1000000],
  ["floor", "Floor", 0, 300],
  ["bedrooms", "Bedrooms (0 for studio)", 0, 30],
  ["bathrooms", "Bathrooms", 1, 30],
  ["area", "Floor area (sq ft)", 1, 100000],
] as const;

async function readPhoto(file: File): Promise<string> {
  if (
    !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
    file.size > 12000000
  )
    throw Error("Choose JPG, PNG or WebP files up to 12 MB each.");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1440 / bitmap.width, 1080 / bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error();
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL("image/jpeg", 0.84);
    if (image.length > 1800000) throw Error("Choose a smaller photo.");
    return image;
  } finally {
    bitmap.close();
  }
}

function Editor({
  unit,
  buildings,
  save,
}: {
  unit: Details;
  buildings: Building[];
  save: Save;
}) {
  const [images, setImages] = useState<string[]>();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const fixed = !!unit.buildingId;
  async function upload(files: File[]) {
    if (!files.length) return;
    setError("");
    setProcessing(true);
    try {
      if (files.length > 5) throw Error("Select at most five photos.");
      const photos = [];
      for (const file of files) photos.push(await readPhoto(file));
      setImages(photos);
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : "Could not read the photos.",
      );
    } finally {
      setProcessing(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const values = Object.fromEntries(data);
    const amenities = String(values.amenities)
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);
    if (amenities.length > 20 || amenities.some((a) => a.length > 45)) {
      setError("Use up to 20 amenities, each under 46 characters.");
      return;
    }
    void save(
      "/portfolio/units",
      {
        ...values,
        ...Object.fromEntries(
          numbers.map(([key]) => [key, Number(values[key])]),
        ),
        id: unit._id,
        revision: unit.revision,
        images,
        amenities,
        viewingsEnabled: data.has("viewingsEnabled"),
        buildingId: unit.buildingId || values.buildingId,
        number: unit.number || values.number,
      },
      "Submitted for review. Your changes will appear after approval.",
    );
  }
  return (
    <form className={form} onSubmit={submit}>
      <h2 className="sm:col-span-2 text-2xl font-bold">
        {unit._id ? "Edit apartment" : "New apartment"}
      </h2>
      <label>
        Building
        <select
          required
          className={field}
          name="buildingId"
          defaultValue={unit.buildingId}
          disabled={fixed}
        >
          {buildings.map((b) => (
            <option key={b._id} value={b._id}>
              {b.name} · {b.address}
            </option>
          ))}
        </select>
      </label>
      <label>
        Unit number
        <input
          required
          pattern="[a-zA-Z0-9\-]+"
          maxLength={15}
          className={field}
          name="number"
          placeholder="4B"
          defaultValue={unit.number || unit.apartmentNo}
          disabled={fixed}
        />
      </label>
      <p className="sm:col-span-2 text-brand-muted">
        Building and unit number are permanent. The address will be public after
        approval.
      </p>
      <label>
        Listing title
        <input
          required
          maxLength={100}
          className={field}
          name="name"
          defaultValue={unit.name}
        />
      </label>
      {numbers.map(([key, label, min, max]) => (
        <label key={key}>
          {label}
          <input
            type="number"
            required
            min={min}
            max={max}
            className={field}
            name={key}
            defaultValue={unit[key]}
          />
        </label>
      ))}
      <label>
        Lease term
        <input
          required
          maxLength={60}
          className={field}
          name="lease"
          placeholder="12 months"
          defaultValue={unit.lease}
        />
      </label>
      <label>
        Amenities, separated by commas
        <input
          className={field}
          name="amenities"
          placeholder="Balcony, elevator, parking"
          defaultValue={unit.amenities?.join(", ")}
        />
      </label>
      <label className="sm:col-span-2">
        Description
        <textarea
          required
          maxLength={2500}
          className={field}
          rows={4}
          name="description"
          defaultValue={unit.description}
        />
      </label>
      <label className="sm:col-span-2">
        Photos · Choose 1–5 together, cover first. New files replace the
        gallery.
        <input
          required={!images?.length && !unit.images?.length}
          type="file"
          accept="image/jpeg,image/webp,image/png"
          multiple
          disabled={processing}
          className={field}
          onChange={(e) => void upload(Array.from(e.target.files || []))}
        />
      </label>
      <Gallery images={images || unit.images} />
      <label className="sm:col-span-2 flex items-center gap-2">
        <input
          type="checkbox"
          name="viewingsEnabled"
          defaultChecked={unit.viewingsEnabled}
        />
        Allow viewing requests
      </label>
      {error && (
        <p role="alert" className="text-brand-rust sm:col-span-2">
          {error}
        </p>
      )}
      <button disabled={processing || !buildings.length} className={button}>
        {processing ? "Preparing photos…" : "Submit for review"}
      </button>
    </form>
  );
}

function Gallery({ images }: { images?: string[] }) {
  return (
    <div className="flex flex-wrap gap-2 sm:col-span-2">
      {images?.map((src, i) => (
        <img
          key={i}
          className="h-24 w-32 rounded-lg object-cover"
          src={photoUrl(src)}
          alt={"Apartment photo " + (i + 1)}
        />
      ))}
    </div>
  );
}

function Review({ unit, save }: { unit: Details; save: Save }) {
  const [note, setNote] = useState("");
  const decide = (approve: boolean) =>
    save(
      "/property-review/decide",
      { approve, id: unit._id, revision: unit.revision, note },
      approve ? "Listing published." : "Returned to owner for changes.",
    );
  return (
    <article className="space-y-4 wrap-anywhere">
      {!!unit.history?.length && (
        <details>
          <summary>Decision history</summary>
          <ul className="space-y-2 text-sm">
            {[...unit.history].reverse().map((entry) => (
              <li key={entry.id}>
                {new Date(entry.date).toLocaleString()} ?{" "}
                {entry.approved ? "Approved" : "Returned"} ? {entry.reviewer}
                {entry.note && " ? " + entry.note}
              </li>
            ))}
          </ul>
        </details>
      )}
      <p>
        {unit.ownerEmail} · Unit {unit.number}
      </p>
      <h2 className="text-2xl font-bold">
        {unit.name} · {price.format(unit.rent!)}/mo
      </h2>
      <p>
        {unit.buildingName} · {unit.address}
      </p>
      <Gallery images={unit.images} />
      <p>
        Floor {unit.floor} · {unit.bedrooms} bed · {unit.bathrooms} bath ·{" "}
        {unit.area} sq ft · {unit.lease}
      </p>
      <p>{unit.description}</p>
      <p>{unit.amenities?.join(" · ")}</p>
      <p>Viewing requests {unit.viewingsEnabled ? "enabled" : "disabled"}</p>
      <label className="block">
        Feedback to owner
        <textarea
          className={field}
          maxLength={400}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Required when requesting changes"
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button className={button} onClick={() => decide(true)}>
          Approve and publish
        </button>
        <button
          className={secondary + " disabled:opacity-50"}
          disabled={!note.trim()}
          onClick={() => decide(false)}
        >
          Request changes
        </button>
      </div>
    </article>
  );
}

export default function PropertyManager({
  admin = false,
}: {
  admin?: boolean;
}) {
  const base = admin ? "/property-review" : "/portfolio";
  const [data, setData] = useState<Portfolio | Team>();
  const [unit, setUnit] = useState<Details>();
  const [building, setBuilding] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api
      .get(base, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) setData(res.data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load properties. Please retry.");
      });
    return () => controller.abort();
  }, [base, refresh]);
  function back() {
    setUnit(undefined);
    setBuilding(false);
    setError("");
    setNotice("");
  }
  async function edit(id: string) {
    setBusy(true);
    back();
    try {
      const res = await api.get(base + "/" + id);
      setUnit({ ...res.data, _id: id });
    } catch {
      setError("Could not open this apartment. Refresh and try again.");
    } finally {
      setBusy(false);
    }
  }
  const save: Save = async (path, body, message) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.post(path, body);
      back();
      setNotice(message);
      setData(undefined);
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(
        (isAxiosError(e) && e.response?.data?.message) ||
          "Could not save. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  };
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [buildingFilter, setBuildingFilter] = useState("");
  const buildings = data && "buildings" in data ? data.buildings : [];
  const currentBuilding = buildings.find(b => b._id === buildingFilter)
    ?? (buildings.length === 1 ? buildings[0] : undefined);

  function rows(items: Row[]) {
    return items.length ? (
      items.map((row) => {
        const m = row.management,
          latest = row.leased ? row : m?.draft || row;
        const building = buildings.find(b => b._id === row.buildingId);
        const photo = latest.images?.[0] || latest.apartmentImage || row.apartmentImage;
        const number = row.number || latest.number || row.apartmentNo;
        return (
          <article
            key={row._id}
            className={
              admin
                ? "flex flex-wrap items-center justify-between gap-4 border-b border-brand-line py-5"
                : "flex flex-wrap items-center gap-x-4 gap-y-3 py-4"
            }
          >
            {!admin && (
              <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-peach text-brand-rust sm:h-20 sm:w-24">
                {photo ? (
                  <img src={photoUrl(photo)} alt="" loading="lazy" className="size-full object-cover" />
                ) : (
                  <div className="text-center">
                    <FiHome className="mx-auto size-5" aria-hidden />
                    <span className="text-xs font-bold">{number?.split("-").pop()}</span>
                  </div>
                )}
              </div>
            )}
            <div className="min-w-0 flex-1 basis-40 wrap-anywhere">
              <h3 className="font-bold">{latest.name || row.apartmentNo}</h3>
              <p className="mt-1 text-sm text-brand-muted">
                {!admin && building && <>{building.name} &middot; </>}
                {number} &middot; {price.format(latest.rent!)}/mo
              </p>
              {row.leased ? (
                <span className="mt-2 inline-block rounded-full bg-brand-navy px-3 py-1 text-xs font-medium text-white">Rented</span>
              ) : <p
                className={
                  "mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold " +
                  (m?.status === "pending" || m?.status === "rejected"
                    ? "bg-brand-peach text-brand-rust"
                    : row.published !== false
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-brand-ivory text-brand-muted")
                }
              >
                {row.published === false ? "Offline" : "Live"} ·{" "}
                {m?.status === "rejected"
                  ? "Changes requested"
                  : !admin && m?.status === "pending" ? "In review" : m?.status || "Assigned"}
              </p>}
              {!row.leased && m?.note && <p className="mt-1 text-sm">{m.note}</p>}
            </div>
            <div
              className={
                admin
                  ? "flex flex-wrap items-center gap-3"
                  : "ml-auto flex flex-wrap items-center gap-2 max-sm:w-full max-sm:justify-end max-sm:[&>a]:mr-auto"
              }
            >
              {row.published !== false && (
                <Link
                  className="mr-2 text-sm font-medium text-brand-muted underline-offset-4 hover:underline"
                  to={"/apartment/" + row._id}
                >
                  View live
                </Link>
              )}
              {!admin && !row.leased && row.published !== false && (
                <button
                  className={secondary}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Hide this listing and withdraw any pending review?",
                      )
                    )
                      void save(
                        "/portfolio/pause",
                        { id: row._id, revision: m?.revision },
                        "Listing paused. Submit it again to request publication.",
                      );
                  }}
                >
                  Pause
                </button>
              )}
              {row.leased ? (
                !admin && <Link className={secondary} to="?view=tenants">Manage tenants</Link>
              ) : (
                <button className={button} onClick={() => edit(row._id)}>
                  {admin ? "Review" : m?.status === "paused" ? "Edit & resubmit" : "Edit"}
                </button>
              )}
            </div>
          </article>
        );
      })
    ) : (
      <p className="my-6 text-brand-muted">
        {admin
          ? "No listings waiting for review."
          : "No apartments yet. Add a building, then submit your first apartment."}
      </p>
    );
  }
  return (
    <section className="text-brand-navy">
      {notice && (
        <p role="status" className="mb-4 rounded-xl bg-brand-ivory p-4">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 text-brand-rust">
          {error}{" "}
          <button
            onClick={() => {
              back();
              setRefresh((n) => n + 1);
            }}
            className="underline"
          >
            Refresh
          </button>
        </p>
      )}
      <fieldset
        disabled={busy}
        className={
          "min-w-0 disabled:opacity-60" +
          (!admin && (unit || building)
            ? " rounded-2xl border border-brand-line bg-white p-5 sm:p-7"
            : "")
        }
      >
        {(unit || building) && (
          <button className={secondary + " mb-5"} onClick={back}>
            <FiArrowLeft /> Back
          </button>
        )}
        {!data ? (
          !error && "Loading properties…"
        ) : unit ? (
          "buildings" in data ? (
            <Editor unit={unit} buildings={data.buildings} save={save} />
          ) : (
            <Review unit={unit} save={save} />
          )
        ) : building ? (
          <form
            className={form}
            onSubmit={(e) => {
              e.preventDefault();
              void save(
                "/portfolio/buildings",
                Object.fromEntries(new FormData(e.currentTarget)),
                "Building added.",
              );
            }}
          >
            <h2 className="sm:col-span-2 text-2xl font-bold">New building</h2>
            <label>
              Building name
              <input name="name" required className={field} maxLength={80} />
            </label>
            <label>
              Public address and city
              <input
                name="address"
                required
                className={field}
                maxLength={160}
              />
            </label>
            <button className={button}>Save building</button>
          </form>
        ) : "buildings" in data ? (
          <>
            <section className="rounded-3xl bg-brand-navy bg-[radial-gradient(ellipse_at_top_right,#355786,transparent_75%)] p-6 text-white sm:p-8">
              <FiLayers
                className="mb-4 size-10 rounded-xl bg-white/10 p-2.5 text-brand-orange"
                aria-hidden
              />
              <h2 className="text-2xl font-bold">Your portfolio</h2>
              <p className="mt-1 text-sm text-white/80">
                Organize buildings and manage apartment listings.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  className={secondary}
                  onClick={() => {
                    back();
                    setBuilding(true);
                  }}
                >
                  <FiPlus /> Add building
                </button>
                <button
                  className="inline-flex items-center gap-2 rounded-full bg-brand-peach px-4 py-2 text-sm font-semibold text-brand-ink disabled:opacity-50"
                  disabled={!data.buildings.length}
                  onClick={() => {
                    back();
                    setUnit({});
                  }}
                >
                  <FiPlus /> Add apartment
                </button>
              </div>
            </section>
            <dl className="my-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  ["Buildings", data.buildings.length, FiLayers],
                  ["Apartments", data.units.length, FiHome],
                  [
                    "Live listings",
                    data.units.filter((u) => !u.leased && u.published !== false).length,
                    FiCheckCircle,
                  ],
                  [
                    "In review",
                    data.units.filter((u) => !u.leased && u.management?.status === "pending")
                      .length,
                    FiClock,
                  ],
                ] as const
              ).map(([label, count, Icon]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-brand-line bg-white p-4"
                >
                  <Icon className="mb-3 text-brand-rust" aria-hidden />
                  <dt className="text-sm text-brand-muted">{label}</dt>
                  <dd className="mt-1 text-2xl font-bold">{count}</dd>
                </div>
              ))}
            </dl>
            <section className="rounded-2xl border border-brand-line bg-white px-4 pt-5 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-line pb-4">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">{currentBuilding?.name || "Apartments"}</h2>
                  {currentBuilding && (
                    <p className="mt-1 flex items-start gap-1.5 text-sm text-brand-muted wrap-anywhere">
                      <FiMapPin className="mt-0.5 shrink-0 text-brand-rust" aria-hidden />
                      {currentBuilding.address}
                    </p>
                  )}
                </div>
                <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                  {buildings.length > 1 && (
                    <select
                      aria-label="Filter by building"
                      value={buildingFilter}
                      onChange={e => setBuildingFilter(e.target.value)}
                      className="min-w-0 max-w-full rounded-xl border border-brand-line bg-white px-3 py-2.5 text-sm max-sm:w-full sm:max-w-48"
                    >
                      <option value="">All buildings</option>
                      {buildings.map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
                    </select>
                  )}
                  <label className="relative min-w-36 flex-1">
                    <FiSearch
                      className="pointer-events-none absolute top-3.5 left-3 text-brand-muted"
                      aria-hidden
                    />
                    <input
                      type="search"
                      aria-label="Search apartments"
                      placeholder="Search apartments"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="w-full rounded-xl border border-brand-line bg-white py-2.5 pr-3 pl-9 text-sm"
                    />
                  </label>
                  <select
                    aria-label="Listing status"
                    className="rounded-xl border border-brand-line bg-white px-3 py-2.5 text-sm"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="all">All statuses</option>
                    <option value="live">Live</option>
                    <option value="rented">Rented</option>
                    <option value="pending">In review</option>
                    <option value="rejected">Changes requested</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>
              </div>
              {(() => {
                const filtered = data.units.filter(
                  (u) =>
                    (!buildingFilter || u.buildingId === buildingFilter) &&
                    [u.name, u.management?.draft?.name, u.apartmentNo, u.number, buildings.find(b => b._id === u.buildingId)?.name]
                      .join(" ")
                      .toLowerCase()
                      .includes(query.trim().toLowerCase()) &&
                    (status === "all" ||
                      (u.leased ? status === "rented" :
                        (status === "live" && u.published !== false) ||
                        (status === "offline" && u.published === false) ||
                        u.management?.status === status)),
                );
                return filtered.length || !data.units.length ? (
                  <div className="divide-y divide-brand-line">
                    {rows(filtered)}
                  </div>
                ) : (
                  <p className="py-6 text-sm text-brand-muted">
                    No apartments match these filters.
                  </p>
                );
              })()}
            </section>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold">Awaiting publication</h2>
            {rows(data.pending)}
            {!!data.rented?.length && (
              <section className="mt-8">
                <h2 className="text-xl font-bold">Rented apartments</h2>
                {rows(data.rented.map(unit => ({ ...unit, leased: true })))}
              </section>
            )}
            <h2 className="mt-8 text-xl font-bold">
              Assign an existing apartment
            </h2>
            <p className="my-3 text-sm text-brand-muted">
              Only unassigned, non-sample apartments and approved owners appear
              here.
            </p>
            {data.unassigned.length && data.owners.length ? (
              <form
                className={form}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (
                    window.confirm(
                      "Give this owner management access to the selected apartment?",
                    )
                  )
                    void save(
                      "/property-review/assign",
                      Object.fromEntries(new FormData(e.currentTarget)),
                      "Apartment assigned.",
                    );
                }}
              >
                <label>
                  Apartment
                  <select className={field} required name="id">
                    <option value="">Choose apartment</option>
                    {data.unassigned.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.apartmentNo} · {u.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Owner
                  <select className={field} required name="reference">
                    <option value="">Choose owner</option>
                    {data.owners.map((o) => (
                      <option
                        key={o.ownership.reference}
                        value={o.ownership.reference}
                      >
                        {o.email}
                      </option>
                    ))}
                  </select>
                </label>
                <button className={button}>Assign apartment</button>
              </form>
            ) : (
              <p>No eligible assignments available.</p>
            )}
          </>
        )}
      </fieldset>
    </section>
  );
}
