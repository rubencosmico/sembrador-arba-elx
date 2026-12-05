# Geolocalización GNSS RTK Centimétrica, Redes NTRIP Gratuitas (ERVA/IGN), Seeder Stick DIY y Patrones QField

**Origen:** Cuaderno NotebookLM *"Semillistas programa S2S-nv3: Semillas y Seguimiento, dinámicas de Reforestación en Campo"* (54 fuentes técnicas, científicas y cartográficas: Informe de Deep Research 2026, Bene & Tomaštík *Geomatics* MDPI 2026, Robustelli et al. *Sensors* 2023, IGN SPTR, ICV ERVA, ArduSimple, Emlid, u-blox y documentación oficial de QField).

> [!IMPORTANT]
> **Por qué es crítico para `sembrador-arba-elx`:** El GPS autónomo de un smartphone tiene un error típico de **±5–10 m** (confirmado en campo en Nv3 S2), lo que impide relocalizar plántulas de 3–5 cm entre herbáceas. Un módulo **RTK low-cost (~170–450 €)** conectado a las **redes públicas gratuitas ERVA (Comunitat Valenciana) o IGN** reduce el error a **1–2 cm a cielo abierto** y **7–18 cm bajo dosel arbóreo**, y puede alimentar directamente nuestra PWA actual vía *Android Mock Locations* sin reescribir la app.

---

## 1. Comparativa de Hardware GNSS RTK Low-Cost y Rendimiento Bajo Dosel

| Módulo / Placa | Bandas y Constelaciones | Precisión Cielo Abierto | Precisión Bajo Dosel (Bene & Tomaštík, 2026) | Precio orientativo | Frecuencia |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **u-blox ZED-F9P** *(módulo / C099-F9P)* | L1, L2, E5b, B2I · GPS, GLO, GAL, BDS, QZSS | **RTK ±1 cm** · Autónomo ±1,5 m · SBAS ±0,9 m | **Con hoja:** `0,17–0,18 m` · **Sin hoja:** **`≈ 0,07 m`** (-58 %) · Error área `< 2 %` | Módulo `150–220 €` · Placa `189–230 €` | 1–10 Hz *(máx. 20 Hz)* |
| **ArduSimple simpleRTK2B Budget** *(ZED-F9P)* | Shield Arduino UNO (`69×53 mm`, `19,5 g`), líneas base hasta 35 km | **RTK ±1 cm** · Autónomo 1,5 m · SBAS 0,9 m | Idéntico a ZED-F9P (`0,07–0,18 m`) | Placa `172 €` · Kit antena `211 €` · **Rover completo BLE+caja ≈ `450 €`** | 1–10 Hz |
| **7Semi ZED-F9P** *(SMA Modem)* | L1/L2 Dual-band · SMA, Qwiic, USB-C · PPP-RTK | **RTK ≈ 1 cm** | Análogo a ZED-F9P (`< 0,20 m`) | `≈ 130–160 €` *(sin tasas)* | Hasta 20 Hz |
| **Septentrio mosaic-X5** *(simpleRTK3B Pro)* | L1, L2, L5 · Todas constelaciones | **RTK `0,7 cm`** · Autónomo `< 1,2 m` | Inmunidad avanzada contra multicamino (`AIM+`) bajo dosel cerrado | Placa `569 €` · CORS `≈ 600 €` | Hasta 100 Hz |
| **Emlid Reach RX / RS3** *(comercial)* | RX: L1/L2 bolsillo · RS3: L1/L2/L5 + IMU inclinación | **RTK ≈ 1 cm** *(field-ready)* | Subdecimétrica alta | RX `1.600–1.800 €` · RS3 `2.500–3.000 €` | 5–10 Hz |
| *Referencia negativa: u-blox MAX-M10S (monobanda)* | L1 autónomo sin corrección (`~50 €`) | ±1,5–2,5 m | **Con hoja: `1,5–3,0 m`** *(picos `> 5 m`, error área `14,7 %`)* · Sin hoja: `0,8–0,9 m` | `~50 €` | — |

**Conclusión empírica (Bene & Tomaštík, 2026):** Los receptores monobanda o GPS de smartphone quedan descartados para monitoreo individualizado a nivel de golpe sin baliza física; en cambio, un `ZED-F9P + RTK` ofrece precisión subdecimétrica/decimétrica incluso bajo copa.

---

## 2. Acceso Gratuito a Redes NTRIP Oficiales (Comunitat Valenciana y España)

Ambos servicios son públicos, gratuitos y entregan coordenadas en el marco oficial **ETRS89 (ETRF2000, época 2008.5)**:

