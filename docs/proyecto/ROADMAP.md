# Roadmap del Proyecto — Sembrador ARBA Elx

## Etapa 1: Integración de Identidad, Compatibilidad Legacy y Paso a Producción (COMPLETADA)

### Fase 1: Saneamiento del Repositorio y Memoria Persistente
- [x] Crear archivos del sistema de memoria persistente (`GEMINI.md`, `docs/proyecto/*`, `.agents/workflows/cerrar-sesion.md`).
- [x] Actualizar `main` local (`git fetch origin main:main`) e integrar `TODO.md` en `feature/user-management-identity`.
- [x] Eliminar las 14 ramas locales y 12 ramas remotas ya integradas en `main`.
- [x] Limpiar `firebase-debug.log` y eliminar el componente huérfano `src/components/CampaignSelector.jsx`.
- [x] Versionar `doc/datos_jornada_hFoDWjxbdbCzFj9rQRh1.csv` en `feature/user-management-identity`.

### Fase 2: Corrección de Bugs Críticos y Compatibilidad de Código
- [x] **Fix Crashes en `src/App.jsx`:** Importar `deleteDoc` y `sendEmailVerification`; declarar estados de mensaje/error en el Email Verification Gate.
- [x] **Fix Sesión Anónima en `src/App.jsx` y `CampaignDashboard.jsx`:** Evitar creación de perfiles `/users` y petición de Push para `u.isAnonymous`; distinguir `isRealUser = user && !user.isAnonymous`; incluir `campaign.coordinators` en `canManage`.
- [x] **Fix Crashes en `src/components/CampaignManager.jsx`:** Importar `MapPin`, implementar `handleSort`, y eliminar `orderBy('timestamp', 'desc')` de la query de logs para evitar requerir índice compuesto.
- [x] **Unificar Atribución `ownerId` / `userId`:** Actualizar `SuperAdminDashboard.jsx` para escribir `{ ownerId: userId, userId: userId, userName: req.userName }` al aprobar reclamaciones y soportar ambos campos en `SowerView.jsx` y `ClaimRecordsView.jsx`.
- [x] **Fix Consultas Sociales y Reglas (`firestore-rules-author`):** Ajustar queries en `MessagesView.jsx` y `ChatWindow.jsx`; corregir `firestore.rules` (lectura de `/users`, guardas `request.resource != null` en `delete`, auto-unión en `?join=`) y `firebase.json`.
- [x] **Actualizar Suite de Tests:** Adaptar `src/App.test.jsx` y reemplazar `src/components/CoordinatorView.test.jsx` para que `npm run test:run` y `npm run build` pasen al 100 %.

### Fase 3: Validación en Entorno Preview de Vercel
- [x] Subir cambios a `origin/feature/user-management-identity` y verificar despliegue Preview en Vercel.
- [x] Autorizar el dominio Preview de Vercel en Firebase Authentication → Authorized domains.
- [x] Ejecutar pruebas funcionales completas en Preview (login Google/Email/Magic Link, reclamación de logs reales, creación y borrado de jornada de prueba).

### Fase 4: Migración de Datos y Paso a Producción (`main`)
- [x] Ejecutar backup completo de Firestore a JSON local (`scripts/backup-firestore.js`).
- [x] Ejecutar script idempotente `scripts/migrate-legacy-v2.js` (normalización de campañas con `ownerId` por defecto `uo8s4kCGgrZJwXETFtTGThFAATE2`, lotes y reconciliación de logs reclamados).
- [x] Desplegar `firestore.rules` y `storage.rules` en Firebase (`arba-elx-siembra`).
- [x] Hacer merge de `feature/user-management-identity` a `main`, push a `origin/main` y limpiar la rama.

---

## Etapa 2: Cartografía Satélite y Posicionamiento GPS Submétrico (COMPLETADA)

