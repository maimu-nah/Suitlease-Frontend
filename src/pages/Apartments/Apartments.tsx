import { useEffect, useState } from "react";
import { publicApi } from "../../api";
import { useSearchParams } from "react-router";
import { blocks, floors } from "./options";
import useAgreementApplication from "../../hooks/useAgreementApplication";
import { Apartment, ApartmentResponse } from "../../types";

const Apartments = () => {
  const handleAgreement = useAgreementApplication();
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useSearchParams();
  const [minRent, setMinRent] = useState(filters.get("minRent") ?? "");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  const limit = 6;

  useEffect(() => {
    const controller = new AbortController();
    setState("loading");
    const query: Record<string, string | number> = { page, limit };
    for (const key of ["minRent", "maxRent", "block", "floor"]) {
      const value = filters.get(key);
      if (value) query[key] = value;
    }

    publicApi
      .get<ApartmentResponse>("/apartments", { params: query, signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setApartments(res.data.apartments);
        setTotal(res.data.total);
        setState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("error");
      });
    return () => controller.abort();
  }, [page, filters]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto">
      {/* Filter section */}
      <form key={filters.toString()} className="flex flex-col sm:flex-row flex-wrap items-center gap-4 justify-center mt-8 mb-6"
        onSubmit={event => {
          event.preventDefault();
          setPage(1);
          const next = new URLSearchParams();
          new FormData(event.currentTarget).forEach((value, key) => {
            if (value) next.set(key, String(value));
          });
          setFilters(next);
        }}>
        <select name="block" aria-label="Block" defaultValue={filters.get("block") ?? ""} className="select select-sm sm:w-32">
          <option value="">All blocks</option>
          {blocks.map(block => <option key={block} value={block}>Block {block}</option>)}
        </select>
        <select name="floor" aria-label="Floor" defaultValue={filters.get("floor") ?? ""} className="select select-sm sm:w-32">
          <option value="">All floors</option>
          {floors.map(floor => <option key={floor} value={floor}>Floor {floor}</option>)}
        </select>
        <input
          type="number"
          placeholder="Minimum Rent"
          name="minRent"
          min="0"
          step="0.01"
          value={minRent}
          onChange={(e) => setMinRent(e.target.value)}
          className="input input-bordered input-sm w-full sm:w-40"
        />
        <input
          type="number"
          placeholder="Maximum Rent"
          min={minRent || 0}
          step="0.01"
          name="maxRent"
          defaultValue={filters.get("maxRent") ?? ""}
          className="input input-bordered input-sm w-full sm:w-40"
        />
        <button
          className="btn btn-outline btn-sm w-full sm:w-auto"
          type="submit"
        >
          Search
        </button>
      </form>

      {/* Heading */}
      <h2 className="text-2xl sm:text-3xl font-bold text-center mb-6">Available Apartments</h2>

      {state === "loading" && <p role="status" className="text-center">Loading apartments…</p>}
      {state === "error" && <p role="alert" className="text-center">Could not load apartments. Select Search to retry.</p>}
      {state === "ready" && total === 0 && (
        <p role="status" className="text-center">
          {filters.size ? "No apartments match these filters." : "No apartments available yet."}
        </p>
      )}
      {state === "ready" && total > 0 && <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {apartments.map((apt) => (
          <div key={apt._id} className="bg-white rounded-xl shadow-md p-4">
            <img
              src={apt.apartmentImage}
              alt={`Block ${apt.block ?? apt.blockName}`}
              className="rounded-lg mb-4 h-48 w-full object-cover"
            />
            {apt.sampleSet && <span className="badge badge-outline mb-2">Sample listing</span>}
            <p><strong>Floor:</strong> {apt.floor ?? apt.floorNo}</p>
            <p><strong>Block:</strong> {apt.block ?? apt.blockName}</p>
            <p><strong>Apartment No:</strong> {apt.apartmentNo}</p>
            <p><strong>Rent:</strong> USD {apt.rent}</p>
            <button
              className="btn btn-outline btn-sm mt-4 w-full"
              onClick={() => handleAgreement(apt)}
            >
              Apply for Agreement
            </button>
          </div>
        ))}
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap justify-center items-center mt-10 gap-2">
        <button
          className="btn btn-outline btn-sm"
          disabled={page === 1}
          onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
        >
          Prev
        </button>

        {[...Array(totalPages)].map((_, i) => (
          <button
            key={i}
            className={`btn btn-sm ${page === i + 1 ? "btn-primary" : "btn-outline"}`}
            onClick={() => setPage(i + 1)}
          >
            {i + 1}
          </button>
        ))}

        <button
          className="btn btn-outline btn-sm"
          disabled={page === totalPages}
          onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
        >
          Next
        </button>
      </div>
      </>}
    </div>
  );
};

export default Apartments;

