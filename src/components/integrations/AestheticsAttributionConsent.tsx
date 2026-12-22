"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { registerAestheticsBookingPreparation } from "@/lib/aesthetics-booking-boundary";
import { requestClinicBookingEntry } from "@/lib/clinic-booking-entry";
import { WebsiteInsights } from "@/lib/website-insights";
import { PublicAnalyticsParent } from "@/lib/public-analytics-parent";
import { useGuidedBooking } from "@/components/guided-booking/BookingExperienceProvider";
import {
  AESTHETICS_CONSENT_CHANNEL,
  AestheticsAttributionController,
  cleanAestheticsBookingHref,
  createBrowserAestheticsAttributionRuntime,
  isAestheticsBookingHref,
  isApprovedAestheticsPage,
  type AestheticsConsentMessage,
  type AestheticsConsentView,
} from "@/lib/aesthetics-attribution";
import styles from "./AestheticsAttributionConsent.module.css";

const INITIAL_VIEW: AestheticsConsentView = {
  mode: "hidden",
  phase: "hidden",
  choice: "unknown",
  status: "",
};

const BOOKING_LINK_SELECTOR =
  'a[href^="https://book.experiencerella.com/"]';

export function AestheticsAttributionConsent() {
  return <Suspense fallback={null}><AestheticsAttributionConsentClient /></Suspense>;
}

