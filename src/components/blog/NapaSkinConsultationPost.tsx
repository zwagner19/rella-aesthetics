import Image from "next/image";
import Link from "next/link";
import type { LocalEditorialPost } from "@/lib/local-editorial-posts";

export function NapaSkinConsultationPost({ post }: { post: LocalEditorialPost }) {
  const url = `https://experiencerella.com/blog/${post.slug}`;
  const articleSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: post.title,
        description: post.excerpt,
        datePublished: post.publishedAt,
        dateModified: post.modifiedAt,
        mainEntityOfPage: url,
        image: `https://experiencerella.com${post.coverImage}`,
        author: { "@type": "Organization", name: post.authorName, url: "https://experiencerella.com/about" },
        publisher: { "@type": "Organization", "@id": "https://experiencerella.com/#organization", name: "Rella Aesthetics", url: "https://experiencerella.com" },
        about: [
          { "@type": "Thing", name: "Microneedling and chemical peel consultation" },
          { "@type": "City", name: "Napa" },
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://experiencerella.com/" },
          { "@type": "ListItem", position: 2, name: "Education", item: "https://experiencerella.com/blog" },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  };
  const publishedDate = new Intl.DateTimeFormat("en-US", {
    month: "long", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles",
  }).format(new Date(post.publishedAt));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, "\\u003c") }} />
      <article>
        <header className="bg-rose-blush py-14 md:py-20">
          <div className="mx-auto max-w-[1000px] px-6 md:px-8 lg:px-12">
            <nav aria-label="Breadcrumb" className="mb-8 text-sm text-silver-dark">
              <ol className="flex flex-wrap items-center gap-2">
                <li><Link href="/" className="hover:text-rose-text">Home</Link></li>
                <li aria-hidden="true">/</li>
                <li><Link href="/blog" className="hover:text-rose-text">Education</Link></li>
                <li aria-hidden="true">/</li>
                <li aria-current="page">Napa skin consultation guide</li>
              </ol>
            </nav>
            <p className="mb-5 text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-rose-text">{post.eyebrow}</p>
            <h1 className="max-w-[900px] break-words text-[clamp(2.1rem,6vw,4.25rem)] font-medium leading-[1.08] tracking-[-0.035em] text-rose-text">{post.title}</h1>
            <div className="mt-7 flex flex-wrap gap-x-4 gap-y-2 text-sm text-silver-dark">
              <span>Published by {post.authorName}</span><span aria-hidden="true">·</span>
              <time dateTime={post.publishedAt}>{publishedDate}</time><span aria-hidden="true">·</span>
              <span>{post.readingTime}</span>
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-[1000px] px-6 pt-10 md:px-8 lg:px-12">
          <div className="relative aspect-[16/9] overflow-hidden bg-oat md:aspect-[2/1]">
            <Image src={post.coverImage} alt={post.coverAlt} fill preload className="object-cover" sizes="(max-width: 1000px) 100vw, 1000px" />
          </div>
        </div>
        <div className="mx-auto max-w-[800px] px-6 py-12 md:px-8 md:py-16">
          <div id="consultation-guide" className="space-y-6 text-base leading-8 text-silver-dark [&_a]:font-medium [&_a]:text-rose-text [&_a]:underline [&_a]:underline-offset-4">
            <p>{"If you are comparing microneedling and chemical peels in Napa, start with the change you want to see in your skin. Neither treatment is automatically the better choice. Your skin, treatment history, goals, and calendar help determine whether either option makes sense."}</p>
            <p>{"You do not need to choose the procedure before asking for help. A useful consultation should leave you understanding the proposed treatment, why it fits your goals, what recovery may involve, and what the full plan costs."}</p>
            <h2 className="pt-7 text-2xl font-medium leading-snug tracking-[-0.025em] text-rose-text md:text-3xl">{"What is the difference?"}</h2>
            <p>{"A chemical peel uses a chemical solution to exfoliate the skin. Peels vary, so the specific peel and its depth matter when discussing suitability and recovery. See the American Academy of Dermatology's "}<a href="https://www.aad.org/public/cosmetic/younger-looking/chemical-peels-overview">{"chemical peel overview"}</a>{"."}</p>
            <p>{"Microneedling uses small needles to create controlled punctures in the skin. It is a different procedure from a peel. The American Academy of Dermatology explains the basics in its "}<a href="https://www.aad.org/public/cosmetic/scars-stretch-marks/microneedling-fade-scars">{"microneedling guide"}</a>{"."}</p>
            <p>{"The treatment name alone does not tell you what your appointment will involve. Ask which procedure is being proposed for you and why. If you searched for microneedling and chemical peels together, that does not mean you should book both for the same visit. Ask whether one, a staged plan, or another approach is appropriate."}</p>
            <h2 className="pt-7 text-2xl font-medium leading-snug tracking-[-0.025em] text-rose-text md:text-3xl">{"Bring one clear skin goal"}</h2>
            <p>{"Instead of starting with “I need microneedling,” try describing the concern: “My skin looks uneven in photos,” “I am bothered by texture,” or “I want to discuss marks left after breakouts.” These are starting points for a conversation, not a diagnosis or a promise that either treatment will address them."}</p>
            <p>{"Bring your questions and, if helpful, a photo showing the concern in ordinary lighting. Ask what change is realistic, how it would be assessed, and what the provider would recommend if neither treatment fits."}</p>
            <h2 className="pt-7 text-2xl font-medium leading-snug tracking-[-0.025em] text-rose-text md:text-3xl">{"Compare the actual plans"}</h2>
            <p>{"Use the same questions for both options so you can compare more than the treatment name."}</p>
            <div className="my-8 overflow-x-auto border border-ink/12">
              <table className="w-full min-w-[500px] border-collapse text-left text-base">
                <caption className="sr-only">Questions to compare microneedling and chemical peel plans</caption>
                <thead className="bg-rose-blush"><tr>
                  <th scope="col" className="px-4 py-3 font-medium text-ink">{"Ask about"}</th>
                  <th scope="col" className="px-4 py-3 font-medium text-ink">{"What to clarify"}</th>
                </tr></thead><tbody>
                <tr className="border-t border-silver-pale align-top">
                  <th scope="row" className="px-4 py-3">{"Suitability"}</th>
                  <td className="px-4 py-3">{"Why is this option appropriate for my skin and history?"}</td>
                </tr>
                <tr className="border-t border-silver-pale align-top">
                  <th scope="row" className="px-4 py-3">{"The procedure"}</th>
                  <td className="px-4 py-3">{"Which peel or microneedling treatment would I actually receive?"}</td>
                </tr>
                <tr className="border-t border-silver-pale align-top">
                  <th scope="row" className="px-4 py-3">{"Recovery"}</th>
                  <td className="px-4 py-3">{"What might be visible afterward, and what activities could need adjusting?"}</td>
                </tr>
                <tr className="border-t border-silver-pale align-top">
                  <th scope="row" className="px-4 py-3">{"Timing"}</th>
                  <td className="px-4 py-3">{"How does the plan fit my upcoming events and travel?"}</td>
                </tr>
                <tr className="border-t border-silver-pale align-top">
                  <th scope="row" className="px-4 py-3">{"Cost"}</th>
                  <td className="px-4 py-3">{"What is the current price, and what is included?"}</td>
                </tr>
                <tr className="border-t border-silver-pale align-top">
                  <th scope="row" className="px-4 py-3">{"Follow-up"}</th>
                  <td className="px-4 py-3">{"Who do I contact with a question after treatment?"}</td>
                </tr>
              </tbody></table>
            </div>
            <p>{"If a series is proposed, ask how the next appointment would be decided and what the expected total cost would be. Confirm whether consultation, follow-up, and recommended home-care products are included or separate. A lower starting price does not explain the whole plan."}</p>
            <h2 className="pt-7 text-2xl font-medium leading-snug tracking-[-0.025em] text-rose-text md:text-3xl">{"Plan around your real calendar"}</h2>
            <p>{"A wedding, work presentation, vacation, or outdoor event is worth mentioning before you book. Ask for recovery expectations for the specific procedure being considered. Avoid assuming that a friend's experience—or a photo online—predicts yours."}</p>
            <p>{"Share your current skin-care products, medicines, previous treatments, and any reactions with the treating clinician. Ask for individualized preparation and aftercare instructions rather than changing your routine based on a general article. The AAD's "}<a href="https://www.aad.org/public/cosmetic/younger-looking/chemical-peels-preparation">{"chemical peel consultation guide"}</a>{" is a useful starting point for organizing your questions."}</p>
            <h2 className="pt-7 text-2xl font-medium leading-snug tracking-[-0.025em] text-rose-text md:text-3xl">{"Explore your options at Napa House"}</h2>
            <p>{"Rella's "}<Link href="/napa/chemical-peel">{"Napa chemical peel page"}</Link>{" and "}<Link href="/napa/microneedling">{"Napa microneedling page"}</Link>{" explain the local treatment options. Use them to prepare questions rather than to decide your suitability on your own."}</p>
            <p>{"Before reserving a procedure, confirm the service, current price, and provider for your visit. If you are unsure which appointment to choose, start with the contact and booking options on the "}<Link href="/locations/napa">{"Napa House location page"}</Link>{". You can also find directions and practical details there."}</p>
            <p>{"The most useful first step is a clear conversation about your skin and the plan—not committing to two treatments because both appeared in a search."}</p>
          </div>
          <p className="mt-12 border-t border-silver-pale pt-6 text-sm">
            <Link href="/blog" className="font-medium text-rose-text underline underline-offset-4">Back to education and guides</Link>
          </p>
        </div>
      </article>
    </>
  );
}
