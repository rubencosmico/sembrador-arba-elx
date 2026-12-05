/**
 * Catálogo base de protocolos pre-germinativos y utilidades científicas para Open Seed Lab.
 */

export const DORMANCY_TYPES = [
    {
        id: 'physical',
        label: 'Latencia Física (Cubierta impermeable)',
        shortLabel: 'Física'
    },
    {
        id: 'physiological',
        label: 'Latencia Fisiológica (Inhibidores / Embrión)',
        shortLabel: 'Fisiológica'
    },
    {
        id: 'morphophysiological',
        label: 'Latencia Combinada / Morfofisiológica',
        shortLabel: 'Combinada'
    },
    {
        id: 'none',
        label: 'Sin latencia estricta / Recalcitrante',
        shortLabel: 'Sin latencia / Recalcitrante'
    }
];

export const getDormancyInfo = (dormancyType) =>
    DORMANCY_TYPES.find((item) => item.id === dormancyType) || DORMANCY_TYPES[3];

export const SUNLIGHT_PREFERENCES = [
    {
        id: 'pionera_sol_primavera',
        label: 'Pionera heliófila (sol en primavera; borde E/O o Sur con techo de nodriza en verano)',
        shortLabel: 'Sol primavera / E-O-S techo'
    },
    {
        id: 'borde_nodriza',
        label: 'Borde de nodriza (luz filtrada; cara Este o Norte según exposición)',
        shortLabel: 'Borde nodriza (E / N)'
    },
    {
        id: 'tolerante_sombra',
        label: 'Tolerante a sombra (interior o cara Norte/Este de nodriza; evitar cistáceas)',
        shortLabel: 'Tolera sombra (N / E)'
    }
];

export const getSunlightInfo = (sunlightPreference) =>
    SUNLIGHT_PREFERENCES.find((item) => item.id === sunlightPreference) || null;

