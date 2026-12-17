import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AnalysisCabin } from "@/components/analysis/AnalysisCabin";
import { getAnalysis } from "@/lib/services/analysisService";
import { isProductionDataUnavailableError } from "@/lib/runtime/productionPolicy";

type MatchPageProps = {
  params: Promise<{ id: string }>;
};

const loadMatch = cache(async (id: string) => {
  try {
    return await getAnalysis(id, { persist: false });
  } catch (error) {
    if (isProductionDataUnavailableError(error)) return "unavailable" as const;
    throw error;
  }
});

export async function generateMetadata({ params }: MatchPageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await loadMatch(id);
  if (result === "unavailable") return { title: "Datos reales no disponibles" };
  if (!result) return {};

  const { homeTeam, awayTeam } = result.analysis.match;
  return { title: `${homeTeam.name} vs. ${awayTeam.name}` };
}

export default async function MatchPage({ params }: MatchPageProps) {
  const { id } = await params;
  const result = await loadMatch(id);
  if (result === "unavailable") {
    return (
      <main className="page-shell">
        <section className="empty-state" role="status">
          <h1>Datos reales no disponibles</h1>
          <p>La configuración operativa no está disponible en este momento.</p>
        </section>
      </main>
    );
  }
  if (!result) notFound();
  return (
    <AnalysisCabin
      initialAnalysis={result.analysis}
      dataset={result.dataset}
    />
  );
}