- [x] **Capas Satélite por Defecto (`src/utils/mapLayers.js`, `src/components/MapLayerControl.jsx`):** Integrar Ortofoto PNOA máxima actualidad (IGN España, zoom nativo 20 / zoom digital 22) como capa predeterminada, Satélite Global Esri World Imagery y Mapa Callejero/Topográfico OSM en `LandingPage.jsx`, `MapView.jsx` y el formulario de siembra.
- [x] **Captura GPS Continua y Micro-Ajuste Submétrico (`src/components/PrecisionMapPicker.jsx`, `src/components/SowingForm.jsx`):** Implementar `watchPosition` con retención automática de la mejor precisión (`acc`), indicador semafórico de calidad GPS, arrastre manual del marcador sobre ortofoto satélite y cruceta de desplazamiento cardinal (`25 cm` / `1 m`), guardando únicamente el punto final `{ lat, lng, acc }`.
- [x] **Tests, Validación y Paso a Producción:** Añadir `src/components/SowingForm.test.jsx`, validar en Preview, fusionar en `main` (`496ad5a`) y limpiar rama temporal.

---

## Etapa 3: Ciencia Ciudadana y Metodología de Semillas (COMPLETADA)

### Entrega 1: Seguimiento en Campo, Radar GPS, Clima Open-Meteo, GeoJSON y Metadatos Multi-Colectivo (COMPLETADA EN `main`)
- [x] **Modelo de Datos y Reglas de Seguridad (`firestore.rules` vía `firestore-rules-author`):**
  - Reglas para la colección `artifacts/arba-elx/public/data/checkups/{checkupId}` y actualización colaborativa de los 7 campos resumen (`lastCheckupStatus`, `lastCheckupAt`, `lastSurvivingCount`, `lastGrowthStage`, `checkupCount`, `lastCheckupBy`, `updatedAt`) en `logs/{logId}`.
  - Optimización de expresiones AST en `firestore.rules` (uso de variables locales `let`, `.get(..., null)`, `isValidLogCheckupSummary` y `canUpdateLog`) para evitar superar el límite de 1.000 expresiones por petición en documentos con 26+ campos; desplegado ruleset `8cf23a37-017e-47cf-b50d-ee1c026db6ee`.
- [x] **Utilidades Científicas, Clima y Exportación GIS (`src/utils/monitoringUtils.js`, `src/utils/csvUtils.js`):**
  - Cálculo de distancia geodésica Haversine en metros, rumbo cardinal, tasas de supervivencia/emergencia por micrositio, orientación y lote/tratamiento, y consulta automática a **Open-Meteo Archive API** (lluvia acumulada post-siembra y días de lluvia).
  - Exportación abierta a **GeoJSON** (`generateLogGeoJSON`, compatible con QGIS/ArcGIS/uMap) y **CSV enriquecido** con columnas del último seguimiento.
- [x] **Componentes de Seguimiento y Radar en Campo (`CheckupFormModal.jsx`, `MonitoringRadarView.jsx`, `CampaignDashboard.jsx`, `MapView.jsx`):**
  - Formulario de revisión en 1 toque (`Vivo`, `Latente`, `Seco/Muerto`, `Depredado`, `No localizado`), conteo de plántulas vivas, estadio de crecimiento, etiquetas de estrés/causa y foto *T+N* comprimida.
  - Orden de guardado transaccional seguro en `CampaignDashboard.jsx` (`updateDoc` en `logs` antes de `addDoc` en `checkups`) para evitar documentos huérfanos.
  - Modo Radar de Revisión por proximidad GPS en metros con miniatura de foto *T=0*, mapa satélite coloreado por estado de supervivencia, panel de evidencia científica y línea de tiempo (*Timelapse*).
- [x] **Metadatos Multi-Colectivo (`CampaignManager.jsx`, `CampaignDashboard.jsx`, `LandingPage.jsx`):**
  - Campos retrocompatibles `organizationName` (`"ARBA Elx"`), `locationName` (`"Elche, España"`) y `biome` (selector de ecosistema).
- [x] **Tests, Validación en Vivo y Paso a Producción:**
  - Añadidos `src/utils/monitoringUtils.test.js`, `src/utils/csvUtils.test.js` y `src/components/CampaignDashboard.test.jsx` (`9` suites / `24` tests en verde).
  - Verificación en vivo contra Firestore REST API y fusión en `main` (`e2ae2b0`).

