# Bitácora Técnica del Proyecto

## [2026-12-30] — Etapa 6 Fase A en Producción (`main`): Zonas Permanentes y Modo Censo de Plantones Vivos (Sprint Pre-Domingo 3/1)

### Resumen de la Sesión
Se analizó el documento de Especificaciones Funcionales de Campo (05/12/2026) y la necesidad inmediata de censar plantones vivos de distintos años durante la jornada de mantenimiento del **domingo 3/1/2027**. Para resolver la tensión entre jornadas y zonas sin perder cohortes históricas, se implementó la **Fase A** de forma 100 % aditiva y retrocompatible en la rama `feature/zone-census-mode`, se desplegó `firestore.rules` en `arba-elx-siembra` tras reautenticar Firebase CLI y se fusionó en `main`.

### Cambios Implementados
- **Dominio y utilidades ([censusUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/censusUtils.js), [censusUtils.test.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/censusUtils.test.js)):** Constantes `CAMPAIGN_TYPES`, `SAPLING_SIZE_OPTIONS`, `ALCORQUE_STATUS_OPTIONS`, `PROTECTOR_STATUS_OPTIONS`, `PROTECTOR_TYPE_OPTIONS`, `slugifyZoneId`, `buildCensusSpeciesId`, `buildCensusSpeciesCatalog`, `mapSaplingSizeToGrowthStage` y `findNearbyLogs`.
- **Seguridad Firestore ([firestore.rules](file:///home/ruben/dev/sembrador-arba-elx/firestore.rules), [firestore.rules.test.js](file:///home/ruben/dev/sembrador-arba-elx/tests/rules/firestore.rules.test.js)):** Validación de `campaignType`, `zoneId`, `zoneName`, `collectedProtectorsCount` en `campaigns`; `zoneId`, `materialType`, `recordOrigin`, `saplingSize`, `alcorqueStatus`, `protectorStatus`, `protectorType` en `logs`; y creación directa de resumen inicial `'alive'` únicamente cuando `recordOrigin == 'baseline_census'`. Optimización AST en `isValidLogCreate` y `canUpdateLog`.
- **Analítica y Exportación ([monitoringUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/monitoringUtils.js), [csvUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/csvUtils.js)):** Exclusión de `baseline_census` en `computeSemillistasMetrics` manteniéndolos vivos en `computeMonitoringStats`; nuevas columnas/propiedades en CSV y GeoJSON.
- **UI de Zona, Censo y Anti-Duplicados ([CampaignManager.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignManager.jsx), [LandingPage.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/LandingPage.jsx), [CampaignDashboard.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignDashboard.jsx), [App.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/App.jsx), [SowerView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SowerView.jsx), [SowingForm.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SowingForm.jsx), [PrecisionMapPicker.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/PrecisionMapPicker.jsx)):**
  - Selector de `Tipo de Actuación` y `Zona / Parcela Habitual` con `<datalist>` de zonas existentes y badges en tarjetas.
  - Contador global de protectores de marras recogidos (`-1` / `+1` / `+5` en dashboard y controles en ajustes).
  - Desbloqueo del formulario en modo `census` sin lotes asignados, chips de especies recientes + buscador sobre *Open Seed Lab* + especie libre, chips de porte aproximado, estado del alcorque, estado del protector y tipo de protector condicional (`plástico`, `cartón`, `malla`, `otro`).
  - Pines en tiempo real diferenciados (propios esmeralda vs compañeros cian) y aviso no bloqueante de posible duplicado a `< 1,5 m`.

### Verificación
- `npm run test:rules`: **29/29 tests en verde** (emulador local `demo-arba-elx`, `0` excepciones primarias `Caused by:`).
- `npm run test:run`: **22/22 archivos, 85/85 tests en verde**.
- `npm run build`: **1578 módulos transformados, PWA generada en `dist/`** (`index-CcynTO0H.js`).
- `firebase deploy --only firestore:rules --project arba-elx-siembra --non-interactive`: `compiled successfully` y `released rules firestore.rules to cloud.firestore`.

---

## [2026-12-06] — Despliegue UX-0 a UX-3 en Producción (`main`): Modo Campo Alto Contraste, Divulgación Progresiva y Accesibilidad

### Resumen de la Sesión
Tras auditar en vivo toda la aplicación y completar el plan **UX-0 → UX-3** en `feature/ui-ux-field-mode`, se fusionó la rama en `main` (`--no-ff`) sin modificar `firestore.rules` ni `storage.rules` y se verificó su despliegue en producción en Vercel.

### Cambios Implementados
- **UX-0 (`66a8e88`):** Icono PWA [favicon.svg](file:///home/ruben/dev/sembrador-arba-elx/public/favicon.svg) y metadatos (`viewport-fit=cover`, SEO) en [index.html](file:///home/ruben/dev/sembrador-arba-elx/index.html); modales sticky/scroll/Escape en [SeedLabView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SeedLabView.jsx); reubicación de `Zona de Peligro` y píldora de autoguardado en [CampaignManager.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignManager.jsx); corrección de copy/CTA/encabezados en [CampaignDashboard.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignDashboard.jsx) y [LandingPage.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/LandingPage.jsx).
- **UX-1 (`dfb8bcf`):** Modo campo claro de alto contraste por defecto (`html:not(.dark)`) con conmutador a modo oscuro en [ThemeContext.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/context/ThemeContext.jsx) y [index.css](file:///home/ruben/dev/sembrador-arba-elx/src/index.css); sistema global `ToastProvider` (`toast`/`confirmDialog`) sustituyendo los diálogos nativos bloqueantes; [ManualView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/ManualView.jsx) sincronizado con `P0`–`P2`; mejoras de objetivos táctiles (`44px`) y CTA directo en [SowerView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SowerView.jsx).
- **UX-2 (`a0eb6b4`):** Divulgación progresiva y barra de envío sticky en [SowingForm.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SowingForm.jsx); 3 sub-pestañas (`Radar y Diana`, `Botón Rojo y Catas`, `Analítica Semillistas`) y carga explícita de CSV en [MonitoringRadarView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/MonitoringRadarView.jsx); acordeón S2S en [CheckupFormModal.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CheckupFormModal.jsx); alta/trazabilidad plegable de lotes en [CampaignManager.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignManager.jsx) y filas enriquecidas en [CampaignDashboard.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignDashboard.jsx).
- **UX-3 (`e79a4a7`):** Función `spreadOverlappingCoordinates` en [mapLayers.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/mapLayers.js) con tests en [mapLayers.test.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/mapLayers.test.js), integrada en [LandingPage.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/LandingPage.jsx) y [MapView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/MapView.jsx); `pt-safe` y tarjetas accesibles por teclado; modales (`role="dialog"`, `aria-modal`, `Escape`, cierres etiquetados) y landmarks `<main>`/`<label htmlFor>` en [CheckupFormModal.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CheckupFormModal.jsx), [CampaignDashboard.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignDashboard.jsx), [CampaignManager.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignManager.jsx) y [ProfileView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/ProfileView.jsx).

### Verificación
- `npm run test:rules`: **1/1 archivo, 21/21 tests en verde** (`0` avisos AST).
- `npm run test:run`: **21/21 archivos de test, 72/72 tests en verde**.
- `npm run build`: **1577 módulos transformados, PWA generada en `dist/`** (`index-BglwRpRA.js`).
- `firestore.rules` y `storage.rules` sin cambios respecto a producción.

---

## [2026-12-05] — Implementación Completa Etapa 4 (`P0`–`P2`), Emulador Local de Reglas, Manual, Actualización GCS y Paso a Producción (`main`)

### Resumen de la Sesión
Se completó íntegramente en `feature/semillistas-knowledge-base` toda la hoja de ruta técnica de Semillistas × ARBA Elx (`P0.1`–`P0.3`, `P1.1`–`P1.2`, `P2.A`–`P2.C`), junto con el entorno local del **emulador de Firestore + suite `@firebase/rules-unit-testing`**, la actualización de [manual_sembrador.md](file:///home/ruben/dev/sembrador-arba-elx/doc/manual_sembrador.md) y la actualización de `@google-cloud/storage` (`7.18.0` → `7.22.0`). Tras re-autenticar Firebase CLI, se confirmó el despliegue de `firestore.rules` en `arba-elx-siembra`, se fusionó en `main` (`d20eba6`), se verificó Vercel Production sirviendo `/assets/index-BD8-YTbC.js` en `https://sembrador-arba-elx.vercel.app` y se eliminó la rama temporal `feature/semillistas-knowledge-base` en local y remoto.

### Cambios Implementados
- **Manual de Usuario (`c8f7eba`, `c7c702e`) — [manual_sembrador.md](file:///home/ruben/dev/sembrador-arba-elx/doc/manual_sembrador.md):**
  - Guía actualizada con jornada privada de pruebas, modo serie (*sticky*), marcaje físico `AA-MM-T-NNN`, Web NFC, GNSS RTK/Diana `< 1 m`, Botón Rojo, trazabilidad de lotes/priming y calculadoras científicas SeedLab.
- **Prioridad P0 (`a9209b4`, `7b0bce1`, `b5b6d4d`, `0f35ea1`):**
  - **P0.1:** Ampliado [seedProtocolsCatalog.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/seedProtocolsCatalog.js) a 19 especies mediterráneas con datos reales de laboratorio Semillistas, profundidad, preferencia lumínica e identificación cotiledonar.
  - **P0.2:** Puente GPS ↔ código físico `AA-MM-T-NNN`, `Pino muerto / Rama caída`, `Sur con techo`, alerta anti-hidrogel, modo *sticky* y `sowerExperience` en [SowingForm.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SowingForm.jsx) / [SowerView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SowerView.jsx).
  - **Emulador local de reglas (`b5b6d4d`):** Configurado `npm run test:rules` (JRE 21 + `@firebase/rules-unit-testing`) y refactorizado [firestore.rules](file:///home/ruben/dev/sembrador-arba-elx/firestore.rules) manteniendo el contador AST por debajo de 1.000 expresiones.
  - **P0.3:** Buscador rápido por código físico, revisión 1-toque, `% Emergencia` / `Supervivencia 1` / `Supervivencia 2` (con flujo *Quercus* sin T1), herencia T1→T2, escarda 15 cm y guía offline de cotiledones en [monitoringUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/monitoringUtils.js), [MonitoringRadarView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/MonitoringRadarView.jsx) y [CheckupFormModal.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CheckupFormModal.jsx).
- **Prioridad P1 (`9b5a3f1`, `9fedddd`):**
  - **P1.1:** Balance hídrico horario Open-Meteo/MeteoElx con escorrentía (`9 / 5 / 2 L/h`), semáforo "Botón Rojo", textura/altitud de parcela y catas de suelo en [hydricBalanceUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/hydricBalanceUtils.js) y `firestore.rules`.
  - **P1.2:** Trazabilidad completa de lotes (`lotType`, peso total + 50 semillas, `%mcfw`, envase, fecha de priming), alerta de caducidad (60 d) y alerta de choque térmico en pregerminados en [seedLotUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/seedLotUtils.js), [CampaignManager.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignManager.jsx) y `firestore.rules`.
- **Prioridad P2 (`479d03d`, `4ac9e84`, `9eedfde`):**
  - **P2.A:** Calculadoras `%MC` FW/DW (validación de muestra mínima), Microondas 2026 y rehidratación de bellotas ([seedLabCalculators.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/seedLabCalculators.js), [SeedLabCalculatorsPanel.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SeedLabCalculatorsPanel.jsx)).
  - **P2.B:** Experimento A/B (`N ≥ 50` hoyos), tenencia/financiación, Plantilla Semillistas CSV S2S y Dossier Markdown ([experimentAndFundingUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/experimentAndFundingUtils.js), [csvUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/csvUtils.js), `CampaignManager.jsx`, `firestore.rules`).
  - **P2.C:** GNSS RTK (`RTK FIX < 5 cm`, promediado 5 s ponderado, bloqueo RTK opcional), catálogo de marcadores/conos (`markerType`, `markerPlacement`), **Diana Centimétrica QField (`< 1 m`)** y **Web NFC (`NTAG213`)** ([gnssRtkUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/gnssRtkUtils.js), [webNfcUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/webNfcUtils.js), `SowingForm.jsx`, `SowerView.jsx`, `MonitoringRadarView.jsx`, `firestore.rules`).
- **Mantenimiento Etapa 5 (`5ca4bc2`) — [TODO.md](file:///home/ruben/dev/sembrador-arba-elx/TODO.md):**
  - Actualizado `@google-cloud/storage` a `7.22.0` (`>= 7.19.0`) y `firebase-admin` a `13.10.0` en `package-lock.json` para checksums CRC32c.

### Verificación
- `npm run test:rules` (emulador local `demo-arba-elx`): **1/1 archivo, 21/21 tests en verde**, **`0` apariciones** de `maximum of 1000 expressions`.
- `npm run test:run`: **18/18 archivos de test, 68/68 tests en verde**.
- `npm run build`: **1575 módulos transformados, PWA generada en `dist/`**.
- Despliegue Firebase (`firebase deploy --only firestore:rules --project arba-elx-siembra --non-interactive`): `compiled successfully` y `released rules firestore.rules to cloud.firestore`.
- Despliegue Vercel Production (`https://sembrador-arba-elx.vercel.app/`): sirviendo el bundle `index-BD8-YTbC.js` idéntico al `dist/index.html` local.
- Limpieza Git: rama temporal `feature/semillistas-knowledge-base` eliminada en local y en `origin`.

---

## [2026-11-22] — Base de Conocimiento Científica, de Campo y Tecnología RTK/Marcaje (`feature/semillistas-knowledge-base`)

### Resumen de la Sesión
Se creó la rama limpia `feature/semillistas-knowledge-base` a partir de `main` y se construyó la base de conocimiento estructurada de siembra directa mediterránea (`docs/conocimiento/`, 11 documentos / 945 líneas) a partir de dos paquetes de fuentes: el acervo completo de la **Asociación Semillistas** (2 manuales PDF + 25 sesiones de formación y tutorización S2S/EURENI) y el cuaderno complementario de **NotebookLM** (52 fuentes técnicas de GNSS RTK, redes NTRIP gratuitas ERVA/IGN, QField, marcaje biodegradable/NFC y economía circular en Elche). No se modificó código de aplicación ni reglas/datos de Firebase.

### Cambios Implementados
- **Base de Conocimiento Semillistas ([README.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/semillistas/README.md)):**
  - [01_fisiologia_humedad_y_priming.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/semillistas/metodologia/01_fisiologia_humedad_y_priming.md): Fases FI–FII–FIII, `%mcfw` vs `%mcdw`, mejora de lote, Hidropriming (HP) vs Solid Matrix Priming (SMP/CMC) y choque térmico en pregerminación.
  - [02_protocolo_quercus_bellotas.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/semillistas/metodologia/02_protocolo_quercus_bellotas.md): Curvas de desecación (< 40 %mcfw), cosecha, microondas, almacenamiento PEbd 1–4 °C, tabla de pregerminados, ventana de lluvia (~100 mm), nodrizas, predación y micorrizas locales.
  - [03_tutorizacion_campo_y_arba_elx_nv3.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/semillistas/metodologia/03_tutorizacion_campo_y_arba_elx_nv3.md): Síntesis Nivel 3 (4 sesiones con ARBA Elx y WWF Málaga): marcaje físico (`AA-MM-T-NNN`) vs GPS, luz primaveral vs sombra estival, reactor PVC de hidropriming, escaldado calibrado de algarrobo y especies de Redován (`Periploca angustifolia`, `Withania frutescens`).
  - [04_transferencia_metodologica_y_clima_nv2.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/semillistas/metodologia/04_transferencia_metodologica_y_clima_nv2.md): Síntesis Nivel 2 (6 sesiones): diagnóstico del Barranco de Barbasena (Elche), modelo horario de infiltración/escorrentía (`5 L/h` / `2 L/h`), flujo "Botón Rojo", siembra rasa, herramientas y financiación.
  - [05_novedades_eureni_2026.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/semillistas/metodologia/05_novedades_eureni_2026.md): Actualizaciones 2026 (7 sesiones EURENI): cajas rígidas herméticas para *Q. ilex*, protocolo microondas refinado ("sin papel + donut + 2 platos"), cosecha separada por árbol madre, maduración artificial de bellotas verdes y mezclas de priming.
  - [06_biotecnologia_semillas_nv1.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/semillistas/metodologia/06_biotecnologia_semillas_nv1.md): Síntesis Nivel 1 (8 sesiones): Regla de Harrington, potencial hídrico/O₂/fitocromo, hardware DIY open-source (horno Arduino, cámara, hormigonera peletizadora), salmuera (*Juniperus*) y protocolo de endomicorrizas.
  - [fichas_tecnicas_semillistas.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/semillistas/especies/fichas_tecnicas_semillistas.md): Tabla maestra de las 10 especies SeedLab + parámetros de campo + especies adicionales de los cursos.
- **Tecnología de Campo, RTK y Marcaje Sostenible (`docs/conocimiento/tecnologia_campo/`):**
  - [01_gnss_rtk_erva_ign_y_qfield.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/tecnologia_campo/01_gnss_rtk_erva_ign_y_qfield.md): Comparativa GNSS RTK low-cost (`u-blox ZED-F9P`, `simpleRTK2B`), estudio bajo dosel (Bene & Tomaštík, 2026), credenciales/parámetros de acceso gratuito a **ERVA** (`icv.gva.es:2101`) e **IGN SPTR**, arquitectura Android Mock Locations, *Seeder Stick* DIY y patrones QField.
  - [02_marcaje_biodegradable_nfc_y_economia_circular.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/tecnologia_campo/02_marcaje_biodegradable_nfc_y_economia_circular.md): Matriz de balizas/bridas biodegradables (`BioMarker`, `Intermas Solanyl`, `HellermannTyton BDG150`, `FibreStrap`), papel semilla QR, tags **NFC `NTAG213` IP67** y protocolo de economía circular **Fundación Juan Perán (Pikolinos) × Filcor × ARBA Elx**.
- **Hoja de Ruta de Mejoras para la App:**
  - [propuestas_mejora_sembrador_arba_elx.md](file:///home/ruben/dev/sembrador-arba-elx/docs/conocimiento/semillistas/mejoras_app/propuestas_mejora_sembrador_arba_elx.md): Plan priorizado (`P0` / `P1` / `P2` + Pilar RTK/NFC) listo para ejecutar sobre `seedProtocolsCatalog.js`, `SowingForm.jsx`, `MonitoringRadarView.jsx`, `CheckupFormModal.jsx`, `monitoringUtils.js`, `CampaignManager.jsx` y `csvUtils.js`.

### Decisiones Técnicas y Entorno
- **Rama aislada:** Todo el trabajo queda versionado en `feature/semillistas-knowledge-base`, dejando `main` y Firebase producción 100 % intactos.
- **Skill `notebooklm-skill`:** Enlazada globalmente en `~/.gemini/config/skills/notebooklm-skill`, corregidos bugs de login y captura de respuesta en `auth_manager.py`/`ask_question.py`, y registrado el cuaderno en `library.json` para futuras consultas.

### Verificación
- Solo cambios documentales en `docs/` (`git status` y `git diff --stat` auditados; cero archivos temporales ni credenciales versionadas).

---

## [2026-11-18] — Entrega 2 (*Open Seed Lab*) en Producción (`main`): Biblioteca Pública de Protocolos, Reglas, Modo Taller y Procedencia Genética

### Resumen de la Sesión
Se realizó la limpieza de la rama ya fusionada `feature/citizen-science-monitoring` (local y remota), se creó la rama `feature/open-seed-lab` desde `main` (`e2ae2b0`), se implementó íntegramente la **Entrega 2 (*Open Seed Lab*)** del plan de ciencia ciudadana, se validó el despliegue en Vercel Preview (`7892591602`) y se fusionó en `main` para su publicación en producción junto con la eliminación de la rama temporal.

### Cambios Implementados
- **Catálogo Base y Métricas Empíricas ([seedProtocolsCatalog.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/seedProtocolsCatalog.js)):**
  - Creado catálogo inicial verificado con 10 especies autóctonas mediterráneas de referencia (`Ceratonia siliqua`, `Quercus coccifera`, `Quercus ilex subsp. ballota`, `Chamaerops humilis`, `Pistacia lentiscus`, `Pinus halepensis`, `Rhamnus lycioides`, `Tetraclinis articulata`, `Olea europaea var. sylvestris`, `Ziziphus lotus`), tipos de latencia `DORMANCY_TYPES`, fusión con aportaciones de Firestore (`mergeProtocolsWithCommunity`) y cálculo del `% de éxito en campo` (`computeProtocolFieldStats`).
- **Seguridad Firebase ([firestore.rules](file:///home/ruben/dev/sembrador-arba-elx/firestore.rules) vía `firestore-rules-author`):**
  - Añadidas reglas para `artifacts/arba-elx/public/data/seedProtocols/{protocolId}` (lectura pública con `isSignedIn()`, creación autenticada `'community'` sin falsificación de sello de verificación, verificación `'verified'` exclusiva para Admin) y validación opcional de `protocolId`, `originLocation` y `harvestYear` en `seeds/{seedId}`.
  - Desplegado ruleset `e26c1055-8ae7-4377-89d3-258afc55ea68` sobre `arba-elx-siembra`.
- **Interfaz Pública Open Seed Lab ([SeedLabView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SeedLabView.jsx), [LandingPage.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/LandingPage.jsx), [App.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/App.jsx)):**
  - Acceso directo desde cabecera y hero de `LandingPage.jsx` incluso para usuarios anónimos.
  - Buscador, filtros por latencia/estado, modal interactivo «Modo Taller Paso a Paso» (checklist de 5 fases), formulario de aportación comunitaria, verificación por SuperAdmin y visualización de tasa empírica de germinación/supervivencia en campo.
- **Vinculación en Lotes y Exportación ([CampaignManager.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignManager.jsx), [csvUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/csvUtils.js)):**
  - Añadido selector de protocolos del *Open Seed Lab* en el alta de lotes (autocompletando tratamiento y especie), campos de procedencia genética (`originLocation`, `harvestYear`), insignias visuales en tarjetas de lote y columnas/propiedades de trazabilidad genética en CSV y GeoJSON.

### Verificación
- **Tests y Build:** Añadida suite [SeedLabView.test.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SeedLabView.test.jsx) y ampliados [CampaignManager.test.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignManager.test.jsx) y [csvUtils.test.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/csvUtils.test.js). `npm run test:run`: `10/10` archivos, `28/28` tests en verde; `npm run build`: compilación Vite sin errores (`1567` módulos).
- **Preview y Producción (`main`):** Validado en Vercel Preview (`7892591602`, `state: "success"`), fusionado en `main` y desplegado en producción, manteniendo limpio el árbol de ramas.

---

## [2026-11-18] — Entrega 1 de Ciencia Ciudadana en Producción (`main`): Seguimiento Longitudinal, Radar GPS, Clima Open-Meteo, GeoJSON y Optimización AST de Firestore Rules

### Resumen de la Sesión
Se completó, depuró en vivo, validó y publicó en producción (`main`, commit `e2ae2b0`) la **Entrega 1 del Plan de Ciencia Ciudadana y Metodología de Semillas**, dotando a la plataforma de seguimiento longitudinal de golpes sembrados (`checkups`), radar GPS de localización en el monte, integración meteorológica con Open-Meteo, exportación abierta a GeoJSON/CSV enriquecido y metadatos multi-colectivo. Asimismo, se diagnosticó y resolvió un límite de evaluación AST en Cloud Firestore Security Rules al actualizar documentos reales de `logs`.

### Cambios Implementados
- **Seguimiento Longitudinal y Radar en Campo ([MonitoringRadarView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/MonitoringRadarView.jsx), [CheckupFormModal.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CheckupFormModal.jsx), [CampaignDashboard.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignDashboard.jsx), [MapView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/MapView.jsx)):**
  - Creación de la colección `artifacts/arba-elx/public/data/checkups/{checkupId}` y desnormalización de 7 campos resumen en `logs/{logId}` (`lastCheckupStatus`, `lastCheckupAt`, `lastSurvivingCount`, `lastGrowthStage`, `checkupCount`, `lastCheckupBy`, `updatedAt`).
  - Modo Radar GPS en tiempo real ordenado por distancia Haversine en metros y rumbo cardinal (`N`, `NE`, `E`...), con miniatura de la foto original *T=0*, mapa satélite coloreado por estado de supervivencia y línea de tiempo (*Timelapse* *T=0 → T+N*) en el detalle de cada golpe.
  - En `handleSaveCheckup` ([CampaignDashboard.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignDashboard.jsx)), se reordenó la escritura para ejecutar `updateDoc` sobre `logs/{logId}` **antes** de `addDoc` sobre `checkups`, garantizando que nunca se creen revisiones huérfanas si falla la actualización del registro principal.
- **Analítica Científica, Clima Open-Meteo y Exportación GIS ([monitoringUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/monitoringUtils.js), [csvUtils.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/csvUtils.js)):**
  - Consulta automática a **Open-Meteo Archive API** (sin API key) desde la fecha de siembra y coordenadas medias de la jornada para obtener precipitación acumulada post-siembra (mm), días de lluvia y temperatura máxima.
  - Desglose comparativo de tasas de supervivencia y emergencia por **Micrositio**, **Orientación** y **Lote/Tratamiento**.
  - Exportación abierta a **GeoJSON** (`generateLogGeoJSON`, estándar EPSG:4326 compatible con QGIS/ArcGIS/uMap) y **CSV enriquecido** con datos del último seguimiento.
- **Metadatos Multi-Colectivo ([CampaignManager.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignManager.jsx), [LandingPage.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/LandingPage.jsx)):**
  - Añadidos `organizationName` (por defecto `"ARBA Elx"`), `locationName` (por defecto `"Elche, España"`) y `biome` (selector de ecosistema) con retrocompatibilidad total para las 7 campañas existentes.
- **Causa Raíz y Optimización AST en [firestore.rules](file:///home/ruben/dev/sembrador-arba-elx/firestore.rules) (vía `firestore-rules-author`):**
  - Al probar en vivo la actualización de los 7 campos resumen sobre `logs/o6Vs1uRYK297mtx5IbdY` (pasando de 19 a 26 campos), Firestore devolvía `403 PERMISSION_DENIED` por superar el **límite de 1.000 expresiones AST evaluadas por petición**.
  - Se refactorizaron las funciones de validación y autorización usando variables locales `let` y `.get(..., null)`, eliminando claves muertas (`latitude`/`longitude`) en `isValidLocationMap`, separando `isValidLogCheckupSummary(data)`, evaluando `isValidLogCommon(newData)` únicamente cuando se modifican campos distintos a los 7 de revisión, unificando `canUpdateLog` y añadiendo soporte para `remainingQuantity` en `isValidSeed`.
  - Desplegado el ruleset `8cf23a37-017e-47cf-b50d-ee1c026db6ee` y limpiados los 7 documentos duplicados de prueba en `checkups`, conservando `checkups/I7sIPRHN6ND2bhahUp3R` (`checkupCount: 1`).

### Verificación
- **API REST de Firestore en vivo (`logs/o6Vs1uRYK297mtx5IbdY` con 26 campos):** `200 OK` al actualizar los 7 campos resumen tanto como dueño/admin (`uo8s4kCGgrZJwXETFtTGThFAATE2`) como con un voluntario real no-admin/no-dueño (`gsE56DtzULN2K4T3egfXHDLyFd93`); `403` al intentar editar `notes` como voluntario no propietario; `200 OK` al editar `notes` como propietario.
- **Tests y Build:** `npm run test:run` (`9/9` suites, `24/24` tests en verde) y `npm run build` sin errores.
- **Producción:** Merge fast-forward a `main` (`e2ae2b0`) y despliegue en Vercel Production (`7835750995`, `state: "success"`).

---

## [2026-11-15] — Etapa 2 en Producción (`main`): Capas Satélite PNOA por Defecto y Posicionamiento GPS Submétrico

### Resumen de la Sesión
Se investigó la viabilidad técnica del posicionamiento centimétrico/submétrico en smartphones de campo y se implementó y publicó en producción (`main`, commit `496ad5a`) la mejora integral de cartografía satélite y posicionamiento interactivo de golpes de siembra.

### Cambios Implementados
- **Capas Satélite de Alta Resolución ([mapLayers.js](file:///home/ruben/dev/sembrador-arba-elx/src/utils/mapLayers.js), [MapLayerControl.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/MapLayerControl.jsx), [MapView.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/MapView.jsx), [LandingPage.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/LandingPage.jsx)):**
  - Configurada la **Ortofoto PNOA máxima actualidad (IGN España, 15–25 cm/píxel, zoom nativo 20 y sobreescalado digital hasta zoom 22)** como capa activa por defecto en todos los mapas, complementada con Satélite Global (Esri World Imagery) y Callejero/Topográfico (OpenStreetMap).
- **Selector Submétrico y Captura Continua ([PrecisionMapPicker.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/PrecisionMapPicker.jsx), [SowingForm.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SowingForm.jsx)):**
  - Sustitución de `getCurrentPosition` puntual por escucha continua con `watchPosition`, reteniendo automáticamente la coordenada de menor radio de error (`acc`) e informando mediante indicador semafórico.
  - Mapa satélite interactivo en el formulario de siembra con pin arrastrable y cruceta de micro-ajuste cardinal (`N`, `S`, `E`, `O`) con pasos seleccionables de **`25 cm`** o **`1 m`**, persistiendo exclusivamente `{ lat, lng, acc }` del punto final.

### Verificación
- **Tests y Build:** Añadida suite [SowingForm.test.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/SowingForm.test.jsx) (`5` tests cubriendo `watchPosition`, micro-ajuste de 25 cm, cambio de capas y payload final). `npm run test:run` (`7/7` suites, `19/19` tests) y `npm run build` en verde.
- **Producción:** Fusionado en `main` (`496ad5a`), desplegado en Vercel Production y eliminada la rama temporal `feature/gps-satellite-precision`.

---

## [2026-11-14] — Fase 3 y Fase 4 Completadas: Validación Preview, Migración de Datos, Reglas y Paso a Producción (`main`)

### Resumen de la Sesión
Se completó la validación funcional completa en el entorno Preview de Vercel (con los 2 fixes detectados durante las pruebas) y se ejecutó íntegra la Fase 4: copia de seguridad completa en local, migración aditiva e idempotente sobre Firestore (`arba-elx-siembra`), despliegue de reglas de seguridad y fusión final en `main`.

### Cambios Implementados en Cierre de Fase 3
- **Bloqueo de siembra anónima en campañas legacy (`02bc860`, [CampaignDashboard.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/CampaignDashboard.jsx), [App.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/App.jsx)):** Corregido el flujo en jornadas históricas (`!isModern`, como `24/11/2026`) para impedir entrar en `SowerView` o mostrar «Mi Cuaderno de Campo» sin sesión autenticada (`!user || user.isAnonymous`), añadiendo además botón de acceso en la cabecera.
- **Mejora UX en Login (`a861c02`, [LoginScreen.jsx](file:///home/ruben/dev/sembrador-arba-elx/src/components/LoginScreen.jsx)):** Añadidos botón superior *«Volver»* y enlace inferior *«Continuar como invitado / Volver»* mediante `onBack` para salir de la pantalla de login sin recargar el navegador.
- **Validación en Vercel Preview y Config Cloud:** Añadido `https://*.vercel.app/*` a la API Key correcta (`...jWlQ`) en Google Cloud Console y el dominio estable de rama en Firebase Authorized domains; validados los 5 puntos del checklist funcional y aprobada en producción la reclamación real de 273 registros históricos.

### Ejecución de Fase 4 (Migración, Reglas y Merge a `main`)
- **Backup completo local ([scripts/backup-firestore.js](file:///home/ruben/dev/sembrador-arba-elx/scripts/backup-firestore.js)):** Exportados 492 documentos (colecciones raíz `admins`, `claimRequests`, `follows`, `messages`, `users` y subcolecciones bajo `artifacts/arba-elx/public/data/*`) a `backups/firestore-backup-2026-11-14T21-55-37-184Z.json` (`1,8 MB`, ignorado en `.gitignore`).
- **Migración aditiva e idempotente ([scripts/migrate-legacy-v2.js](file:///home/ruben/dev/sembrador-arba-elx/scripts/migrate-legacy-v2.js)):** Ejecutadas **179 operaciones** en 1 batch:
  - 7/7 campañas con `ownerId: "uo8s4kCGgrZJwXETFtTGThFAATE2"`, `coordinators: []`, `visibility: "public"` donde faltaba y `participants` consistente.
  - 25/25 semillas con `totalQuantity`, `remainingQuantity` y `userAssignments: []` sin alterar datos existentes.
  - 147/420 logs reconciliados sincronizando `userId` y `userName: "Rubén Martínez Candela"` con `ownerId` a partir de las reclamaciones aprobadas.
  - Segunda pasada `--dry-run` verificada con `0` operaciones pendientes.
- **Despliegue de Reglas (`firebase-admin` SecurityRules):** Desplegadas [firestore.rules](file:///home/ruben/dev/sembrador-arba-elx/firestore.rules) (ruleset `eaee2c8d-ff9a-4da3-a862-41279e7d1783`) y [storage.rules](file:///home/ruben/dev/sembrador-arba-elx/storage.rules) (ruleset `be7ec24f-db84-4d9a-9db0-7a398858921f`) sobre `arba-elx-siembra`.
- **Integración en `main`:** Fusionada `feature/user-management-identity` sobre `main` y publicada en `origin/main`.

### Verificación
- `npm run test:run`: 7 archivos / 15 tests en verde.
- `npm run build`: build de producción Vite sin errores.

---

## [2026-11-14] — Fase 3 (Parcial): Despliegue Preview y Fix de Pantalla en Blanco en Producción

### Resumen de la Sesión
Se publicó `feature/user-management-identity` en `origin` para activar el entorno Preview en Vercel. Al abrir la URL Preview se detectó pantalla en blanco (`#root` vacío) y se reprodujo en local con `vite preview` + Chrome headless.

### Causa Raíz y Corrección
- **Chunking circular en [vite.config.js](file:///home/ruben/dev/sembrador-arba-elx/vite.config.js):** `manualChunks` agrupaba todo paquete que contuviera `leaflet` (incluidos `react-leaflet` y `@react-leaflet/core`) en el chunk `leaflet`, separado de `react` (`vendor`), provocando `TypeError: Cannot read properties of undefined (reading 'createContext')` al evaluar el bundle de producción. Se restringió el chunk `leaflet` con `!id.includes('react-leaflet')` para mantener `react-leaflet` y `@react-leaflet/core` junto a `react` en `vendor`.
- **Inicialización defensiva en [src/firebase.js](file:///home/ruben/dev/sembrador-arba-elx/src/firebase.js):** Se envolvió `getMessaging(app)` en un bloque `try / catch` para evitar fallos síncronos en navegadores o contextos sin soporte de Push/FCM.

### Verificación
- `npm run test:run`: 7 ficheros, 15 tests en verde.
- `npm run build` + verificación en navegador headless sobre `vite preview`: `0` errores de página (`PAGEERROR_COUNT: 0`) y render completo de la interfaz (`ROOT_HTML_LEN: 8811`).

---

## [2026-11-14] — Fase 2: Estabilización, Compatibilidad Legacy, Reglas Firestore y Tests

### Resumen de la Sesión
Se completó el Paso 2 del plan de integración sobre `feature/user-management-identity`, resolviendo todos los crashes en tiempo de ejecución, aislando correctamente la sesión anónima de invitados, unificando la atribución `ownerId` / `userId` para datos reclamados y legacy, endureciendo `firestore.rules` (vía `firestore-rules-author`) y actualizando la suite de tests.

### Cambios Implementados
- **Autenticación y Enrutamiento (`src/App.jsx`):** Importados `sendEmailVerification` y `deleteDoc`; añadidos estados `verificationMessage`/`verificationError` y banner de error en Email Verification Gate; evitada la creación de perfiles `/users/{uid}`, lectura de `/admins` y solicitud de notificaciones Push para sesiones anónimas (`u.isAnonymous`); restauradas rutas `?migrate=photos` y `?diagnostic=true`; mejorado el flujo `?join=` con persistencia en `sessionStorage` (`pendingJoinCampaignId`), apertura de login para visitantes anónimos y espera hasta completar verificación de email.
- **Retrocompatibilidad y Gestión (`CampaignDashboard.jsx`, `CampaignManager.jsx`):** Diferenciados visitantes anónimos frente a usuarios reales (`isRealUser = user && !user.isAnonymous`); añadidos `coordinators` y `isSuperAdmin` en permisos de gestión (`canManage`, `toggleCoordinator`, `handleDeleteCampaign`); resuelto crash de `MapPin` y añadido `handleSort` en `CampaignManager.jsx`; eliminada cláusula `orderBy` en `qLogs` para evitar requerir índice compuesto; soportado `seed.totalQuantity ?? seed.quantity ?? 0` y atribución `log.ownerId || log.userId`.
- **Unificación `ownerId` / `userId` (`SuperAdminDashboard.jsx`, `ClaimRecordsView.jsx`, `SowerView.jsx`):** `SuperAdminDashboard` ahora actualiza `{ ownerId: userId, userId: userId, userName }` tanto al aprobar reclamaciones como en el botón de sincronización; `ClaimRecordsView` filtra huérfanos cliente-side (`!log.ownerId`) para incluir logs sin clave `ownerId`; `SowerView` consulta `or(userId == uid, ownerId == uid)` y guarda `ownerId: userId` en nuevos logs.
- **Social, Mensajería y Firebase (`MessagesView.jsx`, `ChatWindow.jsx`, `firebase.json`, `firestore.rules`):** Consultas de mensajes filtradas por `or(senderId == uid, receiverId == uid)` con ordenación en memoria en `ChatWindow.jsx`; eliminada clave `"bucket"` en `firebase.json`. Reglas en `firestore.rules` actualizadas mediante `firestore-rules-author`: `allow read: if isSignedIn()` en `/users`, bloqueo de escrituras anónimas en rutas de usuario real, `isValidSelfJoin` para enlaces `?join=`, separación de reglas `seeds`/`groups`/`logs` con guardas `request.resource != null` en `delete`, `holeCount <= 1000`, validación estricta de esquemas y soporte `ownerId` + legacy sin `ownerId`.
- **Tests (`vitest`):** Eliminado el test obsoleto `src/components/CoordinatorView.test.jsx`; actualizados `src/App.test.jsx` y `src/components/SowerView.test.jsx`; creado `src/components/CampaignManager.test.jsx`.

### Próximos Pasos
- Ejecutar **Fase 3** del `ROADMAP.md`: hacer push de `feature/user-management-identity` a `origin`, validar el entorno Preview en Vercel, autorizar el dominio Preview en Firebase Authentication y completar pruebas funcionales end-to-end antes de tocar `main` o desplegar reglas.

---

## [2026-11-14] — Fase 1: Saneamiento de Ramas Git y Sistema de Memoria Persistente

### Resumen de la Sesión
Se ejecutó el Paso 1 del plan aprobado sobre `feature/user-management-identity` tras confirmar mantener el nombre de la rama, versionar `doc/datos_jornada_hFoDWjxbdbCzFj9rQRh1.csv` y utilizar el UID `uo8s4kCGgrZJwXETFtTGThFAATE2` como propietario por defecto en la futura migración.

### Cambios Implementados
- **Saneamiento Git:** Se actualizó `main` local (`781ead3` → `91b0f14`), se integró `TODO.md` en `feature/user-management-identity` mediante merge limpio sin conflictos y se eliminaron 14 ramas locales y 12 ramas remotas ya integradas en `main`.
- **Limpieza:** Se eliminó `firebase-debug.log` y el archivo huérfano `src/components/CampaignSelector.jsx`. Se versionó `doc/datos_jornada_hFoDWjxbdbCzFj9rQRh1.csv`.
- **Memoria Persistente:** Creados `GEMINI.md`, `docs/proyecto/ARQUITECTURA.md`, `docs/proyecto/ESTADO_ACTUAL.md`, `docs/proyecto/ROADMAP.md`, `docs/proyecto/BITACORA.md` y `.agents/workflows/cerrar-sesion.md`.

### Próximos Pasos
- Abordar la **Fase 2** del `ROADMAP.md` (corrección de bugs críticos, compatibilidad `ownerId`/`userId`, actualización de `firestore.rules` y suite de tests).

---

## [2026-11-14] — Auditoría Inicial de Ramas, Código y Compatibilidad Firebase

### Resumen de la Sesión
Se realizó una auditoría completa en modo lectura del historial de Git y del código fuente comparando `main` (`781ead3` / `origin/main` `91b0f14`) frente a `feature/user-management-identity` (`6800913` + cambios locales).

### Hallazgos Principales
1. **Ramas de Git:**
   - Se identificaron 14 ramas locales y 12 ramas remotas 100 % fusionadas en `main`, listas para eliminarse sin pérdida de historial.
   - `origin/main` solo contiene 1 commit adicional (`91b0f14`, añade `TODO.md`), por lo que no existen conflictos de código con `feature/user-management-identity`.
2. **Estado del Código en `feature/user-management-identity`:**
   - Se detectaron crashes por referencias no declaradas en `src/App.jsx` (`message`, `setMessage`, `setError`, `sendEmailVerification` en Email Verification Gate; `deleteDoc` en `handleSocialAction`) y en `src/components/CampaignManager.jsx` (`MapPin` no importado y `handleSort` no definido).
   - Se detectó que el login anónimo silencioso (`signInAnonymously`) dispara la creación de perfiles en `/users/{uid}` y bloquea botones en `CampaignDashboard.jsx` al evaluarse `user` como truthy.
3. **Compatibilidad de Datos y Reglas en Firebase:**
   - Descubierta discrepancia crítica entre `ClaimRecordsView`/`SuperAdminDashboard` (que usan `ownerId`) y `SowerView`/`CampaignDashboard`/`CampaignManager`/`firestore.rules` (que usan `userId`). Se definió la estrategia de unificación y migración idempotente.
   - Revisadas `firestore.rules` y `storage.rules`, identificando bloqueos en `SocialView`, `MessagesView`, `ChatWindow`, enlaces de invitación `?join=` y borrado de documentos en subcolecciones.

### Próximos Pasos
- Ejecutar limpieza de ramas, implantar los archivos de memoria persistente y abordar la Fase 2 del `ROADMAP.md`.
