# Propuestas de Mejora para `sembrador-arba-elx` Basadas en la Base de Conocimiento Semillistas

Este documento traduce el conocimiento científico y de campo recopilado de **Semillistas** (2 manuales PDF + 25 sesiones de Nv1, Nv2, Nv3 y EURENI 2026) —incluyendo el feedback real que **Rubén, Aarón, Olivier y Dani** expresaron sobre nuestra propia app en las sesiones de tutorización (Nv3 S2–S3)— en mejoras concretas mapeadas al código y modelo de datos actual de [`sembrador-arba-elx`](file:///home/ruben/dev/sembrador-arba-elx/docs/proyecto/ARQUITECTURA.md).

> [!CAUTION]
> Recordatorio de [`GEMINI.md`](file:///home/ruben/dev/sembrador-arba-elx/GEMINI.md): cualquier evolución futura que toque `seeds`, `logs`, `checkups` o `seedProtocols` en Firestore debe ser **100 % aditiva y retrocompatible** con los datos históricos en producción, y cualquier cambio en `firestore.rules` debe validarse respetando el límite de 1.000 expresiones AST.

---

## 1. Brechas Reales Detectadas en Campo (Feedback Directo Nv2 + Nv3)

1. **Error GPS (±5–10 m) sin puente a código físico:** en pasto de 0,5–1 m es imposible relocalizar una plántula de 3 cm solo con el GPS o revisando fotos una a una en el móvil (Nv3 S2).
2. **Faltan variables explicativas clave de supervivencia:** el formulario actual (`SowingForm.jsx` / `CheckupFormModal.jsx`) no distingue `% insolación primavera vs verano`, `Sur con techo de nodriza`, `densidad de herbáceas`, `vigor (normal vs espigado)`, `escarda primaveral`, `profundidad exacta` ni `perfil de sembrador (formado vs voluntario)`.
3. **Catálogo `Open Seed Lab` desactualizado respecto a los ensayos reales de Semillistas:**
   - Hay discrepancias concretas que conviene corregir ya (ej. `Rhamnus lycioides` tiene FI de 3–5 h y no necesita 48 h de remojo ni 30 d de frío; `Tetraclinis articulata` tiene mejora por flotación a 24 h + HP 2,5 d y aviso de almacenamiento hermético seco; `Quercus ilex` admite remojo hasta 4,5 d y almacenamiento en cajas rígidas herméticas; `Ceratonia siliqua` incluye escaldado calibrado `150 ml / 30 semillas` y alerta de muerte si se seca en `G0`).
   - Faltan especies prioritarias del programa ARBA Elx + Semillistas (*Anthyllis cytisoides*, *Retama sphaerocarpa*, *Genista umbellata*, *Rhamnus alaternus*, *Pinus nigra salzmannii*, *Maytenus senegalensis*, *Periploca angustifolia*, *Withania frutescens*).
4. **Cálculo de supervivencia mezclado (`monitoringUtils.js`):** actualmente calcula una única tasa `aliveLogs / reviewedLogs`; Semillistas exige separar estrictamente **`% Emergencia`** (T1 / sembradas), **`Supervivencia 1`** (T2 / sembradas) y **`Supervivencia 2`** (T2 / vivas T1, la métrica clave cuando no se controló el n.º exacto de semillas).
5. **Meteorología (`Open-Meteo` en `monitoringUtils.js`) sin balance horario de infiltración:** actualmente suma lluvia diaria total (`precipitation_sum`), lo que cuenta como útil una lluvia torrencial de 80 mm/h en septiembre que en realidad se va por escorrentía y evaporación.

---

## 2. Roadmap Priorizado de Mejoras para la Aplicación

### Prioridad P0 — Alto impacto inmediato y bajo coste (sin romper esquema Firestore)

#### P0.1. Enriquecer y corregir `src/utils/seedProtocolsCatalog.js` (*Open Seed Lab*)
* **Corregir las 6 especies existentes** con los datos experimentales validados de Semillistas (2024–2026):
  * `Quercus ilex`: añadir rango `%mcfw` (almacén `39–41 %`, germinación `44 %`, umbral letal `< 40 %`), cajas herméticas 2026, remojo hasta `4,5 d` (4 °C / 16 °C), profundidad `3–4 cm` horizontal sin pisar y evitar cistáceas como nodriza.
  * `Tetraclinis articulata`: flotación a `24 h` RA (92 % hundidas vs 17 % flotantes) + HP `2,5 d` + secado 8 h a la sombra antes de nevera (evita caída del 90 % al 43 %) + identificación visual (**5 acículas cotiledonares** vs > 6–8 en *P. halepensis*) + alerta de luz primaveral.
  * `Rhamnus lycioides`: corregir protocolo a mejora por flotación `10 h` + FI corta (`3–5 h`, no remojar 48 h) + SMP `14 d` (`TMC 28,5 %`) + no pregerminar a 20 °C.
  * `Pistacia lentiscus`: mejora `0 h` / `0–2,5 h`, SMP `19 d` (`TMC 29 %`), **no pregerminar a 20 °C**, longevidad corta del lote mejorado (< 1 año).
  * `Pinus halepensis`: SMP a `15 °C` (`32 d`, `TMC 24 %`), advertencia de choque térmico en `5/15 °C` al pregerminar a 20 °C, desinfección contra *Fusarium*.
  * `Ceratonia siliqua`: escaldado casero calibrado (`150 ml` agua hirviendo / `30 semillas` en tarro templado tapado; `> 20 s` hirviendo mata 100 %), HP `2 d` RA (alerta fatal: secar `12–24 h` antes de `G0`), ventilador `24 h` al secar, arena al `14–15 %mcdw`.
* **Añadir nuevas fichas verificadas / en estudio:**
  * Con datos completos de laboratorio Semillistas: `Retama sphaerocarpa`, `Genista umbellata`, `Rhamnus alaternus`, `Pinus nigra subsp. salzmannii`, `Quercus faginea`.
  * En línea experimental ARBA Elx (estado `'community'` / en ensayo): `Anthyllis cytisoides` (albaida), `Maytenus senegalensis`, `Periploca angustifolia`, `Withania frutescens`.
* **Nuevos campos opcionales por protocolo:** `sowingDepthCm`, `sunlightPreference` (`pionera_sol_primavera` vs `tolerante_sombra`), `germinationType` (`epigea` / `hipogea`), `storageLongevityMonths`, `primingShelfLifeDays` (`60–90 d`), `cotyledonIdTip` y `referenceMaxSurvivalPct` (ej. 80 % retama, 30 % lentisco).

#### P0.2. Puente GPS ↔ Marcaje Físico y Modo Siembra Ágil (`SowingForm.jsx` + `logs`)
* **Código físico estándar Semillistas (`markerCode`):** campo opcional autogenerado con formato `AA-MM-T-NNN` (ej. `26-11-P-014`, donde `P` = Priming, `C` = Control) y color de cono/cinta para escribir en conos de bobina textil (orientados al Norte) o etiquetas de polipropileno.
* **Modo "Subzona / Pino muerto (≤ 1 m²)":** permitir vincular un código físico a `N` golpes en una microzona con aviso si supera 1 m², y registrar la **convención espacial del marcador** a nivel de campaña (ej. *"Cono siempre a la derecha del golpe"*).
* **Micrositio y orientación ampliados:**
  * Añadir opción `Sur con techo` en orientación/posición nodriza y `Pino muerto / Rama caída` + `Siembra rasa` en micrositio/técnica.
  * **Alerta de seguridad en `withSubstrate`:** aviso visible *"No añadir hidrogel/polímero hidratado al sustrato (forma costra dura impenetrable al secar)"*.
* **Profundidad orientativa y perfil de sembrador:** mostrar al elegir especie su profundidad recomendada (ej. `Máx. 1 cm` en aladierno, `2–3 cm` en algarrobo/retama) y registrar `sowerExperience` (`tecnico` vs `voluntario`) para auditar sesgos de profundidad en analítica.
* **Sticky Mode ("1 sembrador = 1 especie/estrategia"):** mantener bloqueada la configuración elegida entre registros consecutivos para alcanzar el benchmark de `1–1,5 golpes/min`.

#### P0.3. Monitoreo Rápido por Código Físico y Métricas Semillistas (`MonitoringRadarView.jsx`, `CheckupFormModal.jsx`, `monitoringUtils.js`)
* **Buscador 1-toque por código físico (`014` → `26-11-P-014`)** en `MonitoringRadarView.jsx`, sin obligar a cargar fotos golpe a golpe en campo.
* **Separar las 3 métricas oficiales en `monitoringUtils.js`:**
  * `% Emergencia (T1)`: `vivas_T1 / semillas_T0` (y `% golpes con emergencia`).
  * `Supervivencia 1 (Global)`: `vivas_T2 / semillas_T0`.
  * `Supervivencia 2 (Estival pura)`: `vivas_T2 / vivas_T1` *(con soporte especial para `Quercus`, donde en T2 `vivas + secas` estima germinación sin exigir T1)*.
* **Nuevos campos opcionales en `checkups`:**
  * `sunlightSpringPct` / `sunlightSummerPct` (0–100 %, selector rápido 0 / 25 / 50 / 75 / 100 %).
  * `weedCompetition` (`0` nula a `3` > 50 cm), `vigor` (`normal`, `espigado_falta_luz`, `debil`), `weeded15cm` (flag para el post-experimento de escarda en abril), y causa `rabbit` (conejo) separada de `herbivory` genérica.
  * **Pre-carga de T1 en T2..T6:** al revisar un golpe en otoño o año 2–6, heredar automáticamente los datos fijos de micrositio/insolación y pedir únicamente el nuevo conteo (`vivas`, `secas`, `medio vivas` en *Quercus*, `daños`).
* **Guía visual offline de cotiledones** accesible desde `CheckupFormModal.jsx` (comenzando por ***Tetraclinis* = 5 acículas** vs ***Pinus halepensis* = > 6–8 acículas** vs *Salsola*; *Retama* vs *Ceratonia*).

---

### Prioridad P1 — Inteligencia Hídrica ("Botón Rojo") y Trazabilidad de Lotes

#### P1.1. Evolución de Open-Meteo a Balance Hídrico Horario + Catas de Suelo (`monitoringUtils.js` + `CampaignDashboard.jsx`)
* Consultar serie **horaria** de precipitación (`hourly=precipitation,temperature_2m`) además de la diaria en Open-Meteo (o importar CSV de **MeteoElx** / data loggers).
* Calcular automáticamente por campaña según `soilTexture` (`arenoso`, `francoarenoso`, `franco`, `francoarcilloso`):
  * **Lluvia efectiva (mm):** truncando cada hora al umbral de escorrentía (`9 / 5 / 2 L/h`).
  * **Penetración estimada del frente húmedo (cm):** aplicando factores `×10 / ×7,5 / ×5 / ×4` por cada `10 mm` efectivos, marcando **alerta roja** si el evento es en septiembre o < 5 mm/día.
  * **Semáforo "Botón Rojo":** verde cuando se supera `40–50 cm` (ortodoxas) o `80–100 cm` (*Quercus*) dentro de la ventana térmica por altitud (`oct–ene` para Elche `100–200 m`), más **cuenta atrás de días post-lluvia** (aviso en suelo arenoso a los `4–5 días` para cambiar a semilla seca o puente de sustrato húmedo).
* **Registro de Catas de Suelo** (subcolección o array ligero en campaña): fecha, profundidad real del frente húmedo (cm), estado de los 2 cm superficiales y foto del corte de azada para calibrar el modelo en el Barranco de Barbasena.

#### P1.2. Trazabilidad de Lotes, Priming y Caducidades (`CampaignManager.jsx` + `seeds`)
* Ampliar `seeds/{seedId}` (campos opcionales retrocompatibles):
  * `lotType`: `'control'` | `'hydropriming'` | `'smp_cmc'` | `'pregerminated'`.
  * `harvestDate`, `motherTreeCount` (objetivo genético ≥ 40–50 pies / > 50 m; en *Quercus* opción por árbol madre individual), `weightTotalG` + `weight50SeedsG` (cálculo automático de semillas disponibles).
  * `storageMoisturePctFW` (`%mcfw`), `containerType` (`caja_hermetica`, `pebd_50um`, `tarro_cristal_silice`), `primingDate`, `pregerminationTempC`.
* **Alertas automáticas de laboratorio/nevera:**
  * Caducidad de priming a los **60 días** (alerta roja > 90 días).
  * Caducidad de almacenamiento en *Tetraclinis* (> 18 meses) y *Quercus ilex* (> 6–8 meses o recordatorio de remedir `%mcfw` a los 1–2 meses en caja hermética).
  * **Alerta de choque térmico (EURENI 2026):** si se configura pregerminación a `20 °C` y la media nocturna/diurna en campo es `5/15 °C`, sugerir bajar a `≤ 15 °C` o evitar pregerminación en especies sensibles (*P. lentiscus*, *R. lycioides*).
  * Checklist obligatorio al abrir bote de nevera: *"Atemperar 1–2 horas cerrado antes de abrir para evitar condensación"*.

---

### Prioridad P2 — Herramientas de Laboratorio, Experimentos A/B y Reportes de Financiación

#### P2.1. Calculadoras Integradas en `SeedLabView.jsx`
* **Calculadora `%MC` (FW semillas vs DW sustratos):** evita mezclar fórmulas; incluye validación de **precisión de báscula vs peso mínimo de muestra** (`0,01 g` → `≥ 20 g`; `0,0001 g` → `≥ 0,2 g`).
* **Asistente guiado de Método Microondas 2026 ("sin papel + donut + 2 platos"):** registra ciclos `4 / 2 / 1 min` hasta peso constante, calcula `PS` y estima horas de secado restantes mediante muestra testigo (`20–40 bellotas`, referencia inicial `0,06 %MC/h`).
* **Estimador de rehidratación de bellotas:** según `%mcfw` actual y Tª (`0,15 %/d` a 4 °C; `0,3 %/d` a 20 °C) recomienda días de remojo o EF a 4 °C para llegar al `44 %mcfw`.

#### P2.2. Modo Experimento Comparativo y Exportación Semillistas (`csvUtils.js`)
* Etiquetar campañas/parcelas como **Experimento A/B** (`Priming vs Control`, `Escarda abril vs Testigo`, `Fecha Nov vs Ene`) con barra de progreso de tamaño muestral mínimo (`N ≥ 50 golpes` por tratamiento y especie).
* **Exportación 1-clic a plantilla Excel/CSV Semillistas:** generar columnas normalizadas por golpe + hoja/cabecera de metadatos de parcela (11 variables de ecosistema Nv2 S5: altitud, orientación, pendiente, tipo de terreno, profundidad de suelo, roca madre, cobertura, costra, presión de fauna, pluviometría efectiva) para compartir directamente en las tutorías S2S.

#### P2.3. Paquete de Evidencias para Subvenciones y Financiación (Nv2 S6)
* Añadir a `campaigns`: `landTenure` (`public` / `private`), `agreementRef`, `volunteerCount`, `volunteerHours`, `areaHa` y cálculo automático de **coste por golpe y por plántula establecida** (más exportación de dossier ligero con fotos georreferenciadas con fecha para Patagonia, Ministerio ODS, Goteo, CES o plataformas de patrocinio).

---

## 3. Pilar Tecnológico Complementario (Cuaderno NotebookLM — GNSS RTK, NFC y Economía Circular)

Integrando el análisis de las 54 fuentes de [`docs/conocimiento/tecnologia_campo/`](../../tecnologia_campo/01_gnss_rtk_erva_ign_y_qfield.md), se añaden tres mejoras de alto impacto técnico para eliminar definitivamente el problema de relocalización en pasto alto:

1. **Soporte nativo para GNSS RTK Centimétrico (ERVA / IGN) sin coste de servidor (`PrecisionMapPicker.jsx` + `SowingForm.jsx`):**
   * **Compatibilidad inmediata vía Android Mock Locations (`Lefebure NTRIP Client` + `simpleRTK2B ZED-F9P` + red gratuita `ERVA_VRS` de `icv.gva.es:2101`):** nuestra app ya consume `watchPosition()`, por lo que solo requiere:
     * Mostrar indicador visual **`RTK FIX (< 5 cm)`** en el semáforo de precisión cuando `coords.accuracy <= 0.05` (y permitir activar opcionalmente un bloqueo de calidad en parcelas experimentales).
     * Añadir botón **"Promediar 5 s"** (*Averaging* de 5–10 lecturas estáticas) para estabilizar lecturas bajo copas de pinos caídos o matorral (`0,07–0,18 m` según Bene & Tomaštík, 2026).
     * Guardar metadatos opcionales en `location`: `gnssSource` (`'smartphone'` | `'rtk_external'`) y `sampleCount`.
2. **Modo Replanteo / Diana `< 1 m` inspirado en QField (`MonitoringRadarView.jsx`):**
   * En el Radar GPS actual, cuando el usuario selecciona un golpe y se aproxima a **menos de 1 metro** (especialmente con receptor RTK), conmutar a una **vista de diana centimétrica** (brújula + vector de rumbo + distancia en `cm`) que guíe hasta el punto exacto bajo la hierba.
3. **Escaneo Web NFC (1 toque) + Catálogo de Marcadores Físicos (`SowingForm.jsx` + `MonitoringRadarView.jsx`):**
   * Registrar en cada golpe opcionalmente `markerType` (`cono_pikolinos_pp`, `biomarker_maiz`, `brida_solanyl`, `cinta_nudos`, `ninguno`), `markerColor`, `markerPlacement` (`clavado` | `colgado_nodriza`) y `nfcTagId`.
   * Integrar **Web NFC API** (soportada en Chrome Android, sin app nativa) para **vincular una pegatina `NTAG213` IP67** adherida al cono de Pikolinos al sembrar y **abrir directamente `CheckupFormModal.jsx` al acercar el móvil (1–3 cm)** durante las revisiones T1/T2, eliminando al 100 % la búsqueda manual y el coste de abrir fotos en campo.
