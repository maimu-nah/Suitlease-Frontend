import { expect, test } from "vitest";
import { demoProfile, similarApartments } from "../pages/Apartments/demoProfile";

const sample = { _id: "one", apartmentNo: "A-101", rent: 850, block: "A", sampleSet: "suitlease-demo-30-v1" };

test("all 30 samples have coherent figures and a plan", () => {
  for (const block of ["A", "B", "C"]) {
    for (let floor = 1; floor <= 5; floor++) {
      for (const layout of [1, 2]) {
        const unit = { ...sample, block, apartmentNo: `${block}-${floor}0${layout}` };
        const home = demoProfile(unit)!;
        expect(home.bedrooms).toBeGreaterThanOrEqual(0);
        expect(home.area).toBeGreaterThan(0);
        expect(home.moveIn).toBe(unit.rent + home.deposit + home.maintenance);
        expect(home.intro.length).toBeGreaterThan(100);
      }
    }
  }
  expect(demoProfile(sample)?.moveIn).toBe(1735);
  expect(demoProfile({ ...sample, sampleSet: undefined })).toBeUndefined();
});

test("similar units prefer matching layouts near the rent and exclude the current home and unrelated inventory", () => {
  const same = { ...sample, _id: "two", apartmentNo: "A-201", rent: 875 };
  const otherBlock = { ...sample, _id: "three", block: "B", apartmentNo: "B-202", rent: 875 };
  const different = { ...sample, _id: "four", apartmentNo: "A-102" };
  const real = { ...same, sampleSet: undefined };
  expect(similarApartments(sample, [different, real, sample, otherBlock, same])).toEqual([same, otherBlock, different]);
});
