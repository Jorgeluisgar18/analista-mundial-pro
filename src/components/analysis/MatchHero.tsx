"use client";

import React from "react";
import { TeamVisual } from "@/components/shared/TeamVisual";
import { matchTeamDisplayName, matchTitle } from "@/lib/format/matchTitle";
import { APP_TIME_ZONE_ABBREVIATION } from "@/lib/time/colombia";
import type { AnalysisResult } from "@/types/domain";

function matchMetaText(match: AnalysisResult["match"]) {
  const originLabel =
    match.dataOrigin === "DEMO" ? "Muestra local" : "Datos reales";
  return `${match.date} · ${match.time} ${APP_TIME_ZONE_ABBREVIATION} · ${match.venue} · ${originLabel}`;
}

export function MatchHero({ analysis }: { analysis: AnalysisResult }) {
  const match = analysis.match;
  const { kind } = match.competition;
  const home = { ...match.homeTeam, name: matchTeamDisplayName(match.homeTeam.name, kind) };
  const away = { ...match.awayTeam, name: matchTeamDisplayName(match.awayTeam.name, kind) };
  return (
    <header className="match-hero">
      <div className="match-hero-light" />
      <span className="section-kicker">
        {match.competition.name} · {match.competition.stage}
      </span>
      <h1 className="match-versus" aria-label={matchTitle(match)}>
        <span className="match-versus-team">
          <TeamVisual
            team={home}
            competitionKind={kind}
            side="home"
            size="hero"
          />
          <strong>{home.name}</strong>
        </span>
        <i aria-hidden="true">×</i>
        <span className="match-versus-team">
          <strong>{away.name}</strong>
          <TeamVisual
            team={away}
            competitionKind={kind}
            side="away"
            size="hero"
          />
        </span>
      </h1>
      <p>{matchMetaText(match)}</p>
      <span className="match-status">Análisis preliminar</span>
      {analysis.manuallyUpdated ? (
        <span className="manual-update-label">
          Análisis actualizado manualmente
        </span>
      ) : null}
    </header>
  );
}