### Entrega 2: Biblioteca Pública Global de Protocolos de Semillas (*Open Seed Lab*) (COMPLETADA EN `main`)
- [x] **1. Higiene de Ramas Previa:**
  - Eliminada la rama fusionada `feature/citizen-science-monitoring` (local y remota) y creada la rama limpia `feature/open-seed-lab` desde `main`.
- [x] **2. Catálogo Base y Reglas de Seguridad (`seedProtocols`):**
  - Creado `src/utils/seedProtocolsCatalog.js` con fichas botánicas y protocolos pre-germinativos verificados de 10 especies autóctonas de referencia (*Ceratonia siliqua*, *Quercus coccifera*, *Quercus ilex*, *Chamaerops humilis*, *Pistacia lentiscus*, *Pinus halepensis*, *Rhamnus lycioides*, *Tetraclinis articulata*, *Olea europaea var. sylvestris*, *Ziziphus lotus*), más `mergeProtocolsWithCommunity` y `computeProtocolFieldStats`.
  - Actualizado y desplegado `firestore.rules` (ruleset `e26c1055-8ae7-4377-89d3-258afc55ea68` vía `firestore-rules-author`) para `artifacts/arba-elx/public/data/seedProtocols/{protocolId}` (lectura pública, creación autenticada `'community'` y verificación `'verified'` por Admin) y campos `protocolId`, `originLocation`, `harvestYear` en `seeds`.
- [x] **3. Interfaz Pública de Biblioteca (`src/components/SeedLabView.jsx`) e Integración en `LandingPage.jsx`:**
  - Acceso público desde cabecera y hero de `LandingPage.jsx` e integración en `App.jsx` (incluso para visitantes sin sesión iniciada).
  - Buscador por especie/tratamiento, filtros por tipo de latencia y estado (`Verificado` vs `En ensayo`), modal interactivo paso a paso para talleres, formulario de aportación comunitaria, verificación para SuperAdmin y cálculo del **% de éxito empírico en campo** cruzando lotes y revisiones reales.
- [x] **4. Vinculación con Lotes y Procedencia Genética en `src/components/CampaignManager.jsx` y `src/utils/csvUtils.js`:**
  - Selector de protocolo de la biblioteca al crear un lote en `CampaignManager.jsx` para autocompletar tratamiento y especie, junto a los campos de procedencia genética (`originLocation`, `harvestYear`) y exportación en CSV/GeoJSON.
- [x] **5. Tests Unitarios y Build de Producción:**
  - Añadida suite `src/components/SeedLabView.test.jsx` y ampliados `src/components/CampaignManager.test.jsx` y `src/utils/csvUtils.test.js` (`10` suites / `28` tests en verde; `npm run build` con `1567` módulos).
- [x] **6. Validación en Vercel Preview y Paso a Producción (`main`):**
  - Validado el despliegue Preview de `feature/open-seed-lab`, fusionado en `main`, publicado en Vercel Production y eliminada la rama temporal `feature/open-seed-lab`.

---

## Etapa 4: Base de Conocimiento Semillistas × ARBA Elx y Evolución Científica/RTK (COMPLETADA EN `main`)

### Fase 1: Base de Conocimiento Científica, de Campo y Tecnología (COMPLETADA)
- [x] **Paquete 1 — Asociación Semillistas (`docs/conocimiento/semillistas/`):** Procesados e integrados 2 manuales técnicos (176 pp.: *Manual de buenas prácticas de Quercus* 2024 y *Mejoramiento de la germinación* 2025/2026) + 25 sesiones grabadas (~52 h) de las 4 listas de reproducción (S2S Nv1, Nv2, Nv3 y EURENI 2026), incluyendo el feedback real en campo de ARBA Elx y el catálogo maestro de especies.
- [x] **Paquete 2 — Tecnología de Campo, GNSS RTK y Marcaje Sostenible (`docs/conocimiento/tecnologia_campo/`):** Procesadas 52 fuentes complementarias (2 deduplicadas) desde el cuaderno NotebookLM (`semillistas-s2s-nv3-+-gnss-rtk-y-marcaje-biodegradable`): hardware RTK low-cost (`u-blox ZED-F9P`, `simpleRTK2B`), redes NTRIP gratuitas (**ERVA** e **IGN SPTR**), *Seeder Stick* DIY, patrones QField, marcaje biodegradable/NFC (`NTAG213` IP67) y alianza circular **Fundación Juan Perán (Pikolinos) × Filcor × ARBA Elx**.
- [x] **Hoja de Ruta Técnica para la App (`docs/conocimiento/semillistas/mejoras_app/propuestas_mejora_sembrador_arba_elx.md`):** Mapeo priorizado (`P0` / `P1` / `P2` + Pilar RTK/NFC) sobre la arquitectura actual de `sembrador-arba-elx`.

