# Curso de Biotecnología de Semillas para la Restauración Forestal Mediterránea (Nivel 1 S2S)

**Fuente:** Lista oficial de Semillistas — *Curso de biotecnología de semillas para la restauración forestal mediterránea (Nv1 de S2S)* (8 sesiones completas, ~17 horas: Sesiones 0 a 7). Impartido por Daniel Calatayud (SeedLab, La Alpujarra) con Patricia Cañas y Sergio.

> [!NOTE]
> Este documento consolida los **protocolos de laboratorio open-source, fundamentos biofísicos y hallazgos técnicos del Nivel 1** que amplían los manuales PDF de 2024 y 2025.

---

## 1. Mapa de Sesiones Nv1 Analizadas

| Sesión | Vídeo | Duración | Bloque y contenido clave |
| :--- | :--- | :--- | :--- |
| **Sesión 0** | [`2g7RNPYuA7U`](https://www.youtube.com/watch?v=2g7RNPYuA7U) | 1h 06m | Filosofía Semillistas (2018), del fracaso de *nendo-dangos* (0 %) a SET, estructura en 3 bloques y red de proyectos sembradores/laboratorios. |
| **Sesión 1** | [`L4DJTGe6Z6w`](https://www.youtube.com/watch?v=L4DJTGe6Z6w) | 2h 26m | Genética (silvestres vs F1/OMG), física de humedad (`PF` vs `PS`), **Regla de Harrington**, tolerancia a desecación (incl. semillas intermedias), taxonomía de latencias y medición en horno 103 °C. |
| **Sesión 2** | [`1D6aqDOVlx8`](https://www.youtube.com/watch?v=1D6aqDOVlx8) | 2h 27m | Curva trifásica FI–FII–FIII, **flotación en salmuera** (*Juniperus*), factores de germinación (Tª, potencial hídrico, O₂, fitocromo R/FR, profundidad, termoperiodos alternos), desinfección y pruebas en Petri/bolsa. |
| **Sesión 3** | [`Hb-MaW5W5_I`](https://www.youtube.com/watch?v=Hb-MaW5W5_I) | 2h 17m | Estadios `G0/G1/G2`, **Hidropriming (control por tiempo)** vs **CMC/TMC (control por potencial hídrico en arena)**, equipo aireado DIY en PVC y comparativa de escarificación. |
| **Sesión 4** | [`tXBd-ZbPsYM`](https://www.youtube.com/watch?v=tXBd-ZbPsYM) | 2h 30m | **Pelleting multicapa y hormigonera peletizadora DIY**, briquetas, *Fluid Drilling*, micrositio/nodrizas/pendiente (debate con Rubén, ARBA Elx), simulaciones *P. halepensis* y pluviómetro IoT. |
| **Sesión 5** | [`-Il_se4mNuc`](https://www.youtube.com/watch?v=-Il_se4mNuc) | 2h 15m | Bloque *Quercus*: curvas de desecación por procedencia, fisiología de hidratación por el hilio (~1 %/día en agua), tabla de pretratamientos y dinámica en campo al sembrar bellota seca. |
| **Sesión 6** | [`_Iy428xy-pI`](https://www.youtube.com/watch?v=_Iy428xy-pI) | 2h 17m | Siembra profunda CSIC-EEZA, fechas límite por altitud (100 m a 1.600 m), errores fatales de almacenamiento, protocolo de microondas con frasco/tapa de silicona y genética de cosecha. |
| **Sesión 7** | [`Duo7Pdw5FIE`](https://www.youtube.com/watch?v=Duo7Pdw5FIE) | 2h 14m | **Endomicorrizas vs ectomicorrizas** y protocolo de inóculo nativo, atajo de medición por categoría modal de color, siembra horizontal sin pisar, control real de predación (jabalíes y ratones). |

---

## 2. Fundamentos Biofísicos y Reglas de Laboratorio (Ampliación a los PDF)

### 2.1. Regla de Harrington y conservación
* **Regla de Harrington (Sesión 1):**
  * Cada **-1 % de humedad** en almacenamiento **duplica la vida útil** (bajar de 10 % a 5 % = **×32** longevidad).
  * Cada **-5 °C de temperatura** **duplica la vida útil**.
  * Ejemplo cuantitativo (cebolla, Sesión 2): caer del 90 % al 50 % de germinación tarda **3 años a 15 °C vs 0,5 años a 30 °C**, y **3 años al 6,5 % MC vs 0,5 años al 12 % MC**.
* **Prohibido vacío absoluto (Sesión 1):** las semillas secas siguen respirando; el vacío absoluto las mata. Usar botes de vidrio o envases PE/PP herméticos (nunca sobres de papel, que reabsorben humedad ambiental).
* **Error de la pared trasera de la nevera en bellotas (Sesión 1):** el contacto con la placa trasera baja a **-1 / -2 °C** → congela y ennegrece el embrión, aunque el endospermo siga blanco y **la bellota supere el test de flotación**.
* **Error de rehidratar para re-almacenar (Sesión 6):** en *Quercus ilex* mata las semillas; en cambio ***Q. pyrenaica* y *Q. faginea* sí toleran rehidratación** antes de volver a almacenar.
* **Truco de noche post-cosecha (Sesiones 1 y 6):** guardar bellotas la noche previa a la limpieza a ~17 °C en **saco de papel cubierto parcialmente con plástico sin cerrar** → pierde solo **0,3 %/noche** sin fermentar (vs 1,5 %/día extendidas o fermentación en bolsa cerrada a 20 °C).

### 2.2. Factores fisiológicos que modifica el Priming (Sesión 2)
* **Potencial hídrico (suelo seco):** capacidad de campo `-0,01 MPa` vs marchitez permanente `-1,5 MPa` (trigo en suelo seco: ~20 % sin priming vs **~100 % con priming**).
* **Oxígeno (suelos arcillosos / pellets):** suelo arenoso ~20–21 % O₂ vs arcilloso ~10–15 % O₂ (zanahoria: **0 % al 5 % O₂ sin priming** vs germina ya al **3 % O₂** y logra **70 % al 10 % O₂ con priming**).
* **Luz y fitocromo (R/FR reversible):** bajo dosel y bajo tierra predomina el infrarrojo (IR), que inhibe germinación en especies fotoblásticas (lechuga: roja 98 % → IR 54 % → roja 100 %).
* **Termoperiodos alternos:** especies como *Crataegus monogyna* pasan de **60 % a 20 °C constante** a **90 % a 3/25 °C alternas**.
* **Control por potencial hídrico en CMC/TMC (Sesiones 3 y 4):** en arena pura, `0 MPa ≈ 10 % PS`, `-0,5 MPa ≈ 3 % PS` y **`-1,5 MPa ≈ 1 % PS` (1 ml agua / 100 g arena)** — umbral que detiene todas las semillas al final de Fase II sin permitir Fase III.
* **Separación por densidad en salmuera (Sesión 2):** para especies con altísimo % de semilla vana donde el agua dulce no separa bien (ej. ***Juniperus oxycedrus***, 75–80 % vacías), despulpar con batidora + lejía y separar en **salmuera saturada (densidad 1,20–1,25)**.

---

## 3. Equipamiento Open-Source DIY del SeedLab (Sesiones 1, 3, 4 y 6)

1. **Horno de precisión DIY (Sesión 1):** horno doméstico modificado con Arduino para estabilizar **103 °C / 17 h** (nunca 120–130 °C, que volatiliza aceites/lípidos).
2. **Protocolo microondas con frasco y tapa de silicona (Sesión 6):** cortar bellotas dentro de frasco de vidrio → calentar **destapado a potencia baja** (ciclos 4 min → 1 min → 30 s/10 s) → **cerrar la tapa de silicona al sacar** para enfriar sin reabsorber humedad ni generar convección en báscula → pesar. *(Posteriormente refinado en EURENI 2026 con método "donut" y 2 platos alternos).*
3. **Cámara de germinación DIY (Sesión 3):** frigorífico doméstico + Arduino + resistencia calefactora + ventiladores (temperaturas constantes o alternas).
4. **Hidropriming aireado DIY (Sesión 3):** tubos PVC verticales + difusores + bomba de pecera (4 salidas × 4 L/min) dentro de nevera modificada → **~2 kg semilla/lote**.
5. **Hormigonera peletizadora DIY (Sesión 4):** hormigonera estándar + barreño rotatorio + sinfín dosificador de polvo (**< 300 µm obligatorio**) + **electroválvula controlada por Arduino/ESP desde el móvil** (pulsos de ~50 ms) + bomba de presión de autocaravana. Rendimiento: **~50.000 semillas en 2 h**.
   * **Aglutinante:** **goma arábiga al 2–4 %** en agua de baja mineralización (alternativas: PVA, harina, mandioca).
   * **Pellet multicapa según suelo receptor:** *film coating* arcilla + capa intermedia de **perlita** (suelo arcilloso → aireación) o **fibra de coco** (suelo arenoso → retención hídrica) + fina capa exterior de arcilla. **No usar polímero hidroabsorbente en pellet** (hincha y ahoga la semilla por falta de O₂).
6. **Pluviómetro IoT DIY (Sesión 4):** Arduino + pluviómetro basculante + módulo SIM para saber en remoto cuándo pulsar el "botón rojo".

---

## 4. Protocolo de Micorrizas Nativas y Control de Predación (Sesión 7)

### 4.1. Inóculo de endomicorrizas locales (críticas en el 1.er verano)
* **Endomicorrizas** (*Glomus*, esporulan bajo tierra): decisivas para superar el **1.er verano** en encinas y arbustos.
* **Ectomicorrizas** (setas tipo *Suillus* en pinos, dispersión aérea): más relevantes a partir de años posteriores.
* **Extracción práctica:** recoger los **10 primeros cm de suelo** junto a la base de ejemplares vigorosos de pioneras locales resistentes (esparto, romero, jara) en zonas semidegradadas similares → cribar → mezclar varios puntos para máxima diversidad → aplicar en contacto directo con la semilla (sustrato del golpe o *film coating*). Alternativa: **cultivos trampa** en maceta (veza, avena, alfalfa → cortar/matar planta para forzar esporulación).

### 4.2. Reglas de oro en campo y predación (*Quercus* y ortodoxas)
* **Siembra de bellotas:** **siempre horizontal**; con bellotas hidratadas al 44 % sembrar a **4 cm con tierra suelta SIN pisar** (evitar anoxia; solo 6 cm pisada en siembra tradicional seca).
* **Tasa de infiltración límite a capacidad de campo (Sesión 4):** `9 L/h` arenoso, `5 L/h` franco-arenoso, `2 L/h` franco-arcilloso.
* **Ladera norte y pendiente (debate con Rubén, ARBA Elx, Sesión 4):** la parte alta de la nodriza actúa como "parteaguas" (menor erosión que caras E/O ante lluvias fuertes tipo 350 L).
* **Ventana post-incendio (Sesión 7):** **2 temporadas libres** de ratones/jabalíes; en la 2.ª primavera la floración masiva dispara la población de ratones en el **3.er invierno**.
* **Protector de ratones con alas:** diámetro del agujero superior **estricto de 1 cm** (con **1,5 cm** ya entran ratones pequeños).
* **Simulación *Pinus halepensis* a 5/15 °C (enero, ladera N, borde E, suelo franco, Sesión 4):**
  * Lluvia corta (2 d, 50+50 L): pellet superficial `0 %` vs enterrado 1 cm **`~50 %` con priming** / `0 %` control.
  * Lluvia larga (2 semanas): pellet superficial `~50 %` priming / `0 %` control vs enterrado 1 cm **`~90 %` con priming** / `~35 %` control.
