import { Kaushan_Script, Patrick_Hand_SC } from "next/font/google";
import styles from "./theme.module.css";

const brush = Kaushan_Script({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-after-hours-script",
  display: "swap",
});

const hand = Patrick_Hand_SC({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-after-hours-hand",
  display: "swap",
});

export default function AfterHoursLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${brush.variable} ${hand.variable} ${styles.theme}`}>{children}</div>;
}
