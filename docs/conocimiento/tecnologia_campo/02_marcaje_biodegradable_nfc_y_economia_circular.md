# Marcaje Físico Residuo Cero, Biodegradable, Digital (NFC/QR) y Economía Circular en Elche

**Origen:** Cuaderno NotebookLM *"Semillistas programa S2S-nv3: Semillas y Seguimiento, dinámicas de Reforestación en Campo"* (Informe de Deep Research 2026, catálogos técnicos de marcadores biodegradables/NFC, nota *"Protocolo de Biotecnología Forestal y Reforestación Estratégica en Elche"* y propuesta *"Fundación Juan Perán – Pikolinos × Filcor × ARBA Elx"*).

---

## 1. Matriz Comparativa de Soluciones de Marcaje en Clima Semiárido (Elche)

En las sierras de Elche la radiación UV extrema destruye cintas de polietileno y cuerdas teñidas en **~4 meses**, mientras que el seguimiento científico exige localizar los golpes durante **5–6 años** incluso bajo pastos de 0,5–1 m.

| Solución / Fabricante | Material / Tecnología | Durabilidad en semiárido | Coste orientativo | Ventajas clave | Limitaciones reales |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Carretubos / Conos textiles (Pikolinos × Filcor)** | **Polipropileno técnico** reutilizado de hilo de aparar calzado (múltiples colores, con orificios) | **5–6+ años** (alta resistencia UV) | **0 €** *(logística inversa sin coste)* | Resiste sol extremo, codificación por color de especie, se clava o se **cuelga en ramas altas** de nodrizas/pinos muertos, cierra ciclo circular local | No biodegradable (requiere recogida al final del ciclo o reutilización en nuevas campañas) |
| **BioMarker** *(Native Plants Unlimited)* | Biocompuesto rígido de **mazorca de maíz + caña de azúcar** | **3–5 años** en suelos áridos *(tinta legible > 21 meses)* | `~0,20 €/ud` al por mayor *(0,99–1,99 $ unit.)* | 100 % biodegradable/compostable, cero microplásticos, aguanta los 2–3 años críticos | Clavado a ras de suelo queda oculto si el pasto supera 30–50 cm; hongos en años muy húmedos |
| **Prairie Moon Markers** | 80 % poliéster biobasado (caña) + 20 % fibra de **cáñamo** | 2–4 temporadas | `0,25–0,45 €/ud` en volumen | Baja huella de carbono, biobasado | Importación EE. UU.; frágil ante pisoteo de ungulados |
| **Bridas Intermas (Solanyl)** | Polímero compostable **Solanyl** (almidón) certificado **TÜV OK Compost en suelo** | 6–18 meses | `0,08–0,15 €/ud` | Biodegradación real en suelo forestal; flexibles (no estrangulan ramas vivas) | Pierde resistencia mecánica con olas de calor/lluvias repetidas; vida corta para seguimiento a 5 años |
| **Bridas HellermannTyton BDG150** *(111-90015)* | **PLA** (ácido poliláctico puro) | 1–2 años en seco | `0,10–0,20 €/ud` | Dentado estándar sin herramientas; sin petroquímicos | El UV cristaliza el PLA y lo vuelve quebradizo; despolimerización total requiere compostaje industrial |
| **Bridas FibreStrap** *(WKK Europe)* | Papel kraft de **celulosa pura** (madera escandinava) | 6–12 meses suspendida *(rápida en suelo)* | `~0,156 €/ud` *(12,49 € / 80 uds, 200 mm)* | -85 % CO₂ y -80 % agua vs nylon; tracción `±110 N` (`IEC 62275`); bordes suaves | Pierde tensión tras ciclos repetidos de lluvia y secado |
| **Papel semilla plantable con QR** *(Rodamon, Etimed Elche, Eco-Card, iGreenGadgets)* | Algodón / pasta reciclada `250–300 g/m²` con semillas viables (> 80 %) | **< 6 meses** *(encoge ~4 % con lluvia)* | `0,10–0,35 €/ud` volumen *(0,59–0,82 € lotes pequeños)* | Residuo cero; ideal para sensibilización y balizado efímero | **No sirve para seguimiento multianual** (el QR se vuelve ilegible con lluvia/sol) |
| **Tags NFC adhesivos IP67 / IP68** *(NXP NTAG213 29 mm, NTAG216, ST25TA)* | Transpondedor pasivo (144–888 bytes), encapsulado estanco | **10–50+ años** retención memoria | `0,18–0,22 €/ud` estándar *(5k+)* · **`0,31–0,89 €/ud` IP67/68** | **Lectura a ciegas en 1 toque (1–3 cm)** sin enfocar cámara, incluso con barro, sombra o maleza; abre URI directo del golpe en la app | Chip/antena metálica no biodegradables → **combinar pegándolos sobre conos reutilizables de Pikolinos** para retirarlos y reprogramarlos |

