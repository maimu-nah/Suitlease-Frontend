import { useEffect, useState } from "react";
import { publicApi } from "../../api";
import type { Apartment, ApartmentResponse } from "../../types";
import { similarApartments } from "./demoProfile";
import { ApartmentCard } from "./ApartmentCard";

export default function Similar({ unit }: { unit: Apartment }) {
  const [items, setItems] = useState<Apartment[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    publicApi.get<ApartmentResponse>("/apartments", {
      params: { limit: 100, minRent: Math.floor(unit.rent * 0.65), maxRent: Math.ceil(unit.rent * 1.35) },
      signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted && Array.isArray(data.apartments)) setItems(similarApartments(unit, data.apartments));
    }).catch(() => {});
    return () => controller.abort();
  }, [unit]);
  if (!items.length) return null;
  return <section className="border-t border-brand-line pt-7">
    <h2 className="mb-6 font-heading text-lg font-bold sm:text-xl">Similar apartments</h2>
    <div className="grid gap-6 sm:grid-cols-3 sm:gap-4 lg:gap-6">
      {items.map(item => <ApartmentCard key={item._id} unit={item} />)}
    </div>
  </section>;
}
