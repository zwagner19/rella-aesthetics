import { createHmac } from "node:crypto";
import { merrimentChoices, type MerrimentEntry } from "./merriment";
import type { ScratchBoard, ScratchOffer } from "@/app/(events)/merriment-on-main/scratcher-card";

export const merrimentCookie = "rella_merriment_entry";

export type MerrimentCard = { cardId: string; board: ScratchBoard; offer: ScratchOffer | null; serverTime: number };

type BridgeRequest = { token: string } & (
  | { action: "submit"; entry: MerrimentEntry }
  | { action: "card" }
  | { action: "offer"; opened: number }
);

function configuration() {
  const secret = process.env.MERRIMENT_FORMS_BRIDGE_SECRET ?? "";
  if (!/^[0-9a-f]{64}$/.test(secret)) return null;
  try {
    const url = new URL(process.env.MERRIMENT_FORMS_BRIDGE_URL ?? "");
    if (url.origin !== "https://script.google.com" || !/^\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(url.pathname)
      || url.search || url.hash) return null;
    return { url, secret };
  } catch {
    return null;
  }
}

export function merrimentBridgeConfigured() {
  return configuration() !== null;
}

export function validMerrimentToken(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
}

export function readMerrimentEntry(value: unknown): MerrimentEntry | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const phoneDigits = phone.replace(/\D/g, "").length;
  const choice = merrimentChoices.find(({ value }) => input.choice === value)?.value;
  if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)
    || (phone && (!/^\+?[0-9 ().-]{7,30}$/.test(phone) || phoneDigits < 7 || phoneDigits > 15)) || !choice
    || input.rules !== true || typeof input.marketing !== "boolean") return null;
  return { name, email, phone, choice, rules: true, marketing: input.marketing };
}

export class MerrimentBridgeError extends Error {
  constructor(readonly status: number) {
    super("Merriment connection unavailable");
  }
}

export async function merrimentBridge<T>(input: BridgeRequest): Promise<T> {
  const config = configuration();
  if (!config) throw new MerrimentBridgeError(503);
  try {
    const message = JSON.stringify({ ...input, timestamp: Date.now() });
    const signature = createHmac("sha256", config.secret).update(message).digest("hex");
    const signal = AbortSignal.timeout(18_000);
    let response = await fetch(config.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, signature }),
      cache: "no-store",
      redirect: "manual",
      signal,
    });
    if (response.status === 302 || response.status === 303) {
      const resultUrl = new URL(response.headers.get("Location") ?? "");
      if (resultUrl.origin !== "https://script.googleusercontent.com" || resultUrl.pathname !== "/macros/echo") {
        throw new MerrimentBridgeError(503);
      }
      response = await fetch(resultUrl, { cache: "no-store", redirect: "error", signal });
    }
    if (!response.ok) throw new MerrimentBridgeError(503);
    const result = await response.json() as { status: number; data: T };
    if (result?.status === 200) return result.data;
    if ([400, 404, 409, 410].includes(result?.status)) throw new MerrimentBridgeError(result.status);
    throw new MerrimentBridgeError(503);
  } catch (error) {
    if (error instanceof MerrimentBridgeError) throw error;
    throw new MerrimentBridgeError(503);
  }
}
