import { INSIGHTS_COOKIE } from "./website-insights-contract";
import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { servicePages } from "./service-data";
import { LOCAL_EDITORIAL_POSTS } from "./local-editorial-posts";
import { WORDPRESS_LANDINGS } from "../../edge/controlled-launch-worker.mjs";
import { requestClinicBookingEntry } from "./clinic-booking-entry";
import {
  AD_ATTRIBUTION_REVOCATION_COOKIE,
  AD_USER_DATA_DENIED_COOKIE,
  AESTHETICS_ATTRIBUTION_ENDPOINT,
  AESTHETICS_CONSENT_COOKIE,
  AESTHETICS_SOURCE_CONSENT_COOKIE,
  AESTHETICS_ANALYTICS_CONSENT_COOKIE,
  hasAestheticsAnalyticsConsent,
  AestheticsAttributionController,
  aestheticsCampaignLabels,
  aestheticsSourceEvidence,
  boundedCampaignLabel,
  cleanAestheticsBookingHref,
  hasEligibleAestheticsPaidClick,
  isApprovedAestheticsPage,
  stripAestheticsAttribution,
  type AestheticsAttributionRuntime,
  type AestheticsConsentMessage,
  type AestheticsConsentView,
  type AttributionFetchResponse,
} from "./aesthetics-attribution";

const NOW = 1_800_000_000_000;
const GRANT_RESPONSE = {
  ok: true,
  attributionId: "attr_opaque_server_value",
  consentAdUserData: "granted",
  clickIdentifiersStored: true,
};
const SOURCE_RESPONSE = {
  ok: true,
  attributionId: "attr_opaque_source_value",
  consentAdUserData: "granted",
  sourceStored: true,
  clickIdentifiersStored: false,
};
const DENY_RESPONSE = {
  ok: true,
  consentAdUserData: "denied",
  clickIdentifiersStored: false,
  revocationFinalized: true,
  revoked: true,
};

type DeferredResponse = {
  promise: Promise<Record<string, unknown>>;
  resolve(value: Record<string, unknown>): void;
};

