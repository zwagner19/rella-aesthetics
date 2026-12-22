import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  backendTreatments, resolveGuidedTreatment, treatmentsByCategory, mapIntentToTreatmentKey,
  bootstrapFromIntent, selectLocation, toggleTreatment, removeTreatment, selectProvider,
  providersComplete, goToStep, clientLooksComplete, contactFieldsLookComplete, createDefaultBackend,
  ASSESSMENT_CONTACT_CONSENT, MARKETING_CONSENT,
} from "./index";
import type { GuidedBookingState } from "./types";
import { CONTACT_CONSENT_POLICIES, CONTACT_CONSENT_POLICY_VERSION } from "./policies";
import { createPackageIdentityClient } from "./package-client";

const services = [
  { serviceSlug: "botox", displayName: "New Patient Tox", category: "Injectables", description: "Consultation" },
  { serviceSlug: "live-new-service", displayName: "New facial", category: "New category", description: "Live description" },
];
const catalog = backendTreatments("napa", services);
const slot = { id: "opaque-time", startTime: "2026-11-01T18:00:00Z", label: "10:00 AM" };
const client = {
  firstName: "Fixture", lastName: "User", email: "fixture@example.test", phone: "7073582928",
  assessmentContactConsent: true, marketingConsent: true,
};
const input = { locationSlug: "napa" as const, treatmentKeys: ["napa/botox"], providerIds: { "napa/botox": "any-available" } };
const multi = { ...input, treatmentKeys: ["napa/botox", "napa/live-new-service"],
  providerIds: { "napa/botox": "provider-botox", "napa/live-new-service": "any-available" } };
const quoted = { depositCents: 5000, totalCents: 20000, needsCard: true };
beforeEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe("shared booking menu and state", () => {
  it("has no fallback catalog and reflects backend services and category order", () => {
    expect(resolveGuidedTreatment("napa", "botox")).toBeNull();
    expect(resolveGuidedTreatment("napa", "live-new-service", catalog)?.displayName).toBe("New facial");
    expect(resolveGuidedTreatment("vacaville", "botox", catalog)).toBeNull();
    expect(treatmentsByCategory("napa", "", catalog).map(g => g.category)).toEqual(["Injectables", "New category"]);
    expect(treatmentsByCategory("napa", "facial", catalog)).toHaveLength(1);
    expect(mapIntentToTreatmentKey({ location: "napa", service: "tox", treatments: catalog })).toBe("napa/botox");
  });
  it("waits for a live menu and keeps independently added treatments until removed", () => {
    const initial = bootstrapFromIntent({ location: "napa", service: "botox" });
    expect(initial.step).toBe("treatments");
    expect(initial.selectedTreatmentKeys).toEqual([]);
    let state: GuidedBookingState = { ...initial, treatments: catalog };
    state = toggleTreatment(state, "napa/botox");
    state = toggleTreatment(state, "napa/live-new-service");
    expect(state.selectedTreatmentKeys).toEqual(multi.treatmentKeys);
    expect(toggleTreatment(state, "napa/live-new-service").selectedTreatmentKeys).toEqual(["napa/botox"]);
    expect(removeTreatment(state, "napa/botox").selectedTreatmentKeys).toEqual(["napa/live-new-service"]);
  });
  it("preserves a loaded same-location menu and clears dependent state at a different location", () => {
    const state: GuidedBookingState = { ...bootstrapFromIntent({ location: "napa" }), treatments: catalog,
      selectedTreatmentKeys: [...multi.treatmentKeys], providerIds: { ...multi.providerIds },
      expandedCategories: ["Injectables"], date: "2026-11-01", slot, quote: quoted, availabilityUnverified: false };
    const same = selectLocation(state, "napa");
    expect(same.treatments).toEqual(catalog);
    expect(same.selectedTreatmentKeys).toEqual(multi.treatmentKeys);
    expect(same.providerIds).toEqual({});
    expect(same.quote).toBeUndefined();
    const changed = selectLocation(state, "vacaville");
    expect(changed).toMatchObject({ treatments: [], selectedTreatmentKeys: [], providerIds: {}, date: "", slot: null, expandedCategories: [], availabilityUnverified: true });
    expect(goToStep(changed, "review").step).toBe("treatments");
  });
  it("keeps provider preferences for unchanged items but clears the previous quote and reserved schedule", () => {
    const state: GuidedBookingState = { ...bootstrapFromIntent({ location: "napa" }), treatments: catalog,
      selectedTreatmentKeys: ["napa/botox"], providerIds: { "napa/botox": "named-one" }, date: "2026-11-01", slot,
      quote: quoted, availabilityUnverified: false, reservationExpiresAt: "2026-11-01T20:00:00Z",
      schedule: [{ treatmentKey: "napa/botox", startTime: "2026-11-01T10:00:00", timeZone: "America/Los_Angeles" }] };
    const added = toggleTreatment(state, "napa/live-new-service");
    expect(added.providerIds).toEqual({ "napa/botox": "named-one" });
    expect(added).toMatchObject({ date: "", slot: null, availabilityUnverified: true });
    expect(added.quote).toBeUndefined(); expect(added.schedule).toBeUndefined(); expect(added.reservationExpiresAt).toBeUndefined();
    const removed = removeTreatment(added, "napa/botox");
    expect(removed.providerIds).toEqual({});
  });
  it("requires an explicit provider choice for every treatment without sharing another item's preference", () => {
    let state: GuidedBookingState = { ...bootstrapFromIntent({ location: "napa" }), treatments: catalog, selectedTreatmentKeys: multi.treatmentKeys };
    state = selectProvider(state, "napa/botox", "provider-botox");
    expect(state.providerIds).toEqual({ "napa/botox": "provider-botox" });
    expect(providersComplete(state)).toBe(false);
    expect(goToStep(state, "datetime").step).toBe("provider");
    state = selectProvider(state, "napa/live-new-service", "any-available");
    expect(providersComplete(state)).toBe(true);
    expect(goToStep(state, "datetime").step).toBe("datetime");
    expect(selectProvider(state, "vacaville/botox", "bad").providerIds).toEqual(state.providerIds);
  });
  it("bounds a visit to six unique live treatments", () => {
    const larger = backendTreatments("napa", Array.from({ length: 7 }, (_, i) => ({ serviceSlug: `service-${i}`, displayName: `Treatment ${i}`, category: "Skin", description: "" })));
    let state: GuidedBookingState = { ...bootstrapFromIntent({ location: "napa" }), treatments: larger };
    for (const treatment of larger) state = toggleTreatment(state, treatment.key);
    expect(state.selectedTreatmentKeys).toHaveLength(6);
    expect(state.error).toContain("up to 6");
  });
  it("requires contact permission while keeping the short promotions choice optional", () => {
    const incomplete = { ...client, email: "bad", phone: "707", assessmentContactConsent: true };
    expect(contactFieldsLookComplete(incomplete)).toBe(false);
    expect(clientLooksComplete(incomplete)).toBe(false);
    expect(clientLooksComplete({ ...client, assessmentContactConsent: false })).toBe(false);
    expect(clientLooksComplete({ ...client, marketingConsent: false })).toBe(true);
    expect(ASSESSMENT_CONTACT_CONSENT).toBe("I ask Rella Aesthetics to contact me by phone, email, or text about my inquiry, booking, or requested services. Messages may be sent using automated technology. Message and data rates may apply. Reply STOP to stop texts or HELP for help. This consent applies only to contact about my inquiry, booking, or requested services.");
    expect(MARKETING_CONSENT).toBe("Text me occasional deals, promotions and reminders about unfinished bookings from Rella Aesthetics. Msg & data rates may apply. Msg frequency varies. Reply STOP to opt out. Consent is not required to book. (Optional)");
    expect(CONTACT_CONSENT_POLICY_VERSION).toBe("rella-booking-consent-2026-11-21-v3");
    // Prior wording stays registered verbatim so already-open forms still validate.
    expect(CONTACT_CONSENT_POLICIES["rella-booking-consent-2026-10-19-v2"].marketing).toBe("Send me occasional deals and promotions. (Optional)");
    expect(CONTACT_CONSENT_POLICIES[CONTACT_CONSENT_POLICY_VERSION]).toEqual({ operational: ASSESSMENT_CONTACT_CONSENT, marketing: MARKETING_CONSENT });
  });
  it("keeps owned context for one verified service and clears it for uncovered or location changes", () => {
    const owned: GuidedBookingState = { ...bootstrapFromIntent({ location: "napa" }), treatments: catalog,
      selectedTreatmentKeys: ["napa/botox"], ownedPackageServiceKey: "napa/botox" };
    expect(selectLocation(owned, "napa").ownedPackageServiceKey).toBe("napa/botox");
    expect(selectLocation(owned, "vacaville").ownedPackageServiceKey).toBeUndefined();
    expect(toggleTreatment(owned, "napa/live-new-service").ownedPackageServiceKey).toBeUndefined();
    expect(removeTreatment(owned, "napa/botox").ownedPackageServiceKey).toBeUndefined();
  });
});

