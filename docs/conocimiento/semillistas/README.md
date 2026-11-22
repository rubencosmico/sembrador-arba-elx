# Base de Conocimiento — Metodologías de Siembra Directa (Colaboración Semillistas × ARBA Elx)

Esta base de conocimiento centraliza la evidencia científica, los protocolos de laboratorio (*Seed Enhancement Technologies*) y la experiencia real de campo generados por la **Asociación Semillistas** (proyecto *SeedToSeed — S2S* y programa *EURENI*), con el objetivo de guiar las jornadas de restauración de **ARBA Elx** y orientar la evolución técnica de la aplicación **`sembrador-arba-elx`**.

> **Licencia de las fuentes originales:** Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0) — Asociación Semillistas (`semillistas.es`).

---

## 1. Índice de Documentos de la Base de Conocimiento

### Metodología científica, laboratorio y campo
1. **[`01_fisiologia_humedad_y_priming.md`](metodologia/01_fisiologia_humedad_y_priming.md)**
   Fases FI–FII–FIII, cálculo `%mcfw` vs `%mcdw`, almacenamiento de ortodoxas, mejora de lote, escarificación, Hidropriming (HP), Solid Matrix Priming (SMP/CMC), hallazgo sobre choque térmico en pregerminación y protocolo SeedLab.
2. **[`02_protocolo_quercus_bellotas.md`](metodologia/02_protocolo_quercus_bellotas.md)**
   Fisiología recalcitrante de bellotas, curva de desecación (< 40 %mcfw letal), cosecha y clasificación por maduración, método rápido de microondas, almacenamiento óptimo (1–4 °C, 40–42 %mcfw), tabla de pregerminados, ventana de lluvia (~100 mm), facilitación/nodrizas, predación (ratones y jabalís) y micorrizas locales.
3. **[`03_tutorizacion_campo_y_arba_elx_nv3.md`](metodologia/03_tutorizacion_campo_y_arba_elx_nv3.md)**
   Síntesis del **Nivel 3 (Tutorización)** con participación directa de **ARBA Elx** y **WWF Málaga**: ventanas hídricas en arenoso, luz primaveral vs sombra estival, marcaje físico (`AA-MM-T-NNN` y conos textiles) vs GPS, reactor casero de hidropriming en PVC, escaldado calibrado de algarrobo, especies elegidas de Redován (*Periploca angustifolia* y *Withania frutescens*) y tabla de diagnóstico de fallos reales.
4. **[`04_transferencia_metodologica_y_clima_nv2.md`](metodologia/04_transferencia_metodologica_y_clima_nv2.md)**
   Síntesis del **Nivel 2 (Transferencia Metodológica)**: caracterización climática e hídrica del **Barranco de Barbasena (Elche)** vs Sierra de Mijas, modelo horario de infiltración y escorrentía (`5 L/h` / `2 L/h`), flujo operativo "Botón Rojo", herramientas de siembra/laboreo (pico 1,5 kg, taladro con broca sinfín 32 mm, siembra rasa), especies "superheroínas" y vías de financiación (Nv2 S6).
5. **[`05_novedades_eureni_2026.md`](metodologia/05_novedades_eureni_2026.md)**
   Actualizaciones metodológicas más recientes (**2026**) del programa internacional **EURENI** (Sicilia y Bélgica): almacenamiento en **cajas rígidas herméticas**, protocolo microondas 2026 ("sin papel + donut + 2 platos"), cosecha estrictamente separada por árbol madre, maduración artificial de bellotas verdes, estrategia de riesgo mixto y choque térmico en pregerminación.
6. **[`06_biotecnologia_semillas_nv1.md`](metodologia/06_biotecnologia_semillas_nv1.md)**
   Síntesis del **Nivel 1 (Biotecnología de Semillas)**: Regla de Harrington, potencial hídrico/O₂/fitocromo, equipamiento open-source DIY (horno Arduino, cámara de germinación, hormigonera peletizadora ~50.000 semillas/2 h), separación en salmuera (*Juniperus*), inóculo de endomicorrizas nativas y control de predación.

### Catálogo de especies
7. **[`fichas_tecnicas_semillistas.md`](especies/fichas_tecnicas_semillistas.md)**
   Tabla maestra comparativa de laboratorio para las **10 especies estudiadas en SeedLab** + ficha de parámetros de campo (profundidad, luz, longevidad) + **especies adicionales** documentadas en los cursos (incluyendo *Anthyllis cytisoides*, *Maytenus senegalensis*, *Periploca angustifolia*, *Withania frutescens*, *Ziziphus lotus*, *Olea europaea var. sylvestris*, *Quercus faginea* y *Q. pyrenaica*).

### Tecnología de campo, GNSS RTK y marcaje sostenible (Paquete 2 — NotebookLM)
8. **[`01_gnss_rtk_erva_ign_y_qfield.md`](../tecnologia_campo/01_gnss_rtk_erva_ign_y_qfield.md)**
   Comparativa de módulos GNSS RTK low-cost (`u-blox ZED-F9P`, `simpleRTK2B`, `mosaic-X5`, `Emlid`), resultados bajo dosel arbóreo (Bene & Tomaštík, 2026), tabla de conexión a redes NTRIP gratuitas **ERVA (ICV)** e **IGN SPTR**, integración Android Mock Locations, *Seeder Stick DIY* y patrones QField (*stakeout*, *averaging*).
