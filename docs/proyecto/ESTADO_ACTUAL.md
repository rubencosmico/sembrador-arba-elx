# Estado Actual del Proyecto

**Última actualización:** 2026-12-06
**Rama principal en producción:** `main` *(en producción tras merge de `feature/ui-ux-field-mode`)*
**Rama activa de desarrollo:** `main` *(rama `feature/ui-ux-field-mode` fusionada y eliminada)*
**URL de Producción (Vercel):** https://sembrador-arba-elx.vercel.app

## 1. Situación General
- **Etapas 1–5 + UX-0 a UX-3 COMPLETADAS Y EN PRODUCCIÓN (`main`):**
  - **P0.1–P2.C + Etapa 5:** Catálogo *Open Seed Lab* (19 especies), calculadoras `%MC`/Microondas/rehidratación, puente GPS ↔ código `AA-MM-T-NNN`, GNSS RTK (`< 5 cm`), Diana QField (`< 1 m`), Web NFC (`NTAG213`), Inteligencia Hídrica Botón Rojo + catas, trazabilidad de lotes/priming y exportación S2S/Dossier.
  - **UX-0 a UX-3 (Modo Campo Diurno de Alto Contraste + Usabilidad):** Tema unificado por defecto en modo campo claro de alto contraste con conmutador a modo oscuro (`ThemeContext.jsx`, `index.css`), auditoría y ajuste WCAG AA de contraste en tema claro (`84dc92b`), sistema global no bloqueante de notificaciones/confirmaciones (`ToastProvider.jsx`), `ManualView.jsx` sincronizado con `doc/manual_sembrador.md`, divulgación progresiva en formularios/radar/revisión/lotes (`SowingForm.jsx`, `MonitoringRadarView.jsx`, `CheckupFormModal.jsx`, `CampaignManager.jsx`), antisolapamiento de marcadores Leaflet (`spreadOverlappingCoordinates` en `mapLayers.js`), `viewport-fit=cover` + `.pt-safe`/`.pb-safe`, favicon PWA (`public/favicon.svg`) y accesibilidad modal (`role="dialog"`, `aria-modal`, `Escape`, teclado y landmarks).
- **Suite de Tests, Build y Despliegue Verificados:**
  - `npm run test:rules`: **21/21 tests en verde** (emulador local `demo-arba-elx`, `0` avisos de límite de 1.000 expresiones).
  - `npm run test:run`: **21/21 archivos, 72/72 tests en verde**.
  - `npm run build`: **compilación Vite de producción y PWA en verde** (`1577` módulos, bundle principal `index-BtczW6nw.js`).
  - **Vercel Production (`https://sembrador-arba-elx.vercel.app/`):** sirviendo el bundle actual (`index-BtczW6nw.js`).

## 2. Seguridad Firebase Activa
- **`firestore.rules` (en producción `arba-elx-siembra`):** Desplegada y verificada con la versión actual (`compiled successfully` y `released rules firestore.rules to cloud.firestore`), con soporte aditivo y retrocompatible para `P0.2`–`P2.C` (`logs`, `campaigns`, `seeds`, `checkups`). Sin bloqueos activos.
- **`storage.rules`:** Ruleset `be7ec24f-db84-4d9a-9db0-7a398858921f` (sin cambios).

## 3. Siguiente Paso Inmediato (Validación en Campo)
1. **Pruebas con compañeros de ARBA Elx en producción (`https://sembrador-arba-elx.vercel.app/`):** validar en jornada privada de prueba los nuevos flujos `P0`–`P2` (especialmente GNSS RTK / Diana `< 1 m` y Web NFC en Chrome Android si se dispone de etiquetas `NTAG213`).
