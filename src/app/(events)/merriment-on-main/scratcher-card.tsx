"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { BookTrigger } from "@/components/guided-booking/BookTrigger";
import type { BookingIntent } from "@/lib/booking-routes";
import { merrimentApiPath, scratchMatches, scratchSymbols, type ScratchBoard, type ScratchOffer, type ScratchSymbol } from "@/lib/merriment";
import styles from "./scratcher.module.css";

const pacificDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

function FoilBox({ index, symbol, open, matched, locked, onOpen }: {
  index: number;
  symbol: ScratchSymbol;
  open: boolean;
  matched: boolean;
  locked: boolean;
  onOpen: () => void;
}) {
  const foil = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ pointer: number; x: number; y: number } | null>(null);

  function paint() {
    const canvas = foil.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const { width, height } = canvas;
    const shine = context.createLinearGradient(0, height, width, 0);
    ["#e86c80", "#ffd9e6", "#fff3f7", "#e992a6", "#f9b5ca"]
      .forEach((color, stop) => shine.addColorStop(stop / 4, color));
    context.fillStyle = shine;
    context.fillRect(0, 0, width, height);
    context.fillStyle = "rgb(255 255 255 / 50%)";
    for (let dot = 0; dot < 180; dot += 1) {
      context.fillRect((dot * 137 + dot * dot) % width, (dot * 293 + dot * dot * 3) % height, 1, 1);
    }
    context.strokeStyle = "rgb(214 5 26 / 35%)";
    context.strokeRect(7, 7, width - 14, height - 14);
    context.fillStyle = "#d6051a";
    context.font = "42px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("r", width / 2, height / 2 + 2);
    canvas.dataset.painted = "true";
  }

  useEffect(paint, [index]);

  function erase(event: PointerEvent<HTMLButtonElement>) {
    const canvas = foil.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || stroke.current?.pointer !== event.pointerId) return;
    const area = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - area.left) * canvas.width / area.width;
    const y = (event.clientY - area.top) * canvas.height / area.height;
    context.save();
    context.globalCompositeOperation = "destination-out";
    context.lineWidth = 46;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(stroke.current.x, stroke.current.y);
    context.lineTo(x + 0.01, y);
    context.stroke();
    context.restore();
    stroke.current = { pointer: event.pointerId, x, y };
  }

  const face = scratchSymbols[symbol];
  const tileLabel = symbol === "heart" ? face.label : `25% off ${face.label}`;
  const boxLabel = open ? `Box ${index + 1}, ${tileLabel}${matched ? ", match" : ""}` : `Scratch box ${index + 1}`;
  return (
    <button
      type="button"
      className={styles.box}
      data-match={open && matched ? "" : undefined}
      disabled={open || locked}
      aria-label={boxLabel}
      onClick={onOpen}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        const area = event.currentTarget.getBoundingClientRect();
        stroke.current = {
          pointer: event.pointerId,
          x: (event.clientX - area.left) * 180 / area.width,
          y: (event.clientY - area.top) * 180 / area.height,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
        erase(event);
      }}
      onPointerMove={erase}
      onPointerUp={(event) => {
        if (stroke.current?.pointer !== event.pointerId) return;
        stroke.current = null;
        onOpen();
      }}
      onLostPointerCapture={() => {
        if (!stroke.current) return;
        stroke.current = null;
        paint();
      }}
    >
      <span className={styles.face} aria-hidden="true">
        <span className={styles.symbol}>{face.mark}</span>
        {symbol !== "heart" && <strong>25% off</strong>}
        <span className={styles.tileLabel}>{face.label}</span>
      </span>
      <canvas ref={foil} width={180} height={180} aria-hidden="true" hidden={open} />
      {!open && <span className={styles.fallbackFoil} aria-hidden="true">r</span>}
    </button>
  );
}

