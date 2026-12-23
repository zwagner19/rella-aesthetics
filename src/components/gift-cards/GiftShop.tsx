"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useGuidedBooking } from "@/components/guided-booking/BookingExperienceProvider";
import { GIFT_CARD_STORE, GIFT_CODE, GIFT_DEADLINE, OFFER_END, giftOfferActive, giftOfferPage } from "@/lib/gift-cards/shop";
import { GiftCardArt } from "./GiftCardArt";
import s from "./GiftShop.module.css";

// Keep cached documents and pages restored from the back button in sync with Pacific time.
function useGiftOffer(delay = 0) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const update = () => setActive(giftOfferActive(Date.now()));
    const show = window.setTimeout(() => {
      update();
      window.addEventListener("pageshow", update);
      document.addEventListener("visibilitychange", update);
    }, delay);
    const expire = giftOfferActive(Date.now())
      ? window.setTimeout(update, OFFER_END - Date.now())
      : undefined;
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(expire);
      window.removeEventListener("pageshow", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [delay]);
  return active;
}

function Coupon() {
  const [message, setMessage] = useState("Copy code");
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(GIFT_CODE);
      setMessage("Copied");
    } catch {
      setMessage("Select the code to copy");
    }
  }
  return (
    <div className={s.coupon}>
      <strong>{GIFT_CODE}</strong>
      <button type="button" onClick={copyCode} aria-live="polite">{message}</button>
    </div>
  );
}

export function GiftShop() {
  const active = useGiftOffer();
  return (
    <section className={s.hero} aria-labelledby="gift-title">
      <div className={s.inner}>
        <div className={s.details}>
          <p className={s.eyebrow}>Rella gift cards &nbsp; / &nbsp; Napa &amp; Vacaville</p>
          <h1 id="gift-title">{active ? <>Give $200 <em>for $50</em></> : <>A gift <em>from Rella</em></>}</h1>
          {active ? (
            <>
              <p>For gifts to <strong>new Rella clients only.</strong> Select “Add $200” in Boulevard. The full value appears first. Apply this code at checkout.</p>
              <Coupon />
              <p className={s.deadline}>Confirm a $50 total before paying. Offer ends {GIFT_DEADLINE}.</p>
            </>
          ) : (
            <p>Choose Napa or Vacaville, select a gift card and complete your purchase through Boulevard.</p>
          )}
          <a className={s.buy} href={GIFT_CARD_STORE} rel="noreferrer">
            Buy a gift card <span aria-hidden="true">↗</span>
          </a>
          <p className={s.vendor}>Secure checkout with Boulevard</p>
        </div>
        <div className={s.art} aria-hidden="true">
          <GiftCardArt value={active ? "$200" : "Rella"} meta="Napa  ·  Vacaville" />
        </div>
      </div>
    </section>
  );
}

const DISMISSED = "rella:christmas-2026:dismissed";
let closedThisVisit = false;

function ChristmasPopup() {
  const active = useGiftOffer(10_000);
  const [closed, setClosed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return closedThisVisit || sessionStorage.getItem(DISMISSED) === "1";
    } catch {
      return closedThisVisit;
    }
  });

  function close() {
    closedThisVisit = true;
    setClosed(true);
    try {
      sessionStorage.setItem(DISMISSED, "1");
    } catch {
      // Dismissal still works with browser storage disabled.
    }
  }

  useEffect(() => {
    if (!active || closed) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('[aria-modal="true"]')) close();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [active, closed]);

  if (!active || closed) return null;
  return (
    <aside className={s.popup} aria-label="Christmas gift card offer">
      <button className={s.close} type="button" aria-label="Dismiss gift card offer" onClick={close}>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3 15 15M3 15 15 3" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      </button>
      <Link href="/gift-cards" onClick={close}>
        <span className={s.eyebrow}>Christmas gift cards</span>
        <strong>Give $200 <em>for $50</em></strong>
        <span>For gifts to new Rella clients only.</span>
        <span className={s.shop}>Shop gift cards <span aria-hidden="true">→</span></span>
      </Link>
    </aside>
  );
}

export function GiftOfferPopup() {
  const pathname = usePathname();
  const booking = useGuidedBooking();
  return giftOfferPage(pathname) && !booking?.isOpen ? <ChristmasPopup /> : null;
}
