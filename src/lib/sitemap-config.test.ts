import type { AdditionalPathsConfig, ISitemapField } from "next-sitemap";
import { describe, expect, it } from "vitest";
import sitemapConfig from "../../next-sitemap.config.js";

describe("generated sitemap contract", () => {
  it("does not fabricate last-modified dates from the build clock", () => {
    expect(sitemapConfig.autoLastmod).toBe(false);
  });

  it("always adds the homepage and every canonical local landing page", async () => {
    const additionalPaths = sitemapConfig.additionalPaths;
    const transform = sitemapConfig.transform;
    expect(additionalPaths).toBeTypeOf("function");
    expect(transform).toBeTypeOf("function");
    if (!additionalPaths || !transform) throw new Error("Sitemap callbacks are required");

    const config = { ...sitemapConfig, transform } as AdditionalPathsConfig;
    const paths = (await additionalPaths(config)).filter(
      (entry): entry is ISitemapField => entry !== undefined,
    );
    const locations = paths.map((entry) => entry.loc);

    expect(new Set(locations).size).toBe(locations.length);
    expect(locations).toContain("/");
    expect(locations).toContain("/payment-plans");
    expect(locations).toContain("/locations/napa");
    expect(locations).not.toContain("/napa");
    expect(locations).not.toContain("/napa/");
    expect(locations).toContain("/napa/botox");
    expect(locations).not.toContain("/napa/botox/");
    expect(locations).toContain("/napa/facials");
    expect(locations).toContain("/napa/hydrafacial");
    expect(locations).not.toContain("/napa/hydrafacial/");
    expect(locations).toContain("/napa/microneedling");
    expect(locations).toContain("/napa/chemical-peel");
    expect(locations).not.toContain("/napa/chemical-peel/");
    expect(locations).not.toContain("/services/weight-loss");
    expect(locations).not.toContain("/blog");
    expect(locations).toContain("/blog/botox-cost-napa");
    for (const slug of [
      "botox",
      "chemical-peels",
      "facials",
      "filler",
      "hydrafacial",
      "iv-therapy",
      "laser",
      "microneedling",
    ]) {
      expect(locations).toContain(`/vacaville/${slug}`);
    }

    expect(paths.find((entry) => entry.loc === "/")?.priority).toBe(1);
  });

  it("keeps the three retained WordPress treatment landings on their public slash canonical", async () => {
    const transform = sitemapConfig.transform;
    if (!transform) throw new Error("Sitemap transform is required");
    const config = { ...sitemapConfig, transform } as AdditionalPathsConfig;
    for (const path of [
      "/napa/laser", "/napa/filler", "/napa/hyperhidrosis",
    ]) {
      for (const variant of [path, `${path}/`]) {
        const entry = await transform(config, variant);
        expect(entry).toMatchObject({ loc: `${path}/`, trailingSlash: true });
      }
    }
    const ordinaryPage = await transform(config, "/napa/facials");
    expect(ordinaryPage?.loc).toBe("/napa/facials");
    expect(ordinaryPage).not.toHaveProperty("trailingSlash");
    const napaMicroneedling = await transform(config, "/napa/microneedling");
    expect(napaMicroneedling).toMatchObject({ loc: "/napa/microneedling", priority: 0.9 });
    expect(napaMicroneedling).not.toHaveProperty("trailingSlash");
    const napaHydrafacial = await transform(config, "/napa/hydrafacial");
    expect(napaHydrafacial).toMatchObject({ loc: "/napa/hydrafacial", priority: 0.9 });
    expect(napaHydrafacial).not.toHaveProperty("trailingSlash");
    const napaPeel = await transform(config, "/napa/chemical-peel");
    expect(napaPeel).toMatchObject({ loc: "/napa/chemical-peel", priority: 0.9 });
    expect(napaPeel).not.toHaveProperty("trailingSlash");
  });

  it("excludes noindex records, retired URLs, Studio, and the legacy booking launcher", () => {
    for (const path of [
      "/napa",
      "/napa/",
      "/booking",
      "/events",
      "/upcoming-events",
      "/giveaway-terms-and-conditions",
      "/wpbc-booking-received",
      "/locations.kml",
      "/services/weight-loss",
      "/studio",
      "/studio/**",
      "/blog",
      "/blog/**",
    ]) {
      expect(sitemapConfig.exclude).toContain(path);
    }
  });
});
