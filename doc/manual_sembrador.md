# Manual Rápido de Uso — Sembrador ARBA Elx

**Aplicación web (PWA):** https://sembrador-arba-elx.vercel.app

Esta guía resume cómo usar **Sembrador ARBA Elx** desde el móvil para planificar jornadas, registrar golpes de siembra con precisión submétrica sobre ortofoto satélite, hacer seguimiento de supervivencia en campo y consultar protocolos de semillas en **Open Seed Lab**.

---

## 1. Primer Acceso e Instalación en el Móvil

1. Abre **https://sembrador-arba-elx.vercel.app** (o el enlace de invitación `?join=...` que te hayan compartido).
2. Pulsa **Explorar / Iniciar Sesión**:
   * **Recomendado (más rápido):** **Continuar con Google** (acceso en 1 toque).
   * **Alternativa:** Email y contraseña *(requiere abrir el correo de verificación antes de poder entrar)* o enlace mágico (*Magic Link*).
3. **Consejo para campo (instalar como app):** desde el menú del navegador de tu móvil pulsa **«Añadir a pantalla de inicio»** (Chrome/Safari) para abrirla a pantalla completa como una app nativa.

> [!IMPORTANT]
> **Protección de datos reales de campo:** Si entras mediante invitación a una **jornada real** para consultarla, explora el mapa, los gráficos y el historial **sin registrar golpes ni revisiones ficticias**. Para hacer pruebas libres, crea tu propia **Jornada Privada** (Paso 3).

---

## 2. Explorar una Jornada (Panel Principal)

Al entrar en una jornada verás las tarjetas de acción principales y la zona de visualización:
* **Mapa / Lista / Seguimiento:**
  * **Mapa:** muestra todos los golpes sobre **Ortofoto Satélite PNOA (IGN España)** por defecto. Con el selector de capas flotante puedes alternar entre *Satélite PNOA*, *Satélite Esri* y *Mapa callejero OSM*.
  * **Seguimiento en Campo:** abre el **Modo Radar GPS** (ordena los golpes por distancia y rumbo), **Diana Centimétrica QField (`< 1 m`)**, escaneo **Web NFC 1-toque**, **Inteligencia Hídrica ("Botón Rojo")** (balance horario de lluvia efectiva descontando escorrentía y catas del frente húmedo) y la analítica oficial Semillistas.
* **Mi Cuaderno de Campo:** consulta, edita o filtra tus propios registros.
* **Gestionar Jornada** *(si eres creador o coordinador)*: ajustes, lotes de semillas con trazabilidad de *priming*, reparto por sembrador, avance de **Experimento A/B (`N ≥ 50`)**, KPIs de financiación y exportación a **CSV**, **GeoJSON** (QGIS), **Plantilla Semillistas (CSV S2S)** y **Dossier Financiación (Markdown)**.

---

## 3. Crear una Jornada, Lote de Semillas y Asignarte Semillas

Ideal tanto para coordinadores como para crear tu propia **jornada privada de pruebas**:

