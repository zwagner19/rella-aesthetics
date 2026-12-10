import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { merrimentBridgeConfigured } from "@/lib/merriment-bridge";
import { merrimentChoices } from "@/lib/merriment";
import EntryForm from "./entry-form";
import styles from "./page.module.css";

const responder =
  "https://docs.google.com/forms/d/e/1FAIpQLScbEfYJC_oypgenPWz66x-_hvLYjxqT_O3-SaoafAGSS7kgIg/viewform";

export const metadata: Metadata = {
  title: "Rella After Hours — Holiday Pop Up",
  description: "Six winners receive 150 units of Dysport each. Two winners receive one face-only SkinPen microneedling treatment each.",
  alternates: { canonical: "/merriment-on-main" },
  robots: { index: false, follow: true },
};

export default function MerrimentOnMainPage() {
  const scratcherEnabled = merrimentBridgeConfigured();
  return (
    <div className={styles.event}>
      <header className={styles.header}>
        <Link className={styles.logo} href="/" aria-label="Rella Aesthetics home">
          <Image src="/brand/rella-logo-black.svg" alt="Rella Aesthetics" width={112} height={39} />
        </Link>
        <span>December 10, 2026</span>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="merriment-title">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>A little holiday magic, after hours...</p>
            <h1 id="merriment-title">Rella After Hours</h1>
            <p className={styles.subtitle}>Holiday Pop Up</p>
            <div className={styles.rule} aria-hidden="true" />
            <p className={styles.date}>
              <time dateTime="2026-12-10">Thursday, December 10</time>
              <span>Two prizes · Eight winners</span>
            </p>
            <p className={styles.intro}>{scratcherEnabled
              ? "Choose your prize, enter tonight’s drawing, and unlock your Rella scratch card. Drop your coin in the matching box."
              : "Choose your prize, enter tonight’s drawing, then drop your Rella coin in the matching box."}</p>
            <a className={styles.primary} href="#enter">Enter to win <span aria-hidden="true">↓</span></a>
            <p className={styles.note}>Ages 18+ · No purchase necessary</p>
          </div>
          <div className={styles.illustration} aria-hidden="true">
            <Image
              src="/events/after-hours-holiday.svg"
              alt=""
              width={420}
              height={470}
            />
          </div>
        </section>

        <section className={styles.entry} id="enter" aria-labelledby="entry-title">
          <div className={styles.prizes}>
            <p className={styles.eyebrow}>Two prizes. Eight winners.</p>
            <h2>Chance to win...</h2>
            <ul>
              {merrimentChoices.map(({ name, detail, icon }) => (
                <li key={name}>
                  <span className={styles.stamp} aria-hidden="true">{icon}</span>
                  <div><h3>{name}</h3><p>{detail}</p></div>
                </li>
              ))}
            </ul>
            <p className={styles.bonusNote}>Enter tonight.<br />Unlock a little extra Rella.</p>
            <p className={styles.note}>
              Treatment prizes are subject to consultation and clinical eligibility.
            </p>
          </div>

          <div className={styles.form}>
            <div className={styles.formHeading}>
              <h2 id="entry-title">Enter to win...</h2>
              {!scratcherEnabled && <a href={responder} target="_blank" rel="noopener noreferrer">Open form in a new tab ↗</a>}
            </div>
            {scratcherEnabled ? <EntryForm /> : <iframe
              title="Rella After Hours Holiday Pop Up entry form"
              src={`${responder}?embedded=true`}
              loading="lazy"
              referrerPolicy="no-referrer"
            />}
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <Link href="/">Rella After Hours · Holiday Pop Up</Link>
        <nav aria-label="Giveaway policies">
          <Link href="/promotional-terms">Promotional terms</Link>
          <Link href="/privacy-policy">Privacy policy</Link>
        </nav>
      </footer>
    </div>
  );
}