function deferredResponse(): DeferredResponse {
  let resolve = (value: Record<string, unknown>) => {
    void value;
  };
  const promise = new Promise<Record<string, unknown>>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

class FakeRuntime implements AestheticsAttributionRuntime {
  href = "https://experiencerella.com/napa/botox/";
  referringHref = "";
  host = "experiencerella.com";
  cookies = new Map<string, string>();
  cookieWrites: string[] = [];
  requests: Array<{ input: string; init: RequestInit; body: Record<string, unknown> }> = [];
  responses: Array<Record<string, unknown> | Promise<Record<string, unknown>>> = [];
  replacements: string[] = [];
  navigations: string[] = [];
  publications: AestheticsConsentMessage[] = [];
  timers = new Map<number, () => void>();
  rejectedCookies = new Set<string>();
  httpFailures = 0;
  randomSeed = 1;
  private nextTimer = 1;

  currentHref = () => this.href;
  referrer = () => this.referringHref;
  hostname = () => this.host;
  cookieHeader = () =>
    [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
  writeCookie = (serialized: string) => {
    this.cookieWrites.push(serialized);
    const pair = serialized.split(";", 1)[0];
    const equals = pair.indexOf("=");
    const name = pair.slice(0, equals);
    const value = pair.slice(equals + 1);
    if (this.rejectedCookies.has(name)) return;
    if (/Max-Age=0/i.test(serialized)) this.cookies.delete(name);
    else this.cookies.set(name, value);
  };
  replaceHref = (href: string) => {
    this.href = href;
    this.replacements.push(href);
  };
  navigate = (href: string) => {
    this.navigations.push(href);
  };
  fetch = async (
    input: string,
    init: RequestInit,
  ): Promise<AttributionFetchResponse> => {
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    this.requests.push({ input, init, body });
    if (this.httpFailures > 0) {
      this.httpFailures -= 1;
      return { ok: false, json: async () => ({}) };
    }
    const next = this.responses.shift() ?? DENY_RESPONSE;
    const value = await next;
    return { ok: true, json: async () => value };
  };
  randomBytes = (length: number) => {
    const bytes = new Uint8Array(length);
    bytes.fill(this.randomSeed);
    this.randomSeed += 1;
    return bytes;
  };
  now = () => NOW;
  setTimer = (work: () => void) => {
    const id = this.nextTimer;
    this.nextTimer += 1;
    this.timers.set(id, work);
    return id;
  };
  clearTimer = (timer: unknown) => {
    this.timers.delete(timer as number);
  };
  publish = (message: AestheticsConsentMessage) => {
    this.publications.push(message);
  };

  setChoice(choice: "granted" | "denied", widerPurpose = true) {
    this.cookies.set(
      AESTHETICS_CONSENT_COOKIE,
      `v1.${choice}.${Math.floor(NOW / 1000)}`,
    );
    if (choice === "granted" && widerPurpose) {
      const handle = `rvh_${"A".repeat(43)}`;
      this.cookies.set(AD_ATTRIBUTION_REVOCATION_COOKIE, handle);
      this.cookies.set(AESTHETICS_SOURCE_CONSENT_COOKIE, `v1.granted.${Math.floor(NOW / 1000)}.${handle}`);
      this.cookies.set(AESTHETICS_ANALYTICS_CONSENT_COOKIE, `v1.granted.${Math.floor(NOW / 1000)}.${handle}`);
      this.cookies.set(INSIGHTS_COOKIE, `v1.granted.${Math.floor(NOW / 1000)}.${handle}`);
    }
  }
}

function observe(controller: AestheticsAttributionController) {
  let current: AestheticsConsentView | null = null;
  controller.subscribe((view) => {
    current = view;
  });
  return () => current as AestheticsConsentView | null;
}

async function settle() {
  for (let index = 0; index < 8; index += 1) await Promise.resolve();
}

describe("clinic booking-link entry and source consent", () => {
  it.each(["granted", "denied"] as const)("opens the Linktree entry immediately without replay after a later %s choice", async choice => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/#book-now";
    runtime.referringHref = "https://linktr.ee/experiencerella";
    runtime.responses.push(choice === "granted" ? SOURCE_RESPONSE : DENY_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    const opened: unknown[] = [];
    controller.start();
    requestClinicBookingEntry(controller, {
      currentHref: runtime.currentHref,
      replaceHref: runtime.replaceHref,
      open: intent => { opened.push(intent); },
    });
    expect(opened).toEqual([{}]);
    expect(runtime.cookieWrites).toHaveLength(0);
    expect(runtime.requests).toHaveLength(0);
    if (choice === "granted") await controller.accept();
    else await controller.deny();
    await settle();
    expect(opened).toEqual([{}]);
    expect(runtime.href).toBe("https://experiencerella.com/");
    if (choice === "granted") expect(runtime.requests[0].body).toMatchObject({ location: "unknown", utm_source: "other", utm_medium: "referral" });
    else expect(runtime.requests.every(request => !Object.hasOwn(request.body, "sourceEvidence"))).toBe(true);
    controller.destroy();
  });

  it.each(["napa", "vacaville"] as const)("waits for a %s source acknowledgement before opening the existing modal", async location => {
    const runtime = new FakeRuntime();
    runtime.href = `https://experiencerella.com/locations/${location}?booking=open&utm_source=google_business_profile&utm_medium=organic`;
    const acknowledgement = deferredResponse();
    runtime.responses.push(acknowledgement.promise);
    const controller = new AestheticsAttributionController(runtime);
    const opened: unknown[] = [];
    const entryRuntime = { currentHref: runtime.currentHref, replaceHref: runtime.replaceHref, open: (intent: unknown) => { opened.push(intent); } };
    controller.start();
    const accepting = controller.accept();
    requestClinicBookingEntry(controller, entryRuntime);
    requestClinicBookingEntry(controller, entryRuntime);
    expect(runtime.requests).toHaveLength(0);
    expect(opened).toHaveLength(0);
    expect(runtime.href).toContain("booking=open");

    await settle();
    expect(runtime.requests[0].body).toMatchObject({ location, utm_source: "google_business_profile", utm_medium: "organic", consentAdUserData: "granted" });
    expect(opened).toHaveLength(0);
    acknowledgement.resolve(SOURCE_RESPONSE);
    await accepting;
    expect(opened).toEqual([{ location }]);
    expect(runtime.href).not.toContain("booking=");
    expect(runtime.navigations).toHaveLength(0);
    requestClinicBookingEntry(controller, entryRuntime);
    expect(opened).toHaveLength(1);
  });

  it.each(["napa", "vacaville"] as const)("opens %s normally after declining measurement", async location => {
    const runtime = new FakeRuntime();
    runtime.href = `https://experiencerella.com/locations/${location}?booking=open&utm_source=sms&utm_medium=sms`;
    const controller = new AestheticsAttributionController(runtime);
    const opened: unknown[] = [];
    controller.start();
    const declining = controller.deny();
    requestClinicBookingEntry(controller, { currentHref: runtime.currentHref, replaceHref: runtime.replaceHref, open: (intent: unknown) => { opened.push(intent); } });
    await declining;
    expect(opened).toEqual([{ location }]);
    expect(runtime.requests.every(request => request.body.consentAdUserData === "denied" && !("utm_source" in request.body))).toBe(true);
    expect(runtime.href).not.toContain("booking=");
  });

  it("does not open a stale entry when the visitor navigates away during a cookie choice", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/locations/napa?booking=open&utm_source=sms&utm_medium=sms";
    const controller = new AestheticsAttributionController(runtime);
    const opened: unknown[] = [];
    controller.start();
    const declining = controller.deny();
    requestClinicBookingEntry(controller, { currentHref: runtime.currentHref, replaceHref: runtime.replaceHref, open: (intent: unknown) => { opened.push(intent); } });
    runtime.href = "https://experiencerella.com/services";
    controller.reconcileNavigation();
    await declining;
    expect(opened).toHaveLength(0);
  });

  it("opens an undecided entry only once through controller effect replay", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/locations/napa?booking=open&utm_source=sms&utm_medium=sms";
    const opened: unknown[] = [];
    const entryRuntime = { currentHref: runtime.currentHref, replaceHref: runtime.replaceHref, open: (intent: unknown) => { opened.push(intent); } };
    const first = new AestheticsAttributionController(runtime);
    first.start();
    requestClinicBookingEntry(first, entryRuntime);
    first.destroy();
    const replayed = new AestheticsAttributionController(runtime);
    replayed.start();
    requestClinicBookingEntry(replayed, entryRuntime);
    await replayed.deny();
    expect(opened).toEqual([{ location: "napa" }]);
  });

  it.each(["napa", "vacaville"])("lets an undecided visitor use %s without a receipt, attribution or replay", async location => {
    const runtime = new FakeRuntime();
    runtime.href = `https://experiencerella.com/locations/${location}?booking=open&gclid=ignored`;
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    const opened: unknown[] = [];
    const entry = { currentHref: runtime.currentHref, replaceHref: runtime.replaceHref, open: (intent: unknown) => opened.push(intent) };
    controller.start();
    requestClinicBookingEntry(controller, entry);
    await controller.prepareBooking();
    requestClinicBookingEntry(controller, entry);
    expect(opened).toEqual([{ location }]);
    expect(runtime.cookieWrites).toEqual([]);
    expect(runtime.requests).toEqual([]);
    expect(runtime.publications).toEqual([]);
    expect(view()).toMatchObject({ mode: "panel", phase: "choice", choice: "unknown", status: "" });
    await controller.deny();
    expect(opened).toHaveLength(1);
  });

  it("opens a same-document legacy entry once while sharing the in-flight source capture", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?utm_source=referral&utm_medium=referral";
    runtime.setChoice("granted");
    const acknowledgement = deferredResponse();
    runtime.responses.push(acknowledgement.promise);
    const controller = new AestheticsAttributionController(runtime);
    const opened: unknown[] = [];
    const entryRuntime = { currentHref: runtime.currentHref, replaceHref: runtime.replaceHref, open: (intent: unknown) => { opened.push(intent); } };
    controller.start();
    await settle();
    expect(runtime.requests).toHaveLength(1);

    runtime.href += "#book-now";
    // Browsers can dispatch both popstate and hashchange for one history move.
    for (let event = 0; event < 2; event += 1) {
      controller.reconcileNavigation();
      requestClinicBookingEntry(controller, entryRuntime);
    }
    await settle();
    expect(runtime.requests).toHaveLength(1);
    expect(opened).toEqual([]);
    acknowledgement.resolve(SOURCE_RESPONSE);
    await controller.prepareBooking();
    expect(opened).toEqual([{}]);
    expect(runtime.href).toBe("https://experiencerella.com/");
    controller.reconcileNavigation();
    requestClinicBookingEntry(controller, entryRuntime);
    expect(runtime.requests).toHaveLength(1);
    expect(opened).toHaveLength(1);
  });

  it("opens a later same-document legacy entry with measurement already declined", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/";
    runtime.setChoice("denied");
    const controller = new AestheticsAttributionController(runtime);
    const opened: unknown[] = [];
    const entryRuntime = { currentHref: runtime.currentHref, replaceHref: runtime.replaceHref, open: (intent: unknown) => { opened.push(intent); } };
    controller.start();
    await settle();
    runtime.href += "#book-now";
    for (let event = 0; event < 2; event += 1) {
      controller.reconcileNavigation();
      requestClinicBookingEntry(controller, entryRuntime);
    }
    expect(opened).toEqual([{}]);
    expect(runtime.requests.every(request => request.body.consentAdUserData === "denied" && !("utm_source" in request.body))).toBe(true);
    expect(runtime.href).toBe("https://experiencerella.com/");
  });
});

