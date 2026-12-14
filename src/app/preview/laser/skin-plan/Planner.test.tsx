// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { Planner } from "./Planner";
import { LASER_CLINICS } from "@/lib/lasers-category";

it("keeps a reversible, provider-led guide local and routes only to the chosen consult", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    fn(0);
    return 1;
  });
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const save = vi.spyOn(Storage.prototype, "setItem");
  const print = vi.spyOn(window, "print").mockImplementation(() => {});
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  const find = (selector: string) =>
    container.querySelector<HTMLElement>(selector);
  const tap = async (target?: HTMLElement | null) => {
    if (!target) throw new Error("Missing control");
    await act(async () => target.click());
  };
  const button = (text: string) =>
    tap(
      Array.from(container.querySelectorAll("button")).find((b) =>
        b.textContent?.includes(text),
      ),
    );
  const booking = () => find("a[target=_blank]")?.getAttribute("href");
  const text = () => container.textContent;
  const url = location.href;

  try {
    await act(async () => root.render(<Planner />));
    expect(find("form, textarea, input[type=file]")).toBeNull();
    await button("Build my guide");
    expect(booking()).toBeUndefined();
    await tap(find("input[value=vacaville]"));
    const select = container.querySelector("select")!;
    expect(text()).toContain("Tattoo removal");
    await act(async () => {
      select.value = "tattoo";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await tap(find("input[type=checkbox]"));
    await button("Use today");
    await button("Build my guide");
    expect(text()).toContain("colors of my tattoo");
    expect(text()).toContain("written consent");
    expect(text()).toContain("$100 deposit");
    expect(booking()).toBe(LASER_CLINICS.vacaville.booking);
    expect(container.querySelectorAll("time")).toHaveLength(3);
    expect(find("a[download]")?.textContent).toContain("2 calendar");
    await tap(find('input[aria-label="Day 45 reviewed"]'));
    expect(find("a[download]")?.textContent).toContain("1 calendar");
    await button("Pause guide");
    expect(find("a")).toBeNull();
    expect(find("input[type=checkbox]")?.hasAttribute("disabled")).toBe(true);
    const code = find("code")!.textContent!;
    await button("Start over");
    await tap(find("summary"));
    const entry = find("input[type=text]") as HTMLInputElement;
    entry.value = "1-wrong";
    await button("Open my guide");
    expect(find("[role=alert]")).toBeTruthy();
    entry.value = code;
    await button("Open my guide");
    expect(find("code")?.textContent).toBe(code);
    expect(text()).toContain("Paused");
    expect(text()).toContain("colors of my tattoo");
    await button("Resume guide");
    await tap(find('input[aria-label="Consultation reviewed"]'));
    expect(booking()).toBeUndefined();
    await button("Print");
    expect(print).toHaveBeenCalledOnce();
    await button("Edit guide");
    await tap(find("input[value=napa]"));
    expect(text()).not.toContain("Tattoo removal");
    await button("Clear date");
    await button("Build my guide");
    expect(booking()).toBe(LASER_CLINICS.napa.booking);
    expect(text()).not.toMatch(/tattoo|written consent/i);
    expect(text()).toContain("0 of 3 marked");
    expect(find("a[download], time")).toBeNull();
    await button("Start over");
    expect(find("input:checked, a")).toBeNull();
    expect(location.href).toBe(url);
    expect(fetch).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
