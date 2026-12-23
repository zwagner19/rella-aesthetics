import type { BookingIntent } from "./booking-routes";

export const merrimentPath = "/merriment-on-main";
export const merrimentApiPath = "/api/merriment";
export const merrimentScratcherPath = `${merrimentPath}/scratcher`;

export const merrimentChoices = [
  { value: "dysport", label: "Dysport — 150 units each · 6 winners", name: "Dysport", detail: "150 units per winner. Six winners.", icon: "✧" },
  { value: "microneedling", label: "SkinPen microneedling — face only · 2 winners", name: "SkinPen microneedling", detail: "One face-only treatment per winner. Two winners.", icon: "⠿" },
] as const;

export type MerrimentChoice = (typeof merrimentChoices)[number]["value"];

export const scratchSymbols = {
  syringe: { mark: "✧", label: "Dysport" },
  star: { mark: "✦", label: "Laser treatment" },
  dots: { mark: "⠿", label: "SkinPen" },
  leaf: { mark: "❧", label: "12-week program" },
  diamond: { mark: "◈", label: "Deluxe HydraFacial" },
  heart: { mark: "♡", label: "Rella love" },
} as const;

export type ScratchSymbol = keyof typeof scratchSymbols;
export type ScratchBoard = { tiles: ScratchSymbol[]; match: Exclude<ScratchSymbol, "heart"> };
export type ScratchOffer = { expiresAt: number; code: string };

export const merrimentBookingIntents = {
  syringe: {
    location: "vacaville",
    category: "injectables",
    service: "botox",
  },
  star: {
    location: "vacaville",
    category: "laser",
    service: "live-981ad599db425611ac74a331",
  },
  dots: {
    location: "vacaville",
    category: "microneedling",
    service: "live-ba24b1be5ff7bf4ddbda31a9",
  },
  leaf: {
    location: "vacaville",
    service: "weight-loss-consult",
  },
  diamond: {
    location: "vacaville",
    category: "facials",
    service: "hydrafacial-deluxe",
  },
} satisfies Record<ScratchBoard["match"], BookingIntent>;

export function scratchMatches(board: ScratchBoard, opened: number) {
  return board.tiles.filter((symbol, index) => symbol === board.match && (opened & (1 << index))).length;
}

export function validScratchBoard(board: ScratchBoard) {
  if (!board || !Array.isArray(board.tiles) || ![9, 12].includes(board.tiles.length)
    || !["syringe", "star", "dots", "leaf", "diamond"].includes(board.match)) return false;
  const tonight = board.tiles.length === 9 && board.tiles.filter((symbol) => symbol === "heart").length === 4;
  if (tonight && !["syringe", "dots"].includes(board.match)) return false;
  if (!tonight && board.match === "syringe") return false;
  const expected: Record<ScratchSymbol, number> = {
    syringe: tonight ? 2 : 0, star: tonight ? 0 : 2, dots: 2,
    leaf: tonight ? 0 : 2, diamond: tonight ? 0 : 2,
    heart: tonight ? 4 : board.tiles.length === 12 ? 2 : 0,
  };
  expected[board.match] = board.tiles.length === 12 ? 4 : 3;
  return Object.entries(expected).every(([symbol, count]) => board.tiles.filter((tile) => tile === symbol).length === count);
}

export type MerrimentEntry = {
  name: string;
  email: string;
  phone: string;
  choice: MerrimentChoice;
  rules: true;
  marketing: boolean;
};