9. **[`02_marcaje_biodegradable_nfc_y_economia_circular.md`](../tecnologia_campo/02_marcaje_biodegradable_nfc_y_economia_circular.md)**
   Matriz comparativa de balizas y bridas biodegradables (`BioMarker`, `Prairie Moon`, `Intermas Solanyl`, `HellermannTyton BDG150`, `FibreStrap`), papel semilla QR, transpondedores `NFC NTAG213 IP67` y protocolo de economía circular local (**Fundación Juan Perán – Pikolinos × Filcor × ARBA Elx**).

### Hoja de ruta técnica para la aplicación
10. **[`propuestas_mejora_sembrador_arba_elx.md`](mejoras_app/propuestas_mejora_sembrador_arba_elx.md)**
    Traducción directa de toda la base de conocimiento (Paquetes 1 y 2) en mejoras priorizadas (`P0` / `P1` / `P2` + Pilar RTK/NFC) mapeadas al código y modelo de datos Firestore de `sembrador-arba-elx`.

---

## 2. Catálogo de Fuentes Procesadas

### Paquete 1 — Semillistas (PDFs + 4 listas de YouTube, noviembre 2026)

| # | Tipo | Fuente | Cobertura procesada | Enlace |
| :--- | :--- | :--- | :--- | :--- |
| 1 | PDF (77 pp.) | *Manual de buenas prácticas para proyectos de restauración de Quercus en ambientes mediterráneos* (oct. 2024) | 100 % texto extraído y sintetizado | [Manual_buenas_practicas.pdf](https://semillistas.es/wp-content/uploads/2024/10/Manual_buenas_practicas.pdf) |
| 2 | PDF (99 pp.) | *Mejoramiento de la germinación de semillas de especies forestales mediterráneas* (oct. 2025 / abr. 2026) | 100 % texto extraído y sintetizado | [202603_doc_mejoramiento_germinacion_ligero.pdf](https://semillistas.es/wp-content/uploads/2026/04/202603_doc_mejoramiento_germinacion_ligero.pdf) |
| 3 | YouTube Playlist | *Curso de biotecnología de semillas para la restauración forestal mediterránea* (Nv1 S2S) | **8 / 8 vídeos** (~17 h, Sesiones 0–7) | [Playlist Nv1](https://youtube.com/playlist?list=PLvRp77OoZETDk0bKORDyf6AgtOf8dvQ-8) |
| 4 | YouTube Playlist | *Transferencia Metodológica para proyectos sembradores* (Nv2 S2S) | **6 / 6 vídeos** (~13 h, Sesiones 1–5 + Financiación) | [Playlist Nv2](https://youtube.com/playlist?list=PLvRp77OoZETC5NksUXHqxJsF6IoBliviq) |
| 5 | YouTube Playlist | *Tutorización de siembras experimentales* (Nv3 S2S) | **4 / 4 vídeos** (~7,3 h, Sesiones 1, 2, 3 y 5; S4 no grabada) | [Playlist Nv3](https://youtube.com/playlist?list=PLvRp77OoZETArnKjwwkeLcu_ijJ_RNnNS) |
| 6 | YouTube Playlist | *Transferencia de metodología para proyectos sembradores* (EURENI — en curso) | **7 / 7 vídeos disponibles** (~15 h, L1 S1–S4 y L2 S1–S3; 1 vídeo oculto/no disponible) | [Playlist EURENI](https://youtube.com/playlist?list=PLTLjKJpONgvk) |

### Paquete 2 — NotebookLM Complementario (Tecnología de Campo, RTK y Marcaje, noviembre 2026)

| # | Tipo | Fuente | Cobertura procesada | Enlace |
| :--- | :--- | :--- | :--- | :--- |
| 7 | NotebookLM (54 fuentes) | *Semillistas programa S2S-nv3: Semillas y Seguimiento, dinámicas de Reforestación en Campo* | **52 fuentes complementarias** extraídas (GNSS RTK, ERVA/IGN, QField, marcaje biodegradable/NFC, Pikolinos/Filcor, Protocolo Elche); **2 fuentes deduplicadas** ya cubiertas en Paquete 1 (`Manual_buenas_practicas.pdf` y `transcripcion_sesion_1.txt`). Registrado en la biblioteca de `notebooklm-skill` como `semillistas-s2s-nv3-+-gnss-rtk-y-marcaje-biodegradable`. | [NotebookLM S2S-nv3](https://notebook.google.com/notebook/c5b3bee0-2380-46c2-b5fc-ed11520ec8b4) |

**Total Paquete 1:** 2 manuales técnicos (176 páginas) + 25 sesiones grabadas (~52 horas de contenido técnico y tutorización en campo).

---

## 3. Cómo Ampliar esta Base de Conocimiento en Futuros Paquetes

1. **Nuevas sesiones de EURENI o Nv3:** actualizar [`05_novedades_eureni_2026.md`](metodologia/05_novedades_eureni_2026.md) o [`03_tutorizacion_campo_y_arba_elx_nv3.md`](metodologia/03_tutorizacion_campo_y_arba_elx_nv3.md) y registrar los nuevos IDs de vídeo en la tabla de fuentes.
2. **Nuevas especies estudiadas por Semillistas o ARBA Elx** (p. ej. resultados de laboratorio de *Periploca angustifolia*, *Withania frutescens* o ensayos de *Ziziphus lotus*): añadir una fila/ficha en [`fichas_tecnicas_semillistas.md`](especies/fichas_tecnicas_semillistas.md) y sincronizar con `src/utils/seedProtocolsCatalog.js`.
3. **Artículos científicos o manuales de otras entidades** (ARBA, UGR, IFAPA, EEZA-CSIC): crear subcarpetas hermanas dentro de `docs/conocimiento/` (p. ej. `docs/conocimiento/literatura_cientifica/`) referenciadas desde este índice.