describe("paid aesthetics eligibility and URL boundaries", () => {
  it("covers Next marketing routes while classifying retained WordPress sitemap pages separately", async () => {
    const app = join(__dirname, "..", "app");
    function staticPages(directory: string, segments: string[] = []): string[] {
      return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        if (entry.isFile()) return entry.name === "page.tsx" ? [`/${segments.join("/")}`] : [];
        if (!entry.isDirectory() || entry.name.includes("[")) return [];
        return staticPages(join(directory, entry.name), entry.name.startsWith("(") ? segments : [...segments, entry.name]);
      });
    }
    const require = createRequire(import.meta.url);
    const sitemap = require("../../next-sitemap.config.js") as { additionalPaths(config: unknown): Promise<Array<{ loc: string }>> };
    const sitemapPaths = (await sitemap.additionalPaths(sitemap)).map(item => item.loc);
    // Only pages still served by WordPress are outside the site's consent controller.
    for (const path of ["/napa/laser", "/napa/laser/"]) {
      expect(isApprovedAestheticsPage("experiencerella.com", path)).toBe(true);
    }
    const retainedWordPressPages = new Set<string>(WORDPRESS_LANDINGS);
    const isWordPressLanding = (path: string) => retainedWordPressPages.has(path.replace(/\/$/, ""));
    const wordpressSitemapPaths = sitemapPaths.filter(isWordPressLanding);
    expect(wordpressSitemapPaths).toHaveLength(WORDPRESS_LANDINGS.length);
    expect(new Set(wordpressSitemapPaths.map(path => path.replace(/\/$/, "")))).toEqual(retainedWordPressPages);
    // The event entry form and editorial previews deliberately exclude attribution.
    const untracked = new Set(["/merriment-on-main", "/merriment-on-main/scratcher", "/preview/napa/laser", "/preview/laser/skin-plan", "/preview/laser/different-tools"]);
    for (const path of untracked) {
      expect(sitemapPaths).not.toContain(path);
      expect(isApprovedAestheticsPage("experiencerella.com", path), path).toBe(false);
    }
    const routes = [
      ...staticPages(app).filter(path => !untracked.has(path) && !["/booking", "/wpbc-booking-received"].includes(path) && !path.startsWith("/gift-cards/black-friday/demo")),
      ...sitemapPaths.filter(path => !isWordPressLanding(path)),
      ...servicePages.filter(service => service.slug !== "weight-loss").map(service => `/services/${service.slug}`),
      ...LOCAL_EDITORIAL_POSTS.map(post => `/blog/${post.slug}`),
    ];
    for (const path of new Set(routes)) expect(isApprovedAestheticsPage("experiencerella.com", path), path).toBe(true);
    expect(routes).toContain("/membership");
    expect(isApprovedAestheticsPage("experiencerella.com", "/memberships")).toBe(false);
    expect(isApprovedAestheticsPage("experiencerella.com", "/packages")).toBe(false);
    for (const path of WORDPRESS_LANDINGS.filter(path => path !== "/napa/botox")) {
      expect(isApprovedAestheticsPage("experiencerella.com", path), path).toBe(false);
    }
  });

  it("authorizes exact public aesthetics hosts and marketing routes", () => {
    expect(
      isApprovedAestheticsPage("experiencerella.com", "/napa/botox"),
    ).toBe(true);
    expect(
      isApprovedAestheticsPage("experiencerella.com", "/napa/botox/"),
    ).toBe(true);
    expect(
      isApprovedAestheticsPage("experiencerella.com", "/NAPA//BOTOX/"),
    ).toBe(true);
    expect(
      isApprovedAestheticsPage("www.experiencerella.com", "/napa/botox"),
    ).toBe(true);
    expect(
      isApprovedAestheticsPage("experiencerella.com", "/napa/botox/extra"),
    ).toBe(false);
  });

  it("normalizes the documented GCLID/GBRAID pair while rejecting conflicting or malformed IDs", () => {
    expect(hasEligibleAestheticsPaidClick("?gclid=valid.click-1")).toBe(true);
    expect(hasEligibleAestheticsPaidClick("?gbraid=valid_click~2")).toBe(true);
    expect(hasEligibleAestheticsPaidClick("?gclid=one&gbraid=two")).toBe(true);
    expect(hasEligibleAestheticsPaidClick("?gbraid=two&gclid=one")).toBe(true);
    expect(hasEligibleAestheticsPaidClick("?gclid=one&gbraid=bad%20value")).toBe(false);
    expect(hasEligibleAestheticsPaidClick("?gclid=one&gbraid=two&gbraid=three")).toBe(false);
    expect(hasEligibleAestheticsPaidClick("?gclid=one&gbraid=two&wbraid=three")).toBe(false);
    expect(hasEligibleAestheticsPaidClick("?gbraid=one&wbraid=two")).toBe(false);
    expect(hasEligibleAestheticsPaidClick("?campaignid=123")).toBe(false);
    expect(hasEligibleAestheticsPaidClick("?gclid=a&wbraid=b")).toBe(false);
    expect(hasEligibleAestheticsPaidClick("?gclid=a&gclid=b")).toBe(false);
    expect(hasEligibleAestheticsPaidClick("?gclid=person@example.com")).toBe(false);
    expect(hasEligibleAestheticsPaidClick(`?gclid=${"x".repeat(201)}`)).toBe(false);
  });

  it("cleans only attribution fields and only sanitizes Rella booking links", () => {
    const landing = stripAestheticsAttribution(
      "https://experiencerella.com/napa/botox?gclid=secret&utm_term=tox&ref=hero#book",
    );
    expect(landing).toBe(
      "https://experiencerella.com/napa/botox?ref=hero#book",
    );
    expect(
      cleanAestheticsBookingHref(
        "https://book.experiencerella.com/book/napa/botox?gclid=secret&ref=hero",
      ),
    ).toBe(
      "https://book.experiencerella.com/book/napa/botox?ref=hero",
    );
    expect(
      cleanAestheticsBookingHref("https://example.com/book?gclid=secret"),
    ).toBe("https://example.com/book?gclid=secret");
  });
});

