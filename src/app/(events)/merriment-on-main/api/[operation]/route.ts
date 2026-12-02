import { NextRequest, NextResponse } from "next/server";
import { merrimentPath } from "@/lib/merriment";
import {
  MerrimentBridgeError, merrimentBridge, merrimentCookie, readMerrimentEntry, validMerrimentToken,
} from "@/lib/merriment-bridge";
import type { ScratchOffer } from "@/app/(events)/merriment-on-main/scratcher-card";

export const runtime = "nodejs";
export const maxDuration = 25;

const noCache = { "Cache-Control": "private, no-store" };

export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/merriment-on-main/api/[operation]">,
) {
  const origin = request.headers.get("origin");
  if (origin !== request.nextUrl.origin || request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json(null, { status: 403, headers: noCache });
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json(null, { status: 415, headers: noCache });
  }
  const text = await request.text();
  if (text.length > 2_048) return NextResponse.json(null, { status: 413, headers: noCache });
  let input: Record<string, unknown>;
  try {
    input = JSON.parse(text);
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error();
  } catch {
    return NextResponse.json(null, { status: 400, headers: noCache });
  }
  const { operation } = await params;
  try {
    if (operation === "entry") {
      const entry = readMerrimentEntry(input);
      if (!entry || !validMerrimentToken(input.token)) {
        return NextResponse.json(null, { status: 400, headers: noCache });
      }
      const result = await merrimentBridge<{ accepted: boolean }>({ action: "submit", token: input.token, entry });
      if (result?.accepted !== true) throw new MerrimentBridgeError(503);
      const response = NextResponse.json({ accepted: true }, { headers: noCache });
      response.cookies.set(merrimentCookie, input.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: merrimentPath,
        maxAge: 7 * 24 * 60 * 60,
      });
      return response;
    }
    if (operation === "offer") {
      // The browser exposes a scoped cookie to this endpoint and the card page.
      const token = request.cookies.get(merrimentCookie)?.value;
      const opened = input.opened;
      if (!validMerrimentToken(token)) return NextResponse.json(null, { status: 404, headers: noCache });
      if (typeof opened !== "number" || !Number.isInteger(opened) || opened < 0 || opened > 511) {
        return NextResponse.json(null, { status: 400, headers: noCache });
      }
      const offer = await merrimentBridge<ScratchOffer>({ action: "offer", token, opened });
      return NextResponse.json(offer, { headers: noCache });
    }
    return NextResponse.json(null, { status: 404, headers: noCache });
  } catch (error) {
    return NextResponse.json(null, {
      status: error instanceof MerrimentBridgeError ? error.status : 503,
      headers: noCache,
    });
  }
}
