import { it, expect } from "vitest";
import { clinicConcerns, LASER_CITIES } from "@/lib/lasers-category";
import { readCode, returnCode, type GuideSnapshot } from "./return-code";
import { steps } from "./plan";

it("round trips all clinic, check-in, opt-in and pause combinations on paper", () => {
  const codes = new Set<string>();
  for (const clinic of LASER_CITIES) {
    for (const topic of [
      "open" as const,
      ...clinicConcerns(clinic).map((c) => c.id),
    ]) {
      for (const date of ["", "1900-01-01", "2028-02-29", "9998-12-31"]) {
        for (let i = 0; i < 32; i++) {
          const data: GuideSnapshot = {
            clinic,
            topic,
            date,
            paused: Boolean(i & 8),
            photos: Boolean(i & 16),
            done: steps.filter((_, n) => i & (1 << n)).map((s) => s.day),
          };
          const code = returnCode(data);
          expect(readCode(code.toLowerCase().replaceAll("-", " "))).toEqual(
            data,
          );
          expect(codes.has(code)).toBe(false);
          codes.add(code);
        }
      }
    }
  }
});

it("rejects unsupported combinations, wrong versions, junk and typing errors", () => {
  const plan: GuideSnapshot = {
    clinic: "vacaville",
    topic: "tattoo",
    date: "2027-05-01",
    done: [0, 45],
    photos: true,
    paused: true,
  };
  const code = returnCode(plan);
  expect(readCode(returnCode({ ...plan, clinic: "napa" }))).toBeNull();
  for (const bad of [
    "",
    "https://example.com",
    code + "0",
    "2" + code.slice(1),
    "1-XXXX-????",
  ])
    expect(readCode(bad)).toBeNull();
  for (let n = 2; n < code.length; n++) {
    if (code[n] === "-") continue;
    for (const c of "0123456789ABCDEFGHJKMNPQRSTVWXYZ") {
      if (c !== code[n])
        expect(readCode(code.slice(0, n) + c + code.slice(n + 1))).toBeNull();
    }
  }
});