type Request = { operation: string; method: string; body?: Record<string, unknown>; query: URLSearchParams };
type Choice = { service: string; provider?: string };
function backendResponses(options: { confirmation?: string; failSelection?: boolean; selectionReason?: string; failReserve?: boolean;
  invalidConsent?: boolean; failConsent?: boolean;
  failCheckout?: boolean; ambiguousCheckout?: boolean; ambiguousCheckoutStatus?: number; rejectCheckout?: boolean;
  failRelease?: boolean; denyRelease?: boolean; unverifiedRelease?: boolean;
  requireFreshVisitor?: boolean; failMenuReadAt?: number;
  incompleteSchedule?: boolean; noCombinedDates?: boolean; reserveQuote?: typeof quoted } = {}) {
  const calls: Request[] = [];
  let committed: Choice[] = [];
  let visitorExpiresAt = 0;
  let menuReads = 0;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
    const parsed = new URL(String(url), "https://experiencerella.com");
    const operation = parsed.pathname.split("/").pop()!;
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ operation, body, method: init?.method ?? "GET", query: parsed.searchParams });
    if (operation === "menu" && init?.method === "GET") {
      if (++menuReads === options.failMenuReadAt) return Response.json({ ok: false, reason: "menu_unavailable" }, { status: 502 });
      visitorExpiresAt = Date.now() + 30 * 60 * 1000;
    }
    if (operation === "menu" && init?.method === "POST" && options.requireFreshVisitor && visitorExpiresAt <= Date.now()) {
      return Response.json({ ok: false, reason: "menu_session_required" }, { status: 403 });
    }
    const selections = (body?.selections ?? []) as Choice[];
    if (operation === "selection" && options.selectionReason) {
      return Response.json({ ok: false, reason: options.selectionReason }, { status: 502 });
    }
    if (operation === "selection" && selections.some(item => item.provider)) {
      if (options.failSelection) throw new Error("Network interrupted after send");
      committed = selections;
    }
    if (operation === "reserve" && options.failReserve) return Response.json({ ok: false, reason: "reserve_uncertain" }, { status: 502 });
    if (operation === "checkout" && options.failCheckout) throw new Error("Lost checkout response");
    if (operation === "consent" && options.failConsent) throw new Error("Lost consent readback");
    if (operation === "checkout" && options.ambiguousCheckout) return Response.json({ ok: false, reason: "checkout_unverified" }, { status: options.ambiguousCheckoutStatus ?? 502 });
    if (operation === "checkout" && options.rejectCheckout) return Response.json({ ok: false, stage: "SAFE_TO_RETRY", reason: "invalid_body" }, { status: 400 });
    if (operation === "release" && options.failRelease) throw new Error("Release response lost");
    if (operation === "release" && options.denyRelease) return Response.json({ ok: false, reason: "release_unavailable" }, { status: 409 });
    const data = operation === "menu" ? { services, cardFrameOrigin: "https://book.experiencerella.com" }
      : operation === "selection" ? {
        providerGroups: selections.map(item => ({ serviceSlug: item.service, providers: [
          { id: "any-available", displayName: "Any available provider", anyAvailable: true },
          { id: `provider-${item.service}`, displayName: `Provider for ${item.service}`, anyAvailable: false },
        ] })),
        dates: selections.every(item => item.provider) && !options.noCombinedDates ? ["2026-11-01"] : [],
        ...(selections.every(item => item.provider) ? { quote: quoted } : {}),
      }
        : operation === "times" ? { times: [slot] }
          : operation === "reserve" ? {
            schedule: (options.incompleteSchedule ? committed.slice(0, -1) : [...committed].reverse()).map(item => ({ serviceSlug: item.service,
              startTime: item.service === "botox" ? "2026-11-01T10:00:00" : "2026-11-01T11:00:00",
              providerName: item.provider === "any-available" ? `Assigned provider for ${item.service}` : item.provider,
            })),
            quote: options.reserveQuote ?? quoted, timeZone: "America/Los_Angeles",
            expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          }
            : operation === "consent" ? { consent: { ...body, ...(options.invalidConsent ? { marketing: !body.marketing } : {}), recordedAt: new Date().toISOString() } }
            : operation === "checkout" ? { confirmation: options.confirmation ?? "CONFIRMED" }
              : operation === "release" ? { released: !options.unverifiedRelease } : {};
    return Response.json({ ok: true, ...data });
  });
  return calls;
}