export default function ScratcherCard({ board, cardId, initialOffer, initialTime, bookingIntent }: {
  board: ScratchBoard;
  cardId: string;
  initialOffer: ScratchOffer | null;
  initialTime: number;
  bookingIntent: BookingIntent;
}) {
  const storageKey = `rella-merriment-card-${cardId}`;
  const [opened, setOpened] = useState(0);
  const [offer, setOffer] = useState(initialOffer);
  const [now, setNow] = useState(initialTime);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef(false);
  const revealed = useRef(0);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const matchCount = scratchMatches(board, opened);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey));
      if (Number.isInteger(saved) && saved >= 0 && saved < 2 ** board.tiles.length) {
        revealed.current = saved;
        setOpened(saved);
      }
    } catch {
      // Scratching remains available when browser storage is disabled.
    }
  }, [storageKey, board.tiles.length]);

  useEffect(() => {
    if (!offer) return;
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    resultHeading.current?.focus();
    return () => window.clearInterval(tick);
  }, [offer]);

  async function unlock(mask: number) {
    if (pending.current || offer) return;
    pending.current = true;
    setSaving(true);
    setError(false);
    try {
      const response = await fetch(`${merrimentApiPath}/offer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opened: mask }),
      });
      const result = await response.json();
      if (!response.ok || !Number.isFinite(result.expiresAt) || typeof result.code !== "string") throw new Error();
      setNow(Date.now());
      setOffer(result);
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  function scratch(index: number) {
    const bit = 1 << index;
    if (offer || pending.current || (revealed.current & bit)) return;
    const next = revealed.current | bit;
    revealed.current = next;
    setOpened(next);
    try { localStorage.setItem(storageKey, String(next)); } catch { /* The board still plays. */ }
    if (scratchMatches(board, next) >= 3) {
      void unlock(next);
    }
  }

  const seconds = offer ? Math.max(0, Math.ceil((offer.expiresAt - now) / 1000)) : 0;
  const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((number) => String(number).padStart(2, "0")).join(":");

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-label="Rella After Hours holiday scratcher">
        <header className={styles.brand}>
          <span className={styles.logo}>
            <Image src="/brand/rella-logo-black.svg" width={108} height={37} alt="Rella Aesthetics" />
          </span>
          <span>Rella After Hours<br />Holiday Pop Up</span>
        </header>
        <div className={styles.content}>
          {offer ? (
            <>
              <p className={styles.eyebrow}>{seconds ? "Three matched" : "Booking window ended"}</p>
              <h1 ref={resultHeading} tabIndex={-1}>
                {seconds ? <>You unlocked <em>25% off.</em></> : <>Your offer <em>expired.</em></>}
              </h1>
            </>
          ) : (
            <>
              <p className={styles.eyebrow}>Your Rella bonus</p>
              <h1>Match <em>three.</em></h1>
              <p className={styles.hint}>Scratch or tap to match three 25% off tiles.</p>
            </>
          )}
          <div className={styles.board} role="group" aria-label={`${board.tiles.length} scratch squares`}>
            {board.tiles.map((symbol, index) => (
              <FoilBox
                key={index}
                index={index}
                symbol={symbol}
                open={Boolean(offer) || Boolean(opened & (1 << index))}
                matched={symbol === board.match}
                locked={Boolean(offer) || saving || matchCount >= 3}
                onOpen={() => scratch(index)}
              />
            ))}
          </div>
          <p className={styles.progress} role="status">
            {offer ? (seconds ? "Bonus unlocked" : "Booking window ended") : `${Math.min(3, matchCount)} of 3 matches`}
          </p>
          <p className={styles.disclosure}>
            Your 25% bonus is guaranteed. Your entry determines the offer.
          </p>
          {saving && <p className={styles.hint} role="status">Unlocking your offer…</p>}
          {!offer && matchCount >= 3 && !saving && (
            <>
              {error && <p className={styles.hint} role="alert">Your offer couldn’t load. Try again to unlock it.</p>}
              <button className={styles.action} type="button" onClick={() => void unlock(opened)}>
                Unlock 25% off
              </button>
            </>
          )}
          {offer && seconds > 0 && (
            <div className={styles.offer}>
              <p className={styles.hint}>Book within 24 hours to use this offer.</p>
              <div className={styles.deadline}>
                <p className={styles.eyebrow}>Time left to book</p>
                <p role="timer" className={styles.clock}>{time}</p>
                <p className={styles.hint}>Book by {pacificDate.format(offer.expiresAt)}</p>
              </div>
              <BookTrigger className={styles.action} intent={bookingIntent}>Book now</BookTrigger>
              <p className={styles.hint}>Save this code and show Rella to receive your offer.</p>
              <p className={styles.code}>{offer.code}</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
