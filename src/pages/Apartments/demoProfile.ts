import type { Apartment } from "../../types";
import { featuredApartments } from "../Home/featuredApartments";

const layouts = {
  A1: {
    beds: 1, baths: 1, area: 720, feature: "Private balcony",
    intro: "Start the day with coffee on a balcony just off the living room. Inside, the open kitchen faces the seating area, so you can cook and still be part of the conversation.",
    extra: "The bedroom sits away from the kitchen. There’s space beside the window for a reading chair or a small desk, and a fitted wardrobe keeps the floor clear.",
  },
  A2: {
    beds: 2, baths: 2, area: 1050, feature: "Covered balcony",
    intro: "Two sides of this corner home catch the light. A covered balcony extends the living room outdoors, with enough space for a small table and a pair of chairs.",
    extra: "A recessed study nook keeps work out of the bedrooms. The second bathroom opens off the hall, so guests can use it without crossing the main bedroom.",
  },
  B1: {
    beds: 2, baths: 1, area: 980, feature: "Separate dining area",
    intro: "A separate dining space gives you room for a full table without giving up the sofa or a clear path through the living room. Built-in storage runs along the entry wall.",
    extra: "Both bedrooms open off a short hall. The smaller room can take a bed and a desk, making it easy to switch between a guest room and a home office.",
  },
  B2: {
    beds: 1, baths: 1, area: 780, feature: "Walk-in closet",
    intro: "Morning light reaches across the living room to a breakfast counter at the edge of the kitchen. Pull up a stool for a quick meal or spread out at a table by the window.",
    extra: "The bedroom has a walk-in closet, leaving more room around the bed. A separate laundry cupboard keeps everyday appliances out of the main living space.",
  },
  C1: {
    beds: 0, baths: 1, area: 490, feature: "Breakfast bar",
    intro: "This studio looks into the courtyard. A breakfast bar separates the kitchen from the main room and doubles as a work surface, leaving the window side open for seating.",
    extra: "An alcove sets the sleeping area back from the entrance. A full-height storage wall and a separate bathroom make the most of the compact layout.",
  },
  C2: {
    beds: 3, baths: 2, area: 1380, feature: "Eat-in kitchen",
    intro: "The kitchen has space for a shared breakfast table and a long counter for meal prep. The adjoining living room opens onto a balcony with room for plants and outdoor seating.",
    extra: "Three bedrooms sit beyond the living area. The main bedroom has its own bathroom, while the other two share a second bathroom off the hall.",
  },
};

const names = ["Willow", "Alder", "Maple", "Linden", "Courtyard", "Skyline"];
const outlooks = [
  "The first floor is a short flight up from the garden entrance.",
  "On the second floor, the windows sit level with the trees along the walkway.",
  "The third floor looks over the lower garden roofs.",
  "The fourth floor has a longer view across the tree canopy.",
  "This top-floor home has no apartment above it.",
];

export function demoProfile(unit: Apartment) {
  if (unit.sampleSet !== "suitlease-demo-30-v1") return;
  const match = /^([ABC])-([1-5])0([12])$/.exec(unit.apartmentNo);
  if (!match) return;
  const [, block, level, line] = match;
  const floor = Number(level);
  const layout = layouts[(block + line) as keyof typeof layouts];
  const feature = featuredApartments([unit])[0];
  const bedrooms = feature?.bedrooms ?? layout.beds;
  const bathrooms = feature?.bathrooms ?? layout.baths;
  const minimum = feature?.lease?.startsWith("6") || (!feature && bedrooms <= 1) ? 6 : 12;
  const maintenance = [25, 35, 45, 60][bedrooms];
  const deposit = unit.rent;
  const furnished = bedrooms < 2 || floor % 2 === 0;
  const balcony = block === "A" || (block === "C" && line === "2");
  const parking = bedrooms > 1;
  return {
    name: feature?.name ?? names["ABC".indexOf(block) * 2 + Number(line) - 1] + " Residence",
    bedrooms, bathrooms, balcony, parking, minimum, deposit, maintenance,
    area: feature?.area ?? layout.area + 10 * (floor - 1),
    lease: feature?.lease ?? minimum + "-month lease",
    furnishing: furnished ? "Furnished" : "Partly furnished",
    pets: block === "B" ? "No pets" : "Pets with prior approval",
    location: "Gulshan, Dhaka",
    intro: layout.intro, extra: layout.extra + " " + outlooks[floor - 1],
    feature: layout.feature,
    availability: floor === 5 ? "30 days after approval" : "On approval",
    moveIn: Math.round((unit.rent + deposit + maintenance) * 100) / 100,
  };
}

export function similarApartments(unit: Apartment, list: Apartment[]) {
  const beds = demoProfile(unit)?.bedrooms ?? unit.bedrooms;
  const block = unit.block ?? unit.blockName;
  function score(other: Apartment) {
    const difference = Math.abs(other.rent - unit.rent) / Math.max(unit.rent, 1);
    const sameBeds = beds != null && (demoProfile(other)?.bedrooms ?? other.bedrooms) === beds;
    const sameBlock = block != null && (other.block ?? other.blockName) === block;
    return difference + (sameBeds ? 0 : 0.3) + (sameBlock ? 0 : 0.08);
  }
  return list.filter(other => other._id !== unit._id && other.rent > 0 && !!other.sampleSet === !!unit.sampleSet)
    .sort((a, b) => score(a) - score(b) || a._id.localeCompare(b._id)).slice(0, 3);
}