1. En la pantalla principal, pulsa **Mis Jornadas** (cabecera superior) → **Crear Nueva Jornada de Siembra**, escribe un nombre (p. ej. `Pruebas - TuNombre`) y pulsa **Crear**.
2. Entra en esa jornada desde la lista:
   * **Pestaña `Ajustes`:** si es una jornada de pruebas, pulsa **`MODO PÚBLICO`** para cambiarlo a **`MODO PRIVADO`** *(por defecto todas nacen en modo público)*. Puedes configurar organización, municipio, ecosistema/bioma, **textura de suelo y altitud** *(para el balance hídrico Botón Rojo)*, **Experimento comparativo A/B (`N ≥ 50`)** y metadatos de **tenencia del terreno / convenio / superficie (ha) / voluntariado / presupuesto** para el dossier.
   * **Pestaña `Lotes` → `Nuevo Lote`:**
     1. *(Recomendado)* Elige un **Protocolo Open Seed Lab (Opcional)** para autocompletar especie y tratamiento.
     2. Indica cantidad total (o calcúlala por **peso total + peso de 50 semillas**), procedencia genética, árboles madre y año de cosecha.
     3. Completa la trazabilidad de tratamiento (**Control**, **Hidropriming**, **SMP/CMC** o **Pregerminada**), `%mcfw`, tipo de envase (caja rígida hermética / PEbd) y fecha de priming/siembra: la app avisa automáticamente de **caducidad de priming (60 días)** o riesgo de **choque térmico** en bellotas pregerminadas, y pulsa **`Guardar Semillas`**.
   * **Asignarte semillas (paso obligatorio para poder sembrar):** dentro de la tarjeta del lote recién creado, en **Distribución por Sembrador**, escribe una cantidad (p. ej. `50`) en la casilla junto a tu nombre. *Sin semillas asignadas, el botón `Registrar Siembras` permanece bloqueado.*
   * **Pestaña `Datos`:** revisa el progreso del **Experimento A/B (`N ≥ 50` hoyos Control vs Tratado)**, los KPIs de coste/ha y voluntariado, y descarga en 1 clic la **Plantilla Semillistas (CSV S2S)** o el **Dossier Financiación (.md)**.
3. Vuelve al panel de la jornada: verás activado el botón verde **`Registrar Siembras`**.

---

## 4. Registrar Golpes de Siembra en Campo

Pulsa **`Registrar Siembras`** y completa el formulario de arriba abajo:

1. **Modo Serie (*Sticky*):** activa **Modo Serie (1 especie / 1 estrategia)** en la parte superior si vas a hacer muchos hoyos seguidos con la misma especie/micrositio; al guardar mantendrá los valores repetitivos y autoincrementará el código físico al siguiente número.
2. **¿Qué estás sembrando?** Selecciona tu especie (se resalta en verde y muestra su ficha rápida de **profundidad, luz e identificación de cotiledones**).
3. **Marcaje Físico y Web NFC (Opcional):**
   * Usa el formato `AA-MM-T-NNN` (`P` Priming / `C` Control) o pulsa **Autogenerar**, y elige el color de baliza/cono.
   * Selecciona el **Tipo de marcador** (*Estaca madera/metal*, *Cono biodegradable Solanyl/bagazo*, *BioMarker biodegradable + NFC* o *Baliza natural*) y su **Posición** (*Junto al hoyo* o *+50 cm Norte* anti-escarda).
   * En Android/Chrome, pulsa **Escanear NFC** para vincular directamente el UID del chip `NTAG213` al golpe.
4. **Detalles del golpe:**
   * **Cantidad de Golpes:** por defecto `1` (súbelo con `+` si haces varios hoyos idénticos juntos dentro de ≤ 1 m² del marcador).
   * **Micrositio:** *Nodriza Viva*, *Nodriza Muerta*, *Pino muerto / Rama caída* o *Alcorque*.
   * **Orientación:** *Norte*, *Sur*, *Sur con techo*, *Este* u *Oeste*.
   * **Semillas por Hoyo:** número de semillas depositadas en cada hoyo (`1` a `5`).
   * **Sustrato / Protector:** marca si has añadido sustrato o protector físico *(alerta automática: nunca mezcles hidrogel/polímero hidratado con el sustrato)*.
   * **Experiencia del sembrador** *(opcional)*: ayuda a ponderar sesgos de profundidad en la analítica.
5. **Ubicación GPS, GNSS RTK y ajuste submétrico:**
   * Pulsa **Activar GPS** para escucha continua. Si conectas un receptor externo vía Mock Locations (ERVA/IGN), aparecerá la insignia **`RTK FIX (< 5 cm)`**.
   * Puedes usar **Promediar 5 s** (media ponderada por varianza inversa de hasta 5–10 lecturas) o activar **Bloqueo RTK (≤ 5 cm)** para impedir envíos sin precisión centimétrica.
   * Pulsa **Situar / Afinar en mapa** para abrir la ortofoto PNOA, arrastrar el pin o usar la **cruceta cardinal (`25 cm` / `1 m`)**.
