import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { generateMetadata } from "@/app/match/[id]/page";
import { MatchHero } from "@/components/analysis/MatchHero";
import { DateMatchFinder } from "@/components/home/DateMatchFinder";
import { demoDataset } from "@/data/demo";
import { analyzeMatch } from "@/lib/analysis/analysisEngine";
import { getAnalysis } from "@/lib/services/analysisService";

vi.mock("@/lib/services/analysisService", () => ({ getAnalysis: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each([
  ["204644", "Spain", "Cape Verde Islands"],
  ["204624", "Belgium", "Egypt"],
  ["204630", "Saudi Arabia", "Uruguay"],
])("shows the same short team names for fixture %s", async (fixture, home, away) => {
  const id = `footballdata-io--${fixture}`;
  const dataset = structuredClone(demoDataset);
  dataset.match = {
    ...dataset.match,
    id,
    homeTeam: { ...dataset.match.homeTeam, name: `${home} National Team` },
    awayTeam: { ...dataset.match.awayTeam, name: `${away} National Team` },
  };
  const analysis = analyzeMatch(dataset);
  vi.mocked(getAnalysis).mockResolvedValue({ analysis, dataset });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
    mode: "api",
    source: "Footballdata.io",
    warnings: [],
    matches: [{
      ...dataset.match,
      homeTeam: { ...dataset.match.homeTeam, name: home },
      awayTeam: { ...dataset.match.awayTeam, name: away },
    }],
  })));

  render(<DateMatchFinder initialDate="2026-06-15" />);
  await userEvent.click(screen.getByRole("button", { name: "Buscar partidos" }));
  const row = await screen.findByRole("link", { name: new RegExp(`${home} vs ${away}`) });
  expect(row).toHaveAttribute("href", `/match/${id}`);

  render(<MatchHero analysis={analysis} />);
  const title = `${home} vs. ${away}`;
  const heading = screen.getByRole("heading", { level: 1, name: title });
  expect(within(heading).getByText(home, { exact: true })).toBeVisible();
  expect(within(heading).getByText(away, { exact: true })).toBeVisible();
  expect(await generateMetadata({ params: Promise.resolve({ id }) })).toEqual({ title });
});
