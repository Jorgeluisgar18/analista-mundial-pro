# Empalme actual - Analista Mundial Pro

**Fecha:** 2026-12-17
**Rama:** `master`
**Último commit remoto verificado:** `ada60ec docs: record production recheck on d1c84e9` (solo documentación; [CI aprobado](https://github.com/Jorgeluisgar18/analista-mundial-pro/actions/runs/50164176753)).
**Producción:** [Analista Mundial Pro](https://analista-mundial-pro.netlify.app) respondió HTTP 200. El último SHA confirmado en Netlify fue `d1c84e9` ([deploy verificado](https://app.netlify.com/sites/6073f21c-d88f-48ea-95d1-cf970547f932/deploys/6b2454201db413f1ee585712), listo a las 16:30 COT). No se volvió a confirmar el SHA servido en el chequeo público.
**Regla operativa:** no hacer deploy manual ni promover Netlify sin autorizacion explicita del owner.

## 1. Estado actual confiable

- Next.js 16 + React + TypeScript.
- Prisma + Neon/Postgres para persistencia durable cuando `DATABASE_URL` esta configurada.
- Flujo principal: home -> busqueda -> detalle/cabina -> refresh/overrides protegidos -> export HTML.
- Horario de aplicacion: Colombia (`America/Bogota` / COT).
- Proveedores implementados:
  - API-Football / API-Sports.
  - Football-Data.org.
  - Footballdata.io.
  - TheSportsDB.
  - The Odds API.
  - Open-Meteo.
  - OpenFootball como fuente historica/importable.
- Modelo:
  - Poisson + Dixon-Coles.
  - Monte Carlo.
  - Regresion logistica.
  - Elo historico.
  - Backtesting con Brier Score, Log Loss, RPS y `modelConfig` versionado desde corridas historicas.
- Export HTML incluye:
  - ruta de lectura;
  - alineaciones y disponibilidad;
  - cancha tactica simplificada;
  - jugadores clave;
  - contexto historico;
  - calidad por proveedor;
  - resumen de cuotas;
  - trazabilidad/calibracion.

## 2. Pendientes reales

| Prioridad | Pendiente | Nota |
|---|---|---|
| P0 operativo | Confirmar URL productiva activa y ejecutar smoke post-deploy | No desplegar sin autorizacion/creditos Netlify claros. |
| P1 configuracion | Configurar `FOOTBALL_DATA_API_KEY` en `.env.local`/Netlify si se desea cubrir Football-Data.org real | El provider existe, pero la ultima QA local no lo vio activo. |
| P1 tecnico | Continuar limpieza incremental de deuda y ampliar QA real por proveedor | La limpieza 2026-07-15 cerro los hallazgos P1/P2 mas accionables del barrido multiagente. |
| P2 docs | Mantener matrices QA separadas entre plantilla vigente e historicos | Evitar que otras IAs sigan resultados viejos como estado actual. |

## 3. Comandos de verificacion recomendados

```powershell
git status --short --branch
npx tsc --noEmit
npm run lint
npm test
npm run test:e2e
npm run build
git diff --check
```

Smoke de produccion solo cuando el owner confirme URL activa:

```powershell
$env:SMOKE_BASE_URL = "https://URL-ACTIVA-DE-NETLIFY"
npm run smoke:production
Remove-Item Env:\SMOKE_BASE_URL
```

## 4. Archivos de referencia

- Reglas del owner: `AGENTS.md`
- QA real mas reciente: `docs/qa/qa-real-providers-2026-07-14.md`
- Runbook QA APIs reales: `docs/qa/real-api-qa-runbook.md`
- Smoke produccion: `docs/qa/production-smoke.md`
- Setup proveedores: `docs/guides/provider-setup.md`
- Auditoria externa archivada: `docs/audits/informe-final-auditoria.md`
- Empalme antiguo archivado: `docs/archive/handoffs/handoff-pre-cleanup-2026-07-15.md`

## 8. Bitacora de sesiones

| Fecha | IA | Tareas | Resultado | Siguiente paso |
|---|---|---|---|---|
| 2026-12-17 | Codex | Cerrar el piloto offline de xG reciente en Premier League 2025/26. | 223 de 380 partidos verificables al corte de 24 h; la variante empeoró log loss y Brier en el total y también al excluir los tres partidos de mayor impacto en mayo antes de la última jornada. | No incorporar la variante. Mantener el modelo productivo actual (véase la sección 10). |
| 2026-12-17 | Codex | Unificar los nombres de selecciones entre el buscador y la cabina. | El encabezado y el título de la pestaña comparten el formato que elimina el sufijo del proveedor «National Team», incluso en detalles leídos de caché. El commit `cd8ad76` se publicó desde `origin/master` y Netlify confirmó que quedó activo en producción. | Verificación de producción completada (véase la sección 9). |
| 2026-12-17 | Codex | Conservar el foco al buscar partidos. | El botón usa `aria-disabled` durante la consulta y el handler evita solicitudes duplicadas. En Edge, Narrador anunció el 503 simulado, el foco siguió en Buscar partidos y un segundo Enter completó el reintento sin pulsar Tab. Playwright cubre el foco y el bloqueo de envíos repetidos. | Sin pendientes de esta prueba local. |
| 2026-12-16 | Codex | Corrección de los cuatro hallazgos de la auditoría del dashboard. | El buscador anuncia el error en una región de alerta persistente. Playwright verificó un HTTP 503 simulado y un reintento exitoso, el encabezado principal y el título de la cabina, el acceso a Administración a 320 px y la descarga exclusiva del fondo móvil WebP (50.004 bytes frente a 1.845.660 del PNG). | Narrador de Windows en Edge anunció el 503. El botón pierde el foco mientras está deshabilitado. El reintento con teclado funciona al volver al botón y pulsar Enter. Queda pendiente conservar el foco durante la consulta. |
| 2026-07-30 | Codex | Salvaguarda visual para análisis con solo calendario. | Cuando no existen estadísticas base confirmadas, la cobertura del análisis baja a 35%; además, un empate como resultado modal ya no se describe erróneamente como partido parejo por la brecha frente a los equipos. Verificado: 32 pruebas de análisis/proveedor/UI, TypeScript, lint y `git diff --check`. | Publicar y repetir smoke de cabina Football-Data.org. |
| 2026-07-30 | Codex | Cabina navegable para calendarios Football-Data.org. | Se corrigió el flujo lista → detalle: un partido listado por Football-Data.org ya resuelve `/v4/matches/{id}` y crea una cabina con identidad confirmada, mientras alineaciones, cuotas, árbitro, clima y métricas quedan explícitamente no disponibles cuando esa fuente no las aporta. Verificado: 27 pruebas focalizadas, TypeScript, lint y `git diff --check`. | Publicar y comprobar `football-data--564634` en producción. |
| 2026-07-30 | Codex | Rotación de credencial Football-Data.org. | Se reemplazó `FOOTBALL_DATA_API_KEY` como secreto de producción sin registrar su valor. Las funciones activas seguían asociadas al entorno del deploy anterior; se requiere un nuevo build para cargar la credencial rotada antes de validar cobertura. | Push documental para disparar build, esperar deploy y repetir una consulta de Premier 2026. |
| 2026-07-30 | Codex | Diagnóstico seguro de cobertura Football-Data.org. | Se añade el motivo saneado que devuelve Football-Data.org a los avisos operativos, limitado y sin claves ni cabeceras. Esto permite diferenciar una temporada no cubierta de un error de integración. Verificado: 8 pruebas de proveedores, TypeScript, lint y `git diff --check`. | Publicar, consultar una fecha de Premier 2026 y decidir entre confirmar cobertura o incorporar fuente de calendario actual. |
| 2026-07-30 | Codex | Eliminación de bloqueo interno de ligas futuras y configuración de respaldo europeo. | API-Football ya no omite Premier, LaLiga o Champions solo por ser posteriores a 2024: cada consulta pasa por la protección central de cuota/caché y deja que el proveedor responda su cobertura real. Se configuró `FOOTBALL_DATA_API_KEY` como secreto de producción, sin exponer su valor. QA real detectó y corrigió un 400 propio de Football-Data.org: para una competición ahora se usa su subrecurso oficial `/v4/competitions/{código}/matches`, sin el filtro inválido `competitions`. Verificado: 12 pruebas focalizadas de proveedor/cuota/configuración, 8 pruebas de proveedor/uso, TypeScript, lint y compilación de build. | Publicar el ajuste y repetir una consulta de liga próxima; si los planes gratuitos no cubren 2026, conservar la explicación factual y repetir cuando haya fuente compatible. |
| 2026-07-30 | Codex | QA real ampliada y revisión visual de producción. | Premier (2026-08-15), LaLiga (2026-08-15) y Champions (2026-08-26) devolvieron HTTP 200 con vacío explicado: sin calendario publicado por los proveedores disponibles, sin pantalla blanca ni mezcla de competiciones. Mundial (2026-07-01) devolvió dos partidos reales con bandera y horario COT; la cabina mostró fuentes, cobertura y estados `unavailable` para XI de un partido finalizado, sin once inventado. The Odds API está configurada; para el encuentro terminado no existió mercado prepartido y se mostró como no disponible. Se corrigió la codificación de “Alineación no disponible para partido finalizado”. Verificado: 4 tests de alineaciones, TypeScript, lint, build y `git diff --check`. | Hacer commit y push autorizados por owner; Netlify debe ejecutar el deploy automático y luego repetir smoke mínimo. |
| 2026-07-30 | Codex | Correccion de los hallazgos QA y configuracion operativa de Netlify. | TDD: lista vacia real devuelve API 200 solo tras una respuesta exitosa; fallo total sigue como 503. Un partido finalizado sin XI se marca `unavailable` y no genera once esperado; un XI confirmado se preserva. Netlify: builds continuos reactivados y `ODDS_API_KEY` creada como secreto de produccion (sin exponer valor). Verificado: 24 tests focalizados, TypeScript, lint, build Next.js y `git diff --check`. La suite Vitest completa quedo bloqueada en este entorno aun en modo serial; se detuvo el proceso propio sin tocar procesos del usuario. | No hay push/deploy aun. Con autorizacion explicita: commit, push a master, esperar build y ejecutar una unica QA de cuotas. Repetir suite completa en CI/local estable antes de certificar cierre total. |
| 2026-07-30 | Codex | Diagnostico de auto-deploy Netlify y QA real controlada en produccion. | Netlify esta vinculado a GitHub/master, pero **Build status = Stopped**: causa verificada de que los pushes no disparen builds. Mundial y Champions devolvieron calendario real; Premier, LaLiga y fecha vacia respondieron 503. Evidencia en `docs/qa/qa-real-providers-2026-07-30.md`: vacio tratado como error, alineacion esperada para partido terminado y The Odds API sin configurar. API-Football termino en 7/100, bajo el tope acordado. | Reactivar builds solo con confirmacion del owner; corregir semantica de lista vacia, configurar `ODDS_API_KEY` en Netlify y repetir QA de cuotas. |
| 2026-07-30 | Codex | Tasks 1-5: política *fail-closed*, rutas/Health/UI, E2E/CI, contratos de cache/telemetría y documentación operativa. | Producción no usa fixtures demo; dev/test/CI usan fixtures locales sin cuota ni llamadas externas. Verificado: 36 tests focalizados, `npx tsc --noEmit`, `npx prisma validate`, lint, E2E normal y serial (11 passed/1 skipped en cada modo), cobertura 85.08% statements, build y `git diff --check`. Prisma CLI ahora prioriza `DIRECT_URL` para migraciones; `npx prisma migrate status` confirmó las 4 migraciones y esquema Neon al día. Deploy Netlify listo el 2026-07-30; smoke `GET /api/health` devolvió 200, `operational`, DB y telemetría conectadas, cuatro proveedores configurados. | Mantener QA real acotada por cuota y revisar despliegues futuros con el smoke documentado. |
| 2026-07-15 | Codex | Barrido baja/media prioridad: MarketDetailDrawer sin estilos inline propios, estilos del drawer consolidados en CSS, matching de equipos/proveedores endurecido contra tokens genericos, runbook QA con APIs reales agregado. | Verificado: focales del drawer/Odds/TheSportsDB OK, `npx vitest run --pool=threads --maxWorkers=4` 218 passed/9 skipped, `npm run test:e2e` 11 passed/1 skipped, `npm run build` OK, `npx tsc --noEmit` OK, `npm run lint` OK, `git diff --check` OK. Secret scan activo sin llaves reales. | Revisar diff y pedir autorizacion si se quiere commit/push. |
| 2026-07-15 | Codex | Segundo barrido multiagente: provider errors ya no se esconden como 404, rate limit persistente degrada a memoria si falla Postgres, overrides limita body real sin depender de `Content-Length`, surebets y rails moviles mejoran accesibilidad, Node alineado a 22, docs de produccion historica aclaradas, matriz QA con entradas sugeridas, test de encoding cubre docs/tests/scripts activos y CSS `.local-mode` huerfano eliminado. | Verificado: `npm test` 216 passed/9 skipped, `npm run test:e2e` 11 passed/1 skipped, `npm run build` OK, `npx tsc --noEmit` OK, `npm run lint` OK, `git diff --check` OK. Secret scan activo sin llaves reales. | Commit y push autorizados por owner al cierre de esta sesion. |
| 2026-07-15 | Codex | Auditoria multiagente read-only por dominios: frontend/UI, backend/API, proveedores/modelo/datos y docs/config/tests. Limpieza P1/P2 con TDD: slots visuales de alineaciones fuera de `starters`, una sola observacion de jugador cuando no hay datos individuales, contador de API usage monotonico, home con fecha Colombia actual, GET/export sin persistencia, historico best-effort, estado de providers consistente, Footballdata.io no confirma stats vacias, MarketTable con boton semantico, docs activas depuradas y smoke productivo exige URL explicita. | Verificado: `npm test` 211 passed/9 skipped, `npm run test:e2e` 11 passed/1 skipped, `npm run build` OK, `npx tsc --noEmit` OK, `npm run lint` OK, `git diff --check` OK. Secret scan activo y amplio sin llaves reales. | Si el owner autoriza, revisar diff final y hacer commit local. No hacer push/deploy sin autorizacion explicita. |
| 2026-07-14 | Codex | Cierre QA real/export: smoke local, busquedas por Mundial/Premier/Champions/LaLiga/fecha vacia, export HTML local y produccion solo lectura. | Commit `02c7a2f`. Local OK; produccion historica respondio 404, por tanto smoke productivo pendiente. | Confirmar URL activa/Netlify antes de certificar produccion. |

## 9. Verificación de producción del 2026-12-17

La primera verificación se hizo sobre el commit `cd8ad76`, publicado desde `origin/master`. [Deploy inicial en Netlify](https://app.netlify.com/sites/6073f21c-d88f-48ea-95d1-cf970547f932/deploys/6b240bc2e685a03aa274bfa1)

En Chromium con una vista móvil de 390 px, el buscador de producción devolvió HTTP 200 y tres resultados para el 15 de junio de 2026. Cada cabina respondió HTTP 200. Los nombres del encabezado principal, incluido su nombre accesible, y del título de la pestaña coincidieron con los del buscador.

| Partido | Título de la pestaña |
|---|---|
| [Spain vs. Cape Verde Islands](https://analista-mundial-pro.netlify.app/match/footballdata-io--204644) | Spain vs. Cape Verde Islands · Analista Mundial Pro |
| [Belgium vs. Egypt](https://analista-mundial-pro.netlify.app/match/footballdata-io--204624) | Belgium vs. Egypt · Analista Mundial Pro |
| [Saudi Arabia vs. Uruguay](https://analista-mundial-pro.netlify.app/match/footballdata-io--204630) | Saudi Arabia vs. Uruguay · Analista Mundial Pro |

La prueba se repitió en producción sobre `235a1c5`, con Chromium a 390 px. La búsqueda del 15 de junio de 2026 y las tres cabinas de la tabla respondieron HTTP 200. En cada partido, los nombres cortos volvieron a coincidir en el buscador, el encabezado principal visible y accesible, y el título de la pestaña. [Deploy de 235a1c5 en Netlify](https://app.netlify.com/sites/6073f21c-d88f-48ea-95d1-cf970547f932/deploys/6b240e4165bf651a1c5c3fe4)

Se verificaron nuevamente los tres partidos de la tabla en producción sobre `d1c84e9`, con Chromium a 390 px. La búsqueda del 15 de junio de 2026 y las tres cabinas respondieron HTTP 200. Los nombres cortos coincidieron en los resultados del buscador, el encabezado principal visible y accesible, y el título de la pestaña. [Deploy activo de Netlify](https://app.netlify.com/sites/6073f21c-d88f-48ea-95d1-cf970547f932/deploys/6b2454201db413f1ee585712)

## 10. Cierre del piloto de xG reciente

Comparación offline y pareada de probabilidades 1X2, con el mismo motor y configuración por defecto para ambas variantes. La única diferencia fue usar xG histórico reciente en vez del respaldo con goles del modelo base. Se exigió disponibilidad verificable al menos 24 horas antes del inicio y xG de al menos cinco de los últimos ocho partidos de liga por equipo. No fue una réplica de la calibración productiva.

| Muestra | Partidos | Log loss: base → xG | Brier: base → xG |
|---|---:|---:|---:|
| Premier League 2025/26, total elegible | 223/380 | 1,01305 → 1,01943 | 0,60558 → 0,61048 |
| Última ampliación, abril y mayo | 46 | 1,04419 → 1,08332 | 0,62956 → 0,65577 |
| Mayo, antes de la última jornada | 20 | 1,05073 → 1,11022 | 0,63645 → 0,67329 |
| Última jornada, 24 de mayo | 10 | 1,15239 → 1,17771 | 0,70151 → 0,72136 |
| Mayo antes del cierre, sin Chelsea–Forest, Newcastle–Brighton y Bournemouth–Crystal Palace | 17 | 1,06264 → 1,07601 | 0,64529 → 0,64880 |

Los intervalos pareados del 95 % del total cruzaron cero. La exclusión de los tres partidos fue un chequeo de sensibilidad posterior a los resultados, no una validación independiente. **Decisión: no incorporar esta variante; el modelo y la configuración de producción siguen sin cambios.**

Fuentes trazables de la ampliación: [copia de Understat del 11 de abril](https://github.com/tir-p/AI-Football-League-Predictor/blob/d138d05a4b5dc1fe996abc479e23c4f52753e4ce/data/raw/matches_raw.csv), [archivo congelado del 18 de abril](https://github.com/peteowen1/pannadata/releases/tag/understat-latest), [captura de Understat del 27 de abril](https://web.archive.org/web/20260427214734id_/https://understat.com/match/29114) y [copia de mayo, verificada en la revisión del 22 de mayo](https://github.com/WanyoikeNgugi/football-intelligence/tree/2d648a01b503d2c4c603c44c999b7a59468c9d35/data/EPL/2025/teams).
