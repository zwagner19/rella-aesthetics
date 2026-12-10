import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { merrimentApiPath } from "@/lib/merriment";
import { MerrimentBridgeError, merrimentBridge, merrimentCookie } from "@/lib/merriment-bridge";
import { POST } from "./route";
import { handleRequest } from "../../../../../edge/controlled-launch-worker.mjs";

vi.mock("@/lib/merriment-bridge", async (load) => ({
  ...await load<typeof import("@/lib/merriment-bridge")>(),
  merrimentBridge: vi.fn(),
}));

const origin = "https://experiencerella.com";
const token = randomUUID();
const entry = {
  name: "Test Entrant",
  email: "test@example.invalid",
  phone: "",
  choice: "dysport",
  rules: true,
  marketing: false,
};

function request(operation: string, body: object, options: { cookie?: string; origin?: string } = {}) {
  const headers = new Headers({ Origin: options.origin ?? origin, "Content-Type": "application/json" });
  if (options.cookie) headers.set("Cookie", options.cookie);
  return POST(new NextRequest(`${origin}${merrimentApiPath}/${operation}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  }), { params: Promise.resolve({ operation }) });
}

describe("Merriment entry and offer boundary", () => {
  const bridge = vi.mocked(merrimentBridge);

  beforeEach(() => bridge.mockReset());

  it("accepts an entry through the public edge and returns a cookie usable by the card and API", async () => {
    bridge.mockResolvedValueOnce({ accepted: true });
    const response = await handleRequest(new Request(`${origin}${merrimentApiPath}/entry`, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ ...entry, token }),
    }), { EDGE_ENABLED: "true", ORIGIN_HOST: "rella-aesthetics.vercel.app" }, async (forwarded: RequestInfo | URL, init?: RequestInit) =>
      POST(new NextRequest(new Request(forwarded, init)), { params: Promise.resolve({ operation: "entry" }) }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ accepted: true });
    expect(response.headers.get("Set-Cookie")).toContain("Path=/;");
    expect(response.headers.get("Set-Cookie")).toContain("HttpOnly");
    expect(response.headers.get("Cache-Control")).toBe("no-store, private");
    expect(bridge).toHaveBeenCalledOnce();
  });

  it("opens exactly one card only after a saved entry and keeps marketing optional", async () => {
    bridge.mockResolvedValueOnce({ accepted: true });
    const response = await request("entry", { ...entry, token });

    expect(bridge).toHaveBeenCalledOnce();
    expect(bridge).toHaveBeenCalledWith({ action: "submit", entry, token });
    expect(await response.json()).toEqual({ accepted: true });
    expect(response.cookies.get(merrimentCookie)).toMatchObject({
      value: token, httpOnly: true, path: "/", sameSite: "lax",
    });
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("does not open a card if Google Forms cannot confirm the entry", async () => {
    bridge.mockRejectedValueOnce(new MerrimentBridgeError(503));
    const response = await request("entry", { ...entry, token });
    expect(response.status).toBe(503);
    expect(response.cookies.get(merrimentCookie)).toBeUndefined();
  });

  it("requires the entry cookie to issue the offer", async () => {
    const response = await request("offer", { opened: 511, token });
    expect(response.status).toBe(404);
    expect(bridge).not.toHaveBeenCalled();
  });

  it("returns just the offer and deadline to the guest", async () => {
    const offer = { code: "R25-0123456789ABCDEF", expiresAt: 1796259600000 };
    bridge.mockResolvedValueOnce(offer);
    const response = await request("offer", { opened: 19 }, { cookie: `${merrimentCookie}=${token}` });
    expect(bridge).toHaveBeenCalledWith({ action: "offer", token, opened: 19 });
    expect(await response.json()).toEqual(offer);
  });

  it("accepts the highest three squares of a twelve-square card", async () => {
    const offer = { code: "R25-0123456789ABCDEF", expiresAt: 1796259600000 };
    bridge.mockResolvedValueOnce(offer);
    const response = await request("offer", { opened: 3584 }, { cookie: `${merrimentCookie}=${token}` });
    expect(response.status).toBe(200);
    expect(bridge).toHaveBeenCalledWith({ action: "offer", token, opened: 3584 });
  });

  it("rejects a mask that references a thirteenth square", async () => {
    const response = await request("offer", { opened: 4096 }, { cookie: `${merrimentCookie}=${token}` });
    expect(response.status).toBe(400);
    expect(bridge).not.toHaveBeenCalled();
  });

  it("rejects cross-site requests and requires acknowledgment", async () => {
    expect((await request("entry", { ...entry, token }, { origin: "https://example.invalid" })).status).toBe(403);
    expect((await request("entry", { ...entry, token, rules: false })).status).toBe(400);
    expect(bridge).not.toHaveBeenCalled();
  });
});