describe("consent-safe aesthetics capture", () => {
  it.each(["napa", "vacaville"])("keeps the paired Google click through consent and booking at %s", async clinic => {
    const runtime = new FakeRuntime();
    runtime.href = `https://experiencerella.com/locations/${clinic}?gbraid=Fixture.Braid&gclid=Fixture.Click&gad_campaignid=123`;
    runtime.referringHref = "https://www.google.com/";
    const acknowledgement = deferredResponse();
    runtime.responses.push(acknowledgement.promise);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    expect(runtime.requests).toHaveLength(0);
    const accepting = controller.accept();
    await settle();
    expect(runtime.requests[0].body).toMatchObject({
      location: clinic, consentAdUserData: "granted", gclid: "Fixture.Click", campaignid: "123",
      sourceEvidence: "google_click", utm_source: "google", utm_medium: "cpc",
    });
    expect(runtime.requests[0].body).not.toHaveProperty("gbraid");
    expect(runtime.requests[0].body).not.toHaveProperty("wbraid");
    expect(runtime.href).toContain("gclid=");
    let ready = false;
    const booking = controller.prepareBooking().then(() => { ready = true; });
    await settle();
    expect(ready).toBe(false);
    acknowledgement.resolve(GRANT_RESPONSE);
    await accepting;
    await booking;
    expect(runtime.href).not.toMatch(/gclid|gbraid|campaignid/);
    expect(runtime.cookieWrites.join("\n")).not.toMatch(/Fixture.Click|Fixture.Braid/);
  });

  it.each(["?gclid=a&wbraid=b", "?gbraid=a&wbraid=b", "?gclid=a&gclid=b", "?gclid=bad%20id"])("does not relabel a rejected click as organic: %s", search => {
    expect(aestheticsSourceEvidence(search, "https://www.google.com/")).toEqual({
      sourceEvidence: "utm", utm_source: "other", utm_medium: "unknown",
    });
  });

  it.each([
    ["/", "unknown"], ["/services", "unknown"], ["/contact", "unknown"],
    ["/services/microneedling", "unknown"], ["/napa/facials", "napa"], ["/napa/chemical-peel", "napa"],
    ["/locations/napa", "napa"], ["/vacaville/facials", "vacaville"],
    ["/locations/vacaville", "vacaville"],
  ])("captures only bounded IDs with truthful acquisition clinic at %s", async (path, location) => {
    const runtime = new FakeRuntime();
    runtime.href = `https://experiencerella.com${path}?gclid=bounded-click&campaignid=123&utm_term=clinical-detail&phone=7075550100`;
    runtime.responses.push(GRANT_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    expect(runtime.requests).toHaveLength(0);
    await controller.accept();
    expect(runtime.requests[0].body).toEqual({
      location, consentAdUserData: "granted", gclid: "bounded-click", campaignid: "123",
      sourceEvidence: "google_click", utm_source: "google", utm_medium: "cpc",
      revocationHandle: expect.stringMatching(/^rvh_[A-Za-z0-9_-]{43}$/),
    });
    expect(JSON.stringify(runtime.requests[0].body)).not.toContain(path === "/" ? "clinical-detail" : path);
    expect(runtime.cookieWrites.join("\n")).not.toContain("bounded-click");
    expect(runtime.requests[0].init.referrerPolicy).toBe("origin");
  });

  it.each(["/locations/vacaville", "/napa/botox"])("keeps an unconsented click only in memory across public soft navigation to %s", async path => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?gclid=neutral-entry&campaignid=123";
    runtime.responses.push(GRANT_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    runtime.href = `https://experiencerella.com${path}`;
    controller.reconcileNavigation();
    expect(view()).toMatchObject({ mode: "panel", phase: "choice" });
    expect(runtime.requests).toHaveLength(0);
    expect(runtime.cookieWrites).toHaveLength(0);
    await controller.accept();
    expect(runtime.requests[0].body).toMatchObject({ gclid: "neutral-entry", location: "unknown" });
    expect(runtime.href).toBe(`https://experiencerella.com${path}`);
  });

  it("finishes capture before a new cart and preserves the in-site booking action", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?gclid=slow-capture";
    const pending = deferredResponse();
    runtime.responses.push(pending.promise);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    const accepting = controller.accept();
    let openedInSite = 0;
    expect(controller.guardBookingNavigation("https://book.experiencerella.com/book", () => { openedInSite += 1; })).toBe(true);
    await settle();
    let ready = false;
    const preparing = controller.prepareBooking().then(() => { ready = true; });
    runtime.href = "https://experiencerella.com/services";
    controller.reconcileNavigation();
    await settle();
    expect(ready).toBe(false);
    expect(openedInSite).toBe(0);
    expect(runtime.requests).toHaveLength(1);
    pending.resolve(GRANT_RESPONSE);
    await Promise.all([accepting, preparing]);
    expect(ready).toBe(true);
    expect(openedInSite).toBe(1);
    expect(runtime.navigations).toHaveLength(0);
  });

  it("allows direct and guided booking without requiring or recording an advertising choice", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?gclid=unresolved";
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    let replayed = 0;
    const destination = "https://book.experiencerella.com/book";
    expect(controller.guardBookingNavigation(destination)).toBe(false);
    expect(controller.guardBookingNavigation(destination, () => { replayed += 1; })).toBe(false);
    await expect(controller.prepareBooking()).resolves.toBeUndefined();
    expect(runtime.cookieWrites).toHaveLength(0);
    expect(runtime.requests).toHaveLength(0);
    await controller.deny();
    expect(runtime.navigations).toEqual([]);
    expect(replayed).toBe(0);
    await expect(controller.prepareBooking()).resolves.toBeUndefined();
    expect(runtime.requests[0].body).not.toHaveProperty("gclid");
  });

  it("does not let an older capture acknowledge a newer paid entry or unblock its cart", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?gclid=first-entry";
    const first = deferredResponse(); const second = deferredResponse();
    runtime.responses.push(first.promise, second.promise);
    runtime.setChoice("granted");
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    await settle();
    let ready = false;
    const preparing = controller.prepareBooking().then(() => { ready = true; });
    runtime.href = "https://experiencerella.com/vacaville/facials?gbraid=new-entry";
    controller.reconcileNavigation();
    first.resolve(GRANT_RESPONSE);
    await settle();
    expect(ready).toBe(false);
    expect(runtime.requests).toHaveLength(2);
    expect(runtime.requests[1].body).toMatchObject({ location: "vacaville", gbraid: "new-entry" });
    expect(runtime.publications).toHaveLength(0);
    second.resolve(GRANT_RESPONSE);
    await preparing;
    expect(ready).toBe(true);
    expect(runtime.href).not.toContain("gbraid");
  });

  it("discards pending identifiers when leaving the public aesthetics surface", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?gclid=discard-me";
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    runtime.href = "https://experiencerella.com/services/weight-loss";
    controller.reconcileNavigation();
    runtime.href = "https://experiencerella.com/contact";
    controller.reconcileNavigation();
    await controller.accept();
    expect(view()).toMatchObject({ mode: "reopen", phase: "granted" });
    expect(runtime.requests).toHaveLength(0);
  });

  it("offers the existing choice without collecting an ordinary visitor before consent", () => {
    const runtime = new FakeRuntime();
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);

    controller.start();

    expect(view()).toMatchObject({ mode: "panel", phase: "choice" });
    expect(runtime.requests).toHaveLength(0);
    expect(runtime.cookieWrites).toHaveLength(0);
  });

  it.each([
    ["experiencerella.com", "/napa/botox/extra"],
    ["experiencerella.com", "/napa/botoxx"],
    ["experiencerella.com", "/services/weight-loss"],
    ["experiencerella.com", "/booking"],
    ["experiencerella.com", "/studio"],
    ["experiencerella.com", "/api/leads"],
    ["experiencerella.com", "/secure-card"],
    ["experiencerella.com", "/wpbc-booking-received"],
    ["experiencerella.com.evil.test", "/napa/botox"],
    ["weightloss.experiencerella.com", "/"],
    ["rella-napa-botox-release.vercel.app", "/napa/botox"],
    ["rella-aesthetics-preview.vercel.app", "/"],
  ])(
    "keeps a paid click inert outside the exact public surface: %s%s",
    (host, path) => {
      const runtime = new FakeRuntime();
      runtime.host = host;
      runtime.href = `https://${host}${path}?gclid=must-stay-inert&campaignid=123`;
      runtime.setChoice("granted");
      const controller = new AestheticsAttributionController(runtime);
      const view = observe(controller);

      controller.start();

      expect(view()).toMatchObject({ mode: "hidden", phase: "hidden" });
      expect(runtime.requests).toHaveLength(0);
      expect(runtime.cookieWrites).toHaveLength(0);
      expect(runtime.replacements).toHaveLength(0);
      expect(runtime.publications).toHaveLength(0);
    },
  );

  it("shows a compact choice without any pre-consent POST", () => {
    const runtime = new FakeRuntime();
    runtime.href =
      "https://experiencerella.com/napa/botox/?gclid=paid-click&campaignid=123";
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);

    controller.start();

    expect(view()).toMatchObject({ mode: "panel", phase: "choice" });
    expect(runtime.requests).toHaveLength(0);
    expect(runtime.cookieWrites).toHaveLength(0);
  });

  it("posts only approved bounded fields after grant and cleans after acknowledgement", async () => {
    const runtime = new FakeRuntime();
    runtime.href =
      "https://experiencerella.com/napa/botox/?gclid=paid-click.1" +
      "&campaignid=123&gad_adgroupid=456&utm_term=do-not-forward&email=person@example.com";
    runtime.responses.push(GRANT_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();

    await controller.accept();

    expect(runtime.requests).toHaveLength(1);
    const request = runtime.requests[0];
    expect(request.input).toBe(AESTHETICS_ATTRIBUTION_ENDPOINT);
    expect(request.init).toMatchObject({
      method: "POST",
      credentials: "include",
      referrerPolicy: "origin",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
    });
    expect(request.body).toEqual({
      location: "napa",
      consentAdUserData: "granted",
      revocationHandle: expect.stringMatching(/^rvh_[A-Za-z0-9_-]{43}$/),
      gclid: "paid-click.1",
      campaignid: "123",
      adgroupid: "456",
      sourceEvidence: "google_click",
      utm_source: "google",
      utm_medium: "cpc",
    });
    expect(runtime.href).toBe(
      "https://experiencerella.com/napa/botox/?email=person%40example.com",
    );
    expect(view()).toMatchObject({ mode: "reopen", phase: "granted" });
    expect(runtime.cookieWrites.join("\n")).not.toContain("paid-click.1");
  });

  it("denies without any identifiers and strips them immediately", async () => {
    const runtime = new FakeRuntime();
    runtime.href =
      "https://experiencerella.com/napa/botox/?wbraid=raw-denied-id" +
      "&campaignid=123&utm_campaign=raw-campaign&ref=ad";
    runtime.responses.push(DENY_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();

    const denial = controller.deny();
    expect(runtime.href).toBe(
      "https://experiencerella.com/napa/botox/?ref=ad",
    );
    await denial;

    expect(runtime.requests).toHaveLength(1);
    expect(runtime.requests[0].body).toEqual({
      location: "napa",
      consentAdUserData: "denied",
    });
    const writesAndBody = `${runtime.cookieWrites.join("\n")}\n${JSON.stringify(runtime.requests[0].body)}`;
    expect(writesAndBody).not.toContain("raw-denied-id");
    expect(writesAndBody).not.toContain("raw-campaign");
    expect(runtime.cookies.get(AD_USER_DATA_DENIED_COOKIE)).toBe("1");
    expect(view()).toMatchObject({ mode: "reopen", phase: "denied" });
  });

  it("revokes a prior grant with its opaque handle and no click fields", async () => {
    const runtime = new FakeRuntime();
    const handle = `rvh_${"A".repeat(43)}`;
    runtime.setChoice("granted");
    runtime.cookies.set(AD_ATTRIBUTION_REVOCATION_COOKIE, handle);
    runtime.responses.push(DENY_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();

    await controller.deny();

    expect(runtime.requests[0].body).toEqual({
      location: "napa",
      consentAdUserData: "denied",
      revocationHandle: handle,
    });
    expect(Object.keys(runtime.requests[0].body)).toEqual([
      "location",
      "consentAdUserData",
      "revocationHandle",
    ]);
    expect(runtime.publications).toContainEqual({
      denialRequested: true,
      version: 1,
    });
  });

  it("captures both clinics once per entry and leaves internal navigation unchanged", async () => {
    const runtime = new FakeRuntime();
    runtime.setChoice("granted");
    runtime.href =
      "https://experiencerella.com/napa/botox/?gclid=first-click";
    runtime.responses.push(GRANT_RESPONSE, GRANT_RESPONSE);
    const first = new AestheticsAttributionController(runtime);
    first.start();
    await settle();
    expect(runtime.requests).toHaveLength(1);
    expect(runtime.href).not.toContain("gclid");
    runtime.href =
      "https://experiencerella.com/vacaville/facials/?gbraid=second-click&gad_campaignid=999";
    first.reconcileNavigation();
    await settle();
    expect(runtime.requests).toHaveLength(2);
    expect(runtime.requests[1].body).toMatchObject({ location: "vacaville", gbraid: "second-click", campaignid: "999" });
    expect(runtime.href).not.toContain("gbraid");

    runtime.href = "https://experiencerella.com/services";
    first.reconcileNavigation();
    await settle();
    expect(runtime.requests).toHaveLength(2);
    first.destroy();

    runtime.responses.push(SOURCE_RESPONSE);
    const refreshed = new AestheticsAttributionController(runtime);
    refreshed.start();
    await settle();
    expect(runtime.requests).toHaveLength(3);
    expect(runtime.requests[2].body).toMatchObject({
      sourceEvidence: "direct_or_unknown", utm_source: "direct_or_unknown", utm_medium: "none",
    });
    expect(runtime.requests[2].body).not.toHaveProperty("gclid");
  });

  it("holds a booking while grant is pending, then navigates with a clean URL", async () => {
    const runtime = new FakeRuntime();
    runtime.href =
      "https://experiencerella.com/napa/botox/?gclid=pending-click";
    const pending = deferredResponse();
    runtime.responses.push(pending.promise);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    const accepting = controller.accept();

    expect(
      controller.guardBookingNavigation(
        "https://book.experiencerella.com/book/napa/botox?gclid=must-not-cross&ref=sticky",
      ),
    ).toBe(true);
    await settle();
    expect(runtime.navigations).toHaveLength(0);

    controller.reconcileNavigation();
    await settle();
    expect(runtime.requests).toHaveLength(1);

    pending.resolve(GRANT_RESPONSE);
    await accepting;
    expect(runtime.navigations).toEqual([
      "https://book.experiencerella.com/book/napa/botox?ref=sticky",
    ]);
  });

  it("does not resume a held booking if neither denial path is confirmed", async () => {
    const runtime = new FakeRuntime();
    runtime.href =
      "https://experiencerella.com/napa/botox/?gclid=blocked-click";
    runtime.rejectedCookies.add(AD_USER_DATA_DENIED_COOKIE);
    runtime.httpFailures = 1;
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    const declining = controller.deny();
    expect(
      controller.guardBookingNavigation(
        "https://book.experiencerella.com/book/napa/botox",
      ),
    ).toBe(true);

    await declining;

    expect(runtime.navigations).toHaveLength(0);
    expect(view()).toMatchObject({ mode: "panel", phase: "error" });
    expect(view()?.status).toMatch(/Booking is paused/);
  });

  it("rotates a revoked handle before future paid capture", async () => {
    const runtime = new FakeRuntime();
    const revokedHandle = `rvh_${"B".repeat(43)}`;
    runtime.setChoice("denied");
    runtime.cookies.set(AD_USER_DATA_DENIED_COOKIE, "1");
    runtime.cookies.set(AD_ATTRIBUTION_REVOCATION_COOKIE, revokedHandle);
    runtime.responses.push(DENY_RESPONSE, DENY_RESPONSE, GRANT_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    await settle();

    await controller.accept();
    const replacementHandle = runtime.cookies.get(
      AD_ATTRIBUTION_REVOCATION_COOKIE,
    );
    expect(replacementHandle).toMatch(/^rvh_[A-Za-z0-9_-]{43}$/);
    expect(replacementHandle).not.toBe(revokedHandle);
    expect(runtime.cookies.has(AD_USER_DATA_DENIED_COOKIE)).toBe(false);

    runtime.href =
      "https://experiencerella.com/napa/botox/?gclid=future-click";
    controller.reconcileNavigation();
    await settle();
    const grant = runtime.requests.find(
      ({ body }) => body.consentAdUserData === "granted",
    );
    expect(grant?.body).toMatchObject({
      gclid: "future-click",
      revocationHandle: replacementHandle,
    });
    expect(grant?.body).not.toHaveProperty("revocationPredecessorHandle");
  });
});

describe("bounded all-channel source evidence", () => {
  it.each([
    ["?utm_source=Newsletter&utm_medium=EMAIL&utm_campaign=private-care&utm_content=person@example.com", "", "utm", "newsletter", "email"],
    ["?utm_source=facebook&utm_medium=paid_social", "", "utm", "facebook", "paid_social"],
    ["?gclid=bounded-click&utm_source=facebook&utm_medium=social", "", "google_click", "google", "cpc"],
    ["", "https://www.google.com/search?q=private+medical+question", "referrer", "google", "organic"],
    ["", "https://l.instagram.com/?email=person@example.com", "referrer", "instagram", "social"],
    ["", "https://partner.example.test/private/patient", "referrer", "other", "referral"],
    ["", "https://experiencerella.com/services/botox", "direct_or_unknown", "direct_or_unknown", "none"],
    ["", "https://book.experiencerella.com/book/napa/botox", "direct_or_unknown", "direct_or_unknown", "none"],
    ["", "", "direct_or_unknown", "direct_or_unknown", "none"],
    ["?utm_source=person@example.com&utm_medium=email", "", "utm", "other", "unknown"],
    ["?utm_source=google&utm_source=facebook&utm_medium=cpc", "", "utm", "other", "unknown"],
    ["?utm_source=google&utm_medium=cpc&utm_medium=social", "", "utm", "other", "unknown"],
    ["?utm_source=fb&utm_medium=paid-social", "", "utm", "facebook", "paid_social"],
    ["?utm_source=facebook.com&utm_medium=social", "", "utm", "facebook", "social"],
    ["?utm_source=ig&utm_medium=social", "", "utm", "instagram", "social"],
    ["?utm_source=instagram.com&utm_medium=social", "", "utm", "instagram", "social"],
    ["?utm_source=gbp&utm_medium=organic", "", "utm", "google_business_profile", "organic"],
    ["?utm_source=gmb&utm_medium=organic", "", "utm", "google_business_profile", "organic"],
    ["?utm_source=google&utm_medium=organic&utm_campaign=google_business_profile", "", "utm", "google_business_profile", "organic"],
    ["?utm_source=google&utm_medium=organic&utm_campaign=gbp&utm_campaign=gmb", "", "utm", "other", "unknown"],
    ["?gclid=bounded-click&utm_source=google&utm_medium=organic&utm_campaign=gbp", "", "google_click", "google", "cpc"],
    ["?utm_source=linkedin.com&utm_medium=social", "", "utm", "linkedin", "social"],
    ["", "https://www.linkedin.com/feed/private", "referrer", "linkedin", "social"],
    ["?utm_campaign=private-condition", "https://www.google.com/search", "utm", "other", "unknown"],
    ["?utm_source=arbitrary-brand&utm_medium=cpc", "https://www.google.com/search", "utm", "other", "unknown"],
    ["", "https://www.google.com.evil.test/search", "referrer", "other", "referral"],
    ["", "https://person:secret@google.com/search", "direct_or_unknown", "direct_or_unknown", "none"],
    ["?utm_source=yelp&utm_medium=organic&utm_campaign=yelp_napa", "", "utm", "yelp", "organic"],
    ["?utm_source=Yelp&utm_medium=referral", "", "utm", "yelp", "referral"],
    ["", "https://www.yelp.com/biz/rella-aesthetics-napa", "referrer", "yelp", "referral"],
    ["", "https://m.yelp.com/biz/rella", "referrer", "yelp", "referral"],
    ["", "https://yelp.com.evil.test/biz", "referrer", "other", "referral"],
    ["?utm_source=google&utm_medium=organic&utm_campaign=gbp_post_napa_botox_nov", "", "utm", "google_business_profile", "organic"],
    ["?utm_source=google&utm_medium=organic&utm_campaign=gmb-offer", "", "utm", "google_business_profile", "organic"],
    ["?utm_source=google&utm_medium=organic&utm_campaign=gbpx", "", "utm", "google", "organic"],
  ])("classifies only finite evidence from %s and %s", (search, referrer, evidence, source, medium) => {
    expect(aestheticsSourceEvidence(search, referrer)).toEqual({
      sourceEvidence: evidence, utm_source: source, utm_medium: medium,
    });
  });

  it.each([
    ["?utm_source=email&utm_medium=email&utm_term=private-condition", ""],
    ["", "https://www.google.com/search?q=private-condition&email=person@example.com"],
    ["", ""],
  ])("keeps each source in memory until the wider choice is granted: %s", async (search, referrer) => {
    const runtime = new FakeRuntime();
    runtime.href = `https://experiencerella.com/${search}`;
    runtime.referringHref = referrer;
    runtime.responses.push(SOURCE_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    controller.reconcileNavigation();
    expect(runtime.requests).toHaveLength(0);
    expect(runtime.cookieWrites).toHaveLength(0);
    await controller.accept();
    expect(runtime.requests).toHaveLength(1);
    expect(runtime.requests[0].body).toEqual({
      location: "unknown", consentAdUserData: "granted",
      revocationHandle: expect.stringMatching(/^rvh_[A-Za-z0-9_-]{43}$/),
      ...aestheticsSourceEvidence(search, referrer),
    });
    const persisted = JSON.stringify([runtime.requests[0].body, runtime.cookieWrites]);
    expect(persisted).not.toMatch(/private-condition|person@example|\/search|utm_term|utm_campaign|utm_content/);
    expect(runtime.requests[0].init.referrerPolicy).toBe("origin");
    expect(runtime.cookies.get(AESTHETICS_SOURCE_CONSENT_COOKIE)).toMatch(/^v1\.granted\./);
  });

  it("does not reinterpret an older Google-only grant as broader consent", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?utm_source=newsletter&utm_medium=email";
    runtime.setChoice("granted", false);
    runtime.cookies.set(AD_ATTRIBUTION_REVOCATION_COOKIE, `rvh_${"A".repeat(43)}`);
    runtime.responses.push(SOURCE_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    await settle();
    expect(view()).toMatchObject({ mode: "panel", phase: "choice" });
    expect(runtime.requests).toHaveLength(0);
    await expect(controller.prepareBooking()).rejects.toThrow("Choose whether to accept cookies");
    await controller.accept();
    expect(runtime.requests[0].body).toMatchObject({ sourceEvidence: "utm", utm_source: "newsletter" });
    expect(runtime.cookies.get(AESTHETICS_CONSENT_COOKIE)).toMatch(/^v1\.granted\./);
  });

  it.each(["receipt", "handle"])("does not revive a broader purpose after WordPress changes the legacy %s", async changed => {
    const runtime = new FakeRuntime();
    runtime.setChoice("granted");
    const previousMarker = runtime.cookies.get(AESTHETICS_SOURCE_CONSENT_COOKIE);
    if (changed === "receipt") {
      runtime.cookies.set(AESTHETICS_CONSENT_COOKIE, `v1.granted.${Math.floor(NOW / 1000) - 1}`);
    } else {
      runtime.cookies.set(AD_ATTRIBUTION_REVOCATION_COOKIE, `rvh_${"B".repeat(43)}`);
    }
    runtime.responses.push(SOURCE_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    await settle();
    expect(view()).toMatchObject({ phase: "choice" });
    expect(runtime.requests).toHaveLength(0);
    await controller.accept();
    expect(runtime.requests).toHaveLength(1);
    expect(runtime.cookies.get(AESTHETICS_SOURCE_CONSENT_COOKIE)).toBe(
      `${runtime.cookies.get(AESTHETICS_CONSENT_COOKIE)}.${runtime.cookies.get(AD_ATTRIBUTION_REVOCATION_COOKIE)}`,
    );
    if (changed === "handle") expect(runtime.cookies.get(AESTHETICS_SOURCE_CONSENT_COOKIE)).not.toBe(previousMarker);
  });

  it("requires source acknowledgement and preserves decline-to-book after a failed capture", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?utm_source=email&utm_medium=email";
    runtime.responses.push({ ...SOURCE_RESPONSE, sourceStored: false }, DENY_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    const accepting = controller.accept();
    let opened = 0;
    controller.guardBookingNavigation("https://book.experiencerella.com/book", () => { opened += 1; });
    await accepting;
    expect(view()).toMatchObject({ mode: "panel", phase: "error" });
    expect(opened).toBe(0);
    await expect(controller.prepareBooking()).rejects.toThrow();
    await controller.deny();
    expect(opened).toBe(1);
    await expect(controller.prepareBooking()).resolves.toBeUndefined();
    expect(runtime.cookies.has(AESTHETICS_SOURCE_CONSENT_COOKIE)).toBe(false);
    expect(runtime.requests.at(-1)?.body).not.toHaveProperty("sourceEvidence");
  });

  it("does not accept source-only acknowledgement for a Google click", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?gclid=unacknowledged";
    runtime.responses.push(SOURCE_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    await controller.accept();
    expect(view()).toMatchObject({ mode: "panel", phase: "error" });
    expect(runtime.href).toContain("gclid=");
  });

  it("bounds a stalled source request and keeps decline available to continue booking", async () => {
    const runtime = new FakeRuntime();
    const normalFetch = runtime.fetch;
    runtime.fetch = async (_input, init) => new Promise<AttributionFetchResponse>((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
    });
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    const accepting = controller.accept();
    let opened = 0;
    controller.guardBookingNavigation("https://book.experiencerella.com/book", () => { opened += 1; });
    await settle();
    expect(runtime.timers.size).toBe(1);
    for (const abort of runtime.timers.values()) abort();
    await accepting;
    expect(view()).toMatchObject({ phase: "error", mode: "panel" });
    expect(opened).toBe(0);
    runtime.fetch = normalFetch;
    await controller.deny();
    expect(opened).toBe(1);
    expect(view()).toMatchObject({ phase: "denied" });
  });

  it("fails closed if the wider purpose cookie cannot be saved", async () => {
    const runtime = new FakeRuntime();
    runtime.rejectedCookies.add(AESTHETICS_SOURCE_CONSENT_COOKIE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    await controller.accept();
    expect(runtime.requests.every(request => request.body.consentAdUserData === "denied")).toBe(true);
    expect(runtime.requests.every(request => !Object.hasOwn(request.body, "sourceEvidence"))).toBe(true);
    expect(runtime.cookies.get(AESTHETICS_CONSENT_COOKIE)).toMatch(/^v1\.denied\./);
  });

  it("does not resurrect declined UTM or referrer evidence when cookies are later allowed", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?utm_source=email&utm_medium=email";
    runtime.referringHref = "https://www.google.com/search?q=private-condition";
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    await controller.deny();
    await controller.accept();
    expect(runtime.requests.every(request => request.body.consentAdUserData === "denied")).toBe(true);
    runtime.responses.push(SOURCE_RESPONSE);
    runtime.href = "https://experiencerella.com/locations/vacaville?utm_source=instagram&utm_medium=social";
    controller.reconcileNavigation();
    await settle();
    expect(runtime.requests.at(-1)?.body).toMatchObject({
      location: "vacaville", sourceEvidence: "utm", utm_source: "instagram", utm_medium: "social",
    });
    expect(JSON.stringify(runtime.requests)).not.toContain("private-condition");
  });

  it("captures an entry once without replacing it during ordinary internal navigation", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?utm_source=newsletter&utm_medium=email";
    runtime.responses.push(SOURCE_RESPONSE, SOURCE_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    await controller.accept();
    runtime.href = "https://experiencerella.com/locations/napa";
    controller.reconcileNavigation();
    await settle();
    expect(runtime.requests).toHaveLength(1);
    runtime.href = "https://experiencerella.com/locations/napa?utm_source=facebook&utm_medium=paid_social";
    controller.reconcileNavigation();
    await settle();
    expect(runtime.requests).toHaveLength(2);
    expect(runtime.requests[1].body).toMatchObject({ location: "napa", utm_source: "facebook", utm_medium: "paid_social" });
  });

  it("waits for the newer source when an older acknowledgement arrives late", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?utm_source=email&utm_medium=email";
    runtime.setChoice("granted");
    const first = deferredResponse();
    const second = deferredResponse();
    runtime.responses.push(first.promise, second.promise);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    await settle();
    let ready = false;
    const preparing = controller.prepareBooking().then(() => { ready = true; });
    runtime.href = "https://experiencerella.com/locations/vacaville?utm_source=instagram&utm_medium=social";
    controller.reconcileNavigation();
    first.resolve(SOURCE_RESPONSE);
    await settle();
    expect(ready).toBe(false);
    expect(runtime.publications).toHaveLength(0);
    expect(runtime.requests[1].body).toMatchObject({ utm_source: "instagram" });
    second.resolve(SOURCE_RESPONSE);
    await preparing;
    expect(ready).toBe(true);
    expect(runtime.href).not.toContain("utm_source");
  });

  it.each(["granted", "denied"] as const)("does not resume a booking from a late ACK after another tab changes consent to %s", async nextChoice => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?utm_source=email&utm_medium=email";
    const pending = deferredResponse();
    runtime.responses.push(pending.promise);
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    const accepting = controller.accept();
    let opened = 0;
    controller.guardBookingNavigation("https://book.experiencerella.com/book", () => { opened += 1; });
    await settle();
    const receipt = `v1.${nextChoice}.${Math.floor(NOW / 1000) - 1}`;
    const handle = `rvh_${"Z".repeat(43)}`;
    runtime.cookies.set(AESTHETICS_CONSENT_COOKIE, receipt);
    runtime.cookies.set(AD_ATTRIBUTION_REVOCATION_COOKIE, handle);
    if (nextChoice === "granted") runtime.cookies.set(AESTHETICS_SOURCE_CONSENT_COOKIE, `${receipt}.${handle}`);
    else runtime.cookies.set(AD_USER_DATA_DENIED_COOKIE, "1");
    pending.resolve(SOURCE_RESPONSE);
    await accepting;
    expect(opened).toBe(0);
    expect(runtime.replacements).toHaveLength(0);
    expect(runtime.publications).toHaveLength(0);
    expect(runtime.cookies.has(AESTHETICS_SOURCE_CONSENT_COOKIE)).toBe(false);
    expect(view()?.phase).toBe(nextChoice === "granted" ? "choice" : "denied");
    if (nextChoice === "granted") await expect(controller.prepareBooking()).rejects.toThrow("Choose whether to accept cookies");
    else expect(runtime.requests.at(-1)?.body).not.toHaveProperty("sourceEvidence");
  });
});


describe("explicit isolated analytics purpose", () => {
  it("re-prompts an older source grant without silently enabling Google", () => {
    const runtime = new FakeRuntime(); runtime.setChoice("granted");
    runtime.cookies.delete(AESTHETICS_ANALYTICS_CONSENT_COOKIE);
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller); controller.start();
    expect(view()?.phase).toBe("choice");
    expect(hasAestheticsAnalyticsConsent(runtime.cookieHeader(), NOW)).toBe(false);
    expect(runtime.requests).toHaveLength(0);
  });
  it("requires a fresh saved purpose and clears it immediately on withdrawal", async () => {
    const runtime = new FakeRuntime(); runtime.responses.push(SOURCE_RESPONSE, DENY_RESPONSE);
    const controller = new AestheticsAttributionController(runtime); controller.start();
    await controller.accept();
    expect(hasAestheticsAnalyticsConsent(runtime.cookieHeader(), NOW)).toBe(true);
    const work = controller.deny();
    expect(hasAestheticsAnalyticsConsent(runtime.cookieHeader(), NOW)).toBe(false);
    expect(runtime.cookies.has(AESTHETICS_ANALYTICS_CONSENT_COOKIE)).toBe(false);
    await work;
  });
});

describe("denial retries belong to the consent generation that scheduled them", () => {
  async function failedDenial() {
    const runtime = new FakeRuntime();
    runtime.setChoice("denied");
    runtime.cookies.set(AD_ATTRIBUTION_REVOCATION_COOKIE, `rvh_${"A".repeat(43)}`);
    runtime.httpFailures = 1;
    const controller = new AestheticsAttributionController(runtime);
    const view = observe(controller);
    controller.start();
    await settle();
    expect(runtime.requests).toHaveLength(1);
    expect(runtime.timers.size).toBe(1);
    const retry = [...runtime.timers.values()][0];
    return { runtime, controller, view, retry };
  }

  function replaceWithGrant(runtime: FakeRuntime, rotateHandle = true) {
    const receipt = `v1.granted.${Math.floor(NOW / 1000) + 1}`;
    const handle = `rvh_${(rotateHandle ? "B" : "A").repeat(43)}`;
    runtime.cookies.set(AESTHETICS_CONSENT_COOKIE, receipt);
    runtime.cookies.set(AD_ATTRIBUTION_REVOCATION_COOKIE, handle);
    runtime.cookies.set(AESTHETICS_SOURCE_CONSENT_COOKIE, `${receipt}.${handle}`);
    runtime.cookies.set(AESTHETICS_ANALYTICS_CONSENT_COOKIE, `${receipt}.${handle}`);
    runtime.cookies.set(INSIGHTS_COOKIE, `${receipt}.${handle}`);
    runtime.cookies.delete(AD_USER_DATA_DENIED_COOKIE);
    return handle;
  }

  it("cancels an old retry when another document's fresh grant is reconciled and acknowledged", async () => {
    const { runtime, controller, view, retry } = await failedDenial();
    const freshHandle = replaceWithGrant(runtime);
    runtime.href += "?utm_source=google&utm_medium=organic";
    runtime.responses.push(SOURCE_RESPONSE);
    controller.handleRemoteGrantAcknowledged();
    await settle();
    expect(view()?.phase).toBe("granted");
    expect(runtime.timers.size).toBe(0);
    const count = runtime.requests.length;
    retry();
    await settle();
    expect(runtime.requests).toHaveLength(count);
    expect(runtime.requests.filter(request => request.body.consentAdUserData === "denied")
      .every(request => request.body.revocationHandle !== freshHandle)).toBe(true);
    controller.destroy();
  });

  it.each([false, true])("does not revoke a changed shared grant before this tab receives a notification (rotated=%s)", async rotate => {
    const { runtime, controller, retry } = await failedDenial();
    replaceWithGrant(runtime, rotate);
    retry();
    await settle();
    expect(runtime.requests).toHaveLength(1);
    controller.destroy();
  });

  it("does not bind a late failed denial response to a fresh grant that arrived while it was pending", async () => {
    const runtime = new FakeRuntime();
    runtime.setChoice("denied");
    runtime.cookies.set(AD_ATTRIBUTION_REVOCATION_COOKIE, `rvh_${"A".repeat(43)}`);
    const pending = deferredResponse();
    runtime.responses.push(pending.promise);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    await settle();
    replaceWithGrant(runtime);
    pending.resolve({});
    await settle();
    expect(runtime.requests).toHaveLength(1);
    expect(runtime.timers.size).toBe(0);
    controller.destroy();
  });

  it("checks the snapshot again immediately before a queued retry can send", async () => {
    const { runtime, controller, retry } = await failedDenial();
    retry();
    replaceWithGrant(runtime);
    await settle();
    expect(runtime.requests).toHaveLength(1);
    controller.destroy();
  });

  it("keeps retrying the original denied scope when consent has not changed", async () => {
    const { runtime, controller, retry } = await failedDenial();
    retry();
    await settle();
    expect(runtime.requests).toHaveLength(2);
    expect(runtime.requests[1].body).toEqual(runtime.requests[0].body);
    expect(runtime.requests[1].body.consentAdUserData).toBe("denied");
    controller.destroy();
  });

  it("still finalizes the prior scope before opt-in when an obsolete retry is already queued", async () => {
    const { runtime, controller, view, retry } = await failedDenial();
    const oldHandle = runtime.cookies.get(AD_ATTRIBUTION_REVOCATION_COOKIE);
    retry();
    await controller.accept();
    await settle();
    expect(view()?.phase).toBe("granted");
    expect(runtime.requests).toHaveLength(2);
    expect(runtime.requests[1].body).toMatchObject({
      consentAdUserData: "denied", revocationHandle: oldHandle,
    });
    expect(runtime.cookies.get(AD_ATTRIBUTION_REVOCATION_COOKIE)).not.toBe(oldHandle);
    expect(hasAestheticsAnalyticsConsent(runtime.cookieHeader(), NOW)).toBe(true);
    const count = runtime.requests.length;
    retry();
    await settle();
    expect(runtime.requests).toHaveLength(count);
    controller.destroy();
  });
});


describe("first-party UX purpose consent", () => {
  it("asks a previously consenting visitor again before the new purpose", () => {
    const runtime = new FakeRuntime(); runtime.setChoice("granted"); runtime.cookies.delete(INSIGHTS_COOKIE);
    const controller = new AestheticsAttributionController(runtime); const view = observe(controller); controller.start();
    expect(view()?.phase).toBe("choice"); expect(runtime.requests).toHaveLength(0); controller.destroy();
  });
  it("clears the new purpose when measurement is declined", async () => {
    const runtime = new FakeRuntime(); runtime.setChoice("granted"); runtime.responses.push(DENY_RESPONSE);
    const controller = new AestheticsAttributionController(runtime); controller.start(); await controller.deny();
    expect(runtime.cookies.has(INSIGHTS_COOKIE)).toBe(false); controller.destroy();
  });
});

describe("bounded campaign labels", () => {
  it.each([
    ["gbp_post_napa_botox_nov", "gbp_post_napa_botox_nov"],
    ["  Yelp_Napa ", "yelp_napa"],
    ["Holiday Promo+2026", "holiday_promo_2026"],
    ["spring.v2-a", "spring.v2-a"],
    ["person@example.com", null],
    ["https://example.com/x", null],
    ["call-7075550100", null],
    ["-leading-dash", null],
    ["a".repeat(101), null],
    ["", null],
  ])("normalizes %j to %j", (raw, expected) => {
    expect(boundedCampaignLabel(raw)).toBe(expected);
  });

  it("never reads utm_term and drops duplicated labels", () => {
    expect(aestheticsCampaignLabels("?utm_campaign=a&utm_campaign=b&utm_content=hero&utm_term=private-condition"))
      .toEqual({ utm_content: "hero" });
  });

  it.each([
    [
      "/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post_napa_botox_nov",
      "unknown",
      { sourceEvidence: "utm", utm_source: "google_business_profile", utm_medium: "organic", utm_campaign: "gbp_post_napa_botox_nov" },
    ],
    [
      "/locations/napa?utm_source=yelp&utm_medium=organic&utm_campaign=yelp_napa",
      "napa",
      { sourceEvidence: "utm", utm_source: "yelp", utm_medium: "organic", utm_campaign: "yelp_napa" },
    ],
    [
      "/?gclid=bounded-click&utm_source=google&utm_medium=cpc&utm_campaign=napa_tox_search&utm_content=ad_a&utm_term=private-condition",
      "unknown",
      { sourceEvidence: "google_click", utm_source: "google", utm_medium: "cpc", gclid: "bounded-click", utm_campaign: "napa_tox_search", utm_content: "ad_a" },
    ],
  ])("sends bounded campaign labels for %s only after consent", async (path, location, expected) => {
    const runtime = new FakeRuntime();
    runtime.href = `https://experiencerella.com${path}`;
    runtime.responses.push(expected.sourceEvidence === "google_click" ? GRANT_RESPONSE : SOURCE_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    expect(runtime.requests).toHaveLength(0);
    expect(runtime.cookieWrites).toHaveLength(0);
    await controller.accept();
    expect(runtime.requests).toHaveLength(1);
    expect(runtime.requests[0].body).toEqual({
      location, consentAdUserData: "granted",
      revocationHandle: expect.stringMatching(/^rvh_[A-Za-z0-9_-]{43}$/),
      ...expected,
    });
    expect(JSON.stringify([runtime.requests[0].body, runtime.cookieWrites])).not.toMatch(/private-condition|utm_term/);
  });

  it("keeps the first-touch labels across soft navigation before consent", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/locations/napa?utm_source=yelp&utm_medium=organic&utm_campaign=yelp_napa";
    runtime.responses.push(SOURCE_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    runtime.href = "https://experiencerella.com/services/botox";
    controller.reconcileNavigation();
    runtime.href = "https://experiencerella.com/napa/botox";
    controller.reconcileNavigation();
    await controller.accept();
    expect(runtime.requests[0].body).toMatchObject({
      location: "napa", utm_source: "yelp", utm_medium: "organic", utm_campaign: "yelp_napa",
    });
  });

  it("does not attach labels to an unrecognized or campaign-only link", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?utm_campaign=private-condition";
    runtime.responses.push(SOURCE_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    await controller.accept();
    expect(runtime.requests[0].body).not.toHaveProperty("utm_campaign");
    expect(runtime.requests[0].body).toMatchObject({ utm_source: "other", utm_medium: "unknown" });
  });

  it("sends no labels when the visitor declines", async () => {
    const runtime = new FakeRuntime();
    runtime.href = "https://experiencerella.com/?utm_source=yelp&utm_medium=organic&utm_campaign=yelp_napa";
    runtime.responses.push(DENY_RESPONSE);
    const controller = new AestheticsAttributionController(runtime);
    controller.start();
    await controller.deny();
    expect(JSON.stringify(runtime.requests.map(request => request.body))).not.toMatch(/yelp|utm_/);
  });
});
