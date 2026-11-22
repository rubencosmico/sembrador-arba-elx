# Estado Actual del Proyecto

**Última actualización:** 2026-11-22
**Rama principal en producción:** `main` *(intacta y protegida)*
**Rama activa de desarrollo:** `feature/semillistas-knowledge-base`
**URL de Producción (Vercel):** https://sembrador-arba-elx.vercel.app

## 1. Situación General
- **Etapas 1, 2 y 3 (Entregas 1 y 2) COMPLETADAS Y EN PRODUCCIÓN (`main`):**
  - **Etapa 1 (Identidad y Datos Legacy):** Sistema de usuarios, sesiones anónimas aisladas, atribución unificada `ownerId` + `userId`, backup local y migración idempotente de los datos reales de campo (`7` campañas, `16` grupos, `25` lotes de semillas y `420` logs).
  - **Etapa 2 (Cartografía Satélite y GPS Submétrico):** Ortofoto satélite PNOA (IGN España, zoom 20/22) por defecto en todos los mapas (`mapLayers.js`, `MapLayerControl.jsx`) y posicionamiento submétrico con `watchPosition`, pin arrastrable y cruceta de `25 cm` / `1 m` (`PrecisionMapPicker.jsx`).
  - **Etapa 3 — Entrega 1 (Seguimiento Longitudinal, Radar GPS, Clima Open-Meteo, GeoJSON y Metadatos Multi-Colectivo):** Colección `checkups` y resumen desnormalizado en `logs`, Modo Radar de Revisión (`MonitoringRadarView.jsx`, `CheckupFormModal.jsx`), cruce meteorológico con Open-Meteo (`monitoringUtils.js`), exportación a GeoJSON/CSV enriquecido (`csvUtils.js`), metadatos `organizationName`/`locationName`/`biome` y reglas de Firestore optimizadas por debajo del límite de 1.000 expresiones AST.
  - **Etapa 3 — Entrega 2 (*Open Seed Lab*):** Catálogo verificado de 10 especies mediterráneas (`seedProtocolsCatalog.js`), interfaz pública `SeedLabView.jsx`, modo taller paso a paso, aportaciones comunitarias, verificación por SuperAdmin, % de éxito empírico en campo, selector de protocolo y procedencia genética (`originLocation`, `harvestYear`) en `CampaignManager.jsx`, y trazabilidad en CSV/GeoJSON.
- **Etapa 4 — Fase 1 (Base de Conocimiento Semillistas × ARBA Elx + Tecnología RTK/Marcaje) COMPLETADA EN `feature/semillistas-knowledge-base`:**
  - Procesados al 100 % el Paquete 1 de Semillistas (2 manuales PDF de 176 pp. + 25 sesiones de vídeo S2S Nv1/Nv2/Nv3 y EURENI 2026) y el Paquete 2 del cuaderno NotebookLM (52 fuentes complementarias sobre GNSS RTK, ERVA/IGN, QField, marcaje biodegradable/NFC y economía circular Pikolinos × Filcor × ARBA Elx).
  - Documentación consolidada en [`docs/conocimiento/semillistas/README.md`](../conocimiento/semillistas/README.md) (11 documentos en `docs/conocimiento/`).
  - Hoja de ruta técnica priorizada (`P0` / `P1` / `P2` + Pilar RTK/NFC) lista en [`docs/conocimiento/semillistas/mejoras_app/propuestas_mejora_sembrador_arba_elx.md`](../conocimiento/semillistas/mejoras_app/propuestas_mejora_sembrador_arba_elx.md).
- **Suite de Tests y Build (sin cambios de código en esta sesión):** `10` suites (`28` tests unitarios/integración en Vitest) al 100 % en verde y build de producción Vite (`1567` módulos) validado en `main`.

## 2. Seguridad Firebase Activa
- **`firestore.rules`:** Ruleset `e26c1055-8ae7-4377-89d3-258afc55ea68` (sin modificaciones en esta sesión).
- **`storage.rules`:** Ruleset `be7ec24f-db84-4d9a-9db0-7a398858921f` (sin modificaciones en esta sesión).

## 3. Siguiente Paso Inmediato (Al Retomar el Trabajo)
1. **Confirmar rama:** Seguir sobre `feature/semillistas-knowledge-base` (o abrir rama de implementación desde ella tras revisar si se desean incorporar más fuentes a la base de conocimiento).
2. **Arrancar Etapa 4 — Fase 2 (Bloque `P0` de [`propuestas_mejora_sembrador_arba_elx.md`](../conocimiento/semillistas/mejoras_app/propuestas_mejora_sembrador_arba_elx.md)):**
   - **P0.1 (cero impacto en Firestore Rules):** Actualizar y corregir las 6 especies existentes en `src/utils/seedProtocolsCatalog.js` con los datos reales de laboratorio de Semillistas (especialmente `Rhamnus lycioides`, `Tetraclinis articulata`, `Quercus ilex`, `Ceratonia siliqua`, `Pistacia lentiscus`, `Pinus halepensis`) y añadir las nuevas especies mediterráneas/Elche (`Retama sphaerocarpa`, `Genista umbellata`, `Rhamnus alaternus`, `Pinus nigra salzmannii`, `Quercus faginea`, `Anthyllis cytisoides`, `Maytenus senegalensis`, `Periploca angustifolia`, `Withania frutescens`) + profundidad, preferencia lumínica e identificación cotiledonar.
   - **P0.2 y P0.3 (requieren revisión de `firestore.rules` vía subagente `firestore-rules-author` vigilando límite AST < 1.000):** Puente GPS ↔ código físico `AA-MM-T-NNN` / conos Pikolinos + aviso anti-hidrogel en `SowingForm.jsx`, buscador instantáneo por código físico y separación oficial de `% Emergencia`, `Supervivencia 1` y `Supervivencia 2` en `MonitoringRadarView.jsx` / `CheckupFormModal.jsx` / `monitoringUtils.js`.
3. **Mantenimiento Técnico Opcional (Etapa 5):** Revisar [TODO.md](../../TODO.md) (`@google-cloud/storage` `>= 7.19.0`) y limpiar subdominios Preview antiguos en Firebase Console.
