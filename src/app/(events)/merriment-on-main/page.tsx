import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { merrimentBridgeConfigured } from "@/lib/merriment-bridge";
import EntryForm from "./entry-form";
import styles from "./page.module.css";

const responder =
  "https://docs.google.com/forms/d/e/1FAIpQLScbEfYJC_oypgenPWz66x-_hvLYjxqT_O3-SaoafAGSS7kgIg/viewform";

const prizes = [
  { name: "Laser", detail: "One face-only CoolPeel or DEKA laser treatment.", icon: "✦" },
  { name: "Microneedling", detail: "One face-only SkinPen microneedling treatment.", icon: "⠿" },
  { name: "Weight loss", detail: "One 12-week weight-loss program with Warda.", icon: "❧" },
  { name: "HydraFacial", detail: "One Deluxe HydraFacial.", icon: "◈" },
] as const;

export const metadata: Metadata = {
  title: "Merriment on Main",
  description: "Enter the Rella Aesthetics holiday drawing at Merriment on Main in downtown Vacaville.",
  alternates: { canonical: "/merriment-on-main" },
  robots: { index: false, follow: true },
};

export default function MerrimentOnMainPage() {
  const scratcherEnabled = merrimentBridgeConfigured();
  return (
    <div className={styles.event}>
      <header className={styles.header}>
        <Link href="/" aria-label="Rella Aesthetics home">
          <Image src="/brand/rella-logo-black.svg" alt="Rella Aesthetics" width={112} height={39} />
        </Link>
        <span>Downtown Vacaville</span>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="merriment-title">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>The Rella holiday giveaway</p>
            <h1 id="merriment-title">Merriment <em>on Main</em></h1>
            <p className={styles.date}>
              <time dateTime="2026-12-01T17:00:00-08:00">Tuesday, December 1</time>
              <span>5–8 PM</span>
            </p>
            <p className={styles.intro}>{scratcherEnabled
              ? "Enter the drawing and unlock your Rella scratch card. Drop your coin at our booth."
              : "Choose a prize, enter the drawing, then drop your Rella coin at our booth."}</p>
            <a className={styles.primary} href="#enter">Enter the drawing <span aria-hidden="true">↓</span></a>
            <p className={styles.note}>Ages 18+ · No purchase necessary</p>
          </div>
          <div className={styles.photo}>
            <Image
              src="/images/clinic/vacaville-exterior.webp"
              alt="The pink entrance at Rella Aesthetics in downtown Vacaville"
              fill
              sizes="(min-width: 850px) 46vw, 100vw"
              className={styles.storefront}
            />
          </div>
        </section>

        <section className={styles.entry} id="enter" aria-labelledby="entry-title">
          <div className={styles.prizes}>
            <h2>Choose your prize</h2>
            <ul>
              {prizes.map(({ name, detail, icon }) => (
                <li key={name}>
                  <span className={styles.stamp} aria-hidden="true">{icon}</span>
                  <div><h3>{name}</h3><p>{detail}</p></div>
                </li>
              ))}
            </ul>
            <p className={styles.note}>
              Treatments and program participation are subject to consultation and clinical eligibility.
            </p>
          </div>

          <div className={styles.form}>
            <div className={styles.formHeading}>
              <h2 id="entry-title">Enter the drawing</h2>
              {!scratcherEnabled && <a href={responder} target="_blank" rel="noopener noreferrer">Open form in a new tab ↗</a>}
            </div>
            {scratcherEnabled ? <EntryForm /> : <iframe
              title="Merriment on Main giveaway entry form"
              src={`${responder}?embedded=true`}
              loading="lazy"
              referrerPolicy="no-referrer"
            />}
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <Link href="/">Rella Aesthetics</Link>
        <nav aria-label="Giveaway policies">
          <Link href="/promotional-terms">Promotional terms</Link>
          <Link href="/privacy-policy">Privacy policy</Link>
        </nav>
      </footer>
    </div>
  );
}
