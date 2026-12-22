import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

const booking = "https://book.experiencerella.com";
function read(path: string, method = "GET", host = "experiencerella.com") {
  return proxy(new NextRequest("https://" + host + path, { method, headers: { host } }));
}

describe("public booking shortcuts", () => {
  it.each([
    ["/book", "/book"],
    ["/book/napa?location=vacaville&email=drop", "/book?location=napa"],
    ["/book/vacaville/", "/book?location=vacaville"],
    ["/book-now/", "/book"],
    ["/book?location=napa", "/book?location=napa"],
    ["/book-now?location=vacaville&category=laser&next=other", "/book?location=vacaville&category=laser"],
    ["/book?location=napa&location=vacaville", "/book"],
    ["/book?location=other&category=laser", "/book"],
    ["/book?location=napa&category=facials&category=laser", "/book?location=napa"],
    ["/book?location=napa&category=invalid&email=example&gclid=tracking", "/book?location=napa"],
    ["/book/napa/dermal-fillers/", "/book/napa/dermal-fillers"],
    ["/book/napa/laser-consult?location=vacaville", "/book/napa/laser-consult"],
    ["/book/vacaville/laser-consult", "/book/vacaville/laser-consult"],
  ])("redirects only the verified destination for %s", (path, expected) => {
    for (const method of ["GET", "HEAD"]) {
      const response = read(path, method);
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(booking + expected);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    }
  });
  it.each(["/booking", "/book/private", "/book/other", "/book/vacaville/unknown", "/booking/deposit", "/api/booking-v2/bridge/menu"])(
    "leaves unrelated routes untouched: %s", path => expect(read(path).headers.get("location")).toBeNull(),
  );
  it("never forwards mutations and preserves separate host guards", () => {
    for (const method of ["POST", "PATCH", "DELETE"]) expect(read("/book", method).headers.get("location")).toBeNull();
    expect(read("/book?extra=drop", "GET", "weightloss.experiencerella.com").headers.get("location"))
      .toBe("https://experiencerella.com/book");
    for (const host of ["analytics.experiencerella.com", "rella-napa-botox-release.vercel.app"]) {
      expect(read("/book", "GET", host).headers.get("location")).toBeNull();
    }
  });
});