function AestheticsAttributionConsentClient() {
  const [view, setView] = useState(INITIAL_VIEW);
  const controllerRef = useRef<AestheticsAttributionController | null>(null);
  const analyticsRef = useRef<PublicAnalyticsParent | null>(null);
  const viewRef = useRef(INITIAL_VIEW);
  const bookingOpen = useGuidedBooking()?.isOpen ?? false;
  const bookingOpenRef = useRef(bookingOpen);
  useEffect(() => { bookingOpenRef.current = bookingOpen; }, [bookingOpen]);
  const panelRef = useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const search = useSearchParams()?.toString();
  const openBooking = useGuidedBooking()?.open;

  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(AESTHETICS_CONSENT_CHANNEL);
    } catch {
      channel = null;
    }

    const publish = (message: AestheticsConsentMessage) => {
      try {
        channel?.postMessage(message);
      } catch {
        // Focus and page lifecycle reconciliation remain as the fallback.
      }
    };
    const controller = new AestheticsAttributionController(
      createBrowserAestheticsAttributionRuntime(publish),
    );
    controllerRef.current = controller;
    const analytics = new PublicAnalyticsParent();
    const insights = new WebsiteInsights();
    analyticsRef.current = analytics;
    const unsubscribe = controller.subscribe((next) => {
      viewRef.current = next;
      analytics.reconcile(next, bookingOpenRef.current);
      insights.reconcile(next);
      setView(next);
    });
    const unregisterPreparation = registerAestheticsBookingPreparation(() => controller.prepareBooking());

    function sanitizeBookingLinks() {
      if (
        !isApprovedAestheticsPage(
          window.location.hostname,
          window.location.pathname,
        )
      ) {
        return;
      }
      document
        .querySelectorAll<HTMLAnchorElement>(BOOKING_LINK_SELECTOR)
        .forEach((link) => {
          const clean = cleanAestheticsBookingHref(link.href);
          if (clean !== link.href) link.href = clean;
        });
    }

    function reconcile() {
      sanitizeBookingLinks();
      controller.reconcileNavigation();
    }

    function handleDocumentClick(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;

      if (isAestheticsBookingHref(link.href)) {
        if (
          !isApprovedAestheticsPage(
            window.location.hostname,
            window.location.pathname,
          )
        ) {
          return;
        }
        const clean = cleanAestheticsBookingHref(link.href);
        if (clean !== link.href) link.href = clean;
        const continueInSite = link.dataset.guidedBooking === "modal"
          ? () => { if (link.isConnected) link.click(); }
          : undefined;
        if (controller.guardBookingNavigation(clean, continueInSite)) {
          event.preventDefault();
          window.requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
        }
        return;
      }

      // App Router layouts persist. Reconcile after a client-side link updates
      // the address bar so a newly arrived paid click cannot be missed.
      window.setTimeout(reconcile, 0);
    }

    function handleVisibilityChange() {
      if (document.visibilityState !== "hidden") reconcile();
    }

    function handleChannelMessage(event: MessageEvent<unknown>) {
      const message = event.data;
      if (!message || typeof message !== "object") return;
      const candidate = message as Partial<AestheticsConsentMessage>;
      if (candidate.version !== 1) return;
      if (candidate.denialRequested === true) {
        controller.handleRemoteDenial();
      } else if (candidate.grantAcknowledged === true) {
        controller.handleRemoteGrantAcknowledged();
      }
    }

    const observer =
      typeof MutationObserver === "function"
        ? new MutationObserver(sanitizeBookingLinks)
        : null;
    observer?.observe(document.body, {
      attributes: true,
      attributeFilter: ["href"],
      childList: true,
      subtree: true,
    });
    channel?.addEventListener("message", handleChannelMessage);
    document.addEventListener("click", handleDocumentClick, { capture: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", reconcile);
    window.addEventListener("pageshow", reconcile);
    window.addEventListener("popstate", reconcile);

    sanitizeBookingLinks();
    controller.start();

    return () => {
      observer?.disconnect();
      analytics.destroy();
      insights.destroy();
      analyticsRef.current = null;
      channel?.removeEventListener("message", handleChannelMessage);
      channel?.close();
      document.removeEventListener("click", handleDocumentClick, {
        capture: true,
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", reconcile);
      window.removeEventListener("pageshow", reconcile);
      window.removeEventListener("popstate", reconcile);
      unsubscribe();
      unregisterPreparation();
      controller.destroy();
      if (controllerRef.current === controller) controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    function reconcileEntry() {
      const controller = controllerRef.current;
      if (!controller) return;
      controller.reconcileNavigation();
      if (openBooking) {
        requestClinicBookingEntry(controller, {
          currentHref: () => window.location.href,
          replaceHref: href => window.history.replaceState(window.history.state, "", href),
          open: openBooking,
        });
      }
    }
    reconcileEntry();
    window.addEventListener("hashchange", reconcileEntry);
    window.addEventListener("popstate", reconcileEntry);
    return () => {
      window.removeEventListener("hashchange", reconcileEntry);
      window.removeEventListener("popstate", reconcileEntry);
    };
  }, [pathname, search, openBooking]);

  useEffect(() => {
    analyticsRef.current?.reconcile(viewRef.current, bookingOpen);
  }, [bookingOpen, pathname, search]);

  // Keep the controller mounted, but never cover the appointment form.
  if (view.mode === "hidden" || bookingOpen) return null;

  if (view.mode === "reopen") {
    return (
      <button
        type="button"
        className={styles.reopen}
        aria-controls="rella-aesthetics-cookie-panel"
        aria-expanded="false"
        onClick={() => controllerRef.current?.openSettings()}
      >
        Cookie settings
      </button>
    );
  }

  const busy = view.phase === "granting" || view.phase === "denying";
  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      id="rella-aesthetics-cookie-panel"
      className={styles.panel}
      role="region"
      aria-labelledby="rella-aesthetics-cookie-title"
      aria-describedby={view.status
        ? "rella-aesthetics-cookie-status rella-aesthetics-cookie-copy"
        : "rella-aesthetics-cookie-copy"}
      onKeyDown={(event) => {
        if (event.key === "Escape") controllerRef.current?.closeSettings();
      }}
    >
      <h2 id="rella-aesthetics-cookie-title" className={styles.title}>
        {view.phase === "choice" && view.status ? "Continue to booking" : "Cookies"}
      </h2>
      <p id="rella-aesthetics-cookie-copy" className={styles.copy}>
        Allow Google Analytics visits, ad attribution, and Rella’s click, scroll and
        booking-step counts. No session recordings or form entries. {" "}
        <a href="/privacy-policy">
          Privacy policy
        </a>
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.button} ${styles.accept}`}
          disabled={busy}
          onClick={() => void controllerRef.current?.accept()}
        >
          Accept cookies
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.decline}`}
          disabled={view.phase === "denying"}
          onClick={() => void controllerRef.current?.deny()}
        >
          {view.choice === "granted" ? "Turn off" : "Decline"}
        </button>
      </div>
      {view.status ? (
        <p id="rella-aesthetics-cookie-status" className={styles.status} role="status" aria-live="polite">
          {view.status}
        </p>
      ) : null}
    </section>
  );
}
