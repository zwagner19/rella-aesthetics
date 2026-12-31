import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TeamPage from "@/app/(site)/team/page";
import VacavillePage from "@/app/(site)/locations/vacaville/page";
import VacavilleBotoxPage from "@/app/(site)/vacaville/botox/page";
import VacavilleIvTherapyPage from "@/app/(site)/vacaville/iv-therapy/page";
import HormonePeptideTherapyPage from "@/app/(site)/services/hormone-peptide-therapy/page";
import { HomeProviders } from "@/components/home/HomeProviders";
import { NapaHousePage } from "@/components/location/NapaHousePage";
import { ProviderInstagram } from "./ProviderInstagram";

const anna = "injectedbyanna";
const devyn = "dietcokewithdevyn";
const marisa = "facebymarisa";
const warda = "wardathepa";
const natalie = "natalietheesthetician";
const michaela = "makbrows";
const sandra = "ma._sandram";
const injectors = [anna, devyn, marisa, warda];
const team = [...injectors, natalie, michaela, sandra];

describe("team Instagram links", () => {
  it.each([
    [TeamPage, team],
    [HomeProviders, team],
    [VacavillePage, [anna, warda, michaela, sandra]],
    [NapaHousePage, [devyn, marisa, warda, natalie]],
    [VacavilleBotoxPage, injectors],
    [VacavilleIvTherapyPage, [anna, warda]],
    [HormonePeptideTherapyPage, [warda]],
  ] as const)("renders only the expected professional profiles in %s", (Page, handles) => {
    const html = renderToStaticMarkup(<Page />);
    const links = [...html.matchAll(/<a href="https:\/\/www\.instagram\.com\/([\w.]+)\/"[^>]*>/g)];
    expect(links.map(([, handle]) => handle).sort()).toEqual([...handles].sort());
    for (const [link, handle] of links) {
      expect(link).toContain('rel="noopener noreferrer"');
      expect(link).toContain('target="_blank"');
      expect(html).toContain(`>@${handle}<`);
    }
  });

  it("keeps private-event staff off the public directory and skips unlisted accounts", () => {
    expect(renderToStaticMarkup(<TeamPage />)).not.toMatch(/Elissa Flynn|lipsbylis/i);
    expect(renderToStaticMarkup(<ProviderInstagram name="Elissa Flynn" />)).toBe("");
  });
});
