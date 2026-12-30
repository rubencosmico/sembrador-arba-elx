# Estado Actual del Proyecto

**Última actualización:** 2026-12-30
**Rama principal en producción:** `main` *(en producción tras merge de `feature/zone-census-mode`)*
**Rama activa de desarrollo:** `main` *(rama `feature/zone-census-mode` fusionada y eliminada)*
**URL de Producción (Vercel):** https://sembrador-arba-elx.vercel.app

## 1. Situación General
- **Etapas 1–5 + UX-0 a UX-3 + Etapa 6 Fase A COMPLETADAS Y EN PRODUCCIÓN (`main`):**
  - **P0.1–P2.C + Etapa 5:** Catálogo *Open Seed Lab* (19 especies), calculadoras `%MC`/Microondas/rehidratación, puente GPS ↔ código `AA-MM-T-NNN`, GNSS RTK (`< 5 cm`), Diana QField (`< 1 m`), Web NFC (`NTAG213`), Inteligencia Hídrica Botón Rojo + catas, trazabilidad de lotes/priming y exportación S2S/Dossier.
  - **UX-0 a UX-3:** Modo campo claro de alto contraste con conmutador oscuro, `ToastProvider`, `ManualView.jsx` sincronizado, divulgación progresiva, antisolapamiento Leaflet, `viewport-fit=cover`/safe-areas, favicon PWA y accesibilidad modal.
  - **Etapa 6 — Fase A (Zonas + Modo Censo de Plantones Vivos, Pre-Domingo 3/1):** Modelo dual `Zona × Jornada` (`campaignType`, `zoneId`, `zoneName`, `collectedProtectorsCount`), desbloqueo de censo sin lotes asignados, selector ágil de especies (recientes + catálogo *Open Seed Lab* + especie libre), chips opcionales de porte aproximado (`< 25 cm`, `25–80 cm`, `> 80 cm`), estado del alcorque, estado/tipo de protector (`plástico`, `cartón`, `malla`, `otro`), mapa satélite anti-duplicados en tiempo real (propios vs compañeros + aviso `< 1,5 m`), estado inicial `'alive'` (`baseline_census`), aislamiento en métricas S2S y nuevas columnas/propiedades en CSV/GeoJSON.
- **Suite de Tests, Build y Despliegue Verificados:**
  - `npm run test:rules`: **29/29 tests en verde** (emulador local `demo-arba-elx`, `0` excepciones primarias `Caused by:`).
  - `npm run test:run`: **22/22 archivos, 85/85 tests en verde**.
  - `npm run build`: **compilación Vite de producción y PWA en verde** (`1578` módulos, bundle principal `index-CcynTO0H.js`).
  - **Firebase Rules (`arba-elx-siembra`):** Desplegadas y liberadas (`compiled successfully` / `released rules firestore.rules to cloud.firestore`).

## 2. Seguridad Firebase Activa
- **`firestore.rules` (en producción `arba-elx-siembra`):** Desplegada el 2026-12-30 con soporte aditivo y retrocompatible para `P0.2`–`P2.C` y **Etapa 6 Fase A** (`campaigns`: `campaignType`, `zoneId`, `zoneName`, `collectedProtectorsCount`; `logs`: `zoneId`, `materialType`, `recordOrigin`, `saplingSize`, `alcorqueStatus`, `protectorStatus`, `protectorType` y resumen inicial `'alive'` acotado a `baseline_census`).
- **`storage.rules`:** Ruleset `be7ec24f-db84-4d9a-9db0-7a398858921f` (sin cambios).

## 3. Siguiente Paso Inmediato (Jornada del Domingo 3/1/2027 y Fase B)
1. **Jornada del domingo 3/1/2027:** Crear una jornada con tipo **`Censo / Mantenimiento de Zona`** y el nombre de la **Zona** habitual; los voluntarios ya pueden censar plantones vivos sin asignación previa de lotes y el coordinador puede llevar el contador de **protectores de marras recogidos**.
2. **Fase B (enero 2027, antes de recibir los nuevos plantones):** Lotes de vivero (`materialType: 'sapling'`), bolsa común de cuadrilla sin asignación individual previa y conmutador `Esta Jornada ↔ Toda la Zona` en Mapa y Radar.
