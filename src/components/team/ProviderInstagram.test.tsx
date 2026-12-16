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
const regulars = [anna, devyn, marisa, warda];

describe("injector Instagram links", () => {
  it.each([
    [TeamPage, [...regulars, "lipsbylis"]],
    [HomeProviders, regulars],
    [VacavillePage, [anna, warda]],
    [NapaHousePage, [devyn, marisa, warda]],
    [VacavilleBotoxPage, regulars],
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

  it("keeps Elissa separate from clinic cards and skips unlisted accounts", () => {
    const html = renderToStaticMarkup(<TeamPage />);
    expect(html).toContain('Elissa Flynn · Private events</h3><a href="https://www.instagram.com/lipsbylis/"');
    expect(renderToStaticMarkup(<ProviderInstagram name="Natalie" />)).toBe("");
  });
});
