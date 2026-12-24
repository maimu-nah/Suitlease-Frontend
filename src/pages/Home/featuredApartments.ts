import { Apartment } from "../../types";

export interface FeaturedApartment extends Apartment {
  name?: string;
  bedrooms?: number;
  bathrooms?: number;
  area?: number;
  lease?: string;
}

// Illustrative details only for the six selected demo units. Prices come from the API.
const samples = [
  { apartmentNo: "A-402", name: "The Oakwood Suite", bedrooms: 2, bathrooms: 2, area: 1050, lease: "12-month lease", image: 1 },
  { apartmentNo: "B-202", name: "Parkview Residence", bedrooms: 1, bathrooms: 1, area: 780, lease: "6–12 month lease", image: 3 },
  { apartmentNo: "C-502", name: "Skyline Corner", bedrooms: 3, bathrooms: 2, area: 1380, lease: "12-month lease", image: 5 },
  { apartmentNo: "A-301", name: "The Willow Suite", bedrooms: 1, bathrooms: 1, area: 720, lease: "6-month lease", image: 2 },
  { apartmentNo: "B-101", name: "Maple Court", bedrooms: 2, bathrooms: 1, area: 980, lease: "12-month lease", image: 4 },
  { apartmentNo: "C-302", name: "The Terrace", bedrooms: 3, bathrooms: 2, area: 1450, lease: "12-month lease", image: 6 },
];

export function featuredApartments(listings: FeaturedApartment[]): FeaturedApartment[] {
  const selected = samples.flatMap(({ image, ...details }) => {
    const unit = listings.find(apt => apt.sampleSet === "suitlease-demo-30-v1" && apt.apartmentNo === details.apartmentNo);
    return unit ? [{ ...unit, ...details, apartmentImage: `/interiors/suite-${image}.jpg` }] : [];
  });
  return [...selected, ...listings.filter(apt => !apt.sampleSet)].slice(0, 6);
}
