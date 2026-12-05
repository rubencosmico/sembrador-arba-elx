export const SOIL_TEXTURES = [
    {
        id: 'arenoso',
        label: 'Arenoso (ej. Barbasena / dunas)',
        runoffThresholdMmH: 9,
        cmPer10Mm: 10,
        dryingDaysWarning: 4,
        notes: 'Muy permeable; los 2–3 cm superficiales se secan en 4–5 días.'
    },
    {
        id: 'francoarenoso',
        label: 'Franco-arenoso / Franco-limoso',
        runoffThresholdMmH: 5,
        cmPer10Mm: 7.5,
        dryingDaysWarning: 7,
        notes: 'Escorrentía desde 5 L/h; ~60–70 mm efectivos alcanzan 45–50 cm.'
    },
    {
        id: 'franco',
        label: 'Franco / Intermedio',
        runoffThresholdMmH: 3.5,
        cmPer10Mm: 5,
        dryingDaysWarning: 10,
        notes: 'Penetración media (~5 cm por cada 10 mm efectivos).'
    },
    {
        id: 'francoarcilloso',
        label: 'Franco-arcilloso / Arcilloso',
        runoffThresholdMmH: 2,
        cmPer10Mm: 4,
        dryingDaysWarning: 12,
        notes: 'Escorrentía rápida (>2 L/h); necesita ~100 mm efectivos para 40 cm.'
    }
];

export const SOIL_PROBE_SURFACE_STATES = [
    { id: 'humedo', label: 'Húmedo (0–2 cm)' },
    { id: 'seco_superficial', label: 'Seco superficial (2 cm secos, húmedo abajo)' },
    { id: 'costra', label: 'Costra seca / compactado' }
];

export const getSoilTextureProfile = (soilTexture) =>
    SOIL_TEXTURES.find((item) => item.id === soilTexture) || SOIL_TEXTURES[0];