### Fase 2: Implementación Prioridad P0 en la Aplicación (COMPLETADA)
- [x] **P0.1 — Actualizar y ampliar *Open Seed Lab* (`src/utils/seedProtocolsCatalog.js`):** Corregir protocolos de las 6 especies coincidentes con datos reales de laboratorio Semillistas (`Rhamnus lycioides`, `Tetraclinis articulata`, `Quercus ilex`, `Ceratonia siliqua`, `Pistacia lentiscus`, `Pinus halepensis`) y añadir especies nuevas (`Retama sphaerocarpa`, `Genista umbellata`, `Rhamnus alaternus`, `Pinus nigra salzmannii`, `Quercus faginea`, `Anthyllis cytisoides`, `Maytenus senegalensis`, `Periploca angustifolia`, `Withania frutescens`) + tips de profundidad, luz y cotiledones.
- [x] **P0.2 — Puente GPS ↔ Marcaje Físico y Siembra Ágil (`SowingForm.jsx`, `logs`, `firestore.rules`):** Código físico `AA-MM-T-NNN` (conos Pikolinos / etiquetas PP), opción `Sur con techo` / `Pino muerto`, alerta anti-hidrogel en sustrato, modo *sticky* (1 sembrador = 1 especie/estrategia) y campo opcional `sowerExperience`.
- [x] **P0.3 — Monitoreo Rápido por Código y Métricas Oficiales Semillistas (`MonitoringRadarView.jsx`, `CheckupFormModal.jsx`, `monitoringUtils.js`):** Buscador instantáneo por código físico, separación de `% Emergencia`, `Supervivencia 1` y `Supervivencia 2` (con flujo *Quercus* sin T1), `% insolación` primavera/verano, competencia herbácea, vigor/escarda abril y guía visual offline de cotiledones (*Tetraclinis* = 5 acículas).

### Fase 3: Inteligencia Hídrica ("Botón Rojo"), Lotes, RTK y Web NFC (P1 / P2 — COMPLETADA)
- [x] **P1.1 — Balance Hídrico Horario Open-Meteo / MeteoElx y Catas de Suelo:** Cálculo de lluvia efectiva descontando escorrentía horaria (`9 / 5 / 2 L/h`), penetración en cm, semáforo "Botón Rojo" y cuenta atrás de días post-lluvia.
- [x] **P1.2 — Trazabilidad de Lotes, Priming y Caducidades (`CampaignManager.jsx`):** Tipo de tratamiento (`C`, `HP`, `SMP`, `Pregerminada`), `%mcfw`, envase (caja hermética / PEbd), alertas de caducidad de priming (60 d) y choque térmico en pregerminación (EURENI 2026).
- [x] **P2 — Calculadoras SeedLab, Experimento A/B (`N ≥ 50`), RTK + Diana `< 1 m` (QField) y Web NFC (`NTAG213`):** Integrar indicador `RTK FIX (< 5 cm)` + *averaging* 5 s vía Android Mock Locations (ERVA/IGN), vista diana `< 1 m`, escaneo Web NFC 1-toque sobre conos Pikolinos, calculadoras `%MC` FW/DW + microondas 2026 y exportación 1-clic a plantilla Semillistas + dossier de financiación.

### Fase 4: Documentación de Campo y Paso a Producción (COMPLETADA)
- [x] Actualizar `doc/manual_sembrador.md` con todas las funciones `P0`–`P2`, RTK y Web NFC, y subir `feature/semillistas-knowledge-base` a `origin` para Vercel Preview.
- [x] Re-autenticar Firebase CLI (`firebase login --reauth`) y desplegar `firestore.rules` en `arba-elx-siembra` (`rules file firestore.rules compiled successfully` / `released rules firestore.rules to cloud.firestore`).
- [x] Validar despliegue en Vercel, hacer merge de `feature/semillistas-knowledge-base` en `main` (`d20eba6`) y eliminar la rama temporal local y remota (`index-BD8-YTbC.js` activo en `https://sembrador-arba-elx.vercel.app`).