export const SEED_PROTOCOLS_CATALOG = [
    {
        id: 'proto-ceratonia-siliqua',
        scientificName: 'Ceratonia siliqua',
        commonName: 'Algarrobo',
        family: 'Fabaceae',
        dormancyType: 'physical',
        scarification: 'Escaldado casero calibrado: precalentar tarro con agua hirviendo, vaciar, añadir semillas y agua hirviendo (96–100 °C) en proporción exacta 150 ml / 30 semillas, tapar y dejar enfriar ~3,5 h (nunca sumergir >20 s en agua hirviendo continua). En laboratorio: H₂SO₄ 96 % durante 90 min con lavado abundante.',
        hydrationHours: 48,
        stratification: 'No requiere estratificación fría. Hidropriming (HP): 2 días de remojo aireado a 20 °C (secar 12–24 h antes de G0; 3 días mata las semillas al secar).',
        inoculation: 'Opcional: rizobios compatibles de algarrobo / suelo sano de algarrobal local.',
        pelleting: 'Siembra a 2–3 cm en terreno húmedo; para pregerminado en arena usar 14–15 %mcdw (absorbe mucha agua; no superar FI de 20–25 h en remojo estático).',
        harvestSeason: 'Agosto – Octubre',
        sowingSeason: 'Octubre – Diciembre (tras primeras lluvias buenas de otoño)',
        summaryRecipe: 'Escaldado 150 ml/30 sem. (o H₂SO₄ 90\') + HP 2 d RA (secar antes de G0)',
        workshopTips: 'Secar tras hidropriming con ventilador las primeras 24 h para evitar hongos. El exceso de ácido sulfúrico provoca plántulas dobladas o con un solo cotiledón. Muy apetecida por roedores.',
        sowingDepthCm: '2–3 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 60,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Dos cotiledones ovalados gruesos y carnosos de color verde intenso (más anchos y redondeados que en Retama sphaerocarpa).',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Semillistas SeedLab (2024–2026)',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × ARBA Elx',
        keywords: ['algarrobo', 'garrofer', 'ceratonia', 'ceratonia siliqua']
    },
    {
        id: 'proto-quercus-coccifera',
        scientificName: 'Quercus coccifera',
        commonName: 'Coscoja',
        family: 'Fagaceae',
        dormancyType: 'none',
        scarification: 'No escarificar ni dañar el pericarpio; retirar la cúpula manualmente tras cosechar del árbol.',
        hydrationHours: 24,
        stratification: 'Semilla recalcitrante: no desecar por debajo del 40 %mcfw. Conservar en PEbd 30–50 µm o caja hermética entre 1 y 4 °C hasta la siembra.',
        inoculation: 'Inóculo ligero de suelo forestal y raíces finas trituradas de coscojar maduro local (micorrizas).',
        pelleting: 'Proteger frente a roedores y jabalí (Seed Shelter, piorno o piedras); enterrar siempre en horizontal a 3–5 cm en tierra suelta.',
        harvestSeason: 'Octubre – Noviembre',
        sowingSeason: 'Noviembre – Enero (con suelo húmedo ≥ 80–100 cm)',
        summaryRecipe: 'Test de flotación + Desinfección lejía 10 % + Conservación húmeda 1–4 °C',
        workshopTips: 'Realizar prueba de flotación antes de almacenar y justo antes de sembrar: las bellotas sanas van al fondo. Revisar orificios de gorgojo (Curculio) antes de embolsar.',
        sowingDepthCm: '3–5 cm (horizontal)',
        sunlightPreference: 'tolerante_sombra',
        germinationType: 'hipogea',
        storageLongevityMonths: 6,
        primingShelfLifeDays: null,
        cotyledonIdTip: 'Germinación hipogea (cotiledones bajo tierra); emerge tallo leñoso con primeras hojas pequeñas con margen dentado-espinoso coriáceo.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Semillistas SeedLab (2024–2026)',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × ARBA Elx',
        keywords: ['coscoja', 'quercus coccifera', 'coscoll']
    },
    {
        id: 'proto-quercus-ilex',
        scientificName: 'Quercus ilex subsp. ballota',
        commonName: 'Encina / Carrasca',
        family: 'Fagaceae',
        dormancyType: 'none',
        scarification: 'Sin escarificación; cosechar del árbol (no del suelo), retirar cúpula, eliminar flotantes y desinfectar con lejía alimentaria al 10–25 % durante 15 min (bajar a 5 % si ya asoma radícula).',
        hydrationHours: 48,
        stratification: 'Almacenar al 39–41 %mcfw (umbral letal < 40 %) en PEbd 50 µm o cajas rígidas herméticas a 1–4 °C (nunca pegadas a pared trasera de nevera ni rehidratar tras desecar; remedir %mcfw a los 1–2 meses). Pregerminado hasta 44 %mcfw: remojo seguro hasta 4,5 días (4 °C o 16 °C) o EF a 4 °C en sustrato húmedo 3:1.',
        inoculation: 'Polvo de raíces finas y suelo superficial local de encinar sano (endomicorrizas críticas el 1.er verano).',
        pelleting: 'Siembra SIEMPRE horizontal a 3–4 cm en tierra suelta SIN pisar tras lluvia acumulada ≥ 100 mm; bajo nodriza (retama, piorno; evitar jaras/cistáceas, efecto negativo d+ = -1,52).',
        harvestSeason: 'Noviembre (varias fechas de maduración)',
        sowingSeason: 'Noviembre – Enero (< 800 m) · Febrero – Marzo (> 1.200 m)',
        summaryRecipe: 'Almacén 39–41 %mcfw en caja hermética / PEbd (1–4 °C) + Remojo ≤ 4,5 d o EF → 44 %mcfw',
        workshopTips: 'La bellota sigue unida bajo tierra 1–2 años emitiendo volátiles: proteger contra jabalí mínimo 2 años y contra ratones (Seed Shelter o interior de arbusto espinoso). En monitoreo puede omitirse la visita pre-verano porque la plántula seca permanece visible en otoño.',
        sowingDepthCm: '3–4 cm (horizontal, sin pisar)',
        sunlightPreference: 'tolerante_sombra',
        germinationType: 'hipogea',
        storageLongevityMonths: 8,
        primingShelfLifeDays: null,
        cotyledonIdTip: 'Germinación hipogea (en test de viabilidad considerar radícula ≥ 5 mm y descartar germinación lateral). Tallo aéreo con hojas alternas verde grisáceo/tomentosas en el envés.',
        referenceMaxSurvivalPct: 75,
        sourceRef: 'Semillistas Manual Quercus (2024) + EURENI (2026)',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × ARBA Elx',
        keywords: ['encina', 'carrasca', 'quercus ilex', 'bellota']
    },
    {
        id: 'proto-chamaerops-humilis',
        scientificName: 'Chamaerops humilis',
        commonName: 'Palmito',
        family: 'Arecaceae',
        dormancyType: 'morphophysiological',
        scarification: 'Despulpado completo obligatorio (retirar el mesocarpio carnoso y fibroso rico en inhibidores) lavando con agua tibia.',
        hydrationHours: 72,
        stratification: 'Germinación lenta (1–6 meses). Mantenimiento cálido-húmedo o siembra otoñal directa tras lluvias para aprovechar el ciclo térmico natural.',
        inoculation: 'Micorrizas vesículo-arbusculares (hongos MA) del matorral termomediterráneo.',
        pelleting: 'Enterrar a 2–3 cm junto a rocas o nodrizas que acumulen humedad en laderas térmicas.',
        harvestSeason: 'Septiembre – Noviembre',
        sowingSeason: 'Octubre – Diciembre',
        summaryRecipe: 'Despulpado total + Remojo 72 h con cambio de agua diario',
        workshopTips: 'Usar guantes gruesos al manipular los frutos para evitar irritación. Cambiar el agua de remojo cada 24 horas para evitar fermentación.',
        sowingDepthCm: '2–3 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'hipogea',
        storageLongevityMonths: 24,
        primingShelfLifeDays: null,
        cotyledonIdTip: 'Germinación hipogea remota: emerge una primera hoja lanceolada rígida plegada (eófilo) similar a una cinta acanalada dura antes de desarrollar el abanico.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Laboratorio Botánico ARBA + S2S Nv3',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Laboratorio Botánico ARBA',
        keywords: ['palmito', 'margalló', 'margallo', 'chamaerops', 'chamaerops humilis']
    },
    {
        id: 'proto-pistacia-lentiscus',
        scientificName: 'Pistacia lentiscus',
        commonName: 'Lentisco',
        family: 'Anacardiaceae',
        dormancyType: 'physiological',
        scarification: 'Retirar frutos rojos flotantes al cosechar (en su mayoría vanos); despulpar los negros presionando sobre tamiz (≥ 1 mm) bajo el grifo y secar a la sombra. Desinfección: lejía 30 % 15 min.',
        hydrationHours: 0,
        stratification: 'Mejora de lote por flotación en 0 h (94 % germ.) o entre 0–2,5 h (87 %, menor descarte viable). Solid Matrix Priming (SMP): 20 °C · 19 días · TMC 29 %mcfw (arena 1,25 %mcdw; margen estrecho, germina a 30,1 %). NO pregerminar a 20 °C antes de pasar a campo frío (empeora germinación).',
        inoculation: 'Inóculo de hongos micorrícicos arbusculares de garriga caliza.',
        pelleting: 'Sembrar a 1–1,5 cm en borde Este o Norte de planta nodriza (espino negro, esparto, Salsola) con protección si hay alta presión de conejos.',
        harvestSeason: 'Octubre – Diciembre',
        sowingSeason: 'Noviembre – Enero',
        summaryRecipe: 'Frutos negros + Mejora flotación 0–2,5 h + SMP 20 °C 19 d (TMC 29 %mcfw)',
        workshopTips: 'Bioindicador de zonas libres de heladas severas. El lote mejorado pierde viabilidad tras 1 año: conservar el lote madre seco a 4 °C (dura 3–4 años) y mejorar solo lo que se sembrará en los próximos 6 meses. Poco apetecida por roedores, muy sensible a conejos.',
        sowingDepthCm: '1–1,5 cm',
        sunlightPreference: 'borde_nodriza',
        germinationType: 'epigea',
        storageLongevityMonths: 12,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Cotiledones oblongos algo carnosos seguidos rápidamente de primeras hojas compuestas paripinnadas con foliolos coriáceos y olor resinoso característico.',
        referenceMaxSurvivalPct: 30,
        sourceRef: 'Semillistas SeedLab (2025/2026) + S2S Nv2',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × ARBA Elx',
        keywords: ['lentisco', 'llentiscle', 'pistacia', 'pistacia lentiscus']
    },
    {
        id: 'proto-pinus-halepensis',
        scientificName: 'Pinus halepensis',
        commonName: 'Pino carrasco',
        family: 'Pinaceae',
        dormancyType: 'none',
        scarification: 'No requiere escarificación. Desalar suavemente tras extraer de piñas maduras y desinfectar contra Fusarium (lejía 30 % durante 15 min).',
        hydrationHours: 18,
        stratification: 'Fase I: 15–20 h (30 %mcfw); nunca superar 24 h en remojo estático por anoxia. Solid Matrix Priming (SMP): 15 °C (evita hongos de 20 °C) · 32 días · TMC 24 %mcfw (arena 1,05 %mcdw). En 5/15 °C reduce T90 de 61 d a 32 d y sube germinación al 88 %. Evitar choque térmico si se pregermina a 20 °C y se siembra a 5/15 °C.',
        inoculation: 'Ectomicorrizas de pinar mediterráneo (Suillus / Rhizopogon) o inóculo de suelo local sano.',
        pelleting: 'Film coating con arcilla + tierra de diatomeas o carbón frente a hormigas granívoras (Messor); enterrar estrictamente a 0,5–1 cm (no superficial).',
        harvestSeason: 'Septiembre – Noviembre',
        sowingSeason: 'Octubre – Diciembre',
        summaryRecipe: 'Desinfección 30 % 15\' + SMP 15 °C 32 d (TMC 24 %mcfw) + Siembra 0,5–1 cm',
        workshopTips: 'Sin priming prácticamente no germina a 5/15 °C en ventanas frías. Muere si es ramoneado en el primer año. Muy intolerante a sombra densa de nodriza.',
        sowingDepthCm: '0,5–1 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 60,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Corona de más de 6–8 acículas cotiledonares finas radiales (distinción clave frente a Tetraclinis articulata, que presenta exactamente 5 acículas).',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Semillistas SeedLab (2025/2026) + S2S Nv1',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × ARBA Elx',
        keywords: ['pino', 'pino carrasco', 'pinus', 'pinus halepensis', 'pi blanco']
    },
    {
        id: 'proto-rhamnus-lycioides',
        scientificName: 'Rhamnus lycioides',
        commonName: 'Espino negro',
        family: 'Rhamnaceae',
        dormancyType: 'physiological',
        scarification: 'Despulpado completo de la drupa sobre tamiz (≥ 1 mm) bajo agua, secado 4–7 días y desinfección con lejía al 40 % durante 15 min.',
        hydrationHours: 10,
        stratification: 'NO requiere estratificación fría en laboratorio. Fase I muy corta (3–5 h, 35 %mcfw): no remojar 48 h. Mejora de lote: hundidas tras 10 h en agua a 20 °C (78 % germ. vs 20 % flotantes). SMP óptimo: 20 °C · 14 días · TMC 28,5 %mcfw (en 5/15 °C reduce T90 de 49 d a 21 d). NO pregerminar a 20 °C.',
        inoculation: 'Micorrizas arbusculares nativas de suelos calizos semiáridos.',
        pelleting: 'Siembra a 0,5–1 cm en borde Este o Sur de nodriza/grietas pedregosas. Sin priming en laboratorio puede hacerse pregerminado casero directo antes de sembrar.',
        harvestSeason: 'Julio – Septiembre',
        sowingSeason: 'Noviembre – Enero',
        summaryRecipe: 'Despulpado + Flotación 10 h + Lejía 40 % 15\' + SMP 20 °C 14 d (TMC 28,5 %mcfw)',
        workshopTips: 'Las semillas mejoradas conservadas al 6 %mcfw mantienen su viabilidad al menos 1,5 años. Excelente especie estructurante y futura nodriza anticonejo en Elche por su porte espinoso.',
        sowingDepthCm: '0,5–1 cm',
        sunlightPreference: 'borde_nodriza',
        germinationType: 'epigea',
        storageLongevityMonths: 24,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Cotiledones pequeños obovados-redondeados seguidos de hojas lineares-espatuladas estrechas dispuestas en fascículos con ramas que lignifican pronto en espinas.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Semillistas SeedLab (2025/2026) + S2S Nv3',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × ARBA Elx',
        keywords: ['espino negro', 'artos', 'rhamnus', 'rhamnus lycioides']
    },
    {
        id: 'proto-tetraclinis-articulata',
        scientificName: 'Tetraclinis articulata',
        commonName: 'Araar / Ciprés de Cartagena',
        family: 'Cupressaceae',
        dormancyType: 'none',
        scarification: 'No escarificar; desalar frotando suavemente con guantes y aventar con ventilador/criba. Desinfección: lejía 10 % 10 min.',
        hydrationHours: 24,
        stratification: 'NO tolera frío húmedo prolongado (4 °C). Mejora de lote + HP integrado: 24 h remojo aireado a 20 °C (agitar para soltar microburbujas y descartar flotantes —45 % del lote, solo 17 % germ.—) y dejar las hundidas (92 % germ.) hasta 2,5 días RA totales (3 d reduce %Gmax en lote fresco).',
        inoculation: 'Sustrato aireado mineral con endomicorrizas locales de suelo calcáreo seco.',
        pelleting: 'Cubrir 1–2 cm en suelo suelto y micrositio soleado en primavera (borde Este/Oeste o Sur con techo de nodriza; en sombra densa se ahila). Pregerminado casero orientativo ~36 h.',
        harvestSeason: 'Septiembre – Octubre',
        sowingSeason: 'Octubre – Diciembre',
        summaryRecipe: 'Desalado + Flotación 24 h RA + HP 2,5 d RA + Secado 8 h sombra al guardar',
        workshopTips: 'Viabilidad en almacén muy corta (1,5–2 años; al año cae al 43 % en almacén comercial vs 90 % si se seca 8 h a la sombra y guarda hermético a 4 °C). Especie "superheroína" prioritaria en ARBA Elx (ensayo lote Elx: 62 % germ.).',
        sowingDepthCm: '1–2 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 18,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Exactamente 5 acículas cotiledonares (distinción clave frente a Pinus halepensis >6–8 acículas y frente a plántulas suculentas de Salsola).',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Semillistas SeedLab (2025/2026) + ARBA Elx S2S Nv3',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × ARBA Elx',
        keywords: ['araar', 'cipres de cartagena', 'tetraclinis', 'tetraclinis articulata', 'sabina de cartagena']
    },
    {
        id: 'proto-olea-europaea-sylvestris',
        scientificName: 'Olea europaea var. sylvestris',
        commonName: 'Acebuche',
        family: 'Oleaceae',
        dormancyType: 'morphophysiological',
        scarification: 'Cosechar aceituna verde empezando a ennegrecer (negra no germina bien). Despulpado completo + lavado desengrasante (arcilla o bicarbonato) + rotura controlada del hueso con partidora de almendras de palanca (80–90 % germ. sin dañar el embrión).',
        hydrationHours: 48,
        stratification: 'Siembra otoñal temprana tras lluvias profundas o estratificación mixta controlada si se siembra el hueso entero.',
        inoculation: 'Suelo vivo de acebuchal o micorrizas arbusculares locales.',
        pelleting: 'Enterrar 2–3 cm en suelo profundo o grietas bajo matorral dispersor; raíz capaz de superar 30–45 cm logrando alta supervivencia estival.',
        harvestSeason: 'Octubre – Noviembre (verde virando a negro)',
        sowingSeason: 'Noviembre – Enero',
        summaryRecipe: 'Aceituna en envero + Despulpado desengrasante + Rotura hueso con partidora + Remojo',
        workshopTips: 'Con partidora de almendras de palanca pueden abrirse 100–200 huesos en ~2 horas alcanzando 80–90 % de germinación frente al bloqueo casi total del hueso intacto.',
        sowingDepthCm: '2–3 cm',
        sunlightPreference: 'borde_nodriza',
        germinationType: 'epigea',
        storageLongevityMonths: 36,
        primingShelfLifeDays: null,
        cotyledonIdTip: 'Cotiledones ovales planos verde oscuro seguidos de primeras hojas opuestas coriáceas con envés plateado-blanquecino.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Semillistas S2S Nv2/Nv3 + ARBA',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × ARBA Elx',
        keywords: ['acebuche', 'ullastre', 'olea', 'olea europaea', 'olivo silvestre']
    },
    {
        id: 'proto-ziziphus-lotus',
        scientificName: 'Ziziphus lotus',
        commonName: 'Azufaifo / Arto',
        family: 'Rhamnaceae',
        dormancyType: 'physical',
        scarification: 'Retirar la pulpa seca y realizar escarificación mecánica controlada del endocarpo leñoso (cascanueces calibrado o lima hasta ver fisura o extraer semillas limpias sin dañarlas).',
        hydrationHours: 48,
        stratification: 'No precisa frío; ensayos de ARBA Elx muestran germinación masiva en 1–2 días a 25 °C pero 0 % a 18 °C → candidata a hidropriming a 25 °C (secando antes de G0) para ampliar ventana térmica.',
        inoculation: 'Micorrizas arbusculares adaptadas a suelos áridos y salinos.',
        pelleting: 'Siembra a 2 cm en hoyos amplios o áreas de escorrentía en zonas térmicas y semiáridas.',
        harvestSeason: 'Septiembre – Noviembre',
        sowingSeason: 'Noviembre – Febrero (o primavera térmica tras lluvias)',
        summaryRecipe: 'Extracción/escarificación de endocarpo + Hidratación 24–48 h (Tª templada-cálida)',
        workshopTips: 'Cada hueso contiene 1–2 semillas. Extrayendo la semilla limpia del hueso en taller la germinación supera el 70 % tras 24–48 h de hidratación cálida.',
        sowingDepthCm: '2 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 48,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Cotiledones redondeados seguidos de hojas alternas trinervadas con dos estípulas espinosas (una recta y otra ganchuda) en cada nudo.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Laboratorio ARBA + Ensayo ARBA Elx S2S Nv3',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × ARBA Elx',
        keywords: ['azufaifo', 'arto', 'azofaifo', 'ziziphus', 'ziziphus lotus']
    },
    {
        id: 'proto-retama-sphaerocarpa',
        scientificName: 'Retama sphaerocarpa',
        commonName: 'Retama',
        family: 'Fabaceae',
        dormancyType: 'physical',
        scarification: 'Laboratorio: H₂SO₄ 96 % durante 135 min (>150 min daña embrión) + lavado abundante. Casero: choque térmico con agua caliente (100 °C según lote; validar % hinchadas a las 24 h antes de escalar). Desinfección: lejía 30 % 15 min.',
        hydrationHours: 48,
        stratification: 'No precisa frío. Hidropriming (HP) con mejora integrada: 20 °C en remojo aireado; a las 24 h cribar hinchadas (siguen 1 día más hasta 48 h RA y se secan con ventilador 24 h) y repetir ciclos con no hinchadas. En 5/15 °C pasa de 13–28 d a 4–12 d (82 %). Pregerminación en arena: ~15 h con HP / 4–4,5 d sin HP.',
        inoculation: 'Rizobios nativos de retamar / suelo superficial sano.',
        pelleting: 'Sembrar a 2–3,5 cm (la semilla hinchada alcanza 1,5–2 cm). IMPRESCINDIBLE sol directo en primavera (pleno sol o borde E/S): en sombra se espiga, se tumba y muere.',
        harvestSeason: 'Julio – Septiembre',
        sowingSeason: 'Octubre – Enero',
        summaryRecipe: 'H₂SO₄ 135\' (o escaldado calibrado) + HP 2 d RA cribando hinchadas a 24 h',
        workshopTips: 'Especie "superheroína" por enraizamiento profundo (>30–45 cm rápido). Pregerminar en arena húmeda, nunca en remojo largo (>15 h FI) por falta de O₂. No usar semilla de medianas de autopista por origen genético.',
        sowingDepthCm: '2–3,5 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 60,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Cotiledones ovales alargados más estrechos que en Algarrobo; pronto emite tallos verdes áfilos estriados de crecimiento vertical rápido.',
        referenceMaxSurvivalPct: 80,
        sourceRef: 'Semillistas SeedLab (2025/2026) + S2S Nv2/Nv3',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas SeedLab',
        keywords: ['retama', 'retama de bolas', 'retama amarilla', 'retama sphaerocarpa']
    },
    {
        id: 'proto-genista-umbellata',
        scientificName: 'Genista umbellata',
        commonName: 'Bolina',
        family: 'Fabaceae',
        dormancyType: 'physical',
        scarification: 'Laboratorio: H₂SO₄ 96 % nuevo durante 65 min (ácido reutilizado cae del 79 % al 56 %). Casero: agua caliente máximo 80 °C (100 °C la daña). Desinfección: lejía 10 % 10 min.',
        hydrationHours: 30,
        stratification: 'Hidropriming (HP) con mejora integrada: 30 h de remojo aireado a 20 °C → cribar y secar las hinchadas (descartar el 10–15 % no hinchado). Acelera a 1–3 d (90 %) a 20 °C y confiere tolerancia a sequía y temperaturas extremas en plántula.',
        inoculation: 'Rizobios autóctonos de matorral calizo semiárido.',
        pelleting: 'Semilla muy pequeña: mezclar con sustrato ligero para dosificar a ~0,5 cm en borde de nodriza. NUNCA en pasillos desnudos (0 % supervivencia por pisoteo).',
        harvestSeason: 'Junio – Agosto',
        sowingSeason: 'Octubre – Enero',
        summaryRecipe: 'H₂SO₄ 65\' (o agua ≤ 80 °C) + HP 30 h RA separando hinchadas',
        workshopTips: 'Germina rápido incluso a temperaturas bajas (2–6 d en 5/15 °C con HP). El priming se aplica sobre todo para endurecer las plántulas frente al primer verano.',
        sowingDepthCm: '0,5 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 60,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Plántula diminuta con dos cotiledones ovales pequeños y primeras hojitas simples trifoliadas con pilosidad plateada sedosa.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Semillistas SeedLab (2025/2026)',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas SeedLab',
        keywords: ['bolina', 'genista', 'genista umbellata']
    },
    {
        id: 'proto-rhamnus-alaternus',
        scientificName: 'Rhamnus alaternus',
        commonName: 'Aladierno',
        family: 'Rhamnaceae',
        dormancyType: 'physiological',
        scarification: 'Despulpado completo tras 24 h de remojo sobre tamiz (≥ 1 mm) bajo agua y secado 4–7 días a la sombra. Desinfección intensa obligatoria: lejía al 60 % durante 15–20 min y aclarado abundante.',
        hydrationHours: 10,
        stratification: 'Fase I muy rápida (3–4 h, 32 %mcfw). Mejora de lote: hundidas tras 10 h en agua a 20 °C (sube de 42 % a 72–92 %). NO sirve HP casero. SMP óptimo: 20 °C · 36 días · TMC 26 %mcfw (validado en Alpujarra y Málaga). Priming + pregerminación en 5/15 °C: 60–70 % en < 10 días.',
        inoculation: 'Micorrizas arbusculares de coscojar/garriga.',
        pelleting: 'Siembra estrictamente superficial: máximo 0,5–1 cm (a 2 cm = 0 % de emergencia).',
        harvestSeason: 'Julio (pico finales de julio)',
        sowingSeason: 'Noviembre – Enero',
        summaryRecipe: 'Despulpado + Flotación 10 h + Lejía 60 % 15\' + SMP 20 °C 36 d (TMC 26 %mcfw)',
        workshopTips: 'Excelente conservación en almacén seco al ~3,9–5 %mcfw (≥ 3 años). Muy propensa a hongos endógenos en ensayo y muy vulnerable al ramoneo en año 1 y a enterramiento excesivo por voluntarios.',
        sowingDepthCm: 'Máx. 0,5–1 cm',
        sunlightPreference: 'borde_nodriza',
        germinationType: 'epigea',
        storageLongevityMonths: 36,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Cotiledones elípticos verdes brillantes seguidos de hojas alternas coriáceas con margen aserrado-dentado y nervio translúcido.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Semillistas SeedLab (2025/2026) + EURENI',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas SeedLab',
        keywords: ['aladierno', 'aladierna', 'rhamnus', 'rhamnus alaternus']
    },
    {
        id: 'proto-pinus-nigra-salzmannii',
        scientificName: 'Pinus nigra subsp. salzmannii',
        commonName: 'Pino laricio',
        family: 'Pinaceae',
        dormancyType: 'none',
        scarification: 'No requiere escarificación. Desalar y desinfectar con lejía al 10 % durante 15 min.',
        hydrationHours: 40,
        stratification: 'Hidropriming (HP): 35–45 h de remojo aireado a 20 °C (no llegar a 55 h, aparecen signos G0 arriesgados). Alternativa SMP: 20 °C · 9 días · TMC 29,5 %mcfw. Pregerminación recomendada: 15 °C durante 2 días o 10/20 °C durante 1,3 días (evitar salto brusco 20 °C → 5/15 °C y evitar 4 °C).',
        inoculation: 'Ectomicorrizas de pinar de montaña calizo.',
        pelleting: 'Siembra a 1 cm en borde Este o Sur de nodriza; proteger de granívoros.',
        harvestSeason: 'Octubre – Noviembre',
        sowingSeason: 'Febrero – Marzo (en zonas > 1.000 m por heladas otoñales)',
        summaryRecipe: 'Lejía 10 % 15\' + HP 35–45 h RA (o SMP 9 d TMC 29,5 %) + Pregerm. 15 °C 2 d',
        workshopTips: 'En ensayo de campo a 1.300 m (siembra de junio), el priming dio 50 % de supervivencia post-verano frente a 0 % del control sin priming. No almacenar semilla con priming > 1 año.',
        sowingDepthCm: '1 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 60,
        primingShelfLifeDays: 60,
        cotyledonIdTip: 'Corona de 7–10 acículas cotiledonares robustas más largas y gruesas que en Pinus halepensis.',
        referenceMaxSurvivalPct: 50,
        sourceRef: 'Semillistas SeedLab (2025/2026) + S2S Nv3',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas SeedLab',
        keywords: ['pino laricio', 'pino salgareño', 'pinus nigra', 'salzmannii']
    },
    {
        id: 'proto-quercus-faginea',
        scientificName: 'Quercus faginea',
        commonName: 'Quejigo',
        family: 'Fagaceae',
        dormancyType: 'none',
        scarification: 'Sin escarificación; cosechar del árbol, limpiar cúpulas, descartar flotantes y desinfectar en lejía 10–20 % 15 min.',
        hydrationHours: 48,
        stratification: 'Recalcitrante con curva de desecación muy similar a Q. ilex (TFG Univ. Málaga 2026: umbral crítico ~40 %mcfw). Almacenar a 40–42 %mcfw en PEbd cerrada a 1–4 °C; a diferencia de Q. ilex, SÍ tolera rehidratación controlada si bajó algo antes de almacenar.',
        inoculation: 'Suelo superficial y raíces finas locales de quejigar sano.',
        pelleting: 'Siembra horizontal a 3–4 cm bajo nodriza en suelos con mayor profundidad/retención hídrica.',
        harvestSeason: 'Octubre – Noviembre',
        sowingSeason: 'Noviembre – Febrero',
        summaryRecipe: 'Flotación + Desinfección + Almacén 40–42 %mcfw (1–4 °C) + Remojo 2–4 d pre-siembra',
        workshopTips: 'Menos resistente a aridez extrema que la encina; priorizar vaguadas, umbrías y suelos frescos en semiárido.',
        sowingDepthCm: '3–4 cm (horizontal)',
        sunlightPreference: 'tolerante_sombra',
        germinationType: 'hipogea',
        storageLongevityMonths: 6,
        primingShelfLifeDays: null,
        cotyledonIdTip: 'Germinación hipogea; primeras hojas alternas lobulado-dentadas más blandas y marcescentes que Q. ilex.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'Semillistas S2S Nv1 + EURENI (TFG Univ. Málaga 2026)',
        status: 'verified',
        isBuiltIn: true,
        authorName: 'Semillistas × Univ. Málaga',
        keywords: ['quejigo', 'roble carrasqueño', 'quercus faginea', 'bellota']
    },
    {
        id: 'proto-anthyllis-cytisoides',
        scientificName: 'Anthyllis cytisoides',
        commonName: 'Albaida',
        family: 'Fabaceae',
        dormancyType: 'physical',
        scarification: 'Limpieza en seco: frotado de frutos + criba que retenga semilla + aventado con ventilador inferior. Ensayar escarificación mecánica suave o choque térmico calibrado para romper cubierta impermeable.',
        hydrationHours: 24,
        stratification: 'Pendiente de curva formal HP en SeedLab; validar en taller porcentaje de hinchadas a las 24 h tras escarificado antes de extender en campo.',
        inoculation: 'Suelo superficial de albaidal sano local.',
        pelleting: 'Sembrar a 0,5–1 cm en suelos calizos soleados y bancales semiáridos (especie "superheroína" de ARBA Elx).',
        harvestSeason: 'Junio – Agosto (cosecha semanal escalonada en sobres separados)',
        sowingSeason: 'Octubre – Diciembre (tras lluvia efectiva)',
        summaryRecipe: 'Cosecha escalonada + Limpieza por criba/aventado + Escarificación suave en ensayo',
        workshopTips: 'Floración y maduración muy asíncronas: cosechar en varias semanas para no estrechar la diversidad genética. Resurge de forma espectacular tras periodos de sequía.',
        sowingDepthCm: '0,5–1 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 48,
        primingShelfLifeDays: null,
        cotyledonIdTip: 'Cotiledones diminutos seguidos de primeras hojas simples redondeadas blanco-tomentosas y luego trifoliadas grisáceas.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'ARBA Elx × Semillistas (S2S Nv2)',
        status: 'community',
        isBuiltIn: true,
        authorName: 'ARBA Elx × Semillistas',
        keywords: ['albaida', 'anthyllis', 'anthyllis cytisoides', 'albada']
    },
    {
        id: 'proto-maytenus-senegalensis',
        scientificName: 'Maytenus senegalensis',
        commonName: 'Espino cambrón',
        family: 'Celastraceae',
        dormancyType: 'physiological',
        scarification: 'Limpiar arilo/cápsula madura sin dañar la semilla; desinfección suave con lejía al 10 % 10 min y lavado abundante.',
        hydrationHours: 24,
        stratification: 'Protocolo en estudio experimental; hidratación 12–24 h en agua limpia antes de siembra directa o ensayo en arena húmeda a 15–20 °C.',
        inoculation: 'Suelo rizosférico local de matorral termomediterráneo semiárido.',
        pelleting: 'Sembrar a 1–1,5 cm en laderas térmicas cálcicas/arenosas protegidas de heladas fuertes.',
        harvestSeason: 'Otoño – Invierno',
        sowingSeason: 'Noviembre – Enero',
        summaryRecipe: 'Limpieza de arilo + Desinfección 10 % + Remojo 12–24 h (protocolo en ensayo)',
        workshopTips: 'Señalada por los modelos climáticos y Semillistas (S2S Nv2/Nv3) como especie clave "superheroína" para el futuro semiárido de Elche.',
        sowingDepthCm: '1–1,5 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 24,
        primingShelfLifeDays: null,
        cotyledonIdTip: 'Cotiledones elípticos verde claro seguidos de hojas coriáceas obovadas con borde finamente festoneado y ramas jóvenes algo glaucas.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'ARBA Elx × Semillistas (S2S Nv2/Nv3)',
        status: 'community',
        isBuiltIn: true,
        authorName: 'ARBA Elx × Semillistas',
        keywords: ['espino cambron', 'cambrón', 'arto', 'maytenus', 'maytenus senegalensis']
    },
    {
        id: 'proto-periploca-angustifolia',
        scientificName: 'Periploca angustifolia',
        commonName: 'Cornical',
        family: 'Apocynaceae',
        dormancyType: 'none',
        scarification: 'Retirar el vilano plumoso manualmente tras cosechar los folículos antes de la dehiscencia; descartar semillas vanas por presión suave o aventado.',
        hydrationHours: 12,
        stratification: 'Seleccionada por ARBA Elx (cosecha junio en Redován) para estudio de curva y priming en SeedLab Semillistas. Remojo corto 12 h o siembra fresca en sustrato aireado.',
        inoculation: 'Suelo local de matorral termófilo iberoafricano.',
        pelleting: 'Sembrar a 0,5–1 cm en micrositios térmicos soleados y bien drenados libres de encharcamiento.',
        harvestSeason: 'Junio (poblaciones locales como Redován)',
        sowingSeason: 'Octubre – Diciembre',
        summaryRecipe: 'Retirada de vilano + Hidratación corta 12 h + Siembra 0,5–1 cm (en estudio SeedLab)',
        workshopTips: 'Especie elegida por ARBA Elx en Tutorización Nv3 S3 para enriquecer el banco de semillas local. Evitar excesos de humedad que pudran la semilla.',
        sowingDepthCm: '0,5–1 cm',
        sunlightPreference: 'pionera_sol_primavera',
        germinationType: 'epigea',
        storageLongevityMonths: 24,
        primingShelfLifeDays: null,
        cotyledonIdTip: 'Cotiledones oblongos glabros seguidos de hojas opuestas muy estrechas y coriáceas (de ahí angustifolia) con látex lechoso al romper el peciolo.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'ARBA Elx × Semillistas (S2S Nv3)',
        status: 'community',
        isBuiltIn: true,
        authorName: 'ARBA Elx × Semillistas',
        keywords: ['cornical', 'periploca', 'periploca angustifolia', 'redovan']
    },
    {
        id: 'proto-withania-frutescens',
        scientificName: 'Withania frutescens',
        commonName: 'Oroval / Bufera',
        family: 'Solanaceae',
        dormancyType: 'physiological',
        scarification: 'Despulpado completo de la baya madura bajo agua sobre tamiz fino (eliminar inhibidores del mucílago) y secado a la sombra.',
        hydrationHours: 24,
        stratification: 'Seleccionada por ARBA Elx (cosecha ~septiembre en Redován) para ensayo en SeedLab Semillistas. Remojo 24 h previo a prueba en arena húmeda.',
        inoculation: 'Micorrizas arbusculares de garriga termomediterránea.',
        pelleting: 'Siembra superficial (0,5–1 cm) en borde de nodriza o pedregales térmicos al abrigo de heladas.',
        harvestSeason: 'Agosto – Octubre',
        sowingSeason: 'Octubre – Diciembre',
        summaryRecipe: 'Despulpado completo de baya + Secado sombra + Remojo 24 h (en estudio SeedLab)',
        workshopTips: 'Arbusto termófilo muy resistente a aridez extrema en el sureste ibérico; clave distinguir plántulas tempranas de otras solanáceas arvenses.',
        sowingDepthCm: '0,5–1 cm',
        sunlightPreference: 'borde_nodriza',
        germinationType: 'epigea',
        storageLongevityMonths: 36,
        primingShelfLifeDays: null,
        cotyledonIdTip: 'Cotiledones oval-lanceolados verdes seguidos de hojas alternas enteras algo carnosas de forma ovalada-acorazonada.',
        referenceMaxSurvivalPct: null,
        sourceRef: 'ARBA Elx × Semillistas (S2S Nv3)',
        status: 'community',
        isBuiltIn: true,
        authorName: 'ARBA Elx × Semillistas',
        keywords: ['oroval', 'bufera', 'withania', 'withania frutescens', 'redovan']
    }
];

