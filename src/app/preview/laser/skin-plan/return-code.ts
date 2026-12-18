import { clinicConcerns, type LaserClinic } from "@/lib/lasers-category";
import { steps, type Topic } from "./plan";

export type GuideSnapshot = {
  clinic: LaserClinic;
  topic: Topic;
  date: string;
  photos: boolean;
  paused: boolean;
  done: number[];
};

// Local, reversible shorthand for a paper worksheet. No lookup, identity or
// authorization. Keep the version 1 order fixed if the clinic menu is reordered.
const topics: Topic[] = [
  "open",
  "pigment",
  "redness",
  "hair",
  "texture",
  "tattoo",
];
const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const epoch = Date.UTC(1900, 0, 1);
const day = 86_400_000;

export function returnCode(plan: GuideSnapshot) {
  // Nine bits: clinic, topic (3), photo question, paused, three checkboxes.
  const flags =
    (plan.clinic === "vacaville" ? 256 : 0) +
    topics.indexOf(plan.topic) * 32 +
    (plan.photos ? 16 : 0) +
    (plan.paused ? 8 : 0) +
    steps.reduce(
      (mask, s, i) => (plan.done.includes(s.day) ? mask + 2 ** i : mask),
      0,
    );
  const date = plan.date
    ? (Date.parse(plan.date + "T00:00:00Z") - epoch) / day + 1
    : 0;
  // A check digit calculation detects transcription errors. This is not encryption.
  let n = (date * 512 + flags) * 97 + 37;
  let code = "";
  for (let i = 0; i < 8; i++) {
    code = alphabet[n % 32] + code;
    n = Math.floor(n / 32);
  }
  return "1-" + code.slice(0, 4) + "-" + code.slice(4);
}

export function readCode(input: string): GuideSnapshot | null {
  const code = input.toUpperCase().replace(/[\s-]/g, "");
  if (code.length !== 9 || code[0] !== "1") return null;
  let n = 0;
  for (const c of code.slice(1)) {
    const digit = alphabet.indexOf(c);
    if (digit < 0) return null;
    n = n * 32 + digit;
  }
  if (n % 97 !== 37) return null;
  const value = (n - 37) / 97;
  const dateIndex = Math.floor(value / 512);
  const flags = value % 512;
  if (dateIndex > (Date.UTC(9998, 11, 31) - epoch) / day + 1) return null;
  const date = dateIndex
    ? new Date(epoch + (dateIndex - 1) * day).toISOString().slice(0, 10)
    : "";
  const clinic = flags & 256 ? "vacaville" : "napa";
  const topic = topics[(flags >> 5) & 7];
  if (
    !topic ||
    (topic !== "open" && !clinicConcerns(clinic).some((c) => c.id === topic))
  )
    return null;
  return {
    clinic,
    topic,
    date,
    photos: Boolean(flags & 16),
    paused: Boolean(flags & 8),
    done: steps.filter((_, i) => flags & (1 << i)).map((s) => s.day),
  };
}
