import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function LaserDraftLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main id="main" className="flex-1 bg-paper text-ink">
      <div className="mx-auto max-w-[960px] px-6 py-16 md:px-12 md:py-24">
        <p className="rella-editorial-eyebrow mb-6">
          Rella Aesthetics · Draft for review
        </p>
        {children}
      </div>
    </main>
  );
}