| Parámetro | Red **ERVA** (Comunitat Valenciana — preferente en Elche) | Red **IGN SPTR** (Nacional — respaldo) |
| :--- | :--- | :--- |
| **Organismo** | Institut Cartogràfic Valencià (ICV) | Instituto Geográfico Nacional (IGN) |
| **Host / Caster NTRIP** | `icv.gva.es` | `ergnss-tr.ign.es` |
| **IP alternativa** | `193.145.206.181` | `192.148.213.42` |
| **Puerto NTRIP** | `2101` | `2101` (Red) / `2102` (Base simple) |
| **Formato** | `RTCM 3.2 (MSM)` / `RTCM 3.1` | `RTCM 3.2 MSM4 (1074, 1084, 1094, 1124)` |
| **Mountpoints recomendados** | **`ERVA_VRS`** (red virtual multiconstelación) o asignación automática por cercanía | **`VRS3M`** (Red Virtual multiconstelación — recomendado), **`CERCANA3M`** (base física más cercana), `MAC3M`/`FKP3M` |
| **Portal de alta gratuita** | `https://icv.gva.es/es/web/icv-erva/altes-en-rtk` *(Nombre, DNI/CIF, email, móvil y justificación técnica)* | `https://ergnss.ign.es/gnuserportal/` *(Hasta **10 conexiones simultáneas** por cuenta)* |

---

## 3. Arquitectura de Conexión Smartphone Android ↔ Rover RTK (Compatible con PWA)

1. **Enlace físico/inalámbrico:** Placa `simpleRTK2B` conectada por UART (`38400` o `115200 baudios`) a módulo Bluetooth (`HC-05`, puente BLE XBee o `ODIN-W260`).
2. **Subida (4G/5G → Rover):** Un cliente NTRIP en Android (ej. **Lefebure NTRIP Client**) descarga las correcciones `RTCM 3.2` de `icv.gva.es:2101` (`ERVA_VRS`) y las reenvía por Bluetooth al rover.
3. **Bajada (Rover → App):** El rover calcula `RTK Fix` y envía sentencias **NMEA 0183** (`$GNGGA`, `$GNRMC`, `$GNGST`) al móvil por Bluetooth.
4. **Inyección en `sembrador-arba-elx`:**
   * **Vía inmediata (0 líneas de código extra):** activar **Android Mock Locations (Ubicaciones simuladas)** desde el cliente NTRIP → `navigator.geolocation.watchPosition()` en nuestra PWA recibe directamente coordenadas RTK centimétricas y `coords.accuracy ≈ 0.01–0.05 m`.
   * **Vía avanzada nativa/QField:** conexión directa por socket Bluetooth SPP (soportada nativamente en QField).

---

## 4. Diseño del Palo de Siembra Sensorizado (*Seeder Stick DIY*)

Integra la herramienta ergonómica de siembra con la captura geodésica automática:
* **Antena multibanda (`u-blox ANN-MB-00`)** en la cima con **plano de tierra metálico circular `Ø ≥ 70 mm`** (suprime multicamino por ramas y suelo húmedo).
* **Alineación coaxial estricta:** antena rígidamente alineada en la vertical exacta de la punta penetradora (`offset X/Y = 0`); altura del bastón (ej. `1,20 m`) compensada en software para registrar la cota Z real del suelo.
* **Electrónica en caja IP65:** `simpleRTK2B` + módulo Bluetooth + powerbank 5 V Li-Ion.
* **Disparo manos libres (*Trigger*):** interruptor de fin de carrera o *reed switch* magnético acoplado a la palanca de descarga de semilla que dispara la captura del punto sin tocar la pantalla del móvil.

---

## 5. Patrones de Ingeniería de QField Aplicables a `sembrador-arba-elx`

1. **Modo Replanteo (*Stakeout*) con diana `< 1 m`:** al seleccionar el ID de un golpe antiguo, mostrar rumbo y distancia continua; **al bajar de `1 metro`, conmutar automáticamente a una vista de diana centimétrica** que guía la punta del bastón exactamente sobre la plántula oculta en la hierba.
2. **Validación condicional de calidad GNSS (modo RTK opcional):** permitir activar umbral estricto (`acc ≤ 0,05 m` o `RTK Fix`) para parcelas experimentales de alta precisión, sin bloquear a voluntarios con smartphone estándar.
3. **Promediado de posición (*Averaging*):** capturar ráfaga de **5–10 lecturas durante 3–5 segundos** con el bastón estático en el hoyo y guardar el centroide para reducir ruido bajo matorral o pinos caídos.
4. **Exportación / arquitectura offline:** compatibilidad con **GeoJSON / GeoPackage (`.gpkg`)** y pirámides PNOA offline para trabajo sin cobertura en las sierras de Elche.
