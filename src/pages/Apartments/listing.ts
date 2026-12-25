import type { Apartment } from "../../types";
import { featuredApartments } from "../Home/featuredApartments";

export const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 });
export function photoUrl(src:string) {
  const base = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "/");
  return src.startsWith("/property-images/") ? base.replace(/\/$/, "") + src : src;
}
export function listingPhoto(unit: Apartment) {
  const demo = unit.sampleSet === "suitlease-demo-30-v1";
  const number = /^[ABC]-[1-5]0[12]$/.test(unit.apartmentNo)
    ? "ABC".indexOf(unit.apartmentNo[0]) + (unit.apartmentNo.endsWith("2") ? 4 : 1) : null;
  if (!demo || !number) return unit.apartmentImage && photoUrl(unit.apartmentImage);
  const floor = Number(unit.apartmentNo[2]);
  const image = ((number - 1 + (floor - 1) * 2) % 6) + 1;
  return featuredApartments([unit])[0]?.apartmentImage ?? `/interiors/suite-${image}.jpg`;
}
