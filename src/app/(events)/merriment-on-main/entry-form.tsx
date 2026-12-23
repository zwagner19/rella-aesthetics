"use client";

import { useRef, useState, type FormEvent } from "react";
import { merrimentApiPath, merrimentChoices, merrimentScratcherPath } from "@/lib/merriment";
import styles from "./page.module.css";

const attemptKey = "rella-merriment-pending-entry";

export default function EntryForm() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const attempt = useRef("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    if (!attempt.current) {
      attempt.current = crypto.randomUUID();
      try {
        attempt.current = sessionStorage.getItem(attemptKey) || attempt.current;
        sessionStorage.setItem(attemptKey, attempt.current);
      } catch { /* A retry on this page still uses the same ID. */ }
    }
    pending.current = true;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`${merrimentApiPath}/entry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: attempt.current,
          name: form.get("name"),
          email: form.get("email"),
          phone: form.get("phone"),
          choice: form.get("choice"),
          rules: form.has("rules"),
          marketing: form.has("marketing"),
        }),
      });
      if (response.ok && (await response.json()).accepted === true) {
        try { sessionStorage.removeItem(attemptKey); } catch { /* A saved entry still opens. */ }
        window.location.replace(merrimentScratcherPath);
        return;
      }
      const messages: Record<number, string> = {
        400: "Check your answers before sending your entry.",
        409: "An entry already exists for this attempt. Retry with the same answers or ask Rella staff for help.",
        410: "Entries are closed for this event.",
      };
      setError(messages[response.status] ?? "We couldn’t confirm your entry. Please try again with the same answers.");
    } catch {
      setError("We couldn’t confirm your entry. Please try again with the same answers.");
    }
    pending.current = false;
    setSubmitting(false);
  }

  return (
    <form className={styles.nativeForm} method="post" onSubmit={submit}>
      <fieldset disabled={submitting}>
        <label>Full name
          <input name="name" autoComplete="name" maxLength={120} required />
        </label>
        <label>Email address
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <label>Phone number for prize contact (optional)
          <input name="phone" type="tel" autoComplete="tel" maxLength={30} />
        </label>
        <label>Which prize would you like to enter for?
          <select name="choice" defaultValue="" required>
            <option value="" disabled>Choose one prize</option>
            {merrimentChoices.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
        <label className={styles.check}>
          <input type="checkbox" name="rules" required />
          <span>I meet the eligibility requirements and agree to the <a href="/promotional-terms" target="_blank" rel="noreferrer">Official Rules</a>.</span>
        </label>
        <label className={styles.check}>
          <input type="checkbox" name="marketing" />
          <span>Optional. Yes, email me Rella Aesthetics news and offers based on my interests. I can unsubscribe anytime. My choice does not affect my entry.</span>
        </label>
        <p className={styles.note}>Your entry includes a guaranteed 25% bonus for the offer you choose. Match three on your scratch card to unlock it, then book within 24 hours.</p>
        {error && <p className={styles.formError} role="alert">{error}</p>}
        <button className={styles.primary} type="submit">
          {submitting ? "Saving entry…" : "Submit entry"}
        </button>
      </fieldset>
    </form>
  );
}
