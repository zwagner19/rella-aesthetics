import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { merrimentBookingIntents, merrimentPath, merrimentScratcherPath, validScratchBoard } from "@/lib/merriment";
import { MerrimentBridgeError, merrimentBridge, merrimentCookie, validMerrimentToken, type MerrimentCard } from "@/lib/merriment-bridge";
import ScratcherCard from "../scratcher-card";
import styles from "../scratcher.module.css";

export const metadata: Metadata = {
  title: "Rella After Hours — Your Holiday Bonus",
  alternates: { canonical: merrimentScratcherPath },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ScratcherPage() {
  const token = (await cookies()).get(merrimentCookie)?.value;
  if (!validMerrimentToken(token)) redirect(`${merrimentPath}#enter`);

  let card: MerrimentCard;
  try {
    card = await merrimentBridge<MerrimentCard>({ action: "card", token });
    if (!validScratchBoard(card?.board) || !Number.isFinite(card.serverTime)) throw new MerrimentBridgeError(503);
  } catch (error) {
    if (error instanceof MerrimentBridgeError && error.status === 404) redirect(`${merrimentPath}#enter`);
    return (
      <main className={styles.page}>
        <section className={`${styles.card} ${styles.content}`}>
          <h1>Try again in a moment.</h1>
          <p className={styles.hint}>Your scratcher couldn’t load.</p>
          <a className={styles.action} href={`${merrimentPath}/scratcher`}>Reload scratcher</a>
        </section>
      </main>
    );
  }
  return (
    <ScratcherCard
      board={card.board}
      cardId={card.cardId}
      initialOffer={card.offer}
      initialTime={card.serverTime}
      bookingIntent={merrimentBookingIntents[card.board.match]}
    />
  );
}
