import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { scratchMatches, validScratchBoard, type ScratchBoard } from "./merriment";
import { readMerrimentEntry } from "./merriment-bridge";

const script = readFileSync(new URL("../../integrations/merriment/Code.gs", import.meta.url), "utf8");
const secret = "9".repeat(64);
const symbols = { dysport: "syringe", microneedling: "dots", laser: "star", "weight-loss": "leaf", hydrafacial: "diamond" } as const;
const choices = Object.keys(symbols) as (keyof typeof symbols)[];
const activeChoices = ["dysport", "microneedling"] as const;
const sign = (message: string) => createHmac("sha256", secret).update(message).digest("hex");

describe("Personalized Merriment scratcher", () => {
  it("reads saved answers by item ID while handling unanswered optional fields", () => {
    const fields = {
      name: { getId: () => 1 }, email: { getId: () => 2 }, phone: { getId: () => 3 },
      choice: { getId: () => 4 }, rules: { getId: () => 5 }, marketing: { getId: () => 6 },
      choiceLabel: "HYDRAFACIAL — One Deluxe HydraFacial",
      rulesLabel: "I meet the eligibility requirements and agree to the Official Rules.",
      marketingLabel: "Optional email marketing",
    };
    const input = { name: "TEST — Merriment", email: "test@example.invalid", phone: "", choice: "hydrafacial", rules: true, marketing: false };
    const responses = new Map<number, string | string[]>([
      [1, input.name], [2, input.email], [4, fields.choiceLabel], [5, [fields.rulesLabel]],
    ]);
    const response = {
      getItemResponses: () => [...responses].map(([id, value]) => ({
        getItem: () => ({ getId: () => id }),
        getResponse: () => value,
      })),
      getResponseForItem: () => { throw new Error("Typed item is not a generic Form item"); },
    };
    const context: { matches_: (saved: typeof response, items: typeof fields, entry: typeof input) => boolean } = {
      matches_: () => false,
    };
    runInNewContext(script, context);
    expect(context.matches_(response, fields, input)).toBe(true);
    expect(context.matches_(response, fields, { ...input, name: "A different entry" })).toBe(false);
    responses.set(6, [fields.marketingLabel]);
    expect(context.matches_(response, fields, { ...input, marketing: true })).toBe(true);
    expect(context.matches_(response, fields, input)).toBe(false);
  });

  it.each(activeChoices)("puts the two current offers on a nine-square %s card", (choice) => {
    const context: { newBoard_: (choice: string) => string[] } = { newBoard_: () => [] };
    runInNewContext(script, context);
    const board = { tiles: context.newBoard_(choice), match: symbols[choice] } as ScratchBoard;
    expect(board.tiles).toHaveLength(9);
    expect(validScratchBoard(board)).toBe(true);
    expect(board.tiles.filter((symbol) => symbol === board.match)).toHaveLength(3);
    expect(board.tiles.filter((symbol) => symbol === "heart")).toHaveLength(4);
    expect(board.tiles.filter((symbol) => symbol !== "heart" && symbol !== board.match)).toHaveLength(2);
    expect(board.tiles.some((symbol) => ["star", "leaf", "diamond"].includes(symbol))).toBe(false);
  });

  it.each(choices)("unlocks the %s offer on the third match and preserves its deadline after retries", (choice) => {
    let now = Date.UTC(2026, 11, 2, 2);
    class Clock extends Date {
      constructor(value: string | number = now) { super(value); }
      static now() { return now; }
    }
    const token = randomUUID();
    const cardId = sign("merriment-card:" + token);
    const match = symbols[choice];
    const current = activeChoices.some((active) => active === choice);
    const tiles = [
      ...(current ? activeChoices : choices.filter((other) => other !== "dysport"))
        .filter((other) => other !== choice).flatMap((other) => [symbols[other], symbols[other]]),
      ...(current ? ["heart", "heart", "heart", "heart"] : []),
      match, match, match,
    ];
    const stored = JSON.stringify({ choice, tiles, responseId: "fictional-response" });
    const rows: unknown[][] = [["Code", "Unlocked at", "Book by", "Service", "Response ID", "Booked at"]];
    const context: {
      doPost: (event: { postData: { contents: string } }) => {
        status: number; data: { code: string; expiresAt: number; board?: ScratchBoard };
      };
      [key: string]: unknown;
    } = {
      Date: Clock,
      Utilities: {
        Charset: { UTF_8: "UTF-8" },
        computeHmacSha256Signature: (message: string, key: string, charset: string) => [
          ...createHmac("sha256", key).update(message, charset === "UTF-8" ? "utf8" : "ascii").digest(),
        ],
      },
      PropertiesService: { getScriptProperties: () => ({
        getProperty: (key: string) => key === "MERRIMENT_FORMS_BRIDGE_SECRET" ? secret
          : key === "entry_" + cardId ? stored : null,
      }) },
      LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
      SpreadsheetApp: {
        openById: () => ({ getSheetByName: () => ({
          getLastRow: () => rows.length,
          appendRow: (row: unknown[]) => rows.push(row),
          getRange: (row: number, column: number, count?: number) => count ? {
            createTextFinder: (code: string) => ({
              matchEntireCell() { return this; },
              findNext: () => {
                const found = rows.findIndex((values) => values[column - 1] === code);
                return found < 0 ? null : { getRow: () => found + 1 };
              },
            }),
          } : { getValue: () => rows[row - 1][column - 1] },
        }) }),
        flush() {},
      },
      ContentService: {
        MimeType: { JSON: "json" },
        createTextOutput: (text: string) => ({ setMimeType: () => JSON.parse(text) }),
      },
      doPost: () => {
        throw new Error("Script did not load");
      },
    };
    runInNewContext(script, context);
    function call(action: string, opened = 0) {
      const message = JSON.stringify({ timestamp: now, token, action, opened, probe: "Rella — Café" });
      return context.doPost({ postData: { contents: JSON.stringify({ message, signature: sign(message) }) } });
    }
    const board = call("card").data.board!;
    expect(board.match).toBe(match);
    expect(validScratchBoard(board)).toBe(true);
    expect(scratchMatches(board, 384)).toBe(2);
    expect(call("offer", 384).status).toBe(400);
    expect(call("offer", 7).status).toBe(400);
    if (current) expect(call("offer", 60).status).toBe(400);
    expect(scratchMatches(board, 448)).toBe(3);
    const won = call("offer", 448);
    expect(won.status).toBe(200);
    expect(won.data.expiresAt).toBe(now + 86_400_000);
    expect(rows[1][3]).toBe(choice === "weight-loss" ? "WEIGHT LOSS" : choice.toUpperCase());
    now += 60_000;
    expect(call("offer", 511).data).toEqual(won.data);
    expect(rows).toHaveLength(2);
    now += 86_400_000;
    expect(call("offer", 448).data).toEqual(won.data);
  });

  it("continues to recognize a previously issued twelve-square card", () => {
    const board: ScratchBoard = { match: "star", tiles: ["star", "star", "star", "star", "dots", "dots", "leaf", "leaf", "diamond", "diamond", "heart", "heart"] };
    expect(validScratchBoard(board)).toBe(true);
    expect(scratchMatches(board, 7)).toBe(3);
  });

  it("accepts tonight's two signup choices with marketing unchecked and rejects retired choices", () => {
    const entry = { name: "TEST — December 10", email: "test@example.invalid", phone: "", rules: true, marketing: false };
    for (const choice of activeChoices) expect(readMerrimentEntry({ ...entry, choice })?.choice).toBe(choice);
    for (const choice of ["laser", "weight-loss", "hydrafacial"]) expect(readMerrimentEntry({ ...entry, choice })).toBeNull();
    expect(validScratchBoard({ match: "dots", tiles: ["dots", "dots", "dots", "star", "star", "leaf", "leaf", "diamond", "diamond"] })).toBe(true);
  });
});
