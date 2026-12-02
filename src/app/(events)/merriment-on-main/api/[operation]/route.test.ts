import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MerrimentBridgeError, merrimentBridge, merrimentCookie } from "@/lib/merriment-bridge";
import { POST } from "./route";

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
  choice: "laser",
  rules: true,
  marketing: false,
};

function request(operation: string, body: object, options: { cookie?: string; origin?: string } = {}) {
  const headers = new Headers({ Origin: options.origin ?? origin, "Content-Type": "application/json" });
  if (options.cookie) headers.set("Cookie", options.cookie);
  return POST(new NextRequest(`${origin}/merriment-on-main/api/${operation}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  }), { params: Promise.resolve({ operation }) });
}

describe("Merriment entry and offer boundary", () => {
  const bridge = vi.mocked(merrimentBridge);

  beforeEach(() => bridge.mockReset());

  it("opens exactly one card only after a saved entry and keeps marketing optional", async () => {
    bridge.mockResolvedValueOnce({ accepted: true });
    const response = await request("entry", { ...entry, token });

    expect(bridge).toHaveBeenCalledOnce();
    expect(bridge).toHaveBeenCalledWith({ action: "submit", entry, token });
    expect(await response.json()).toEqual({ accepted: true });
    expect(response.cookies.get(merrimentCookie)).toMatchObject({
      value: token, httpOnly: true, path: "/merriment-on-main", sameSite: "lax",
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
