import { describe, expect, it } from "vitest";
import { bootstrapFromIntent, type GuidedBookingState } from "@/lib/guided-booking";
import { completionTarget } from "./steps/CompleteStep";

const visit: GuidedBookingState = {
  ...bootstrapFromIntent({ location: "vacaville" }),
  step: "complete",
  quote: { depositCents: 10000, totalCents: 10000, needsCard: true },
  client: {
    firstName: "Sample", lastName: "Guest", email: "sample@example.invalid", phone: "2025550142",
    assessmentContactConsent: true, marketingConsent: false,
  },
};

describe("last-step navigation", () => {
  it.each([["firstName", " "], ["lastName", ""], ["email", "email"], ["phone", "123"]])(
    "locates the missing %s input", (key, value) => {
      const target = completionTarget({ ...visit, client: { ...visit.client, [key]: value } });
      expect(target?.selector).toContain(key);
    },
  );

  it("points only at required consent, then the form, with marketing off", () => {
    expect(completionTarget({ ...visit, client: { ...visit.client, assessmentContactConsent: false } })?.selector)
      .toBe('input[type="checkbox"][required]');
    expect(completionTarget(visit)?.label).toBe("Go to card form");
    expect(completionTarget({ ...visit, quote: { depositCents: 0, totalCents: 0, needsCard: false } })?.label)
      .toBe("Go to confirmation");
  });

  it.each([{ busy: true }, { error: "Unverified" }, { quote: undefined }, { confirmationPending: true }, { confirmationId: "complete" }])(
    "does not suggest proceeding after a hold or payment issue, submission, or confirmation %o",
    patch => expect(completionTarget({ ...visit, ...patch })).toBeNull(),
  );
});
