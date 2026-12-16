// Public professional profiles only. A social link does not grant booking access.
const accounts = new Map([
  ["Anna Johnson", "injectedbyanna"],
  ["Devyn Pickett", "dietcokewithdevyn"],
  ["Marisa Avalos", "facebymarisa"],
  ["Warda Harchaoui", "wardathepa"],
  ["Natalie", "natalietheesthetician"],
  ["Michaela", "makbrows"],
  ["Sandra Maldonado", "ma._sandram"],
]);

export function ProviderInstagram({ name }: { name: string }) {
  const handle = accounts.get(name);
  if (!handle) return null;

  return (
    <a
      href={`https://www.instagram.com/${handle}/`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`@${handle} — ${name} on Instagram (opens in a new tab)`}
      className="inline-flex min-h-11 max-w-full items-center gap-1 text-xs font-medium tracking-tight text-ink underline decoration-rose underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 max-[375px]:text-[0.6875rem]"
    >
      <svg
        aria-hidden="true"
        className={`size-3.5 shrink-0 ${handle.length > 18 ? "max-sm:hidden" : "max-[350px]:hidden"}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.25" />
        <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
      </svg>
      <span className="wrap-anywhere max-[350px]:tracking-tighter">@{handle}</span>
    </a>
  );
}
