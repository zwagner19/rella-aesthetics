import { LASERS_CONCERNS } from "@/lib/lasers-category";

export type Topic = (typeof LASERS_CONCERNS)[number]["id"] | "open";

export const questions: Record<Topic, string> = {
  open: "What would make sense for my goals, and when would you recommend waiting?",
  pigment:
    "What should we check about these spots before we decide how to approach them?",
  redness:
    "What might explain the redness, and is a laser consultation the right next step?",
  hair: "Which area are we planning for, and how would you space visits for that area?",
  texture:
    "Which changes are realistic for my skin, and how should I plan around recovery?",
  tattoo:
    "How do the size, placement and colors of my tattoo affect my options?",
};

export const steps = [
  {
    day: 0,
    name: "Consultation",
    title: "Agree on a starting point",
    text: "Discuss your goals, calendar and budget. Your provider decides whether treatment is appropriate and what, if anything, should come first.",
    photo: "Ask about a baseline photo.",
  },
  {
    day: 45,
    name: "Day 45",
    title: "Review what’s changed",
    text: "Compare your experience with your original goal. Ask whether to continue, adjust the sequence or pause.",
    photo:
      "If you chose photos, ask about matching the original lighting and angle.",
  },
  {
    day: 90,
    name: "Day 90",
    title: "Decide what comes next",
    text: "Review your starting point together. Decide whether to stop here, wait or discuss further care. Results vary.",
    photo: "Ask to compare any photos together in the clinic.",
  },
] as const;

// Calendar days, not elapsed local hours. Keep clinic dates stable across DST and travel.
export function pacificToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return [part("year"), part("month"), part("day")].join("-");
}

export function shiftDate(start: string, days: number) {
  const date = new Date(start + "T12:00:00Z");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== start
  )
    throw new Error("Invalid date");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function displayDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value + "T12:00:00Z"));
}

export function remainingCheckIns(
  start: string,
  done: number[],
  today: string,
) {
  if (!start) return [];
  return steps
    .filter(({ day }) => day > 0 && !done.includes(day))
    .map(({ day }) => shiftDate(start, day))
    .filter((date) => date >= today);
}

// All-day, free time. No address, goal, treatment, patient or invitation.
export function calendar(dates: string[], now = new Date()) {
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Rella//Personal calendar//EN",
    ...dates.flatMap((date) => [
      "BEGIN:VEVENT",
      "UID:check-in-" + date + "@experiencerella.com",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + date.replaceAll("-", ""),
      "DTEND;VALUE=DATE:" + shiftDate(date, 1).replaceAll("-", ""),
      "SUMMARY:Personal check-in",
      "DESCRIPTION:Planning reminder only. No appointment is booked.",
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
