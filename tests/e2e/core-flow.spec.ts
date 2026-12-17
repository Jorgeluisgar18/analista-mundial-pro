import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import pg from "pg";

test.beforeEach(async ({ page }) => {
  // Keep fixture image requests local, including Next's server-side optimizer.
  await page.route(/(?:\/_next\/image\?|https:\/\/flagcdn\.com\/)/, (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="12"><path fill="#dce5ec" d="M0 0h16v12H0z"/></svg>',
    }),
  );
});

function hasPostgresDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  return Boolean(
    databaseUrl &&
      !databaseUrl.startsWith("file:") &&
      databaseUrl.startsWith("postgres"),
  );
}

test("la búsqueda anuncia un 503 y permite reintentar", async ({ page }) => {
  const detail = "No se pudo consultar la jornada. Intenta de nuevo.";
  let releaseFirstResponse!: () => void;
  const firstResponse = new Promise<void>((resolve) => {
    releaseFirstResponse = resolve;
  });
  let attempts = 0;
  await page.route("**/api/matches?**", async (route) => {
    attempts += 1;
    if (attempts === 1) {
      await firstResponse;
      return route.fulfill({ status: 503, json: { detail } });
    }
    return route.fulfill({
      json: { mode: "demo", source: "Muestra local", warnings: [], matches: [] },
    });
  });

  await page.goto("/");
  const finder = page.getByRole("region", { name: /Selecciona la jornada/ });
  const alert = finder.getByRole("alert");
  const search = finder.getByRole("button", { name: /Buscar partidos|Consultando/ });
  await expect(alert).toBeEmpty({ timeout: 3000 });
  await search.focus();
  await page.keyboard.press("Enter");
  try {
    await expect(search).toBeDisabled();
    await expect(search).toBeFocused({ timeout: 3000 });
    await page.keyboard.press("Enter");
    await expect(finder.getByRole("status")).toBeVisible();
  } finally {
    releaseFirstResponse();
  }
  await expect(alert).toBeVisible();
  await expect(alert).toHaveText(detail);
  await expect(search).toBeFocused();
  expect(attempts).toBe(1);
  await page.keyboard.press("Enter");
  await expect(finder.getByText("0 partidos encontrados")).toBeVisible();
  await expect(alert).toBeEmpty();
  await expect(search).toBeFocused();
  expect(attempts).toBe(2);
});

async function deleteManualOverride(description: string) {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) return;

  const pool = new pg.Pool({ connectionString: databaseUrl });
  try {
    await pool.query(
      'DELETE FROM "ManualOverride" WHERE "description" = $1',
      [description],
    );
  } finally {
    await pool.end();
  }
}

test("busca y analiza un partido demo", async ({ page }) => {
  await page.route("**/api/matches?**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        mode: "demo",
        source: "Muestra local de respaldo",
        fetchedAt: "2026-07-02T12:00:00.000Z",
        warnings: [
          "Sin cobertura real disponible: se muestra una muestra local claramente identificada.",
        ],
        providerStatus: [],
        matches: [
          {
            id: "demo-col-bra",
            date: "2026-06-15",
            time: "17:00",
            kickoff: "2026-06-15T22:00:00.000Z",
            status: "preliminary",
            homeTeam: {
              id: "col",
              name: "Colombia",
              code: "COL",
              colors: ["#f5c842", "#163e8c"],
              flag: "🇨🇴",
            },
            awayTeam: {
              id: "bra",
              name: "Brasil",
              code: "BRA",
              colors: ["#f5d547", "#1d8f4b"],
              flag: "🇧🇷",
            },
            competition: {
              id: "wc-2026",
              name: "FIFA World Cup",
              kind: "NATIONAL",
              stage: "Grupo D",
            },
            venue: "MetLife Stadium",
            city: "East Rutherford",
            country: "Estados Unidos",
            timezone: "America/Bogota",
            dataOrigin: "DEMO",
            fetchedAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      }),
    });
  });

  await page.goto("/");
  await expect(page).toHaveTitle(/Analista Mundial Pro/);
  await page.locator('input[aria-label="Fecha"]').fill("2026-06-15");
  await page.getByRole("button", { name: "Buscar partidos" }).click();
  const firstAnalysis = page.getByRole("link", {
    name: "Abrir primer análisis",
  });
  await expect(firstAnalysis).toHaveAttribute("href", "/match/demo-col-bra");
  await Promise.all([
    page.waitForURL(/\/match\/demo-col-bra/),
    firstAnalysis.click(),
  ]);
  await expect(page).toHaveTitle("Colombia vs. Brasil · Analista Mundial Pro");
  await expect(
    page.getByRole("heading", { level: 1, name: "Colombia vs. Brasil" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Lectura ejecutiva" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /05 · Mercados/i }).click();
  await page.getByRole("button", { name: "Goles", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Mercado de goles" }),
  ).toBeVisible();
});

test("la búsqueda muestra estado visible en lugar de quedar en blanco", async ({
  page,
}) => {
  let releaseMatchesResponse!: () => void;
  const delayedMatchesResponse = new Promise<void>((resolve) => {
    releaseMatchesResponse = resolve;
  });

  await page.route("**/api/matches?**", async (route) => {
    await delayedMatchesResponse;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        mode: "demo",
        source: "Muestra local de respaldo",
        warnings: [],
        matches: [],
      }),
    });
  });

  await page.goto("/");
  await page.locator('input[aria-label="Fecha"]').fill("2026-06-15");
  await page.getByRole("button", { name: "Buscar partidos" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Consultando proveedores sin exponer claves en el navegador",
  );

  releaseMatchesResponse();
  await expect(
    page
      .getByText(/partidos encontrados|Muestra local|Datos reales/)
      .first(),
  ).toBeVisible();
});

