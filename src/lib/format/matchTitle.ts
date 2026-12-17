import type { CompetitionKind, NormalizedMatch } from "@/types/domain";

export function matchTeamDisplayName(name: string, kind: CompetitionKind) {
  if (kind !== "NATIONAL") return name;
  return name.trim().replace(/\s+National (?:Football )?Team$/i, "");
}

export function matchTitle(
  match: Pick<NormalizedMatch, "homeTeam" | "awayTeam" | "competition">,
) {
  const { kind } = match.competition;
  return `${matchTeamDisplayName(match.homeTeam.name, kind)} vs. ${matchTeamDisplayName(match.awayTeam.name, kind)}`;
}