const normalizeText = (value) =>
    String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

export const mergeProtocolsWithCommunity = (communityDocs = []) => {
    const mergedMap = new Map();

    SEED_PROTOCOLS_CATALOG.forEach((proto) => {
        mergedMap.set(proto.id, { ...proto });
    });

    (communityDocs || []).forEach((docItem) => {
        if (!docItem || !docItem.id) return;
        const existing = mergedMap.get(docItem.id);
        const generatedKeywords = [
            normalizeText(docItem.commonName),
            normalizeText(docItem.scientificName)
        ].filter(Boolean);

        mergedMap.set(docItem.id, {
            ...(existing || {}),
            ...docItem,
            isBuiltIn: existing ? existing.isBuiltIn : false,
            keywords: existing?.keywords || docItem.keywords || generatedKeywords
        });
    });

    return Array.from(mergedMap.values()).sort((a, b) => {
        const aVerified = a.status === 'verified' ? 0 : 1;
        const bVerified = b.status === 'verified' ? 0 : 1;
        if (aVerified !== bVerified) return aVerified - bVerified;
        return String(a.commonName || '').localeCompare(String(b.commonName || ''), 'es');
    });
};

const matchesProtocolSpecies = (rawSpecies, protocol) => {
    const normalized = normalizeText(rawSpecies);
    if (!normalized) return false;

    const candidates = [
        protocol.commonName,
        protocol.scientificName,
        ...(protocol.keywords || [])
    ]
        .map(normalizeText)
        .filter((term) => term.length >= 4);

    return candidates.some((term) => normalized === term || normalized.includes(term));
};