> [!TIP]
> **Arquitectura híbrida óptima para ARBA Elx:**
> - **Parcelas experimentales (seguimiento 5–6 años):** **Cono textil PP (Pikolinos/Filcor)** rotulado cara Norte + **etiqueta NFC `NTAG213` IP67** adherida (lectura instantánea en `sembrador-arba-elx`, reutilizable campaña tras campaña) + fijación con alambre o brida en altura sobre nodriza/pino muerto.
> - **Zonas protegidas con requisito estricto Residuo Cero (2–3 años):** estaca **BioMarker** (mazorca) o fijación **Intermas Solanyl** (TÜV OK Compost suelo) combinada con geolocalización **GNSS RTK (ERVA)** para prescindir de plástico permanente.

---

## 2. Alianza Local de Economía Circular: Fundación Juan Perán (Pikolinos) × Filcor × ARBA Elx

* **Sinergia industrial local:** **Filcor** (proveedora histórica de hilo de aparar de Pikolinos en Elche) acude **semanalmente** a las instalaciones centrales de Pikolinos; en el viaje de retorno recoge los carretubos/conos vacíos descartados por los talleres de aparado a **coste de transporte cero**, evitando su envío a vertedero.
* **Protocolo operativo en campo con los conos:**
  1. **Codificación cromática estandarizada por especie** (ej. un color fijo de cono por cada especie sembrada).
  2. **Rotulado técnico obligatorio en cara Norte:** escribir con rotulador indeleble código `AA-MM-T-NNN` (año, mes, `P`=Priming/`C`=Control, n.º golpe) orientado siempre al **Norte** para proteger la tinta del sol directo.
  3. **Colocación adaptable:** semienterrado con varilla en suelo despejado, o **colgado por sus orificios** en las ramas altas de pinos muertos/nodrizas cuando el pasto supera 50 cm.
  4. **Permanencia y reutilización:** mantener 5–6 años para medir supervivencia plurianual y luego recuperar/reutilizar.
* **Comunicación y RSC (3 entidades):** relato conjunto de economía circular del calzado ilicitano aplicado a la regeneración de las sierras de Elche (propuesta de nombre conjunto tipo *"Hilos de Vida"* / *"Sembrando Sinergias"*).

---

## 3. Notas Complementarias Específicas de Elche y Vigilancia Tecnológica

* **Escardado / falsa siembra en Elche:** ante la saturación del espacio interarbustivo con pasto de hasta 1 m tras las lluvias otoñales, combinar el escardado perimetral localizado (`15–20 cm` en abril) con el concepto de falsa siembra tras la primera lluvia otoñal.
* **Siembras poliespecíficas en dos estratos:** hoyos compartidos con semilla grande en la base (`2–3 cm`, ej. algarrobo/encina) y pequeña en el estrato superior (`0,5–1 cm`, ej. *Rhamnus*/*Genista*) *(solo en parcelas operativas/islas; en parcelas experimentales mantener monoespecíficas para conteos limpios)*.
* **Control Bío (Líneas Residuo Cero):** referencia de insumos biológicos/micorrizas certificados para suelos protegidos.
* **Vigilancia tecnológica (ACS *Analytical Chemistry*, 2025):** biosensores portátiles flexibles en PLA/acetato de celulosa adheridos a tejidos vegetales para monitorizar estrés hídrico en tiempo real (referencia a medio/largo plazo).
