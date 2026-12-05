# Estado Actual del Proyecto

**Última actualización:** 2026-12-05
**Rama principal en producción:** `main` *(a0bce4e — intacta hasta desplegar `firestore.rules`)*
**Rama activa de desarrollo:** `feature/semillistas-knowledge-base` *(subida a `origin` para Vercel Preview)*
**URL de Producción (Vercel):** https://sembrador-arba-elx.vercel.app

## 1. Situación General
- **Etapas 1, 2 y 3 COMPLETADAS Y EN PRODUCCIÓN (`main`).**
- **Etapa 4 (`P0`, `P1` y `P2` + Emulador Local de Reglas) COMPLETADA Y VERIFICADA EN `feature/semillistas-knowledge-base`:**
  - **P0.1–P0.3:** Catálogo *Open Seed Lab* ampliado a 19 especies con ciencia Semillistas (`seedProtocolsCatalog.js`), puente GPS ↔ código físico `AA-MM-T-NNN` + modo *sticky* (`SowingForm.jsx`, `SowerView.jsx`), emulador local Firestore + `@firebase/rules-unit-testing` (`npm run test:rules`), buscador instantáneo por código físico, métricas `% Emergencia` / `Supervivencia 1` / `Supervivencia 2`, escarda 15 cm y guía de cotiledones (`MonitoringRadarView.jsx`, `CheckupFormModal.jsx`, `monitoringUtils.js`).
  - **P1.1–P1.2:** Inteligencia Hídrica horaria ("Botón Rojo", escorrentía `9/5/2 L/h`, catas de suelo en `hydricBalanceUtils.js`) y trazabilidad completa de lotes/priming con caducidad 60 d y alerta de choque térmico (`seedLotUtils.js`, `CampaignManager.jsx`).
  - **P2.A–P2.C:** Calculadoras SeedLab (`%MC` FW/DW, Microondas 2026, rehidratación de bellotas en `seedLabCalculators.js`), experimento A/B (`N ≥ 50`), tenencia/financiación, exportación Plantilla Semillistas (CSV S2S) y Dossier (Markdown), más GNSS RTK centimétrico (`RTK FIX < 5 cm`, promediado 5 s, bloqueo RTK opcional), **Diana Centimétrica QField (`< 1 m`)** y **Web NFC (`NTAG213`)** (`gnssRtkUtils.js`, `webNfcUtils.js`).
  - **Manual y Etapa 5 (`TODO.md`):** `doc/manual_sembrador.md` actualizado con toda la funcionalidad `P0`–`P2` y `@google-cloud/storage` actualizado a `7.22.0` (`>= 7.19.0`, `firebase-admin@13.10.0`).
- **Suite de Tests y Build Verificados:**
  - `npm run test:rules`: **21/21 tests en verde** (emulador local `demo-arba-elx`, `0` errores de límite de 1.000 expresiones).
  - `npm run test:run`: **18/18 archivos, 68/68 tests en verde**.
  - `npm run build`: **compilación Vite de producción en verde** (`1575` módulos).

## 2. Seguridad Firebase y Bloqueo Activo para Paso a Producción
- **`firestore.rules` (en rama):** Actualizada de forma aditiva y retrocompatible para todos los campos `P0.2`–`P2.C` (`logs`, `campaigns`, `seeds`, `checkups`), validada en emulador local (`21/21`).
- **Reglas activas en producción (`arba-elx-siembra`):** Ruleset `e26c1055-8ae7-4377-89d3-258afc55ea68` *(pendiente de actualizar)*.
- **Bloqueo detectado:** Las credenciales locales de Firebase CLI han caducado (`firebase login --reauth` necesario). **No fusionar `feature/semillistas-knowledge-base` en `main` antes de desplegar `firestore.rules` en `arba-elx-siembra`**, ya que la nueva UI enviaría campos que el ruleset antiguo de producción rechazaría.

## 3. Siguiente Paso Inmediato (Paso a Producción Controlado)
1. Re-autenticar Firebase CLI en tu terminal local y desplegar reglas (100 % retrocompatibles con la versión actual en producción):
   ```bash
   firebase login --reauth
   firebase deploy --only firestore:rules --project arba-elx-siembra
   ```
2. Probar la URL **Preview** generada por Vercel para `feature/semillistas-knowledge-base` (sobre jornada privada de prueba; Android Chrome recomendado para Web NFC / GNSS).
3. Fusionar en `main` para publicar en producción y limpiar la rama temporal si lo deseas:
   ```bash
   git checkout main && git merge --no-ff feature/semillistas-knowledge-base && git push origin main
   ```
