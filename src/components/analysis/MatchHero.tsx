"use client";

import React from "react";
import { TeamVisual } from "@/components/shared/TeamVisual";
import { APP_TIME_ZONE_ABBREVIATION } from "@/lib/time/colombia";
import type { AnalysisResult } from "@/types/domain";

function matchMetaText(match: AnalysisResult["match"]) {
  const originLabel =
    match.dataOrigin === "DEMO" ? "Muestra local" : "Datos reales";
  return `${match.date} · ${match.time} ${APP_TIME_ZONE_ABBREVIATION} · ${match.venue} · ${originLabel}`;
}

export function MatchHero({ analysis }: { analysis: AnalysisResult }) {
  const match = analysis.match;
  return (
    <header className="match-hero">
      <div className="match-hero-light" />
      <span className="section-kicker">
        {match.competition.name} · {match.competition.stage}
      </span>
      <h1
        className="match-versus"
        aria-label={`${match.homeTeam.name} vs. ${match.awayTeam.name}`}
      >
        <span className="match-versus-team">
          <TeamVisual
            team={match.homeTeam}
            competitionKind={match.competition.kind}
            side="home"
            size="hero"
          />
          <strong>{match.homeTeam.name}</strong>
        </span>
        <i aria-hidden="true">×</i>
        <span className="match-versus-team">
          <strong>{match.awayTeam.name}</strong>
          <TeamVisual
            team={match.awayTeam}
            competitionKind={match.competition.kind}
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