describe("complete shared multi-treatment backend contract", () => {
  it.each(["napa", "vacaville"] as const)("records optional marketing=false separately before payment and checkout at %s", async locationSlug => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    const choices = { locationSlug, treatmentKeys: [`${locationSlug}/botox`], providerIds: { [`${locationSlug}/botox`]: "any-available" } };
    const noMarketing = { ...client, marketingConsent: false };
    await backend.loadAvailability(choices); await backend.reserve!(slot);
    await expect(backend.attachPayment!("opaque-token")).rejects.toThrow("consent");
    await backend.recordConsent!(noMarketing); await backend.recordConsent!(noMarketing);
    await backend.attachPayment!("opaque-token");
    expect(await backend.complete!({ ...choices, slot, client: noMarketing })).toMatchObject({ ok: true });
    expect(calls.filter(call => call.operation === "consent").map(call => call.body)).toEqual([
      { policyVersion: "rella-booking-consent-2026-11-21-v3", operational: true, marketing: false },
    ]);
    expect(calls.slice(-3).map(call => call.operation)).toEqual(["consent", "payment", "checkout"]);
    expect(Object.keys((calls.at(-1)!.body!.info as object))).toEqual(["firstName", "lastName", "email", "phoneNumber"]);
  });
  describe("abandoned-booking early phone capture", () => {
    const recovery = (calls: Request[]) => calls.filter(call => call.operation === "recovery-contact");
    it("sends the mobile number once, through the same-origin bridge, only after a verified marketing=true receipt", async () => {
      const calls = backendResponses(); const backend = createDefaultBackend();
      await backend.loadAvailability(input); await backend.reserve!(slot);
      await backend.recordConsent!(client);
      const ops = calls.map(call => call.operation);
      expect(ops.indexOf("recovery-contact")).toBe(ops.indexOf("consent") + 1);
      expect(recovery(calls)).toEqual([expect.objectContaining({ method: "POST", body: { phoneNumber: "7073582928" } })]);
      const init = vi.mocked(fetch).mock.calls.find(([url]) => String(url) === "/api/booking-v2/bridge/recovery-contact")![1]!;
      expect(init).toMatchObject({ credentials: "same-origin", keepalive: true });
      // Same number (any formatting) never resends; a changed number sends once more.
      await backend.recordConsent!({ ...client, phone: "(707) 358-2928" });
      await backend.recordConsent!(client);
      expect(recovery(calls)).toHaveLength(1);
      await backend.recordConsent!({ ...client, phone: "707-555-0142" });
      expect(recovery(calls).map(call => call.body)).toEqual([{ phoneNumber: "7073582928" }, { phoneNumber: "707-555-0142" }]);
      expect(calls.filter(call => call.operation === "consent")).toHaveLength(1);
      await backend.attachPayment!("token");
      expect(await backend.complete!({ ...input, slot, client: { ...client, phone: "707-555-0142" } })).toMatchObject({ ok: true });
    });
    it("is never awaited and its failures never reach the booking path", async () => {
      const calls = backendResponses();
      const base = vi.mocked(fetch).getMockImplementation()!;
      for (const failure of ["hang", "reject", "503", "404"] as const) {
        vi.mocked(fetch).mockImplementation(async (url, init) => {
          if (String(url).endsWith("/recovery-contact")) {
            calls.push({ operation: "recovery-contact", method: "POST", query: new URLSearchParams() });
            if (failure === "hang") return new Promise<Response>(() => undefined);
            if (failure === "reject") throw new Error("offline");
            if (failure === "404") return Response.json({ ok: false, reason: "not_enabled" }, { status: 404 });
            return Response.json({ ok: false }, { status: 503 });
          }
          return base(url, init);
        });
        const fresh = createDefaultBackend();
        await fresh.loadAvailability(input); await fresh.reserve!(slot);
        await expect(fresh.recordConsent!(client)).resolves.toBeUndefined();
        await fresh.attachPayment!("token");
        expect(await fresh.complete!({ ...input, slot, client })).toEqual({ ok: true, confirmationId: "confirmed" });
      }
      expect(recovery(calls)).toHaveLength(4);
    });
    it("does not call when marketing is false, consent is unverified, the phone is not a full number, or the visit is an owned package", async () => {
      const calls = backendResponses(); const backend = createDefaultBackend();
      await backend.loadAvailability(input); await backend.reserve!(slot);
      await backend.recordConsent!({ ...client, marketingConsent: false });
      await backend.recordConsent!({ ...client, marketingConsent: false, phone: "707-555-0142" });
      expect(recovery(calls)).toHaveLength(0);

      const failed = backendResponses({ failConsent: true }); const unverified = createDefaultBackend();
      await unverified.loadAvailability(input); await unverified.reserve!(slot);
      await expect(unverified.recordConsent!(client)).rejects.toThrow();
      expect(recovery(failed)).toHaveLength(0);

      const invalid = backendResponses({ invalidConsent: true }); const mismatched = createDefaultBackend();
      await mismatched.loadAvailability(input); await mismatched.reserve!(slot);
      await expect(mismatched.recordConsent!(client)).rejects.toThrow();
      expect(recovery(invalid)).toHaveLength(0);

      const short = backendResponses(); const partial = createDefaultBackend();
      await partial.loadAvailability(input); await partial.reserve!(slot);
      await partial.recordConsent!({ ...client, phone: "555-0142" });
      expect(recovery(short)).toHaveLength(0);

      const ownedCalls = backendResponses(); const owned = createDefaultBackend();
      await owned.listTreatments!("napa"); owned.setOwnedPackageContext!(true);
      await owned.loadAvailability(input); await owned.reserve!(slot); await owned.recordConsent!(client);
      expect(recovery(ownedCalls)).toHaveLength(0);
    });
    it("captures again for a new cart after a fresh session starts", async () => {
      const calls = backendResponses(); const backend = createDefaultBackend();
      await backend.loadAvailability(input); await backend.reserve!(slot); await backend.recordConsent!(client);
      await backend.loadAvailability(input); await backend.reserve!({ ...slot, id: "different-time" }); await backend.recordConsent!(client);
      expect(recovery(calls)).toHaveLength(2);
    });
  });
  it.each(["invalidConsent", "failConsent"] as const)("stops before payment when consent persistence is unverified: %s", async failure => {
    const calls = backendResponses({ [failure]: true }); const backend = createDefaultBackend();
    await backend.loadAvailability(input); await backend.reserve!(slot);
    await expect(backend.recordConsent!(client)).rejects.toThrow();
    await expect(backend.attachPayment!("must-not-send")).rejects.toThrow("consent");
    expect(await backend.complete!({ ...input, slot, client })).toMatchObject({ ok: false });
    expect(calls.some(call => call.operation === "payment" || call.operation === "checkout")).toBe(false);
    expect(backend.verificationPending!()).toBe(false);
  });
  it("requires a new verified receipt when the optional marketing choice changes", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.loadAvailability(input); await backend.reserve!(slot);
    await backend.recordConsent!(client); await backend.attachPayment!("opaque-token");
    const changed = { ...client, marketingConsent: false };
    expect(await backend.complete!({ ...input, slot, client: changed })).toMatchObject({ ok: false });
    expect(calls.some(call => call.operation === "checkout")).toBe(false);
    await backend.recordConsent!(changed);
    expect(await backend.complete!({ ...input, slot, client: changed })).toMatchObject({ ok: true });
    expect(calls.filter(call => call.operation === "consent")).toHaveLength(2);
  });
  it("does not reuse an older receipt after a changed consent response is lost", async () => {
    const options = { failConsent: false }; const calls = backendResponses(options); const backend = createDefaultBackend();
    await backend.loadAvailability(input); await backend.reserve!(slot); await backend.recordConsent!(client);
    options.failConsent = true;
    await expect(backend.recordConsent!({ ...client, marketingConsent: false })).rejects.toThrow();
    await expect(backend.attachPayment!("must-not-send")).rejects.toThrow("consent");
    options.failConsent = false;
    await backend.recordConsent!(client); await backend.attachPayment!("verified-token");
    expect(calls.filter(call => call.operation === "consent")).toHaveLength(3);
    expect(calls.filter(call => call.operation === "payment")).toHaveLength(1);
  });
  it.each(["napa", "vacaville"] as const)("uses authenticated owned-package context only for the selected single-service session at %s", async locationSlug => {
    const calls = backendResponses();
    const backend = createDefaultBackend();
    const ownedInput = { locationSlug, treatmentKeys: [`${locationSlug}/botox`], providerIds: { [`${locationSlug}/botox`]: "any-available" } };
    await backend.listTreatments!(locationSlug);
    backend.setOwnedPackageContext!(true);
    await backend.listProviders(ownedInput);
    const availability = await backend.loadAvailability(ownedInput);
    expect(availability.live).toBe(true);
    const reserved = await backend.reserve!(slot);
    expect(reserved.quote).toEqual(quoted);
    await backend.recordConsent!(client); await backend.attachPayment!("test-token");
    expect(await backend.complete!({ ...ownedInput, client, slot })).toEqual({ ok: true, confirmationId: "confirmed" });
    expect(calls.filter(call => call.operation === "menu" && call.method === "POST").map(call => call.body)).toEqual([{ location: locationSlug, packageOwned: true }]);
  });

  it("releases a verified owned hold before restarting a standard booking and omits the owned flag", async () => {
    const calls = backendResponses();
    const backend = createDefaultBackend();
    await backend.listTreatments!("napa"); backend.setOwnedPackageContext!(true);
    await backend.loadAvailability(input); await backend.reserve!(slot);
    const before = calls.length;
    backend.setOwnedPackageContext!(false);
    await backend.listProviders(input);
    expect(calls.slice(before).map(call => [call.operation, call.method])).toEqual([["release", "POST"], ["menu", "GET"], ["menu", "POST"], ["selection", "POST"]]);
    expect(calls.filter(call => call.operation === "menu" && call.method === "POST").at(-1)?.body).toEqual({ location: "napa" });
    expect(backend.quote!()).toBeUndefined();
  });

  it("does not clear an uncertain owned checkout when switching to standard mode", async () => {
    const calls = backendResponses({ failCheckout: true });
    const backend = createDefaultBackend();
    await backend.listTreatments!("napa"); backend.setOwnedPackageContext!(true);
    await backend.loadAvailability(input); await backend.reserve!(slot); await backend.recordConsent!(client); await backend.attachPayment!("test-token");
    expect(await backend.complete!({ ...input, client, slot })).toMatchObject({ pending: true });
    const before = calls.length;
    backend.setOwnedPackageContext!(false);
    expect(await backend.listTreatments!("napa")).toEqual([]);
    await expect(backend.listProviders(input)).rejects.toThrow();
    expect(backend.verificationPending!()).toBe(true);
    expect(calls).toHaveLength(before);
  });

  it("releases the owned hold while credentials still exist, before logging out or changing account", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.listTreatments!("napa"); backend.setOwnedPackageContext!(true);
    await backend.loadAvailability(input); await backend.reserve!(slot);
    const before = calls.length;
    await backend.prepareIdentityChange!();
    await createPackageIdentityClient().logout();
    expect(calls.slice(before).map(call => call.operation)).toEqual(["release", "auth-logout"]);
  });

  it.each(["uncertain release", "card attached", "uncertain checkout"])("does not discard credentials or send another identity code after %s", async condition => {
    const calls = backendResponses({ failRelease: condition === "uncertain release", failCheckout: condition === "uncertain checkout" });
    const backend = createDefaultBackend(); await backend.listTreatments!("napa"); backend.setOwnedPackageContext!(true);
    await backend.loadAvailability(input); await backend.reserve!(slot);
    if (condition !== "uncertain release") { await backend.recordConsent!(client); await backend.attachPayment!("test-token"); }
    if (condition === "uncertain checkout") await backend.complete!({ ...input, slot, client });
    await expect((async () => {
      await backend.prepareIdentityChange!();
      await createPackageIdentityClient().logout();
      await createPackageIdentityClient().sendCode({ method: "email", contact: "other@example.test" });
    })()).rejects.toThrow();
    expect(calls.some(call => call.operation === "auth-logout" || call.operation === "auth-code")).toBe(false);
  });
  it("reads the menu without a real booking session, then discovers providers separately for every selected item", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    expect(await backend.listTreatments!("napa")).toEqual(catalog);
    expect(calls[0]).toMatchObject({ operation: "menu", method: "GET", body: undefined });
    expect(calls[0].query.get("location")).toBe("napa");
    expect(backend.cardFrameOrigin!()).toBeUndefined();
    const groups = await backend.listProviders(multi);
    expect(groups.map(group => group.treatmentKey)).toEqual(multi.treatmentKeys);
    expect(calls.at(-1)?.body).toEqual({ selections: [{ service: "botox" }, { service: "live-new-service" }] });
    expect(backend.quote!()).toBeUndefined();
  });
  it.each([
    ["duplicate", { ...multi, treatmentKeys: ["napa/botox", "napa/botox"] }],
    ["different location", { ...multi, treatmentKeys: ["napa/botox", "vacaville/botox"] }],
    ["too many", { ...multi, treatmentKeys: Array.from({ length: 7 }, (_, i) => `napa/service-${i}`) }],
  ])("rejects invalid %s combinations before creating a cart", async (_label, value) => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await expect(backend.listProviders(value)).rejects.toThrow("Choose up to 6");
    expect(calls).toEqual([]);
  });
  it("requires all explicit provider choices before committing a combined visit", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await expect(backend.loadAvailability({ ...multi, providerIds: { "napa/botox": "any-available" } })).rejects.toThrow("each treatment");
    expect(calls).toEqual([]);
  });
  it("refreshes a missing visitor before bootstrap without changing the selected treatments or provider choices", async () => {
    const calls = backendResponses({ requireFreshVisitor: true }); const backend = createDefaultBackend();
    const originalInput = structuredClone(multi);
    expect((await backend.loadAvailability(multi)).dates).toEqual(["2026-11-01"]);
    expect(calls.map(call => [call.operation, call.method])).toEqual([["menu", "GET"], ["menu", "POST"], ["selection", "POST"]]);
    expect(calls[0].query.get("location")).toBe("napa");
    expect(calls[1].body).toEqual({ location: "napa" });
    expect(calls[2].body).toEqual({ selections: [{ service: "botox", provider: "provider-botox" }, { service: "live-new-service", provider: "any-available" }] });
    expect(multi).toEqual(originalInput);
    expect(backend.cardFrameOrigin!()).toBe("https://book.experiencerella.com");
    expect(backend.quote!()).toEqual(quoted);
  });
  it("refreshes an expired visitor after verified hold release before reusing the same provider choices", async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-10-17T12:00:00Z"));
    const calls = backendResponses({ requireFreshVisitor: true }); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot);
    const beforeBack = calls.length;
    vi.setSystemTime(new Date("2026-10-17T12:31:00Z"));
    expect((await backend.loadAvailability(multi)).dates).toEqual(["2026-11-01"]);
    expect(calls.slice(beforeBack).map(call => [call.operation, call.method])).toEqual([
      ["release", "POST"], ["menu", "GET"], ["menu", "POST"], ["selection", "POST"],
    ]);
    expect(calls.at(-1)?.body).toEqual({ selections: [{ service: "botox", provider: "provider-botox" }, { service: "live-new-service", provider: "any-available" }] });
    expect(calls.filter(call => call.operation === "reserve")).toHaveLength(1);
    expect(calls.some(call => call.operation === "payment" || call.operation === "checkout")).toBe(false);
  });
  it.each(["initial", "after release"])("does not create a cart or select treatments when visitor refresh fails %s", async phase => {
    const calls = backendResponses({ requireFreshVisitor: true, failMenuReadAt: phase === "initial" ? 1 : 2 });
    const backend = createDefaultBackend();
    if (phase === "after release") { await backend.loadAvailability(multi); await backend.reserve!(slot); }
    const beforeRefresh = calls.length;
    await expect(backend.loadAvailability(multi)).rejects.toThrow("could not be verified");
    expect(calls.slice(beforeRefresh).map(call => [call.operation, call.method])).toEqual(phase === "initial"
      ? [["menu", "GET"]] : [["release", "POST"], ["menu", "GET"]]);
    expect(backend.quote!()).toBeUndefined();
  });
  it("uses one cart and one joint availability request for two treatments with different providers", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.listProviders(multi);
    expect((await backend.loadAvailability(multi)).dates).toEqual(["2026-11-01"]);
    const times = await backend.loadTimesForDate({ ...multi, date: "2026-11-01" });
    const reserved = await backend.reserve!(times[0]);
    expect(reserved.schedule.map(item => [item.treatmentKey, item.startTime, item.providerName])).toEqual([
      ["napa/botox", "2026-11-01T10:00:00", "provider-botox"],
      ["napa/live-new-service", "2026-11-01T11:00:00", "Assigned provider for live-new-service"],
    ]);
    await backend.recordConsent!(client); await backend.attachPayment!("opaque-vault-token");
    const result = await backend.complete!({ ...multi, slot, client });
    expect(result).toEqual({ ok: true, confirmationId: "confirmed" });
    expect(calls.map(call => call.operation)).toEqual(["menu", "menu", "selection", "selection", "times", "reserve", "consent", "recovery-contact", "payment", "checkout"]);
    expect(calls.find(call => call.operation === "checkout")?.body).toEqual({
      info: { firstName: "Fixture", lastName: "User", email: "fixture@example.test", phoneNumber: "7073582928" },
    });
    expect(calls.filter(call => call.operation === "menu" && call.method === "POST")).toHaveLength(1);
    expect(calls[3].body).toEqual({ selections: [{ service: "botox", provider: "provider-botox" }, { service: "live-new-service", provider: "any-available" }] });
  });
  it("uses the actual cart quote after provider assignment, without adding per-service deposit amounts", async () => {
    const reserveQuote = { depositCents: 7350, totalCents: 31800, needsCard: true };
    backendResponses({ reserveQuote }); const backend = createDefaultBackend();
    await backend.loadAvailability(multi);
    expect(backend.quote!()).toEqual(quoted);
    const reserved = await backend.reserve!(slot);
    expect(reserved.quote).toEqual(reserveQuote);
    expect(backend.quote!()).toEqual(reserveQuote);
  });
  it("keeps zero joint availability empty instead of fabricating an individual-service time", async () => {
    const calls = backendResponses({ noCombinedDates: true }); const backend = createDefaultBackend();
    expect(await backend.loadAvailability(multi)).toMatchObject({ dates: [], nextAvailable: [], live: true });
    expect(calls.filter(call => call.operation === "selection")).toHaveLength(1);
    expect(calls.some(call => call.operation === "times")).toBe(false);
  });
  it("reuses unchanged combined provider preferences while continuing to read times live", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await Promise.all([backend.loadAvailability(multi), backend.loadAvailability(multi)]);
    await backend.listProviders(multi);
    await backend.loadTimesForDate({ ...multi, date: "2026-11-01" });
    await backend.loadTimesForDate({ ...multi, date: "2026-11-01" });
    expect(calls.map(call => call.operation)).toEqual(["menu", "menu", "selection", "times", "times"]);
  });
  it.each([["any-available", "named-one"], ["named-one", "any-available"], ["named-one", "named-two"]])(
    "starts a fresh combined cart for provider changes from %s to %s", async (first, second) => {
      const calls = backendResponses(); const backend = createDefaultBackend();
      await backend.loadAvailability({ ...multi, providerIds: { ...multi.providerIds, "napa/botox": first } });
      await backend.loadAvailability({ ...multi, providerIds: { ...multi.providerIds, "napa/botox": second } });
      expect(calls.map(call => call.operation)).toEqual(["menu", "menu", "selection", "menu", "menu", "selection"]);
    },
  );
  it("starts a fresh session after adding a treatment and does not reuse the previous hold/payment proof", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.loadAvailability(input); await backend.reserve!(slot);
    await backend.listProviders(multi);
    expect(backend.quote!()).toBeUndefined();
    await backend.loadAvailability(multi);
    expect((await backend.complete!({ ...multi, slot, client })).ok).toBe(false);
    expect(calls.map(call => call.operation)).toEqual(["menu", "menu", "selection", "reserve", "release", "menu", "menu", "selection", "selection"]);
  });
  it.each(["selection_uncertain", "booking_unavailable", "session_expired", "restart_selection"])(
    "offers a fresh visit before any hold and keeps the failed cart locked for %s", async selectionReason => {
      for (const lookup of ["providers", "dates"]) {
        const calls = backendResponses({ selectionReason });
        const backend = createDefaultBackend();
        const lookupResult = lookup === "dates" ? backend.loadAvailability(multi) : backend.listProviders(multi);
        await expect(lookupResult).rejects.toThrow("Start again");
        await expect(backend.listTreatments!("napa")).rejects.toThrow("Start again");
        await expect(backend.loadAvailability(multi)).rejects.toThrow("Start again");
        expect(calls.map(c => c.operation)).toEqual(["menu", "menu", "selection"]);
        vi.restoreAllMocks();
      }
    },
  );
  it("retains the review message on a payment rule mismatch", async () => {
    backendResponses({ selectionReason: "payment_rule_mismatch" });
    await expect(createDefaultBackend().listProviders(multi)).rejects.toThrow("booking amount needs review");
  });
  it("does not replay an uncertain selection even after choosing a different provider", async () => {
    const calls = backendResponses({ failSelection: true }); const backend = createDefaultBackend();
    await expect(backend.loadAvailability(multi)).rejects.toThrow("could not be verified");
    await expect(backend.loadAvailability({ ...multi, providerIds: { ...multi.providerIds, "napa/botox": "other" } })).rejects.toThrow("call Rella");
    expect(calls.map(call => call.operation)).toEqual(["menu", "menu", "selection"]);
    const callsAfterFailure = calls.length;
    await expect(backend.listTreatments!("napa")).rejects.toThrow("call Rella");
    await expect(backend.loadAvailability(multi)).rejects.toThrow("call Rella");
    expect(calls).toHaveLength(callsAfterFailure);
    expect(calls.filter(call => call.operation === "menu" && call.method === "POST")).toHaveLength(1);
  });
  it("does not repeat successful reserve or card attachment calls", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.loadAvailability(multi);
    const results = await Promise.all([backend.reserve!(slot), backend.reserve!(slot)]);
    expect(results[0]).toEqual(results[1]);
    await backend.recordConsent!(client);
    await Promise.all([backend.attachPayment!("token"), backend.attachPayment!("token")]);
    expect(calls.map(call => call.operation)).toEqual(["menu", "menu", "selection", "reserve", "consent", "recovery-contact", "payment"]);
  });
  it("starts a fresh cart when returning from a successful reservation to choose another time", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot);
    await backend.loadAvailability(multi); await backend.reserve!({ ...slot, id: "different-time" });
    expect(calls.map(call => call.operation)).toEqual(["menu", "menu", "selection", "reserve", "release", "menu", "menu", "selection", "reserve"]);
  });
  it.each([{ failReserve: true }, { incompleteSchedule: true }])("blocks replay after an uncertain hold/readback %o", async options => {
    const calls = backendResponses(options); const backend = createDefaultBackend();
    await backend.loadAvailability(multi);
    await expect(backend.reserve!(slot)).rejects.toThrow("could not be verified");
    await expect(backend.reserve!(slot)).rejects.toThrow("call Rella");
    await expect(backend.loadAvailability(multi)).rejects.toThrow("call Rella");
    expect(calls.filter(call => call.operation === "reserve")).toHaveLength(1);
  });
  it.each(["availability", "treatments"])("blocks payment on an expired hold and allows verified release before changing %s", async change => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-10-17T12:00:00Z"));
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot);
    vi.setSystemTime(new Date("2026-10-17T12:16:00Z"));
    await expect(backend.attachPayment!("expired-token")).rejects.toThrow("hold has expired");
    expect(calls.some(call => call.operation === "payment")).toBe(false);
    if (change === "availability") await backend.loadAvailability(multi);
    else await backend.listProviders(input);
    expect(calls.filter(call => call.operation === "menu" && call.method === "POST")).toHaveLength(2);
    expect(calls.filter(call => call.operation === "release")).toHaveLength(1);
  });
  it("keeps pending verification truthful and never submits checkout twice", async () => {
    const calls = backendResponses({ confirmation: "PENDING_VERIFICATION" }); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot); await backend.recordConsent!(client); await backend.attachPayment!("token");
    const results = await Promise.all([backend.complete!({ ...multi, slot, client }), backend.complete!({ ...multi, slot, client })]);
    expect(results).toEqual([{ ok: true, confirmationId: "pending", pending: true }, { ok: true, confirmationId: "pending", pending: true }]);
    expect(calls.filter(call => call.operation === "checkout")).toHaveLength(1);
  });
  it.each([{ failCheckout: true }, { ambiguousCheckout: true }, { ambiguousCheckout: true, ambiguousCheckoutStatus: 409 }, { confirmation: "UNVERIFIED" }])("retains terminal pending verification after an uncertain checkout and modal reopen %o", async options => {
    const calls = backendResponses(options); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot); await backend.recordConsent!(client); await backend.attachPayment!("token");
    const result = await backend.complete!({ ...multi, slot, client });
    expect(result).toEqual({ ok: true, confirmationId: "pending", pending: true });
    expect(backend.verificationPending!()).toBe(true);
    const callsBeforeReopen = calls.length;
    expect(await backend.listTreatments!("napa")).toEqual([]);
    expect(backend.verificationPending!()).toBe(true);
    await expect(backend.listProviders(multi)).rejects.toThrow("call Rella");
    await expect(backend.loadAvailability(multi)).rejects.toThrow("call Rella");
    expect(await backend.complete!({ ...multi, slot, client })).toEqual(result);
    expect(calls).toHaveLength(callsBeforeReopen);
    expect(calls.filter(call => call.operation === "checkout")).toHaveLength(1);
  });
  it("keeps a definitive validation rejection as an error rather than claiming pending submission", async () => {
    backendResponses({ rejectCheckout: true }); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot); await backend.recordConsent!(client); await backend.attachPayment!("token");
    expect(await backend.complete!({ ...multi, slot, client })).toMatchObject({ ok: false });
    expect(backend.verificationPending!()).toBe(false);
  });
  it("allows an explicitly started new booking after a verified confirmation", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot); await backend.recordConsent!(client); await backend.attachPayment!("token");
    expect(await backend.complete!({ ...multi, slot, client })).toEqual({ ok: true, confirmationId: "confirmed" });
    expect(backend.verificationPending!()).toBe(false);
    expect(await backend.listTreatments!("napa")).toEqual(catalog);
    await backend.loadAvailability(multi);
    expect(calls.filter(call => call.operation === "menu" && call.method === "POST")).toHaveLength(2);
    expect(calls.some(call => call.operation === "release")).toBe(false);
  });
  it.each(["time", "provider", "treatments", "location", "reopen"])("releases a known uncompleted hold before changing %s", async change => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot);
    const start = calls.length;
    if (change === "time") await backend.loadAvailability(multi);
    if (change === "provider") await backend.loadAvailability({ ...multi, providerIds: { ...multi.providerIds, "napa/botox": "other-provider" } });
    if (change === "treatments") await backend.listProviders(input);
    if (change === "location") await backend.listTreatments!("vacaville");
    if (change === "reopen") await backend.listTreatments!("napa");
    expect(calls.slice(start).map(call => call.operation).slice(0, 2)).toEqual(["release", "menu"]);
    expect(calls[start].body).toEqual({});
    if (change === "location" || change === "reopen") {
      expect(calls[start + 1].method).toBe("GET");
      expect(backend.quote!()).toBeUndefined();
    }
  });
  it.each([{ failRelease: true }, { denyRelease: true }, { unverifiedRelease: true }])("blocks every fresh session after an uncertain/denied release %o", async options => {
    const calls = backendResponses(options); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot);
    await expect(backend.loadAvailability(multi)).rejects.toThrow("hold could not be released");
    const afterRelease = calls.length;
    await expect(backend.listTreatments!("napa")).rejects.toThrow("hold could not be released");
    await expect(backend.listProviders(input)).rejects.toThrow("hold could not be released");
    expect(calls).toHaveLength(afterRelease);
    expect(calls.filter(call => call.operation === "menu" && call.method === "POST")).toHaveLength(1);
    expect(calls.filter(call => call.operation === "release")).toHaveLength(1);
    expect(backend.quote!()).toBeUndefined();
  });
  it("explains why changing a visit after card attachment needs verification and keeps its known hold", async () => {
    const calls = backendResponses(); const backend = createDefaultBackend();
    await backend.loadAvailability(multi); await backend.reserve!(slot); await backend.recordConsent!(client); await backend.attachPayment!("linked-token");
    const beforeChange = calls.length;
    await expect(backend.loadAvailability(multi)).rejects.toThrow("card has already been linked");
    await expect(backend.listTreatments!("napa")).rejects.toThrow("card has already been linked");
    expect(calls).toHaveLength(beforeChange);
  });
});
