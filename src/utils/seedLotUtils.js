export const LOT_TYPES = [
    { id: 'control', label: 'Control (Sin priming / Testigo)', shortLabel: 'C · Control' },
    { id: 'hydropriming', label: 'Hidropriming (HP / Flotación)', shortLabel: 'HP · Hidropriming' },
    { id: 'smp_cmc', label: 'Solid Matrix Priming (SMP / CMC)', shortLabel: 'SMP · CMC' },
    { id: 'pregerminated', label: 'Pregerminada (G0 / Arena húmeda)', shortLabel: 'G0 · Pregerminada' }
];

export const CONTAINER_TYPES = [
    { id: 'caja_hermetica', label: 'Caja hermética rígida (Quercus 2026)' },
    { id: 'pebd_50um', label: 'Bolsa PEbd 30–50 µm' },
    { id: 'tarro_cristal_silice', label: 'Tarro cristal hermético (+ gel sílice)' },
    { id: 'bolsa_pp', label: 'Bolsa / Etiqueta polipropileno (PP)' }
];

export const FRIDGE_TEMPERING_CHECKLIST =
    'Atemperar el envase cerrado 1–2 horas fuera de la nevera antes de abrirlo para evitar condensación letal sobre las semillas.';

export const estimateSeedsFromWeights = (weightTotalG, weight50SeedsG) => {
    const total = Number(weightTotalG);
    const sample50 = Number(weight50SeedsG);
    if (!Number.isFinite(total) || !Number.isFinite(sample50) || total <= 0 || sample50 <= 0) {
        return null;
    }
    return Math.round((total / sample50) * 50);
};

const parseIsoDayUtcMs = (isoDay) => {
    if (!isoDay || typeof isoDay !== 'string') return null;
    const match = isoDay.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

const toNowMs = (now) => {
    const d = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date(now);
    const iso = !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
    return parseIsoDayUtcMs(iso);
};

export const evaluateSeedLotAlerts = (seed, { now = new Date(), fieldNightTempC = null } = {}) => {
    if (!seed) return [];

    const alerts = [];
    const refMs = toNowMs(now);
    const speciesText = String(seed.species || '');

    if (seed.primingDate) {
        const primingMs = parseIsoDayUtcMs(seed.primingDate);
        if (primingMs !== null && refMs !== null) {
            const ageDays = Math.floor((refMs - primingMs) / 86400000);
            if (ageDays > 90) {
                alerts.push({
                    id: 'priming-expired',
                    severity: 'danger',
                    title: `Priming caducado (${ageDays} d)`,
                    message: 'Supera los 90 días tras priming: pérdida severa de vigor y viabilidad.'
                });
            } else if (ageDays >= 60) {
                alerts.push({
                    id: 'priming-expiring',
                    severity: 'warning',
                    title: `Priming próximo a caducar (${ageDays} d)`,
                    message: 'Ventana óptima ≤ 60 días (límite crítico 90 días).'
                });
            }
        }
    }

    const harvestRefIso = seed.harvestDate || (seed.harvestYear ? `${seed.harvestYear}-10-15` : null);
    const harvestMs = parseIsoDayUtcMs(harvestRefIso);
    const storageMonths =
        harvestMs !== null && refMs !== null
            ? Math.max(0, (refMs - harvestMs) / (86400000 * 30.4375))
            : null;

    const isTetraclinis = /tetraclinis|araar|cipr[eé]s de cartagena/i.test(speciesText);
    const isLentiscus = /lentiscus|lentisco/i.test(speciesText);
    const isQuercus = /quercus|encina|coscoja|quejigo|alcornoque|roble|bellota/i.test(speciesText);

    if (storageMonths !== null) {
        if (isTetraclinis && storageMonths > 18) {
            alerts.push({
                id: 'storage-tetraclinis',
                severity: 'warning',
                title: `Almacenamiento Tetraclinis (${Math.round(storageMonths)} meses)`,
                message: 'Pierde viabilidad tras 18 meses; revisar flotación/germinación o renovar lote.'
            });
        }
        if (isLentiscus && storageMonths > 12) {
            alerts.push({
                id: 'storage-lentiscus',
                severity: 'warning',
                title: `Lote Pistacia lentiscus > 12 meses`,
                message: 'Longevidad corta en nevera/mejorado (< 1 año): comprobar viabilidad.'
            });
        }
        if (isQuercus && storageMonths > 8) {
            alerts.push({
                id: 'storage-quercus',
                severity: 'danger',
                title: `Bellota > 8 meses en almacén (${Math.round(storageMonths)} m.)`,
                message: 'Semilla recalcitrante fuera de campaña: riesgo alto de radículas secas o muerte.'
            });
        } else if (isQuercus && seed.containerType === 'caja_hermetica' && storageMonths >= 1) {
            alerts.push({
                id: 'recheck-quercus-moisture',
                severity: 'info',
                title: 'Revisar %mcfw en caja hermética Quercus',
                message: 'Medir humedad cada 1–2 meses (objetivo almacenamiento 39–41 %, siembra 44 %).'
            });
        }
    }

    if (isQuercus && seed.storageMoisturePctFW != null && Number(seed.storageMoisturePctFW) < 40) {
        alerts.push({
            id: 'quercus-lethal-moisture',
            severity: 'danger',
            title: `Humedad crítica Quercus (${seed.storageMoisturePctFW} %mcfw)`,
            message: 'Por debajo de 40 %mcfw es letal: rehidratar (0,15 %/d a 4 °C o inmersión controlada).'
        });
    }

    if (seed.lotType === 'pregerminated' && seed.pregerminationTempC != null && Number(seed.pregerminationTempC) >= 20) {
        const isColdSensitive = /lentiscus|lentisco|lycioides|espino negro|halepensis|pino carrasco/i.test(speciesText);
        alerts.push({
            id: 'thermal-shock-eureni',
            severity: 'warning',
            title: `Riesgo de choque térmico (${seed.pregerminationTempC} °C → campo)`,
            message: isColdSensitive
                ? 'EURENI 2026: pregerminar a ≥20 °C daña esta especie al salir a 5/15 °C. Bajar a ≤15 °C o usar sin pregerminar.'
                : `Si la temperatura en campo es fría${fieldNightTempC != null ? ` (${fieldNightTempC} °C nocturna)` : ' (5/15 °C)'}, reducir pregerminación a ≤ 15 °C.`
        });
    }

    if (seed.motherTreeCount != null && Number(seed.motherTreeCount) > 0 && Number(seed.motherTreeCount) < 40) {
        alerts.push({
            id: 'genetic-pool-low',
            severity: 'info',
            title: `Base genética reducida (${seed.motherTreeCount} árboles madre)`,
            message: 'Objetivo Semillistas: cosechar ≥ 40–50 pies distanciados > 50 m para resiliencia climática.'
        });
    }

    return alerts;
};
