import { it, expect } from "vitest";
import {
  calendar,
  displayDate,
  pacificToday,
  remainingCheckIns,
  shiftDate,
} from "./plan";

it.each([
  ["2026-12-13", "2027-01-27", "2027-03-13"],
  ["2028-01-15", "2028-02-29", "2028-04-14"],
  ["2027-02-01", "2027-03-18", "2027-05-02"],
  ["2027-10-01", "2027-11-15", "2027-12-30"],
])("uses calendar days across seasons for %s", (start, midpoint, end) => {
  expect(shiftDate(start, 0)).toBe(start);
  expect(remainingCheckIns(start, [], start)).toEqual([midpoint, end]);
});

it("uses the clinic's local date even at midnight or when traveling", () => {
  expect(pacificToday(new Date("2026-12-14T07:59:00.000Z"))).toBe("2026-12-13");
  expect(pacificToday(new Date("2027-06-15T07:01:00.000Z"))).toBe("2027-06-15");
  expect(displayDate("2028-02-29")).toBe("Feb 29, 2028");
  expect(() => shiftDate("2027-02-29", 45)).toThrow();
  expect(() => shiftDate("unknown", 45)).toThrow();
});

it("does not invite anyone, book time or include a goal or clinic in the calendar", () => {
  const ics = calendar(
    ["2027-01-27", "2027-03-13"],
    new Date("2026-12-13T03:04:05Z"),
  );
  expect(ics.split("\r\nBEGIN:VEVENT")).toHaveLength(3);
  expect(ics).toContain("DTSTAMP:20261213T030405Z");
  expect(ics).toContain(
    "DTSTART;VALUE=DATE:20270313\r\nDTEND;VALUE=DATE:20270314",
  );
  expect(ics).not.toMatch(
    /ATTENDEE|ORGANIZER|LOCATION|URL:|REQUEST|Napa|Vacaville|skin|laser|tattoo/i,
  );
  expect(ics.match(/TRANSP:TRANSPARENT/g)).toHaveLength(2);
  expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
});

it("omits past dates, checked dates, consultation and undated plans", () => {
  expect(remainingCheckIns("", [], "2027-01-27")).toEqual([]);
  expect(remainingCheckIns("2026-12-13", [45], "2027-01-27")).toEqual([
    "2027-03-13",
  ]);
  expect(remainingCheckIns("2026-12-13", [], "2027-03-13")).toEqual([
    "2027-03-13",
  ]);
  expect(remainingCheckIns("2026-12-13", [], "2027-03-14")).toEqual([]);
});
