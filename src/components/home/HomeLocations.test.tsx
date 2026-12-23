import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HomeLocations } from "@/components/home/HomeLocations";

const html = renderToStaticMarkup(<HomeLocations />);

describe("HomeLocations", () => {
  it("links each clinic to its details page and its local Botox page", () => {
    expect(html).toMatch(/<a[^>]*href="\/locations\/vacaville"[^>]*>Vacaville details<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/locations\/napa"[^>]*>Napa details<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/vacaville\/botox"[^>]*>Botox in Vacaville<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/napa\/botox"[^>]*>Botox in Napa<\/a>/);
  });
});
