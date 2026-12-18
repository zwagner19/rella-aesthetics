// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import {
  HormoneSelfCheck,
  SELF_CHECK_GROUPS,
  SELF_CHECK_PRIVACY_LINE,
  SELF_CHECK_QUESTION_COUNT,
} from "./HormoneSelfCheck";

const source = readFileSync("src/components/blocks/HormoneSelfCheck.tsx", "utf8");
const DEPOSIT = "A $100 deposit reserves your consultation.";
const CTAS = [
  { href: "https://book.experiencerella.com/book?location=napa", label: "Book a consultation in Napa", dataCta: "service-booking" },
  { href: "https://book.experiencerella.com/book?location=vacaville", label: "Book a consultation in Vacaville", dataCta: "service-booking" },
];

it("asks about 8 inclusive yes/no questions for everyone, men and women", () => {
  expect(SELF_CHECK_QUESTION_COUNT).toBe(8);
  expect(SELF_CHECK_GROUPS.map((group) => group.title)).toEqual([
    "For everyone",
    "Often asked about by men",
    "Often asked about by women",
  ]);
  const women = SELF_CHECK_GROUPS[2].questions.join(" ");
  expect(women).toMatch(/periods/i);
  expect(women).toMatch(/hot flashes/i);
});

it("never diagnoses, scores, stores or sends answers", () => {
  // No network, storage, cookies, URL changes or analytics in the component.
  expect(source).not.toMatch(
    /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|indexedDB|history\.|location\.|gtag|dataLayer|fbq|track\(|action=/,
  );
  // The copy never diagnoses or scores.
  const copy = source.replace(/\/\*\*[\s\S]*?\*\//g, "");
  expect(copy).not.toMatch(/you have|low T confirmed|diagnos(?:ed|is shows)|score|points|out of \d|%/i);
});

it("keeps answers local, shows a friendly result with the booking CTAs, and resets", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const save = vi.spyOn(Storage.prototype, "setItem");
  const cookieBefore = document.cookie;
  const url = location.href;
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const buttonNamed = (label: string) => {
    const button = Array.from(container.querySelectorAll("button")).find((b) => b.textContent === label);
    if (!button) throw new Error(`Missing button ${label}`);
    return button;
  };
  try {
    await act(async () => root.render(<HormoneSelfCheck ctas={CTAS} depositNote={DEPOSIT} />));
    expect(container.textContent).toContain(SELF_CHECK_PRIVACY_LINE);
    expect(container.textContent?.replace(/\u2019/g, "'")).toContain("Your answers stay on this page and aren't saved or sent.");

    const radios = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    expect(radios).toHaveLength(16);
    for (const radio of radios) {
      const label = container.querySelector(`label[for="${radio.id}"]`);
      expect(label?.textContent).toMatch(/^(Yes|No)$/);
      expect(radio.closest("fieldset")?.querySelector("legend")?.textContent).toBeTruthy();
    }
    const live = container.querySelector('[aria-live="polite"]');
    const liveText = () => (live?.textContent ?? "").replace(/\u2019/g, "'");
    expect(live).not.toBeNull();
    expect(live?.textContent).toBe("");
    expect(container.querySelector("a[data-cta]")).toBeNull();

    // All "no": the gentle "you can still book" message.
    for (const radio of radios.filter((r) => r.value === "no")) await act(async () => radio.click());
    await act(async () => buttonNamed("See my next step").click());
    expect(liveText()).toContain("You can still book a consult if you'd like your levels checked.");

    // One "yes": the consult-and-labs message with both booking CTAs and the deposit note.
    await act(async () => radios[0].click());
    expect(radios[0].checked).toBe(true);
    expect(liveText()).toContain("a consult and labs can help find out what's going on");
    expect(liveText()).toContain(DEPOSIT);
    expect(liveText()).not.toMatch(/you have|low T confirmed|score/i);
    const links = Array.from(live!.querySelectorAll<HTMLAnchorElement>("a[data-cta]"));
    expect(links.map((link) => [link.getAttribute("href"), link.dataset.cta])).toEqual(
      CTAS.map((cta) => [cta.href, cta.dataCta]),
    );

    // The block never submits: it lives in a form that blocks submission,
    // and every control is a non-submit button or a radio.
    const form = container.querySelector("form")!;
    expect(form.getAttribute("action")).toBeNull();
    const submitted = new Event("submit", { cancelable: true, bubbles: true });
    form.dispatchEvent(submitted);
    expect(submitted.defaultPrevented).toBe(true);
    for (const button of Array.from(container.querySelectorAll("button"))) expect(button.type).toBe("button");

    await act(async () => buttonNamed("Clear my answers").click());
    expect(radios.some((radio) => radio.checked)).toBe(false);
    expect(live?.textContent).toBe("");

    expect(fetch).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookieBefore);
    expect(location.href).toBe(url);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
    save.mockRestore();
  }
});
