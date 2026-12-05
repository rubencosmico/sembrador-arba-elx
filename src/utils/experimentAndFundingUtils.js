import { inferMarkerTreatmentCode } from './sowingUtils';

export const EXPERIMENT_TYPES = [
    { id: 'none', label: 'Sin experimento comparativo' },
    { id: 'priming_vs_control', label: 'Experimento A/B · Priming vs Control' },
    { id: 'weeding_april', label: 'Experimento A/B · Escarda Abril vs Testigo' },
    { id: 'sowing_date', label: 'Experimento A/B · Fecha Siembra (Nov vs Ene)' },
    { id: 'microsite', label: 'Experimento A/B · Micrositio / Pino muerto' }
];

export const LAND_TENURE_OPTIONS = [
    { id: 'public', label: 'Monte Público / Convenio institucional' },
    { id: 'private', label: 'Terreno Privado / Custodia del territorio' },
    { id: 'mixed', label: 'Mixto (Público + Privado)' }
];

export const classifyExperimentArm = (log, seed) => {
    if (seed?.lotType === 'control') return 'control';
    if (/-C-\d+$/i.test(String(log?.markerCode || '').trim())) return 'control';
    if (/-P-\d+$/i.test(String(log?.markerCode || '').trim())) return 'treated';
    if (seed && ['hydropriming', 'smp_cmc', 'pregerminated'].includes(seed.lotType)) {
        return 'treated';
    }
    if (seed) {
        return inferMarkerTreatmentCode(seed) === 'C' ? 'control' : 'treated';
    }
    return 'treated';
};

export const computeExperimentProgress = (logs = [], seeds = [], { targetN = 50 } = {}) => {
    const validTarget = Number.isFinite(Number(targetN)) && Number(targetN) > 0
        ? Math.round(Number(targetN))
        : 50;
    const seedById = new Map((seeds || []).map((s) => [s.id, s]));
    const bySpecies = new Map();

    (logs || []).forEach((log) => {
        if (!log) return;
        const seed = log.seedId ? seedById.get(log.seedId) : null;
        const species = log.seedName || seed?.species || 'Sin especie';
        const holes = parseInt(log.holeCount, 10) || 1;
        const arm = classifyExperimentArm(log, seed);

        if (!bySpecies.has(species)) {
            bySpecies.set(species, { species, controlHoles: 0, treatedHoles: 0 });
        }
        const entry = bySpecies.get(species);
        if (arm === 'control') {
            entry.controlHoles += holes;
        } else {
            entry.treatedHoles += holes;
        }
    });

    const rows = Array.from(bySpecies.values())
        .map((row) => {
            const controlReady = row.controlHoles >= validTarget;
            const treatedReady = row.treatedHoles >= validTarget;
            return {
                ...row,
                targetN: validTarget,
                controlReady,
                treatedReady,
                pairReady: controlReady && treatedReady
            };
        })
        .sort((a, b) => (b.controlHoles + b.treatedHoles) - (a.controlHoles + a.treatedHoles));

    const readySpeciesCount = rows.filter((r) => r.pairReady).length;

    return {
        rows,
        readySpeciesCount,
        totalSpeciesCount: rows.length
    };
};

export const computeFundingEvidenceMetrics = (campaign = {}, logs = []) => {
    const validLogs = logs || [];
    const totalLogs = validLogs.length;
    const totalHoles = validLogs.reduce((acc, log) => acc + (parseInt(log?.holeCount, 10) || 1), 0);

    const geoTaggedPhotosCount = validLogs.filter((log) => {
        const hasCoords = typeof log?.location?.lat === 'number' && typeof log?.location?.lng === 'number';
        const hasPhoto = Boolean((log?.photoUrl && log.photoUrl !== 'PENDING') || log?.photo);
        return hasCoords && hasPhoto;
    }).length;

    const establishedSeedlings = validLogs.reduce((acc, log) => {
        if (log?.lastCheckupStatus !== 'alive') return acc;
        return acc + (parseInt(log.lastSurvivingCount, 10) || 1);
    }, 0);

    const budget = Number(campaign?.totalBudgetEur);
    const hasBudget = Number.isFinite(budget) && budget > 0;
    const hours = Number(campaign?.volunteerHours);
    const hasHours = Number.isFinite(hours) && hours > 0;
    const areaHa = Number(campaign?.areaHa);
    const hasArea = Number.isFinite(areaHa) && areaHa > 0;

    return {
        totalLogs,
        totalHoles,
        geoTaggedPhotosCount,
        establishedSeedlings,
        costPerHoleEur: hasBudget && totalHoles > 0 ? Number((budget / totalHoles).toFixed(2)) : null,
        costPerEstablishedEur: hasBudget && establishedSeedlings > 0
            ? Number((budget / establishedSeedlings).toFixed(2))
            : null,
        holesPerVolunteerHour: hasHours && totalHoles > 0 ? Number((totalHoles / hours).toFixed(2)) : null,
        readinessItems: {
            landTenure: Boolean(campaign?.landTenure),
            geoPhotos: geoTaggedPhotosCount > 0,
            volunteerHours: hasHours,
            areaHa: hasArea
        }
    };
};