6. **Foto y Notas (opcionales):** añade una foto de referencia *T=0* (cola offline automática si pierdes cobertura) y observaciones.
7. Pulsa **Registrar Siembra**.

> [!TIP]
> **Estrategia ágil en el monte:** trabaja con **1 especie y 1 estrategia fija** por tanda (en serie) para minimizar errores de profundidad y alcanzar mayor rendimiento por jornada.

---

## 5. Seguimiento Longitudinal (Radar, Diana `< 1 m`, Web NFC y Métricas Semillistas)

1. En el panel de la jornada, pulsa **`Seguimiento en Campo`** (o la pestaña **Seguimiento**).
2. Consulta el semáforo **Inteligencia Hídrica ("Botón Rojo")**: precipitación efectiva horaria acumulada, penetración estimada en cm, días desde la última lluvia útil y registro de **catas de suelo reales** con azada.
3. Localiza el punto en segundos mediante:
   * **Buscador por código físico:** escribe los últimos dígitos (p. ej. `014`) y pulsa **Revisar 1-toque** (o `Intro`).
   * **Escanear NFC 1-toque:** acerca el móvil al chip `NTAG213` del cono o baliza para abrir directamente su formulario de revisión.
   * **Radar GPS + Diana Centimétrica QField (`< 1 m`):** activa el radar para ordenar por cercanía y pulsa **Diana** en cualquier punto para ver el visor concéntrico (`2 m / 1 m / 25 cm`), distancia `ΔN/S · ΔE/O` en centímetros y recordatorio de baliza desplazada.
4. En el formulario de revisión (*T1–T6*):
   * Elige el estado en 1 toque: **Vivo**, **Latente**, **Seco/Muerto**, **Depredado** o **No localizado**.
   * En *Quercus* sin T1 previo, anota también plántulas secas/medio vivas en T2 para calcular **`% Emergencia`**, **`Supervivencia 1`** y **`Supervivencia 2`** de forma rigurosa.
   * Registra **% insolación (primavera / verano)** y **competencia herbácea** *(se heredan automáticamente de T1 en revisiones posteriores)*, **vigor** (*Normal / Espigada por falta de luz*) y **escarda 15 cm (abril)**.
   * Si dudas identificando una plántula en campo, despliega la **Guía offline de cotiledones** (p. ej. *Tetraclinis* = exactamente 5 acículas).
   * Añade una foto *T+N* para construir la línea de tiempo (*Timelapse*).

---

## 6. Open Seed Lab y Calculadoras Científicas

Accesible desde el botón **`Open Seed Lab`** en la portada (incluso sin iniciar sesión):
* Consulta **19 especies autóctonas mediterráneas** con filtros por latencia (*Física*, *Fisiológica*, *Combinada*, *Sin latencia / Recalcitrante*) y estado (*Verificado* vs *En ensayo*).
* Abre cualquier ficha para ver el **Modo Taller Paso a Paso** (profundidad exacta, luz, identificador cotiledonar y recomendaciones EURENI 2026) y su **% de éxito empírico real**.
* Abre el panel **Calculadoras SeedLab** dentro de la misma vista para calcular **`%MC` en peso fresco y seco (`FW`/`DW`)** con validación automática de peso mínimo de muestra según balanza, protocolo de secado en **Microondas 2026** y cálculo de agua para **rehidratación controlada de bellotas**.
* Cualquier usuario registrado puede proponer nuevos protocolos comunitarios (verificables por administradores).

---

## Consejos Rápidos en Campo
* **Batería:** el GPS continuo consume batería; lleva el móvil cargado o batería externa.
* **Sin cobertura:** no cierres la pestaña del navegador; Firestore mantiene caché local y las fotos quedan en cola offline para sincronizarse al recuperar señal.
* **Limpieza tras pruebas:** cuando termines de probar tu jornada privada, puedes eliminarla o marcarla como *Finalizada* desde **Gestionar Jornada → Ajustes**.
