/**
 * Plain treatment links for a clinic's location page. Each clinic lists only
 * treatments confirmed for that clinic, with its own one-line description, so
 * the two location pages never share swapped-city copy.
 */
export interface LocationTreatmentLink {
  label: string;
  href: string;
  note: string;
}

interface LocationTreatmentLinksProps {
  id: string;
  eyebrow: string;
  heading: string;
  links: readonly LocationTreatmentLink[];
}

export function LocationTreatmentLinks({ id, eyebrow, heading, links }: LocationTreatmentLinksProps) {
  return (
    <section className="rella-site-reveal bg-ivory py-10 md:py-16" aria-labelledby={id}>
      <div className="mx-auto max-w-[1440px] px-6 md:px-8 lg:px-12">
        <div className="mb-6 max-w-[40rem] md:mb-8">
          <p className="rella-editorial-eyebrow mb-4">{eyebrow}</p>
          <h2
            id={id}
            className="text-[clamp(1.5rem,3vw,2.25rem)] font-medium leading-[1.12] tracking-[-0.02em] text-ink"
          >
            {heading}
          </h2>
        </div>
        <ul className="grid gap-x-12 border-t border-rule md:grid-cols-2" role="list">
          {links.map((link) => (
            <li key={link.href} className="border-b border-rule py-4">
              <a href={link.href} className="group block">
                <span className="text-lg font-medium tracking-[-0.01em] text-ink group-hover:underline group-focus-visible:underline">
                  {link.label}
                </span>
                <span className="mt-1 block text-sm font-light leading-relaxed text-silver">{link.note}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
