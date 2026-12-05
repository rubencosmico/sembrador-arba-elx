# Estado Actual del Proyecto

**Última actualización:** 2026-12-05
**Rama principal en producción:** `main` *(en producción tras merge `d20eba6`)*
**Rama activa de desarrollo:** `main` *(rama `feature/semillistas-knowledge-base` fusionada y eliminada)*
**URL de Producción (Vercel):** https://sembrador-arba-elx.vercel.app

## 1. Situación General
- **Etapas 1, 2, 3 y 4 COMPLETADAS Y EN PRODUCCIÓN (`main`):**
  - **P0.1–P0.3:** Catálogo *Open Seed Lab* ampliado a 19 especies con ciencia Semillistas (`seedProtocolsCatalog.js`), puente GPS ↔ código físico `AA-MM-T-NNN` + modo *sticky* (`SowingForm.jsx`, `SowerView.jsx`), emulador local Firestore + `@firebase/rules-unit-testing` (`npm run test:rules`), buscador instantáneo por código físico, métricas `% Emergencia` / `Supervivencia 1` / `Supervivencia 2`, escarda 15 cm y guía de cotiledones (`MonitoringRadarView.jsx`, `CheckupFormModal.jsx`, `monitoringUtils.js`).
  - **P1.1–P1.2:** Inteligencia Hídrica horaria ("Botón Rojo", escorrentía `9/5/2 L/h`, catas de suelo en `hydricBalanceUtils.js`) y trazabilidad completa de lotes/priming con caducidad 60 d y alerta de choque térmico (`seedLotUtils.js`, `CampaignManager.jsx`).
  - **P2.A–P2.C:** Calculadoras SeedLab (`%MC` FW/DW, Microondas 2026, rehidratación de bellotas en `seedLabCalculators.js`), experimento A/B (`N ≥ 50`), tenencia/financiación, exportación Plantilla Semillistas (CSV S2S) y Dossier (Markdown), más GNSS RTK centimétrico (`RTK FIX < 5 cm`, promediado 5 s, bloqueo RTK opcional), **Diana Centimétrica QField (`< 1 m`)** y **Web NFC (`NTAG213`)** (`gnssRtkUtils.js`, `webNfcUtils.js`).
  - **Manual y Etapa 5 (`TODO.md`):** [doc/manual_sembrador.md](../../doc/manual_sembrador.md) actualizado con toda la funcionalidad `P0`–`P2` y `@google-cloud/storage` actualizado a `7.22.0` (`>= 7.19.0`, `firebase-admin@13.10.0`).
- **Suite de Tests, Build y Despliegue Verificados:**
  - `npm run test:rules`: **21/21 tests en verde** (emulador local `demo-arba-elx`, `0` errores de límite de 1.000 expresiones).
  - `npm run test:run`: **18/18 archivos, 68/68 tests en verde**.
  - `npm run build`: **compilación Vite de producción en verde** (`1575` módulos).
  - **Vercel Production (`https://sembrador-arba-elx.vercel.app/`):** sirviendo el bundle actual (`index-BD8-YTbC.js`).

## 2. Seguridad Firebase Activa
- **`firestore.rules` (en producción `arba-elx-siembra`):** Desplegada y verificada con la versión actual (`compiled successfully` y `released rules firestore.rules to cloud.firestore`), con soporte aditivo y retrocompatible para `P0.2`–`P2.C` (`logs`, `campaigns`, `seeds`, `checkups`). Sin bloqueos activos.
- **`storage.rules`:** Ruleset `be7ec24f-db84-4d9a-9db0-7a398858921f` (sin cambios).

## 3. Siguiente Paso Inmediato (Validación en Campo y Mantenimiento Opcional)
1. **Pruebas con compañeros de ARBA Elx en producción (`https://sembrador-arba-elx.vercel.app/`):** validar en jornada privada de prueba los nuevos flujos `P0`–`P2` (especialmente GNSS RTK / Diana `< 1 m` y Web NFC en Chrome Android si se dispone de etiquetas `NTAG213`).
2. **Opcional (`TODO.md` punto 4):** Si en el futuro se añaden scripts Node que suban objetos directamente a Cloud Storage, revisar en GCP Cloud Monitoring la métrica `storage.googleapis.com/api/object_checksummed_write_count`.