const REVIEWED_STATUSES = new Set(['alive', 'dormant', 'dead', 'predated', 'not_found']);

export const computeProtocolFieldStats = (protocols = [], seeds = [], logs = []) => {
    const statsById = {};
    const seedsById = new Map();

    (seeds || []).forEach((seed) => {
        if (seed?.id) seedsById.set(seed.id, seed);
    });

    protocols.forEach((protocol) => {
        const linkedSeedIds = new Set();

        (seeds || []).forEach((seed) => {
            if (!seed || seed.deleted) return;
            if (seed.protocolId) {
                if (seed.protocolId === protocol.id) {
                    linkedSeedIds.add(seed.id);
                }
                return;
            }
            if (matchesProtocolSpecies(seed.species, protocol)) {
                linkedSeedIds.add(seed.id);
            }
        });

        const matchedLogs = (logs || []).filter((log) => {
            if (!log) return false;
            if (log.seedId && linkedSeedIds.has(log.seedId)) return true;

            const logSeed = log.seedId ? seedsById.get(log.seedId) : null;
            if (logSeed?.protocolId && logSeed.protocolId !== protocol.id) {
                return false;
            }
            return matchesProtocolSpecies(log.seedName, protocol);
        });

        const reviewed = matchedLogs.filter((log) => REVIEWED_STATUSES.has(log.lastCheckupStatus));
        const alive = reviewed.filter((log) => log.lastCheckupStatus === 'alive');

        statsById[protocol.id] = {
            lotCount: linkedSeedIds.size,
            totalSownLogs: matchedLogs.length,
            reviewedLogs: reviewed.length,
            aliveLogs: alive.length,
            empiricalSuccessRate: reviewed.length > 0 ? Math.round((alive.length / reviewed.length) * 100) : null
        };
    });

    return statsById;
};