const parseDayUtcMs = (isoDay) => {
    if (!isoDay || typeof isoDay !== 'string') return null;
    const match = isoDay.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

const toReferenceDate = (referenceDate) => {
    if (referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())) {
        return referenceDate;
    }
    if (typeof referenceDate === 'string') {
        const parsed = new Date(referenceDate);
        if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
};

const round1 = (value) => Number(Number(value || 0).toFixed(1));

const resolveThermalWindowStatus = (month, altitudeMeters) => {
    const alt = Number.isFinite(Number(altitudeMeters)) ? Number(altitudeMeters) : 150;
    if (alt <= 300) {
        if ([10, 11, 12, 1].includes(month)) return 'optimal';
        if ([2, 3].includes(month)) return 'late';
        return 'closed';
    }
    if ([10, 11, 12, 1, 2].includes(month)) return 'optimal';
    if (month === 3) return 'late';
    return 'closed';
};

export const computeHourlyHydricBalance = ({
    hourlyTimes = [],
    hourlyPrecipMm = [],
    hourlyTempC = [],
    soilTexture = 'arenoso',
    altitudeMeters = 150,
    soilProbes = [],
    referenceDate = new Date()
} = {}) => {
    void hourlyTempC;
    const soil = getSoilTextureProfile(soilTexture);
    const alt = Number.isFinite(Number(altitudeMeters)) ? Number(altitudeMeters) : 150;
    const refDate = toReferenceDate(referenceDate);
    const refDayIso = refDate.toISOString().slice(0, 10);
    const refUtcMs = parseDayUtcMs(refDayIso);

    const daysMap = new Map();
    const len = Math.max(hourlyTimes.length, hourlyPrecipMm.length);

    for (let i = 0; i < len; i += 1) {
        const rawTime = String(hourlyTimes[i] || '');
        const dayIso = rawTime.slice(0, 10) || 'sin-fecha';
        const mm = Number(hourlyPrecipMm[i]);
        if (!Number.isFinite(mm) || mm < 0) continue;

        if (!daysMap.has(dayIso)) {
            daysMap.set(dayIso, []);
        }
        daysMap.get(dayIso).push(mm);
    }

    let rawRainMm = 0;
    let effectiveRainMm = 0;
    let runoffLossMm = 0;
    let lightRainIgnoredMm = 0;
    let septemberIgnoredMm = 0;
    let septemberWarning = false;
    let lastEffectiveRainDate = null;

    Array.from(daysMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([dayIso, hours]) => {
            const rawDayMm = hours.reduce((acc, v) => acc + v, 0);
            rawRainMm += rawDayMm;

            const month = Number(dayIso.slice(5, 7));
            if (month === 9 && alt <= 600) {
                if (rawDayMm > 0) septemberWarning = true;
                septemberIgnoredMm += rawDayMm;
                return;
            }

            if (rawDayMm < 5) {
                lightRainIgnoredMm += rawDayMm;
                return;
            }

            let effectiveDayMm = 0;
            hours.forEach((mm) => {
                const capped = Math.min(mm, soil.runoffThresholdMmH);
                effectiveDayMm += capped;
                runoffLossMm += Math.max(0, mm - soil.runoffThresholdMmH);
            });

            effectiveRainMm += effectiveDayMm;
            if (effectiveDayMm >= 5 && parseDayUtcMs(dayIso) !== null) {
                lastEffectiveRainDate = dayIso;
            }
        });

    rawRainMm = round1(rawRainMm);
    effectiveRainMm = round1(effectiveRainMm);
    runoffLossMm = round1(runoffLossMm);
    lightRainIgnoredMm = round1(lightRainIgnoredMm);
    septemberIgnoredMm = round1(septemberIgnoredMm);

    const estimatedDepthCm = round1((effectiveRainMm / 10) * soil.cmPer10Mm);

    const latestProbe = [...(soilProbes || [])]
        .filter((probe) => {
            if (!probe || probe.wetDepthCm == null || Number.isNaN(Number(probe.wetDepthCm))) return false;
            const probeMs = parseDayUtcMs(probe.date);
            if (probeMs === null || refUtcMs === null) return false;
            const ageDays = Math.round((refUtcMs - probeMs) / 86400000);
            return ageDays >= 0 && ageDays <= 14;
        })
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0] || null;

    const calibratedDepthCm = latestProbe ? round1(latestProbe.wetDepthCm) : estimatedDepthCm;

    const lastRainMs = parseDayUtcMs(lastEffectiveRainDate);
    const daysSinceLastEffectiveRain =
        lastRainMs !== null && refUtcMs !== null
            ? Math.max(0, Math.round((refUtcMs - lastRainMs) / 86400000))
            : null;

    const sandyDryingAlert =
        daysSinceLastEffectiveRain !== null && daysSinceLastEffectiveRain >= soil.dryingDaysWarning;

    const thermalWindowStatus = resolveThermalWindowStatus(refDate.getUTCMonth() + 1, alt);
    const lateSeasonWarning = thermalWindowStatus === 'late';

    const orthodoxReady = calibratedDepthCm >= 40;
    const quercusReady = calibratedDepthCm >= 80;
    const herbaceousReady = calibratedDepthCm >= 20;

    let status = 'amber';
    if (thermalWindowStatus === 'closed' || !herbaceousReady) {
        status = 'red';
    } else if (thermalWindowStatus === 'optimal' && orthodoxReady && !sandyDryingAlert) {
        status = 'green';
    }

    let label = 'ÁMBAR · PRECAUCIÓN';
    let headline = 'Ventana parcial o en seguimiento';
    let recommendation = 'Validar profundidad real mediante cata de azada antes de movilizar cuadrilla.';

    if (status === 'red') {
        label = 'ROJO · NO SEMBRAR';
        headline =
            thermalWindowStatus === 'closed'
                ? 'Ventana térmica cerrada para siembra directa'
                : `Frente húmedo insuficiente (${calibratedDepthCm} cm < 20 cm)`;
        recommendation =
            thermalWindowStatus === 'closed'
                ? 'Evitar siembras: la evapotranspiración cálida secará la radícula antes del arraigo.'
                : 'Esperar lluvias acumuladas ≥ 40–50 mm efectivos; usar años secos para obras de captación.';
    } else if (status === 'green') {
        label = 'VERDE · BOTÓN ROJO ACTIVO';
        headline = quercusReady
            ? `Perfil óptimo (${calibratedDepthCm} cm): apto ortodoxas y Quercus`
            : `Frente húmedo ≥ 40 cm (${calibratedDepthCm} cm): apto ortodoxas`;
        recommendation = quercusReady
            ? 'Activar pregerminación y sembrar tanto especies ortodoxas como bellotas (Quercus).'
            : 'Movilizar siembra pregerminada de especies ortodoxas; esperar ≥ 80 cm para Quercus.';
    } else if (sandyDryingAlert && orthodoxReady) {
        label = 'ÁMBAR · DESECACIÓN SUPERFICIAL';
        headline = `${daysSinceLastEffectiveRain} d desde última lluvia útil (humedad baja en 2–3 cm)`;
        recommendation =
            'Cambiar a semilla seca o usar sustrato húmedo dosificado en surco raso para evitar choque de radícula.';
    } else if (lateSeasonWarning) {
        label = 'ÁMBAR · FINAL DE VENTANA';
        headline = `Ventana tardía a ${alt} m de altitud (${calibratedDepthCm} cm húmedos)`;
        recommendation =
            'Priorizar solo especies muy rústicas/pioneras con buena cobertura o posponer al próximo otoño.';
    } else if (!orthodoxReady && herbaceousReady) {
        label = 'ÁMBAR · HUMEDAD SOMERA';
        headline = `Frente húmedo somero (${calibratedDepthCm} cm, objetivo 40–50 cm)`;
        recommendation =
            'Insuficiente para leñosas profundas: esperar más lluvia o limitar a pioneras/herbáceas en micrositio favorable.';
    }

    return {
        soil,
        rawRainMm,
        effectiveRainMm,
        runoffLossMm,
        lightRainIgnoredMm,
        septemberIgnoredMm,
        estimatedDepthCm,
        calibratedDepthCm,
        latestProbe,
        lastEffectiveRainDate,
        daysSinceLastEffectiveRain,
        thermalWindowStatus,
        flags: {
            septemberWarning,
            sandyDryingAlert,
            lateSeasonWarning,
            calibratedByProbe: Boolean(latestProbe)
        },
        redButton: {
            status,
            label,
            headline,
            recommendation,
            orthodoxReady,
            quercusReady,
            herbaceousReady
        }
    };
};