---

## Etapa 5: Mantenimiento Técnico Adicional (COMPLETADA EN `main`)
- [x] **Revisión de SDKs de Cloud Storage:** Actualizado `@google-cloud/storage` (`7.18.0` → **`7.22.0`** `>= 7.19.0`) y `firebase-admin` (`13.6.0` → **`13.10.0`**) en `package-lock.json`; `scripts/` no ejecuta subidas server-side a Cloud Storage (las fotos de campo usan el SDK Web modular `firebase@^12.7.0`), por lo que el `TODO.md` queda cerrado y eliminado.

---

## Etapa 6: Zonas Permanentes, Censo de Plantones Vivos y Mejoras de Campo 2027 (EN CURSO)

### Fase A: Sprint Pre-Domingo 3/1 — Zonas + Modo Censo de Plantones Vivos (COMPLETADA EN `main`)
- [x] **Modelo Dual Zona × Jornada y Reglas (`firestore.rules` vía `firestore-rules-author`, `censusUtils.js`):** Campos aditivos `campaignType` (`'sowing' | 'census' | 'planting' | 'hybrid'`), `zoneId`, `zoneName` y `collectedProtectorsCount` en `campaigns`; `zoneId`, `materialType`, `recordOrigin`, `saplingSize`, `alcorqueStatus`, `protectorStatus`, `protectorType` y resumen inicial `'alive'` acotado a `recordOrigin == 'baseline_census'` en `logs`.
- [x] **Gestión de Zona, Tipo y Contador de Protectores (`CampaignManager.jsx`, `CampaignDashboard.jsx`, `LandingPage.jsx`):** Creación/edición de `campaignType` y `zoneName` con `<datalist>` de zonas existentes, badges en tarjetas y contador rápido de protectores de marras recogidos (`-1` / `+1` / `+5` en dashboard y controles en ajustes).
- [x] **Modo Censo Ágil + Mapa Anti-Duplicados (`SowerView.jsx`, `SowingForm.jsx`, `PrecisionMapPicker.jsx`, `App.jsx`):** Desbloqueo sin asignación previa de lotes, selector rápido de especies (recientes + catálogo *Open Seed Lab* + especie libre), chips opcionales de porte aproximado (`< 25 cm`, `25–80 cm`, `> 80 cm`), estado del alcorque, estado y tipo de protector (plástico, cartón, malla, otro), pines de compañeros en cian y alerta no bloqueante a `< 1,5 m`.
- [x] **Analítica y Exportación (`monitoringUtils.js`, `csvUtils.js`):** Exclusión de `baseline_census` en métricas S2S de siembra directa (`% Emergencia`, `Supervivencia 1`, `Supervivencia 2`), manteniéndolos como `'alive'` en el estado de supervivencia de la zona, y nuevas columnas/propiedades en CSV y GeoJSON.
- [x] **Tests, Reglas y Despliegue:** `npm run test:rules` (**29/29**), `npm run test:run` (**22/22 archivos, 85/85 tests**), `npm run build` (**1578 módulos**, `index-CcynTO0H.js`), `firestore.rules` desplegadas en `arba-elx-siembra` y paso a `main`.

### Fase B y Siguientes (PENDIENTES)
- [ ] **Fase B (Plantones de vivero + Vista de Zona):** Lotes de vivero (`materialType: 'sapling'`), bolsa común de cuadrilla sin asignación individual previa, y conmutador `Esta Jornada ↔ Toda la Zona` en Mapa y Radar.
- [ ] **Revisión cuantitativa, hallazgos post-siembra, multifoto offline y buscador/filtros en portada (Etapa 6 restante).**
- [ ] **Alcorques híbridos (`plantón + semillas`) y Modo Prescripciones / Zonas KML/GeoJSON en 3 toques (Etapas 7–8).**