test("la home comunica estado de datos y metodología sin parecer demo plana", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("Poisson + Dixon–Coles")).toBeVisible();
  await expect(page.getByText("Elo histórico + logística")).toBeVisible();
  await expect(page.getByText("Estado del sistema")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Buscar partidos" }),
  ).toBeVisible();
});

test("la guía de proveedores es una pantalla real y no una redirección muerta", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Configurar fuentes/i }).click();
  await expect(page).toHaveURL(/\/docs\/provider-setup/);
  await expect(
    page.getByRole("heading", {
      name: /Activa datos reales sin exponer tus claves/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", { name: "FOOTBALL_API_KEY" }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", { name: "THE_SPORTSDB_API_KEY" }),
  ).toBeVisible();
});

test("modifica manualmente un partido cuando Postgres está configurado", async ({
  page,
}) => {
  test.skip(
    !hasPostgresDatabaseUrl(),
    "Requiere DATABASE_URL con Neon/Postgres para persistir overrides.",
  );
  test.skip(
    process.env.NEON_ADMIN_E2E !== "1" || !process.env.NEON_ADMIN_E2E_EMAIL || !process.env.NEON_ADMIN_E2E_PASSWORD,
    "Requiere opt-in NEON_ADMIN_E2E y credenciales de una cuenta de prueba verificada.",
  );

  await page.goto("/auth/sign-in");
  await page.getByLabel("Correo electrónico").fill(process.env.NEON_ADMIN_E2E_EMAIL ?? "");
  await page.getByLabel("Contraseña").fill(process.env.NEON_ADMIN_E2E_PASSWORD ?? "");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/");
  const description = `Baja E2E temporal ${Date.now()}`;
  try {
    await page.goto("/match/demo-col-bra");
    await page.getByRole("button", { name: /Cambios manuales/i }).click();
    await page.getByLabel("Descripción del cambio").fill(description);
    await page.getByRole("button", { name: /Guardar y recalcular/i }).click();
    await expect(
      page.getByText("Análisis actualizado manualmente").first(),
    ).toBeVisible();
  } finally {
    await deleteManualOverride(description);
  }
});

test("exporta un HTML autónomo", async ({ page }) => {
  // Compile the development export route before opening the interactive page.
  const exportResponse = await page.request.get("/api/match/demo-col-bra/export");
  expect(exportResponse.status()).toBe(200);
  expect(exportResponse.headers()["content-disposition"]).toContain("attachment");
  await page.goto("/match/demo-col-bra");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Descargar informe/i }).first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain("colombia-vs-brasil");
  const path = await download.path();
  expect(path).toBeTruthy();
  const html = await readFile(path!, "utf8");
  expect(html).toContain("Evidencia por mercado");
  expect(html).toContain("Lectura del mercado");
  expect(html).toContain("Ruta de lectura");
  expect(html).toContain("Cancha táctica simplificada");
  expect(html).toContain("Bajas por tipo");
  expect(html).toContain("Calidad por proveedor");
  expect(html).toContain("Resumen de cuotas");
  expect(html).toContain("Alineaciones y disponibilidad");
  expect(html).toContain("Jugadores clave");
  expect(html).toContain("Contexto histórico");
});

test("flujo completo permite revisar fuentes, health y export sin pantalla en blanco", async ({
  page,
}) => {
  await page.route("**/api/matches?**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        mode: "demo",
        source: "Muestra local de respaldo",
        fetchedAt: "2026-07-02T12:00:00.000Z",
        warnings: [],
        providerStatus: [],
        matches: [
          {
            id: "demo-col-bra",
            date: "2026-06-15",
            time: "17:00",
            kickoff: "2026-06-15T22:00:00.000Z",
            status: "preliminary",
            homeTeam: { id: "col", name: "Colombia", code: "COL" },
            awayTeam: { id: "bra", name: "Brasil", code: "BRA" },
            competition: {
              id: "wc-2026",
              name: "FIFA World Cup",
              kind: "NATIONAL",
              stage: "Grupo D",
            },
            venue: "MetLife Stadium",
            city: "East Rutherford",
            country: "Estados Unidos",
            timezone: "America/Bogota",
            dataOrigin: "DEMO",
            fetchedAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      }),
    });
  });

  await page.goto("/");
  await expect(page.getByText("Estado del sistema")).toBeVisible();
  await page.locator('input[aria-label="Fecha"]').fill("2026-06-15");
  await page.getByRole("button", { name: "Buscar partidos" }).click();
  const firstAnalysis = page.getByRole("link", {
    name: "Abrir primer análisis",
  });
  await expect(firstAnalysis).toHaveAttribute("href", "/match/demo-col-bra");
  await Promise.all([
    page.waitForURL(/\/match\/demo-col-bra/),
    firstAnalysis.click(),
  ]);
  await page.getByRole("button", { name: /Plantillas/i }).click();
  await expect(
    page.getByLabel(/Campo táctico de Colombia en 4-2-3-1/i),
  ).toBeVisible();
  await expect(page.getByText(/Fuente: Scouting de referencia/i).first()).toBeVisible();
  await page.getByRole("button", { name: /Jugadores/i }).click();
  await expect(page.getByText(/Titular esperado/i).first()).toBeVisible();
  await expect(
    page.getByText(/Lectura individual condicionada/i).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: /Fuentes/i }).click();
  await page.getByRole("button", { name: "Pestaña Calidad" }).click();
  await expect(page.getByText(/Versi/i).first()).toBeVisible();
  await expect(page.getByText(/Calibraci/i).first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Descargar informe/i }).first(),
  ).toBeVisible();
});
