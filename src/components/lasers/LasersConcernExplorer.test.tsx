// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { LasersConcernExplorer } from "./LasersConcernExplorer";

vi.mock("next/image", () => ({ default: () => null }));

it("resets on a clinic switch, keeps answers local and offers a safe fallback", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    fn(0);
    return 1;
  });
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const save = vi.spyOn(Storage.prototype, "setItem");
  const push = vi.spyOn(history, "pushState");
  const replace = vi.spyOn(history, "replaceState");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const click = async (label: string) => {
    const button = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.startsWith(label),
    );
    if (!button) throw new Error("Missing choice " + label);
    await act(async () => button.click());
  };
  const url = location.href;
  const booking = () =>
    container
      .querySelector("a[data-cta=service-booking]")
      ?.getAttribute("href");
  try {
    await act(async () => root.render(<LasersConcernExplorer />));
    await click("Vacaville");
    await click("Texture");
    await click("I can plan");
    expect(container.textContent).toContain("Erbium");
    expect(booking()).toBe(
      "https://book.experiencerella.com/book/vacaville/laser-consult",
    );
    await click("Change clinic");
    expect(booking()).toBeUndefined();
    await click("Napa");
    await click("Texture");
    await click("I can plan");
    expect(container.textContent).toContain("CO2 CoolPeel");
    expect(container.textContent).not.toContain("Erbium");
    expect(booking()).toBe(
      "https://book.experiencerella.com/book/napa/laser-consult",
    );
    await click("Back");
    await click("I have little");
    expect(container.textContent).toContain("a later date");
    expect(container.textContent).not.toContain("CoolPeel");
    expect(booking()).toBe(
      "https://book.experiencerella.com/book/napa/laser-consult",
    );
    expect(location.href).toEqual(url);
    expect(
      container.querySelector("form,input,textarea,select,iframe"),
    ).toBeNull();
    expect(document.cookie).toBe("");
    for (const spy of [fetch, save, push, replace])
      expect(spy).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
