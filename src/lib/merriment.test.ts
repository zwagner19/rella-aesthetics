import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { scratchMatches, validScratchBoard, type ScratchBoard } from "./merriment";

const script = readFileSync(new URL("../../integrations/merriment/Code.gs", import.meta.url), "utf8");
const secret = "9".repeat(64);
const symbols = { laser: "star", microneedling: "dots", "weight-loss": "leaf", hydrafacial: "diamond" } as const;
const choices = Object.keys(symbols) as (keyof typeof symbols)[];
const sign = (message: string) => createHmac("sha256", secret).update(message).digest("hex");

describe("Personalized Merriment scratcher", () => {
  it.each(choices)("puts four matching offers and two of each other service on a twelve-square %s card", (choice) => {
    const context: { newBoard_: (choice: string) => string[] } = { newBoard_: () => [] };
    runInNewContext(script, context);
    const board = { tiles: context.newBoard_(choice), match: symbols[choice] } as ScratchBoard;
    expect(board.tiles).toHaveLength(12);
    expect(validScratchBoard(board)).toBe(true);
    expect(board.tiles.filter((symbol) => symbol === board.match)).toHaveLength(4);
    expect(board.tiles.filter((symbol) => symbol === "heart")).toHaveLength(2);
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
    const tiles = [
      ...choices.filter((other) => other !== choice).flatMap((other) => [symbols[other], symbols[other]]),
      "heart", "heart", match, match, match, match,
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
        computeHmacSha256Signature: (message: string) => [...Buffer.from(sign(message), "hex")],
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
      const message = JSON.stringify({ timestamp: now, token, action, opened });
      return context.doPost({ postData: { contents: JSON.stringify({ message, signature: sign(message) }) } });
    }
    const board = call("card").data.board!;
    expect(board.match).toBe(match);
    expect(validScratchBoard(board)).toBe(true);
    expect(scratchMatches(board, 1536)).toBe(2);
    expect(call("offer", 1536).status).toBe(400);
    expect(call("offer", 7).status).toBe(400);
    expect(scratchMatches(board, 3584)).toBe(3);
    const won = call("offer", 3584);
    expect(won.status).toBe(200);
    expect(won.data.expiresAt).toBe(now + 86_400_000);
    expect(rows[1][3]).toBe(choice === "weight-loss" ? "WEIGHT LOSS" : choice.toUpperCase());
    now += 60_000;
    expect(call("offer", 4095).data).toEqual(won.data);
    expect(rows).toHaveLength(2);
    now += 86_400_000;
    expect(call("offer", 3584).data).toEqual(won.data);
  });

  it("continues to recognize a previously issued nine-square card", () => {
    const board: ScratchBoard = { match: "star", tiles: ["star", "star", "star", "dots", "dots", "leaf", "leaf", "diamond", "diamond"] };
    expect(validScratchBoard(board)).toBe(true);
    expect(scratchMatches(board, 7)).toBe(3);
  });
});