const normalizeCsvTimestamp = (raw) => {
    const cleaned = String(raw || '').trim().replace(/"/g, '');
    if (!cleaned) return null;

    const esMatch = cleaned.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[\sT]+(\d{2}:\d{2}))?/);
    if (esMatch) {
        const time = esMatch[4] || '12:00';
        return `${esMatch[3]}-${esMatch[2]}-${esMatch[1]}T${time}`;
    }

    const isoMatch = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})(?:[\sT]+(\d{2}:\d{2}))?/);
    if (isoMatch) {
        const time = isoMatch[4] || '12:00';
        return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T${time}`;
    }

    return null;
};

const parseLocaleNumber = (raw) => {
    const cleaned = String(raw ?? '').trim().replace(/"/g, '').replace(',', '.');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
};

export const parseMeteoCsv = (csvText) => {
    const lines = String(csvText || '')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

    if (lines.length === 0) {
        return { hourlyTimes: [], hourlyPrecipMm: [], hourlyTempC: [] };
    }

    const delimiter = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
    const firstCols = lines[0].split(delimiter).map((c) => c.trim().toLowerCase());

    let timeIdx = 0;
    let precipIdx = 1;
    let tempIdx = 2;
    let startRow = 0;

    if (normalizeCsvTimestamp(firstCols[0]) === null) {
        startRow = 1;
        const foundTime = firstCols.findIndex((h) => /fecha|date|time|hora/.test(h));
        const foundPrecip = firstCols.findIndex((h) => /precip|lluvia|rain|pluv|mm/.test(h));
        const foundTemp = firstCols.findIndex((h) => /temp|t2m|ºc/.test(h));
        if (foundTime >= 0) timeIdx = foundTime;
        if (foundPrecip >= 0) precipIdx = foundPrecip;
        tempIdx = foundTemp >= 0 ? foundTemp : -1;
    }

    const hourlyTimes = [];
    const hourlyPrecipMm = [];
    const hourlyTempC = [];

    for (let i = startRow; i < lines.length; i += 1) {
        const cols = lines[i].split(delimiter);
        const isoTime = normalizeCsvTimestamp(cols[timeIdx]);
        const mm = parseLocaleNumber(cols[precipIdx]);
        if (!isoTime || mm === null) continue;

        hourlyTimes.push(isoTime);
        hourlyPrecipMm.push(mm);
        hourlyTempC.push(tempIdx >= 0 ? parseLocaleNumber(cols[tempIdx]) : null);
    }

    return { hourlyTimes, hourlyPrecipMm, hourlyTempC };
};

export const fetchHourlyHydricBalance = async ({
    lat,
    lng,
    startDateIso,
    endDateIso,
    soilTexture = 'arenoso',
    altitudeMeters = 150,
    soilProbes = [],
    referenceDate = new Date()
}) => {
    if (typeof lat !== 'number' || typeof lng !== 'number' || !startDateIso || !endDateIso) {
        return null;
    }

    const params = new URLSearchParams({
        latitude: String(lat.toFixed(4)),
        longitude: String(lng.toFixed(4)),
        start_date: startDateIso,
        end_date: endDateIso,
        hourly: 'precipitation,temperature_2m',
        timezone: 'auto'
    });

    try {
        const response = await fetch(`https://archive-api.open-meteo.com/v1/archive?${params.toString()}`);
        if (!response.ok) return null;
        const payload = await response.json();
        const hourlyPrecipMm = payload?.hourly?.precipitation;
        const hourlyTimes = payload?.hourly?.time;
        if (!Array.isArray(hourlyPrecipMm) || !Array.isArray(hourlyTimes)) {
            return null;
        }

        return computeHourlyHydricBalance({
            hourlyTimes,
            hourlyPrecipMm,
            hourlyTempC: payload?.hourly?.temperature_2m || [],
            soilTexture,
            altitudeMeters,
            soilProbes,
            referenceDate
        });
    } catch {
        return null;
    }
};
