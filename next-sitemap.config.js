const publicRoutes = [
  "/",
  "/about",
  "/blog/botox-cost-napa",
  "/cancellation-policy",
  "/contact",
  "/gallery",
  "/locations/napa",
  "/locations/vacaville",
  "/membership",
  "/napa/botox",
  "/napa/filler/",
  "/napa/hyperhidrosis/",
  "/napa/laser/",
  "/napa/chemical-peel",
  "/napa/facials",
  "/napa/hydrafacial",
  "/napa/microneedling",
  "/payment-plans",
  "/privacy-policy",
  "/promotional-terms",
  "/private-parties",
  "/services",
  "/services/botox",
  "/services/chemical-peels",
  "/services/co2-laser",
  "/services/dermal-fillers",
  "/services/facials",
  "/services/hydrafacial",
  "/services/injectables",
  "/services/iv-hydration",
  "/services/laser-treatments",
  "/services/lasers",
  "/services/lip-filler",
  "/services/microneedling",
  "/services/skin",
  "/team",
  "/terms",
  "/vacaville/botox",
  "/vacaville/chemical-peels",
  "/vacaville/facials",
  "/vacaville/filler",
  "/vacaville/hydrafacial",
  "/vacaville/iv-therapy",
  "/vacaville/laser",
  "/vacaville/microneedling",
];

/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://experiencerella.com",
  generateRobotsTxt: true,
  sitemapSize: 5000,
  // Build time is not content modification time. Omitting lastmod keeps the
  // checked-in sitemap reproducible and avoids sending crawlers a false signal.
  autoLastmod: false,
  exclude: [
    "/preview/**",
    "/napa",
    "/napa/",
    "/gift-cards/**",
    "/studio",
    "/studio/**",
    "/blog",
    "/blog/**",
    "/booking",
    "/events",
    "/upcoming-events",
    "/giveaway-terms-and-conditions",
    "/wpbc-booking-received",
    "/locations.kml",
    "/services/weight-loss",
    "/opengraph-image",
    "/twitter-image",
  ],
  changefreq: "weekly",
  priority: 0.7,
  // Build discovery can omit dynamic routes. Keep the public canonical surface,
  // especially the homepage, deterministic and let next-sitemap de-duplicate it.
  additionalPaths: async (config) =>
    Promise.all(publicRoutes.map((path) => config.transform(config, path))),
  robotsTxtOptions: {
    policies: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/studio/"],
      },
    ],
    additionalSitemaps: [],
  },
  transform: async (config, path) => {
    // These three treatment pages still belong to WordPress, whose canonical URLs
    // retain their slash. Normalize build-discovered Next routes to that same
    // public URL, without changing slashless URLs for the new site.
    const wordpressPath = [
      "/napa/filler", "/napa/hyperhidrosis", "/napa/laser",
    ].includes(path.replace(/\/$/, ""));
    const canonicalPath = wordpressPath ? `${path.replace(/\/$/, "")}/` : path;
    const priorityMap = {
      "/": 1.0,
      "/services": 0.9,
      "/locations/napa": 0.9,
      "/locations/vacaville": 0.9,
      "/napa/botox": 0.9,
      "/napa/chemical-peel": 0.9,
      "/napa/facials": 0.9,
      "/napa/hydrafacial": 0.9,
      "/napa/microneedling": 0.9,
      "/vacaville/botox": 0.9,
      "/vacaville/filler": 0.9,
      "/vacaville/laser": 0.9,
      "/vacaville/facials": 0.9,
      "/vacaville/hydrafacial": 0.9,
      "/vacaville/chemical-peels": 0.9,
      "/vacaville/microneedling": 0.9,
      "/vacaville/iv-therapy": 0.9,
      "/contact": 0.8,
      "/about": 0.8,
      "/team": 0.8,
      "/membership": 0.8,
      "/private-parties": 0.8,
      "/payment-plans": 0.7,
      "/cancellation-policy": 0.7,
    };

    return {
      loc: canonicalPath,
      ...(wordpressPath ? { trailingSlash: true } : {}),
      changefreq: path.startsWith("/blog") ? "daily" : config.changefreq,
      priority:
        priorityMap[wordpressPath ? path.replace(/\/$/, "") : path] ??
        (path.startsWith("/services/") ? 0.8 : config.priority),
      lastmod: config.autoLastmod ? new Date().toISOString() : undefined,
    };
  },
};
